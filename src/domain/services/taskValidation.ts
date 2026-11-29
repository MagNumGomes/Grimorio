import type { CreateProjectDTO, CreateTaskDTO, UpdateTaskDTO, TaskPriority, TaskCategory, TaskStatus } from '../entities/task';
import { validateAttachments } from './attachmentValidation';

export interface ValidationResult { isValid: boolean; errors: Record<string, string> }
export const VALID_PRIORITIES: TaskPriority[] = ['Alta', 'Média', 'Baixa'];
export const VALID_CATEGORIES: TaskCategory[] = ['Estudos', 'Trabalho', 'Pessoal', 'Organização', 'Bem-estar', 'Grimório', 'Outros'];
export const VALID_STATUSES = ['todo', 'in_progress', 'done'] as const;

export function isValidDateFormat(value: string): boolean {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  return year >= 1 && date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}
export function isValidTimeFormat(value: string): boolean {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}
const result = (errors: Record<string, string>): ValidationResult => ({ isValid: !Object.keys(errors).length, errors });
const text = (value: unknown, max: number, required = false) =>
  value === undefined ? !required : typeof value === 'string' && value.trim().length <= max && (!required || value.trim().length > 0);

export function deriveTaskStatusFromSubtasks(
  subtasks: { completed?: boolean; status?: TaskStatus }[],
  fallbackStatus: TaskStatus = 'todo'
): TaskStatus {
  if (!subtasks.length) return fallbackStatus;
  const statuses = subtasks.map(s => s.status ?? (s.completed ? 'done' : 'todo'));
  if (statuses.every(st => st === 'done')) return 'done';
  if (statuses.some(st => st === 'done' || st === 'in_progress')) return 'in_progress';
  return 'todo';
}

