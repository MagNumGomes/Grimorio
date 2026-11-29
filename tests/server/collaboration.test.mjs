import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createSyncServer } from '../../server/server.mjs';

async function fixture(t, options = {}) {
  const directory = await mkdtemp(join(process.env.LOCALAPPDATA ? join(process.env.LOCALAPPDATA, 'Temp', 'opencode') : tmpdir(), 'grimorio-collaboration-'));
  const token = 'owner-'.repeat(8); const server = await createSyncServer({ directory, token, ...options });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); await rm(directory, { recursive: true, force: true }); });
  const url = `http://127.0.0.1:${server.address().port}`;
  const request = async (path, { method = 'GET', body, revision, credential = token, signal } = {}) => {
    const response = await fetch(url + path, { method, signal, headers: { Authorization: `Bearer ${credential}`, 'Content-Type': 'application/json', ...(revision === undefined ? {} : { 'If-Match': String(revision) }) }, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await response.text(); return { status: response.status, data: text ? JSON.parse(text) : undefined };
  };
  const create = async (tasks = [{ title: 'Relatório', dueDate: '2026-10-23', subtasks: [{ title: 'Revisar' }] }]) => { const r = await request('/shares', { method: 'POST', body: { title: 'Equipe', ownerName: 'Dona', tasks } }); assert.equal(r.status, 201); return r.data; };
  const invite = async (list, role, email) => { const r = await request(`/shares/${list.id}/invitations`, { method: 'POST', body: { name: role === 'editor' ? 'Editora' : 'Leitor', role, server: url, email } }); assert.equal(r.status, 201); return r.data; };
  return { directory, token, server, url, request, create, invite };
}

test('shared dependencies block starts and assignments notify only the selected editor (including push)', async t => {
  const pushed = [];
  const f = await fixture(t, { sendPush: async (token, msg) => { pushed.push({ token, msg }); } });
  let list = await f.create([{ title: 'Primeira' }, { title: 'Segunda', subtasks: [{ title: 'Parte' }] }]);
  const editor = await f.invite(list, 'editor'), viewer = await f.invite(list, 'viewer');
  const path = `/shares/${list.id}`; list = (await f.request(path)).data;
  const reg = await f.request(`${path}/push`, { method: 'POST', credential: editor.invitation.token, body: { pushToken: 'ExpoPushToken[editor-device-1]' } });
  assert.equal(reg.status, 200);
  const [a, b] = list.tasks;
  let response = await f.request(`${path}/tasks/${b.id}`, { method: 'PATCH', revision: list.revision, body: { predecessorIds: [a.id], subtasks: [{ ...b.subtasks[0], assigneeId: editor.memberId }] } });
  assert.equal(response.status, 200); list = response.data;
  assert.equal(list.notifications.length, 0);
  assert.equal(pushed.length, 1);
  assert.equal(pushed[0].token, 'ExpoPushToken[editor-device-1]');
  assert.match(pushed[0].msg, /Subtarefa atribuída: Parte/);
  assert.equal((await f.request(path, { credential: editor.invitation.token })).data.notifications.length, 1);
  assert.equal((await f.request(path, { credential: viewer.invitation.token })).data.notifications.length, 0);
  assert.equal((await f.request(`${path}/tasks/${b.id}`, { method: 'PATCH', revision: list.revision, body: { status: 'in_progress' } })).status, 409);
  assert.equal((await f.request(`${path}/tasks/${a.id}`, { method: 'PATCH', revision: list.revision, body: { predecessorIds: [b.id] } })).status, 400);
  response = await f.request(`${path}/tasks/${a.id}`, { method: 'PATCH', revision: list.revision, body: { status: 'done' } });
  assert.equal(response.status, 200);
  assert.equal((await f.request(`${path}/tasks/${b.id}`, { method: 'PATCH', revision: response.data.revision, body: { status: 'in_progress' } })).status, 200);
});

test('Scoped invitations enforce read/edit permissions and isolate the private vault and other lists', async t => {
  const f = await fixture(t); const list = await f.create(), other = await f.create();
  const editor = await f.invite(list, 'editor'), viewer = await f.invite(list, 'viewer');
  const credential = viewer.invitation.token, path = `/shares/${list.id}`;
  const read = await f.request(path, { credential }); assert.equal(read.status, 200);
  assert.equal(read.data.currentMember.role, 'viewer'); assert.equal(read.data.members.some(m => m.tokenHash || m.email), false);
  assert.equal((await f.request('/state', { credential })).status, 401);
  assert.equal((await f.request('/shares', { credential })).status, 403);
  assert.equal((await f.request(`/shares/${other.id}`, { credential })).status, 403);
  for (const [route, method, body] of [
    [`${path}/tasks/${list.tasks[0].id}`, 'PATCH', { status: 'done' }],
    [`${path}/tasks`, 'POST', { title: 'Oculto' }],
    [`${path}/comments`, 'POST', { text: 'Oculto' }],
    [`${path}/invitations`, 'POST', { name: 'Intruso', role: 'editor', server: f.url }],
    [`${path}/members/${editor.memberId}`, 'PATCH', { role: 'viewer' }],
  ]) assert.equal((await f.request(route, { credential, method, body, revision: read.data.revision })).status, 403);
  const changed = await f.request(`${path}/tasks/${list.tasks[0].id}`, { credential: editor.invitation.token, method: 'PATCH', revision: read.data.revision, body: { title: 'Relatório revisado', status: 'done' } });
  assert.equal(changed.status, 200); assert.ok(changed.data.tasks[0].completedAt);
  assert.equal(changed.data.history.at(-1).actorName, 'Editora');
  assert.equal(changed.data.history.at(-1).details.title.before, 'Relatório');
  const commented = await f.request(`${path}/comments`, { credential: editor.invitation.token, method: 'POST', revision: changed.data.revision, body: { text: 'Revisão concluída', taskId: list.tasks[0].id } });
  assert.equal(commented.status, 201); assert.equal(commented.data.comments[0].actorId, editor.memberId);
  const forged = await f.request(`${path}/tasks/${list.tasks[0].id}`, { credential: editor.invitation.token, method: 'PATCH', revision: commented.data.revision, body: { updatedAt: '2099-01-01' } }); assert.equal(forged.status, 400);
});

test('Concurrent edits reject stale revisions and long polling wakes immediately on changes and revocation', async t => {
  const f = await fixture(t); const list = await f.create(); const invitation = await f.invite(list, 'editor'); const credential = invitation.invitation.token;
  const path = `/shares/${list.id}`; let state = (await f.request(path)).data;
  const pending = f.request(`${path}?since=${state.revision}`, { credential, signal: AbortSignal.timeout(5000) });
  const writes = await Promise.all(['Primeira', 'Segunda'].map(title => f.request(`${path}/tasks/${list.tasks[0].id}`, { method: 'PATCH', credential, revision: state.revision, body: { title } })));
  assert.deepEqual(writes.map(r => r.status).sort(), [200, 409]);
  const live = await pending; assert.equal(live.status, 200); assert.equal(live.data.revision, state.revision + 1);
  state = live.data;
  const revoked = f.request(`${path}?since=${state.revision}`, { credential, signal: AbortSignal.timeout(5000) });
  assert.equal((await f.request(`${path}/members/${invitation.memberId}`, { method: 'PATCH', body: { revoked: true } })).status, 200);
  assert.equal((await revoked).status, 403);
  assert.equal((await f.request(path, { credential })).status, 403);
});

test('Shared binary attachments are integrity checked, permission scoped and encrypted at rest', async t => {
  const f = await fixture(t); const bytes = Buffer.alloc(5 * 1024 * 1024, 42);
  const attachment = { id: `attachment-${randomUUID()}`, name: 'dados.csv', mimeType: 'text/csv', kind: 'document', size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), createdAt: new Date().toISOString() };
  const list = await f.create([{ title: 'Planilha', attachments: [attachment] }]); const viewer = await f.invite(list, 'viewer');
  const path = `/shares/${list.id}/attachments/${attachment.id}`;
  assert.equal((await f.request(path)).status, 404);
  assert.equal((await f.request(path, { method: 'PUT', body: { base64: 'aW52YWxpZA==' } })).status, 400);
  assert.equal((await f.request(path, { method: 'PUT', body: { base64: bytes.toString('base64') } })).status, 200);
  assert.equal((await f.request(path, { method: 'PUT', credential: viewer.invitation.token, body: { base64: bytes.toString('base64') } })).status, 403);
  const file = await f.request(path, { credential: viewer.invitation.token }); assert.deepEqual(Buffer.from(file.data.base64, 'base64'), bytes);
  const raw = await readFile(join(f.directory, 'shares.enc'), 'utf8'); assert.equal(raw.includes('Planilha'), false); assert.equal(raw.includes(viewer.invitation.token), false);
  const encrypted = await readFile(join(f.directory, 'shared-files', `${list.id}-${attachment.id}.enc`), 'utf8'); assert.equal(encrypted.includes('base64'), false);
  const restored = await createSyncServer({ directory: f.directory, token: f.token });
  await new Promise(resolve => restored.listen(0, '127.0.0.1', resolve));
  try { const response = await fetch(`http://127.0.0.1:${restored.address().port}/shares/${list.id}`, { headers: { Authorization: `Bearer ${viewer.invitation.token}` } }); assert.equal(response.status, 200); assert.equal((await response.json()).tasks[0].title, 'Planilha'); }
  finally { restored.closeAllConnections(); await new Promise(resolve => restored.close(resolve)); }
});

