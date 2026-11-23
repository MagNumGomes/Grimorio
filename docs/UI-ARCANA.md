# Direção visual — um grimório que ajuda a agir

## Tematização de escopo preservado — branch dev

O projeto anterior à tematização foi publicado em `dev` no commit `d2aeffd`. Esta etapa aplica a identidade de livro arcano aos recursos existentes, sem alterar regras de tarefas, XP, modelos ou sincronização.

### Entregue

- Vocabulário centralizado em `ArcaneLanguage.tsx`, com nome funcional e explicação contextual. Guia acessível em **Mais → Guia de palavras e símbolos**.
- Navegação **Tarefas** e ação **Nova tarefa**, mantendo **Rituais · Tarefas** no título. Verbos dos controles continuam funcionais.
- Selo de conclusão com texto no cartão; ocorrência pulada identificada separadamente.
- Projetos apresentados como capítulos. O símbolo escolhido no cadastro é o sigilo e recebe um anel proporcional ao progresso, com percentual explícito.
- Santuário de foco com círculo de tempo restante derivado do cronômetro existente. Cronômetros livres mostram tempo decorrido, sem percentual artificial. A explicação diferencia encerrar sessão de concluir tarefa.
- Escriba com explicação da captura local e do rascunho; fórmulas explicadas como modelos de tarefas, preservando criação direta.
- Observatório com explicação dos relatórios; reserva de energia com comparação numérica de carga e disponibilidade e barra de ocupação.
- Crônicas com distinção explícita entre histórico de realizações e arquivo de tarefas.
- Pergaminho compartilhável com borda, selo decorativo e estados legíveis.
- Dependências explicadas na edição, com nomes das tarefas pendentes.

### Limites e requisitos

Esta entrega é de apresentação e orientação. As lacunas funcionais do Sprint 3 continuam registradas em `SPRINT-3.md` e `ANALISE-REQUISITOS.md`: autenticação/sincronização automática Google, inferência de atrasos, delegação histórica, prioridades par a par, planejamento automático e captura direta pelo widget, entre outras aceitações pendentes. A tematização não representa conclusão dessas lacunas.

Não foram incorporadas novas regras de recompensa, familiar, personalização do livro, áudio ambiente ou novos fluxos diários. Os elementos adicionados são estáticos, sem animação contínua ou manutenção da tela ligada.

### Verificação

Tipagem e 82 testes aprovados por `npm run check`; exportação web aprovada. Navegação no preview confirmou o menu Mais e a abertura do guia, além dos rótulos funcionais e selo da tarefa concluída na árvore de acessibilidade. Validação visual integral, TalkBack, fontes ampliadas e interação Android continuam pendentes no aparelho.

## Aplicado

- **Pergaminho e tinta violeta:** superfícies claras quentes, cabeçalhos serifados, linhas douradas e texto de leitura em fonte de sistema. Modo noturno com superfícies ameixa e texto claro.
- **Selos arcanos:** ornamento vetorial de lua, círculos e estrela no resumo do dia, na jornada e na conclusão. Sem downloads de fontes ou imagens; ornamentos não recebem foco de acessibilidade.
- **Hierarquia:** “O capítulo de hoje” apresenta os prazos do dia; “Sua jornada arcana” apresenta experiência e conclusões. Os dois indicadores têm rótulos distintos para evitar confundir prazo com data de conclusão.
- **Cartões de rituais:** bordas de pergaminho, lombada violeta, vermelho para atraso e verde para conclusão. Estados continuam identificados por texto e ações.
- **Jornada visível:** nível, XP total, progresso até o próximo nível, meta diária e guia expansível na lista e na área de Foco.
- **Recompensa compreensível:** a confirmação da tarefa mostra os pontos previstos e a origem de cada bônus antes de salvar.

## Regras explicadas na interface

| Ação / marco | Resultado atual |
| --- | --- |
| Concluir tarefa | 10 XP |
| Prioridade Alta | +10 XP |
| Concluir após o prazo | +5 XP de retomada |
| A cada 100 XP | +1 nível; início no nível 1 |
| Primeira tarefa concluída | Insígnia Primeiro ritual |
| 10 tarefas concluídas | Insígnia Constância |
| 500 XP | Insígnia Mestre do foco |

