import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { TaskRepository, parseState, type IStorage } from '../../src/infrastructure/repositories/taskRepository';
import type { CreateTaskDTO } from '../../src/domain/entities/task';
import { snapshot } from '../../src/domain/services/stateValidation';
import { mergeSnapshots } from '../../src/domain/services/synchronization';
import { encryptDocument, decryptDocument } from '../../src/infrastructure/sync/encryption';

const input: CreateTaskDTO = { title: 'Estudar', category: 'Estudos', priority: 'Alta', estimatedMinutes: 50 };
function memory() { const values = new Map<string, string>(); let fail = false; const storage: IStorage = { getItem: async key => values.get(key) ?? null, setItem: async (key, value) => { if (fail) throw new Error('disk full'); values.set(key, value); } }; return { storage, values, fail: (value: boolean) => { fail = value; } }; }

test('Completing recurrence is atomic and idempotent across reopen, skip and reschedule', async () => {
  const s = memory(); const repo = new TaskRepository(s.storage); await repo.saveTasks([]);
  const task = await repo.createTask({ ...input, dueDate: '2026-01-31', recurrence: { frequency: 'monthly', interval: 1, anchorDate: '2026-01-31', excludedDates: [] }, subtasks: [{ title: 'Ler', completed: true }] });
  await repo.updateTask(task.id, { dueDate: '2026-02-05' });
  s.fail(true); await assert.rejects(repo.toggleTaskStatus(task.id)); assert.equal((await repo.getTasks()).length, 1);
  s.fail(false); await repo.toggleTaskStatus(task.id);
  let tasks = await repo.getTasks(); const next = tasks.find(t => t.id !== task.id)!;
  assert.equal(next.dueDate, '2026-02-28'); assert.equal(next.subtasks[0].completed, false); assert.notEqual(next.subtasks[0].id, task.subtasks[0].id);
  await repo.toggleTaskStatus(task.id); await repo.toggleTaskStatus(task.id);
  assert.equal((await repo.getTasks()).length, 2);
  await repo.skipOccurrence(next.id); tasks = await repo.getTasks();
  assert.ok(tasks.find(t => t.dueDate === '2026-03-31' && !t.archived));
  assert.equal(tasks.find(t => t.id === next.id)?.completedAt, undefined);
  assert.equal((await new TaskRepository(s.storage).getTasks()).length, 3);
});

test('Undo/redo survives restarts, restores recurrence and deletion, and failed undo keeps its stack', async () => {
  const s = memory(); let repo = new TaskRepository(s.storage); await repo.saveTasks([]);
  const task = await repo.createTask({ ...input, dueDate: '2026-10-18', recurrence: { frequency: 'daily', interval: 1, anchorDate: '2026-10-18', excludedDates: [] } });
  await repo.toggleTaskStatus(task.id); assert.equal((await repo.getTasks()).length, 2);
  await repo.undo(); assert.equal((await repo.getTasks()).length, 1); assert.equal((await repo.getTasks())[0].status, 'todo');
  repo = new TaskRepository(s.storage); await repo.redo(); assert.equal((await repo.getTasks()).length, 2);
  await repo.deleteTask(task.id); const before = await repo.getState();
  s.fail(true); await assert.rejects(repo.undo()); assert.deepEqual(await repo.getState(), before);
  s.fail(false); await repo.undo(); assert.ok((await repo.getTasks()).some(t => t.id === task.id));
  await repo.updateTask(task.id, { title: 'Alterado' }); assert.equal((await repo.getState()).redo.length, 0);
});

test('Templates reset checklist identities and completion; multiple projects preserve tasks when removed', async () => {
  const repo = new TaskRepository(null); const a = await repo.createProject({ name: 'A' }), b = await repo.createProject({ name: 'B' });
  const task = await repo.createTask({ ...input, projectId: a.id, projectIds: [a.id, b.id], notes: '**Nota**', tags: [{ name: 'Teste', color: '#abcdef' }], subtasks: [{ title: 'Passo', completed: true }] });
  await repo.updateTask(task.id, { status: 'done', actualMinutes: 20, difficulty: 3 });
  const template = await repo.saveTemplate(task.id, 'Modelo'); const copy = await repo.instantiateTemplate(template.id, '2026-10-20');
  assert.equal(copy.status, 'todo'); assert.equal(copy.actualMinutes, undefined); assert.equal(copy.subtasks[0].completed, false); assert.notEqual(copy.subtasks[0].id, task.subtasks[0].id); assert.equal(copy.notes, task.notes);
  await repo.updateProject(a.id, { archived: true }); assert.equal((await repo.getTasks()).find(t => t.id === task.id)?.projectId, a.id);
  await repo.deleteProject(a.id); assert.deepEqual((await repo.getTasks()).find(t => t.id === task.id)?.projectIds, [b.id]);
});

