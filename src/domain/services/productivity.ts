import type { Task } from '../entities/task';
import type { Goal, TimeSession } from '../entities/productivity';
import { formatToDateString, parseDateTime } from '../../shared/utils/dateUtils';

export function sessionMinutes(session: TimeSession, reference = new Date()): number {
  const end = session.endedAt ? Date.parse(session.endedAt) : reference.getTime();
  const limit = session.plannedMinutes === undefined ? Infinity : session.plannedMinutes * 60000;
  return Math.max(0, Math.min(end - Date.parse(session.startedAt), limit)) / 60000;
}
export function inferEnergy(tasks: Task[], date = new Date()): 'low' | 'medium' | 'high' {
  const hour = date.getHours();
  const completed = tasks.filter(t => t.completedAt && Math.abs(new Date(t.completedAt).getHours() - hour) <= 1);
  if (completed.length >= 3) {
    const difficult = completed.filter(t => (t.difficulty ?? 3) >= 4).length;
    return difficult >= completed.length / 2 ? 'high' : 'medium';
  }
  return hour >= 8 && hour < 12 ? 'high' : hour >= 22 || hour < 7 ? 'low' : 'medium';
}
export function achievements(tasks: Task[], date = new Date()) {
  const done = tasks.filter(t => t.status === 'done' && !t.skipped);
  const xp = done.reduce((sum, t) => sum + 10 + (t.priority === 'Alta' ? 10 : 0) + ((parseDateTime(t.dueDate, t.dueTime)?.getTime() ?? Infinity) < Date.parse(t.completedAt!) ? 5 : 0), 0);
  const today = done.filter(t => formatToDateString(new Date(t.completedAt!)) === formatToDateString(date)).length;
  return { xp, level: Math.floor(xp / 100) + 1, today, badges: [done.length >= 1 && 'Primeiro ritual', done.length >= 10 && 'Constância · 10 rituais', xp >= 500 && 'Mestre do foco'].filter(Boolean) as string[] };
}
export function goalProgress(goal: Goal, goals: Goal[], tasks: Task[]) {
  const ids = new Set([goal.id]);
  for (let i = 0; i < goals.length; i++) goals.forEach(g => { if (g.parentId && ids.has(g.parentId)) ids.add(g.id); });
  const linked = tasks.filter(t => t.goalId && ids.has(t.goalId) && !t.skipped);
  return { completed: linked.filter(t => t.status === 'done').length, target: goal.target };
}
export interface BusySlot { start: number; end: number }
export function suggestReminderTime(task: Task, history: Task[], busy: BusySlot[], reference = new Date()): Date | undefined {
  const hours = history.filter(t => t.completedAt).map(t => new Date(t.completedAt!).getHours());
  const ranked = Array.from({ length: 13 }, (_, i) => i + 8).sort((a, b) => hours.filter(h => h === b).length - hours.filter(h => h === a).length || a - b);
  const deadline = parseDateTime(task.dueDate, task.dueTime)?.getTime() ?? reference.getTime() + 7 * 86400000;
  for (let day = 0; day < 7; day++) for (const hour of ranked) {
    const date = new Date(reference); date.setDate(date.getDate() + day); date.setHours(hour, 0, 0, 0);
    const start = date.getTime(), end = start + task.estimatedMinutes * 60000;
    if (start > reference.getTime() && end <= deadline && busy.every(s => end <= s.start || start >= s.end)) return date;
  }
  return undefined;
}
