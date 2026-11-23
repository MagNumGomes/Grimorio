## Análise de requisitos — Grimório

Os caminhos de serviços são relativos a `src/domain/services`; o repositório está em `src/infrastructure/repositories/taskRepository.ts`.

| Grupo / requisitos | Evidência atual | Limite ou pendência |
| --- | --- | --- |
| Tarefas e subtarefas — R01, R02, R23 | Modelo com `parentId`, status e prazo; formulário hierárquico; operações de checklist atualizam o status principal. | Validar os fluxos de hierarquia no aparelho. |
| Recorrência — R03, R12, R47 | `recurrence.ts`: âncora de prazo, exceções e geração idempotente. | Testes cobrem fim de mês e ano bissexto. |
| Priorização — R04, R18 | `prioritization.ts` e `productivity.ts`: pontuação, energia e histórico. | Heurísticas determinísticas; não há evidência de aprendizagem automática. |
| Organização — R11, R20, R21, R27, R39, R42, R56 | Projetos múltiplos, arquivo, modelos hierárquicos, tags, matriz, pastas e anéis em `HomeScreen`; relatórios em `InsightsModal`. Arraste entre pastas usa `PanResponder`. | Validar gesto e relatórios no Android. |
| Busca e comentários — R48, R55, R58 | `taskFiltering.ts`: índice em memória, comentários e inclusão opcional de arquivadas; filtros usam `DateTimeField`. | Busca pessoal não unifica a coleção de comentários das listas remotas. |
| Histórico e tempo — R09, R34, R38, R44, R45, R51 | `completionHistory` preserva conclusões; histórico pesquisável; sessões persistentes; sugestão de esforço por tempo real/dificuldade. | Sugestões são revisáveis; a linha do tempo usa barras simples. |
| Foco — R10, R33, R52, R59 | `ProductivityModal`: ativação com Pomodoro, tarefa única, pausas; `deepFocus.ts` e `plugins/native` integram Não Perturbe e fixação de tela. | Exige APK recompilado, permissões e homologação de ativação/restauração no Android. |
| Preferências e metas — R16, R26, R40, R41, R54, R57 | Temas, modo noturno, XP, meta diária, undo/redo e `generateGoalBreakdownPlan`/`breakdownGoal`. | Plano distribui ações genéricas editáveis; não interpreta semanticamente o objetivo. |
| Captura — R05, R13, R22, R36 | `CaptureModal`: criação direta ou revisão de proposta local; seletor nativo, anexos e gravação em `AttachmentFields`. | Testar microfone, seletor e transcrição reais; fala offline depende do dispositivo/modelo. |
| Calendário e colaboração — R08, R25, R31 | `TaskCalendar`, `sharingService`, `useSharedList` e `server/collaboration.mjs`. | Calendário mostra ocorrências criadas. Compartilhamento publica cópias; validar dois participantes e SMTP real. |
| Sincronização e backup — R19, R46 | Repositório offline, `syncService`, criptografia e servidor com revisões/backups. | Validar implantação, reconexão e restauração entre aparelhos. App encerrado não sincroniza continuamente. |
| Alertas e agenda — R07, R29, R49, R62 | `reminders.ts`: alertas locais/push, geofences e horários sem sobreposição. | Validar FCM, GPS, agenda e restrições de bateria/segundo plano. |

## Sprint 3 — evidências e pendências de aceite

| Requisitos | Implementação / limite |
| --- | --- |
| R06 | `KanbanBoard`: alças e destinos por status; validar gesto Android. |
| R14, R24 | `dependencies`, repositório e servidor: bloqueio/ciclos, responsáveis e avisos individuais; push com app encerrado pendente. |
| R15, R30 | `reports` e `InsightsModal`: semana/mês, categorias, tempos, pontualidade e motivos declarados. |
| R17 | `withCaptureWidget.cjs`: widget com deep link de captura; validar aparelho. |
| R28, R61 | `scheduling` e `planningCalendar`: cronograma, predecessoras, intervalos ocupados e início flexível. |
| R32, R37 | `taskImport`: CSV/texto atômico. `googleTasks`: API bidirecional manual; login OAuth integrado e homologação pendentes. |
| R35, R43, R53 | `scheduling` e `prioritization`: carga, disponibilidade e contatos informados, prioridade relativa. |
| R50, R60 | `InsightsModal`: PNG paginado Android e slides; validar compartilhamento nativo. |

Fluxos, evidências automatizadas e limites completos em [SPRINT-3.md](SPRINT-3.md).

A tabela de histórias do backlog relaciona todos os R01–R62 às US atuais. A numeração histórica de US foi substituída pela correspondência US = rank.

## Tecnologias e equivalências

- React Native, Node.js e entrega Android estão alinhados. Web é preview de desenvolvimento.
- `date-fns`, `redux-persist`, Firebase Storage e serviços de transcrição são exemplos/alternativas no texto original. O código usa datas nativas, AsyncStorage, servidor próprio e reconhecimento do dispositivo.
- O seletor Android usa `@react-native-documents/picker`, sucessor de `react-native-document-picker`; web usa Expo. Registrar essa equivalência no aceite.
- Os relatórios usam `react-native-svg`; imagens usam `react-native-view-shot` e Expo Sharing/FileSystem. O arraste Kanban/pastas usa `PanResponder` em lugar de `react-native-draggable-flatlist`; essa equivalência precisa de aceite.
- Push utiliza Expo Push Service com FCM no Android. A entrega real requer credenciais e teste.
