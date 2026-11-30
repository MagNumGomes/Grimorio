import { useRef, useState } from 'react';
import { Platform, Pressable, Share, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import type { Task } from '../../domain/entities/task';
import type { TimeSession } from '../../domain/entities/productivity';
import { achievements, formatShareableScore, RITUAL_XP, XP_PER_LEVEL } from '../../domain/services/productivity';
import { useColors } from '../theme/ThemeProvider';
import { arcaneTitleFont } from '../theme/typography';
import { ArcaneSigil } from './ArcaneSigil';
import { Action } from './ProductivityControls';

export function ArcaneJourney({
  tasks,
  sessions = [],
  dailyGoal,
  userName,
  onEditProfile,
  reference = new Date(),
}: {
  tasks: Task[];
  sessions?: TimeSession[];
  dailyGoal: number;
  userName?: string;
  onEditProfile?: () => void;
  reference?: Date;
}) {
  const c = useColors();
  const [expanded, setExpanded] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareNotice, setShareNotice] = useState('');
  const badgeCardRef = useRef<View>(null);
  const stats = achievements(tasks, reference, sessions);
  const progress = stats.xp % XP_PER_LEVEL;
  const goalProgress = Math.min(100, Math.round(stats.today / Math.max(1, dailyGoal) * 100));
  const holder = userName?.trim() || 'Viajante Arcano';
  const badges = [
    { name: 'Primeiro ritual', symbol: '✧', rule: 'Concluir 1 tarefa', value: stats.completed, target: 1, unit: 'tarefas' },
    { name: 'Constância', symbol: '◈', rule: 'Concluir 10 tarefas no total', value: stats.completed, target: 10, unit: 'tarefas' },
    { name: 'Vanguarda', symbol: '⚡', rule: 'Concluir 5 tarefas de prioridade Alta', value: stats.highPriorityDone, target: 5, unit: 'tarefas altas' },
    { name: 'Guardião do prazo', symbol: '⏳', rule: 'Concluir 5 tarefas sem atraso', value: stats.onTimeDone, target: 5, unit: 'tarefas no prazo' },
    { name: 'Mestre do foco', symbol: '☾', rule: 'Acumular 500 XP', value: stats.xp, target: 500, unit: 'XP' },
  ];

  const shareTextScore = async () => {
    const message = formatShareableScore(holder, stats);
    setShareNotice('');
    try {
      if (Platform.OS === 'web') {
        if (navigator.share) await navigator.share({ title: `Grimório de ${holder}`, text: message });
        else if (navigator.clipboard) {
          await navigator.clipboard.writeText(message);
          setShareNotice('Score copiado para a área de transferência!');
        }
      } else {
        await Share.share({ title: `Grimório de ${holder}`, message });
      }
    } catch (e) {
      setShareNotice(e instanceof Error ? e.message : 'Não foi possível compartilhar.');
    }
  };

  const shareImageScore = async () => {
    setShareNotice('');
    try {
      if (Platform.OS === 'web') {
        await shareTextScore();
        return;
      }
      if (!(await Sharing.isAvailableAsync())) {
        await shareTextScore();
        return;
      }
      const uri = await captureRef(badgeCardRef, { format: 'png', quality: 1, result: 'tmpfile' });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: `Compartilhar nível de ${holder}` });
    } catch (e) {
      setShareNotice(e instanceof Error ? e.message : 'Não foi possível gerar o cartão de imagem.');
    }
  };

  return (
    <View style={{ backgroundColor: c.cardPaper, borderWidth: 1, borderColor: c.lineHighlight, borderRadius: 18, marginBottom: 16, overflow: 'hidden' }}>
      <View style={{ padding: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ backgroundColor: c.plumDark, borderRadius: 32, padding: 3 }}>
            <ArcaneSigil size={48} color={c.goldLight} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.goldDark, fontSize: 10, letterSpacing: 1.6, fontWeight: '800' }}>
              GRIMÓRIO DE {holder.toUpperCase()}
            </Text>
            <Text style={{ color: c.ink, fontFamily: arcaneTitleFont, fontSize: 22, marginTop: 2 }}>
              Nível {stats.level} · {stats.rankTitle}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ color: c.ink, fontSize: 20, fontWeight: '800' }}>{stats.xp} XP</Text>
            <Text style={{ color: c.muted, fontSize: 11 }}>score total</Text>
          </View>
        </View>

        <View
          accessibilityRole="progressbar"
          accessibilityLabel={`Progresso para o nível ${stats.level + 1}`}
          accessibilityValue={{ min: 0, max: XP_PER_LEVEL, now: progress }}
          style={{ height: 6, backgroundColor: c.line, borderRadius: 4, marginTop: 14, overflow: 'hidden' }}
        >
          <View style={{ height: '100%', width: `${progress}%`, backgroundColor: c.gold }} />
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginTop: 7 }}>
          <Text style={{ color: c.muted, fontSize: 12 }}>
            Faltam {XP_PER_LEVEL - progress} XP para o Nível {stats.level + 1}.
          </Text>
          <Text style={{ color: c.goldDark, fontSize: 12, fontWeight: '700' }}>
            🔥 {stats.streakDays} {stats.streakDays === 1 ? 'dia ativo' : 'dias ativos'} · 🎖️ {stats.badges.length}/5 insígnias
          </Text>
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
          <Text style={{ color: c.ink, fontSize: 13, fontWeight: '600' }}>
            {stats.today >= dailyGoal ? '✦ Meta diária alcançada' : 'Rituais concluídos hoje'}
          </Text>
          <Text style={{ color: c.goldDark, fontSize: 13, fontWeight: '700' }}>
            {stats.today} / {dailyGoal}
          </Text>
        </View>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="Meta diária de conclusões"
          accessibilityValue={{ min: 0, max: 100, now: goalProgress }}
          style={{ height: 4, backgroundColor: c.line, borderRadius: 3, marginTop: 8, overflow: 'hidden' }}
        >
          <View style={{ height: '100%', width: `${goalProgress}%`, backgroundColor: c.sage }} />
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Compartilhar meu nome, nível e score"
            onPress={() => setShareOpen(v => !v)}
            style={({ pressed }) => ({
              flex: 1,
              minHeight: 44,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 10,
              backgroundColor: c.plum,
              borderWidth: 1,
              borderColor: c.gold,
              justifyContent: 'center',
              alignItems: 'center',
              opacity: pressed ? 0.75 : 1,
            })}
          >
            <Text style={{ color: c.goldLight, fontWeight: '800', fontSize: 13 }}>
              {shareOpen ? '− Fechar cartão de conquista' : '↗ Compartilhar meu nível e score'}
            </Text>
          </Pressable>
          {onEditProfile && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Editar nome da conta e rever introdução"
              onPress={onEditProfile}
              style={({ pressed }) => ({
                minHeight: 44,
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 10,
                backgroundColor: c.line,
                justifyContent: 'center',
                alignItems: 'center',
                opacity: pressed ? 0.75 : 1,
              })}
            >
              <Text style={{ color: c.ink, fontWeight: '700', fontSize: 13 }}>✎ Perfil / Guia</Text>
            </Pressable>
          )}
        </View>

        {shareOpen && (
          <View style={{ marginTop: 14, gap: 10 }}>
            <View
              ref={badgeCardRef}
              collapsable={false}
              style={{
                padding: 18,
                borderRadius: 16,
                backgroundColor: '#2d2230',
                borderWidth: 2,
                borderColor: '#d9b56d',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <ArcaneSigil size={52} color="#f5deaa" />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#d9b56d', fontSize: 10, fontWeight: '800', letterSpacing: 1.6 }}>
                    SELO DE MESTRIA · GRIMÓRIO
                  </Text>
                  <Text style={{ color: '#fffaf0', fontFamily: arcaneTitleFont, fontSize: 22, marginTop: 2 }}>
                    {holder}
                  </Text>
                  <Text style={{ color: '#f5deaa', fontSize: 14, fontWeight: '700', marginTop: 2 }}>
                    Nível {stats.level} · {stats.rankTitle}
                  </Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderColor: '#56435c' }}>
                <Text style={{ color: '#fffaf0', fontSize: 13, fontWeight: '700' }}>⚡ {stats.xp} XP Total</Text>
                <Text style={{ color: '#fffaf0', fontSize: 13, fontWeight: '700' }}>✓ {stats.completed} Rituais</Text>
                <Text style={{ color: '#fffaf0', fontSize: 13, fontWeight: '700' }}>🔥 {stats.streakDays}d Constância</Text>
              </View>
              <Text style={{ color: '#d9b56d', fontSize: 12, marginTop: 10 }}>
                Insígnias ({stats.badges.length}/5): {stats.badges.length ? stats.badges.join(' · ') : 'Jornada iniciada'}
              </Text>
            </View>
            {!!shareNotice && <Text style={{ color: c.ink, fontSize: 12 }}>{shareNotice}</Text>}
            <Action label="📤 Compartilhar resumo de Nível e Score (Texto)" selected onPress={() => void shareTextScore()} />
            {Platform.OS !== 'web' && (
              <Action label="🖼️ Compartilhar Cartão de Emblema Arcano (Imagem PNG)" onPress={() => void shareImageScore()} />
            )}
          </View>
        )}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={expanded ? 'Recolher regras de XP e insígnias' : 'Como ganhar XP? Ver regras e insígnias'}
        onPress={() => setExpanded(value => !value)}
        style={({ pressed }) => ({
          minHeight: 48,
          justifyContent: 'center',
          paddingHorizontal: 16,
          borderTopWidth: 1,
          borderColor: c.line,
          backgroundColor: pressed ? c.line : c.paper,
        })}
      >
        <Text style={{ color: c.ink, fontWeight: '700', fontSize: 13 }}>
          {expanded ? '− Fechar guia da jornada' : `✧ Como ganhar XP e Títulos? · ${stats.badges.length}/5 insígnias   +`}
        </Text>
      </Pressable>

      {expanded && (
        <View style={{ padding: 16, gap: 12 }}>
          <Text style={{ color: c.ink, fontFamily: arcaneTitleFont, fontSize: 22 }}>
            Cada conclusão fortalece seu grimório.
          </Text>
          <Text style={{ color: c.muted, lineHeight: 21 }}>
            XP significa pontos de experiência. Você começa no Nível 1 (Iniciado do Grimório) e sobe de nível a cada {XP_PER_LEVEL} XP, desbloqueando novos Graus Arcanos e insígnias para compartilhar.
          </Text>
          {[
            [`+${RITUAL_XP.completion} XP`, 'Concluir uma tarefa'],
            [`+${RITUAL_XP.highPriority} XP`, 'Bônus se a prioridade for Alta'],
            [`+${RITUAL_XP.recovery} XP`, 'Bônus de retomada ao concluir após o prazo'],
          ].map(([points, label]) => (
            <View key={label} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Text style={{ color: c.goldDark, fontWeight: '800', width: 66 }}>{points}</Text>
              <Text style={{ color: c.ink, flex: 1, lineHeight: 20 }}>{label}</Text>
            </View>
          ))}
          <Text style={{ color: c.ink, fontFamily: arcaneTitleFont, fontSize: 21, marginTop: 4 }}>
            Seu acervo de insígnias ({stats.badges.length}/5)
          </Text>
          {badges.map(badge => {
            const earned = badge.value >= badge.target;
            return (
              <View
                key={badge.name}
                style={{
                  flexDirection: 'row',
                  gap: 12,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: earned ? c.gold : c.line,
                  backgroundColor: earned ? c.goldBg : c.paper,
                  borderRadius: 12,
                }}
              >
                <Text accessible={false} style={{ color: earned ? c.goldDark : c.muted, fontSize: 26 }}>
                  {badge.symbol}
                </Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.ink, fontWeight: '700' }}>
                    {badge.name} · {earned ? 'Conquistada' : 'A conquistar'}
                  </Text>
                  <Text style={{ color: c.muted, marginTop: 4, lineHeight: 19 }}>
                    {badge.rule}{'\n'}
                    {Math.min(badge.value, badge.target)}/{badge.target} {badge.unit}
                  </Text>
                </View>
              </View>
            );
          })}
          <Text style={{ color: c.ink, fontWeight: '700' }}>Graus Arcanos por Nível</Text>
          <Text style={{ color: c.muted, lineHeight: 20 }}>
            • Nível 1: Iniciado do Grimório{'\n'}
            • Nível 2: Aprendiz dos Rituais{'\n'}
            • Níveis 3–4: Escriba da Ordem{'\n'}
            • Níveis 5–7: Guardião do Santuário{'\n'}
            • Níveis 8–9: Mestre Arcano{'\n'}
            • Nível 10+: Arquimago do Tempo
          </Text>
        </View>
      )}
    </View>
  );
}
