import type { Task } from '../entities/task';
import { formatToDateString } from '../../shared/utils/dateUtils';
import { isValidDateFormat } from './taskValidation';

export type CalendarMode = 'day' | 'week' | 'month';
export function localCalendarDate(value: string): Date {
  if (!isValidDateFormat(value)) throw new Error('Data inválida. Use AAAA-MM-DD.');
  const [year, month, day] = value.split('-').map(Number); const date = new Date(0);
  date.setFullYear(year, month - 1, day); date.setHours(12, 0, 0, 0); return date;
}
export function calendarDays(selected: string, mode: CalendarMode): string[] {
  const date = localCalendarDate(selected);
  if (mode === 'day') return [selected];
  if (mode === 'month') date.setDate(1);
  date.setDate(date.getDate() - (date.getDay() + 6) % 7);
  return Array.from({ length: mode === 'month' ? 42 : 7 }, (_, i) => { const day = new Date(date); day.setDate(day.getDate() + i); return formatToDateString(day); });
}
export function shiftCalendar(selected: string, mode: CalendarMode, direction: number): string {
  const date = localCalendarDate(selected);
  if (mode === 'month') { const day = date.getDate(); date.setDate(1); date.setMonth(date.getMonth() + direction); date.setDate(Math.min(day, new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate())); }
  else date.setDate(date.getDate() + direction * (mode === 'week' ? 7 : 1));
  return formatToDateString(date);
}
export function calendarTasks(tasks: Task[], day: string): Task[] {
  const plannedDay = (t: Task) => t.scheduledStart ? formatToDateString(new Date(t.scheduledStart)) : undefined;
  return tasks.filter(t => !t.archived && (t.dueDate === day || plannedDay(t) === day)).sort((a, b) => (a.scheduledStart ?? a.dueTime ?? '23:59').localeCompare(b.scheduledStart ?? b.dueTime ?? '23:59') || a.title.localeCompare(b.title));
}
