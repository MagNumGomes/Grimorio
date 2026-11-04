import { useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { MobileModal as Modal } from './MobileModal';
import type { Task } from '../../domain/entities/task';
import { Action, Choices, Field } from './ProductivityControls';
import { useColors } from '../theme/ThemeProvider';

export function CompletionModal({ task, minutes, onClose, onComplete }: { task: Task; minutes: number; onClose: () => void; onComplete: (minutes: number | undefined, difficulty: number) => Promise<void> }) {
  const c = useColors(); const [time, setTime] = useState(minutes ? String(Math.round(minutes)) : '');
  const [difficulty, setDifficulty] = useState(String(task.difficulty ?? 3)); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  return <Modal visible transparent animationType="slide" onRequestClose={onClose}><View style={{ flex: 1, justifyContent: 'flex-end', padding: 12 }}><ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, maxHeight: '95%', backgroundColor: c.paper, borderRadius: 24, maxWidth: 520, width: '100%', alignSelf: 'center' }} contentContainerStyle={{ padding: 20 }}>
    <Text style={{ color: c.ink, fontSize: 20, fontWeight: '700', marginBottom: 16 }}>Concluir: {task.title}</Text>
    <Field label="Tempo real em minutos (opcional)" numeric value={time} onChange={setTime} />
    <Choices label="Dificuldade" value={difficulty} options={ [['1', '1 · Fácil'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5 · Difícil']] } onChange={setDifficulty} />
    {!!error && <Text accessibilityRole="alert" style={{ color: c.crimson }}>{error}</Text>}
    <Action label="✓ Confirmar conclusão" selected disabled={busy} onPress={() => { setBusy(true); void onComplete(time.trim() ? Number(time) : undefined, Number(difficulty)).then(onClose).catch(e => setError(e.message)).finally(() => setBusy(false)); }} />
    <Action label="Cancelar" disabled={busy} onPress={onClose} />
  </ScrollView></View></Modal>;
}
