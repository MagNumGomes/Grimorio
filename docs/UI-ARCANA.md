# Identidade Visual e UI Arcana — Grimório

Este documento descreve a direção visual, o vocabulário temático, as regras de gamificação (XP, níveis e insígnias) e as diretrizes de acessibilidade da interface do **Grimório**.

## 1. Conceito Visual e Temas

- **Pergaminho e tinta violeta (Tema Arcano):** Superfícies claras quentes (`paper` e `cardPaper`), cabeçalhos serifados (`arcaneTitleFont`), linhas divisórias douradas e texto de alta legibilidade em fonte de sistema.
- **Temas adicionais e Modo Noturno:** Suporte completo aos temas **Arcano**, **Floresta** e **Oceano**, combinados com **Modo Noturno** manual ou automático por faixa de horário (convertendo superfícies para tons escuros profundos e texto claro para reduzir a fadiga ocular).
- **Densidade e Layout:** Alternância entre densidades *Confortável* e *Compacta*, e escolha do layout inicial entre *Lista*, *Kanban* e *Matriz de Eisenhower*.
- **Ornamentos e Sigilos Vetoriais:** Ornamentos em SVG (`ArcaneSigil` e `ProgressRing`) renderizados nativamente sem depender de downloads externos. Elementos puramente decorativos são marcados com `accessible={false}` para não poluir leitores de tela.

## 2. Vocabulário Arcano e Guia Integrado

O vocabulário temático é centralizado em `src/presentation/components/ArcaneLanguage.tsx`, sempre acompanhando o termo funcional claro para que novos usuários compreendam imediatamente cada tela. O guia completo fica disponível no aplicativo em **Mais → Guia de palavras e símbolos**:

| Termo Temático | Função no Aplicativo |
| --- | --- |
| **Rituais · Tarefas** | Atividades com prazo, prioridade, esforço estimado e subtarefas opcionais. |
| **Capítulos · Projetos** | Agrupamentos de tarefas com objetivo comum, cor e anel de progresso. |
| **Sigilo** | Símbolo visual de um projeto exibido no centro do seu anel de conclusão. |
| **Santuário · Foco** | Espaço de concentração com cronômetro Pomodoro, pausas, tela cheia e foco profundo. |
| **Escriba · Captura** | Assistente local por voz ou linguagem natural que interpreta datas e sugere subtarefas. |
| **Observatório · Relatórios** | Painel de gráficos semanais/mensais em SVG e diagnóstico automático de atrasos. |
| **Crônicas · Histórico e Arquivo** | Registros duráveis de tarefas concluídas/sessões de tempo e acervo de itens arquivados. |
| **Fórmulas · Modelos** | Modelos reutilizáveis instanciados com um único toque. |
| **Reserva de energia · Carga** | Comparação entre o esforço total das tarefas pendentes e o tempo disponível na agenda. |
| **Encadeamento · Dependências** | Relação de precedência em que uma tarefa aguarda a conclusão de outra. |
| **Pergaminho · Imagem** | Cartão visual PNG gerado com `react-native-view-shot` para compartilhamento externo. |

## 3. Regras de Gamificação (XP, Níveis e Insígnias)

Na visualização de Lista e na área de Foco, o componente `ArcaneJourney` apresenta o progresso do usuário e um guia expansível (**"Como ganhar XP?"**). O cálculo é determinístico e centralizado em `completionReward` (`src/domain/services/productivity.ts`):

| Ação ou Marco | Recompensa |
| --- | --- |
| Concluir uma tarefa | **10 XP** (base) |
| Tarefa de prioridade **Alta** | **+10 XP** (bônus de importância) |
| Concluir tarefa que estava **atrasada** | **+5 XP** (bônus de retomada) |
| A cada **100 XP** acumulados | **+1 Nível** (iniciando no Nível 1) |
| 1ª tarefa concluída | Insígnia **Primeiro ritual** |
| 10 tarefas concluídas | Insígnia **Constância · 10 rituais** |
| 500 XP acumulados | Insígnia **Mestre do foco** |

- **Distinção entre Pontos de Prioridade e XP:** A pontuação de 0 a 100 exibida no selo `PriorityScoreBadge` serve exclusivamente para ordenar a lista sugerida de tarefas e **não é XP**.
- **Meta Diária:** Monitora a quantidade mínima de tarefas concluídas no dia atual, incentivando o hábito diário sem bloquear funcionalidades do aplicativo.

## 4. Diretrizes de Usabilidade e Acessibilidade

- **Alvos de toque e leitura:** Controles interativos respeitam altura mínima de `48dp` (`minHeight: 48`), com rótulos `accessibilityRole`, `accessibilityLabel` e `accessibilityState` explícitos.
- **Estrutura de Modais:** Conteúdo centralizado com largura máxima controlada para boa leitura tanto em celulares quanto em tablets/web, mantendo cabeçalhos (`ModalHeader`) e abas de navegação (`SectionTabs`) fixos fora da área de rolagem.
- **Seções Expansíveis (`FormSection`):** Formulários extensos preservam o estado montado quando recolhidos, evitando perda de rascunhos ou interrupção de gravações de áudio em andamento.
