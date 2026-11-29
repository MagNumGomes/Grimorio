import test from 'node:test';
import assert from 'node:assert/strict';
import type { Task } from '../../src/domain/entities/task';
import { defaultPreferences } from '../../src/domain/entities/productivity';
import { assertDependencyGraph, blockers } from '../../src/domain/services/dependencies';
import { parseTaskImport } from '../../src/domain/services/taskImport';
import { planSchedule, delegationSuggestions, inferContactsFromHistory } from '../../src/domain/services/scheduling';
import { productivityReport } from '../../src/domain/services/reports';
import { rankAboveTask, rankBelowTask, suggestTaskOrder } from '../../src/domain/services/prioritization';

const task = (id: string, patch: Partial<Task> = {}): Task => ({ id, title: id, description: '', priority: 'Média', category: 'Trabalho', estimatedMinutes: 60, status: 'todo', archived: false, createdAt: '2026-11-01T12:00:00.000Z', updatedAt: '2026-11-01T12:00:00.000Z', subtasks: [], ...patch });
const time = (hour: number) => +new Date(2026, 10, 23, hour);

test('dependency graph rejects cycles and missing predecessors, and releases completed dependencies', () => {
  assert.throws(() => assertDependencyGraph([task('a', { predecessorIds: ['b'] })]), /inexistente/);
  assert.throws(() => assertDependencyGraph([task('a', { predecessorIds: ['b'] }), task('b', { predecessorIds: ['a'] })]), /ciclos/);
  assert.deepEqual(blockers(task('b', { predecessorIds: ['a'] }), [task('a', { status: 'done' })]), []);
});

test('CSV supports quoted commas/newlines and diagnoses invalid records without partial acceptance', () => {
  const parsed = parseTaskImport('title,description,estimatedMinutes\r\n"Título, com vírgula","linha 1\nlinha 2",45\r\nInválido,,0', 'csv');
  assert.equal(parsed.tasks[0].title, 'Título, com vírgula');
  assert.equal(parsed.tasks[0].description, 'linha 1\nlinha 2');
  assert.equal(parsed.errors.length, 1);
  assert.throws(() => parseTaskImport('title\n"aberto', 'csv'), /aspas/);
  assert.equal(parseTaskImport('Primeira\nSegunda', 'text').tasks.length, 2);
});

test('planner respects overlapping calendar events, dependencies and flexible deadlines', () => {
  const tasks = [task('b', { predecessorIds: ['a'], relativePriority: 100, dueDate: '2026-11-23', dueTime: '14:00' }), task('a'), task('c', { earliestDate: '2026-11-24' })];
  const result = planSchedule(tasks, [{ start: time(9), end: time(11) }, { start: time(10), end: time(12) }], { startDate: '2026-11-23', days: 1, startHour: 9, endHour: 17, now: time(0) });
  assert.equal(result.capacity, 300);
  assert.deepEqual(result.slots, [{ taskId: 'a', start: time(12), end: time(13) }, { taskId: 'b', start: time(13), end: time(14) }]);
  assert.equal(result.unscheduled[0].taskId, 'c');
  const blocked = planSchedule([task('a', { estimatedMinutes: 600 }), task('b', { predecessorIds: ['a'] })], [], { startDate: '2026-11-23', days: 1, startHour: 9, endHour: 10, now: time(0) });
  assert.equal(blocked.slots.length, 0); assert.equal(blocked.unscheduled.length, 2);
});

test('delegation suggestions consume capacity, match skills and infer contacts from history', () => {
  const inferred = inferContactsFromHistory(
    [task('a', { category: 'Trabalho', commentEntries: [{ id: 'c1', author: 'Bruno', text: 'Reviso', createdAt: '2026-11-20T10:00:00.000Z' }] })],
    [{ tasks: [task('s1', { category: 'Estudos', subtasks: [{ id: 'sub1', title: 'Parte', completed: false, assigneeId: 'm1', createdAt: '2026-11-20T10:00:00.000Z' }] })], members: [{ id: 'm1', name: 'Ana', role: 'editor' }] }]
  );
  assert.equal(inferred.length, 2);
  const result = delegationSuggestions([task('a'), task('b'), task('c', { category: 'Estudos' })], inferred, 120);
  assert.equal(result.length, 2);
  assert.equal(delegationSuggestions([task('a'), task('b'), task('c', { category: 'Estudos' })], [{ name: 'Ana', categories: ['Trabalho'], availableMinutes: 60 }], 180).length, 1);
});

test('pairwise relative priority resolves hierarchy ("A is more important than B")', () => {
  const b = task('b', { relativePriority: 20 });
  const a = task('a', { relativePriority: rankAboveTask(b) });
  const c = task('c', { relativePriority: rankBelowTask(b) });
  const ordered = suggestTaskOrder([c, b, a]);
  assert.deepEqual(ordered.map(item => item.task.id), ['a', 'b', 'c']);
});

test('reports deduplicate current completion, retain deleted task history, diagnose delay patterns and suggest improvements', () => {
  const completed = task('a', { status: 'done', completedAt: '2026-11-23T15:00:00.000Z', actualMinutes: 40 });
  const deleted = task('b', {
    status: 'done',
    completedAt: '2026-11-24T15:00:00.000Z',
    dueDate: '2026-11-22',
    priority: 'Baixa',
    estimatedMinutes: 120,
    subtasks: [
      { id: '1', title: 'S1', completed: true, createdAt: '2026-11-01T00:00:00.000Z' },
      { id: '2', title: 'S2', completed: true, createdAt: '2026-11-01T00:00:00.000Z' },
      { id: '3', title: 'S3', completed: true, createdAt: '2026-11-01T00:00:00.000Z' },
    ],
    delayReason: 'Aguardando material',
  });
  const state = { version: 2 as const, tasks: [completed], projects: [], templates: [], sessions: [], goals: [], preferences: defaultPreferences, tombstones: {}, completionHistory: [completed, deleted].map(t => ({ id: `${t.id}:${t.completedAt}`, taskId: t.id, task: t, updatedAt: t.updatedAt })) };
  const report = productivityReport(state, 'week', new Date(2026, 10, 25, 12));
  assert.equal(report.completed, 2); assert.equal(report.averageMinutes, 40); assert.equal(report.late, 1); assert.equal(report.reasons['Aguardando material'], 1);
  assert.equal(report.patterns['Tarefas com muitas subtarefas (≥3)'], 1);
  assert.equal(report.patterns['Prioridade baixa adiada'], 1);
  assert.ok(report.suggestions.length >= 2);
});
