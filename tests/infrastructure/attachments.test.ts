import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, randomBytes } from 'node:crypto';
import { AttachmentRepository, fromBase64, toBase64 } from '../../src/infrastructure/attachments/attachmentRepository';
import { TaskRepository } from '../../src/infrastructure/repositories/taskRepository';
import { encryptDocument, decryptDocument } from '../../src/infrastructure/sync/encryption';
import { MAX_ATTACHMENT_BYTES } from '../../src/domain/entities/capture';
import { validateAttachments } from '../../src/domain/services/attachmentValidation';

function repository() {
  const files = new Map<string, Uint8Array>();
  const repo = new AttachmentRepository({ get: async id => files.get(id) ?? null, put: async (id, bytes) => { files.set(id, bytes.slice()); } });
  return { repo, files };
}

test('Attachment bytes and metadata survive persistence, removal, undo and cross-device import', async () => {
  const a = repository(), b = repository(); const bytes = new TextEncoder().encode('nome,valor\nTeste,42');
  const attachment = await a.repo.add(`attachment-${randomUUID()}`, 'tabela.csv', 'text/csv', bytes);
  const values = new Map<string, string>(); const storage = { getItem: async (key: string) => values.get(key) ?? null, setItem: async (key: string, value: string) => { values.set(key, value); } };
  let tasks = new TaskRepository(storage);
  const task = await tasks.createTask({ title: 'Planilha', priority: 'Média', category: 'Trabalho', estimatedMinutes: 30, attachments: [attachment] });
  tasks = new TaskRepository(storage); assert.deepEqual((await tasks.getTasks()).find(t => t.id === task.id)?.attachments, [attachment]);
  await tasks.updateTask(task.id, { attachments: [] }); await tasks.undo();
  assert.deepEqual((await tasks.getTasks()).find(t => t.id === task.id)?.attachments, [attachment]);
  assert.deepEqual(await a.repo.read(attachment), bytes);
  await b.repo.import(attachment, fromBase64(toBase64(await a.repo.read(attachment))));
  assert.deepEqual(await b.repo.read(attachment), bytes);
  await assert.rejects(b.repo.import(attachment, new Uint8Array(bytes.length)), /não corresponde/);
  b.files.set(attachment.id, new Uint8Array(bytes.length)); await assert.rejects(b.repo.read(attachment), /corrompido/);
  b.files.delete(attachment.id); await assert.rejects(b.repo.read(attachment), /não está disponível/);
});

test('Attachments enforce size, unique identifiers and safe filenames before storage', async () => {
  const { repo, files } = repository(); const id = `attachment-${randomUUID()}`;
  await assert.rejects(repo.add(id, '../planilha.csv', 'text/csv', new Uint8Array(2)));
  await assert.rejects(repo.add(id, 'planilha.csv', 'text/csv', new Uint8Array(0)));
  await assert.rejects(repo.add(id, 'planilha.csv', 'text/csv', new Uint8Array(MAX_ATTACHMENT_BYTES + 1)));
  assert.equal(files.size, 0);
  const attachment = await repo.add(id, 'nota.m4a', 'audio/mp4', new Uint8Array(10), 2.5);
  assert.ok(validateAttachments([attachment, attachment]));
  assert.ok(validateAttachments([{ ...attachment, kind: 'image' }]));
  assert.throws(() => fromBase64('not valid!')); assert.throws(() => fromBase64('YQ='));
});

test('A maximum-size attachment can be encoded and encrypted without corrupting binary data', async () => {
  const bytes = new Uint8Array(MAX_ATTACHMENT_BYTES); bytes[0] = 255; bytes[bytes.length - 1] = 127;
  const envelope = await encryptDocument({ base64: toBase64(bytes) }, 'senha-anexos-segura', randomBytes);
  const decoded = await decryptDocument(envelope, 'senha-anexos-segura') as { base64: string };
  assert.deepEqual(fromBase64(decoded.base64), bytes);
  await assert.rejects(decryptDocument({ ...envelope, ciphertext: `ff${envelope.ciphertext.slice(2)}` }, 'senha-anexos-segura'));
});
