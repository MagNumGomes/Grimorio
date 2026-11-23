# Product Backlog — Grimório

Aplicativo Android de organização pessoal com identidade arcana, React Native/Expo, backend Node.js opcional e funcionamento local offline.

## Organização

- `US01`–`US27` são os IDs atuais; correspondem aos ranks. `R01`–`R62` identificam os requisitos na ordem da especificação original.
- Sprint 1: US01–US04, **32 pontos**. Sprint 2: US05–US18, **170 pontos**. Sprint 3: US19–US27, **80 pontos**. Total: **282 pontos estimados**.
- **Implementada:** comportamento principal presente no código. **Parcial:** há critérios por completar. **Validar:** depende de configuração ou homologação externa. **Planejada:** entrega ainda pendente.
- Estimativas e associação a uma sprint não representam aceite. Evidências e limites: [Análise de requisitos](ANALISE-REQUISITOS.md).

## Histórias e critérios resumidos

Cada item expressa uma necessidade do usuário e o resultado esperado para seu aceite.

| US | Prioridade | Pontos | Escopo / critérios de aceite | Requisitos | Estado atual |
| --- | --- | ---: | --- | --- | --- |
| 01 | Alta | 8 | Criar, editar, listar e concluir tarefas; validar atributos, prazo, esforço e notas formatadas. | R01, R45 | Implementada |
| 02 | Alta | 8 | Subtarefas hierárquicas com status e prazos próprios; checklist refletido no status principal. | R02, R23 | Implementada; validar interface hierárquica |
| 03 | Alta | 8 | Alternar Lista/Kanban e mover tarefas entre estados; arraste complementado pela US27. | R06 | Parcial: movimentação por botões |
| 04 | Alta | 8 | Criar projetos, vincular uma tarefa a vários projetos, organizar pastas e exibir progresso com anéis. | R11, R39, R56 | Implementada; arraste em US13 |
| 05 | Alta | 13 | Recorrência diária, semanal, mensal, anual ou por intervalo; próxima ocorrência pelo prazo; pular/reagendar sem alterar a série. | R03, R12, R47 | Implementada |
| 06 | Alta | 16 | CRUD offline, sincronização na reconexão e backup diário remoto criptografado com restauração. | R19, R46 | Validar entre dispositivos e servidor |
| 07 | Alta | 16 | Múltiplos alertas FCM, geofences e sugestão de horário conforme agenda e histórico. | R07, R29, R49, R62 | Validar Android, FCM e agenda |
| 08 | Alta | 10 | Ordenar por urgência, importância, esforço e contexto; considerar energia por tarefa, horário e histórico. | R04, R18 | Implementada por regras determinísticas |
| 09 | Média | 13 | Foco do dia com início de Pomodoro, tarefa em tela cheia, Não Perturbe/restrição de interação e pausas 50/10. | R10, R33, R52, R59 | Implementada; validar módulo nativo e permissões |
| 10 | Alta | 13 | Tags, matriz, comentários cronológicos, busca indexada e filtros de data com calendário. | R01, R27, R42, R48, R55, R58 | Parcial: busca pessoal não unifica comentários remotos |
| 11 | Média | 16 | Histórico durável pesquisável, timers principal/paralelo, linha do tempo, precisão e sugestões de duração pelo feedback. | R09, R34, R38, R44, R45, R51 | Implementada |
| 12 | Baixa | 3 | Salvar modelos e instanciar com um toque, preservando hierarquia e reiniciando identidades/status. | R21 | Implementada |
| 13 | Média | 5 | Criar pastas, mover tarefas por arraste e arquivar/restaurar tarefas e projetos. | R11, R20, R39 | Implementada; validar gesto no Android |
| 14 | Baixa | 5 | Temas, layouts, densidade e modo noturno manual ou por horário. | R16, R40 | Implementada |
| 15 | Média | 13 | Meta diária, XP/insígnias e geração de metas intermediárias e tarefas a partir de objetivo estratégico. | R26, R41, R54 | Implementada com plano determinístico editável |
| 16 | Média | 5 | Desfazer/refazer ações principais, incluindo conclusão e exclusão, com persistência consistente. | R57 | Implementada |
| 17 | Média | 21 | Anexar documentos, gravar áudio, ditar tarefas e criar por texto com data/passos interpretados. | R05, R13, R22, R36 | Implementada; validar arquivos, microfone e fala |
| 18 | Média | 21 | Calendário diário/semanal/mensal; convites, permissões, edição, conclusão, comentários e autoria em listas compartilhadas. | R08, R25, R31, R55 | Calendário implementado; validar colaboração/SMTP |
| 19 | Média | 13 | Relatórios semanais/mensais com concluídas, tempo médio, categorias, prazos, anéis e análise de atrasos. | R15, R30, R56 | Implementada; motivos declarados pelo usuário |
| 20 | Baixa | 5 | Widget Android para captura rápida pela tela inicial. | R17 | Implementada; validar instalação e captura no aparelho |
| 21 | Média | 13 | Importar CSV/texto com validação e sincronizar com Google Tasks ou serviço equivalente. | R32, R37 | Parcial: importação e sincronização manual; login OAuth integrado pendente |
| 22 | Alta | 13 | Bloquear início por predecessoras, liberar tarefas e atribuir subtarefas a membros com notificações. | R14, R23, R24 | Parcial: regras e avisos individuais; push de atribuições com app encerrado pendente |
| 23 | Média | 13 | Gerar cronograma pela duração e agenda; evitar conflitos e escolher dias dentro de prazos flexíveis. | R28, R61, R62 | Implementada; validar agenda Android |
| 24 | Média | 10 | Comparar carga com disponibilidade, ordenar prioridades relativas e sugerir delegação/contatos. | R35, R43, R53 | Implementada com disponibilidade e contatos informados |
| 25 | Baixa | 3 | Gerar e compartilhar imagem legível de tarefas e status. | R50 | Implementada; validar PNG e compartilhamento Android |
| 26 | Baixa | 5 | Apresentar tarefas e projetos em slides navegáveis. | R60 | Implementada |
| 27 | Alta | 5 | Arrastar cartões entre colunas Kanban, persistindo status e mantendo ações acessíveis. | R06 | Implementada com PanResponder; validar gesto Android |

## Condições de aceite

Detalhes da implementação, acesso às telas e pendências da Sprint 3: [SPRINT-3.md](SPRINT-3.md).

1. Validar regras e persistência por testes; exercitar os fluxos de interface no Android.
2. Para integrações, comprovar permissões, falhas, reconexão e comportamento em segundo plano nos serviços reais.
3. Preservar os critérios originais: equivalências de bibliotecas e mudanças de comportamento precisam ser registradas e aceitas.
4. Priorizar pendências da implementação atual e dependências/responsáveis antes das funcionalidades avançadas.

Tecnologias citadas na especificação e alternativas adotadas estão na [Análise de requisitos](ANALISE-REQUISITOS.md). Estrutura técnica: [Arquitetura](ARCHITECTURE.md).
