import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createSyncServer } from '../../server/server.mjs';

test('Server authenticates, resolves revision races, persists encrypted state and exposes daily backups', async t => {
  const directory = await mkdtemp(join(process.env.LOCALAPPDATA ? join(process.env.LOCALAPPDATA, 'Temp', 'opencode') : tmpdir(), 'grimorio-test-'));
  const token = 'a'.repeat(40); const server = await createSyncServer({ directory, token, allowedOrigin: 'http://localhost:8081' });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => { await new Promise(resolve => server.close(resolve)); await rm(directory, { recursive: true, force: true }); });
  const url = `http://127.0.0.1:${server.address().port}`;
  const request = (path, init = {}) => fetch(url + path, { ...init, headers: { Authorization: `Bearer ${token}`, ...init.headers } });
  assert.equal((await fetch(url + '/state')).status, 401);
  assert.equal((await request('/state', { headers: { Origin: 'https://other.example' } })).status, 403);
  assert.deepEqual(await (await request('/state')).json(), { revision: 0, document: null });
  const document = { version: 1, salt: 'ab'.repeat(16), nonce: 'cd'.repeat(12), ciphertext: 'ef'.repeat(32) };
  const write = () => request('/state', { method: 'PUT', headers: { 'If-Match': '0' }, body: JSON.stringify({ document }) });
  assert.deepEqual((await Promise.all([write(), write()])).map(r => r.status).sort(), [200, 409]);
  const state = await (await request('/state')).json(); assert.equal(state.revision, 1); assert.deepEqual(state.document, document);
  const dates = await (await request('/backups')).json(); assert.equal(dates.length, 1);
  assert.deepEqual(await (await request(`/backups/${dates[0]}`)).json(), document);
  assert.deepEqual(JSON.parse(await readFile(join(directory, 'state.json'), 'utf8')), state);
  assert.equal((await request('/state', { method: 'PUT', headers: { 'If-Match': '1' }, body: JSON.stringify({ document: {} }) })).status, 400);
  assert.equal((await request('/reminders', { method: 'POST', body: JSON.stringify({ token: 'ExpoPushToken[test]', alerts: [{ id: 't:10', at: Date.now() + 600000 }] }) })).status, 200);
});
