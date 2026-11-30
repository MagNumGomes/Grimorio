import test from 'node:test';
import assert from 'node:assert/strict';
import { nextOccurrence } from '../../src/domain/services/recurrence';
import { achievements, arcaneTitleForLevel, completionReward, formatShareableScore, goalProgress, inferEnergy, sessionMinutes, suggestReminderTime, refineEstimateFromHistory, generateGoalBreakdownPlan } from '../../src/domain/services/productivity';
import { calculatePriorityScore } from '../../src/domain/services/prioritization';
import { filterTasks, buildTaskSearchIndex, searchTasksWithIndex } from '../../src/domain/services/taskFiltering';
import { validateCreateTaskInput } from '../../src/domain/services/taskValidation';
import { getInitialSeedTasks, TaskRepository } from '../../src/infrastructure/repositories/taskRepository';
import type { Recurrence } from '../../src/domain/entities/task';
import type { Goal, TimeSession } from '../../src/domain/entities/productivity';
import { taskAlerts } from '../../src/domain/services/reminderPlanning';

test('Displayed reward breakdown matches earned XP, level boundaries and reopening behavior', () => {
  const task = { ...getInitialSeedTasks()[0], dueDate: '2026-11-22', dueTime: '10:00', priority: 'Alta' as const, status: 'done' as const, completedAt: new Date(2026, 10, 22, 11).toISOString() };
  assert.deepEqual(completionReward(task, new Date(2026, 10, 22, 10)), { base: 10, priority: 10, recovery: 0, total: 20 });
  assert.deepEqual(completionReward(task, new Date(task.completedAt)), { base: 10, priority: 10, recovery: 5, total: 25 });
  const tasks = Array.from({ length: 4 }, (_, i) => ({ ...task, id: `reward-${i}` }));
  const stats = achievements(tasks, new Date(task.completedAt));
  assert.equal(stats.xp, 100); assert.equal(stats.level, 2); assert.equal(stats.today, 4);
  assert.equal(achievements(tasks.map(t => ({ ...t, archived: true }))).xp, 100);
  assert.equal(achievements([{ ...task, status: 'todo', completedAt: undefined }]).xp, 0);
  assert.equal(completionReward({ ...task, skipped: true }, new Date(task.completedAt)).total, 0);
});

test('Recurrence preserves month-end and leap-year anchors, skips exceptions and respects the end', () => {
  const monthly: Recurrence = { frequency: 'monthly', interval: 1, anchorDate: '2024-01-31', excludedDates: [] };
  assert.equal(nextOccurrence(monthly, '2024-01-31'), '2024-02-29');
  assert.equal(nextOccurrence(monthly, '2024-02-29'), '2024-03-31');
  const yearly: Recurrence = { ...monthly, frequency: 'yearly', anchorDate: '2024-02-29' };
  assert.equal(nextOccurrence(yearly, '2024-02-29'), '2025-02-28');
  assert.equal(nextOccurrence(yearly, '2027-02-28'), '2028-02-29');
  assert.equal(nextOccurrence({ ...monthly, excludedDates: ['2024-02-29'] }, '2024-01-31'), '2024-03-31');
  assert.equal(nextOccurrence({ ...monthly, until: '2024-02-01' }, '2024-01-31'), undefined);
  assert.equal(nextOccurrence({ ...monthly, frequency: 'weekly', interval: 2 }, '2024-01-31'), '2024-02-14');
  assert.equal(nextOccurrence({ ...monthly, frequency: 'custom', interval: 3 }, '2024-01-31'), '2024-02-03');
  assert.equal(nextOccurrence({ ...monthly, anchorDate: '0099-12-31' }, '0099-12-31'), '0100-01-31');
});

test('Reminder plans preserve multiple offsets, remove completed/archived tasks and discard past alerts', () => {
  const task = { ...getInitialSeedTasks()[0], dueDate: '2026-10-19', dueTime: '12:00', reminderMinutes: [0, 15, 60] };
  const reference = new Date('2026-10-19T11:30:00').getTime();
  const alerts = taskAlerts([task], reference);
  assert.deepEqual(alerts.map(a => new Date(a.at).getMinutes()), [45, 0]);
  assert.equal(new Set(alerts.map(a => a.id)).size, 2);
  assert.deepEqual(taskAlerts([{ ...task, status: 'done' }, { ...task, archived: true }], reference), []);
  assert.equal(validateCreateTaskInput({ ...task, dueDate: '' }).isValid, false);
});

