import { Text, View } from 'react-native';
import { useColors } from '../theme/ThemeProvider';
import { arcaneTitleFont } from '../theme/typography';
import { FormSection } from './FormSection';

export const arcaneTerms = {
  ritual: ['Rituais · Tarefas', 'Um ritual é uma tarefa: algo que você quer fazer, com prazo, prioridade e passos opcionais.'],
  chapter: ['Capítulos · Projetos', 'Um capítulo é um projeto que reúne tarefas. O sigilo é seu símbolo visual; o progresso indica as tarefas concluídas.'],
  sanctuary: ['Santuário · Foco', 'Seu espaço para trabalhar em uma tarefa. Pomodoro é uma sessão de foco com duração definida, seguida de uma pausa. O círculo mostra o tempo restante.'],
  scribe: ['Escriba · Captura de tarefas', 'Dite ou escreva. O Escriba é o assistente local que prepara um rascunho de tarefa com título, data e passos sugeridos para você revisar.'],
  observatory: ['Observatório · Relatórios', 'Consulte tarefas concluídas, tempos registrados e atrasos. Os gráficos usam seus registros no período escolhido.'],
  chronicles: ['Crônicas · Histórico', 'Registros das tarefas realizadas e das sessões de tempo. O arquivo é separado: guarda tarefas retiradas da lista ativa, inclusive as não concluídas.'],
  archive: ['Crônicas · Arquivo', 'Aqui ficam as tarefas arquivadas. Arquivar não significa concluir: você pode restaurar a tarefa para a lista ativa.'],
  formula: ['Fórmulas · Modelos de tarefas', 'Uma fórmula é um modelo reutilizável. Usar um modelo cria uma tarefa para hoje e reinicia seu checklist, a lista de passos.'],
  energy: ['Reserva de energia · Carga de trabalho', 'Compare o tempo estimado das tarefas com os minutos disponíveis. Aqui, energia representa capacidade de tempo, não pontos ou XP.'],
  chain: ['Encadeamento · Dependências', 'Uma dependência é uma tarefa que precisa ser concluída antes de outra. A tarefa seguinte fica bloqueada enquanto aguarda.'],
  parchment: ['Pergaminho · Imagem compartilhável', 'Uma imagem da lista filtrada, com tarefas e estados de conclusão, para compartilhar fora do aplicativo.'],
} as const;

export function ArcaneHeading({ term }: { term: keyof typeof arcaneTerms }) {
  const c = useColors();
  const [title, description] = arcaneTerms[term];
  return <View style={{ paddingVertical: 12, gap: 6 }}>
    <Text accessibilityRole="header" style={{ color: c.ink, fontFamily: arcaneTitleFont, fontSize: 23 }}>{title}</Text>
    <Text style={{ color: c.muted, fontSize: 14, lineHeight: 21 }}>{description}</Text>
  </View>;
}

export function ArcaneGuide() {
  const c = useColors();
  return <FormSection title="Guia de palavras e símbolos" description="O significado dos nomes usados no Grimório">
    <Text style={{ color: c.ink, lineHeight: 22 }}>Grimório significa livro de registros arcanos. Aqui, ele é seu organizador pessoal. Os nomes temáticos acompanham funções comuns.</Text>
    {Object.keys(arcaneTerms).map(term => <ArcaneHeading key={term} term={term as keyof typeof arcaneTerms} />)}
    <Text style={{ color: c.ink, lineHeight: 22 }}>✓ Selo: tarefa concluída. ○ Passo pendente. ◷ Tarefa em andamento. Um sigilo é um símbolo decorativo de projeto. Os símbolos sempre acompanham texto ou um rótulo acessível.</Text>
    <Text style={{ color: c.ink, lineHeight: 22, marginTop: 12 }}>XP são pontos de experiência usados para calcular seu nível. Insígnias são marcas de progresso. Consulte “Como ganhar XP?” em Sua jornada arcana para ver as regras. Pontos de prioridade apenas ordenam tarefas e não são XP.</Text>
  </FormSection>;
}
