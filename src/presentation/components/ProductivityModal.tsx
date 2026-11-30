import { useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, Platform, BackHandler } from 'react-native';
import { MobileModal as Modal, ModalHeader } from './MobileModal';
import { StatusBar } from 'expo-status-bar';
import * as KeepAwake from 'expo-keep-awake';
import * as NavigationBar from 'expo-navigation-bar';
import type { useTasks } from '../hooks/useTasks';
import type { Goal, Preferences } from '../../domain/entities/productivity';
import { taskRepository } from '../../infrastructure/repositories/taskRepository';
import { goalProgress, sessionMinutes } from '../../domain/services/productivity';
import { ArcaneJourney } from './ArcaneJourney';
import { suggestTaskOrder } from '../../domain/services/prioritization';
import { buildTaskSearchIndex, searchTasksWithIndex } from '../../domain/services/taskFiltering';
import { getTodayDateString, formatToDateString } from '../../shared/utils/dateUtils';
import { configureSync, getSyncSettings, listBackups, restoreCloudBackup } from '../../infrastructure/sync/syncService';
import { enableGeofencing, requestNotifications, reconcileReminders, schedulePush, setDeepFocusNotificationBlock } from '../../infrastructure/device/reminders';
import { useColors, useNightMode } from '../theme/ThemeProvider';
import { Action, Choices, Field, FormattedNotes } from './ProductivityControls';
import { enableDeepFocus, disableDeepFocus, requestDeepFocusAccess, pinFocusScreen } from '../../infrastructure/device/deepFocus';
import { DateTimeField } from './DateTimeField';
import { VALID_CATEGORIES, VALID_PRIORITIES } from '../../domain/services/taskValidation';
import { SectionTabs } from './SectionTabs';
import { FormSection } from './FormSection';
import { ArcaneHeading } from './ArcaneLanguage';
import { FocusDial } from './FocusDial';

type Data = ReturnType<typeof useTasks>;
type Tab = 'focus' | 'history' | 'templates' | 'goals' | 'settings' | 'sync';
const tabs: [Tab, string][] = [['focus', 'Foco'], ['history', 'Histórico'], ['templates', 'Modelos'], ['goals', 'Metas'], ['settings', 'Preferências'], ['sync', 'Nuvem']];

