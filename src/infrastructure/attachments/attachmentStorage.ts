import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import * as Crypto from 'expo-crypto';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { AttachmentRepository, type AttachmentStorage } from './attachmentRepository';
import { MAX_ATTACHMENT_BYTES, type Attachment } from '../../domain/entities/capture';

function safeId(id: string) { if (!/^attachment-[\da-f-]{36}$/.test(id)) throw new Error('Identificador de anexo inválido.'); return id; }
function localFile(id: string) { return new File(Paths.document, 'attachments', safeId(id)); }
let database: Promise<IDBDatabase> | undefined;
function webDatabase() {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('grimorio-attachments', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('files');
    request.onsuccess = () => resolve(request.result); request.onerror = () => reject(new Error('Não foi possível abrir o armazenamento de anexos.'));
  }).catch(error => { database = undefined; throw error; });
  return database;
}
const storage: AttachmentStorage = {
  async get(id) {
    safeId(id);
    if (Platform.OS !== 'web') { const file = localFile(id); return file.exists ? file.bytes() : null; }
    const db = await webDatabase();
    return new Promise((resolve, reject) => { const tx = db.transaction('files', 'readonly'); const request = tx.objectStore('files').get(id); request.onsuccess = () => resolve(request.result ? new Uint8Array(request.result) : null); request.onerror = () => reject(request.error); });
  },
  async put(id, bytes) {
    safeId(id);
    if (Platform.OS !== 'web') {
      const directory = new Directory(Paths.document, 'attachments'); directory.create({ idempotent: true, intermediates: true });
      const temporary = new File(directory, `${id}.tmp`); temporary.write(bytes);
      const target = localFile(id); if (target.exists) target.delete(); temporary.move(target); return;
    }
    const db = await webDatabase();
    await new Promise<void>((resolve, reject) => { const tx = db.transaction('files', 'readwrite'); tx.objectStore('files').put(bytes.slice().buffer, id); tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); tx.onabort = () => reject(new Error('Gravação de anexo cancelada.')); });
  },
};
export const attachmentRepository = new AttachmentRepository(storage);
export async function importAttachmentUri(uri: string, name: string, mimeType?: string, durationSeconds?: number) {
  const bytes = Platform.OS === 'web' ? new Uint8Array(await (await fetch(uri)).arrayBuffer()) : await new File(uri).bytes();
  return attachmentRepository.add(`attachment-${Crypto.randomUUID()}`, name.replace(/[/\\\x00-\x1f]/g, '_').slice(0, 180), mimeType, bytes, durationSeconds);
}
export async function pickAttachments(): Promise<Attachment[]> {
  if (Platform.OS === 'android') {
    const picker = await import('@react-native-documents/picker');
    try {
      const assets = await picker.pick({ allowMultiSelection: true, type: ['image/*', 'application/pdf', 'text/csv', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.oasis.opendocument.spreadsheet', 'audio/*'] });
      if (assets.length > 20 || assets.some(a => a.size && a.size > MAX_ATTACHMENT_BYTES)) throw new Error('Selecione até 20 arquivos, com até 5 MB cada.');
      const result: Attachment[] = [];
      for (const asset of assets) {
        const name = (asset.name ?? 'arquivo').replace(/[/\\\x00-\x1f]/g, '_');
        const [copy] = await picker.keepLocalCopy({ destination: 'cachesDirectory', files: [{ uri: asset.uri, fileName: `${Crypto.randomUUID()}-${name}` }] });
        if (copy.status !== 'success') throw new Error('Não foi possível copiar o arquivo selecionado.');
        try { result.push(await importAttachmentUri(copy.localUri, name, asset.type ?? undefined)); }
        finally { const temporary = new File(copy.localUri); if (temporary.exists) temporary.delete(); }
      }
      return result;
    } catch (error) { if (picker.isErrorWithCode(error) && error.code === picker.errorCodes.OPERATION_CANCELED) return []; throw error; }
  }
  const result = await DocumentPicker.getDocumentAsync({ type: ['image/*', 'application/pdf', 'text/csv', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.oasis.opendocument.spreadsheet', 'audio/*'], copyToCacheDirectory: true, multiple: true });
  if (result.canceled) return [];
  if (result.assets.length > 20 || result.assets.some(a => a.size && a.size > MAX_ATTACHMENT_BYTES)) throw new Error('Selecione até 20 arquivos, com até 5 MB cada.');
  const attachments: Attachment[] = [];
  try { for (const asset of result.assets) attachments.push(await importAttachmentUri(asset.uri, asset.name, asset.mimeType)); }
  finally { if (Platform.OS === 'web') result.assets.forEach(asset => { if (asset.uri.startsWith('blob:')) URL.revokeObjectURL(asset.uri); }); }
  return attachments;
}
export async function attachmentUri(attachment: Attachment): Promise<{ uri: string; release: () => void }> {
  const bytes = await attachmentRepository.read(attachment);
  if (Platform.OS !== 'web') return { uri: localFile(attachment.id).uri, release: () => {} };
  const uri = URL.createObjectURL(new Blob([bytes.slice().buffer], { type: attachment.mimeType }));
  return { uri, release: () => URL.revokeObjectURL(uri) };
}
export async function openAttachment(attachment: Attachment) {
  const source = await attachmentUri(attachment);
  if (Platform.OS === 'web') {
    const link = document.createElement('a'); link.href = source.uri; link.download = attachment.name; link.click(); setTimeout(source.release, 10000);
  } else {
    // Keep an extension for Android applications that infer document type from the filename.
    const file = new File(Paths.cache, attachment.name); file.write(await attachmentRepository.read(attachment));
    if (!await Sharing.isAvailableAsync()) throw new Error('Nenhum aplicativo disponível para abrir o anexo.');
    await Sharing.shareAsync(file.uri, { mimeType: attachment.mimeType, dialogTitle: attachment.name });
  }
}