test('Invitation emails contain only the participant capability and delivery failure preserves a usable link', async t => {
  const sent = []; const f = await fixture(t, { publicAppUrl: 'https://app.example/', sendInvitation: async message => { if (message.to === 'fail@example.com') throw new Error('SMTP down'); sent.push(message); } });
  const list = await f.create(); const ok = await f.invite(list, 'editor', 'member@example.com');
  assert.equal(ok.emailSent, true); assert.equal(sent[0].to, 'member@example.com');
  const encoded = new URL(sent[0].link).hash.slice('#invite='.length); const access = JSON.parse(Buffer.from(encoded, 'base64url').toString());
  assert.equal(access.token, ok.invitation.token); assert.notEqual(access.token, f.token);
  assert.equal(access.server, f.url);
  const failure = await f.invite(list, 'viewer', 'fail@example.com'); assert.equal(failure.emailSent, false); assert.ok(failure.deliveryError);
  assert.equal((await f.request(`/shares/${list.id}`, { credential: failure.invitation.token })).status, 200);
});

test('Private encrypted blobs accept maximum-size envelopes and remain inaccessible to participants', async t => {
  const f = await fixture(t); const id = `attachment-${randomUUID()}`;
  const envelope = { version: 1, salt: 'ab'.repeat(16), nonce: 'cd'.repeat(12), ciphertext: 'ef'.repeat(7 * 1024 * 1024) };
  assert.equal((await f.request(`/blobs/${id}`, { method: 'PUT', body: envelope })).status, 200);
  assert.deepEqual((await f.request('/blobs')).data, [id]); assert.deepEqual((await f.request(`/blobs/${id}`)).data, envelope);
  const list = await f.create(); const invited = await f.invite(list, 'editor');
  assert.equal((await f.request(`/blobs/${id}`, { credential: invited.invitation.token })).status, 401);
});
