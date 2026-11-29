import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Task, TaskStatus } from '../../domain/entities/task';
import { taskRepository } from '../repositories/taskRepository';

let memoryGoogleConfig: { token: string; listId: string; autoSync: boolean } | null = null;
const isNativeRuntime = () => typeof navigator !== 'undefined' && navigator.product === 'ReactNative';
export async function getGoogleTasksConfig() {
  if (isNativeRuntime()) {
    try {
      const raw = await AsyncStorage.getItem('@grimorio_google_tasks');
      if (raw) memoryGoogleConfig = JSON.parse(raw);
    } catch {}
  }
  return memoryGoogleConfig;
}
export async function saveGoogleTasksConfig(config: { token: string; listId: string; autoSync: boolean } | null) {
  memoryGoogleConfig = config;
  if (isNativeRuntime()) {
    try {
      if (config) await AsyncStorage.setItem('@grimorio_google_tasks', JSON.stringify(config));
      else await AsyncStorage.removeItem('@grimorio_google_tasks');
    } catch {}
  }
}

interface GoogleTask { id: string; title: string; notes?: string; due?: string; status: 'completed' | 'needsAction'; updated: string; deleted?: boolean; etag: string }
export async function syncGoogleTasks(token: string, listId: string, selectedIds: string[]) {
  if (!token.trim() || !listId.trim()) throw new Error('Informe um token OAuth com escopo tasks e o ID da lista.');
  const base = `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(listId)}/tasks`;
  const request = async (suffix: string, init: RequestInit = {}) => {
    const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch(base + suffix, { ...init, signal: controller.signal, headers: { Authorization: `Bearer ${token.trim()}`, 'Content-Type': 'application/json', ...init.headers } });
      if (!response.ok) throw new Error(response.status === 401 ? 'Token Google expirado. Autorize novamente e tente de novo.' : response.status === 412 ? 'A tarefa mudou no Google. Sincronize novamente para revisar o conflito.' : `Google Tasks: falha ${response.status}.`);
      return await response.json();
    } finally { clearTimeout(timeout); }
  };
  const remote: GoogleTask[] = []; let page = '';
  do {
    const result = await request(`?maxResults=100&showCompleted=true&showHidden=true&showDeleted=true${page ? `&pageToken=${encodeURIComponent(page)}` : ''}`) as { items?: GoogleTask[]; nextPageToken?: string };
    remote.push(...result.items ?? []); page = result.nextPageToken ?? '';
    if (remote.length > 5000) throw new Error('Lista externa excede 5000 tarefas.');
  } while (page);
  const tasks = await taskRepository.getTasks(); const conflicts: string[] = []; let imported = 0, exported = 0;
  const fields = (r: GoogleTask) => ({ title: r.title || 'Sem título', notes: r.notes || '', dueDate: r.due?.slice(0, 10) || '', status: (r.status === 'completed' ? 'done' : 'todo') as TaskStatus });
  const link = (r: GoogleTask) => ({ provider: 'google' as const, listId, id: r.id, syncedAt: new Date().toISOString(), remoteUpdated: r.updated });
  const body = (t: Task) => JSON.stringify({ title: t.title, notes: t.notes ?? '', due: t.dueDate ? `${t.dueDate}T00:00:00.000Z` : null, status: t.status === 'done' ? 'completed' : 'needsAction' });
  for (const r of remote) {
    const local = tasks.find(t => t.externalTask?.listId === listId && t.externalTask.id === r.id);
    if (r.deleted) { if (local) conflicts.push(`${local.title}: removida no Google; cópia local preservada.`); continue; }
    if (!local) { await taskRepository.createTask({ ...fields(r), title: r.title || 'Sem título', priority: 'Média', category: 'Outros', estimatedMinutes: 30, externalTask: link(r) }); imported++; continue; }
    const localChanged = Date.parse(local.updatedAt) > Date.parse(local.externalTask!.syncedAt);
    const remoteChanged = r.updated !== local.externalTask!.remoteUpdated;
    if (localChanged && remoteChanged) { conflicts.push(`${local.title}: editada nos dois serviços; versões preservadas.`); continue; }
    if (remoteChanged) { await taskRepository.updateTask(local.id, { ...fields(r), externalTask: link(r) }, local.updatedAt); imported++; }
    else if (localChanged) {
      const updated = await request(`/${encodeURIComponent(r.id)}`, { method: 'PATCH', headers: { 'If-Match': r.etag }, body: body(local) }) as GoogleTask;
      await taskRepository.updateTask(local.id, { externalTask: link(updated) }, local.updatedAt); exported++;
    }
  }
  for (const task of tasks.filter(t => selectedIds.includes(t.id) && !t.externalTask && !t.archived)) {
    const created = await request('', { method: 'POST', body: body(task) }) as GoogleTask;
    await taskRepository.updateTask(task.id, { externalTask: link(created) }, task.updatedAt); exported++;
  }
  return { imported, exported, conflicts };
}
