import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { taskRepository, parseState } from '../repositories/taskRepository';
import { snapshot } from '../../domain/services/stateValidation';
import { encryptDocument, decryptDocument, type EncryptedEnvelope } from './encryption';
import { syncAttachments } from './attachmentSync';

export interface SyncSettings { url: string; token: string; password: string }
let settings: SyncSettings | null = null;
let pending: Promise<void> | null = null;
export async function getSyncSettings(): Promise<SyncSettings | null> {
  if (!settings && Platform.OS !== 'web') { const raw = await SecureStore.getItemAsync('grimorio-sync'); if (raw) settings = JSON.parse(raw); }
  return settings;
}
export async function configureSync(value: SyncSettings | null) {
  if (value) {
    const url = new URL(value.url);
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1', '10.0.2.2'].includes(url.hostname))) throw new Error('Use HTTPS para o servidor (HTTP apenas no ambiente local).');
    if (value.password.length < 12 || value.token.length < 32) throw new Error('Senha: mínimo de 12 caracteres. Token: mínimo de 32 caracteres.');
    value = { ...value, url: value.url.replace(/\/$/, '') };
  }
  if (Platform.OS !== 'web') { if (value) await SecureStore.setItemAsync('grimorio-sync', JSON.stringify(value)); else await SecureStore.deleteItemAsync('grimorio-sync'); }
  settings = value;
}
export async function cloudRequest(path: string, init: RequestInit = {}) {
  const config = await getSyncSettings(); if (!config) throw new Error('Configure a sincronização primeiro.');
  const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(`${config.url}${path}`, { ...init, signal: controller.signal, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.token}`, ...init.headers } });
    if (!response.ok && response.status !== 409) throw new Error(`Servidor indisponível ou acesso negado (${response.status}).`);
    return response;
  } finally { clearTimeout(timer); }
}
export function synchronize(): Promise<void> {
  if (pending) return pending;
  pending = (async () => {
    const config = await getSyncSettings(); if (!config) return;
    for (let attempt = 0; attempt < 5; attempt++) {
      const remote: { revision: number; document: EncryptedEnvelope | null } = await (await cloudRequest('/state')).json();
      if (remote.document) {
        const state = parseState(await decryptDocument(remote.document, config.password));
        await taskRepository.mergeRemote(snapshot(state));
      }
      const local = snapshot(await taskRepository.getState());
      await syncAttachments(local, config.password, cloudRequest);
      const document = await encryptDocument(local, config.password, Crypto.getRandomBytes);
      const response = await cloudRequest('/state', { method: 'PUT', headers: { 'If-Match': String(remote.revision) }, body: JSON.stringify({ document }) });
      if (response.status !== 409) return;
    }
    throw new Error('Os dados mudaram durante a sincronização. Uma nova tentativa será feita.');
  })().finally(() => { pending = null; });
  return pending;
}
export async function listBackups(): Promise<string[]> { return (await cloudRequest('/backups')).json(); }
export async function restoreCloudBackup(date: string) {
  const config = await getSyncSettings(); if (!config) throw new Error('Configure a sincronização primeiro.');
  const envelope = await (await cloudRequest(`/backups/${encodeURIComponent(date)}`)).json();
  const state = snapshot(parseState(await decryptDocument(envelope, config.password)));
  await syncAttachments(state, config.password, cloudRequest, false);
  await taskRepository.restoreBackup(state);
}
