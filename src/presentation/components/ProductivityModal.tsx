import { useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, Platform, Linking } from 'react-native';
import { MobileModal as Modal, ModalHeader } from './MobileModal';
import { StatusBar } from 'expo-status-bar';
import * as KeepAwake from 'expo-keep-awake';
import * as NavigationBar from 'expo-navigation-bar';
import type { useTasks } from '../hooks/useTasks';
import type { Goal, Preferences } from '../../domain/entities/productivity';
import { taskRepository } from '../../infrastructure/repositories/taskRepository';
import { achievements, goalProgress, sessionMinutes } from '../../domain/services/productivity';
import { suggestTaskOrder } from '../../domain/services/prioritization';
import { getTodayDateString, formatToDateString } from '../../shared/utils/dateUtils';
import { configureSync, getSyncSettings, listBackups, restoreCloudBackup } from '../../infrastructure/sync/syncService';
import { enableGeofencing, requestNotifications, reconcileReminders, schedulePush } from '../../infrastructure/device/reminders';
import { useColors, useNightMode } from '../theme/ThemeProvider';
import { Action, Choices, Field } from './ProductivityControls';
import { VALID_CATEGORIES, VALID_PRIORITIES } from '../../domain/services/taskValidation';

type Data = ReturnType<typeof useTasks>;
type Tab = 'focus' | 'history' | 'templates' | 'goals' | 'settings' | 'sync';
const tabs: [Tab, string][] = [['focus', 'Foco'], ['history', 'Histórico'], ['templates', 'Modelos'], ['goals', 'Metas'], ['settings', 'Preferências'], ['sync', 'Nuvem']];
export function ProductivityModal({ visible, onClose, data, onEdit }: { visible: boolean; onClose: () => void; data: Data; onEdit: (id: string) => void }) {
  const c = useColors(); const [tab, setTab] = useState<Tab>('focus');
  const night = useNightMode();
  const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false);
  const [clock, setClock] = useState(new Date()); const [deep, setDeep] = useState(false);
  const [backgroundLabel, setBackgroundLabel] = useState('');
  const [from, setFrom] = useState(getTodayDateString()); const [to, setTo] = useState(getTodayDateString());
  const [category, setCategory] = useState('all'); const [priority, setPriority] = useState('all');
  const [goalTitle, setGoalTitle] = useState(''); const [goalPeriod, setGoalPeriod] = useState<Goal['period']>('year');
  const [parent, setParent] = useState(''); const [goalTarget, setGoalTarget] = useState('12'); const [goalDue, setGoalDue] = useState(`${new Date().getFullYear()}-12-31`);
  const [url, setUrl] = useState(''); const [token, setToken] = useState(''); const [password, setPassword] = useState('');
  const [pushProject, setPushProject] = useState(''); const [backups, setBackups] = useState<string[]>([]);
  const stopping = useRef(new Set<string>());
  const sessions = data.state?.sessions ?? [], goals = data.state?.goals ?? [];
  const running = sessions.filter(s => !s.endedAt);
  const stats = achievements(data.tasks, clock);
  const mutate = data.mutate;
  const run = async (operation: () => Promise<unknown>, success = 'Salvo.') => {
    setBusy(true); setMessage('');
    try { await operation(); setMessage(success); } catch (e) { setMessage(e instanceof Error ? e.message : 'Não foi possível concluir.'); }
    finally { setBusy(false); }
  };
  useEffect(() => { const timer = setInterval(() => setClock(new Date()), 1000); return () => clearInterval(timer); }, []);
  useEffect(() => {
    running.filter(s => s.plannedMinutes && sessionMinutes(s, clock) >= s.plannedMinutes && !stopping.current.has(s.id)).forEach(s => {
      stopping.current.add(s.id);
      void mutate(() => taskRepository.stopSession(s.id)).then(() => setMessage(s.kind === 'break' ? 'Pausa concluída. Pronto para outro ciclo?' : 'Ciclo concluído. Faça uma pausa de 10 minutos.')).catch(e => setMessage(e.message)).finally(() => stopping.current.delete(s.id));
    });
  }, [clock, sessions]);
  useEffect(() => {
    if (!visible) setDeep(false);
    if (visible) void getSyncSettings().then(config => { if (config) { setUrl(config.url); setToken(config.token); setPassword(config.password); } }).catch(e => setMessage(e.message));
  }, [visible]);
  useEffect(() => {
    if (!deep || !visible) return;
    void KeepAwake.activateKeepAwakeAsync('grimorio-focus').catch(e => setMessage(e.message));
    if (Platform.OS === 'android') void NavigationBar.setVisibilityAsync('hidden').catch(e => setMessage(e.message));
    return () => { KeepAwake.deactivateKeepAwake('grimorio-focus'); if (Platform.OS === 'android') void NavigationBar.setVisibilityAsync('visible').catch(() => undefined); };
  }, [deep, visible]);
  const preference = (patch: Partial<Preferences>) => { void run(() => mutate(() => taskRepository.updatePreferences(patch))); };
  const history = data.tasks.filter(t => t.completedAt && !t.skipped && formatToDateString(new Date(t.completedAt)) >= from && formatToDateString(new Date(t.completedAt)) <= to && (category === 'all' || category === t.category) && (priority === 'all' || priority === t.priority)).sort((a, b) => b.completedAt!.localeCompare(a.completedAt!));
  const measured = history.filter(t => t.actualMinutes !== undefined && t.actualMinutes > 0);
  const accuracy = measured.length ? Math.round(measured.reduce((sum, t) => sum + Math.min(t.estimatedMinutes, t.actualMinutes!) / Math.max(t.estimatedMinutes, t.actualMinutes!) * 100, 0) / measured.length) : null;
  const important = suggestTaskOrder(data.activeTasks.filter(t => t.status !== 'done' && (!t.dueDate || t.dueDate <= getTodayDateString())), clock, { energy: data.preferences.energy, context: data.preferences.context, history: data.tasks }).slice(0, 3);
  const section = (title: string) => <Text style={{ color: c.ink, fontSize: 19, fontWeight: '700', marginVertical: 14 }}>{title}</Text>;
  const text = (value: string) => <Text style={{ color: c.ink, lineHeight: 21, marginVertical: 6 }}>{value}</Text>;
  const card = { backgroundColor: c.cardPaper, borderRadius: 10, padding: 14, marginVertical: 6, borderColor: c.line, borderWidth: 1 };
  return <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
    <View style={{ flex: 1, backgroundColor: c.paper }}>
      <StatusBar hidden={deep} style={night ? 'light' : 'dark'} />
      <ModalHeader title={deep ? 'Foco profundo' : 'Seu espaço de foco'} onClose={deep ? () => setDeep(false) : onClose} />
      {!deep && <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, paddingTop: 12, gap: 8 }}>{tabs.map(([key, label]) => <Action key={key} label={label} selected={tab === key} onPress={() => setTab(key)} />)}</View>}
      <ScrollView contentContainerStyle={{ padding: data.preferences.density === 'compact' ? 12 : 22, maxWidth: 1000, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        {text(`${stats.xp} XP · Nível ${stats.level} · Hoje: ${stats.today}/${data.preferences.dailyGoal} rituais`)}
        {stats.badges.length > 0 && text(`✦ ${stats.badges.join(' · ')}`)}
        {!!message && <Text accessibilityRole="alert" style={{ color: c.ink, backgroundColor: c.line, padding: 12, marginVertical: 10 }}>{message}</Text>}
        {tab === 'focus' && <>
          {section('Um ritual de cada vez')}
          {running.map(s => <View key={s.id} style={card}>
            {text(`${s.kind === 'background' ? '♫ Atividade paralela' : s.kind === 'break' ? 'Pausa' : 'Cronômetro'} · ${s.label}`)}
            <Text style={{ color: c.goldDark, fontSize: 40, fontWeight: '800' }}>{Math.floor(s.plannedMinutes ? Math.max(0, s.plannedMinutes * 60 - sessionMinutes(s, clock) * 60) / 60 : sessionMinutes(s, clock))}:{String(Math.floor(s.plannedMinutes ? Math.max(0, s.plannedMinutes * 60 - sessionMinutes(s, clock) * 60) % 60 : sessionMinutes(s, clock) * 60 % 60)).padStart(2, '0')}</Text>
            <Action label="Encerrar e registrar tempo" disabled={busy} onPress={() => void run(() => mutate(() => taskRepository.stopSession(s.id)))} />
          </View>)}
          <Action label="Pausa de 10 minutos" disabled={busy || running.some(s => s.kind !== 'background')} onPress={() => void run(() => mutate(() => taskRepository.startSession({ label: 'Pausa de recuperação', kind: 'break', plannedMinutes: 10 })))} />
          <Action label={`Pausa personalizada · ${data.preferences.breakMinutes} min`} disabled={busy || running.some(s => s.kind !== 'background')} onPress={() => void run(() => mutate(() => taskRepository.startSession({ label: 'Pausa', kind: 'break', plannedMinutes: data.preferences.breakMinutes })))} />
          <Action label="Tela cheia / foco profundo" selected={deep} onPress={() => setDeep(!deep)} />
          {Platform.OS === 'android' && <Action label="Abrir opções Não Perturbe do Android" onPress={() => void run(() => Linking.sendIntent('android.settings.ZEN_MODE_SETTINGS'), 'Ajuste o Não Perturbe conforme suas preferências.')} />}
          {text('Após 50 minutos contínuos, faça uma pausa de 10 minutos. Os cronômetros usam horários persistidos e continuam contando com o aplicativo em segundo plano.')}
          {running.some(s => (s.kind === 'manual' || s.kind === 'focus') && sessionMinutes(s, clock) >= 50) && text('Hora de descansar: encerre o cronômetro e inicie uma pausa de 10 minutos.')}
          {important.map(({ task }) => <View key={task.id} style={card}>
            {text(task.title)}
            <Action label={`Pomodoro · ${data.preferences.focusMinutes} min`} disabled={busy || running.some(s => s.kind !== 'background')} onPress={() => void run(() => mutate(() => taskRepository.startSession({ taskId: task.id, label: task.title, kind: 'focus', plannedMinutes: data.preferences.focusMinutes })))} />
            <Action label="Cronômetro livre" disabled={busy || running.some(s => s.kind !== 'background')} onPress={() => void run(() => mutate(() => taskRepository.startSession({ taskId: task.id, label: task.title, kind: 'manual' })))} />
            <Action label="Abrir ritual" onPress={() => { onClose(); onEdit(task.id); }} />
          </View>)}
          {important.length === 0 && text('Nenhum ritual pendente para hoje.')}
          {!deep && <><Field label="Atividade de fundo (ex.: ouvir podcast)" value={backgroundLabel} onChange={setBackgroundLabel} /><Action label="Iniciar atividade paralela" disabled={busy || !backgroundLabel.trim() || running.some(s => s.kind === 'background')} onPress={() => void run(() => mutate(() => taskRepository.startSession({ label: backgroundLabel.trim(), kind: 'background' })))} /></>}
        </>}
        {tab === 'history' && <>
          {section('Histórico e linha do tempo')}
          <Field label="Conclusão de (AAAA-MM-DD)" value={from} onChange={setFrom} /><Field label="Até (AAAA-MM-DD)" value={to} onChange={setTo} />
          <Choices label="Categoria" value={category} options={ [['all', 'Todas'], ...VALID_CATEGORIES.map(c => [c, c] as const)] } onChange={setCategory} />
          <Choices label="Prioridade" value={priority} options={ [['all', 'Todas'], ...VALID_PRIORITIES.map(p => [p, p] as const)] } onChange={setPriority} />
          {text(`${history.length} concluídos · Precisão das estimativas: ${accuracy === null ? 'sem medições' : `${accuracy}%`}`)}
          {history.map(t => <View key={t.id} style={card}>{text(`${t.title} · ${new Date(t.completedAt!).toLocaleString()}`)}{text(`Estimado: ${t.estimatedMinutes} min · Real: ${t.actualMinutes === undefined ? 'não informado' : `${t.actualMinutes.toFixed(1)} min`} · Diferença: ${t.actualMinutes === undefined ? '—' : `${(t.actualMinutes - t.estimatedMinutes).toFixed(1)} min`} · Dificuldade: ${t.difficulty ?? '—'}`)}<Action label="Revisar registro" onPress={() => { onClose(); onEdit(t.id); }} /></View>)}
          {section('Alocação do tempo (atividades paralelas podem se sobrepor)')}
          {sessions.filter(s => formatToDateString(new Date(s.startedAt)) <= to && formatToDateString(s.endedAt ? new Date(s.endedAt) : clock) >= from).sort((a, b) => a.startedAt.localeCompare(b.startedAt)).map(s => <View key={s.id} style={card}>{text(`${new Date(s.startedAt).toLocaleString()} → ${s.endedAt ? new Date(s.endedAt).toLocaleString() : 'Em andamento'}`)}{text(`${s.label} · ${s.kind} · ${sessionMinutes(s, clock).toFixed(1)} min`)}<View style={{ height: 7, backgroundColor: c.gold, width: `${Math.min(100, sessionMinutes(s, clock) / 480 * 100)}%` }} /></View>)}
        </>}
        {tab === 'templates' && <>
          {section('Modelos reutilizáveis')}{text('Salve uma tarefa como modelo pelo formulário de edição. Cada uso cria um novo ritual com checklist reiniciado e prazo para hoje.')}
          {(data.state?.templates ?? []).map(t => <View key={t.id} style={card}>{text(t.name)}<Action label="Criar ritual a partir do modelo" disabled={busy} onPress={() => void run(() => mutate(() => taskRepository.instantiateTemplate(t.id)), 'Novo ritual criado para hoje.')} /><Action label="Excluir modelo" disabled={busy} onPress={() => void run(() => mutate(() => taskRepository.deleteTemplate(t.id)))} /></View>)}
        </>}
        {tab === 'goals' && <>
          {section('Metas e objetivos')}
          {goals.map(g => { const p = goalProgress(g, goals, data.tasks); return <View key={g.id} style={card}>{text(`${g.title} · ${g.period} · até ${g.dueDate}`)}{g.parentId && text(`Parte de: ${goals.find(p => p.id === g.parentId)?.title}`)}{text(`${p.completed}/${p.target} tarefas concluídas`)}<View style={{ height: 8, backgroundColor: c.line }}><View style={{ height: 8, width: `${Math.min(100, p.completed / p.target * 100)}%`, backgroundColor: c.gold }} /></View><Action label="Desdobrar este objetivo" onPress={() => { setParent(g.id); setGoalPeriod(g.period === 'year' || g.period === 'semester' ? 'quarter' : 'month'); }} /></View>; })}
          <Field label="Título da meta" value={goalTitle} onChange={setGoalTitle} />
          <Choices label="Período" value={goalPeriod} options={ [['year', 'Anual'], ['semester', 'Semestral'], ['quarter', 'Trimestral'], ['month', 'Mensal']] } onChange={setGoalPeriod} />
          <Choices label="Objetivo superior" value={parent} options={ [['', 'Independente'], ...goals.map(g => [g.id, g.title] as const)] } onChange={setParent} />
          <Field label="Quantidade de tarefas para atingir a meta" value={goalTarget} numeric onChange={setGoalTarget} /><Field label="Prazo da meta (AAAA-MM-DD)" value={goalDue} onChange={setGoalDue} />
          <Action label="Criar meta" disabled={busy} onPress={() => void run(async () => { await mutate(() => taskRepository.saveGoal({ title: goalTitle, period: goalPeriod, parentId: parent || undefined, target: Number(goalTarget), dueDate: goalDue })); setGoalTitle(''); }, 'Meta criada. Vincule os rituais diários pelo formulário.')} />
        </>}
        {tab === 'settings' && <>
          {section('Preferências')}
          <Choices label="Tema" value={data.preferences.theme} options={ [['arcane', 'Arcano'], ['forest', 'Floresta'], ['ocean', 'Oceano']] } onChange={theme => preference({ theme })} />
          <Choices label="Modo noturno" value={data.preferences.nightMode} options={ [['off', 'Desativado'], ['on', 'Ativado'], ['auto', 'Por horário']] } onChange={nightMode => preference({ nightMode })} />
          <NumberPreference label="Início da noite (hora 0–23)" value={data.preferences.nightStart} save={nightStart => preference({ nightStart })} />
          <NumberPreference label="Fim da noite (hora 0–23)" value={data.preferences.nightEnd} save={nightEnd => preference({ nightEnd })} />
          <Choices label="Densidade" value={data.preferences.density} options={ [['comfortable', 'Confortável'], ['compact', 'Compacta']] } onChange={density => preference({ density })} />
          <Choices label="Layout inicial" value={data.preferences.layout} options={ [['list', 'Lista'], ['kanban', 'Kanban'], ['matrix', 'Matriz']] } onChange={layout => preference({ layout })} />
          <Choices label="Energia atual para sugestões" value={data.preferences.energy} options={ [['auto', 'Inferir por horário e histórico'], ['low', 'Baixa'], ['medium', 'Média'], ['high', 'Alta']] } onChange={energy => preference({ energy })} />
          <TextPreference label="Contexto atual" value={data.preferences.context} save={context => preference({ context })} />
          <NumberPreference label="Meta mínima diária" value={data.preferences.dailyGoal} save={dailyGoal => preference({ dailyGoal })} />
          <NumberPreference label="Duração do foco (minutos)" value={data.preferences.focusMinutes} save={focusMinutes => preference({ focusMinutes })} />
          <NumberPreference label="Duração da pausa (minutos)" value={data.preferences.breakMinutes} save={breakMinutes => preference({ breakMinutes })} />
          <Action label={`Cronômetro automático ao iniciar tarefa: ${data.preferences.autoTimer ? 'ativado' : 'desativado'}`} onPress={() => preference({ autoTimer: !data.preferences.autoTimer })} />
          <Action label="Ativar notificações locais" disabled={busy} onPress={() => void run(async () => { await requestNotifications(); await reconcileReminders(data.tasks, sessions); }, 'Notificações ativadas.')} />
          {text('Localização: ao autorizar acesso em segundo plano, o Android poderá avisar quando você entrar nas regiões configuradas nas tarefas.')}
          <Action label="Autorizar geofences em segundo plano" disabled={busy} onPress={() => void run(async () => { await enableGeofencing(); await reconcileReminders(data.tasks, sessions); }, 'Lembretes por localização ativados.')} />
          <Field label="Project ID do EAS (push Android)" value={pushProject} onChange={setPushProject} />
          <Action label="Registrar este dispositivo para push" disabled={busy} onPress={() => void run(() => schedulePush(data.tasks, pushProject), 'Dispositivo registrado.')} />
          {!!data.deviceError && text(data.deviceError)}
        </>}
        {tab === 'sync' && <>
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
