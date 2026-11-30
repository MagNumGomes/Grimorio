import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Task, Project, CreateTaskDTO, UpdateTaskDTO, CreateProjectDTO, TaskStatus, SubtaskInput, Subtask, TaskCommentEntry } from '../../domain/entities/task';
import { validateCreateTaskInput, validateUpdateTaskInput, validateCreateProjectInput, deriveTaskStatusFromSubtasks, type ValidationResult } from '../../domain/services/taskValidation';
import { getTodayDateString, formatToDateString } from '../../shared/utils/dateUtils';
import { defaultPreferences, type AppState, type Snapshot, type Preferences, type TimeSession, type Goal } from '../../domain/entities/productivity';
import { normalizeExtras, snapshot } from '../../domain/services/stateValidation';
import { nextOccurrence } from '../../domain/services/recurrence';
import { sessionMinutes, generateGoalBreakdownPlan } from '../../domain/services/productivity';
import { collections, mergeSnapshots } from '../../domain/services/synchronization';
import { assertCanStart, assertDependencyGraph } from '../../domain/services/dependencies';

// One document makes project deletion + task unlinking a single storage write.
const STORAGE_KEY = '@grimorio_state_v2';
type State = AppState;
const emptyState = (): State => ({ version: 2, tasks: getInitialSeedTasks(), projects: [], templates: [], sessions: [], goals: [], preferences: { ...defaultPreferences }, tombstones: {}, undo: [], redo: [], conflicts: [] });
export interface IStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
const id = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
let lastTime = 0;
const now = () => { lastTime = Math.max(Date.now(), lastTime + 1); return new Date(lastTime).toISOString(); };
function assertValid(validation: ValidationResult) {
  if (!validation.isValid) throw new Error(Object.values(validation.errors)[0]);
}
function validTimestamp(value: unknown): boolean {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}
function assertIds(items: { id: string }[]) {
  if (items.some(item => typeof item.id !== 'string' || !item.id || item.id.length > 120) || new Set(items.map(i => i.id)).size !== items.length) throw new Error('Identificadores inválidos no armazenamento.');
}
export const SAMPLE_TASK_IDS = ['task-1', 'task-2', 'task-3', 'task-4'] as const;
export function isSampleTask(task: Pick<Task, 'id' | 'tags'>): boolean {
  return (SAMPLE_TASK_IDS as readonly string[]).includes(task.id) || (task.tags ?? []).some(t => t.name.toLowerCase() === 'exemplo');
}
export function getInitialSeedTasks(): Task[] {
  // Stable sample revisions cannot outrank real edits when a new device joins a vault.
  const seedTimestamp = '2026-01-01T00:00:00.000Z';
  const future = (days: number) => { const date = new Date(); date.setDate(date.getDate() + days); return formatToDateString(date); };
  const sampleTag = [{ name: 'Exemplo', color: '#96713c' }];
  const seeds: CreateTaskDTO[] = [
    { title: 'Revisar o capítulo de poções', description: 'Atividade de exemplo: estude os passos ou edite livremente para testar.', dueDate: getTodayDateString(), dueTime: '15:00', category: 'Estudos', priority: 'Alta', estimatedMinutes: 25, tags: sampleTag },
    { title: 'Responder mensagens da guilda', description: 'Atividade de exemplo já concluída para demonstrar XP e histórico.', dueDate: getTodayDateString(), dueTime: '11:00', category: 'Pessoal', priority: 'Média', estimatedMinutes: 15, status: 'done', tags: sampleTag },
    { title: 'Planejar a semana arcana', description: 'Atividade de exemplo: experimente movê-la no Quadro Kanban.', dueDate: future(1), dueTime: '09:00', category: 'Organização', priority: 'Alta', estimatedMinutes: 30, tags: sampleTag },
    { title: 'Caminhada de recuperação', description: 'Atividade de exemplo: recarregar energia ao ar livre.', dueDate: future(3), dueTime: '18:00', category: 'Bem-estar', priority: 'Baixa', estimatedMinutes: 20, tags: sampleTag },
  ];
  return seeds.map((seed, i) => ({ ...seed, id: `task-${i + 1}`, description: seed.description ?? '', status: seed.status ?? 'todo', archived: false, createdAt: seedTimestamp, updatedAt: seedTimestamp, completedAt: seed.status === 'done' ? seedTimestamp : undefined, subtasks: [] }));
}

