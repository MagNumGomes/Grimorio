import { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Rect } from 'react-native-svg';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { MobileModal, ModalHeader } from './MobileModal';
import { Action, Choices, Field } from './ProductivityControls';
import { useColors } from '../theme/ThemeProvider';
import type { useTasks } from '../hooks/useTasks';
import type { CreateTaskDTO } from '../../domain/entities/task';
import { productivityReport } from '../../domain/services/reports';
import { achievements } from '../../domain/services/productivity';
import { delegationSuggestions, inferContactsFromHistory, planSchedule } from '../../domain/services/scheduling';
import { parseTaskImport } from '../../domain/services/taskImport';
import { taskRepository } from '../../infrastructure/repositories/taskRepository';
import { readBusyIntervals } from '../../infrastructure/device/planningCalendar';
import { getGoogleTasksConfig, saveGoogleTasksConfig, syncGoogleTasks } from '../../infrastructure/sync/googleTasks';
import { allCachedSharedLists } from '../../infrastructure/sharing/sharingService';
import { getTodayDateString } from '../../shared/utils/dateUtils';
import { isValidDateFormat } from '../../domain/services/taskValidation';
import { DateTimeField } from './DateTimeField';
import { SectionTabs } from './SectionTabs';
import { FormSection } from './FormSection';
import { ArcaneHeading } from './ArcaneLanguage';
import { ArcaneSigil } from './ArcaneSigil';

