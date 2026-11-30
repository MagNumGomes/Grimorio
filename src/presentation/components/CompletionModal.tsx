import { useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { MobileModal as Modal } from './MobileModal';
import type { Task } from '../../domain/entities/task';
import { Action, Choices, Field } from './ProductivityControls';
import { useColors } from '../theme/ThemeProvider';
import { arcaneTitleForLevel, completionReward, XP_PER_LEVEL } from '../../domain/services/productivity';
import { arcaneTitleFont } from '../theme/typography';
import { ArcaneSigil } from './ArcaneSigil';

export function CompletionModal({ task, currentXp = 0, minutes, onClose, onComplete }: { task: Task; currentXp?: number; minutes: number; onClose: () => void; onComplete: (minutes: number | undefined, difficulty: number) => Promise<void> }) {
  const c = useColors(); const [time, setTime] = useState(minutes ? String(Math.round(minutes)) : String(task.estimatedMinutes));
  const [difficulty, setDifficulty] = useState(String(task.difficulty ?? 3)); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const parsedTime = time.trim() ? Number(time) : undefined;
  const reward = completionReward(task, new Date());
  const currentLevel = Math.floor(currentXp / XP_PER_LEVEL) + 1;
  const nextLevel = Math.floor((currentXp + reward.total) / XP_PER_LEVEL) + 1;
  const willLevelUp = nextLevel > currentLevel;
  const variance = parsedTime !== undefined && Number.isFinite(parsedTime) ? Math.round((parsedTime - task.estimatedMinutes) * 10) / 10 : null;
  return <Modal visible transparent animationType="slide" onRequestClose={onClose}><View style={{ flex: 1, justifyContent: 'flex-end', padding: 12 }}><ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, maxHeight: '95%', backgroundColor: c.paper, borderRadius: 24, maxWidth: 520, width: '100%', alignSelf: 'center' }} contentContainerStyle={{ padding: 20 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 14, backgroundColor: c.plumDark, marginBottom: 18 }}>
      <ArcaneSigil size={48} color={c.goldLight} />
      <View style={{ flex: 1 }}><Text style={{ color: c.goldLight, fontSize: 10, letterSpacing: 1.5 }}>SELO DE CONCLUSÃO</Text><Text style={{ color: c.goldLight, fontFamily: arcaneTitleFont, fontSize: 25, marginTop: 4 }}>+{reward.total} XP ao confirmar</Text></View>
    </View>
    <Text style={{ color: c.ink, fontFamily: arcaneTitleFont, fontSize: 24, marginBottom: 8 }}>Concluir: {task.title}</Text>
    {willLevelUp && (
      <View style={{ backgroundColor: c.goldBg, borderWidth: 1, borderColor: c.gold, borderRadius: 12, padding: 12, marginBottom: 12 }}>
        <Text style={{ color: c.goldDark, fontWeight: '800', fontSize: 13 }}>
          ✦ SUBIDA DE NÍVEL! Concluir este ritual elevará você ao Nível {nextLevel} · {arcaneTitleForLevel(nextLevel)}!
        </Text>
      </View>
    )}
    <Text style={{ color: c.goldDark, fontSize: 13, lineHeight: 20, marginBottom: 12 }}>{reward.base} XP pela conclusão{reward.priority ? ` + ${reward.priority} por prioridade Alta` : ''}{reward.recovery ? ` + ${reward.recovery} pela retomada após o prazo` : ''}. Os pontos entram quando o ritual é salvo como concluído.</Text>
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
