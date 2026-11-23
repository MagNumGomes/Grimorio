import type { Snapshot } from '../entities/productivity';
import { formatToDateString, parseDateTime } from '../../shared/utils/dateUtils';

export function productivityReport(state: Snapshot, period: 'week' | 'month', anchor = new Date()) {
  const start = new Date(anchor.getFullYear(), anchor.getMonth(), period === 'month' ? 1 : anchor.getDate() - (anchor.getDay() + 6) % 7);
  const end = new Date(start);
  if (period === 'month') end.setMonth(end.getMonth() + 1); else end.setDate(end.getDate() + 7);
  const records = new Map((state.completionHistory ?? []).map(r => [r.id, r.task]));
  state.tasks.filter(t => t.completedAt && !t.skipped).forEach(t => records.set(`${t.id}:${t.completedAt}`, t));
  const completed = [...records.values()].filter(t => t.completedAt && Date.parse(t.completedAt) >= +start && Date.parse(t.completedAt) < +end && !t.skipped);
  const late = completed.filter(t => { const due = parseDateTime(t.dueDate, t.dueTime || '23:59'); return due && Date.parse(t.completedAt!) > +due; });
  const overdue = state.tasks.filter(t => !t.archived && t.status !== 'done' && t.dueDate && t.dueDate >= formatToDateString(start) && t.dueDate < formatToDateString(end) && +(parseDateTime(t.dueDate, t.dueTime || '23:59')!) < +anchor);
  const measured = completed.filter(t => t.actualMinutes !== undefined);
  const categories = [...new Set(completed.map(t => t.category))].map(category => ({ category, count: completed.filter(t => t.category === category).length }));
  const reasons = [...late, ...overdue].reduce<Record<string, number>>((acc, t) => { const reason = t.delayReason?.trim() || 'Sem motivo registrado'; acc[reason] = (acc[reason] ?? 0) + 1; return acc; }, {});
  return { start, end, completed: completed.length, measured: measured.length, averageMinutes: measured.length ? measured.reduce((sum, t) => sum + t.actualMinutes!, 0) / measured.length : null, categories, late: late.length, overdue: overdue.length, onTime: completed.filter(t => t.dueDate).length - late.length, reasons };
}