test('Contextual priorities are bounded, deterministic and react to energy/context overrides', () => {
  const task = { ...getInitialSeedTasks()[0], energy: 'high' as const, context: 'casa' };
  const date = new Date('2026-10-18T10:00:00');
  const fit = calculatePriorityScore(task, date, { energy: 'high', context: 'casa' });
  const mismatch = calculatePriorityScore(task, date, { energy: 'low', context: 'rua' });
  assert.equal(fit.score - mismatch.score, 25);
  assert.ok(fit.score <= 100 && fit.score >= 0);
  assert.deepEqual(fit, calculatePriorityScore(task, date, { energy: 'high', context: 'casa' }));
  assert.equal(inferEnergy([], new Date('2026-10-18T23:00:00')), 'low');
  assert.equal(inferEnergy(Array.from({ length: 3 }, () => ({ ...task, completedAt: new Date('2026-10-17T23:00:00').toISOString(), difficulty: 5 })), new Date('2026-10-18T23:00:00')), 'high');
});

test('Search combines formatted notes, comments, tags, dates, folders and multiple projects using local search index', async () => {
  const task = { ...getInitialSeedTasks()[0], notes: '**Alquimia**', comments: 'Biblioteca', tags: [{ name: 'Leitura', color: '#123456' }], projectIds: ['second'], folder: 'Estudos', createdAt: '2026-10-01T12:00:00Z', dueDate: '2026-10-20', important: true, urgent: false };
  const index = buildTaskSearchIndex([task]);
  assert.equal(searchTasksWithIndex(index, 'alquimia').has(task.id), true);
  assert.equal(filterTasks([task], { searchQuery: 'biblioteca', projectId: 'second', tag: 'Leitura', createdFrom: '2026-10-01', createdTo: '2026-10-01', dueTo: '2026-10-21', folder: 'Estudos', quadrant: '01' }, index).length, 1);
  assert.equal(filterTasks([task], { searchQuery: 'ALQUIMIA' }, index).length, 1);
  assert.equal(filterTasks([task], { dueFrom: '2026-10-21' }, index).length, 0);

  const repo = new TaskRepository(null);
  const created = await repo.createTask({ title: 'Revisão de código', category: 'Trabalho', priority: 'Alta', estimatedMinutes: 30 });
  const withComment = await repo.addTaskComment(created.id, 'Discutir refatoração do módulo de autenticação', 'João');
  assert.equal(withComment.commentEntries?.length, 1);
  assert.equal(filterTasks([withComment], { searchQuery: 'refatoracao' }).length, 1);
});

test('Timers derive elapsed time from timestamps, clamp focus deadlines and preserve parallel time', () => {
  const session: TimeSession = { id: 's', label: 'Estudar', kind: 'focus', startedAt: '2026-10-18T10:00:00Z', updatedAt: '2026-10-18T10:00:00Z', plannedMinutes: 50 };
  assert.equal(sessionMinutes(session, new Date('2026-10-18T10:23:30Z')), 23.5);
  assert.equal(sessionMinutes(session, new Date('2026-10-18T12:00:00Z')), 50);
  assert.equal(sessionMinutes({ ...session, kind: 'background', plannedMinutes: undefined }, new Date('2026-10-18T12:00:00Z')), 120);
  assert.equal(sessionMinutes(session, new Date('2026-10-18T09:00:00Z')), 0);
});

test('Reminder suggestions avoid busy calendar slots and use completion patterns', () => {
  const task = { ...getInitialSeedTasks()[0], estimatedMinutes: 60, dueDate: '2026-10-18', dueTime: '18:00' };
  const reference = new Date('2026-10-18T08:30:00');
  const history = [{ ...task, completedAt: new Date('2026-10-17T10:00:00').toISOString() }];
  assert.equal(suggestReminderTime(task, history, [], reference)?.getHours(), 10);
  const busy = [{ start: new Date('2026-10-18T09:00:00').getTime(), end: new Date('2026-10-18T11:00:00').getTime() }];
  assert.equal(suggestReminderTime(task, history, busy, reference)?.getHours(), 11);
  assert.equal(suggestReminderTime({ ...task, dueTime: '09:00' }, history, busy, reference), undefined);
});

test('XP does not reward skipped occurrences and hierarchical goals count each linked task once', () => {
  const t = { ...getInitialSeedTasks()[0], status: 'done' as const, completedAt: new Date().toISOString(), goalId: 'child' };
  const goals: Goal[] = [{ id: 'parent', title: 'Ano', period: 'year', target: 10, dueDate: '2026-12-31', updatedAt: t.updatedAt }, { id: 'child', parentId: 'parent', title: 'Mês', period: 'month', target: 3, dueDate: '2026-10-31', updatedAt: t.updatedAt }];
  assert.equal(goalProgress(goals[0], goals, [t]).completed, 1);
  assert.equal(achievements([{ ...t, skipped: true }]).xp, 0);
  assert.equal(achievements([t]).today, 1);
});

