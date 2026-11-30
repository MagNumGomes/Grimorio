import { useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { MobileModal as Modal } from './MobileModal';
import { Action, Field } from './ProductivityControls';
import { useColors } from '../theme/ThemeProvider';
import { arcaneTitleFont } from '../theme/typography';
import { ArcaneSigil } from './ArcaneSigil';

const NOMENCLATURE_ITEMS = [
  ['📜 Ritual · Tarefa', 'Qualquer atividade que você quer realizar, com prazo, prioridade, esforço estimado e passos (checklist).'],
  ['◈ Capítulo · Projeto', 'Um objetivo maior que reúne várias tarefas e mostra seu avanço em um anel de progresso.'],
  ['◷ Santuário · Foco', 'Seu espaço de concentração com cronômetro Pomodoro, pausas sugeridas, tela cheia e Não Perturbe.'],
  ['✦ Escriba · Captura', 'Assistente local que transforma sua voz ou frases como "Apresentar relatório na sexta às 15h" em tarefas prontas.'],
  ['🏆 Nível & Grau Arcano', 'Cada tarefa concluída rende XP (+10 a +25 XP), eleva seu Nível, desbloqueia Títulos Arcanos e insígnias compartilháveis.'],
] as const;

export function WelcomeOnboardingModal({
  visible,
  initialUserName = '',
  hasSampleTasks = true,
  onComplete,
}: {
  visible: boolean;
  initialUserName?: string;
  hasSampleTasks?: boolean;
  onComplete: (options: { userName: string; clearSamples: boolean }) => Promise<void>;
}) {
  const c = useColors();
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [userName, setUserName] = useState(initialUserName);
  const [busy, setBusy] = useState(false);

  const finish = async (clearSamples: boolean) => {
    setBusy(true);
    try {
      await onComplete({ userName: userName.trim() || 'Viajante Arcano', clearSamples });
    } finally {
      setBusy(false);
    }
  };

  const stepTitles = [
    ['PASSO 1 DE 3 · BOAS-VINDAS AO SEU GRIMÓRIO', 'Como você deseja ser chamado?'],
    ['PASSO 2 DE 3 · COMO FUNCIONA & NOMENCLATURAS', 'A linguagem do Grimório'],
    ['PASSO 3 DE 3 · ATIVIDADES DE EXEMPLO', 'Comece testando ou em branco'],
  ] as const;

  const [eyebrow, title] = stepTitles[step];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => void finish(false)}>
      <View style={{ flex: 1, justifyContent: 'center', padding: 14 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={{
            flexGrow: 0,
            maxHeight: '94%',
            backgroundColor: c.paper,
            borderRadius: 22,
            borderWidth: 1.5,
            borderColor: c.gold,
            maxWidth: 560,
            width: '100%',
            alignSelf: 'center',
          }}
          contentContainerStyle={{ padding: 20 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 16, backgroundColor: c.plumDark, marginBottom: 16 }}>
            <ArcaneSigil size={52} color={c.goldLight} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.goldLight, fontSize: 10, letterSpacing: 1.4, fontWeight: '800' }}>{eyebrow}</Text>
              <Text style={{ color: c.goldLight, fontFamily: arcaneTitleFont, fontSize: 23, marginTop: 4 }}>{title}</Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 6, marginBottom: 16 }}>
            {[0, 1, 2].map(idx => (
              <View
                key={idx}
                style={{
                  flex: 1,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: idx <= step ? c.gold : c.line,
                }}
              />
            ))}
          </View>

          {step === 0 && (
            <View style={{ gap: 10 }}>
              <Text style={{ color: c.ink, fontSize: 15, lineHeight: 22 }}>
                O <Text style={{ fontWeight: '800' }}>Grimório</Text> é o seu organizador pessoal para planejar tarefas, manter o foco e acompanhar sua evolução diária — funcionando 100% offline no seu celular.
              </Text>
              <Text style={{ color: c.muted, fontSize: 13, lineHeight: 20 }}>
                Escolha um nome ou título para a sua conta. Ele aparecerá no topo do seu Grimório, assinará seus cartões de Nível/Score compartilháveis e identificará você em listas colaborativas.
              </Text>
              <View style={{ marginTop: 6 }}>
                <Field label="Seu nome ou título no Grimório" value={userName} onChange={setUserName} />
              </View>
              <Action
                label="Próximo: Como o app funciona e nomenclaturas →"
                selected
                onPress={() => setStep(1)}
              />
            </View>
          )}

          {step === 1 && (
            <View style={{ gap: 10 }}>
              <Text style={{ color: c.ink, fontSize: 14, lineHeight: 21 }}>
                No Grimório, funções clássicas de produtividade ganham uma identidade temática. Veja o que significa cada termo:
              </Text>
              {NOMENCLATURE_ITEMS.map(([term, desc]) => (
                <View
                  key={term}
                  style={{
                    backgroundColor: c.cardPaper,
                    borderWidth: 1,
                    borderColor: c.line,
                    borderRadius: 12,
                    padding: 12,
                  }}
                >
                  <Text style={{ color: c.ink, fontWeight: '800', fontSize: 14 }}>{term}</Text>
                  <Text style={{ color: c.muted, fontSize: 13, lineHeight: 19, marginTop: 3 }}>{desc}</Text>
                </View>
              ))}
              <Text style={{ color: c.muted, fontSize: 12, lineHeight: 18 }}>
                Dica: você pode reconsultar o significado de todos os símbolos a qualquer momento em Mais (···) → Guia de palavras e símbolos.
              </Text>
              <Action label="Próximo: Atividades de exemplo →" selected onPress={() => setStep(2)} />
              <Action label="← Voltar ao nome da conta" onPress={() => setStep(0)} />
            </View>
          )}

          {step === 2 && (
            <View style={{ gap: 10 }}>
              <View style={{ backgroundColor: c.cardPaper, borderWidth: 1, borderColor: c.gold, borderRadius: 14, padding: 14 }}>
                <Text style={{ color: c.goldDark, fontWeight: '800', fontSize: 12, letterSpacing: 1 }}>ATIVIDADES DE TESTE CONFIGURADAS</Text>
                <Text style={{ color: c.ink, fontSize: 15, fontWeight: '700', marginTop: 4 }}>
                  O app já começa com 4 rituais de exemplo!
                </Text>
                <Text style={{ color: c.ink, fontSize: 13, lineHeight: 20, marginTop: 6 }}>
                  Preparamos 4 atividades demonstrativas identificadas com a tag <Text style={{ fontWeight: '800' }}>● Exemplo</Text> (como <Text style={{ fontStyle: 'italic' }}>"Revisar o capítulo de poções"</Text> e <Text style={{ fontStyle: 'italic' }}>"Planejar a semana arcana"</Text>):
                </Text>
                <Text style={{ color: c.muted, fontSize: 13, lineHeight: 20, marginTop: 6 }}>
                  • Uma delas já vem concluída para você ver seu <Text style={{ fontWeight: '700' }}>XP inicial</Text> e a <Text style={{ fontWeight: '700' }}>1ª insígnia</Text> em ação.{'\n'}
                  • As outras 3 servem para você testar concluir tarefas, arrastar cartões no <Text style={{ fontWeight: '700' }}>Quadro Kanban</Text> e iniciar o <Text style={{ fontWeight: '700' }}>Pomodoro</Text>.{'\n'}
                  • Quando terminar de testar, basta tocar em <Text style={{ fontWeight: '700' }}>"Remover tarefas de exemplo"</Text> na tela inicial para apagá-las com 1 toque!
                </Text>
              </View>

              <Action
                label={`✦ Explorar com as atividades de exemplo${userName.trim() ? ` como ${userName.trim()}` : ''}`}
                selected
                disabled={busy}
                onPress={() => void finish(false)}
              />
              {hasSampleTasks && (
                <Action
                  label="Começar agora com o Grimório em branco (remover exemplos)"
                  disabled={busy}
                  onPress={() => void finish(true)}
                />
              )}
              <Action label="← Voltar às nomenclaturas" disabled={busy} onPress={() => setStep(1)} />
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}
