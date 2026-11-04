import type { Task, TaskFilterOptions } from '../entities/task';
import { formatToDateString } from '../../shared/utils/dateUtils';

export function filterTasks(tasks: Task[], options: TaskFilterOptions = {}): Task[] {
  return tasks.filter((task) =>
    !task.archived &&
    (!options.status || options.status === 'all' || task.status === options.status) &&
    (!options.category || options.category === 'all' || task.category === options.category) &&
    (!options.priority || options.priority === 'all' || task.priority === options.priority) &&
    (!options.projectId || options.projectId === 'all' || task.projectId === options.projectId || !!task.projectIds?.includes(options.projectId)) &&
    (!options.dueDate || task.dueDate === options.dueDate) &&
    (!options.tag || !!task.tags?.some(t => t.name === options.tag)) &&
    (!options.folder || task.folder === options.folder) &&
    (!options.createdFrom || formatToDateString(new Date(task.createdAt)) >= options.createdFrom) &&
    (!options.createdTo || formatToDateString(new Date(task.createdAt)) <= options.createdTo) &&
    (!options.dueFrom || (!!task.dueDate && task.dueDate >= options.dueFrom)) &&
    (!options.dueTo || (!!task.dueDate && task.dueDate <= options.dueTo)) &&
    (!options.quadrant || `${task.urgent ? 1 : 0}${task.important ? 1 : 0}` === options.quadrant) &&
    (!options.searchQuery || [task.title, task.description, task.notes, task.comments, ...(task.tags ?? []).map(t => t.name)].join(' ').toLocaleLowerCase().includes(options.searchQuery.toLocaleLowerCase()))
  );
}