export function parseState(raw: unknown, legacy = false): State {
  if (!raw || typeof raw !== 'object') throw new Error('Armazenamento inválido.');
  const state = raw as State;
  if (state.version !== 2 || !Array.isArray(state.tasks) || !Array.isArray(state.projects)) throw new Error('Formato de armazenamento inválido.');
  normalizeExtras(state);
  for (const project of state.projects) {
    if (!project || typeof project !== 'object') throw new Error('Projeto armazenado inválido.');
    assertValid(validateCreateProjectInput(project));
    if (project.archived !== undefined && typeof project.archived !== 'boolean') throw new Error('Arquivamento de projeto inválido.');
    if (!validTimestamp(project.createdAt) || (project.updatedAt !== undefined && !validTimestamp(project.updatedAt))) throw new Error('Data do projeto inválida.');
  }
  assertIds(state.projects);
  for (const task of state.tasks) {
    if (!task || typeof task !== 'object') throw new Error('Tarefa armazenada inválida.');
    if (legacy) {
      const status = task.status as string;
      if (status === 'pending') task.status = 'todo';
      if (status === 'completed') task.status = 'done';
      task.subtasks ??= [];
    }
    assertValid(validateCreateTaskInput(task));
    if (typeof task.description !== 'string' || typeof task.archived !== 'boolean' || !Array.isArray(task.subtasks) || !validTimestamp(task.createdAt) || !validTimestamp(task.updatedAt) || (task.status === 'done' && !validTimestamp(task.completedAt)) || (task.status !== 'done' && task.completedAt !== undefined)) throw new Error('Metadados da tarefa inválidos.');
    if (!task.status || !['todo', 'in_progress', 'done'].includes(task.status)) throw new Error('Status armazenado inválido.');
    assertIds(task.subtasks);
    if (task.subtasks.some(s => typeof s.completed !== 'boolean' || !validTimestamp(s.createdAt))) throw new Error('Subtarefa armazenada inválida.');
    if (task.projectId != null && !state.projects.some(p => p.id === task.projectId)) throw new Error('Referência a projeto inexistente.');
    if (task.projectIds?.some(id => !state.projects.some(p => p.id === id))) throw new Error('Referência a projeto inexistente.');
    if (task.goalId && !state.goals.some(g => g.id === task.goalId)) throw new Error('Meta inexistente.');
  }
  assertIds(state.tasks);
  assertDependencyGraph(state.tasks);
  return state;
}

export class TaskRepository {
  private cache: State | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private storage: IStorage | null;
  constructor(storage?: IStorage | null) {
    const native = typeof navigator !== 'undefined' && navigator.product === 'ReactNative';
    this.storage = storage !== undefined ? storage : (typeof window !== 'undefined' || native ? AsyncStorage : null);
  }

