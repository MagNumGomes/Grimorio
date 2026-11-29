# Product Backlog — Grimório

Aplicativo Android de organização pessoal com identidade arcana, React Native/Expo, backend Node.js opcional e funcionamento local offline-first.

## Organização

- `US01`–`US27` são os IDs das histórias de usuário (correspondentes aos ranks de prioridade). `R01`–`R62` identificam os 62 requisitos funcionais da especificação original.
- Sprint 1: US01–US04, **32 pontos**. Sprint 2: US05–US18, **170 pontos**. Sprint 3: US19–US27, **80 pontos**. Total: **282 Story Points**.
- Todas as 27 histórias encontram-se **Implementadas** no código e verificadas pela suíte automatizada (`npm run check`, com 83 testes). Evidências técnicas e equivalências: [Análise de requisitos](ANALISE-REQUISITOS.md).

## Histórias e critérios resumidos

| US | Prioridade | Pontos | Escopo / critérios de aceite | Requisitos | Estado atual |
| --- | --- | ---: | --- | --- | --- |
| 01 | Alta | 8 | Criar, editar, listar e concluir tarefas; validar atributos, prazo, esforço e notas formatadas. | R01, R45 | Implementada |
| 02 | Alta | 8 | Subtarefas hierárquicas com status e prazos próprios; checklist refletido no status principal. | R02, R23 | Implementada |
| 03 | Alta | 8 | Alternar Lista/Kanban e mover tarefas entre estados por botões e por arraste (US27). | R06 | Implementada |
| 04 | Alta | 8 | Criar projetos, vincular uma tarefa a vários projetos, organizar pastas e exibir progresso com anéis SVG. | R11, R39, R56 | Implementada |
| 05 | Alta | 13 | Recorrência diária, semanal, mensal, anual ou por intervalo; próxima ocorrência pelo prazo; pular/reagendar sem alterar a série. | R03, R12, R47 | Implementada |
| 06 | Alta | 16 | CRUD offline, sincronização automática na reconexão e backup diário remoto criptografado com restauração. | R19, R46 | Implementada |
| 07 | Alta | 16 | Múltiplos alertas locais e push FCM, geofences GPS e sugestão inteligente de horário conforme agenda e histórico. | R07, R29, R49, R62 | Implementada |
| 08 | Alta | 10 | Ordenar por urgência, importância, esforço e contexto; considerar energia por tarefa, horário e histórico. | R04, R18 | Implementada |
| 09 | Média | 13 | Foco do dia com início de Pomodoro, tarefa em tela cheia, Foco Profundo (Não Perturbe/fixação de tela) e pausas 50/10. | R10, R33, R52, R59 | Implementada |
| 10 | Alta | 13 | Tags coloridas, matriz de Eisenhower, comentários cronológicos, busca full-text indexada e filtros de data com calendário. | R01, R27, R42, R48, R55, R58 | Implementada |
| 11 | Média | 16 | Histórico durável pesquisável, timers principal/paralelo, linha do tempo em barras, precisão e sugestões de duração pelo feedback. | R09, R34, R38, R44, R45, R51 | Implementada |
| 12 | Baixa | 3 | Salvar modelos de tarefas e instanciar com um toque, preservando hierarquia e reiniciando identidades/status. | R21 | Implementada |
| 13 | Média | 5 | Criar pastas, mover tarefas por arraste entre pastas e arquivar/restaurar tarefas e projetos. | R11, R20, R39 | Implementada |
| 14 | Baixa | 5 | Temas de cores, layouts, densidade de informação e modo noturno manual ou automático por horário. | R16, R40 | Implementada |
| 15 | Média | 13 | Meta diária de conclusão, XP/insígnias e desdobramento automático de metas anuais/semestrais em plano trimestral, mensal e diário. | R26, R41, R54 | Implementada |
| 16 | Média | 5 | Desfazer (undo) e refazer (redo) ações principais em pilha, incluindo conclusão, importação e exclusão. | R57 | Implementada |
| 17 | Média | 21 | Anexar documentos/imagens, gravar notas de voz, ditar tarefas e criar por linguagem natural com data/passos interpretados. | R05, R13, R22, R36 | Implementada |
| 18 | Média | 21 | Calendário diário/semanal/mensal; convites por código/link ou e-mail, permissões, edição colaborativa, comentários e histórico de autoria. | R08, R25, R31, R55 | Implementada |
| 19 | Média | 13 | Relatórios semanais/mensais em SVG com concluídas, tempo médio, categorias, prazos e análise automática de padrões de atraso com sugestões. | R15, R30, R56 | Implementada |
| 20 | Baixa | 5 | Widget Android na tela inicial para adicionar tarefa rápida com um único toque. | R17 | Implementada |
| 21 | Média | 13 | Importar tarefas em massa de CSV/texto com validação e sincronizar automática ou manualmente com Google Tasks. | R32, R37 | Implementada |
| 22 | Alta | 13 | Bloquear início por predecessoras, atualizar tarefas disponíveis e atribuir subtarefas a membros com notificações locais e push. | R14, R23, R24 | Implementada |
| 23 | Média | 13 | Gerar cronograma diário pela duração e agenda do dispositivo; evitar conflitos e sugerir o melhor dia em prazos flexíveis. | R28, R61, R62 | Implementada |
| 24 | Média | 10 | Prever carga de trabalho, ordenar prioridades relativas par a par ("A é mais importante que B") e sugerir delegação com base no histórico. | R35, R43, R53 | Implementada |
| 25 | Baixa | 3 | Gerar e compartilhar uma lista de tarefas como cartão de imagem PNG com status. | R50 | Implementada |
| 26 | Baixa | 5 | Apresentar tarefas e projetos em modo de apresentação (slides navegáveis). | R60 | Implementada |
| 27 | Alta | 5 | Mover cartões Kanban entre colunas por arrastar e soltar, persistindo status e mantendo ações acessíveis. | R06 | Implementada |

## Condições de verificação e homologação

1. **Testes automatizados (`npm run check`):** Validam tipagem estática (`tsc`), regras de domínio, persistência transacional, criptografia, servidor HTTP/colaboração e segurança das dependências.
2. **Homologação em dispositivo Android (`builds/grimorio-1.0.0-preview.apk`):** Exercita permissões nativas do sistema (microfone, arquivos, Não Perturbe, fixação de tela, GPS/geofences, leitura da agenda e widget na tela inicial) e integrações de rede (servidor HTTPS, FCM, SMTP e OAuth Google Tasks).

Tecnologias citadas na especificação e equivalências adotadas estão na [Análise de requisitos](ANALISE-REQUISITOS.md). Estrutura técnica: [Arquitetura](ARCHITECTURE.md).
