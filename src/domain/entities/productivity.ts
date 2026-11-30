import type { CreateTaskDTO, Task, Project } from './task';

export interface TaskTemplate { id: string; name: string; task: CreateTaskDTO; updatedAt: string }
export interface TimeSession {
  id: string; taskId?: string; label: string;
  kind: 'manual' | 'focus' | 'break' | 'background';
  startedAt: string; endedAt?: string; plannedMinutes?: number; updatedAt: string;
}
export interface Goal {
  id: string; title: string; period: 'year' | 'semester' | 'quarter' | 'month';
  parentId?: string; target: number; dueDate: string; updatedAt: string;
}
export interface Preferences {
  userName?: string;
  onboardingCompleted?: boolean;
  folders?: string[];
  theme: 'arcane' | 'forest' | 'ocean'; nightMode: 'off' | 'on' | 'auto';
  nightStart: number; nightEnd: number; density: 'comfortable' | 'compact';
  layout: 'list' | 'kanban' | 'matrix'; dailyGoal: number;
  energy: 'auto' | 'low' | 'medium' | 'high'; context: string;
  focusMinutes: number; breakMinutes: number; autoTimer: boolean; updatedAt: string;
}
export const defaultPreferences: Preferences = {
  theme: 'arcane', nightMode: 'off', nightStart: 20, nightEnd: 7,
  density: 'comfortable', layout: 'list', dailyGoal: 3, energy: 'auto', context: '',
  focusMinutes: 50, breakMinutes: 10, autoTimer: false, updatedAt: '1970-01-01T00:00:00.000Z',
};
export interface Snapshot {
  completionHistory?: CompletionRecord[];
  version: 2; tasks: Task[]; projects: Project[]; templates: TaskTemplate[];
  sessions: TimeSession[]; goals: Goal[]; preferences: Preferences;
  tombstones: Record<string, string>;
}
export interface CompletionRecord { id: string; taskId: string; task: Task; updatedAt: string }
export interface SyncConflict { id: string; collection: string; entityId: string; local: unknown; remote: unknown; resolvedAt: string }
export interface AppState extends Snapshot {
  undo: Snapshot[]; redo: Snapshot[]; conflicts: SyncConflict[];
}
