import { useState, useEffect, useCallback, useMemo } from 'react';
import type { Task, Project, CreateTaskDTO, UpdateTaskDTO, CreateProjectDTO, TaskStatus, TaskSortOrder } from '../../domain/entities/task';
import { suggestTaskOrder, calculatePriorityScore } from '../../domain/services/prioritization';
import { filterTasks, buildTaskSearchIndex } from '../../domain/services/taskFiltering';
import { taskRepository } from '../../infrastructure/repositories/taskRepository';
import { getTodayDateString, parseDateTime } from '../../shared/utils/dateUtils';
import type { TaskFilterOptions } from '../../domain/entities/task';
import { defaultPreferences, type AppState } from '../../domain/entities/productivity';
import { AppState as NativeAppState } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { getSyncSettings, synchronize } from '../../infrastructure/sync/syncService';
import { getGoogleTasksConfig, syncGoogleTasks } from '../../infrastructure/sync/googleTasks';
import { reconcileReminders, updatePush } from '../../infrastructure/device/reminders';

export function useTasks() {
  const [state, setState] = useState<AppState | null>(null);
  const [extraFilters, setExtraFilters] = useState<TaskFilterOptions>({});
  const [syncStatus, setSyncStatus] = useState('Sincronização não configurada');
  const [deviceError, setDeviceError] = useState<string | null>(null);
  const preferences = state?.preferences ?? defaultPreferences;
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [todayOnly, setTodayOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState<TaskSortOrder>('suggested');
  const [clock, setClock] = useState(() => new Date());
  useEffect(() => { const timer = setInterval(() => setClock(new Date()), 60000); return () => clearInterval(timer); }, []);
  const refresh = useCallback(async () => {
    const next = await taskRepository.getState();
    setState(next); setTasks(next.tasks); setProjects(next.projects);
  }, []);
  const reload = useCallback(async () => {
    setLoading(true); setError(null);
    try { await refresh(); } catch (e) { setError(e instanceof Error ? e.message : 'Falha ao carregar dados.'); }
    finally { setLoading(false); }
  }, [refresh]);
  useEffect(() => { void reload(); }, [reload]);
  const syncNow = useCallback(async () => {
    const googleCfg = await getGoogleTasksConfig();
    if (googleCfg?.autoSync && googleCfg.token) {
      const currentTasks = await taskRepository.getTasks();
      await syncGoogleTasks(googleCfg.token, googleCfg.listId || '@default', currentTasks.filter(t => !t.archived).map(t => t.id)).catch(() => undefined);
    }
    if (!await getSyncSettings()) {
      await refresh();
      setSyncStatus(googleCfg?.autoSync && googleCfg.token ? `Google Tasks sincronizado às ${new Date().toLocaleTimeString()}` : 'Sincronização não configurada');
      return;
    }
    setSyncStatus('Sincronizando…');
    try { await synchronize(); await updatePush(await taskRepository.getTasks()); await refresh(); setSyncStatus(`Sincronizado às ${new Date().toLocaleTimeString()}`); }
    catch (e) { setSyncStatus(`Pendente: ${e instanceof Error ? e.message : 'Sem conexão'}`); throw e; }
  }, [refresh]);
  useEffect(() => {
    const sync = () => { void syncNow().catch(() => undefined); };
    const connection = NetInfo.addEventListener(info => { if (info.isConnected) sync(); });
    const app = NativeAppState.addEventListener('change', value => { if (value === 'active') { sync(); setClock(new Date()); } });
    const timer = setInterval(sync, 60000);
    return () => { connection(); app.remove(); clearInterval(timer); };
  }, [syncNow]);
  const documentKey = JSON.stringify([tasks, projects, state?.templates, state?.goals, state?.sessions, state?.completionHistory, preferences, state?.tombstones]);
  useEffect(() => {
    if (!state) return;
    const timer = setTimeout(() => { void syncNow().catch(() => undefined); }, 1500);
    return () => clearTimeout(timer);
  }, [documentKey, syncNow]);
  const reminderKey = JSON.stringify([tasks, state?.sessions]);
  useEffect(() => { if (state) void reconcileReminders(tasks, state.sessions).then(() => setDeviceError(null)).catch(e => setDeviceError(e.message)); }, [reminderKey]);
  const mutate = useCallback(async <T,>(operation: () => Promise<T>) => { const value = await operation(); await refresh(); return value; }, [refresh]);
  const activeTasks = useMemo(() => tasks.filter(t => !t.archived), [tasks]);
  const archivedTasks = useMemo(() => tasks.filter(t => t.archived), [tasks]);
  const searchIndex = useMemo(() => buildTaskSearchIndex(tasks), [tasks]);
  const hasActiveFilters = statusFilter !== 'all' || categoryFilter !== 'all' || priorityFilter !== 'all' || projectFilter !== 'all' || todayOnly || Object.values(extraFilters).some(Boolean);
  const clearFilters = () => { setStatusFilter('all'); setCategoryFilter('all'); setPriorityFilter('all'); setProjectFilter('all'); setTodayOnly(false); setExtraFilters({}); };
  const processedTasks = useMemo(() => {
    const filtered = filterTasks(tasks, { ...extraFilters, status: statusFilter, category: categoryFilter, priority: priorityFilter, projectId: projectFilter, dueDate: todayOnly ? getTodayDateString() : undefined }, searchIndex);
    if (sortOrder === 'suggested') return suggestTaskOrder(filtered, clock, { energy: preferences.energy, context: preferences.context, history: tasks });
    const weights = { Alta: 3, Média: 2, Baixa: 1 };
    filtered.sort((a, b) => {
      if (sortOrder === 'priority') return weights[b.priority] - weights[a.priority];
      if (sortOrder === 'effort') return a.estimatedMinutes - b.estimatedMinutes;
      if (sortOrder === 'createdAt') return b.createdAt.localeCompare(a.createdAt);
      if (sortOrder === 'title') return a.title.localeCompare(b.title);
      return (parseDateTime(a.dueDate, a.dueTime)?.getTime() ?? Number.MAX_SAFE_INTEGER) - (parseDateTime(b.dueDate, b.dueTime)?.getTime() ?? Number.MAX_SAFE_INTEGER);
    });
    return filtered.map(t => calculatePriorityScore(t, clock));
  }, [tasks, statusFilter, categoryFilter, priorityFilter, projectFilter, todayOnly, sortOrder, clock, extraFilters, preferences, searchIndex]);
  return {
    state, preferences, refresh, mutate, syncNow, syncStatus, deviceError, extraFilters, setExtraFilters, searchIndex,
    tasks, projects, activeTasks, archivedTasks, processedTasks, loading, error, reload,
    statusFilter, setStatusFilter, categoryFilter, setCategoryFilter, priorityFilter, setPriorityFilter,
    projectFilter, setProjectFilter, todayOnly, setTodayOnly, sortOrder, setSortOrder, hasActiveFilters, clearFilters,
    createTask: (dto: CreateTaskDTO) => mutate(() => taskRepository.createTask(dto)),
    updateTask: (id: string, dto: UpdateTaskDTO) => mutate(() => taskRepository.updateTask(id, dto)),
    toggleStatus: (id: string) => mutate(() => taskRepository.toggleTaskStatus(id)),
    toggleSubtask: (id: string, subId: string) => mutate(() => taskRepository.toggleSubtask(id, subId)),
    moveTask: (id: string, status: TaskStatus) => mutate(() => taskRepository.moveTaskKanban(id, status)),
    moveTaskToFolder: (id: string, folder?: string) => mutate(() => taskRepository.moveTaskToFolder(id, folder)),
    addTaskComment: (id: string, text: string, author?: string) => mutate(() => taskRepository.addTaskComment(id, text, author)),
    breakdownGoal: (goalId: string) => mutate(() => taskRepository.breakdownGoal(goalId)),
    archiveTask: (id: string) => mutate(() => taskRepository.archiveTask(id)),
    restoreTask: (id: string) => mutate(() => taskRepository.restoreTask(id)),
    deleteTask: (id: string) => mutate(() => taskRepository.deleteTask(id)),
    clearSampleTasks: () => mutate(() => taskRepository.clearSampleTasks()),
    createProject: (dto: CreateProjectDTO) => mutate(() => taskRepository.createProject(dto)),
    deleteProject: async (id: string) => { await mutate(() => taskRepository.deleteProject(id)); if (projectFilter === id) setProjectFilter('all'); },
  };
}
