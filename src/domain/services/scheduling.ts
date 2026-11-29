import type { Task } from '../entities/task';
import { assertDependencyGraph } from './dependencies';
import { parseDateTime } from '../../shared/utils/dateUtils';
import { isValidDateFormat } from './taskValidation';

export interface BusyInterval { start: number; end: number }
export interface ScheduleSlot extends BusyInterval { taskId: string }
export interface PlanningOptions { startDate: string; days: number; startHour: number; endHour: number; now?: number }
export function planSchedule(tasks: Task[], busy: BusyInterval[], options: PlanningOptions) {
  assertDependencyGraph(tasks);
  if (!isValidDateFormat(options.startDate) || !Number.isInteger(options.days) || options.days < 1 || options.days > 90 || !Number.isInteger(options.startHour) || !Number.isInteger(options.endHour) || options.startHour < 0 || options.endHour > 24 || options.endHour <= options.startHour) throw new Error('Janela de planejamento inválida.');
  const occupied = busy.filter(b => Number.isFinite(b.start) && Number.isFinite(b.end) && b.end > b.start).map(b => ({ ...b }));
  const slots: ScheduleSlot[] = [], unscheduled: { taskId: string; reason: string }[] = [];
  const pending = tasks.filter(t => !t.archived && t.status !== 'done').sort((a, b) => (b.relativePriority ?? 0) - (a.relativePriority ?? 0) || ({ Alta: 0, Média: 1, Baixa: 2 }[a.priority] - { Alta: 0, Média: 1, Baixa: 2 }[b.priority]) || (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));
  const available: BusyInterval[] = [];
  for (let day = 0; day < options.days; day++) {
    const date = parseDateTime(options.startDate, '00:00')!; date.setDate(date.getDate() + day);
    const start = new Date(date), end = new Date(date); start.setHours(options.startHour); end.setHours(options.endHour);
    available.push({ start: Math.max(+start, options.now ?? Date.now()), end: +end });
  }
  const capacity = available.reduce((sum, window) => {
    let cursor = window.start, free = 0;
    for (const event of occupied.slice().sort((a, b) => a.start - b.start)) {
      if (event.end <= cursor || event.start >= window.end) continue;
      free += Math.max(0, event.start - cursor); cursor = Math.max(cursor, event.end);
    }
    return sum + free + Math.max(0, window.end - cursor);
  }, 0) / 60000;
  const processed = new Set(tasks.filter(t => t.status === 'done').map(t => t.id));
  while (pending.length) {
    const index = pending.findIndex(t => (t.predecessorIds ?? []).every(id => processed.has(id)));
    if (index < 0) { unscheduled.push(...pending.map(t => ({ taskId: t.id, reason: 'Predecessora sem horário disponível.' }))); break; }
    const task = pending.splice(index, 1)[0];
    const earliest = Math.max(task.earliestDate ? +parseDateTime(task.earliestDate, '00:00')! : 0, ...slots.filter(s => task.predecessorIds?.includes(s.taskId)).map(s => s.end));
    const deadline = task.dueDate ? +parseDateTime(task.dueDate, task.dueTime || '23:59')! : Infinity;
    const duration = task.estimatedMinutes * 60000;
    let found: ScheduleSlot | undefined;
    for (const window of available) {
      let cursor = Math.max(window.start, earliest);
      for (const event of occupied.slice().sort((a, b) => a.start - b.start)) {
        if (event.end <= cursor) continue;
        if (cursor + duration <= event.start) break;
        cursor = event.end;
      }
      if (cursor + duration <= Math.min(window.end, deadline)) { found = { taskId: task.id, start: cursor, end: cursor + duration }; break; }
    }
    if (found) { slots.push(found); occupied.push(found); processed.add(task.id); }
    else unscheduled.push({ taskId: task.id, reason: 'Sem intervalo contínuo antes do prazo.' });
  }
  const load = tasks.filter(t => !t.archived && t.status !== 'done').reduce((sum, t) => sum + t.estimatedMinutes, 0);
  return { slots, unscheduled, capacity, load, overload: Math.max(0, load - capacity) };
}

export interface DelegationContact { name: string; categories: string[]; availableMinutes: number }
export function inferContactsFromHistory(tasks: Task[], sharedLists: { tasks: Task[]; members: { id: string; name: string; role: string; revoked?: boolean }[]; history?: { actorName: string; action: string; taskId?: string }[] }[] = []): DelegationContact[] {
  const map = new Map<string, Set<string>>();
  const record = (name: string, category?: string) => {
    const clean = name.trim();
    if (!clean || clean.toLowerCase() === 'você' || clean.toLowerCase() === 'proprietário') return;
    if (!map.has(clean)) map.set(clean, new Set());
    if (category) map.get(clean)!.add(category);
  };
  for (const task of tasks) {
    for (const entry of task.commentEntries ?? []) record(entry.author, task.category);
  }
  for (const list of sharedLists) {
    const editors = list.members.filter(m => !m.revoked && m.role === 'editor');
    for (const member of editors) record(member.name);
    for (const task of list.tasks) {
      for (const sub of task.subtasks) {
        if (sub.assigneeId) {
          const member = editors.find(m => m.id === sub.assigneeId);
          if (member) record(member.name, task.category);
        }
      }
    }
    for (const event of list.history ?? []) {
      const task = list.tasks.find(t => t.id === event.taskId);
      record(event.actorName, task?.category);
    }
  }
  const allCategories = ['Trabalho', 'Estudos', 'Organização', 'Projetos', 'Pessoal', 'Bem-estar', 'Grimório', 'Outros'];
  return [...map.entries()].map(([name, cats]) => ({
    name,
    categories: cats.size > 0 ? [...cats] : allCategories,
    availableMinutes: 120,
  }));
}

export function delegationSuggestions(tasks: Task[], contacts: DelegationContact[], overloadedMinutes: number) {
  let remaining = overloadedMinutes;
  const capacity = contacts.map(c => ({ ...c }));
  return tasks.filter(t => !t.archived && t.status === 'todo').sort((a, b) => (a.relativePriority ?? 0) - (b.relativePriority ?? 0)).flatMap(task => {
    if (remaining <= 0) return [];
    const contact = capacity.find(c => c.categories.includes(task.category) && c.availableMinutes >= task.estimatedMinutes);
    if (!contact) return [];
    contact.availableMinutes -= task.estimatedMinutes; remaining -= task.estimatedMinutes;
    return [{ taskId: task.id, contact: contact.name, reason: `${task.category}: ${task.estimatedMinutes} min dentro da disponibilidade (${contact.categories.join(', ')}).` }];
  });
}