test('Automatic timer and parallel session persist; stopping and completion never double-count', async () => {
  const repo = new TaskRepository(null); const task = await repo.createTask(input);
  await repo.updatePreferences({ autoTimer: true }); await repo.moveTaskKanban(task.id, 'in_progress');
  let state = await repo.getState(); const session = state.sessions[0]; assert.equal(session.taskId, task.id);
  await repo.startSession({ kind: 'background', label: 'Podcast' });
  await assert.rejects(repo.startSession({ kind: 'manual', label: 'Outro' }), /cronômetro ativo/);
  await repo.updateTask(task.id, { status: 'done', actualMinutes: 25, difficulty: 4 });
  state = await repo.getState(); assert.ok(state.sessions.find(s => s.id === session.id)?.endedAt); assert.ok(state.sessions.some(s => s.kind === 'background' && !s.endedAt));
  assert.equal(state.tasks.find(t => t.id === task.id)?.actualMinutes, 25);
  await repo.stopSession(session.id); assert.equal((await repo.getTasks()).find(t => t.id === task.id)?.actualMinutes, 25);
});

test('Goal cycles, invalid productivity documents and references reject without overwriting', async () => {
  const repo = new TaskRepository(null);
  const parent = await repo.saveGoal({ title: 'Ano', period: 'year', target: 10, dueDate: '2026-12-31' });
  const child = await repo.saveGoal({ title: 'Mês', period: 'month', target: 2, dueDate: '2026-10-31', parentId: parent.id });
  await assert.rejects(repo.saveGoal({ ...parent, parentId: child.id }), /ciclos/);
  await assert.rejects(repo.createTask({ ...input, goalId: 'missing' }));
  await assert.rejects(repo.updatePreferences({ focusMinutes: 0 }));
  const state = await repo.getState(); assert.throws(() => parseState({ ...state, sessions: [{ id: 'broken' }] }));
});

test('Two offline devices converge, preserve competing versions and propagate deletions', async () => {
  const a = new TaskRepository(null), b = new TaskRepository(null); await a.saveTasks([]); await b.saveTasks([]);
  const task = await a.createTask(input); await b.mergeRemote(snapshot(await a.getState()));
  await a.updateTask(task.id, { title: 'Local' }); await b.updateTask(task.id, { title: 'Remoto' });
  const left = snapshot(await a.getState()), right = snapshot(await b.getState());
  const ab = mergeSnapshots(left, right), ba = mergeSnapshots(right, left);
  assert.deepEqual(ab.state.tasks, ba.state.tasks); assert.equal(ab.conflicts.length, 1);
  await a.mergeRemote(right); assert.equal((await a.getState()).conflicts.length, 1);
  await a.deleteTask(task.id); await b.mergeRemote(snapshot(await a.getState())); assert.equal((await b.getTasks()).length, 0);
  await a.undo(); await b.mergeRemote(snapshot(await a.getState())); assert.equal((await b.getTasks()).length, 1);
});

test('Backup restoration retains later deletion markers so stale devices cannot resurrect removed tasks', async () => {
  const repo = new TaskRepository(null); await repo.saveTasks([]);
  const backup = snapshot(await repo.getState());
  const task = await repo.createTask(input); const stale = snapshot(await repo.getState());
  await repo.deleteTask(task.id); await repo.restoreBackup(backup); await repo.mergeRemote(stale);
  assert.equal((await repo.getTasks()).length, 0);
});

test('A newly initialized device cannot replace edited sample tasks from an existing vault', async () => {
  const existing = new TaskRepository(null);
  await existing.updateTask('task-1', { title: 'Meu ritual personalizado', notes: 'Preservar estas notas.' });
  const incoming = new TaskRepository(null);
  await existing.mergeRemote(snapshot(await incoming.getState()));
  await incoming.mergeRemote(snapshot(await existing.getState()));
  assert.equal((await incoming.getTasks()).find(t => t.id === 'task-1')?.title, 'Meu ritual personalizado');
  assert.equal((await existing.getTasks()).find(t => t.id === 'task-1')?.notes, 'Preservar estas notas.');
});

test('Authenticated encryption round-trips Unicode and rejects tampering, wrong passwords and malformed envelopes', async () => {
  const content = { title: 'Poção 🔮', nested: ['á', 'ç'] };
  const password = 'uma senha longa e forte'; const envelope = await encryptDocument(content, password, randomBytes);
  assert.deepEqual(await decryptDocument(envelope, password), content);
  assert.equal(JSON.stringify(envelope).includes('Poção'), false);
  await assert.rejects(decryptDocument(envelope, 'senha errada'), /Senha incorreta/);
  await assert.rejects(decryptDocument({ ...envelope, ciphertext: `${envelope.ciphertext[0] === '0' ? '1' : '0'}${envelope.ciphertext.slice(1)}` }, password), /danificado/);
  await assert.rejects(decryptDocument({ ...envelope, nonce: '' }, password), /inválido/);
  assert.notEqual((await encryptDocument(content, password, randomBytes)).ciphertext, envelope.ciphertext);
});
