import type { Task } from '../entities/task';
import { parseDateTime } from '../../shared/utils/dateUtils';

export function taskAlerts(tasks: Task[], reference = Date.now()) {
  return tasks.filter(t => !t.archived && t.status !== 'done')
    .flatMap(t => (t.reminderMinutes ?? []).map(minutes => ({
      id: `${t.id}:${minutes}`, taskId: t.id, title: t.title,
      at: (parseDateTime(t.dueDate, t.dueTime)?.getTime() ?? 0) - minutes * 60000,
    })))
    .filter(a => a.at > reference && a.at <= reference + 366 * 86400000)
    .sort((a, b) => a.at - b.at);
}