export function validateCreateProjectInput(input: Partial<CreateProjectDTO>): ValidationResult {
  const errors: Record<string, string> = {};
  if (!text(input.name, 60, true)) errors.name = 'Informe um nome de projeto de até 60 caracteres.';
  if (!text(input.description, 300)) errors.description = 'A descrição deve ter até 300 caracteres.';
  if (!text(input.folder, 60)) errors.folder = 'A pasta deve ter até 60 caracteres.';
  if (input.color !== undefined && (typeof input.color !== 'string' || !/^#([\da-f]{3}|[\da-f]{6})$/i.test(input.color))) errors.color = 'Cor hexadecimal inválida.';
  if (!text(input.icon, 2)) errors.icon = 'O ícone deve ser um símbolo curto.';
  return result(errors);
}

function validateTask(input: Partial<CreateTaskDTO | UpdateTaskDTO>, creating: boolean): ValidationResult {
  const errors: Record<string, string> = {};
  if (input.predecessorIds !== undefined && (!Array.isArray(input.predecessorIds) || input.predecessorIds.length > 200 || input.predecessorIds.some(id => !text(id, 120, true)) || new Set(input.predecessorIds).size !== input.predecessorIds.length)) errors.predecessorIds = 'Predecessoras inválidas ou duplicadas.';
  if (input.earliestDate !== undefined && input.earliestDate !== '' && (!isValidDateFormat(input.earliestDate) || (!!input.dueDate && input.earliestDate > input.dueDate))) errors.earliestDate = 'Início flexível inválido ou posterior ao prazo.';
  if (input.relativePriority !== undefined && (!Number.isInteger(input.relativePriority) || Math.abs(input.relativePriority) > 1000)) errors.relativePriority = 'Prioridade relativa: inteiro entre -1000 e 1000.';
  if (!text(input.delayReason, 500)) errors.delayReason = 'Motivo do atraso: até 500 caracteres.';
  for (const key of ['scheduledStart', 'scheduledEnd'] as const) if (input[key] !== undefined && input[key] !== '' && !Number.isFinite(Date.parse(input[key]!))) errors[key] = 'Horário planejado inválido.';
  if (input.scheduledStart && input.scheduledEnd && input.scheduledEnd <= input.scheduledStart) errors.scheduledEnd = 'Fim deve ser posterior ao início.';
  if (input.externalTask !== undefined) {
    const e = input.externalTask;
    if (!e || e.provider !== 'google' || !text(e.id, 1024, true) || !text(e.listId, 1024, true) || !Number.isFinite(Date.parse(e.syncedAt)) || !Number.isFinite(Date.parse(e.remoteUpdated))) errors.externalTask = 'Vínculo externo inválido.';
  }
  if (input.attachments !== undefined) { const error = validateAttachments(input.attachments); if (error) errors.attachments = error; }
  if ((creating || input.title !== undefined) && !text(input.title, 120, true)) errors.title = 'O título do ritual é obrigatório e deve ter até 120 caracteres.';
  if (!text(input.description, 500)) errors.description = 'A descrição deve ter até 500 caracteres.';
  if (input.dueDate !== undefined && (typeof input.dueDate !== 'string' || (input.dueDate !== '' && !isValidDateFormat(input.dueDate.trim())))) errors.dueDate = 'Data inválida. Use AAAA-MM-DD.';
  if (input.dueTime !== undefined && (typeof input.dueTime !== 'string' || (input.dueTime !== '' && !isValidTimeFormat(input.dueTime.trim())))) errors.dueTime = 'Horário inválido. Use HH:MM.';
  if ((creating || input.priority !== undefined) && !VALID_PRIORITIES.includes(input.priority!)) errors.priority = 'Prioridade inválida.';
  if ((creating || input.category !== undefined) && !VALID_CATEGORIES.includes(input.category!)) errors.category = 'Categoria inválida.';
  if ((creating || input.estimatedMinutes !== undefined) && (!Number.isInteger(input.estimatedMinutes) || input.estimatedMinutes! < 1 || input.estimatedMinutes! > 1440)) errors.estimatedMinutes = 'Informe entre 1 e 1440 minutos inteiros.';
  if (input.status !== undefined && !VALID_STATUSES.includes(input.status)) errors.status = 'Status inválido.';
  if (input.projectId !== undefined && input.projectId !== null && !text(input.projectId, 120, true)) errors.projectId = 'Projeto inválido.';
  if ('archived' in input && typeof input.archived !== 'boolean') errors.archived = 'Arquivamento inválido.';
  if (!text(input.notes, 20000) || !text(input.comments, 10000)) errors.notes = 'Notas: até 20000 caracteres; comentários: até 10000.';
  if (input.commentEntries !== undefined) {
    if (!Array.isArray(input.commentEntries) || input.commentEntries.length > 200 || input.commentEntries.some(c =>
      !c || !text(c.id, 120, true) || !text(c.author, 60, true) || !text(c.text, 2000, true) || typeof c.createdAt !== 'string' || !Number.isFinite(Date.parse(c.createdAt))
    )) errors.comments = 'Histórico de comentários inválido.';
  }
  if (!text(input.folder, 60) || !text(input.context, 60)) errors.context = 'Pasta e contexto: até 60 caracteres.';
  if (input.energy !== undefined && !['low', 'medium', 'high'].includes(input.energy)) errors.energy = 'Energia inválida.';
  for (const key of ['important', 'urgent', 'skipped'] as const) if (input[key] !== undefined && typeof input[key] !== 'boolean') errors[key] = 'Valor booleano inválido.';
  if (input.actualMinutes !== undefined && (!Number.isFinite(input.actualMinutes) || input.actualMinutes < 0 || input.actualMinutes > 1000000)) errors.actualMinutes = 'Tempo real inválido.';
  if (input.difficulty !== undefined && (!Number.isInteger(input.difficulty) || input.difficulty < 1 || input.difficulty > 5)) errors.difficulty = 'Dificuldade: de 1 a 5.';
  if (input.tags !== undefined && (!Array.isArray(input.tags) || input.tags.length > 30 || input.tags.some(t => !t || !text(t.name, 30, true) || typeof t.color !== 'string' || !/^#[\da-f]{6}$/i.test(t.color)))) errors.tags = 'Use até 30 tags com nome e cor hexadecimal.';
  if (Array.isArray(input.tags) && !errors.tags && new Set(input.tags.map(t => t.name)).size !== input.tags.length) errors.tags = 'As tags devem ter nomes distintos.';
  if (input.projectIds !== undefined && (!Array.isArray(input.projectIds) || input.projectIds.length > 100 || input.projectIds.some(p => !text(p, 120, true)) || new Set(input.projectIds).size !== input.projectIds.length)) errors.projectIds = 'Projetos inválidos ou duplicados.';
  if (input.goalId != null && !text(input.goalId, 120, true)) errors.goalId = 'Meta inválida.';
  if (input.reminderMinutes !== undefined && (!Array.isArray(input.reminderMinutes) || input.reminderMinutes.length > 10 || input.reminderMinutes.some(n => !Number.isInteger(n) || n < 0 || n > 525600) || new Set(input.reminderMinutes).size !== input.reminderMinutes.length)) errors.reminderMinutes = 'Use até 10 alertas distintos em minutos antes do prazo.';
  if (input.reminderMinutes?.length && (creating || input.dueDate !== undefined) && !input.dueDate) errors.dueDate = 'Defina um prazo para configurar os alertas.';
  if (input.locationReminder != null) {
    const l = input.locationReminder;
    if (!Number.isFinite(l.latitude) || Math.abs(l.latitude) > 90 || !Number.isFinite(l.longitude) || Math.abs(l.longitude) > 180 || !Number.isFinite(l.radius) || l.radius < 100 || l.radius > 10000 || !text(l.label, 120, true)) errors.locationReminder = 'Local inválido; raio entre 100 e 10000 metros.';
  }
  if (input.occurrenceDate !== undefined && !isValidDateFormat(input.occurrenceDate)) errors.occurrenceDate = 'Data da ocorrência inválida.';
  if (input.seriesId !== undefined && !text(input.seriesId, 120, true)) errors.seriesId = 'Série inválida.';
  if (input.recurrence != null) {
    const r = input.recurrence;
    if (!['daily', 'weekly', 'monthly', 'yearly', 'custom'].includes(r.frequency) || !Number.isInteger(r.interval) || r.interval < 1 || r.interval > 365 || !isValidDateFormat(r.anchorDate) || (r.until !== undefined && (!isValidDateFormat(r.until) || r.until < r.anchorDate)) || !Array.isArray(r.excludedDates) || r.excludedDates.length > 366 || r.excludedDates.some(d => !isValidDateFormat(d))) errors.recurrence = 'Recorrência inválida: confira intervalo, início, fim e exceções.';
    if (creating && !input.dueDate) errors.dueDate = 'Uma tarefa recorrente precisa de prazo.';
  }
  if (input.subtasks !== undefined) {
    if (!Array.isArray(input.subtasks) || input.subtasks.length > 200 || input.subtasks.some(s =>
      !s ||
      !text(s.title, 120, true) ||
      (s.assigneeId !== undefined && !text(s.assigneeId, 120)) ||
      (s.completed !== undefined && typeof s.completed !== 'boolean') ||
      (s.id !== undefined && !text(s.id, 120, true)) ||
      (s.status !== undefined && !VALID_STATUSES.includes(s.status)) ||
      (s.dueDate !== undefined && s.dueDate !== '' && !isValidDateFormat(s.dueDate.trim())) ||
      (s.parentId !== undefined && s.parentId !== '' && !text(s.parentId, 120, true))
    )) {
      errors.subtasks = 'Use até 200 subtarefas válidas com títulos de 1 a 120 caracteres e prazos AAAA-MM-DD.';
    } else {
      const ids = input.subtasks.flatMap(s => s.id ? [s.id] : []);
      if (new Set(ids).size !== ids.length) errors.subtasks = 'Subtarefas duplicadas.';
      else {
        const byId = new Map(input.subtasks.filter(s => s.id).map(s => [s.id!, s]));
        for (const sub of input.subtasks) {
          if (!sub.parentId) continue;
          if (sub.id && sub.parentId === sub.id) { errors.subtasks = 'Uma subtarefa não pode ser filha de si mesma.'; break; }
          if (!byId.has(sub.parentId)) { errors.subtasks = 'Subtarefa superior inexistente.'; break; }
          const visited = new Set<string>(sub.id ? [sub.id] : []);
          let cursor: string | undefined = sub.parentId;
          while (cursor) {
            if (visited.has(cursor)) { errors.subtasks = 'Hierarquia de subtarefas não pode conter ciclos.'; break; }
            visited.add(cursor);
            cursor = byId.get(cursor)?.parentId;
          }
          if (errors.subtasks) break;
        }
      }
    }
  }
  return result(errors);
}
export const validateCreateTaskInput = (input: Partial<CreateTaskDTO>) => validateTask(input, true);
export const validateUpdateTaskInput = (input: Partial<UpdateTaskDTO>) => validateTask(input, false);
