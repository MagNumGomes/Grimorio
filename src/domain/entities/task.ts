import type { Attachment } from './capture';

export type TaskPriority = 'Alta' | 'Média' | 'Baixa';

export type TaskCategory =
  | 'Estudos'
  | 'Trabalho'
  | 'Pessoal'
  | 'Organização'
  | 'Bem-estar'
  | 'Grimório'
  | 'Outros';

export type TaskStatus = 'todo' | 'in_progress' | 'done';

export interface Subtask {
  assigneeId?: string;
  id: string;
  title: string;
  completed: boolean;
  status?: TaskStatus;
  dueDate?: string;
  parentId?: string;
  createdAt: string;
}

export interface SubtaskInput {
  assigneeId?: string;
  id?: string;
  title: string;
  completed?: boolean;
  status?: TaskStatus;
  dueDate?: string;
  parentId?: string;
}

export interface TaskCommentEntry {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface Project {
  archived?: boolean;
  folder?: string;
  id: string;
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Recurrence {
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom';
  interval: number;
  anchorDate: string;
  until?: string;
  excludedDates: string[];
}
export interface TaskTag { name: string; color: string }
export interface LocationReminder { latitude: number; longitude: number; radius: number; label: string }
export interface TaskDetails {
  predecessorIds?: string[];
  earliestDate?: string;
  relativePriority?: number;
  delayReason?: string;
  scheduledStart?: string;
  scheduledEnd?: string;
  externalTask?: { provider: 'google'; listId: string; id: string; syncedAt: string; remoteUpdated: string };
  attachments?: Attachment[];
  notes?: string;
  comments?: string;
  commentEntries?: TaskCommentEntry[];
  tags?: TaskTag[];
  energy?: 'low' | 'medium' | 'high';
  context?: string;
  important?: boolean;
  urgent?: boolean;
  folder?: string;
  projectIds?: string[];
  recurrence?: Recurrence | null;
  occurrenceDate?: string;
  seriesId?: string;
  skipped?: boolean;
  reminderMinutes?: number[];
  locationReminder?: LocationReminder | null;
  actualMinutes?: number;
  difficulty?: number;
  goalId?: string | null;
}

export interface Task extends TaskDetails {
  id: string;
  title: string;
  description: string;
  dueDate?: string; // YYYY-MM-DD
  dueTime?: string; // HH:MM
  priority: TaskPriority;
  category: TaskCategory;
  estimatedMinutes: number; // in minutes (> 0)
  status: TaskStatus;
  archived: boolean;
  createdAt: string; // ISO
  updatedAt: string; // ISO
  completedAt?: string; // ISO
  projectId?: string;
  subtasks: Subtask[];
}

export interface CreateTaskDTO extends TaskDetails {
  title: string;
  description?: string;
  dueDate?: string;
  dueTime?: string;
  priority: TaskPriority;
  category: TaskCategory;
  estimatedMinutes: number;
  status?: TaskStatus;
  projectId?: string;
  subtasks?: SubtaskInput[];
}

export interface UpdateTaskDTO extends TaskDetails {
  title?: string;
  description?: string;
  dueDate?: string;
  dueTime?: string;
  priority?: TaskPriority;
  category?: TaskCategory;
  estimatedMinutes?: number;
  status?: TaskStatus;
  archived?: boolean;
  projectId?: string | null;
  subtasks?: SubtaskInput[];
}

export interface CreateProjectDTO {
  folder?: string;
  name: string;
  description?: string;
  color?: string;
  icon?: string;
}

export interface TaskFilterOptions {
  includeArchived?: boolean;
  tag?: string;
  folder?: string;
  createdFrom?: string;
  createdTo?: string;
  dueFrom?: string;
  dueTo?: string;
  quadrant?: string;
  status?: 'all' | TaskStatus;
  projectId?: string;
  dueDate?: string;
  category?: string;
  priority?: string;
  searchQuery?: string;
}

export type TaskSortOrder = 'suggested' | 'dueDate' | 'priority' | 'effort' | 'title' | 'createdAt';
