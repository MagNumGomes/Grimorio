import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import type { Task } from '../../domain/entities/task';
import { calendarDays, calendarTasks, localCalendarDate, shiftCalendar, type CalendarMode } from '../../domain/services/calendar';
import { getTodayDateString } from '../../shared/utils/dateUtils';
import { Action, Choices } from './ProductivityControls';
import { useColors } from '../theme/ThemeProvider';

export function TaskCalendar({ tasks, renderTask, onCreate }: { tasks: Task[]; renderTask: (task: Task) => React.ReactNode; onCreate?: (date: string) => void }) {
  const c = useColors(); const [selected, setSelected] = useState(getTodayDateString()); const [mode, setMode] = useState<CalendarMode>('month');
  const days = calendarDays(selected, mode), scheduled = calendarTasks(tasks, selected);
  const taskCount = (count: number) => `${count} ${count === 1 ? 'tarefa' : 'tarefas'}`;
  const unscheduled = tasks.filter(t => !t.archived && !t.dueDate && !t.scheduledStart).length;
  return <View style={{ marginVertical: 8 }}>
    <Choices label="Calendário" value={mode} options={ [['day', 'Dia'], ['week', 'Semana'], ['month', 'Mês']] } onChange={setMode} />
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Período anterior" onPress={() => setSelected(shiftCalendar(selected, mode, -1))} style={{ minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: c.line, borderRadius: 14 }}><Text style={{ fontSize: 24, color: c.ink }}>‹</Text></Pressable>
      <Text accessibilityRole="header" style={{ flex: 1, textAlign: 'center', color: c.ink, fontWeight: '700', fontSize: 17 }}>{localCalendarDate(selected).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Próximo período" onPress={() => setSelected(shiftCalendar(selected, mode, 1))} style={{ minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: c.line, borderRadius: 14 }}><Text style={{ fontSize: 24, color: c.ink }}>›</Text></Pressable>
    </View>
    {mode !== 'day' && <View style={{ flexDirection: 'row' }}>{['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map(day => <Text key={day} style={{ width: `${100 / 7}%`, textAlign: 'center', color: c.muted, marginBottom: 6 }}>{day}</Text>)}</View>}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', backgroundColor: c.cardPaper, borderRadius: 16, overflow: 'hidden' }}>{days.map(day => { const count = calendarTasks(tasks, day).length; const today = day === getTodayDateString(); return <Pressable key={day} accessibilityRole="button" accessibilityLabel={`${localCalendarDate(day).toLocaleDateString('pt-BR')}${today ? ', hoje' : ''}, ${taskCount(count)}`} accessibilityState={{ selected: day === selected }} onPress={() => setSelected(day)} style={{ width: mode === 'day' ? '100%' : `${100 / 7}%`, minHeight: 54, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: today ? c.gold : 'transparent', backgroundColor: day === selected ? c.plum : c.cardPaper, opacity: mode === 'month' && day.slice(0, 7) !== selected.slice(0, 7) ? 0.55 : 1 }}><Text style={{ fontSize: 15, color: day === selected ? c.goldLight : c.ink, fontWeight: today || day === selected ? '800' : '400' }}>{Number(day.slice(-2))}</Text><Text style={{ color: day === selected ? c.goldLight : c.goldDark, fontSize: 10 }}>{count ? `• ${count}` : ' '}</Text></Pressable>; })}</View>
    <Action label="Voltar para hoje" onPress={() => setSelected(getTodayDateString())} />
    <Text style={{ color: c.ink, fontWeight: '700', marginVertical: 16 }}>{localCalendarDate(selected).toLocaleDateString('pt-BR')} · {taskCount(scheduled.length)}</Text>
    {onCreate && <Action label="+ Ritual neste dia" onPress={() => onCreate(selected)} />}
    {scheduled.map(task => <View key={task.id}>{renderTask(task)}</View>)}
    {!scheduled.length && <Text style={{ color: c.muted, marginBottom: 12 }}>Nenhuma tarefa planejada ou com prazo neste dia.</Text>}
    <Text style={{ color: c.muted, marginTop: 8 }}>{unscheduled === 1 ? '1 tarefa sem prazo fica disponível na lista.' : `${unscheduled} tarefas sem prazo ficam disponíveis na lista.`}</Text>
  </View>;
}