  private exclusive<T>(operation: () => Promise<T>): Promise<T> {
    const pending = this.queue.then(operation);
    this.queue = pending.catch(() => undefined);
    return pending;
  }
  private async load(): Promise<State> {
    if (this.cache) return this.cache;
    if (!this.storage) return this.cache = emptyState();
    try {
      const raw = await this.storage.getItem(STORAGE_KEY);
      if (raw !== null) return this.cache = parseState(JSON.parse(raw));
      const tasks = await this.storage.getItem('@grimorio_tasks_v1');
      const projects = await this.storage.getItem('@grimorio_projects_v1');
      const migrated = parseState({ version: 2, tasks: tasks === null ? getInitialSeedTasks() : JSON.parse(tasks), projects: projects === null ? [] : JSON.parse(projects) }, true);
      // Preserve legacy keys; malformed input never reaches this write.
      await this.persist(migrated);
      return migrated;
    } catch (error) {
      throw new Error(`Não foi possível ler os dados locais. Os dados anteriores foram preservados. ${error instanceof Error ? error.message : ''}`);
    }
  }
  private async persist(state: State): Promise<void> {
    parseState(state);
    if (this.storage) await this.storage.setItem(STORAGE_KEY, JSON.stringify(state));
    this.cache = clone(state);
  }
  private mutate<T>(operation: (state: State) => T): Promise<T> {
    return this.exclusive(async () => {
      const previous = await this.load();
      const state = clone(previous);
      const value = operation(state);
      for (const collection of collections) {
        const retained = new Set(state[collection].map(e => e.id));
        previous[collection].filter(e => !retained.has(e.id)).forEach(e => { state.tombstones[`${collection}:${e.id}`] = now(); });
      }
      state.undo = [...previous.undo, snapshot(previous)].slice(-20); state.redo = [];
      await this.persist(state);
      return clone(value);
    });
  }
  getTasks(): Promise<Task[]> { return this.exclusive(async () => clone((await this.load()).tasks)); }
  getProjects(): Promise<Project[]> { return this.exclusive(async () => clone((await this.load()).projects)); }
  getState(): Promise<State> { return this.exclusive(async () => clone(await this.load())); }
  async saveTasks(tasks: Task[]): Promise<void> { await this.mutate(state => { state.tasks = clone(tasks); return true; }); }
  private task(state: State, taskId: string): Task {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) throw new Error('Tarefa não encontrada.');
    return task;
  }
  private subtasks(inputs: SubtaskInput[], existing: Subtask[] = []): Subtask[] {
    return inputs.map(input => {
      const previous = input.id ? existing.find(s => s.id === input.id) : undefined;
      const completed = input.status !== undefined
        ? input.status === 'done'
        : (input.completed ?? previous?.completed ?? false);
      const status: TaskStatus = input.status ?? (completed ? 'done' : (previous?.status === 'in_progress' ? 'in_progress' : 'todo'));
      const dueDate = input.dueDate !== undefined ? (input.dueDate.trim() || undefined) : previous?.dueDate;
      const parentId = input.parentId !== undefined ? (input.parentId.trim() || undefined) : previous?.parentId;
      return {
        id: previous?.id ?? input.id ?? id('subtask'),
        title: input.title.trim(),
        assigneeId: input.assigneeId ?? previous?.assigneeId,
        completed,
        status,
        ...(dueDate ? { dueDate } : {}),
        ...(parentId ? { parentId } : {}),
        createdAt: previous?.createdAt ?? now(),
      };
    });
  }
  createTask(dto: CreateTaskDTO): Promise<Task> {
    return this.mutate(state => {
      assertValid(validateCreateTaskInput(dto));
      const status = dto.status ?? 'todo';
      const task: Task = { ...dto, id: id('task'), title: dto.title.trim(), description: dto.description?.trim() ?? '', dueDate: dto.dueDate?.trim() || undefined, dueTime: dto.dueTime?.trim() || undefined, status, archived: false, createdAt: now(), updatedAt: now(), completedAt: status === 'done' ? now() : undefined, subtasks: this.subtasks(dto.subtasks ?? []) };
      if (task.recurrence) { task.seriesId = task.id; task.occurrenceDate = task.dueDate; }
      if (task.externalTask) task.externalTask = { ...task.externalTask, syncedAt: task.updatedAt };
      state.tasks.unshift(task);
      if (task.status !== 'todo' || task.subtasks.some(s => s.completed || s.status === 'in_progress')) assertCanStart(task, state.tasks);
      this.recordCompletion(state, task);
      return task;
    });
  }
  importTasks(inputs: CreateTaskDTO[]): Promise<Task[]> {
    return this.mutate(state => {
      if (!inputs.length || inputs.length > 500) throw new Error('Importe entre 1 e 500 tarefas.');
      const created = inputs.map(dto => {
        assertValid(validateCreateTaskInput(dto));
        const status = dto.status ?? 'todo';
        const task: Task = { ...dto, id: id('task'), title: dto.title.trim(), description: dto.description ?? '', status, archived: false, createdAt: now(), updatedAt: now(), completedAt: status === 'done' ? now() : undefined, subtasks: this.subtasks(dto.subtasks ?? []) };
        if (status !== 'todo' || task.subtasks.some(s => s.completed || s.status === 'in_progress')) assertCanStart(task, state.tasks);
        this.recordCompletion(state, task); return task;
      });
      state.tasks.unshift(...created); return created;
    });
  }
  private update(state: State, taskId: string, dto: UpdateTaskDTO): Task {
    assertValid(validateUpdateTaskInput(dto));
    const task = this.task(state, taskId);
    const previousStatus = task.status;
    const startsSubtask = dto.subtasks?.some(s => (s.completed || s.status === 'done' || s.status === 'in_progress') && !task.subtasks.some(previous => previous.id === s.id && (previous.completed || previous.status === 'in_progress')));
    if (dto.status && dto.status !== previousStatus && dto.status !== 'in_progress') this.stopTaskSessions(state, taskId);
    for (const key of ['title', 'description', 'dueDate', 'dueTime'] as const) {
      if (dto[key] !== undefined) {
        const value = dto[key]!.trim();
        if (key === 'title' || key === 'description') task[key] = value;
        else task[key] = value || undefined;
      }
    }
    if (dto.priority !== undefined) task.priority = dto.priority;
    if (dto.category !== undefined) task.category = dto.category;
    if (dto.estimatedMinutes !== undefined) task.estimatedMinutes = dto.estimatedMinutes;
    if (dto.status !== undefined) task.status = dto.status;
    if (dto.archived !== undefined) task.archived = dto.archived;
    if (dto.projectId !== undefined) task.projectId = dto.projectId ?? undefined;
    if (dto.subtasks !== undefined) task.subtasks = this.subtasks(dto.subtasks, task.subtasks);
    for (const key of ['predecessorIds', 'earliestDate', 'relativePriority', 'delayReason', 'externalTask', 'scheduledStart', 'scheduledEnd'] as const) {
      if (dto[key] !== undefined) Object.assign(task, { [key]: clone(dto[key]) });
    }
    if (startsSubtask || (task.status !== 'todo' && (task.status !== previousStatus || dto.predecessorIds !== undefined || dto.subtasks !== undefined))) assertCanStart(task, state.tasks);
    for (const key of ['attachments', 'notes', 'comments', 'commentEntries', 'tags', 'energy', 'context', 'important', 'urgent', 'folder', 'projectIds', 'recurrence', 'reminderMinutes', 'locationReminder', 'actualMinutes', 'difficulty', 'goalId'] as const) {
      if (dto[key] !== undefined) Object.assign(task, { [key]: clone(dto[key]) });
    }
    if (task.recurrence && !task.dueDate) throw new Error('Uma tarefa recorrente precisa de prazo.');
    if (task.recurrence && !task.seriesId) { task.seriesId = task.id; task.occurrenceDate = task.dueDate; }
    task.completedAt = task.status === 'done' ? (previousStatus === 'done' ? task.completedAt : now()) : undefined;
    if (task.status !== previousStatus) {
      if (task.status !== 'in_progress') this.stopTaskSessions(state, task.id);
      if (task.status === 'in_progress' && state.preferences.autoTimer && !state.sessions.some(s => s.taskId === task.id && !s.endedAt)) this.startInState(state, { taskId: task.id, label: task.title, kind: 'manual' });
      if (task.status === 'done' && previousStatus !== 'done') this.advanceRecurrence(state, task);
    }
    task.updatedAt = now();
    if (dto.externalTask && task.externalTask) task.externalTask.syncedAt = task.updatedAt;
    this.recordCompletion(state, task);
    return task;
  }
  private recordCompletion(state: State, task: Task) {
    if (task.status !== 'done' || !task.completedAt || task.skipped) return;
    const record = { id: `${task.id}:${task.completedAt}`, taskId: task.id, task: clone(task), updatedAt: task.updatedAt };
    state.completionHistory = [...(state.completionHistory ?? []).filter(r => r.id !== record.id), record];
  }
  updateTask(taskId: string, dto: UpdateTaskDTO, expectedUpdatedAt?: string): Promise<Task> { return this.mutate(state => {
    if (expectedUpdatedAt && this.task(state, taskId).updatedAt !== expectedUpdatedAt) throw new Error('A tarefa mudou durante a sincronização. Revise e tente novamente.');
    return this.update(state, taskId, dto);
  }); }
  saveSchedule(slots: { taskId: string; start: number; end: number }[], expectedRevisions?: Record<string, string>): Promise<void> {
    return this.mutate(state => {
      if (expectedRevisions && (state.tasks.length !== Object.keys(expectedRevisions).length || state.tasks.some(t => expectedRevisions[t.id] !== t.updatedAt))) throw new Error('As tarefas mudaram. Gere o cronograma novamente.');
      const ordered = slots.slice().sort((a, b) => a.start - b.start);
      if (new Set(slots.map(s => s.taskId)).size !== slots.length || ordered.some((s, i) => i > 0 && s.start < ordered[i - 1].end)) throw new Error('Cronograma contém sobreposição ou tarefas duplicadas.');
      for (const slot of slots) {
        const task = this.task(state, slot.taskId);
        if (task.archived || task.status === 'done' || !Number.isFinite(slot.start) || !Number.isFinite(slot.end) || slot.end <= slot.start) throw new Error('Cronograma desatualizado ou inválido. Gere novamente.');
        if (slot.end - slot.start !== task.estimatedMinutes * 60000) throw new Error('Duração planejada diferente da estimativa. Gere novamente.');
        for (const predecessorId of task.predecessorIds ?? []) if (this.task(state, predecessorId).status !== 'done' && !slots.some(s => s.taskId === predecessorId && s.end <= slot.start)) throw new Error('Cronograma não respeita a ordem das predecessoras.');
        this.update(state, task.id, { scheduledStart: new Date(slot.start).toISOString(), scheduledEnd: new Date(slot.end).toISOString() });
      }
    });
  }
  toggleTaskStatus(taskId: string): Promise<Task> { return this.mutate(state => this.update(state, taskId, { status: this.task(state, taskId).status === 'done' ? 'todo' : 'done' })); }
  addSubtask(taskId: string, title: string, options?: { dueDate?: string; parentId?: string; status?: TaskStatus }): Promise<Task> {
    return this.mutate(state => {
      const task = this.task(state, taskId);
      const nextSubtasks: SubtaskInput[] = [
        ...task.subtasks,
        {
          title,
          dueDate: options?.dueDate,
          parentId: options?.parentId,
          status: options?.status ?? 'todo',
          completed: options?.status === 'done',
        },
      ];
      const nextStatus = deriveTaskStatusFromSubtasks(nextSubtasks, task.status);
      return this.update(state, taskId, { subtasks: nextSubtasks, status: nextStatus });
    });
  }
  toggleSubtask(taskId: string, subtaskId: string): Promise<Task> {
    return this.mutate(state => {
      const task = this.task(state, taskId);
      const target = task.subtasks.find(s => s.id === subtaskId);
      if (!target) throw new Error('Subtarefa não encontrada.');
      const nextCompleted = !target.completed;
      const descendantIds = new Set<string>([subtaskId]);
      for (let i = 0; i < task.subtasks.length; i++) {
        for (const s of task.subtasks) {
          if (s.parentId && descendantIds.has(s.parentId)) descendantIds.add(s.id);
        }
      }
      const nextSubtasks = task.subtasks.map(s =>
        descendantIds.has(s.id)
          ? { ...s, completed: nextCompleted, status: (nextCompleted ? 'done' : 'todo') as TaskStatus }
          : s
      );
      const nextStatus = deriveTaskStatusFromSubtasks(nextSubtasks, task.status);
      return this.update(state, taskId, { subtasks: nextSubtasks, status: nextStatus });
    });
  }
  removeSubtask(taskId: string, subtaskId: string): Promise<Task> {
    return this.mutate(state => {
      const task = this.task(state, taskId);
      if (!task.subtasks.some(s => s.id === subtaskId)) throw new Error('Subtarefa não encontrada.');
      const removedIds = new Set<string>([subtaskId]);
      for (let i = 0; i < task.subtasks.length; i++) {
        for (const s of task.subtasks) {
          if (s.parentId && removedIds.has(s.parentId)) removedIds.add(s.id);
        }
      }
      const nextSubtasks = task.subtasks.filter(s => !removedIds.has(s.id));
      const nextStatus = nextSubtasks.length > 0 ? deriveTaskStatusFromSubtasks(nextSubtasks, task.status) : task.status;
      return this.update(state, taskId, { subtasks: nextSubtasks, status: nextStatus });
    });
  }
  addTaskComment(taskId: string, text: string, author = 'Você'): Promise<Task> {
    return this.mutate(state => {
      const task = this.task(state, taskId);
      const trimmed = text.trim();
      if (!trimmed) throw new Error('Informe o texto do comentário.');
      const entry: TaskCommentEntry = {
        id: id('comment'),
        author: author.trim() || 'Você',
        text: trimmed,
        createdAt: now(),
      };
      const commentEntries = [...(task.commentEntries ?? []), entry];
      const comments = commentEntries.map(c => `[${c.author}] ${c.text}`).join('\n').slice(0, 10000);
      return this.update(state, taskId, { commentEntries, comments });
    });
  }
  moveTaskToFolder(taskId: string, folder: string | undefined): Promise<Task> {
    return this.mutate(state => this.update(state, taskId, { folder: folder?.trim() || '' }));
  }
  moveTaskKanban(taskId: string, status: TaskStatus): Promise<Task> { return this.updateTask(taskId, { status }); }
  archiveTask(taskId: string): Promise<Task> { return this.updateTask(taskId, { archived: true }); }
  restoreTask(taskId: string): Promise<Task> { return this.mutate(state => { const task = this.update(state, taskId, { archived: false }); task.skipped = false; return task; }); }
  deleteTask(taskId: string): Promise<boolean> { return this.mutate(state => { const count = state.tasks.length; this.stopTaskSessions(state, taskId); state.tasks = state.tasks.filter(t => t.id !== taskId); state.tombstones[`tasks:${taskId}`] = now(); return count !== state.tasks.length; }); }
  clearSampleTasks(): Promise<number> {
    return this.mutate(state => {
      const sampleIds = new Set(state.tasks.filter(isSampleTask).map(t => t.id));
      for (const sid of sampleIds) {
        this.stopTaskSessions(state, sid);
        state.tombstones[`tasks:${sid}`] = now();
      }
      state.tasks = state.tasks.filter(t => !sampleIds.has(t.id));
      state.completionHistory = (state.completionHistory ?? []).filter(r => !sampleIds.has(r.taskId));
      return sampleIds.size;
    });
  }
  resetToInitial(): Promise<Task[]> { return this.mutate(state => { state.tasks = getInitialSeedTasks(); return state.tasks; }); }
  createProject(dto: CreateProjectDTO): Promise<Project> {
    return this.mutate(state => {
      assertValid(validateCreateProjectInput(dto));
      const project = { ...dto, name: dto.name.trim(), folder: dto.folder?.trim() || undefined, id: id('project'), createdAt: now(), updatedAt: now() };
      state.projects.unshift(project);
      return project;
    });
  }
  deleteProject(projectId: string): Promise<boolean> {
    return this.mutate(state => {
      if (!state.projects.some(p => p.id === projectId)) return false;
      state.projects = state.projects.filter(p => p.id !== projectId);
      state.tombstones[`projects:${projectId}`] = now();
      state.tasks.forEach(task => { if (task.projectId === projectId || task.projectIds?.includes(projectId)) { if (task.projectId === projectId) task.projectId = undefined; task.projectIds = task.projectIds?.filter(id => id !== projectId); task.updatedAt = now(); } });
      return true;
    });
  }
  private advanceRecurrence(state: State, task: Task) {
    if (!task.recurrence) return;
    const date = nextOccurrence(task.recurrence, task.occurrenceDate ?? task.dueDate!);
    if (!date) return;
    const seriesId = task.seriesId ?? task.id;
    const nextId = `${seriesId}:${date}`;
    if (state.tasks.some(t => t.id === nextId) || state.tombstones[`tasks:${nextId}`]) return;
    const idMap = new Map<string, string>();
    for (const s of task.subtasks) idMap.set(s.id, id('subtask'));
    state.tasks.unshift({
      ...clone(task),
      id: nextId,
      seriesId,
      occurrenceDate: date,
      dueDate: date,
      status: 'todo',
      archived: false,
      skipped: false,
      completedAt: undefined,
      actualMinutes: undefined,
      difficulty: undefined,
      createdAt: now(),
      updatedAt: now(),
      subtasks: task.subtasks.map(s => ({
        ...s,
        id: idMap.get(s.id)!,
        parentId: s.parentId ? idMap.get(s.parentId) : undefined,
        completed: false,
        status: 'todo' as TaskStatus,
        createdAt: now(),
      })),
    });
  }
  skipOccurrence(taskId: string): Promise<Task> {
    return this.mutate(state => { const task = this.task(state, taskId); if (!task.recurrence || task.status === 'done' || task.skipped) throw new Error('Selecione uma ocorrência pendente.'); task.skipped = true; task.archived = true; this.stopTaskSessions(state, taskId); task.updatedAt = now(); this.advanceRecurrence(state, task); return task; });
  }
  updateProject(projectId: string, dto: Partial<CreateProjectDTO> & { archived?: boolean }): Promise<Project> {
    return this.mutate(state => { const p = state.projects.find(p => p.id === projectId); if (!p) throw new Error('Projeto inexistente.'); Object.assign(p, dto, { updatedAt: now() }); return p; });
  }
  saveTemplate(taskId: string, name: string) {
    return this.mutate(state => {
      const t = this.task(state, taskId);
      const { id: taskIdentity, createdAt, updatedAt, completedAt, archived, actualMinutes, difficulty, occurrenceDate, seriesId, skipped, status, ...fields } = t;
      const template = { id: id('template'), name: name.trim(), updatedAt: now(), task: { ...fields, subtasks: t.subtasks.map(s => ({ id: s.id, parentId: s.parentId, title: s.title, completed: false, status: 'todo' as TaskStatus, dueDate: s.dueDate })) } };
      state.templates.push(template); return template;
    });
  }
  async instantiateTemplate(templateId: string, dueDate = getTodayDateString()) {
    const template = (await this.getState()).templates.find(t => t.id === templateId);
    if (!template) throw new Error('Modelo inexistente.');
    const state = await this.getState(); const fields = clone(template.task);
    const subtaskIds = new Map((fields.subtasks ?? []).filter(s => s.id).map(s => [s.id!, id('subtask')]));
    fields.subtasks = fields.subtasks?.map(s => ({ ...s, id: s.id ? subtaskIds.get(s.id) : undefined, parentId: s.parentId ? subtaskIds.get(s.parentId) : undefined }));
    fields.projectIds = fields.projectIds?.filter(id => state.projects.some(p => p.id === id));
    if (!state.projects.some(p => p.id === fields.projectId)) fields.projectId = undefined;
    if (!state.goals.some(g => g.id === fields.goalId)) fields.goalId = null;
    return this.createTask({ ...fields, dueDate, recurrence: fields.recurrence ? { ...fields.recurrence, anchorDate: dueDate } : null });
  }
  deleteTemplate(templateId: string) { return this.mutate(state => { state.templates = state.templates.filter(t => t.id !== templateId); state.tombstones[`templates:${templateId}`] = now(); return true; }); }
  updatePreferences(dto: Partial<Preferences>) { return this.mutate(state => { Object.assign(state.preferences, dto, { updatedAt: now() }); return state.preferences; }); }
  saveGoal(dto: Omit<Goal, 'id' | 'updatedAt'> & { id?: string }) {
    return this.mutate(state => { const goal: Goal = { ...dto, id: dto.id ?? id('goal'), updatedAt: now() }; state.goals = [...state.goals.filter(g => g.id !== goal.id), goal]; return goal; });
  }
  breakdownGoal(goalId: string, referenceDate = getTodayDateString()): Promise<{ createdGoals: Goal[]; createdTasks: Task[] }> {
    return this.mutate(state => {
      const rootGoal = state.goals.find(g => g.id === goalId);
      if (!rootGoal) throw new Error('Meta inexistente.');
      if (state.goals.some(g => g.parentId === goalId) || state.tasks.some(t => t.goalId === goalId)) throw new Error('Esta meta já tem um plano. Revise as etapas existentes antes de gerar outro.');
      const plan = generateGoalBreakdownPlan(rootGoal, referenceDate);
      const keyToGoalId = new Map<string, string>([['self', rootGoal.id]]);
      const createdGoals: Goal[] = [];
      for (const item of plan.childGoals) {
        const resolvedParentId = item.parentTempKey ? keyToGoalId.get(item.parentTempKey) : item.parentId;
        const newGoal: Goal = {
          id: id('goal'),
          title: item.title,
          period: item.period,
          parentId: resolvedParentId,
          target: item.target,
          dueDate: item.dueDate,
          updatedAt: now(),
        };
        keyToGoalId.set(item.tempKey, newGoal.id);
        state.goals.push(newGoal);
        createdGoals.push(newGoal);
      }
      const createdTasks: Task[] = [];
      for (const taskItem of plan.dailyTasks) {
        const { goalTempKey, ...dto } = taskItem;
        const linkedGoalId = keyToGoalId.get(goalTempKey) ?? rootGoal.id;
        const task: Task = {
          ...dto,
          goalId: linkedGoalId,
          id: id('task'),
          title: dto.title.trim(),
          description: dto.description?.trim() ?? '',
          dueDate: dto.dueDate?.trim() || undefined,
          dueTime: dto.dueTime?.trim() || undefined,
          status: 'todo',
          archived: false,
          createdAt: now(),
          updatedAt: now(),
          subtasks: [],
        };
        if (task.recurrence) {
          task.seriesId = task.id;
          task.occurrenceDate = task.dueDate;
        }
        state.tasks.unshift(task);
        createdTasks.push(task);
      }
      return { createdGoals, createdTasks };
    });
  }
  private startInState(state: State, dto: Pick<TimeSession, 'taskId' | 'label' | 'kind' | 'plannedMinutes'>) {
    if (state.sessions.some(s => !s.endedAt && (s.kind === 'background') === (dto.kind === 'background'))) throw new Error('Encerre o cronômetro ativo antes de iniciar outro.');
    if (dto.taskId && dto.kind !== 'break') assertCanStart(this.task(state, dto.taskId), state.tasks);
    const session: TimeSession = { ...dto, id: id('session'), startedAt: now(), updatedAt: now() };
    state.sessions.push(session); return session;
  }
  startSession(dto: Pick<TimeSession, 'taskId' | 'label' | 'kind' | 'plannedMinutes'>) { return this.mutate(state => this.startInState(state, dto)); }
  private stopInState(state: State, session: TimeSession) {
    if (session.endedAt) return session;
    const minutes = sessionMinutes(session);
    session.endedAt = new Date(Date.parse(session.startedAt) + minutes * 60000).toISOString(); session.updatedAt = now();
    const task = state.tasks.find(t => t.id === session.taskId);
    if (task && session.kind !== 'break' && session.kind !== 'background') { task.actualMinutes = (task.actualMinutes ?? 0) + minutes; task.updatedAt = now(); }
    return session;
  }
  private stopTaskSessions(state: State, taskId: string) { state.sessions.filter(s => s.taskId === taskId && !s.endedAt).forEach(s => this.stopInState(state, s)); }
  stopSession(sessionId: string) { return this.mutate(state => { const session = state.sessions.find(s => s.id === sessionId); if (!session) throw new Error('Sessão inexistente.'); return this.stopInState(state, session); }); }
  private travel(direction: 'undo' | 'redo') {
    return this.exclusive(async () => {
      const current = await this.load(); const target = current[direction].at(-1); if (!target) return false;
      const restored: State = { ...clone(target), undo: clone(current.undo), redo: clone(current.redo), conflicts: clone(current.conflicts) };
      restored[direction].pop(); const opposite = direction === 'undo' ? 'redo' : 'undo';
      restored[opposite] = [...restored[opposite], snapshot(current)].slice(-20);
      restored.tombstones = { ...current.tombstones, ...restored.tombstones };
      for (const collection of collections) {
        const ids = new Set(restored[collection].map(e => e.id));
        current[collection].filter(e => !ids.has(e.id)).forEach(e => { restored.tombstones[`${collection}:${e.id}`] = now(); });
        restored[collection].forEach(e => { if (JSON.stringify(e) !== JSON.stringify(current[collection].find(c => c.id === e.id))) e.updatedAt = now(); });
      }
      restored.preferences.updatedAt = now(); await this.persist(restored); return true;
    });
  }
  undo() { return this.travel('undo'); }
  redo() { return this.travel('redo'); }
  mergeRemote(remote: Snapshot): Promise<Snapshot> {
    return this.exclusive(async () => {
      const current = await this.load(); const validated = parseState(clone(remote));
      const merged = mergeSnapshots(snapshot(current), snapshot(validated));
      const conflicts = [...new Map([...current.conflicts, ...merged.conflicts].map(c => [c.id, c])).values()].slice(-100);
      // Undo snapshots predate the merge and could silently erase remote changes.
      const changed = JSON.stringify(snapshot(current)) !== JSON.stringify(merged.state);
      await this.persist({ ...merged.state, undo: changed ? [] : current.undo, redo: changed ? [] : current.redo, conflicts });
      return snapshot(merged.state);
    });
  }
  restoreBackup(backup: Snapshot) {
    return this.mutate(state => {
      const restored = parseState(clone(backup));
      for (const [key, time] of Object.entries(state.tombstones)) restored.tombstones[key] = [restored.tombstones[key] ?? '', time].sort().at(-1)!;
      for (const collection of collections) {
        state[collection].forEach(e => { if (!restored[collection].some(r => r.id === e.id)) restored.tombstones[`${collection}:${e.id}`] = now(); });
        restored[collection].forEach(e => { e.updatedAt = now(); });
      }
      restored.preferences.updatedAt = now(); Object.assign(state, snapshot(restored)); return true;
    });
  }
  recoverTaskConflict(conflictId: string, side: 'local' | 'remote') {
    return this.mutate(state => {
      const conflict = state.conflicts.find(c => c.id === conflictId && c.collection === 'tasks');
      if (!conflict) throw new Error('Conflito inexistente.');
      const task = clone(conflict[side]) as Task;
      task.id = id('recovered'); task.updatedAt = now(); task.createdAt = now();
      if (task.recurrence) task.seriesId = task.id;
      task.projectIds = task.projectIds?.filter(id => state.projects.some(p => p.id === id));
      if (!state.projects.some(p => p.id === task.projectId)) delete task.projectId;
      if (!state.goals.some(g => g.id === task.goalId)) task.goalId = null;
      state.tasks.unshift(task); return task;
    });
  }
}
export const taskRepository = new TaskRepository();
