import type { Snapshot } from '../entities/productivity';
import { formatToDateString, parseDateTime } from '../../shared/utils/dateUtils';

export function productivityReport(state: Snapshot, period: 'week' | 'month', anchor = new Date()) {
  const start = new Date(anchor.getFullYear(), anchor.getMonth(), period === 'month' ? 1 : anchor.getDate() - (anchor.getDay() + 6) % 7);
  const end = new Date(start);
  if (period === 'month') end.setMonth(end.getMonth() + 1); else end.setDate(end.getDate() + 7);
  const records = new Map((state.completionHistory ?? []).map(r => [r.id, r.task]));
  state.tasks.filter(t => t.completedAt && !t.skipped).forEach(t => records.set(`${t.id}:${t.completedAt}`, t));
  const completed = [...records.values()].filter(t => t.completedAt && Date.parse(t.completedAt) >= +start && Date.parse(t.completedAt) < +end && !t.skipped);
  const late = completed.filter(t => { const due = parseDateTime(t.dueDate, t.dueTime || '23:59'); return due && Date.parse(t.completedAt!) > +due; });
  const overdue = state.tasks.filter(t => !t.archived && t.status !== 'done' && t.dueDate && t.dueDate >= formatToDateString(start) && t.dueDate < formatToDateString(end) && +(parseDateTime(t.dueDate, t.dueTime || '23:59')!) < +anchor);
  const measured = completed.filter(t => t.actualMinutes !== undefined);
  const categories = [...new Set(completed.map(t => t.category))].map(category => ({ category, count: completed.filter(t => t.category === category).length }));
  const delayed = [...late, ...overdue];
  const reasons = delayed.reduce<Record<string, number>>((acc, t) => { const reason = t.delayReason?.trim() || 'Sem motivo registrado'; acc[reason] = (acc[reason] ?? 0) + 1; return acc; }, {});
  const patterns: Record<string, number> = {};
  const suggestions: string[] = [];
  const manySubtasks = delayed.filter(t => t.subtasks.length >= 3).length;
  const lowPriority = delayed.filter(t => t.priority === 'Baixa').length;
  const longEffort = delayed.filter(t => t.estimatedMinutes >= 90).length;
  const underestimated = delayed.filter(t => t.actualMinutes !== undefined && t.actualMinutes > t.estimatedMinutes * 1.25).length;
  const blockedByDeps = delayed.filter(t => (t.predecessorIds?.length ?? 0) > 0).length;
  if (manySubtasks > 0) {
    patterns['Tarefas com muitas subtarefas (≥3)'] = manySubtasks;
    suggestions.push('Divida tarefas com muitas subtarefas em rituais menores e independentes para reduzir gargalos.');
  }
  if (lowPriority > 0) {
    patterns['Prioridade baixa adiada'] = lowPriority;
    suggestions.push('Reavalie tarefas de prioridade baixa: reagende prazos realistas, delegue ou arquive o que não for essencial.');
  }
  if (longEffort > 0) {
    patterns['Esforço estimado extenso (≥90 min)'] = longEffort;
    suggestions.push('Reserve blocos dedicados no planejamento diário ou quebre tarefas longas em sessões Pomodoro de 50 minutos.');
  }
  if (underestimated > 0) {
    patterns['Esforço subestimado (tempo real > estimado)'] = underestimated;
    suggestions.push('Aplique a sugestão de estimativa refinada pelo histórico ao criar novas tarefas semelhantes.');
  }
  if (blockedByDeps > 0) {
    patterns['Encadeamento de dependências'] = blockedByDeps;
    suggestions.push('Priorize e antecipe a conclusão das tarefas predecessoras para liberar os itens dependentes.');
  }
  if (delayed.length > 0 && suggestions.length === 0) {
    suggestions.push('Antecipe lembretes e utilize o Planejamento Diário com a agenda para distribuir os prazos.');
  }
  return { start, end, completed: completed.length, measured: measured.length, averageMinutes: measured.length ? measured.reduce((sum, t) => sum + t.actualMinutes!, 0) / measured.length : null, categories, late: late.length, overdue: overdue.length, onTime: completed.filter(t => t.dueDate).length - late.length, reasons, patterns, suggestions };
}
