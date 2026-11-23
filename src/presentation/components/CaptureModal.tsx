import { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { MobileModal as Modal, ModalHeader } from './MobileModal';
import type { CreateTaskDTO } from '../../domain/entities/task';
import type { CaptureProposal } from '../../domain/entities/capture';
import { interpretTaskText } from '../../domain/services/naturalLanguageCapture';
import { Action, Field } from './ProductivityControls';
import { useColors } from '../theme/ThemeProvider';
import { ArcaneHeading } from './ArcaneLanguage';

export function CaptureModal({
  onClose,
  onReview,
  onCreateAutomatic,
}: {
  onClose: () => void;
  onReview: (draft: CreateTaskDTO) => void;
  onCreateAutomatic?: (draft: CreateTaskDTO) => Promise<void>;
}) {
  const c = useColors(); const [text, setText] = useState(''); const [proposal, setProposal] = useState<CaptureProposal>();
  const [selected, setSelected] = useState<string[]>([]); const [recognizing, setRecognizing] = useState(false); const [starting, setStarting] = useState(false); const [saving, setSaving] = useState(false); const [error, setError] = useState('');
  const [offline, setOffline] = useState(false); const cleanup = useRef<() => void>(() => {}); const stop = useRef<() => void>(() => {}); const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; cleanup.current(); }; }, []);
  const buildDraft = (prop: CaptureProposal, chosenSubtasks = prop.subtasks): CreateTaskDTO => ({
    title: prop.title,
    description: prop.original.slice(0, 500),
    dueDate: prop.dueDate ?? '',
    dueTime: prop.dueTime ?? '',
    priority: 'Média',
    category: 'Outros',
    estimatedMinutes: 30,
    subtasks: chosenSubtasks.map(title => ({ title })),
  });
  const startVoice = async () => {
    setError(''); setStarting(true);
    try {
      const { ExpoSpeechRecognitionModule: speech } = await import('expo-speech-recognition');
      if (!mounted.current) return;
      if (!speech.isRecognitionAvailable()) throw new Error('Reconhecimento de fala indisponível neste dispositivo/navegador. Você pode digitar a descrição.');
      if (offline && !speech.supportsOnDeviceRecognition()) throw new Error('O reconhecimento offline não está disponível neste dispositivo.');
      if (!(await speech.requestPermissionsAsync()).granted) throw new Error('Permita o acesso ao microfone e ao reconhecimento de fala.');
      if (!mounted.current) return;
      cleanup.current();
      const listeners = [speech.addListener('start', () => setRecognizing(true)), speech.addListener('end', () => { setRecognizing(false); setStarting(false); }), speech.addListener('result', event => { setText(event.results[0]?.transcript ?? ''); setProposal(undefined); }), speech.addListener('error', event => { if (event.error !== 'aborted') setError(`Transcrição: ${event.message || event.error}`); setRecognizing(false); setStarting(false); })];
      cleanup.current = () => { listeners.forEach(l => l.remove()); speech.abort(); }; stop.current = () => speech.stop();
      speech.start({ lang: 'pt-BR', interimResults: true, continuous: false, requiresOnDeviceRecognition: offline });
    } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível iniciar a transcrição.'); }
    finally { if (mounted.current) setStarting(false); }
  };
  return <Modal visible animationType="slide" onRequestClose={onClose}><ModalHeader title="Escriba · Captura" onClose={onClose} /><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, backgroundColor: c.paper, flexGrow: 1 }}>
    <ArcaneHeading term="scribe" />
    <Text style={{ color: c.ink, fontSize: 24, fontWeight: '700', marginVertical: 16 }}>Uma ideia vira um ritual.</Text>
    <Text style={{ color: c.muted, marginBottom: 16 }}>Ex.: "apresentar relatório na sexta às 14h". O assistente interpreta a data, gera subtarefas e pode criar a tarefa automaticamente.</Text>
    <Field label="Descreva sua tarefa em linguagem natural" value={text} multiline onChange={value => { setText(value); setProposal(undefined); }} />
    <Action label={recognizing ? 'Parar transcrição' : 'Ditar tarefa por voz (pt-BR)'} disabled={starting || saving} onPress={() => recognizing ? stop.current() : void startVoice()} />
    <Action label={`Reconhecimento no dispositivo: ${offline ? 'ativado' : 'desativado'}`} selected={offline} disabled={recognizing || starting || saving} onPress={() => setOffline(!offline)} />
    <Text style={{ color: c.muted, marginBottom: 12 }}>Sem o modo local, o serviço de fala do sistema pode usar a rede. A interpretação de datas e as sugestões de passos funcionam localmente.</Text>
    {onCreateAutomatic && (
      <Action
        label={saving ? 'Criando tarefa…' : '✦ Criar tarefa automaticamente com data e subtarefas'}
        selected
        disabled={recognizing || starting || saving || !text.trim()}
        onPress={() => {
          try {
            const next = proposal ?? interpretTaskText(text);
            setProposal(next);
            const subs = proposal ? selected : next.subtasks;
            setSelected(subs);
            setError('');
            setSaving(true);
            cleanup.current();
            void onCreateAutomatic(buildDraft(next, subs))
              .then(onClose)
              .catch(e => setError(e instanceof Error ? e.message : 'Falha ao criar tarefa.'))
              .finally(() => { if (mounted.current) setSaving(false); });
          } catch (e) {
            setError((e as Error).message);
          }
        }}
      />
    )}
    <Action label="Interpretar e revisar passos" disabled={recognizing || starting || saving || !text.trim()} onPress={() => { try { const next = interpretTaskText(text); setProposal(next); setSelected(next.subtasks); setError(''); } catch (e) { setError((e as Error).message); } }} />
    {!!error && <Text accessibilityRole="alert" style={{ color: c.crimson }}>{error}</Text>}
    {proposal && <View style={{ marginTop: 16 }}><Text style={{ color: c.ink, fontWeight: '700' }}>{proposal.title}</Text><Text style={{ color: c.ink, marginVertical: 8 }}>{proposal.explanation}</Text>{proposal.warnings.map(w => <Text key={w} style={{ color: c.crimson }}>{w}</Text>)}
      <Text style={{ color: c.ink, marginTop: 12 }}>Subtarefas sugeridas (toque para incluir/remover)</Text>
      {proposal.subtasks.map(s => <Action key={s} label={`${selected.includes(s) ? '✓' : '○'} ${s}`} selected={selected.includes(s)} onPress={() => setSelected(items => items.includes(s) ? items.filter(i => i !== s) : [...items, s])} />)}
      <Action label="Revisar no formulário completo" disabled={saving} onPress={() => { cleanup.current(); onReview(buildDraft(proposal, selected)); }} />
    </View>}
  </ScrollView></Modal>;
}
