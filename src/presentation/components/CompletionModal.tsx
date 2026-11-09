import { useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { MobileModal as Modal } from './MobileModal';
import type { Task } from '../../domain/entities/task';
import { Action, Choices, Field } from './ProductivityControls';
import { useColors } from '../theme/ThemeProvider';

export function CompletionModal({ task, minutes, onClose, onComplete }: { task: Task; minutes: number; onClose: () => void; onComplete: (minutes: number | undefined, difficulty: number) => Promise<void> }) {
  const c = useColors(); const [time, setTime] = useState(minutes ? String(Math.round(minutes)) : String(task.estimatedMinutes));
  const [difficulty, setDifficulty] = useState(String(task.difficulty ?? 3)); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const parsedTime = time.trim() ? Number(time) : undefined;
  const variance = parsedTime !== undefined && Number.isFinite(parsedTime) ? Math.round((parsedTime - task.estimatedMinutes) * 10) / 10 : null;
  return <Modal visible transparent animationType="slide" onRequestClose={onClose}><View style={{ flex: 1, justifyContent: 'flex-end', padding: 12 }}><ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, maxHeight: '95%', backgroundColor: c.paper, borderRadius: 24, maxWidth: 520, width: '100%', alignSelf: 'center' }} contentContainerStyle={{ padding: 20 }}>
    <Text style={{ color: c.ink, fontSize: 20, fontWeight: '700', marginBottom: 8 }}>Concluir: {task.title}</Text>
    <Text style={{ color: c.muted, fontSize: 13, marginBottom: 14 }}>
      Tempo estimado: {task.estimatedMinutes} min{variance !== null ? ` · Variação: ${variance > 0 ? `+${variance}` : variance} min` : ''}. Seu feedback refina automaticamente as próximas estimativas de {task.category} ({task.priority}).
    </Text>
    <Field label="Tempo real gasto em minutos" numeric value={time} onChange={setTime} />
    <Choices label="Dificuldade encontrada" value={difficulty} options={ [['1', '1 · Fácil'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5 · Difícil']] } onChange={setDifficulty} />
    {!!error && <Text accessibilityRole="alert" style={{ color: c.crimson }}>{error}</Text>}
    <Action label="✓ Confirmar conclusão e refinar estimativas" selected disabled={busy} onPress={() => { setBusy(true); void onComplete(time.trim() ? Number(time) : undefined, Number(difficulty)).then(onClose).catch(e => setError(e.message)).finally(() => setBusy(false)); }} />
    <Action label="Cancelar" disabled={busy} onPress={onClose} />
  </ScrollView></View></Modal>;
}
