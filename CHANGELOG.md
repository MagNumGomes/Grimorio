# Changelog — Grimório

Todas as mudanças relevantes deste projeto são documentadas neste arquivo.
O formato baseia-se em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/), e o projeto adota [Versionamento Semântico](https://semver.org/lang/pt-BR/).

---

## [1.0.0] - 2026-11-29

### Adicionado (Sprint 3 & Identidade Visual Arcana — US19 a US27)
- **Relatórios e Análise Inteligente de Atrasos (R15, R30):** Painel semanal e mensal com gráficos em `react-native-svg` (concluídas, tempo médio, categorias e pontualidade), motivos declarados, diagnóstico automático de padrões estruturais de atraso (muitas subtarefas, prioridade baixa, esforço extenso/subestimado, dependências) e sugestões de melhoria na gestão.
- **Planejamento Diário, Agenda, Carga e Delegação (R28, R35, R43, R61, R62):** Geração de cronogramas considerando durações estimadas, dependências, janelas de prazo flexível (`earliestDate`–`dueDate`) e intervalos ocupados do calendário nativo do dispositivo (`expo-calendar`), com alerta de excesso de carga e sugestão de delegação com inferência automática de contatos do histórico (`inferContactsFromHistory`).
- **Dependências e Atribuição de Subtarefas em Equipe (R14, R24):** Grafo de predecessoras com bloqueio contra ciclos e início/conclusão prematuros; atribuição de subtarefas a membros em listas compartilhadas com avisos individuais em tempo real, notificações locais e envio de push FCM em segundo plano (`POST /shares/:id/push`).
- **Prioridades Relativas Par a Par (R53):** Comparação direta entre tarefas (*"Este ritual é mais importante que…"* via `rankAboveTask`/`rankBelowTask`) integrada à ordenação sugerida e ao planejador.
- **Importação em Massa e Google Tasks (R32, R37):** Importação atômica de arquivos CSV e listas de texto com revisão prévia e suporte a desfazer (undo) em uma ação; sincronização bidirecional manual e automática com a API Google Tasks com suporte a ETag e preservação de conflitos.
- **Widget Android de 1 Toque (R17):** Config plugin (`withCaptureWidget.cjs` e `CaptureWidgetProvider.kt`) para adicionar tarefa rápida diretamente pela tela inicial do Android em um único toque (`grimorio://capture?quick=1`).
- **Quadro Kanban com Arraste (R06):** Movimentação de cartões entre as colunas *A fazer*, *Em andamento* e *Concluído* por gesto de arraste (`PanResponder`) pela alça `⠿`, preservando botões acessíveis.
- **Modo de Apresentação e Imagem Compartilhável (R50, R60):** Navegação de projetos e tarefas em formato de slides para reuniões e exportação/compartilhamento da lista filtrada como cartão de imagem PNG (`react-native-view-shot` + `expo-sharing`).
- **Identidade Visual e Vocabulário Arcano:** Guia integrado de palavras e símbolos (`ArcaneLanguage.tsx`), ornamentos vetoriais (`ArcaneSigil.tsx`), mostrador circular de foco (`FocusDial.tsx`) e painel visual da jornada arcana (`ArcaneJourney.tsx`).
- **Qualidade, Segurança e CI:** Pipeline do GitHub Actions (`.github/workflows/ci.yml`), padronização `.gitattributes`, endurecimento do `.gitignore` e suíte completa com 83 testes automatizados (`npm run check`).

---

## [0.2.0] - 2026-11-09

### Adicionado (Sprint 2 — US05 a US18)
- **Recorrência Flexível e Exceções (R03, R12, R47):** Periodicidades diária, semanal, mensal, anual e personalizada (a cada X dias) ancoradas no último prazo, com datas excluídas, salto de ocorrência e reagendamento isolado.
- **Sincronização Offline-First e Backup Criptografado (R19, R46):** Backend Node.js (`server/server.mjs`) com criptografia cliente `AES-GCM`/`PBKDF2`, resolução determinística de conflitos com preservação de versões e backups diários automáticos.
- **Múltiplos Lembretes, Push FCM, Sugestão de Horário e Geofencing GPS (R07, R29, R49, R62):** Alertas locais e push via Expo/Firebase Cloud Messaging, sugestão inteligente de horário pela agenda e histórico, e lembretes por localização em segundo plano (`expo-location` + `expo-task-manager`).
- **Energia, Foco do Dia, Tela Cheia e Foco Profundo Nativo (R10, R18, R33, R52, R59):** Inferência de nível de energia por horário e histórico, cronômetro Pomodoro integrado, pausas sugeridas (50/10 min), modo tela cheia e módulo nativo Kotlin (`DeepFocusModule.kt`) para Não Perturbe e fixação de tela no Android.
- **Histórico Durável, Feedback de Conclusão, Linha do Tempo e Atividade Paralela (R09, R34, R38, R44, R45, R51):** Registro permanente em `completionHistory`, cálculo de precisão de estimativas (%), refinamento de duração pelo feedback pós-conclusão, barras horizontais de alocação diária e cronômetro paralelo de fundo.
- **Organização Ampliada, Metas Estratégicas e Gamificação (R01, R16, R20, R21, R26, R27, R39, R40, R41, R42, R48, R54, R55, R57, R58):** Notas enriquecidas em Markdown, histórico de comentários, tags coloridas, Matriz de Eisenhower, busca full-text indexada, filtros por data de criação/vencimento, modelos em 1 toque, pastas com arraste, desdobramento automático de metas anuais/semestrais em plano trimestral/mensal/diário, XP/níveis/insígnias, temas/modo noturno por horário e pilha de Undo/Redo.
- **Captura por Voz, Linguagem Natural, Anexos, Calendário e Colaboração (R05, R08, R13, R22, R25, R31, R36):** Assistente local em português que extrai datas e sugere subtarefas, ditado por voz (`expo-speech-recognition`), anexos de imagens/PDF/planilhas e notas de voz (`expo-audio`), calendário diário/semanal/mensal e listas compartilhadas em tempo real (`server/collaboration.mjs`) com convites por link ou e-mail SMTP.

---

## [0.1.0] - 2026-10-16

### Adicionado (Sprint 1 — US01 a US04)
- **Gestão de Tarefas / Rituais (R01):** CRUD completo com título, descrição, prazo, horário, prioridade, categoria e esforço estimado.
- **Subtarefas e Checklists Hierárquicos (R02, R23):** Decomposição de tarefas em subtarefas aninhadas com prazos e status próprios refletidos no status da tarefa principal.
- **Quadro Kanban e Lista (R06):** Visualização em lista e em colunas Kanban (*A fazer*, *Em andamento*, *Concluído*).
- **Projetos, Pastas e Priorização (R04, R11, R56):** Agrupamento em projetos com anéis de progresso e algoritmo determinístico de sugestão de prioridade (`prioritization.ts`) com persistência local segura em `AsyncStorage`.