export function ProductivityModal({
  visible,
  onClose,
  data,
  onEdit,
  initialFocusedTaskId = null,
}: {
  visible: boolean;
  onClose: () => void;
  data: Data;
  onEdit: (id: string) => void;
  initialFocusedTaskId?: string | null;
}) {
  const c = useColors(); const [tab, setTab] = useState<Tab>('focus');
  const night = useNightMode();
  const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false);
  const [clock, setClock] = useState(new Date());
  const [deep, setDeep] = useState(false);
  const [focusDayActive, setFocusDayActive] = useState(false);
  const [focusedTaskId, setFocusedTaskId] = useState<string | null>(initialFocusedTaskId);
  const [backgroundLabel, setBackgroundLabel] = useState('');
  const [historyQuery, setHistoryQuery] = useState('');
  const [from, setFrom] = useState(getTodayDateString()); const [to, setTo] = useState(getTodayDateString());
  const [category, setCategory] = useState('all'); const [priority, setPriority] = useState('all');
  const [goalTitle, setGoalTitle] = useState(''); const [goalPeriod, setGoalPeriod] = useState<Goal['period']>('year');
  const [parent, setParent] = useState(''); const [goalTarget, setGoalTarget] = useState('12'); const [goalDue, setGoalDue] = useState(`${new Date().getFullYear()}-12-31`);
  const [autoBreakdown, setAutoBreakdown] = useState(true);
  const [url, setUrl] = useState(''); const [token, setToken] = useState(''); const [password, setPassword] = useState('');
  const [pushProject, setPushProject] = useState('4ef407c5-7cc1-4c7a-b563-d737a1a7b97b'); const [backups, setBackups] = useState<string[]>([]);
  const stopping = useRef(new Set<string>());
  const sessions = data.state?.sessions ?? [], goals = data.state?.goals ?? [];
  const running = sessions.filter(s => !s.endedAt);
  const mutate = data.mutate;
  const run = async (operation: () => Promise<unknown>, success = 'Salvo.') => {
    setBusy(true); setMessage('');
    try { await operation(); setMessage(success); } catch (e) { setMessage(e instanceof Error ? e.message : 'Não foi possível concluir.'); }
    finally { setBusy(false); }
  };
  useEffect(() => { const timer = setInterval(() => setClock(new Date()), 1000); return () => clearInterval(timer); }, []);
  useEffect(() => {
    setFocusedTaskId(initialFocusedTaskId ?? null);
  }, [initialFocusedTaskId, visible]);
  useEffect(() => {
    running.filter(s => s.plannedMinutes && sessionMinutes(s, clock) >= s.plannedMinutes && !stopping.current.has(s.id)).forEach(s => {
      stopping.current.add(s.id);
      void mutate(() => taskRepository.stopSession(s.id)).then(() => setMessage(s.kind === 'break' ? 'Pausa concluída. Pronto para outro ciclo?' : 'Ciclo concluído. Faça uma pausa de 10 minutos.')).catch(e => setMessage(e.message)).finally(() => stopping.current.delete(s.id));
    });
  }, [clock, sessions]);
  useEffect(() => {
    if (!visible) {
      setDeep(false);
      setFocusDayActive(false);
      setFocusedTaskId(null);
      setDeepFocusNotificationBlock(false);
    }
    if (visible) void getSyncSettings().then(config => { if (config) { setUrl(config.url); setToken(config.token); setPassword(config.password); } }).catch(e => setMessage(e.message));
  }, [visible]);

  useEffect(() => () => { void disableDeepFocus(); }, []);
  useEffect(() => { if (!visible) void disableDeepFocus(); }, [visible]);
  useEffect(() => { if (deep && !running.some(s => s.kind === 'focus' && !s.endedAt)) { void disableDeepFocus(); setDeep(false); } }, [deep, sessions]);
  const toggleDeep = async () => {
    if (deep) { await disableDeepFocus(); setDeep(false); return; }
    if (!await requestDeepFocusAccess()) throw new Error('Autorize o Não Perturbe nas configurações e volte para ativar o foco profundo.');
    const active = running.find(s => s.kind !== 'background');
    if (active && active.kind !== 'focus') throw new Error('Encerre o cronômetro livre ou a pausa antes do foco profundo.');
    const target = focusedTask ?? important[0]?.task;
    if (!active && !target) throw new Error('Selecione uma tarefa pendente para iniciar o foco.');
    if (!active) await mutate(() => taskRepository.startSession({ taskId: target!.id, label: target!.title, kind: 'focus', plannedMinutes: data.preferences.focusMinutes }));
    const remaining = active ? Math.max(1, (active.plannedMinutes ?? 50) - sessionMinutes(active)) : data.preferences.focusMinutes;
    await enableDeepFocus(remaining);
    setDeep(true);
    if (target) setFocusedTaskId(target.id);
  };
  const isFullScreen = deep || Boolean(focusedTaskId) || focusDayActive;

  useEffect(() => {
    setDeepFocusNotificationBlock(deep);
    if (!isFullScreen || !visible) return;
    void KeepAwake.activateKeepAwakeAsync('grimorio-focus').catch(e => setMessage(e.message));
    if (Platform.OS === 'android') void NavigationBar.setVisibilityAsync('hidden').catch(e => setMessage(e.message));
    const sub = Platform.OS === 'android' && deep
      ? BackHandler.addEventListener('hardwareBackPress', () => {
          setMessage('Modo de foco profundo ativo: use "Desbloquear e sair do foco profundo" para encerrar.');
          return true;
        })
      : null;
    return () => {
      sub?.remove();
      setDeepFocusNotificationBlock(false);
      KeepAwake.deactivateKeepAwake('grimorio-focus');
      if (Platform.OS === 'android') void NavigationBar.setVisibilityAsync('visible').catch(() => undefined);
    };
  }, [isFullScreen, deep, visible]);

  const preference = (patch: Partial<Preferences>) => { void run(() => mutate(() => taskRepository.updatePreferences(patch))); };
  const completedTasks = (data.state?.completionHistory ?? []).map(r => ({ ...r.task, id: r.id, sourceTaskId: r.taskId }));
  const matchedHistoryIds = historyQuery.trim() ? searchTasksWithIndex(buildTaskSearchIndex(completedTasks), historyQuery) : null;
  const history = completedTasks.filter(
    t =>
      t.completedAt &&
      !t.skipped &&
      (!from || formatToDateString(new Date(t.completedAt)) >= from) &&
      (!to || formatToDateString(new Date(t.completedAt)) <= to) &&
      (category === 'all' || category === t.category) &&
      (priority === 'all' || priority === t.priority) &&
      (!matchedHistoryIds || matchedHistoryIds.has(t.id))
  ).sort((a, b) => b.completedAt!.localeCompare(a.completedAt!));
  const measured = history.filter(t => t.actualMinutes !== undefined && t.actualMinutes > 0);
  const accuracy = measured.length ? Math.round(measured.reduce((sum, t) => sum + Math.min(t.estimatedMinutes, t.actualMinutes!) / Math.max(t.estimatedMinutes, t.actualMinutes!) * 100, 0) / measured.length) : null;
  const important = suggestTaskOrder(data.activeTasks.filter(t => t.status !== 'done' && (!t.dueDate || t.dueDate <= getTodayDateString())), clock, { energy: data.preferences.energy, context: data.preferences.context, history: data.tasks }).slice(0, 3);
  const focusedTask = focusedTaskId ? data.tasks.find(t => t.id === focusedTaskId) ?? null : null;

  const activateFocusDayWithPomodoro = () => {
    setFocusDayActive(true);
    const topTask = important[0]?.task;
    const hasActiveWorkTimer = running.some(s => s.kind !== 'background');
    if (topTask && !hasActiveWorkTimer) {
      void run(
        () => mutate(() => taskRepository.startSession({ taskId: topTask.id, label: topTask.title, kind: 'focus', plannedMinutes: data.preferences.focusMinutes })),
        `Modo foco ativado! Pomodoro de ${data.preferences.focusMinutes} min iniciado para "${topTask.title}".`
      );
    } else {
      setMessage('Modo foco do dia ativado: exibindo apenas as tarefas mais importantes de hoje.');
    }
  };

  const section = (title: string) => <Text style={{ color: c.ink, fontSize: 19, fontWeight: '700', marginVertical: 14 }}>{title}</Text>;
  const text = (value: string) => <Text style={{ color: c.ink, lineHeight: 21, marginVertical: 6 }}>{value}</Text>;
  const card = { backgroundColor: c.cardPaper, borderRadius: 10, padding: 14, marginVertical: 6, borderColor: c.line, borderWidth: 1 };

  if (focusedTask) {
    return (
      <Modal visible={visible} animationType="fade" onRequestClose={() => { if (!deep) setFocusedTaskId(null); }}>
        <View style={{ flex: 1, backgroundColor: c.paper }}>
          <StatusBar hidden />
          <ScrollView contentContainerStyle={{ padding: 24, maxWidth: 760, width: '100%', alignSelf: 'center', flexGrow: 1, justifyContent: 'center' }}>
            <Text style={{ color: c.goldDark, fontSize: 12, fontWeight: '800', letterSpacing: 1.2 }}>
              {deep ? 'FOCO PROFUNDO · INTERAÇÃO LIMITADA E NOTIFICAÇÕES BLOQUEADAS' : 'SANTUÁRIO · FOCO EM UMA TAREFA'}
            </Text>
            <Text style={{ color: c.ink, fontSize: 28, fontWeight: '800', marginVertical: 12 }}>{focusedTask.title}</Text>
            {text('Santuário é seu espaço de foco. Pomodoro é uma sessão com duração definida; o círculo mostra o tempo restante. Encerrar registra o tempo, sem concluir a tarefa.')}
            <Text style={{ color: c.muted, fontSize: 14, marginBottom: 12 }}>
              {focusedTask.category} · Prioridade {focusedTask.priority} · Estimado: {focusedTask.estimatedMinutes} min
              {focusedTask.dueDate ? ` · Prazo: ${focusedTask.dueDate}${focusedTask.dueTime ? ` às ${focusedTask.dueTime}` : ''}` : ''}
            </Text>
            {!!focusedTask.description && <Text style={{ color: c.ink, fontSize: 16, lineHeight: 24, marginBottom: 14 }}>{focusedTask.description}</Text>}
            {!!focusedTask.notes && (
              <View style={card}>
                <Text style={{ color: c.muted, fontSize: 12, fontWeight: '700', marginBottom: 6 }}>Notas enriquecidas</Text>
                <FormattedNotes value={focusedTask.notes} />
              </View>
            )}
            {focusedTask.subtasks.length > 0 && (
              <View style={card}>
                <Text style={{ color: c.ink, fontWeight: '700', marginBottom: 8 }}>
                  Subtarefas e Checklist ({focusedTask.subtasks.filter(s => s.completed).length}/{focusedTask.subtasks.length})
                </Text>
                {focusedTask.subtasks.map(sub => (
                  <Action
                    key={sub.id}
                    label={`${sub.completed ? '✓' : '○'} ${sub.title}${sub.dueDate ? ` (${sub.dueDate})` : ''}`}
                    selected={sub.completed}
                    onPress={() => void run(() => data.toggleSubtask(focusedTask.id, sub.id))}
                  />
                ))}
              </View>
            )}
            {running.filter(s => s.taskId === focusedTask.id || s.kind === 'focus').map(s => (
              <View key={s.id} style={card}>
                {text(`Cronômetro ativo · ${s.label}`)}
                <FocusDial elapsedMinutes={sessionMinutes(s, clock)} plannedMinutes={s.plannedMinutes} label={s.label} />
                <Action label="Encerrar e registrar tempo" disabled={busy} onPress={() => void run(() => mutate(() => taskRepository.stopSession(s.id)))} />
              </View>
            ))}
            {!running.some(s => s.kind !== 'background') && (
              <Action
                label={`Iniciar Pomodoro (${data.preferences.focusMinutes} min) nesta tarefa`}
                selected
                disabled={busy}
                onPress={() => void run(() => mutate(() => taskRepository.startSession({ taskId: focusedTask.id, label: focusedTask.title, kind: 'focus', plannedMinutes: data.preferences.focusMinutes })))}
              />
            )}
            <Action
              label={deep ? 'Desbloquear foco profundo' : 'Ativar foco profundo (bloquear notificações e interação)'}
              selected={deep}
              disabled={busy} onPress={() => void run(toggleDeep)}
            />
            {deep && <Action label="Fixar o aplicativo na tela (confirmar no Android)" onPress={() => void run(pinFocusScreen)} />}
            {!!message && <Text accessibilityRole="alert" style={{ color: c.ink, marginVertical: 12 }}>{message}</Text>}
            {Platform.OS === 'android' && (
              <Action
                label="Configurar API Não Perturbe do Android"
                onPress={() => void run(() => requestDeepFocusAccess(), 'Ajuste o Não Perturbe do Android.')}
              />
            )}
            {!deep && (
              <Action
                label="Sair da tela cheia"
                onPress={() => {
                  setFocusedTaskId(null);
                  if (initialFocusedTaskId) onClose();
                }}
              />
            )}
          </ScrollView>
        </View>
      </Modal>
    );
  }

  return <Modal visible={visible} animationType="slide" onRequestClose={() => { if (!deep) onClose(); }}>
    <View style={{ flex: 1, backgroundColor: c.paper }}>
      <StatusBar hidden={isFullScreen} style={night ? 'light' : 'dark'} />
      <ModalHeader
        title={deep ? 'Foco profundo (bloqueio ativo)' : focusDayActive ? 'Foco do dia · Pomodoro ativo' : tab === 'focus' ? 'Santuário · Foco' : tabs.find(([key]) => key === tab)?.[1] ?? 'Seu grimório'}
        onClose={deep ? () => void run(toggleDeep) : focusDayActive ? () => setFocusDayActive(false) : onClose}
      />
      {!isFullScreen && <SectionTabs label="Ferramentas do grimório" value={tab} options={tabs} onChange={setTab} />}
      <ScrollView key={tab} contentContainerStyle={{ padding: data.preferences.density === 'compact' ? 12 : 22, maxWidth: 1000, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        {!isFullScreen && tab === 'focus' && <ArcaneJourney tasks={data.tasks} sessions={sessions} dailyGoal={data.preferences.dailyGoal} userName={data.preferences.userName} reference={clock} />}
        {!!message && <Text accessibilityRole="alert" style={{ color: c.ink, backgroundColor: c.line, padding: 12, marginVertical: 10 }}>{message}</Text>}
        {(tab === 'focus' || isFullScreen) && <>
          <ArcaneHeading term="sanctuary" />
          {!focusDayActive ? (
            <Action
              label={`✦ Ativar Foco do Dia e iniciar Pomodoro (${data.preferences.focusMinutes} min)`}
              selected
              disabled={busy}
              onPress={activateFocusDayWithPomodoro}
            />
          ) : (
            <Action
              label="Sair do modo Foco do Dia (mostrar todas as abas)"
              onPress={() => setFocusDayActive(false)}
            />
          )}
          {running.map(s => <View key={s.id} style={card}>
            {text(`${s.kind === 'background' ? '♫ Atividade paralela' : s.kind === 'break' ? 'Pausa' : 'Cronômetro Pomodoro'} · ${s.label}`)}
            <FocusDial elapsedMinutes={sessionMinutes(s, clock)} plannedMinutes={s.plannedMinutes} label={s.label} />
            <Action label="Encerrar e registrar tempo" disabled={busy} onPress={() => void run(() => mutate(() => taskRepository.stopSession(s.id)))} />
          </View>)}
          {text('Recompor as energias significa fazer uma pausa. Escolha a duração abaixo.')}
          <Action label="Pausa de 10 minutos" disabled={busy || running.some(s => s.kind !== 'background')} onPress={() => void run(() => mutate(() => taskRepository.startSession({ label: 'Pausa de recuperação', kind: 'break', plannedMinutes: 10 })))} />
          <Action label={`Pausa personalizada · ${data.preferences.breakMinutes} min`} disabled={busy || running.some(s => s.kind !== 'background')} onPress={() => void run(() => mutate(() => taskRepository.startSession({ label: 'Pausa', kind: 'break', plannedMinutes: data.preferences.breakMinutes })))} />
          <Action
            label={deep ? 'Desbloquear foco profundo (restaurar notificações e navegação)' : 'Modo de foco profundo (bloquear notificações e limitar interação)'}
            selected={deep}
            disabled={busy} onPress={() => void run(toggleDeep)}
          />
          {Platform.OS === 'android' && <Action label="Abrir API Não Perturbe do Android" onPress={() => void run(() => requestDeepFocusAccess(), 'Ajuste o Não Perturbe conforme suas preferências.')} />}
          {text('Após 50 minutos contínuos, o sistema sugere e registra uma pausa de 10 minutos. No foco profundo, alertas do aplicativo ficam silenciados e a navegação é bloqueada.')}
          {running.some(s => (s.kind === 'manual' || s.kind === 'focus') && sessionMinutes(s, clock) >= 50) && text('Hora de descansar: 50 minutos contínuos atingidos. Inicie uma pausa de 10 minutos.')}
          {important.map(({ task }) => <View key={task.id} style={card}>
            {text(task.title)}
            <Action label={`Pomodoro · ${data.preferences.focusMinutes} min`} disabled={busy || running.some(s => s.kind !== 'background')} onPress={() => void run(() => mutate(() => taskRepository.startSession({ taskId: task.id, label: task.title, kind: 'focus', plannedMinutes: data.preferences.focusMinutes })))} />
            <Action label="Cronômetro livre" disabled={busy || running.some(s => s.kind !== 'background')} onPress={() => void run(() => mutate(() => taskRepository.startSession({ taskId: task.id, label: task.title, kind: 'manual' })))} />
            <Action label="⛶ Modo tela cheia desta tarefa" onPress={() => setFocusedTaskId(task.id)} />
            {!deep && <Action label="Abrir ritual" onPress={() => { onClose(); onEdit(task.id); }} />}
          </View>)}
          {important.length === 0 && text('Nenhum ritual pendente para hoje.')}
          {!isFullScreen && <><Field label="Atividade de fundo (ex.: ouvir podcast)" value={backgroundLabel} onChange={setBackgroundLabel} /><Action label="Iniciar atividade paralela" disabled={busy || !backgroundLabel.trim() || running.some(s => s.kind === 'background')} onPress={() => void run(() => mutate(() => taskRepository.startSession({ label: backgroundLabel.trim(), kind: 'background' })))} /></>}
        </>}
        {!isFullScreen && tab === 'history' && <>
          <ArcaneHeading term="chronicles" />
          <Field label="Pesquisar no histórico (título, descrição, notas ou comentários)" value={historyQuery} onChange={setHistoryQuery} />
          <View style={{ marginBottom: 12 }}>
            <Text style={{ color: c.ink, fontWeight: '600', marginBottom: 6 }}>Conclusão de</Text>
            <DateTimeField label="Conclusão de" value={from} onChange={setFrom} allowClear />
          </View>
          <View style={{ marginBottom: 12 }}>
            <Text style={{ color: c.ink, fontWeight: '600', marginBottom: 6 }}>Conclusão até</Text>
            <DateTimeField label="Conclusão até" value={to} onChange={setTo} allowClear />
          </View>
          <Choices label="Categoria" value={category} options={ [['all', 'Todas'], ...VALID_CATEGORIES.map(c => [c, c] as const)] } onChange={setCategory} />
          <Choices label="Prioridade" value={priority} options={ [['all', 'Todas'], ...VALID_PRIORITIES.map(p => [p, p] as const)] } onChange={setPriority} />
          {text(`${history.length} concluídos · Precisão das estimativas: ${accuracy === null ? 'sem medições' : `${accuracy}%`}`)}
          {!history.length && text('Nenhuma conclusão neste período. Amplie as datas ou remova os filtros para consultar outros registros.')}
          {history.map(t => <View key={t.id} style={card}>{text(`${t.title} · ${new Date(t.completedAt!).toLocaleString()}`)}{text(`Estimado: ${t.estimatedMinutes} min · Real: ${t.actualMinutes === undefined ? 'não informado' : `${t.actualMinutes.toFixed(1)} min`} · Diferença: ${t.actualMinutes === undefined ? '—' : `${(t.actualMinutes - t.estimatedMinutes).toFixed(1)} min`} · Dificuldade: ${t.difficulty ?? '—'}`)}<Action disabled={!data.tasks.some(current => current.id === t.sourceTaskId)} label="Abrir tarefa original" onPress={() => { onClose(); onEdit(t.sourceTaskId); }} /></View>)}
          {section('Linha do tempo diária (alocação em barras horizontais)')}
          {text('Cada barra compara a duração registrada com uma referência de 8 horas; não representa a posição do evento no relógio.')}
          {sessions.filter(s => (!to || formatToDateString(new Date(s.startedAt)) <= to) && (!from || formatToDateString(s.endedAt ? new Date(s.endedAt) : clock) >= from)).sort((a, b) => a.startedAt.localeCompare(b.startedAt)).map(s => <View key={s.id} style={card}>{text(`${new Date(s.startedAt).toLocaleString()} → ${s.endedAt ? new Date(s.endedAt).toLocaleString() : 'Em andamento'}`)}{text(`${s.label} · ${{ manual: 'Cronômetro livre', focus: 'Foco', break: 'Pausa', background: 'Atividade paralela' }[s.kind]} · ${sessionMinutes(s, clock).toFixed(1)} min`)}<View style={{ height: 10, borderRadius: 5, backgroundColor: c.line, overflow: 'hidden', marginTop: 4 }}><View style={{ height: 10, backgroundColor: c.gold, width: `${Math.min(100, Math.max(4, sessionMinutes(s, clock) / 480 * 100))}%` }} /></View></View>)}
        </>}
        {!isFullScreen && tab === 'templates' && <>
          <ArcaneHeading term="formula" />{text('Salve uma tarefa como modelo pelo formulário de edição. Cada uso cria um novo ritual com um único toque, checklist reiniciado e prazo para hoje.')}
          {!data.state?.templates.length && text('Seu acervo ainda não tem modelos. Abra uma tarefa existente, toque em Editar e escolha Salvar como modelo.')}
          {(data.state?.templates ?? []).map(t => <View key={t.id} style={card}>{text(t.name)}<Action label="Criar tarefa a partir do modelo" selected disabled={busy} onPress={() => void run(() => mutate(() => taskRepository.instantiateTemplate(t.id)), 'Nova tarefa criada para hoje.')} /><Action label="Excluir modelo" disabled={busy} onPress={() => void run(() => mutate(() => taskRepository.deleteTemplate(t.id)))} /></View>)}
        </>}
        {!isFullScreen && tab === 'goals' && <>
          {section('Planejamento estratégico e metas')}
          {text('Defina metas anuais ou semestrais e o sistema as desdobra automaticamente em objetivos trimestrais, mensais e tarefas diárias alinhadas.')}
          {goals.map(g => {
            const p = goalProgress(g, goals, data.tasks);
            return (
              <View key={g.id} style={card}>
                {text(`${g.title} · ${{ year: 'Anual', semester: 'Semestral', quarter: 'Trimestral', month: 'Mensal' }[g.period]} · até ${g.dueDate.split('-').reverse().join('/')}`)}
                {g.parentId && text(`Parte de: ${goals.find(parentGoal => parentGoal.id === g.parentId)?.title}`)}
                {text(`${p.completed}/${p.target} tarefas concluídas`)}
                <View style={{ height: 8, backgroundColor: c.line, marginBottom: 8 }}>
                  <View style={{ height: 8, width: `${Math.min(100, p.completed / p.target * 100)}%`, backgroundColor: c.gold }} />
                </View>
                <Action
                  label="✦ Desdobrar automaticamente em plano trimestral, mensal e diário"
                  selected
                  disabled={busy}
                  onPress={() =>
                    void run(async () => {
                      const res = await data.breakdownGoal(g.id);
                      setMessage(`Plano estratégico gerado: ${res.createdGoals.length} submetas e ${res.createdTasks.length} tarefas diárias criadas.`);
                    }, 'Plano de ação desdobrado automaticamente!')
                  }
                />
                <Action
                  label="Usar como objetivo superior no formulário"
                  onPress={() => {
                    setParent(g.id);
                    setGoalPeriod(g.period === 'year' || g.period === 'semester' ? 'quarter' : 'month');
                  }}
                />
              </View>
            );
          })}
          <Field label="Título da meta estratégica" value={goalTitle} onChange={setGoalTitle} />
          <Choices label="Período" value={goalPeriod} options={ [['year', 'Anual'], ['semester', 'Semestral'], ['quarter', 'Trimestral'], ['month', 'Mensal']] } onChange={setGoalPeriod} />
          <Choices label="Objetivo superior" value={parent} options={ [['', 'Independente'], ...goals.map(g => [g.id, g.title] as const)] } onChange={setParent} />
          <Field label="Quantidade de tarefas para atingir a meta" value={goalTarget} numeric onChange={setGoalTarget} />
          <View style={{ marginBottom: 12 }}>
            <Text style={{ color: c.ink, fontWeight: '600', marginBottom: 6 }}>Prazo da meta</Text>
            <DateTimeField label="Prazo da meta" value={goalDue} onChange={setGoalDue} />
          </View>
          <Action
            label={`Desdobrar automaticamente ao criar: ${autoBreakdown ? 'sim' : 'não'}`}
            selected={autoBreakdown}
            onPress={() => setAutoBreakdown(!autoBreakdown)}
          />
          <Action
            label="Criar meta estratégica"
            selected
            disabled={busy}
            onPress={() =>
              void run(async () => {
                const created = await mutate(() =>
                  taskRepository.saveGoal({
                    title: goalTitle,
                    period: goalPeriod,
                    parentId: parent || undefined,
                    target: Number(goalTarget),
                    dueDate: goalDue,
                  })
                );
                if (autoBreakdown) {
                  await data.breakdownGoal(created.id);
                }
                setGoalTitle('');
              }, autoBreakdown ? 'Meta criada e desdobrada automaticamente em plano trimestral, mensal e diário!' : 'Meta criada.')
            }
          />
        </>}
        {!isFullScreen && tab === 'settings' && <>
          {section('Preferências')}
          <FormSection title="Perfil e conta" description="Seu nome nas conquistas, comentários e listas compartilhadas" initiallyOpen>
          <TextPreference label="Nome da conta no Grimório" value={data.preferences.userName ?? ''} save={userName => preference({ userName: userName.trim() })} />
          </FormSection>
          <FormSection title="Aparência" description="Tema, modo noturno, densidade e layout" initiallyOpen>
          <Choices label="Tema" value={data.preferences.theme} options={ [['arcane', 'Arcano'], ['forest', 'Floresta'], ['ocean', 'Oceano']] } onChange={theme => preference({ theme })} />
          <Choices label="Modo noturno" value={data.preferences.nightMode} options={ [['off', 'Desativado'], ['on', 'Ativado'], ['auto', 'Por horário']] } onChange={nightMode => preference({ nightMode })} />
          {data.preferences.nightMode === 'auto' && <><NumberPreference label="Início da noite (hora 0–23)" value={data.preferences.nightStart} save={nightStart => preference({ nightStart })} />
          <NumberPreference label="Fim da noite (hora 0–23)" value={data.preferences.nightEnd} save={nightEnd => preference({ nightEnd })} /></>}
          <Choices label="Densidade" value={data.preferences.density} options={ [['comfortable', 'Confortável'], ['compact', 'Compacta']] } onChange={density => preference({ density })} />
          <Choices label="Layout inicial" value={data.preferences.layout} options={ [['list', 'Lista'], ['kanban', 'Kanban'], ['matrix', 'Matriz']] } onChange={layout => preference({ layout })} />
          </FormSection>
          <FormSection title="Ritmo e metas" description="Energia, meta diária e cronômetros">
          <Choices label="Energia atual para sugestões" value={data.preferences.energy} options={ [['auto', 'Inferir por horário e histórico'], ['low', 'Baixa'], ['medium', 'Média'], ['high', 'Alta']] } onChange={energy => preference({ energy })} />
          <TextPreference label="Contexto atual" value={data.preferences.context} save={context => preference({ context })} />
          <NumberPreference label="Meta mínima diária" value={data.preferences.dailyGoal} save={dailyGoal => preference({ dailyGoal })} />
          <NumberPreference label="Duração do foco (minutos)" value={data.preferences.focusMinutes} save={focusMinutes => preference({ focusMinutes })} />
          <NumberPreference label="Duração da pausa (minutos)" value={data.preferences.breakMinutes} save={breakMinutes => preference({ breakMinutes })} />
          <Action label={`Cronômetro automático ao iniciar tarefa: ${data.preferences.autoTimer ? 'ativado' : 'desativado'}`} onPress={() => preference({ autoTimer: !data.preferences.autoTimer })} />
          </FormSection>
          <FormSection title="Alertas e permissões" description="Notificações, localização e push Android">
          <Action label="Ativar notificações locais" disabled={busy} onPress={() => void run(async () => { await requestNotifications(); await reconcileReminders(data.tasks, sessions); }, 'Notificações ativadas.')} />
          {text('Localização: ao autorizar acesso em segundo plano, o Android poderá avisar quando você entrar nas regiões configuradas nas tarefas.')}
          <Action label="Autorizar geofences em segundo plano" disabled={busy} onPress={() => void run(async () => { await enableGeofencing(); await reconcileReminders(data.tasks, sessions); }, 'Lembretes por localização ativados.')} />
          <Field label="Project ID do EAS (push Android / FCM)" value={pushProject} onChange={setPushProject} />
          <Action label="Registrar este dispositivo para push (FCM)" disabled={busy} onPress={() => void run(() => schedulePush(data.tasks, pushProject), 'Dispositivo registrado.')} />
          {!!data.deviceError && text(data.deviceError)}
          </FormSection>
        </>}
        {!isFullScreen && tab === 'sync' && <>
          {section('Sincronização e backup criptografado')}{text(data.syncStatus)}
          {text('Use o mesmo servidor, token e senha nos seus dispositivos. O cofre pessoal envia documento e anexos criptografados; o servidor cria uma cópia diária do documento. No navegador, as credenciais permanecem apenas nesta sessão; no Android, ficam no armazenamento seguro do sistema.')}
          <Field label="URL HTTPS do servidor" value={url} onChange={setUrl} /><Field label="Token de acesso do servidor" value={token} onChange={setToken} secure /><Field label="Senha de criptografia (mínimo 12 caracteres)" value={password} onChange={setPassword} secure />
          <Action label="Conectar e sincronizar" disabled={busy} onPress={() => void run(async () => { await configureSync({ url, token, password }); await data.syncNow(); }, 'Sincronizado.')} />
          <Action label="Desconectar" disabled={busy} onPress={() => void run(async () => { await configureSync(null); setToken(''); setPassword(''); await data.syncNow(); }, 'Desconectado.')} />
          <Action label="Consultar backups diários" disabled={busy} onPress={() => void run(async () => setBackups(await listBackups()), 'Backups carregados.')} />
          {backups.map(date => <Action key={date} label={`Restaurar backup de ${date}`} disabled={busy} onPress={() => void run(async () => { await restoreCloudBackup(date); await data.refresh(); }, 'Backup restaurado. Você pode desfazer a restauração.')} />)}
          {section('Conflitos preservados')}{text('A versão com alteração mais recente prevalece; em empate, a escolha é determinística. As duas versões ficam abaixo para consulta e recuperação de tarefas.')}
          {(data.state?.conflicts ?? []).slice().reverse().map(conflict => <View key={conflict.id} style={card}>{text(`${conflict.collection} · ${conflict.entityId}`)}{text(`Local: ${JSON.stringify(conflict.local)}`)}{text(`Remota: ${JSON.stringify(conflict.remote)}`)}{conflict.collection === 'tasks' && <><Action label="Recuperar campos da versão local" disabled={busy} onPress={() => void run(() => mutate(() => taskRepository.recoverTaskConflict(conflict.id, 'local')))} /><Action label="Recuperar campos da versão remota" disabled={busy} onPress={() => void run(() => mutate(() => taskRepository.recoverTaskConflict(conflict.id, 'remote')))} /></>}</View>)}
        </>}
      </ScrollView>
    </View>
  </Modal>;
}
function NumberPreference({ label, value, save }: { label: string; value: number; save: (value: number) => void }) { return <TextPreference label={label} value={String(value)} save={value => save(Number(value))} />; }
function TextPreference({ label, value, save }: { label: string; value: string; save: (value: string) => void }) {
  const [draft, setDraft] = useState(value); useEffect(() => setDraft(value), [value]);
  return <View><Field label={label} value={draft} onChange={setDraft} /><Action label={`Salvar ${label.toLowerCase()}`} onPress={() => save(draft)} /></View>;
}
