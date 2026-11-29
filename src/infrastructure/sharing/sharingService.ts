import { Platform, Share } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { utf8ToBytes } from '@noble/hashes/utils.js';
import type { Task, CreateTaskDTO, UpdateTaskDTO } from '../../domain/entities/task';
import type { SharedAccess, SharedList, ShareSummary } from '../../domain/entities/sharing';
import { parseSharedList, serverURL, sharedTaskFields, validateSharedAccess } from '../../domain/services/sharing';
import { contentHash, toBase64, fromBase64 } from '../attachments/attachmentRepository';
import { attachmentRepository } from '../attachments/attachmentStorage';
import { getSyncSettings } from '../sync/syncService';

let invitations: SharedAccess[] = [];
export function invitationLink(access: SharedAccess, base = Platform.OS === 'web' ? `${window.location.origin}/` : 'grimorio://invite') {
  const encoded = toBase64(utf8ToBytes(JSON.stringify(access))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${base.split('#')[0]}#invite=${encoded}`;
}
export function parseInvitation(link: string): SharedAccess {
  if (link.length > 4096) throw new Error('Convite inválido.');
  const url = new URL(link.trim()); const encoded = new URLSearchParams(url.hash.slice(1)).get('invite');
  if (!encoded || !/^[\w-]+$/.test(encoded)) throw new Error('Cole o link completo do convite.');
  const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
  return validateSharedAccess(JSON.parse(new TextDecoder().decode(fromBase64(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')))));
}
export async function savedInvitations() {
  if (Platform.OS !== 'web') { const raw = await SecureStore.getItemAsync('grimorio-invitations'); if (raw) invitations = JSON.parse(raw).map(validateSharedAccess); }
  return [...invitations];
}
export async function rememberInvitation(access: SharedAccess) {
  const current = await savedInvitations(); invitations = [...current.filter(a => a.server !== access.server || a.shareId !== access.shareId), validateSharedAccess(access)].slice(-20);
  if (Platform.OS !== 'web') await SecureStore.setItemAsync('grimorio-invitations', JSON.stringify(invitations));
}
export async function forgetInvitation(access: SharedAccess) {
  invitations = (await savedInvitations()).filter(a => a.server !== access.server || a.shareId !== access.shareId);
  if (Platform.OS !== 'web') await SecureStore.setItemAsync('grimorio-invitations', JSON.stringify(invitations));
  await clearSharedCache(access);
}
export async function sharingRequest(access: Pick<SharedAccess, 'server' | 'token'>, path: string, init: RequestInit = {}, signal?: AbortSignal): Promise<unknown> {
  const controller = new AbortController(); const abort = () => controller.abort(); signal?.addEventListener('abort', abort);
  if (signal?.aborted) controller.abort();
  const timeout = setTimeout(abort, 30000);
  try {
    const response = await fetch(`${serverURL(access.server)}${path}`, { ...init, signal: controller.signal, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access.token}`, ...init.headers } });
    const result = await response.json();
    if (!response.ok) throw Object.assign(new Error(result?.error ?? `Falha de compartilhamento (${response.status}).`), { status: response.status });
    return result;
  } finally { clearTimeout(timeout); signal?.removeEventListener('abort', abort); }
}
export async function ownerConnection() { const config = await getSyncSettings(); return config ? { server: config.url, token: config.token } : null; }
export async function ownedShares(): Promise<ShareSummary[]> { const owner = await ownerConnection(); return owner ? await sharingRequest(owner, '/shares') as ShareSummary[] : []; }
export async function readSharedList(access: SharedAccess, since?: number, signal?: AbortSignal) { return parseSharedList(await sharingRequest(access, `/shares/${access.shareId}${since === undefined ? '' : `?since=${since}`}`, {}, signal)); }
const cacheKey = (access: SharedAccess) => `@grimorio_share_${contentHash(utf8ToBytes(`${access.server}:${access.shareId}:${access.token}`))}`;
export async function cacheSharedList(access: SharedAccess, list: SharedList) { await AsyncStorage.setItem(cacheKey(access), JSON.stringify(list)); }
export async function cachedSharedList(access: SharedAccess) { const raw = await AsyncStorage.getItem(cacheKey(access)); return raw ? parseSharedList(JSON.parse(raw)) : null; }
export async function clearSharedCache(access: SharedAccess) { await AsyncStorage.removeItem(cacheKey(access)); }
export async function allCachedSharedLists(): Promise<SharedList[]> {
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter(k => k.startsWith('@grimorio_share_'));
    if (!keys.length) return [];
    const pairs = await AsyncStorage.multiGet(keys);
    return pairs.flatMap(([, raw]) => {
      if (!raw) return [];
      try { return [parseSharedList(JSON.parse(raw))]; } catch { return []; }
    });
  } catch { return []; }
}
export async function uploadSharedAttachments(access: SharedAccess, list: SharedList) {
  const attachments = [...new Map(list.tasks.flatMap(t => t.attachments ?? []).map(a => [a.id, a])).values()];
  for (const a of attachments) if (await attachmentRepository.has(a)) await sharingRequest(access, `/shares/${access.shareId}/attachments/${a.id}`, { method: 'PUT', body: JSON.stringify({ base64: toBase64(await attachmentRepository.read(a)) }) });
}
export async function downloadSharedAttachments(access: SharedAccess, list: SharedList) {
  const attachments = [...new Map(list.tasks.flatMap(t => t.attachments ?? []).map(a => [a.id, a])).values()];
  for (const a of attachments) if (!await attachmentRepository.has(a)) { const result = await sharingRequest(access, `/shares/${access.shareId}/attachments/${a.id}`) as { base64: string }; await attachmentRepository.import(a, fromBase64(result.base64)); }
}
export async function createSharedList(title: string, ownerName: string, tasks: Task[]) {
  const owner = await ownerConnection(); if (!owner) throw new Error('Configure o servidor em Foco → Nuvem antes de compartilhar.');
  for (const task of tasks) for (const a of task.attachments ?? []) await attachmentRepository.read(a);
  if (tasks.some(t => t.predecessorIds?.some(id => !tasks.some(parent => parent.id === id)))) throw new Error('Selecione também as predecessoras das tarefas compartilhadas.');
  const list = parseSharedList(await sharingRequest(owner, '/shares', { method: 'POST', body: JSON.stringify({ title, ownerName, sourceIds: tasks.map(t => t.id), tasks: tasks.map(task => sharedTaskFields({ ...task, subtasks: task.subtasks.map(s => ({ ...s, assigneeId: undefined })) })) }) }));
  const access = { ...owner, shareId: list.id }; let attachmentError: string | undefined;
  try { await uploadSharedAttachments(access, list); }
  catch (e) { attachmentError = `Lista criada, mas há anexos pendentes: ${(e as Error).message}. Use “Reenviar anexos locais pendentes”.`; }
  return { access, list, attachmentError };
}
export async function updateSharedTask(access: SharedAccess, revision: number, taskId: string, dto: UpdateTaskDTO) {
  return parseSharedList(await sharingRequest(access, `/shares/${access.shareId}/tasks/${taskId}`, { method: 'PATCH', headers: { 'If-Match': String(revision) }, body: JSON.stringify(sharedTaskFields(dto)) }));
}
export async function createSharedTask(access: SharedAccess, revision: number, dto: CreateTaskDTO) {
  return parseSharedList(await sharingRequest(access, `/shares/${access.shareId}/tasks`, { method: 'POST', headers: { 'If-Match': String(revision) }, body: JSON.stringify(sharedTaskFields(dto)) }));
}
export async function registerSharedPushToken(access: SharedAccess): Promise<boolean> {
  try {
    const pushToken = await AsyncStorage.getItem('grimorio-push-token');
    if (!pushToken) return false;
    await sharingRequest(access, `/shares/${access.shareId}/push`, { method: 'POST', body: JSON.stringify({ pushToken }) });
    return true;
  } catch { return false; }
}
export async function shareInvitationLink(link: string) { if (Platform.OS === 'web') { if (navigator.share) await navigator.share({ title: 'Convite do Grimório', text: 'Acesse a lista compartilhada', url: link }); else await navigator.clipboard.writeText(link); } else await Share.share({ message: link }); }
