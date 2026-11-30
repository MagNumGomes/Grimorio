import type { Task, TaskCategory, TaskPriority, CreateTaskDTO } from '../entities/task';
import type { Goal, TimeSession } from '../entities/productivity';
import { formatToDateString, parseDateTime } from '../../shared/utils/dateUtils';

export function sessionMinutes(session: TimeSession, reference = new Date()): number {
  const end = session.endedAt ? Date.parse(session.endedAt) : reference.getTime();
  const limit = session.plannedMinutes === undefined ? Infinity : session.plannedMinutes * 60000;
  return Math.max(0, Math.min(end - Date.parse(session.startedAt), limit)) / 60000;
}
export function inferEnergy(tasks: Task[], date = new Date()): 'low' | 'medium' | 'high' {
  const hour = date.getHours();
  const completed = tasks.filter(t => t.completedAt && Math.abs(new Date(t.completedAt).getHours() - hour) <= 1);
  if (completed.length >= 3) {
    const difficult = completed.filter(t => (t.difficulty ?? 3) >= 4).length;
    return difficult >= completed.length / 2 ? 'high' : 'medium';
  }
  return hour >= 8 && hour < 12 ? 'high' : hour >= 22 || hour < 7 ? 'low' : 'medium';
}
export const XP_PER_LEVEL = 100;
export const RITUAL_XP = { completion: 10, highPriority: 10, recovery: 5 } as const;
export function arcaneTitleForLevel(level: number): string {
  if (level <= 1) return 'Iniciado do Grimório';
  if (level === 2) return 'Aprendiz dos Rituais';
  if (level <= 4) return 'Escriba da Ordem';
  if (level <= 7) return 'Guardião do Santuário';
  if (level <= 9) return 'Mestre Arcano';
  return 'Arquimago do Tempo';
}
export function completionReward(task: Pick<Task, 'priority' | 'dueDate' | 'dueTime' | 'skipped'>, completedAt: Date) {
  if (task.skipped) return { base: 0, priority: 0, recovery: 0, total: 0 };
  const base = RITUAL_XP.completion;
  const priority = task.priority === 'Alta' ? RITUAL_XP.highPriority : 0;
  const recovery = (parseDateTime(task.dueDate, task.dueTime)?.getTime() ?? Infinity) < +completedAt ? RITUAL_XP.recovery : 0;
  return { base, priority, recovery, total: base + priority + recovery };
}
export function achievements(tasks: Task[], date = new Date(), sessions: TimeSession[] = []) {
  const done = tasks.filter(t => t.status === 'done' && !t.skipped);
  const xp = done.reduce((sum, t) => sum + completionReward(t, new Date(t.completedAt!)).total, 0);
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  const rankTitle = arcaneTitleForLevel(level);
  const todayStr = formatToDateString(date);
  const today = done.filter(t => formatToDateString(new Date(t.completedAt!)) === todayStr).length;
  const highPriorityDone = done.filter(t => t.priority === 'Alta').length;
  const onTimeDone = done.filter(t => {
    if (!t.dueDate || !t.completedAt) return true;
    const due = parseDateTime(t.dueDate, t.dueTime || '23:59');
    return !due || Date.parse(t.completedAt) <= +due;
  }).length;
  const completedDays = new Set(done.filter(t => t.completedAt).map(t => formatToDateString(new Date(t.completedAt!))));
  let streakDays = 0;
  const cursor = new Date(date);
  cursor.setHours(12, 0, 0, 0);
  if (!completedDays.has(formatToDateString(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (completedDays.has(formatToDateString(cursor))) {
    streakDays++;
    cursor.setDate(cursor.getDate() - 1);
  }
  const focusMinutes = Math.round(
    sessions.filter(s => s.kind === 'focus' || s.kind === 'manual').reduce((sum, s) => sum + sessionMinutes(s, date), 0)
  );
  const badges = [
    done.length >= 1 && 'Primeiro ritual',
    done.length >= 10 && 'Constância · 10 rituais',
    highPriorityDone >= 5 && 'Vanguarda · 5 prioridades altas',
    onTimeDone >= 5 && 'Guardião do prazo · 5 pontuais',
    xp >= 500 && 'Mestre do foco',
  ].filter(Boolean) as string[];
  return {
    xp,
    level,
    rankTitle,
    completed: done.length,
    today,
    highPriorityDone,
    onTimeDone,
    streakDays,
    focusMinutes,
    badges,
  };
}
export function formatShareableScore(userName: string | undefined, stats: ReturnType<typeof achievements>): string {
  const holder = userName?.trim() || 'Viajante Arcano';
  const badgeText = stats.badges.length > 0 ? stats.badges.join(' · ') : 'Em busca da primeira insígnia';
  return `✦ Grimório de ${holder}\n🏆 Nível ${stats.level} — ${stats.rankTitle}\n⚡ ${stats.xp} XP acumulados · ${stats.completed} ${stats.completed === 1 ? 'ritual concluído' : 'rituais concluídos'}\n🔥 Constância: ${stats.streakDays} ${stats.streakDays === 1 ? 'dia ativo' : 'dias ativos'}${stats.focusMinutes > 0 ? ` · ◷ ${stats.focusMinutes} min em foco` : ''}\n🎖️ Insígnias (${stats.badges.length}/5): ${badgeText}`;
}
export function goalProgress(goal: Goal, goals: Goal[], tasks: Task[]) {
  const ids = new Set([goal.id]);
  for (let i = 0; i < goals.length; i++) goals.forEach(g => { if (g.parentId && ids.has(g.parentId)) ids.add(g.id); });
  const linked = tasks.filter(t => t.goalId && ids.has(t.goalId) && !t.skipped);
  return { completed: linked.filter(t => t.status === 'done').length, target: goal.target };
}
export interface BusySlot { start: number; end: number }
export function suggestReminderTime(task: Task, history: Task[], busy: BusySlot[], reference = new Date()): Date | undefined {
  const hours = history.filter(t => t.completedAt).map(t => new Date(t.completedAt!).getHours());
  const ranked = Array.from({ length: 13 }, (_, i) => i + 8).sort((a, b) => hours.filter(h => h === b).length - hours.filter(h => h === a).length || a - b);
  const deadline = parseDateTime(task.dueDate, task.dueTime)?.getTime() ?? reference.getTime() + 7 * 86400000;
  for (let day = 0; day < 7; day++) for (const hour of ranked) {
    const date = new Date(reference); date.setDate(date.getDate() + day); date.setHours(hour, 0, 0, 0);
    const start = date.getTime(), end = start + task.estimatedMinutes * 60000;
    if (start > reference.getTime() && end <= deadline && busy.every(s => end <= s.start || start >= s.end)) return date;
  }
  return undefined;
}

export interface EstimateRefinementResult {
  suggestedMinutes: number;
  sampleCount: number;
  averageRatio: number;
  averageDifficulty: number;
  explanation: string;
}

export function refineEstimateFromHistory(
  history: Task[],
  category: TaskCategory,
  priority: TaskPriority,
  baseMinutes = 30
): EstimateRefinementResult {
  const measured = history.filter(
    t => t.status === 'done' && !t.skipped && typeof t.actualMinutes === 'number' && t.actualMinutes > 0 && t.estimatedMinutes > 0
  );
  const exactMatches = measured.filter(t => t.category === category && t.priority === priority);
  const categoryMatches = measured.filter(t => t.category === category);
  const pool = exactMatches.length > 0 ? exactMatches : categoryMatches.length > 0 ? categoryMatches : measured;

  if (pool.length === 0) {
    return {
      suggestedMinutes: Math.max(1, Math.min(1440, Math.round(baseMinutes))),
      sampleCount: 0,
      averageRatio: 1,
      averageDifficulty: 3,
      explanation: 'Sem histórico concluído suficiente; mantendo estimativa base.',
    };
  }

  const ratios = pool.map(t => {
    const rawRatio = t.actualMinutes! / t.estimatedMinutes;
    const diffFactor = t.difficulty !== undefined ? 1 + (t.difficulty - 3) * 0.05 : 1;
    return Math.max(0.25, Math.min(4, rawRatio * diffFactor));
  });
  const averageRatio = ratios.reduce((sum, r) => sum + r, 0) / ratios.length;
  const averageDifficulty =
    pool.reduce((sum, t) => sum + (t.difficulty ?? 3), 0) / pool.length;

  const suggestedMinutes = Math.max(
    1,
    Math.min(1440, Math.round(baseMinutes * averageRatio))
  );

  const deltaPercent = Math.round((averageRatio - 1) * 100);
  const direction =
    deltaPercent > 0
      ? `+${deltaPercent}% pelo histórico real`
      : deltaPercent < 0
      ? `${deltaPercent}% pelo histórico real`
      : 'alinhada ao histórico';

  return {
    suggestedMinutes,
    sampleCount: pool.length,
    averageRatio: Math.round(averageRatio * 100) / 100,
    averageDifficulty: Math.round(averageDifficulty * 10) / 10,
    explanation: `Sugerido: ${suggestedMinutes} min (${direction}, ${pool.length} ${pool.length === 1 ? 'registro' : 'registros'}, dificuldade média ${averageDifficulty.toFixed(1)}/5).`,
  };
}

export interface GoalBreakdownPlan {
  childGoals: Array<Omit<Goal, 'id' | 'updatedAt'> & { tempKey: string; parentTempKey?: string }>;
  dailyTasks: Array<CreateTaskDTO & { goalTempKey: string }>;
}

export function generateGoalBreakdownPlan(goal: Goal, referenceDate = formatToDateString(new Date())): GoalBreakdownPlan {
  const parse = (value: string) => new Date(value + 'T12:00:00');
  const start = parse(referenceDate), deadline = parse(goal.dueDate);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(deadline.getTime()) || deadline < start) throw new Error('O plano precisa de um prazo a partir de hoje.');
  if (!Number.isInteger(goal.target) || goal.target < 1 || goal.target > 366) throw new Error('O desdobramento automático aceita de 1 a 366 ações por plano.');
  const days: string[] = [];
  for (const date = new Date(start); date <= deadline; date.setDate(date.getDate() + 1)) {
    days.push(formatToDateString(date));
    if (days.length > 3660) throw new Error('Use um horizonte de até dez anos.');
  }
  const childGoals: GoalBreakdownPlan['childGoals'] = [];
  const dailyTasks: GoalBreakdownPlan['dailyTasks'] = [];
  const months = new Map<string, { dates: string[]; quarter: string }>();
  for (let i = 0; i < goal.target; i++) {
    const date = days[Math.min(days.length - 1, Math.floor((i + 0.5) * days.length / goal.target))];
    const month = date.slice(0, 7), quarter = date.slice(0, 4) + '-Q' + Math.ceil(Number(date.slice(5, 7)) / 3);
    const bucket = months.get(month) ?? { dates: [], quarter }; bucket.dates.push(date); months.set(month, bucket);
    dailyTasks.push({ goalTempKey: goal.period === 'month' ? 'self' : month, title: (goal.title + ' · Ação ' + (i + 1) + '/' + goal.target).slice(0, 120), description: 'Etapa diária do plano: ' + goal.title + '. Edite o conteúdo para detalhar esta ação.', dueDate: date, priority: 'Média', category: 'Organização', estimatedMinutes: 30 });
  }
  const periodEnd = (month: string, quarter = false) => {
    const year = Number(month.slice(0, 4)), number = Number(month.slice(5, 7));
    const end = formatToDateString(new Date(year, quarter ? Math.ceil(number / 3) * 3 : number, 0, 12));
    return end < goal.dueDate ? end : goal.dueDate;
  };
  if (goal.period === 'year' || goal.period === 'semester') {
    for (const quarter of new Set([...months.values()].map(m => m.quarter))) {
      const entries = [...months].filter(([, m]) => m.quarter === quarter);
      childGoals.push({ tempKey: quarter, parentId: goal.id, title: (goal.title + ' · ' + quarter).slice(0, 120), period: 'quarter', target: entries.reduce((sum, [, m]) => sum + m.dates.length, 0), dueDate: periodEnd(entries.at(-1)![0], true) });
    }
  }
  if (goal.period !== 'month') for (const [month, bucket] of months) childGoals.push({ tempKey: month, ...(goal.period === 'quarter' ? { parentId: goal.id } : { parentTempKey: bucket.quarter }), title: (goal.title + ' · ' + month).slice(0, 120), period: 'month', target: bucket.dates.length, dueDate: periodEnd(month) });
  return { childGoals, dailyTasks };
}
