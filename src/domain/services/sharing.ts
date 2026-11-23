import type { CreateTaskDTO, Task, UpdateTaskDTO } from '../entities/task';
import type { SharedAccess, SharedList } from '../entities/sharing';
import { validateCreateTaskInput } from './taskValidation';

export function serverURL(value: string): string {
  const url = new URL(value);
  if (url.username || url.password || url.search || url.hash || (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1', '10.0.2.2'].includes(url.hostname)))) throw new Error('Use uma URL HTTPS válida (HTTP somente no ambiente local).');
  return value.replace(/\/$/, '');
}
export function validateSharedAccess(value: unknown): SharedAccess {
  const access = value as SharedAccess;
  if (!access || typeof access.server !== 'string' || typeof access.shareId !== 'string' || !/^[\da-f-]{36}$/.test(access.shareId) || typeof access.token !== 'string' || !/^[\da-f]{64}$/.test(access.token)) throw new Error('Convite inválido.');
  return { server: serverURL(access.server), shareId: access.shareId, token: access.token };
}
export function parseSharedList(raw: unknown): SharedList {
  const list = raw as SharedList;
  if (!list || !/^[\da-f-]{36}$/.test(list.id) || typeof list.title !== 'string' || list.title.length > 120 || !Number.isInteger(list.revision) || list.revision < 1 || !Array.isArray(list.tasks) || list.tasks.length > 200 || list.tasks.some(t => !t || !validateCreateTaskInput(t).isValid || typeof t.id !== 'string' || !Array.isArray(t.subtasks)) || !Array.isArray(list.members) || !list.currentMember || !['owner', 'viewer', 'editor'].includes(list.currentMember.role) || !Array.isArray(list.comments) || !Array.isArray(list.history)) throw new Error('Resposta de compartilhamento inválida.');
  return list;
}
export function sharedTaskFields(task: Task | CreateTaskDTO | UpdateTaskDTO): Record<string, unknown> {
  const fields: Record<string, unknown> = {};
  for (const key of ['title', 'description', 'notes', 'dueDate', 'dueTime', 'priority', 'category', 'estimatedMinutes', 'status', 'subtasks', 'attachments', 'predecessorIds'] as const) if (task[key] !== undefined) fields[key] = task[key];
  return fields;
}
