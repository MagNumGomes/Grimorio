import test from 'node:test';
import assert from 'node:assert/strict';
import { syncGoogleTasks } from '../../src/infrastructure/sync/googleTasks';
import { taskRepository } from '../../src/infrastructure/repositories/taskRepository';

test('Google Tasks imports once, pushes local changes with ETag and preserves concurrent edits', async t => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  let remote = { id: 'remote-1', title: 'Google', status: 'needsAction', updated: '2026-11-22T10:00:00.000Z', etag: 'v1' };
  let patches = 0;
  globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    if (init?.method === 'PATCH') { patches++; assert.equal((init.headers as Record<string, string>)['If-Match'], remote.etag); remote = { ...remote, ...JSON.parse(init.body as string), updated: '2026-11-22T11:00:00.000Z', etag: 'v2' }; return new Response(JSON.stringify(remote)); }
    return new Response(JSON.stringify({ items: [remote] }));
  }) as typeof fetch;
  assert.equal((await syncGoogleTasks('token', 'test-list', [])).imported, 1);
  assert.equal((await syncGoogleTasks('token', 'test-list', [])).imported, 0);
  assert.equal(patches, 0);
  const local = (await taskRepository.getTasks()).find(t => t.externalTask?.id === remote.id)!;
  await taskRepository.updateTask(local.id, { title: 'Local' });
  assert.equal((await syncGoogleTasks('token', 'test-list', [])).exported, 1);
  assert.equal(remote.title, 'Local');
  await taskRepository.updateTask(local.id, { title: 'Edição concorrente local' });
  remote = { ...remote, title: 'Edição concorrente remota', updated: '2026-11-22T12:00:00.000Z' };
  assert.equal((await syncGoogleTasks('token', 'test-list', [])).conflicts.length, 1);
  assert.equal((await taskRepository.getTasks()).find(t => t.id === local.id)!.title, 'Edição concorrente local');
  globalThis.fetch = (async () => new Response('{}', { status: 401 })) as typeof fetch;
  await assert.rejects(syncGoogleTasks('token', 'test-list', []), /expirado/);
});
