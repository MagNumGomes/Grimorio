import test from 'node:test';
import assert from 'node:assert/strict';
import { TaskRepository } from '../../src/infrastructure/repositories/taskRepository';
import { snapshot } from '../../src/domain/services/stateValidation';
import { generateGoalBreakdownPlan } from '../../src/domain/services/productivity';
import { filterTasks, buildTaskSearchIndex, searchTasksWithIndex } from '../../src/domain/services/taskFiltering';

const input = { title: 'Escrever relatório', category: 'Trabalho' as const, priority: 'Alta' as const, estimatedMinutes: 30 };
function storage() { let value: string | null = null; return { getItem: async () => value, setItem: async (_: string, next: string) => { value = next; } }; }

test('US11: conclusions survive reopen, deletion, restart, backup and synchronization', async () => {
  const disk = storage(); const repo = new TaskRepository(disk); await repo.saveTasks([]);
  const task = await repo.createTask(input);
  await repo.updateTask(task.id, { status: 'done', actualMinutes: 45, difficulty: 4 });
  await repo.updateTask(task.id, { status: 'todo' });
  await repo.updateTask(task.id, { status: 'done', actualMinutes: 60 });
  await repo.deleteTask(task.id);
  const state = await new TaskRepository(disk).getState();
  assert.equal(state.tasks.length, 0);
  const records = state.completionHistory!.filter(r => r.taskId === task.id);
  assert.equal(records.length, 2); assert.deepEqual(records.map(r => r.task.actualMinutes), [45, 60]);
  const other = new TaskRepository(null); await other.mergeRemote(snapshot(state));
  assert.equal((await other.getState()).completionHistory!.filter(r => r.taskId === task.id).length, 2);
  await other.restoreBackup(snapshot(state));
  assert.equal((await other.getState()).completionHistory!.filter(r => r.taskId === task.id).length, 2);
});

test('US11/US16: undo and redo of completion restores the corresponding history', async () => {
  const repo = new TaskRepository(null); const task = await repo.createTask(input);
  await repo.toggleTaskStatus(task.id); await repo.undo();
  assert.equal((await repo.getState()).completionHistory!.filter(r => r.taskId === task.id).length, 0);
  await repo.redo();
  assert.equal((await repo.getState()).completionHistory!.filter(r => r.taskId === task.id).length, 1);
});

test('US12: repeated template instantiation preserves hierarchy with distinct IDs', async () => {
  const repo = new TaskRepository(null);
  const task = await repo.createTask({ ...input, subtasks: [{ id: 'parent', title: 'Preparar', status: 'done' }, { id: 'child', parentId: 'parent', title: 'Ler dados', status: 'done', dueDate: '2026-12-01' }] });
  const template = await repo.saveTemplate(task.id, 'Relatório');
  const first = await repo.instantiateTemplate(template.id), second = await repo.instantiateTemplate(template.id);
  assert.equal(first.subtasks[1].parentId, first.subtasks[0].id);
  assert.equal(second.subtasks[1].parentId, second.subtasks[0].id);
  assert.notEqual(first.subtasks[0].id, second.subtasks[0].id);
  assert.equal(first.subtasks[1].status, 'todo'); assert.equal(first.subtasks[1].dueDate, '2026-12-01');
});

test('US15: plan covers calendar months, preserves target and deadlines and prevents duplication', async () => {
  const repo = new TaskRepository(null);
  const goal = await repo.saveGoal({ title: 'Aprender', period: 'year', target: 12, dueDate: '2028-12-31' });
  const plan = generateGoalBreakdownPlan(goal, '2028-01-01');
  assert.equal(plan.childGoals.filter(g => g.period === 'month').length, 12);
  assert.equal(plan.childGoals.find(g => g.tempKey === '2028-02')!.dueDate, '2028-02-29');
  assert.equal(plan.childGoals.filter(g => g.period === 'month').reduce((sum, g) => sum + g.target, 0), 12);
  assert.equal(plan.dailyTasks.length, 12);
  assert.ok(plan.dailyTasks.every(t => t.dueDate! >= '2028-01-01' && t.dueDate! <= goal.dueDate && !t.recurrence));
  await repo.breakdownGoal(goal.id, '2028-01-01');
  await assert.rejects(repo.breakdownGoal(goal.id, '2028-01-01'), /já tem um plano/);
  assert.throws(() => generateGoalBreakdownPlan(goal, '2029-01-01'), /prazo/);
});

test('US10/US13: search includes comment history and optional archived tasks; empty folders persist', async () => {
  const disk = storage(); const repo = new TaskRepository(disk);
  const task = await repo.createTask(input); await repo.addTaskComment(task.id, 'Revisar análise estatística');
  const archived = await repo.archiveTask(task.id);
  const index = buildTaskSearchIndex([archived]);
  assert.ok(searchTasksWithIndex(index, 'analise estatistica').has(task.id));
  assert.equal(filterTasks([archived], { searchQuery: 'estatistica' }, index).length, 0);
  assert.equal(filterTasks([archived], { searchQuery: 'estatistica', includeArchived: true }, index).length, 1);
  await repo.updatePreferences({ folders: ['Pesquisa'] });
  assert.deepEqual((await new TaskRepository(disk).getState()).preferences.folders, ['Pesquisa']);
});