Meta diária conta conclusões de hoje, independentemente do prazo, e não acrescenta XP. Insígnias não desbloqueiam funcionalidades. Não há penalidade por quebrar uma sequência de dias, nem recompensa separada por subtarefa. Reabrir, excluir ou desfazer recalcula pontos; arquivar mantém. Ocorrências puladas não contam. A fonte compartilhada `completionReward` mantém o cálculo e a explicação alinhados.

## Próximas melhorias propostas

1. **Bônus por pontualidade:** reavaliar o bônus por atraso para não premiar o adiamento; exige revisão do requisito original, que pede incentivo para tarefas atrasadas.
2. **Celebração discreta:** pequena transição ao subir de nível, com respeito à preferência de movimento reduzido. Sem sons obrigatórios.
3. **Acervo de conquistas durável:** separar recompensas históricas do status atual, com proteção contra ganho duplicado por reabertura. Hoje os pontos refletem tarefas atualmente concluídas.
4. **Personalização do selo:** permitir escolher emblemas cosméticos sem bloquear ferramentas de produtividade.

Esses quatro itens são propostas, não funcionalidades entregues nesta atualização.

## Verificação desta atualização

`npm run check` aprovado: tipagem e 82 testes. Exportação web concluída. A navegação no navegador confirmou o cartão da jornada e a expansão das regras e insígnias. Aparência final, escala de fontes e interação em Android ainda precisam de revisão no aparelho.

## Revisão transversal de telas e modais

Revisão de código da interface, com os seguintes ajustes aplicados:

- **Estrutura comum:** conteúdo dos modais limitado a 960 px, centralizado em telas largas; abas de ferramentas permanecem fora da área de rolagem.
- **Início e filtros:** títulos mais curtos, contagem incluindo filtros adicionais e opção de limpar datas individualmente.
- **Foco e preferências:** jornada concentrada na seção Foco; preferências agrupadas em Aparência, Ritmo e metas, Alertas e permissões. Horários noturnos aparecem no modo automático.
- **Histórico, metas e modelos:** tipos de sessão e períodos em português, explicação das barras de duração e orientação quando não há registros ou modelos.
- **Relatórios e planejamento:** seletor nativo de data no Android, validação de datas e informação sobre recursos indisponíveis no preview web. Google Tasks e exportação de imagem ficam em seções expansíveis.
- **Compartilhamento:** configuração de dependências e responsáveis para uma tarefa selecionada, evitando exibir simultaneamente todas as combinações. Orientação para listas e comentários vazios.
- **Arquivo:** busca por título.
- **Formulários e captura:** rótulos acessíveis, estados de seleção, cabeçalhos consistentes e bloqueio da interpretação de texto vazio. Datas opcionais de subtarefas podem ser limpas.
- **Indicadores:** anéis SVG proporcionais ao percentual; explicação explícita de que pontuação de prioridade não é XP.
- **Consistência:** superfícies de estados vazios e mensagens usam cores do tema.

### Oportunidades restantes

- Validar Agenda, Kanban, matriz, cartões e formulários em telas estreitas, com fonte ampliada e teclado aberto; conferir especialmente arraste, cabeçalhos e botões fixos.
- Avaliar busca em seletores extensos de tarefas, projetos e membros.
- Avaliar divisão do formulário de tarefa em etapas se testes com usuários apontarem dificuldade apesar das seções expansíveis.
- Revisar contraste e foco de teclado em todas as combinações de tema, além de leitura por TalkBack.

### Verificação da revisão transversal

`npm run check` aprovado (tipagem e 82 testes) e exportação web concluída em `grimorio-ui-review`. A página inicial carregou no navegador e apresentou a árvore de acessibilidade. A tentativa de clicar pelo navegador falhou com `UnknownVizError`; portanto, esta revisão não equivale a uma validação visual/interativa completa. Android e integrações reais permanecem pendentes de validação no aparelho.
