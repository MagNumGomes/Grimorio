import * as Crypto from 'expo-crypto';
import type { Snapshot } from '../../domain/entities/productivity';
import type { Attachment } from '../../domain/entities/capture';
import { attachmentRepository } from '../attachments/attachmentStorage';
import { fromBase64, toBase64 } from '../attachments/attachmentRepository';
import { decryptDocument, encryptDocument } from './encryption';

type Request = (path: string, init?: RequestInit) => Promise<Response>;
export function snapshotAttachments(state: Snapshot): Attachment[] {
  return [...new Map([...state.tasks.flatMap(t => t.attachments ?? []), ...(state.completionHistory ?? []).flatMap(r => r.task.attachments ?? []), ...state.templates.flatMap(t => t.task.attachments ?? [])].map(a => [a.id, a])).values()];
}
export async function syncAttachments(state: Snapshot, password: string, request: Request, upload = true) {
  const attachments = snapshotAttachments(state); if (!attachments.length) return;
  const remoteIds: unknown = await (await request('/blobs')).json();
  if (!Array.isArray(remoteIds) || remoteIds.some(id => typeof id !== 'string')) throw new Error('Lista remota de anexos inválida.');
  const remote = new Set(remoteIds);
  for (const attachment of attachments) {
    const local = await attachmentRepository.has(attachment);
    if (local && !remote.has(attachment.id) && upload) {
      const bytes = await attachmentRepository.read(attachment);
      const envelope = await encryptDocument({ base64: toBase64(bytes) }, password, Crypto.getRandomBytes);
      await request(`/blobs/${attachment.id}`, { method: 'PUT', body: JSON.stringify(envelope) });
    } else if (!local && remote.has(attachment.id)) {
      const content = await decryptDocument(await (await request(`/blobs/${attachment.id}`)).json(), password) as { base64: string };
      await attachmentRepository.import(attachment, fromBase64(content.base64));
    } else if (!local) throw new Error(`Anexo indisponível: ${attachment.name}. Sincronize o dispositivo em que ele foi adicionado.`);
  }
}
