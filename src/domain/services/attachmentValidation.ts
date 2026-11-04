import { ATTACHMENT_TYPES, MAX_ATTACHMENT_BYTES, MAX_TASK_ATTACHMENTS, type Attachment } from '../entities/capture';

export function attachmentMimeType(name: string, reported?: string): string {
  const mime = reported?.split(';')[0].toLowerCase();
  if (mime && Object.hasOwn(ATTACHMENT_TYPES, mime)) return mime;
  const extension = name.split('.').at(-1)?.toLowerCase();
  const inferred = Object.entries(ATTACHMENT_TYPES).find(([, extensions]) => extension && extensions.includes(extension));
  if (!inferred) throw new Error('Formato não suportado. Use imagens, PDF, planilhas ou áudio.');
  return inferred[0];
}
export function validateAttachments(value: unknown): string | undefined {
  if (!Array.isArray(value) || value.length > MAX_TASK_ATTACHMENTS) return `Use até ${MAX_TASK_ATTACHMENTS} anexos por tarefa.`;
  const ids = new Set<string>();
  for (const item of value as Attachment[]) {
    if (!item || typeof item.id !== 'string' || !/^attachment-[\da-f-]{36}$/.test(item.id) || ids.has(item.id) || typeof item.name !== 'string' || !item.name.trim() || item.name.length > 180 || /[\x00-\x1f/\\]/.test(item.name) || !Object.hasOwn(ATTACHMENT_TYPES, item.mimeType) || !Number.isInteger(item.size) || item.size <= 0 || item.size > MAX_ATTACHMENT_BYTES || typeof item.sha256 !== 'string' || !/^[\da-f]{64}$/.test(item.sha256) || !Number.isFinite(Date.parse(item.createdAt))) return 'Anexo inválido. Cada arquivo deve ter até 5 MB.';
    const expected = item.mimeType.startsWith('image/') ? 'image' : item.mimeType.startsWith('audio/') ? 'audio' : 'document';
    if (item.kind !== expected || (item.durationSeconds !== undefined && (!Number.isFinite(item.durationSeconds) || item.durationSeconds <= 0 || item.durationSeconds > 86400))) return 'Tipo ou duração do anexo inválido.';
    ids.add(item.id);
  }
  return undefined;
}
