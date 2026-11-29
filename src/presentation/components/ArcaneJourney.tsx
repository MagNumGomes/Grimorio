import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Task } from '../../domain/entities/task';
import { achievements, RITUAL_XP, XP_PER_LEVEL } from '../../domain/services/productivity';
import { useColors } from '../theme/ThemeProvider';
import { arcaneTitleFont } from '../theme/typography';
import { ArcaneSigil } from './ArcaneSigil';

export function ArcaneJourney({ tasks, dailyGoal, reference = new Date() }: { tasks: Task[]; dailyGoal: number; reference?: Date }) {
  const c = useColors(), [expanded, setExpanded] = useState(false);
  const stats = achievements(tasks, reference), progress = stats.xp % XP_PER_LEVEL;
  const goalProgress = Math.min(100, Math.round(stats.today / Math.max(1, dailyGoal) * 100));
  const badges = [
    { name: 'Primeiro ritual', symbol: '✧', rule: 'Concluir 1 tarefa', value: stats.completed, target: 1, unit: 'tarefas' },
    { name: 'Constância', symbol: '◈', rule: 'Concluir 10 tarefas no total', value: stats.completed, target: 10, unit: 'tarefas' },
    { name: 'Mestre do foco', symbol: '☾', rule: 'Acumular 500 XP', value: stats.xp, target: 500, unit: 'XP' },
  ];
  return <View style={{ backgroundColor: c.cardPaper, borderWidth: 1, borderColor: c.lineHighlight, borderRadius: 18, marginBottom: 16, overflow: 'hidden' }}>
    <View style={{ padding: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ backgroundColor: c.plumDark, borderRadius: 32, padding: 3 }}><ArcaneSigil size={48} color={c.goldLight} /></View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.goldDark, fontSize: 10, letterSpacing: 1.8, fontWeight: '700' }}>SUA JORNADA ARCANA</Text>
          <Text style={{ color: c.ink, fontFamily: arcaneTitleFont, fontSize: 23, marginTop: 3 }}>Nível {stats.level}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}><Text style={{ color: c.ink, fontSize: 20, fontWeight: '800' }}>{stats.xp} XP</Text><Text style={{ color: c.muted, fontSize: 11 }}>experiência total</Text></View>
      </View>
      <View accessibilityRole="progressbar" accessibilityLabel={`Progresso para o nível ${stats.level + 1}`} accessibilityValue={{ min: 0, max: XP_PER_LEVEL, now: progress }} style={{ height: 6, backgroundColor: c.line, borderRadius: 4, marginTop: 14, overflow: 'hidden' }}><View style={{ height: '100%', width: `${progress}%`, backgroundColor: c.gold }} /></View>
      <Text style={{ color: c.muted, fontSize: 12, marginTop: 7 }}>Faltam {XP_PER_LEVEL - progress} XP para o nível {stats.level + 1}.</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, marginTop: 14 }}>
        <Text style={{ color: c.ink, fontSize: 13, fontWeight: '600' }}>{stats.today >= dailyGoal ? '✦ Meta diária alcançada' : 'Rituais concluídos hoje'}</Text>
        <Text style={{ color: c.goldDark, fontSize: 13, fontWeight: '700' }}>{stats.today} / {dailyGoal}</Text>
      </View>
      <View accessibilityRole="progressbar" accessibilityLabel="Meta diária de conclusões" accessibilityValue={{ min: 0, max: 100, now: goalProgress }} style={{ height: 4, backgroundColor: c.line, borderRadius: 3, marginTop: 8, overflow: 'hidden' }}><View style={{ height: '100%', width: `${goalProgress}%`, backgroundColor: c.sage }} /></View>
    </View>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded }} accessibilityLabel={expanded ? 'Recolher regras de XP e insígnias' : 'Como ganhar XP? Ver regras e insígnias'} onPress={() => setExpanded(value => !value)} style={({ pressed }) => ({ minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, borderTopWidth: 1, borderColor: c.line, backgroundColor: pressed ? c.line : c.paper })}>
      <Text style={{ color: c.ink, fontWeight: '700', fontSize: 13 }}>{expanded ? '− Fechar guia da jornada' : `✧ Como ganhar XP? · ${stats.badges.length}/3 insígnias   +`}</Text>
    </Pressable>
    {expanded && <View style={{ padding: 16, gap: 12 }}>
      <Text style={{ color: c.ink, fontFamily: arcaneTitleFont, fontSize: 22 }}>Cada conclusão fortalece seu grimório.</Text>
      <Text style={{ color: c.muted, lineHeight: 21 }}>XP significa pontos de experiência. Você começa no nível 1 e sobe um nível a cada {XP_PER_LEVEL} XP. Níveis e insígnias celebram seu progresso; todas as ferramentas já estão disponíveis.</Text>
      {[[`+${RITUAL_XP.completion} XP`, 'Concluir uma tarefa'], [`+${RITUAL_XP.highPriority} XP`, 'Bônus se a prioridade for Alta'], [`+${RITUAL_XP.recovery} XP`, 'Bônus de retomada ao concluir após o prazo']].map(([points, label]) => <View key={label} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Text style={{ color: c.goldDark, fontWeight: '800', width: 66 }}>{points}</Text><Text style={{ color: c.ink, flex: 1, lineHeight: 20 }}>{label}</Text></View>)}
      <Text style={{ color: c.muted, lineHeight: 20 }}>Exemplo: uma tarefa de prioridade Alta concluída no prazo vale 20 XP. Após o prazo, vale 25 XP. O bônus reconhece a retomada; não é um incentivo a adiar tarefas.</Text>
      <Text style={{ color: c.ink, fontFamily: arcaneTitleFont, fontSize: 21, marginTop: 4 }}>Seu acervo de insígnias</Text>
      {badges.map(badge => {
        const earned = badge.value >= badge.target;
        return <View key={badge.name} style={{ flexDirection: 'row', gap: 12, padding: 12, borderWidth: 1, borderColor: earned ? c.gold : c.line, backgroundColor: earned ? c.goldBg : c.paper, borderRadius: 12 }}>
          <Text accessible={false} style={{ color: earned ? c.goldDark : c.muted, fontSize: 26 }}>{badge.symbol}</Text>
          <View style={{ flex: 1 }}><Text style={{ color: c.ink, fontWeight: '700' }}>{badge.name} · {earned ? 'Conquistada' : 'A conquistar'}</Text><Text style={{ color: c.muted, marginTop: 4, lineHeight: 19 }}>{badge.rule}{'\n'}{Math.min(badge.value, badge.target)}/{badge.target} {badge.unit}</Text></View>
        </View>;
      })}
      <Text style={{ color: c.ink, fontWeight: '700' }}>Como funciona a meta diária?</Text>
      <Text style={{ color: c.muted, lineHeight: 21 }}>Conta tarefas concluídas hoje, mesmo com prazo em outro dia. Ajuste a quantidade em Foco → Preferências. A meta não concede XP extra e não exige uma sequência de dias.</Text>
      <Text style={{ color: c.muted, lineHeight: 21 }}>Os pontos são calculados pelas tarefas que continuam concluídas. Reabrir, excluir ou desfazer uma conclusão recalcula XP e insígnias; arquivar mantém os pontos. Ocorrências puladas não contam. Subtarefas não rendem XP separado: contam quando a tarefa principal é concluída. “Mestre do foco” depende de XP, não de minutos de Pomodoro.</Text>
    </View>}
  </View>;
}
