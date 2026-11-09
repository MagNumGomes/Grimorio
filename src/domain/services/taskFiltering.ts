import type { Task, TaskFilterOptions } from '../entities/task';
import { formatToDateString } from '../../shared/utils/dateUtils';

export interface TaskSearchIndex {
  tokenToTaskIds: Map<string, Set<string>>;
  normalizedDocuments: Map<string, string>;
}

function normalizeSearchText(value: string): string {
  return value
    .toLocaleLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function tokenize(value: string): string[] {
  return normalizeSearchText(value)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

export function buildTaskSearchIndex(tasks: Task[]): TaskSearchIndex {
  const tokenToTaskIds = new Map<string, Set<string>>();
  const normalizedDocuments = new Map<string, string>();

  for (const task of tasks) {
    const rawParts = [
      task.title,
      task.description,
      task.notes,
      task.comments,
      ...(task.commentEntries ?? []).flatMap(c => [c.author, c.text]),
      ...(task.tags ?? []).map(t => t.name),
      ...(task.subtasks ?? []).map(s => s.title),
    ].filter(Boolean);

    const fullDoc = normalizeSearchText(rawParts.join(' '));
    normalizedDocuments.set(task.id, fullDoc);

    for (const token of tokenize(fullDoc)) {
      let bucket = tokenToTaskIds.get(token);
      if (!bucket) {
        bucket = new Set<string>();
        tokenToTaskIds.set(token, bucket);
      }
      bucket.add(task.id);
    }
  }

  return { tokenToTaskIds, normalizedDocuments };
}

export function searchTasksWithIndex(index: TaskSearchIndex, query: string): Set<string> {
  const normalizedQuery = normalizeSearchText(query.trim());
  if (!normalizedQuery) return new Set(index.normalizedDocuments.keys());

  const queryTokens = tokenize(normalizedQuery);
  const matchingIds = new Set<string>();

  for (const [taskId, doc] of index.normalizedDocuments.entries()) {
    if (doc.includes(normalizedQuery)) {
      matchingIds.add(taskId);
      continue;
    }
    if (
      queryTokens.length > 0 &&
      queryTokens.every(qToken => {
        if (index.tokenToTaskIds.get(qToken)?.has(taskId)) return true;
        for (const [indexedToken, ids] of index.tokenToTaskIds.entries()) {
          if (ids.has(taskId) && indexedToken.includes(qToken)) return true;
        }
        return false;
      })
    ) {
      matchingIds.add(taskId);
    }
  }

  return matchingIds;
}

export function filterTasks(
  tasks: Task[],
  options: TaskFilterOptions = {},
  precomputedIndex?: TaskSearchIndex
): Task[] {
  const query = options.searchQuery?.trim();
  const matchedIds = query
    ? searchTasksWithIndex(precomputedIndex ?? buildTaskSearchIndex(tasks), query)
    : null;

  return tasks.filter((task) =>
    (options.includeArchived || !task.archived) &&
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
    (!matchedIds || matchedIds.has(task.id))
  );
}