test('Completion feedback refines future time estimates and strategic goals break down into quarterly, monthly and daily tasks', async () => {
  const baseTask = getInitialSeedTasks()[0];
  const history = [
    { ...baseTask, status: 'done' as const, category: 'Estudos' as const, priority: 'Alta' as const, estimatedMinutes: 30, actualMinutes: 45, difficulty: 4, completedAt: '2026-10-10T10:00:00Z' },
    { ...baseTask, id: 'task-h2', status: 'done' as const, category: 'Estudos' as const, priority: 'Alta' as const, estimatedMinutes: 30, actualMinutes: 45, difficulty: 4, completedAt: '2026-10-11T10:00:00Z' },
  ];
  const refined = refineEstimateFromHistory(history, 'Estudos', 'Alta', 30);
  assert.equal(refined.sampleCount, 2);
  assert.ok(refined.suggestedMinutes > 30, 'Should refine upward when actualMinutes > estimatedMinutes and difficulty is high');

  const repo = new TaskRepository(null);
  const annualGoal = await repo.saveGoal({ title: 'Dominar Arquitetura Mobile', period: 'year', target: 12, dueDate: '2026-12-31' });
  const plan = generateGoalBreakdownPlan(annualGoal, '2026-01-01');
  assert.ok(plan.childGoals.some(g => g.period === 'quarter'));
  assert.ok(plan.childGoals.some(g => g.period === 'month'));
  assert.ok(plan.dailyTasks.length >= 4);

  const breakdownResult = await repo.breakdownGoal(annualGoal.id, '2026-01-01');
  assert.equal(breakdownResult.createdGoals.length, 16);
  assert.equal(breakdownResult.createdTasks.length, 12);
  const state = await repo.getState();
  assert.ok(state.tasks.some(t => t.goalId && breakdownResult.createdGoals.some(g => g.id === t.goalId)));
});

test('Extended runtime validation rejects malformed rules, reminders and metadata', () => {
  const task = getInitialSeedTasks()[0];
  for (const patch of [{ recurrence: { frequency: 'daily', interval: 0 } }, { energy: 'invalid' }, { reminderMinutes: [-1] }, { reminderMinutes: [10, 10] }, { actualMinutes: NaN }, { difficulty: 6 }, { tags: [{ name: 'X', color: 'red' }] }, { projectIds: ['a', 'a'] }, { locationReminder: { latitude: 91, longitude: 0, radius: 10, label: '' } }]) {
    assert.equal(validateCreateTaskInput({ ...task, ...patch } as never).isValid, false);
  }
});

test('Arcane rank titles, streak days, 5 badges and shareable score format include user name and level', () => {
  assert.equal(arcaneTitleForLevel(1), 'Iniciado do Grimório');
  assert.equal(arcaneTitleForLevel(2), 'Aprendiz dos Rituais');
  assert.equal(arcaneTitleForLevel(3), 'Escriba da Ordem');
  assert.equal(arcaneTitleForLevel(5), 'Guardião do Santuário');
  assert.equal(arcaneTitleForLevel(8), 'Mestre Arcano');
  assert.equal(arcaneTitleForLevel(10), 'Arquimago do Tempo');

  const baseTask = getInitialSeedTasks()[0];
  const tasks = Array.from({ length: 10 }, (_, i) => ({
    ...baseTask,
    id: `t-${i}`,
    status: 'done' as const,
    priority: 'Alta' as const,
    dueDate: '2026-10-20',
    completedAt: i < 5 ? '2026-10-18T10:00:00.000Z' : '2026-10-17T10:00:00.000Z',
  }));
  const stats = achievements(tasks, new Date('2026-10-18T12:00:00.000Z'));
  assert.equal(stats.level, 3);
  assert.equal(stats.rankTitle, 'Escriba da Ordem');
  assert.equal(stats.streakDays, 2);
  assert.ok(stats.badges.includes('Vanguarda · 5 prioridades altas'));
  assert.ok(stats.badges.includes('Guardião do prazo · 5 pontuais'));

  const shared = formatShareableScore('Mago João', stats);
  assert.ok(shared.includes('Grimório de Mago João'));
  assert.ok(shared.includes('Nível 3 — Escriba da Ordem'));
  assert.ok(shared.includes('200 XP'));
});
