import { useState } from 'react';
import { View, Text } from 'react-native';
import type { TaskDetails, Task, Project, Recurrence, TaskCommentEntry } from '../../domain/entities/task';
import type { Goal } from '../../domain/entities/productivity';
import { Action, Choices, Field, FormattedNotes } from './ProductivityControls';
import { useColors } from '../theme/ThemeProvider';
import { currentReminderLocation, contextualReminder } from '../../infrastructure/device/reminders';
import { rankAboveTask, rankBelowTask } from '../../domain/services/prioritization';
import { parseDateTime } from '../../shared/utils/dateUtils';
import { FormSection } from './FormSection';
import { ArcaneHeading } from './ArcaneLanguage';

export function TaskDetailsFields({ value, onChange, dueDate, projects, goals, task, history, defaultAuthor }: { value: TaskDetails; onChange: (value: TaskDetails) => void; dueDate: string; projects: Project[]; goals: Goal[]; task: Task; history: Task[]; defaultAuthor?: string }) {
  const c = useColors();
  const [tags, setTags] = useState((value.tags ?? []).map(t => `${t.name}:${t.color}`).join(', '));
  const [reminders, setReminders] = useState((value.reminderMinutes ?? []).join(', '));
  const [exceptions, setExceptions] = useState(value.recurrence?.excludedDates.join(', ') ?? '');
  const [newCommentText, setNewCommentText] = useState('');
  const [commentAuthor, setCommentAuthor] = useState(defaultAuthor?.trim() || 'Você');
  const [message, setMessage] = useState('');
  const set = (patch: Partial<TaskDetails>) => onChange({ ...value, ...patch });
  const rule = (patch: Partial<Recurrence>) => set({ recurrence: { frequency: 'daily', interval: 1, anchorDate: dueDate, excludedDates: [], ...value.recurrence, ...patch } });
  const run = async (operation: () => Promise<void>) => { try { await operation(); } catch (e) { setMessage(e instanceof Error ? e.message : 'Não foi possível concluir.'); } };
  const addCommentEntry = () => {
    const trimmed = newCommentText.trim();
    if (!trimmed) return;
    const entry: TaskCommentEntry = {
      id: `comment-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      author: commentAuthor.trim() || 'Você',
      text: trimmed,
      createdAt: new Date().toISOString(),
    };
    const commentEntries = [...(value.commentEntries ?? []), entry];
    const comments = [
      ...(value.comments ? [value.comments] : []),
      `[${entry.author}] ${entry.text}`,
    ].join('\n').slice(0, 10000);
    set({ commentEntries, comments });
    setNewCommentText('');
  };
  return <View>
    <FormSection title="Dependências e planejamento" description="Predecessoras, janela flexível e prioridade relativa">
      <ArcaneHeading term="chain" />
      {(value.predecessorIds ?? []).map(id => { const predecessor = history.find(t => t.id === id); return predecessor?.status === 'done' ? null : <Text key={id} style={{ color: c.crimson, marginBottom: 8 }}>Aguardando concluir: {predecessor?.title ?? 'tarefa indisponível'}</Text>; })}
      <Text style={{ color: c.ink }}>Concluir antes de iniciar este ritual:</Text>
      {history.filter(t => t.id !== task.id).map(t => <Action key={t.id} label={`${t.status === 'done' ? '✓ ' : ''}${t.title}`} selected={value.predecessorIds?.includes(t.id)} onPress={() => set({ predecessorIds: value.predecessorIds?.includes(t.id) ? value.predecessorIds.filter(id => id !== t.id) : [...value.predecessorIds ?? [], t.id] })} />)}
      <Field label="Disponível a partir de (AAAA-MM-DD)" value={value.earliestDate ?? ''} onChange={earliestDate => set({ earliestDate })} />
      <Field label="Prioridade relativa (-1000 a 1000; maior primeiro)" value={String(value.relativePriority ?? 0)} onChange={n => set({ relativePriority: Number(n) })} />
      {history.filter(t => t.id !== task.id && !t.archived && t.status !== 'done').length > 0 && <>
        <Text style={{ color: c.ink, fontWeight: '600', marginTop: 6, marginBottom: 4 }}>Comparação direta ("Este ritual é mais importante que…"):</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
          {history.filter(t => t.id !== task.id && !t.archived && t.status !== 'done').map(other => {
            const isHigher = (value.relativePriority ?? 0) > (other.relativePriority ?? 0);
            return (
              <Action
                key={other.id}
                label={`${isHigher ? '▲ Mais importante que' : '▽ Menos/igual a'} "${other.title}" (${other.relativePriority ?? 0})`}
                selected={isHigher}
                onPress={() => set({ relativePriority: isHigher ? rankBelowTask(other, value.relativePriority ?? 0) : rankAboveTask(other, value.relativePriority ?? 0) })}
              />
            );
          })}
        </View>
      </>}
      <Field label="Motivo do atraso (para relatórios)" value={value.delayReason ?? ''} onChange={delayReason => set({ delayReason })} />
    </FormSection>
    <FormSection title="Organização e prioridade" description="Pastas, energia, contexto e matriz">
    <Field label="Pasta da tarefa" value={value.folder ?? ''} onChange={folder => set({ folder })} />
    <Text style={{ color: c.ink }}>Projetos adicionais</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{projects.filter(p => !p.archived).map(p => <Action key={p.id} label={p.name} selected={value.projectIds?.includes(p.id)} onPress={() => set({ projectIds: value.projectIds?.includes(p.id) ? value.projectIds.filter(id => id !== p.id) : [...value.projectIds ?? [], p.id] })} />)}</View>
    <Choices label="Energia necessária" value={value.energy ?? 'medium'} options={ [['low', 'Baixa'], ['medium', 'Média'], ['high', 'Alta']] } onChange={energy => set({ energy })} />
    <Field label="Contexto (ex.: casa, escritório)" value={value.context ?? ''} onChange={context => set({ context })} />
    <View style={{ flexDirection: 'row', gap: 8 }}><Action label="Urgente" selected={!!value.urgent} onPress={() => set({ urgent: !value.urgent })} /><Action label="Importante" selected={!!value.important} onPress={() => set({ important: !value.important })} /></View>
    </FormSection>
    <FormSection title="Notas e tags" description={`Formatação, marcadores e ${(value.commentEntries ?? []).length} comentários no histórico`}>
    <Field label="Tags (nome:#cor, separadas por vírgula)" value={tags} onChange={text => { setTags(text); set({ tags: text.split(',').map(s => s.trim()).filter(Boolean).map(s => { const [name, color = '#778b72'] = s.split(':'); return { name: name.trim(), color: color.trim() }; }) }); }} />
    <Field label="Notas formatadas (**negrito**, *itálico*, # título, - lista)" multiline value={value.notes ?? ''} onChange={notes => set({ notes })} />
    {!!value.notes && <FormattedNotes value={value.notes} />}
    <Field label="Comentários (resumo ou observações)" multiline value={value.comments ?? ''} onChange={comments => set({ comments })} />
    <Text style={{ color: c.ink, fontWeight: '700', marginTop: 8, marginBottom: 6 }}>Histórico de discussões e atualizações</Text>
    {(value.commentEntries ?? []).map(entry => (
      <View key={entry.id} style={{ backgroundColor: c.cardPaper, borderColor: c.line, borderWidth: 1, borderRadius: 8, padding: 10, marginBottom: 6 }}>
        <Text style={{ color: c.muted, fontSize: 11, fontWeight: '700' }}>{entry.author} · {new Date(entry.createdAt).toLocaleString()}</Text>
        <Text style={{ color: c.ink, fontSize: 13, marginTop: 2 }}>{entry.text}</Text>
      </View>
    ))}
    <Field label="Autor do comentário" value={commentAuthor} onChange={setCommentAuthor} />
    <Field label="Novo comentário para o histórico" value={newCommentText} onChange={setNewCommentText} />
    <Action label="+ Registrar comentário no histórico" disabled={!newCommentText.trim()} onPress={addCommentEntry} />
    </FormSection>
    <FormSection title="Repetição e lembretes" description={`${value.recurrence ? 'Ritual recorrente' : 'Sem repetição'} · ${value.reminderMinutes?.length ?? 0} alertas`}>
    <Choices label="Repetir" value={value.recurrence?.frequency ?? 'none'} options={ [['none', 'Não repetir'], ['daily', 'Diária'], ['weekly', 'Semanal'], ['monthly', 'Mensal'], ['yearly', 'Anual'], ['custom', 'A cada X dias']] } onChange={frequency => frequency === 'none' ? set({ recurrence: null }) : rule({ frequency })} />
    {!!value.recurrence && <>
      <Field label="Intervalo de repetição" numeric value={String(value.recurrence.interval)} onChange={n => rule({ interval: Number(n) })} />
      <Field label="Repetir até (AAAA-MM-DD, opcional)" value={value.recurrence.until ?? ''} onChange={until => rule({ until: until || undefined })} />
      <Field label="Pular datas (AAAA-MM-DD, separadas por vírgula)" value={exceptions} onChange={text => { setExceptions(text); rule({ excludedDates: text.split(',').map(s => s.trim()).filter(Boolean) }); }} />
      <Text style={{ color: c.muted, marginBottom: 12 }}>Alterar o prazo reagenda somente esta ocorrência. A próxima mantém o calendário da série.</Text>
    </>}
    <Field label="Alertas: minutos antes do prazo (ex.: 0, 15, 60)" value={reminders} onChange={text => { setReminders(text); set({ reminderMinutes: text.split(',').filter(s => s.trim()).map(Number) }); }} />
    <Action label="Sugerir alerta pela agenda e histórico" onPress={() => void run(async () => {
      const date = await contextualReminder(task, history); const deadline = parseDateTime(task.dueDate, task.dueTime);
      if (!date || !deadline) { setMessage('Não há horário livre antes do prazo. Defina uma data e horário futuros.'); return; }
      const minutes = Math.floor((deadline.getTime() - date.getTime()) / 60000);
      const next = [...new Set([...(value.reminderMinutes ?? []), minutes])]; set({ reminderMinutes: next }); setReminders(next.join(', ')); setMessage(`Sugestão adicionada: ${date.toLocaleString()}`);
    })} />
    <Action label="Lembrar ao chegar ao local atual (GPS)" onPress={() => void run(async () => { set({ locationReminder: await currentReminderLocation() }); setMessage('Local selecionado. Ative localização em segundo plano em Preferências para receber o aviso.'); })} />
    {!!value.locationReminder && <>
      <Field label="Nome do local" value={value.locationReminder.label} onChange={label => set({ locationReminder: { ...value.locationReminder!, label } })} />
      <Field label="Raio em metros (100–10000)" numeric value={String(value.locationReminder.radius)} onChange={radius => set({ locationReminder: { ...value.locationReminder!, radius: Number(radius) } })} />
      <Action label="Remover lembrete por localização" onPress={() => set({ locationReminder: null })} />
    </>}
    </FormSection>
    <FormSection title="Metas e registro de tempo" description="Objetivo, tempo real e dificuldade">
    <Choices label="Meta vinculada" value={value.goalId ?? ''} options={ [['', 'Sem meta'], ...goals.map(g => [g.id, g.title] as const)] } onChange={goalId => set({ goalId: goalId || null })} />
    <Field label="Tempo real registrado (minutos)" numeric value={value.actualMinutes === undefined ? '' : String(Math.round(value.actualMinutes * 100) / 100)} onChange={n => set({ actualMinutes: n ? Number(n) : 0 })} />
    <Choices label="Dificuldade percebida" value={String(value.difficulty ?? 3)} options={ [['1', '1 · Muito fácil'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5 · Muito difícil']] } onChange={n => set({ difficulty: Number(n) })} />
    </FormSection>
    {!!message && <Text accessibilityRole="alert" style={{ color: c.ink, marginVertical: 12 }}>{message}</Text>}
  </View>;
}