export function InsightsModal({ data, onClose }: { data: ReturnType<typeof useTasks>; onClose: () => void }) {
  const c = useColors();
  const [tab, setTab] = useState<'reports' | 'planning' | 'import' | 'slides'>('reports');
  const [period, setPeriod] = useState<'week' | 'month'>('week'), [date, setDate] = useState(getTodayDateString());
  const [message, setMessage] = useState(''), [busy, setBusy] = useState(false);
  const [startHour, setStartHour] = useState('9'), [endHour, setEndHour] = useState('18'), [days, setDays] = useState('7');
  const [plan, setPlan] = useState<ReturnType<typeof planSchedule>>();
  const planRevisions = useRef<Record<string, string>>({});
  const [contacts, setContacts] = useState('');
  const [source, setSource] = useState(''), [format, setFormat] = useState<'csv' | 'text'>('csv'), [preview, setPreview] = useState<CreateTaskDTO[]>([]);
  const [token, setToken] = useState(''), [listId, setListId] = useState('@default'), [autoGoogleSync, setAutoGoogleSync] = useState(true);
  const [slide, setSlide] = useState(0), [imagePage, setImagePage] = useState(0);
  const image = useRef<View>(null);
  useEffect(() => {
    void allCachedSharedLists().then(lists => {
      const inferred = inferContactsFromHistory(data.tasks, lists);
      if (inferred.length > 0 && !contacts.trim()) {
        setContacts(inferred.map(c => `${c.name};${c.categories[0]};${c.availableMinutes}`).join('\n'));
      }
    });
    void getGoogleTasksConfig().then(cfg => {
      if (cfg) { setToken(cfg.token); setListId(cfg.listId); setAutoGoogleSync(cfg.autoSync); }
    });
  }, []);
  const run = async (fn: () => Promise<void>) => { setBusy(true); setMessage(''); try { await fn(); } catch (e) { setMessage(e instanceof Error ? e.message : 'Operação não concluída.'); } finally { setBusy(false); } };
  const heading = (value: string) => <Text style={{ color: c.ink, fontSize: 20, fontWeight: '700', marginVertical: 14 }}>{value}</Text>;
  const text = (value: string) => <Text style={{ color: c.ink, marginVertical: 6 }}>{value}</Text>;
  const selected = data.processedTasks.map(t => t.task);
  const holder = data.preferences.userName?.trim() || 'Viajante Arcano';
  const stats = achievements(data.tasks, new Date(), data.state?.sessions ?? []);
  const slides = [...data.projects.filter(p => !p.archived).map(p => ({ title: p.name, body: p.description ?? '', detail: `${data.tasks.filter(t => (t.projectId === p.id || t.projectIds?.includes(p.id)) && t.status === 'done').length} concluídas de ${data.tasks.filter(t => t.projectId === p.id || t.projectIds?.includes(p.id)).length} tarefas` })), ...selected.map(t => ({ title: t.title, body: t.description, detail: `${{ todo: 'A fazer', in_progress: 'Em andamento', done: 'Concluída' }[t.status]} · ${t.category} · ${t.estimatedMinutes} min · ${t.dueDate || 'Sem prazo'}` }))];
  const current = slides[Math.min(slide, Math.max(0, slides.length - 1))];
  const report = data.state && isValidDateFormat(date) ? productivityReport(data.state, period, date === getTodayDateString() ? new Date() : new Date(`${date}T23:59:59`)) : null;
  const generate = async (withCalendar: boolean) => {
    const start = new Date(`${date}T00:00:00`), end = new Date(start); end.setDate(end.getDate() + Number(days));
    const options = { startDate: date, days: Number(days), startHour: Number(startHour), endHour: Number(endHour) };
    planSchedule(data.tasks, [], options);
    const result = planSchedule(data.tasks, withCalendar ? await readBusyIntervals(start, end) : [], options);
    planRevisions.current = Object.fromEntries(data.tasks.map(t => [t.id, t.updatedAt]));
    setPlan(result); setMessage(withCalendar ? 'Plano calculado com a agenda do dispositivo.' : 'Plano calculado apenas com a disponibilidade informada.');
  };
  return <MobileModal visible animationType="slide" onRequestClose={onClose}><ModalHeader title="Relatórios e planejamento" onClose={onClose} />
    <SectionTabs label="Ferramentas de planejamento" value={tab} options={ [['reports', 'Relatórios'], ['planning', 'Planejamento'], ['import', 'Importar / Google'], ['slides', 'Slides / imagem']] } onChange={setTab} />
    <ScrollView key={tab} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, backgroundColor: c.paper }}>
      {!!message && <Text accessibilityRole="alert" style={{ color: c.ink, backgroundColor: c.line, padding: 12 }}>{message}</Text>}
      {(tab === 'reports' || tab === 'planning') && <View style={{ marginBottom: 16 }}>
        {text('Data de referência')}<DateTimeField label="Data de referência" value={date} onChange={value => { setDate(value); setPlan(undefined); }} />
        {!isValidDateFormat(date) && <Text accessibilityRole="alert" style={{ color: c.crimson, marginTop: 8 }}>Informe uma data válida no formato AAAA-MM-DD.</Text>}
      </View>}
      {tab === 'reports' && <>
        <ArcaneHeading term="observatory" />
        <Choices label="Período" value={period} options={ [['week', 'Semana'], ['month', 'Mês']] } onChange={setPeriod} />
        {report && <>
          {heading(`${report.start.toLocaleDateString()} — ${new Date(+report.end - 1).toLocaleDateString()}`)}
          {text(`${report.completed} conclusões · ${report.averageMinutes === null ? 'Sem tempos registrados' : `${report.averageMinutes.toFixed(1)} min em média (${report.measured} registros)`}`)}
          <View accessible accessibilityLabel={`${report.onTime} no prazo, ${report.late} concluídas com atraso`}>
            <Svg width={130} height={130} viewBox="0 0 130 130"><Circle cx={65} cy={65} r={50} stroke={c.line} strokeWidth={12} fill="none" /><Circle cx={65} cy={65} r={50} stroke={c.sage} strokeWidth={12} fill="none" strokeDasharray={`${314.159 * report.onTime / Math.max(1, report.onTime + report.late)} 314.159`} rotation={-90} origin="65,65" /></Svg>
          </View>
          {text(`${report.onTime} no prazo · ${report.late} concluídas com atraso · ${report.overdue} pendentes vencidas`)}
          {heading('Conclusões por categoria')}
          {!report.categories.length && text('Nenhuma conclusão neste período.')}
          {report.categories.map(item => <View key={item.category}>{text(`${item.category}: ${item.count}`)}<Svg height={16} width="100%" viewBox="0 0 300 16" preserveAspectRatio="none"><Rect width={300} height={16} fill={c.line} /><Rect width={300 * item.count / Math.max(1, report.completed)} height={16} fill={c.plum} /></Svg></View>)}
          {heading('Análise de atrasos')}{Object.entries(report.reasons).map(([reason, count]) => <View key={reason}>{text(`${reason}: ${count}`)}</View>)}
          {Object.keys(report.patterns).length > 0 && <>
            {heading('Padrões identificados automaticamente')}
            {Object.entries(report.patterns).map(([pattern, count]) => <View key={pattern}>{text(`• ${pattern}: ${count}`)}</View>)}
          </>}
          {report.suggestions.length > 0 && <>
            {heading('Sugestões de melhoria na gestão')}
            {report.suggestions.map((suggestion, idx) => <View key={idx}>{text(`✦ ${suggestion}`)}</View>)}
          </>}
          {text('Motivos também podem ser declarados na edição da tarefa; padrões estruturais (subtarefas, prioridade, esforço e dependências) são diagnosticados automaticamente.')}
        </>}
      </>}
      {tab === 'planning' && <>
        <ArcaneHeading term="energy" />
        <Field label="Dias no horizonte (1–90)" numeric value={days} onChange={v => { setDays(v); setPlan(undefined); }} />
        <Field label="Hora inicial (0–23)" numeric value={startHour} onChange={v => { setStartHour(v); setPlan(undefined); }} />
        <Field label="Hora final (1–24)" numeric value={endHour} onChange={v => { setEndHour(v); setPlan(undefined); }} />
        {Platform.OS === 'web' && text('A agenda do dispositivo está disponível no Android. Neste preview, use a disponibilidade informada.')}
        <Action label="Gerar cronograma com agenda do dispositivo" disabled={busy || Platform.OS === 'web' || !isValidDateFormat(date)} onPress={() => void run(() => generate(true))} />
        <Action label={busy ? 'Calculando…' : 'Gerar apenas com disponibilidade informada'} disabled={busy || !isValidDateFormat(date)} onPress={() => void run(() => generate(false))} />
        {plan && <>
          {text(`Você planejou ${plan.load} min de tarefas para ${Math.round(plan.capacity)} min disponíveis. Excesso: ${Math.round(plan.overload)} min.`)}
          <View accessibilityRole="progressbar" accessibilityLabel="Uso do tempo disponível; excesso informado acima" accessibilityValue={{ min: 0, max: 100, now: Math.round(Math.min(100, plan.capacity > 0 ? plan.load / plan.capacity * 100 : plan.load > 0 ? 100 : 0)) }} style={{ height: 16, borderRadius: 8, backgroundColor: c.line, overflow: 'hidden' }}><View style={{ height: 16, width: `${Math.min(100, plan.capacity > 0 ? plan.load / plan.capacity * 100 : plan.load > 0 ? 100 : 0)}%`, backgroundColor: plan.overload > 0 ? c.crimson : c.sage }} /></View>
          {plan.slots.map(slot => <View key={slot.taskId}>{text(`${data.tasks.find(t => t.id === slot.taskId)?.title}: ${new Date(slot.start).toLocaleString()} — ${new Date(slot.end).toLocaleTimeString()}`)}</View>)}
          {plan.unscheduled.map(item => <View key={item.taskId}>{text(`${data.tasks.find(t => t.id === item.taskId)?.title}: ${item.reason}`)}</View>)}
          <Action label="Salvar horários planejados" disabled={busy || !plan.slots.length} onPress={() => void run(async () => { await data.mutate(() => taskRepository.saveSchedule(plan.slots, planRevisions.current)); setMessage('Cronograma salvo nas tarefas. Os prazos foram preservados.'); setPlan(undefined); })} />
          <Field label="Contatos: nome;categoria;minutos disponíveis (um por linha)" multiline value={contacts} onChange={setContacts} />
          <Action label="Inferir contatos do histórico e listas compartilhadas" disabled={busy} onPress={() => void run(async () => {
            const lists = await allCachedSharedLists();
            const inferred = inferContactsFromHistory(data.tasks, lists);
            if (!inferred.length) { setMessage('Nenhum contato encontrado no histórico de comentários ou listas compartilhadas. Informe manualmente acima.'); return; }
            setContacts(inferred.map(c => `${c.name};${c.categories[0]};${c.availableMinutes}`).join('\n'));
            setMessage(`${inferred.length} contato(s) inferido(s) do histórico.`);
          })} />
          <Action label="Sugerir delegação para reduzir excesso" disabled={busy} onPress={() => void run(async () => {
            const lists = await allCachedSharedLists();
            const candidates = contacts.trim()
              ? contacts.split('\n').filter(s => s.trim()).map(line => { const [name, category, minutes] = line.split(';').map(s => s.trim()); if (!name || !category || !Number.isFinite(Number(minutes)) || Number(minutes) <= 0) throw new Error('Use nome;categoria;minutos positivos em cada linha.'); return { name, categories: [category], availableMinutes: Number(minutes) }; })
              : inferContactsFromHistory(data.tasks, lists);
            const suggestions = delegationSuggestions(data.tasks, candidates, plan.overload);
            setMessage(suggestions.map(s => `${data.tasks.find(t => t.id === s.taskId)?.title} → ${s.contact}: ${s.reason}`).join('\n') || 'Sem sugestão compatível. Confira excesso, categorias e disponibilidade.');
          })} />
          {text('Atribua subtarefas aos participantes em Listas compartilhadas. A prioridade relativa pode ser ajustada na edição de cada tarefa.')}
        </>}
      </>}
      {tab === 'import' && <>
        <Choices label="Formato" value={format} options={ [['csv', 'CSV'], ['text', 'Texto (uma tarefa por linha)']] } onChange={v => { setFormat(v); setPreview([]); }} />
        {text('CSV: title,description,dueDate,dueTime,priority,category,estimatedMinutes. Apenas title é obrigatório no cabeçalho.')}
        <Action label="Selecionar arquivo CSV/texto" disabled={busy} onPress={() => void run(async () => {
          const result = await DocumentPicker.getDocumentAsync({ type: ['text/csv', 'text/plain', 'application/vnd.ms-excel'], copyToCacheDirectory: true });
          if (result.canceled) return; const asset = result.assets[0]; if ((asset.size ?? 0) > 1000000) throw new Error('Arquivo excede 1 MB.');
          const content = Platform.OS === 'web' ? await (await fetch(asset.uri)).text() : await new File(asset.uri).text();
          setSource(content); setPreview([]);
        })} />
        <Field label="Conteúdo para importar" multiline value={source} onChange={v => { setSource(v); setPreview([]); }} />
        <Action label="Validar e visualizar" disabled={busy} onPress={() => void run(async () => { setPreview([]); const result = parseTaskImport(source, format); if (result.errors.length) throw new Error(result.errors.join('\n')); setPreview(result.tasks); setMessage(`${result.tasks.length} tarefas válidas. Revise antes de importar.`); })} />
        {preview.map((t, index) => <View key={index}>{text(`${t.title} · ${t.category} · ${t.estimatedMinutes} min · ${t.dueDate || 'Sem prazo'}`)}</View>)}
        <Action label="Confirmar importação" disabled={busy || !preview.length} onPress={() => void run(async () => { await data.mutate(() => taskRepository.importTasks(preview)); setPreview([]); setSource(''); setMessage('Importação concluída. Pode ser desfeita em uma ação.'); })} />
        <FormSection title="Google Tasks" description="Sincronização automática e manual com lista externa">
        {text('Informe um access token OAuth do Google com escopo https://www.googleapis.com/auth/tasks. Quando a sincronização automática está ativa, o Grimório sincroniza ao iniciar e retornar ao aplicativo. Conflitos são preservados para revisão.')}
        <TextInput accessibilityLabel="Token OAuth do Google" secureTextEntry autoCapitalize="none" autoCorrect={false} value={token} onChangeText={setToken} placeholder="Access token OAuth" placeholderTextColor={c.muted} style={{ color: c.ink, borderWidth: 1, borderColor: c.line, padding: 12 }} />
        <Field label="ID da lista Google" value={listId} onChange={setListId} />
        <Action label={`Sincronização automática com Google Tasks: ${autoGoogleSync ? 'ativada' : 'desativada'}`} selected={autoGoogleSync} onPress={() => setAutoGoogleSync(!autoGoogleSync)} />
        <Action label="Sincronizar e salvar configuração Google Tasks" disabled={busy || !token.trim()} onPress={() => void run(async () => { try { await saveGoogleTasksConfig({ token: token.trim(), listId: listId.trim() || '@default', autoSync: autoGoogleSync }); const result = await syncGoogleTasks(token, listId, selected.map(t => t.id)); setMessage(`${result.imported} recebidas · ${result.exported} enviadas\n${result.conflicts.join('\n')}`); } finally { await data.refresh(); } })} />
        </FormSection>
      </>}
      {tab === 'slides' && <>
        {current ? <View accessibilityLiveRegion="polite" style={{ padding: 24, borderWidth: 1, borderColor: c.gold, borderRadius: 16, minHeight: 260 }}>{text(`${Math.min(slide + 1, slides.length)} / ${slides.length}`)}{heading(current.title)}{text(current.body)}{text(current.detail)}</View> : text('Nenhuma tarefa ou projeto para apresentar.')}
        <Action label="← Slide anterior" disabled={slide <= 0} onPress={() => setSlide(n => n - 1)} /><Action label="Próximo slide →" disabled={slide >= slides.length - 1} onPress={() => setSlide(n => n + 1)} />
        <FormSection title="Imagem da lista filtrada" description={`${selected.length} tarefas · até 8 por imagem`}>
        <ArcaneHeading term="parchment" />
        {text('Até 8 tarefas por imagem, para manter a legibilidade.')}
        {Platform.OS === 'web' && text('A geração e o compartilhamento PNG estão disponíveis no Android.')}
        <View ref={image} collapsable={false} style={{ padding: 20, backgroundColor: '#fffaf0', borderWidth: 2, borderColor: '#96713c', borderRadius: 12 }}>
          <ArcaneSigil size={44} color="#96713c" />
          <Text style={{ color: '#403243', fontWeight: '800', fontSize: 22 }}>Grimório de {holder}</Text>
          <Text style={{ color: '#96713c', fontWeight: '700', fontSize: 13, marginTop: 2 }}>Nível {stats.level} · {stats.rankTitle} · {stats.xp} XP</Text>
          {selected.slice(imagePage * 8, imagePage * 8 + 8).map(t => <Text key={t.id} style={{ color: '#28202a', fontSize: 18, marginTop: 18 }}>{t.status === 'done' ? '✓' : t.status === 'in_progress' ? '◷' : '○'} {t.title}{'\n'}<Text style={{ fontSize: 14 }}>{t.category} · {t.dueDate || 'Sem prazo'} · {t.status === 'done' ? 'Concluída' : t.status === 'in_progress' ? 'Em andamento' : 'A fazer'}</Text></Text>)}
          <Text style={{ color: '#403243', marginTop: 20 }}>Página {imagePage + 1} / {Math.max(1, Math.ceil(selected.length / 8))}</Text>
        </View>
        <Action label="Página anterior da imagem" disabled={!imagePage} onPress={() => setImagePage(n => n - 1)} /><Action label="Próxima página da imagem" disabled={(imagePage + 1) * 8 >= selected.length} onPress={() => setImagePage(n => n + 1)} />
        <Action label="Gerar e compartilhar PNG" disabled={busy || !selected.length || Platform.OS === 'web'} onPress={() => void run(async () => {
          if (Platform.OS === 'web') throw new Error('Compartilhamento PNG disponível no aplicativo Android.');
          if (!await Sharing.isAvailableAsync()) throw new Error('Compartilhamento indisponível neste dispositivo.');
          const uri = await captureRef(image, { format: 'png', quality: 1, result: 'tmpfile' });
          await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Compartilhar rituais' });
        })} />
        </FormSection>
      </>}
    </ScrollView>
  </MobileModal>;
}
