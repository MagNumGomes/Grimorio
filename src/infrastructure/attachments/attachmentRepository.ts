import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import type { Attachment } from '../../domain/entities/capture';
import { attachmentMimeType, validateAttachments } from '../../domain/services/attachmentValidation';

export interface AttachmentStorage {
  get(id: string): Promise<Uint8Array | null>;
  put(id: string, bytes: Uint8Array): Promise<void>;
}
export const contentHash = (bytes: Uint8Array) => bytesToHex(sha256(bytes));
export function toBase64(bytes: Uint8Array): string {
  let binary = ''; for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}
export function fromBase64(value: string): Uint8Array {
  if (typeof value !== 'string' || value.length > 7 * 1024 * 1024 || value.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(value)) throw new Error('Conteúdo do anexo inválido.');
  return Uint8Array.from(atob(value), c => c.charCodeAt(0));
}
export class AttachmentRepository {
  private readonly storage: AttachmentStorage;
  constructor(storage: AttachmentStorage) { this.storage = storage; }
  async add(id: string, name: string, reportedType: string | undefined, bytes: Uint8Array, durationSeconds?: number): Promise<Attachment> {
    const mimeType = attachmentMimeType(name, reportedType);
    const attachment: Attachment = { id, name, mimeType, size: bytes.byteLength, sha256: contentHash(bytes), kind: mimeType.startsWith('image/') ? 'image' : mimeType.startsWith('audio/') ? 'audio' : 'document', createdAt: new Date().toISOString(), ...(durationSeconds ? { durationSeconds } : {}) };
    const error = validateAttachments([attachment]); if (error) throw new Error(error);
    await this.storage.put(id, bytes); return attachment;
  }
  async read(attachment: Attachment): Promise<Uint8Array> {
    const error = validateAttachments([attachment]); if (error) throw new Error(error);
    const bytes = await this.storage.get(attachment.id);
    if (!bytes) throw new Error(`O arquivo “${attachment.name}” não está disponível neste dispositivo. Sincronize os anexos ou abra a lista compartilhada.`);
    if (bytes.byteLength !== attachment.size || contentHash(bytes) !== attachment.sha256) throw new Error('O conteúdo do anexo está corrompido.');
    return bytes;
  }
  async has(attachment: Attachment): Promise<boolean> { return (await this.storage.get(attachment.id)) !== null; }
  async import(attachment: Attachment, bytes: Uint8Array) {
    const error = validateAttachments([attachment]); if (error) throw new Error(error);
    if (bytes.byteLength !== attachment.size || contentHash(bytes) !== attachment.sha256) throw new Error('O conteúdo recebido não corresponde ao anexo.');
    await this.storage.put(attachment.id, bytes);
  }
}
