import { defaultPreferences, type AppState, type Snapshot } from '../entities/productivity';
import { isValidDateFormat, validateCreateTaskInput } from './taskValidation';

const timestamp = (v: unknown) => typeof v === 'string' && Number.isFinite(Date.parse(v));
const text = (v: unknown, max = 120) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
function check(ok: unknown, message: string): asserts ok { if (!ok) throw new Error(message); }
export function normalizeExtras(state: AppState): void {
  state.templates ??= []; state.sessions ??= []; state.goals ??= [];
  state.preferences ??= { ...defaultPreferences }; state.tombstones ??= {};
  state.undo ??= []; state.redo ??= []; state.conflicts ??= [];
  state.completionHistory ??= state.tasks.filter(t => t.status === 'done' && t.completedAt && !t.skipped).map(t => ({ id: `${t.id}:${t.completedAt}`, taskId: t.id, task: JSON.parse(JSON.stringify(t)), updatedAt: t.updatedAt }));
  check(Array.isArray(state.completionHistory) && state.completionHistory.every(r => r && text(r.id, 180) && text(r.taskId) && timestamp(r.updatedAt) && r.task?.status === 'done' && timestamp(r.task.completedAt) && validateCreateTaskInput(r.task).isValid), 'Histórico de conclusões inválido.');
  check(new Set(state.completionHistory.map(r => r.id)).size === state.completionHistory.length, 'Conclusões duplicadas.');
  for (const list of [state.templates, state.sessions, state.goals]) {
    check(Array.isArray(list) && list.every(e => e && text(e.id) && timestamp(e.updatedAt)), 'Registros de produtividade inválidos.');
    check(new Set(list.map(e => e.id)).size === list.length, 'Registros duplicados.');
  }
  for (const t of state.templates) check(text(t.name) && t.task && validateCreateTaskInput(t.task).isValid, 'Modelo inválido.');
  for (const s of state.sessions) {
    check(text(s.label) && ['manual', 'focus', 'break', 'background'].includes(s.kind) && timestamp(s.startedAt) && (s.taskId === undefined || text(s.taskId)) && (s.endedAt === undefined || (timestamp(s.endedAt) && s.endedAt >= s.startedAt)), 'Sessão inválida.');
    check(s.plannedMinutes === undefined || (Number.isInteger(s.plannedMinutes) && s.plannedMinutes >= 1 && s.plannedMinutes <= 1440), 'Duração inválida.');
  }
  for (const g of state.goals) {
    check(text(g.title) && ['year', 'semester', 'quarter', 'month'].includes(g.period) && Number.isInteger(g.target) && g.target > 0 && g.target <= 100000 && isValidDateFormat(g.dueDate), 'Meta inválida.');
    const seen = new Set([g.id]); let parentId = g.parentId;
    while (parentId) {
      check(!seen.has(parentId), 'Uma meta não pode conter ciclos.'); seen.add(parentId);
      const parent = state.goals.find(p => p.id === parentId); check(parent, 'Meta superior inexistente.'); parentId = parent.parentId;
    }
  }
  const p = state.preferences;
  check(p.userName === undefined || (typeof p.userName === 'string' && p.userName.length <= 60), 'Nome do usuário inválido.');
  check(p.onboardingCompleted === undefined || typeof p.onboardingCompleted === 'boolean', 'Estado de introdução inválido.');
  check(p.folders === undefined || (Array.isArray(p.folders) && p.folders.every(f => text(f, 60)) && new Set(p.folders).size === p.folders.length), 'Pastas inválidas.');
  check(p && ['arcane', 'forest', 'ocean'].includes(p.theme) && ['on', 'off', 'auto'].includes(p.nightMode) && ['comfortable', 'compact'].includes(p.density) && ['list', 'kanban', 'matrix'].includes(p.layout) && ['auto', 'low', 'medium', 'high'].includes(p.energy) && typeof p.context === 'string' && p.context.length <= 60 && typeof p.autoTimer === 'boolean' && timestamp(p.updatedAt), 'Preferências inválidas.');
  check([p.nightStart, p.nightEnd].every(n => Number.isInteger(n) && n >= 0 && n <= 23), 'Horário noturno inválido.');
  check([p.focusMinutes, p.breakMinutes, p.dailyGoal].every(n => Number.isInteger(n) && n >= 1 && n <= 1440), 'Metas e durações devem estar entre 1 e 1440.');
  check(state.tombstones && typeof state.tombstones === 'object' && !Array.isArray(state.tombstones) && Object.entries(state.tombstones).every(([key, value]) => /^(tasks|projects|templates|sessions|goals):.+$/.test(key) && timestamp(value)), 'Exclusões inválidas.');
  check(Array.isArray(state.undo) && Array.isArray(state.redo) && state.undo.length <= 20 && state.redo.length <= 20 && Array.isArray(state.conflicts), 'Histórico inválido.');
  check(state.conflicts.length <= 100 && state.conflicts.every(c => c && text(c.id, 500) && ['tasks', 'projects', 'templates', 'sessions', 'goals'].includes(c.collection) && text(c.entityId) && timestamp(c.resolvedAt) && c.local && typeof c.local === 'object' && c.remote && typeof c.remote === 'object'), 'Conflitos inválidos.');
}
export function snapshot(state: Snapshot): Snapshot {
  const { version, tasks, projects, templates, sessions, goals, preferences, tombstones, completionHistory = [] } = state;
  return JSON.parse(JSON.stringify({ version, tasks, projects, templates, sessions, goals, preferences, tombstones, completionHistory }));
}
