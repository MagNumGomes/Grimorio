## Análise de requisitos — Grimório

Os caminhos de serviços são relativos a `src/domain/services`; o repositório está em `src/infrastructure/repositories/taskRepository.ts`.

| Grupo / requisitos | Evidência atual | Limite ou pendência |
| --- | --- | --- |
| Tarefas e subtarefas — R01, R02, R23 | Modelo com `parentId`, status e prazo; formulário hierárquico; operações de checklist atualizam o status principal. | Validar os fluxos de hierarquia no aparelho. |
| Recorrência — R03, R12, R47 | `recurrence.ts`: âncora de prazo, exceções e geração idempotente. | Testes cobrem fim de mês e ano bissexto. |
| Priorização — R04, R18 | `prioritization.ts` e `productivity.ts`: pontuação, energia e histórico. | Heurísticas determinísticas; não há evidência de aprendizagem automática. |
| Organização — R11, R20, R21, R27, R39, R42, R56 | Projetos múltiplos, arquivo, modelos hierárquicos, tags, matriz, pastas e anéis em `HomeScreen`. Arraste entre pastas usa `PanResponder`. | Validar gesto no Android; relatórios completos continuam planejados. |
| Busca e comentários — R48, R55, R58 | `taskFiltering.ts`: índice em memória, comentários e inclusão opcional de arquivadas; filtros usam `DateTimeField`. | Busca pessoal não unifica a coleção de comentários das listas remotas. |
| Histórico e tempo — R09, R34, R38, R44, R45, R51 | `completionHistory` preserva conclusões; histórico pesquisável; sessões persistentes; sugestão de esforço por tempo real/dificuldade. | Sugestões são revisáveis; a linha do tempo usa barras simples. |
| Foco — R10, R33, R52, R59 | `ProductivityModal`: ativação com Pomodoro, tarefa única, pausas; `deepFocus.ts` e `plugins/native` integram Não Perturbe e fixação de tela. | Exige APK recompilado, permissões e homologação de ativação/restauração no Android. |
| Preferências e metas — R16, R26, R40, R41, R54, R57 | Temas, modo noturno, XP, meta diária, undo/redo e `generateGoalBreakdownPlan`/`breakdownGoal`. | Plano distribui ações genéricas editáveis; não interpreta semanticamente o objetivo. |
| Captura — R05, R13, R22, R36 | `CaptureModal`: criação direta ou revisão de proposta local; seletor nativo, anexos e gravação em `AttachmentFields`. | Testar microfone, seletor e transcrição reais; fala offline depende do dispositivo/modelo. |
| Calendário e colaboração — R08, R25, R31 | `TaskCalendar`, `sharingService`, `useSharedList` e `server/collaboration.mjs`. | Calendário mostra ocorrências criadas. Compartilhamento publica cópias; validar dois participantes e SMTP real. |
| Sincronização e backup — R19, R46 | Repositório offline, `syncService`, criptografia e servidor com revisões/backups. | Validar implantação, reconexão e restauração entre aparelhos. App encerrado não sincroniza continuamente. |
| Alertas e agenda — R07, R29, R49, R62 | `reminders.ts`: alertas locais/push, geofences e horários sem sobreposição. | Validar FCM, GPS, agenda e restrições de bateria/segundo plano. |

## Entregas ainda pendentes

| Requisitos | Falta implementar |
| --- | --- |
| R06 | Arraste entre colunas Kanban; movimentação por botões já existe. |
| R14, R24 | Dependências bloqueantes e atribuição de subtarefas com notificações individuais. |
| R15, R30 | Relatórios semanais/mensais e análise de causas de atraso. |
| R17 | Widget Android. |
| R28, R61 | Cronograma diário e janelas de prazo flexível. |
| R32, R37 | Integração com plataforma externa de tarefas e importação de CSV/texto. |
| R35, R43, R53 | Previsão de carga, delegação sugerida e prioridades relativas. |
| R50, R60 | Imagem compartilhável de lista e apresentação em slides. |

A tabela de histórias do backlog relaciona todos os R01–R62 às US atuais. A numeração histórica de US foi substituída pela correspondência US = rank.

## Tecnologias e equivalências

- React Native, Node.js e entrega Android estão alinhados. Web é preview de desenvolvimento.
- `date-fns`, `redux-persist`, Firebase Storage e serviços de transcrição são exemplos/alternativas no texto original. O código usa datas nativas, AsyncStorage, servidor próprio e reconhecimento do dispositivo.
- O seletor Android usa `@react-native-documents/picker`, sucessor de `react-native-document-picker`; web usa Expo. Registrar essa equivalência no aceite.
- Os requisitos citam `react-native-draggable-flatlist`, `react-native-svg`, `react-native-fs` e `react-native-view-shot`. As entregas correspondentes precisam verificar essas exigências; os anéis atuais e o arraste entre pastas usam componentes React Native.
- Push utiliza Expo Push Service com FCM no Android. A entrega real requer credenciais e teste.
