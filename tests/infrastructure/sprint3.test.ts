import test from 'node:test';
import assert from 'node:assert/strict';
import { TaskRepository, type IStorage } from '../../src/infrastructure/repositories/taskRepository';

const dto = { title: 'Tarefa', priority: 'Média' as const, category: 'Trabalho' as const, estimatedMinutes: 30 };
test('dependencies block every start/completion path, persist and release after predecessor completion', async () => {
  const values = new Map<string, string>();
  const storage: IStorage = { getItem: async key => values.get(key) ?? null, setItem: async (key, value) => { values.set(key, value); } };
  const repo = new TaskRepository(storage);
  const a = await repo.createTask(dto), b = await repo.createTask({ ...dto, predecessorIds: [a.id], subtasks: [{ title: 'Parte' }] });
  await assert.rejects(repo.moveTaskKanban(b.id, 'in_progress'), /predecessoras/);
  await assert.rejects(repo.toggleTaskStatus(b.id), /predecessoras/);
  await assert.rejects(repo.toggleSubtask(b.id, b.subtasks[0].id), /predecessoras/);
  await assert.rejects(repo.updateTask(b.id, { status: 'todo', subtasks: [{ ...b.subtasks[0], completed: true }] }), /predecessoras/);
  await assert.rejects(repo.createTask({ ...dto, predecessorIds: [a.id], subtasks: [{ title: 'Parte', completed: true }] }), /predecessoras/);
  await assert.rejects(repo.startSession({ taskId: b.id, label: 'Foco', kind: 'focus' }), /predecessoras/);
  await assert.rejects(repo.updateTask(a.id, { predecessorIds: [b.id] }), /ciclos/);
  await assert.rejects(repo.deleteTask(a.id), /inexistente/);
  await repo.toggleTaskStatus(a.id);
  const loaded = new TaskRepository(storage);
  assert.equal((await loaded.moveTaskKanban(b.id, 'in_progress')).status, 'in_progress');
});
test('batch imports are atomic and one undo restores the original document', async () => {
  const repo = new TaskRepository(null), before = await repo.getTasks();
  await assert.rejects(repo.importTasks([dto, { ...dto, title: '' }]));
  assert.deepEqual(await repo.getTasks(), before);
  await repo.importTasks([dto, dto]); assert.equal((await repo.getTasks()).length, before.length + 2);
  await repo.undo(); assert.deepEqual(await repo.getTasks(), before);
});
