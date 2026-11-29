# Manual do usuário — Grimório

**Plataforma:** Android · **Atualização:** 29/11/2026

O Grimório ajuda a organizar tarefas, projetos e metas, acompanhar o tempo e manter o foco. No aplicativo, uma tarefa também é chamada de **ritual**.

## Índice

1. [Primeiros passos](#1-primeiros-passos)
2. [Navegação e guia de palavras](#2-navegação-e-guia-de-palavras)
3. [Criar e acompanhar tarefas](#3-criar-e-acompanhar-tarefas)
4. [Organizar e encontrar tarefas](#4-organizar-e-encontrar-tarefas)
5. [Rotinas e lembretes](#5-rotinas-e-lembretes)
6. [Captura, voz, widget e anexos](#6-captura-voz-widget-e-anexos)
7. [Foco e registro de tempo](#7-foco-e-registro-de-tempo)
8. [Histórico, modelos, metas e jornada arcana](#8-histórico-modelos-metas-e-jornada-arcana)
9. [Relatórios, planejamento, importação e apresentação](#9-relatórios-planejamento-importação-e-apresentação)
10. [Personalização](#10-personalização)
11. [Sincronização e backup](#11-sincronização-e-backup)
12. [Listas compartilhadas e equipe](#12-listas-compartilhadas-e-equipe)
13. [Dúvidas e solução de problemas](#13-dúvidas-e-solução-de-problemas)

---

## 1. Primeiros passos

1. Obtenha o APK do Grimório (`builds/grimorio-1.0.0-preview.apk`) e abra-o no celular Android.
2. Se solicitado, autorize o Android a instalar aplicativos pela origem utilizada.
3. Conclua a instalação e abra **Grimório**.
4. Toque em **+ Nova tarefa**, preencha o título e salve.

Tarefas pessoais, projetos e registros locais funcionam integralmente offline, sem internet e sem configurar um servidor. Sincronização na nuvem, backup remoto, Google Tasks e colaboração exigem configuração adicional.

O aplicativo solicita acesso a microfone, arquivos, notificações, Não Perturbe, calendário ou localização conforme o recurso utilizado. Para gerar o APK a partir do código-fonte, consulte as [instruções no README](../README.md).

---

## 2. Navegação e guia de palavras

### Áreas principais

| Área | Para que serve |
| --- | --- |
| **Hoje (`⌂`)** | Consultar o resumo e as tarefas com prazo para hoje, incluindo as concluídas. |
| **Tarefas (`☷`)** | Consultar rituais e alternar entre **Lista**, **Quadro** (Kanban) e **Matriz** (Eisenhower). |
| **Agenda (`▦`)** | Consultar prazos nas visões diária, semanal e mensal e criar tarefas em um dia específico. |
| **Projetos (`◈`)** | Agrupar tarefas em projetos e pastas e acompanhar os anéis de progresso. |
| **Foco (`◷`)** | Acessar Foco do Dia, Pomodoro, tela cheia, Foco Profundo, Histórico, Modelos, Metas, Preferências e Nuvem. |
| **Capturar (`✦`)** | Criar tarefas rapidamente por texto em linguagem natural ou ditado por voz. |
| **Mais (`···`)** | Abrir o guia de palavras, relatórios/planejamento/importação/slides, listas compartilhadas, arquivo e desfazer/refazer. |

### Palavras do Grimório: guia rápido

Os nomes arcanos acompanham funções comuns. Você pode consultar **Mais → Guia de palavras e símbolos** a qualquer momento:

| Nome na interface | Significado |
| --- | --- |
| **Ritual** | Tarefa que você quer realizar. |
| **Capítulo** | Projeto que reúne tarefas. |
| **Sigilo** | Símbolo escolhido para identificar um projeto; o anel mostra seu progresso. |
| **Selo de conclusão** | Marca visual de tarefa concluída (`✓`); uma ocorrência pulada recebe rótulo próprio. |
| **Santuário** | Área de foco e cronômetros. Pomodoro é uma sessão com duração definida, seguida de pausa. |
| **Escriba** | Assistente local de captura por texto e voz, que prepara um rascunho com data e passos. |
| **Observatório** | Relatórios de produtividade e análise de atrasos com seus dados registrados. |
| **Crônicas** | Histórico de conclusões e Arquivo, em áreas separadas. Arquivar não significa concluir. |
| **Fórmula** | Modelo reutilizável que cria uma tarefa para hoje com passos reiniciados. |
| **Reserva de energia** | Comparação do esforço estimado com o tempo disponível, em minutos (planejamento de carga). |
| **Encadeamento** | Dependências: tarefas que precisam terminar antes que outras possam ser iniciadas. |
| **Pergaminho compartilhável** | Imagem PNG da lista de tarefas filtrada para compartilhar fora do aplicativo. |
| **XP / Insígnia** | Pontos de experiência / marca de progresso na sua jornada arcana. |

---

## 3. Criar e acompanhar tarefas

### Criar ou editar

1. Toque em **+ Nova tarefa**. Para editar uma tarefa existente, use a ação **Editar** do cartão.
2. Informe título, categoria, prioridade, prazo, horário e esforço estimado em minutos (o formulário sugere ajustes de tempo quando há histórico concluído naquela categoria/prioridade).
3. Expanda as seções do formulário para acrescentar descrição, subtarefas, dependências, prioridade relativa, organização, notas/tags, repetição/lembretes, metas e anexos.
4. Salve pelo botão no rodapé (**Criar ritual** ou **Salvar alterações**).

### Subtarefas, dependências, notas e comentários

- **Subtarefas aninhadas:** Crie subtarefas com prazos e status próprios (*A fazer*, *Fazendo*, *Concluído*) e aninhe uma subtarefa dentro de outra se necessário. Expanda o checklist no cartão para marcar os passos; o progresso do checklist reflete automaticamente no status da tarefa principal.
- **Dependências e planejamento:** Selecione quais rituais precisam ser concluídos antes de iniciar a tarefa atual, defina uma janela flexível (**Disponível a partir de**) e compare a importância diretamente com outras tarefas (**"Este ritual é mais importante que…"**).
- **Notas enriquecidas:** Em **Notas e tags**, registre notas com formatação básica: `**negrito**`, `*itálico*`, `` `código` ``, `# título` ou `- lista`.
- **Histórico de comentários:** Preencha o autor e o texto e toque em **+ Registrar comentário no histórico** para manter um registro cronológico de atualizações.

### Iniciar, concluir, arquivar e desfazer

- Use **Iniciar** para colocar uma tarefa em andamento e **Concluir** ao terminá-la. Tarefas com predecessoras pendentes ficam bloqueadas até a conclusão das dependências.
- Na conclusão, informe o **tempo real gasto** e a **dificuldade encontrada (1 a 5)**. Esse feedback refina automaticamente as estimativas futuras.
- Use **Arquivar** (no menu do cartão) para retirar uma tarefa da lista ativa sem perdê-la. Abra **Mais → Arquivo** para pesquisar, restaurar ou excluir itens arquivados definitivamente.
- Para corrigir uma ação recente (como excluir, concluir ou importar tarefas), abra **Mais → Desfazer** (ou **Refazer**). O aplicativo mantém uma pilha persistida de até 20 ações.

---

## 4. Organizar e encontrar tarefas

### Lista, Quadro Kanban e Matriz

- **Lista:** Consulte cartões detalhados e use a barra de filtros ou a ordenação (**✦ Sugestão Arcana**, **Prazo**, **Prioridade** ou **Esforço**).
- **Quadro (Kanban):** Acompanhe as colunas *A fazer*, *Em andamento* e *Concluído*. Arraste o cartão pela alça **`⠿ Arrastar`** e solte sobre o cabeçalho da coluna de destino, ou utilize os botões diretos do cartão.
- **Matriz (Eisenhower):** Visualize e priorize tarefas classificadas pelos atributos **Urgente** e **Importante** (*Fazer*, *Planejar*, *Delegar* e *Reavaliar*).

### Projetos, pastas e painel de progresso

1. Abra **Projetos** na barra inferior para visualizar o **Painel de Progresso** em tempo real, com anéis SVG mostrando o percentual concluído em cada projeto ativo e em cada categoria.
2. Toque em **+ Novo projeto** para criar um capítulo com nome, descrição, cor, sigilo e pasta.
3. Uma tarefa pode ser associada a um projeto principal e a múltiplos **Projetos adicionais** no formulário.
4. Na seção **Organizar por pastas**, crie novas pastas e arraste as tarefas (`⠿`) entre elas (ou toque na tarefa e depois na pasta de destino) para reorganizá-las.

### Pesquisa full-text, tags, filtros de data e agenda

- **Busca Full-Text:** Digite no campo de busca superior para pesquisar instantaneamente em títulos, descrições, notas formatadas, comentários e tags usando o índice local.
- **Tags coloridas:** Em **Notas e tags**, informe marcadores no formato `nome:#cor` separados por vírgula (ex.: `estudo:#778b72, urgente:#c08050`) e filtre por eles no painel **◈ Filtros**.
- **Filtros por data:** No modal **◈ Filtros**, filtre tarefas por intervalo de **data de criação** (*Criadas de / até*) ou **data de vencimento** (*Vencimento de / até*) usando seletores de calendário.
- **Agenda:** Na aba **Agenda**, alterne entre as visões de **Dia**, **Semana** e **Mês** e toque em qualquer dia para ver suas tarefas ou criar uma nova com aquela data.

---

## 5. Rotinas e lembretes

### Tarefas recorrentes e exceções

1. No formulário da tarefa, expanda **Repetição e lembretes**.
2. Em **Repetir**, escolha **Diária**, **Semanal**, **Mensal**, **Anual** ou **A cada X dias** (personalizada).
3. Configure o intervalo, a data limite opcional (**Repetir até**) e datas específicas a ignorar (**Pular datas** no formato `AAAA-MM-DD`).
4. Ao concluir uma tarefa recorrente, o sistema calcula automaticamente a próxima ocorrência com base no último prazo e na periodicidade configurada.
5. Para pular apenas a ocorrência atual sem afetar as demais, abra a edição da tarefa e toque em **Pular esta ocorrência**. Alterar o prazo de uma ocorrência reagenda somente aquela data.

### Múltiplos alertas, notificações inteligentes e localização (GPS)

1. Em **Foco → Preferências → Alertas e permissões**, toque em **Ativar notificações locais**.
2. Na tarefa, informe múltiplos alertas em minutos antes do prazo (ex.: `0, 60, 1440` para ser lembrado na hora, 1 hora antes e 1 dia antes).
3. Toque em **Sugerir alerta pela agenda e histórico** para que o aplicativo recomende um horário ideal sem conflito com os eventos do seu calendário e alinhado aos seus horários habituais de maior produtividade.
4. Para lembretes baseados em localização (geofencing), toque em **Lembrar ao chegar ao local atual (GPS)**, defina o nome do local e o raio em metros, e autorize **Geofences em segundo plano** em Preferências.

---

## 6. Captura, voz, widget e anexos

### Assistente em linguagem natural e voz

1. Toque em **✦ Capturar** na barra inferior.
2. Digite ou use **Ditar tarefa por voz (pt-BR)** para falar uma frase natural, como `"Apresentar relatório na sexta às 15h"`.
3. Toque em **Criar tarefa automaticamente com data e subtarefas** para que o assistente crie a tarefa imediatamente com a data calculada e sugestões de subtarefas, ou escolha **Interpretar e revisar passos** para ajustar os itens antes de salvar.

### Widget Android de tarefa rápida em 1 toque

- Na tela inicial do seu Android, pressione e segure um espaço vazio, abra **Widgets** e adicione **Capturar no Grimório** (`✦ Capturar no Grimório`).
- Ao tocar no widget, o Grimório adiciona imediatamente uma tarefa rápida para hoje com um único toque e exibe os detalhes para edição imediata caso queira complementar.

### Anexos de documentos, imagens e notas de voz

- No formulário da tarefa, expanda **Arquivos e notas de voz**.
- Toque em **Anexar imagem, PDF ou planilha** para escolher arquivos do armazenamento do dispositivo, ou toque em **Gravar nota de voz** para gravar um lembrete de áudio com o microfone e ouvi-lo diretamente na tarefa.

---

## 7. Foco e registro de tempo

1. Abra **◷ Foco** no topo da tela.
2. Toque em **✦ Ativar Foco do Dia e iniciar Pomodoro** para ocultar as demais abas e exibir apenas as tarefas mais importantes do dia com o cronômetro Pomodoro em execução.
3. Em qualquer tarefa, você pode iniciar um **Pomodoro** (duração definida), um **Cronômetro livre** ou abrir o **⛶ Modo tela cheia desta tarefa** (que oculta barras de status/navegação e distrações).
4. Caso o cronômetro automático esteja ativado em Preferências, mover uma tarefa para *Em andamento* inicia a contagem de tempo automaticamente.
5. Ao atingir **50 minutos contínuos de trabalho**, o sistema sugere uma **pausa de 10 minutos** e permite registrá-la.
6. Em **Atividade de fundo**, registre o tempo gasto em atividades paralelas (como ouvir um podcast enquanto trabalha) sem interromper o cronômetro da tarefa principal.

### Modo de Foco Profundo (Não Perturbe)

1. Na aba **Foco** ou no modo tela cheia, toque em **Modo de foco profundo (bloquear notificações e limitar interação)**.
2. Na primeira vez, autorize o acesso à política de **Não Perturbe** do Android e volte ao aplicativo.
3. Quando ativo, o foco profundo silencia notificações do dispositivo, bloqueia alertas internos e permite **Fixar o aplicativo na tela** do Android até você tocar em **Desbloquear foco profundo**.

---

## 8. Histórico, modelos, metas e jornada arcana

### Histórico, linha do tempo e precisão de estimativas

- Em **Foco → Histórico**, pesquise tarefas concluídas por texto e filtre por período de conclusão, categoria ou prioridade.
- Consulte a estatística de **Precisão das estimativas (%)**, compare o tempo estimado com o tempo real gasto e visualize a **Linha do tempo diária** com a alocação de tempo em barras horizontais.

### Modelos de tarefas em 1 toque

1. Ao editar uma tarefa existente, toque em **Salvar versão gravada como modelo** no final do formulário.
2. Abra **Foco → Modelos** e toque em **Criar tarefa a partir do modelo** para instanciar um novo ritual para hoje com um único toque e checklist reiniciado.

### Planejamento estratégico e metas

1. Abra **Foco → Metas**.
2. Defina uma meta **Anual**, **Semestral**, **Trimestral** ou **Mensal**, informando a quantidade de tarefas e o prazo.
3. Com o desdobramento automático ativo (ou tocando em **✦ Desdobrar automaticamente em plano trimestral, mensal e diário**), o sistema gera as metas trimestrais/mensais intermediárias e as tarefas diárias distribuídas ao longo do período.

### Sua jornada arcana: XP, níveis e insígnias

- Concluir uma tarefa rende **10 XP**, com **+10 XP** de bônus para prioridade *Alta* e **+5 XP** ao concluir uma tarefa que estava atrasada. A cada **100 XP**, você sobe um nível.
- As insígnias desbloqueáveis são **Primeiro ritual** (1 conclusão), **Constância · 10 rituais** (10 conclusões) e **Mestre do foco** (500 XP), acompanhadas da sua **Meta mínima diária** de conclusões. Detalhes visuais em [UI Arcana](UI-ARCANA.md).

---

## 9. Relatórios, planejamento, importação e apresentação

Acesse todas essas ferramentas em **Mais → Relatórios, planejamento, importação e apresentação**:

### Relatórios semanais/mensais e análise de atrasos

-Na aba **Relatórios**, alterne entre **Semana** e **Mês** para visualizar gráficos em SVG com total de tarefas concluídas, tempo médio de conclusão, anel de cumprimento de prazos (no prazo vs. com atraso) e barras de distribuição por categoria.
- Em **Análise de atrasos**, o sistema exibe os motivos registrados, **identifica automaticamente os padrões mais comuns de atraso** (como tarefas com muitas subtarefas, prioridade baixa adiada, esforço extenso/subestimado ou bloqueio por dependências) e apresenta **sugestões práticas de melhoria na gestão**.

### Planejamento diário, agenda, previsão de carga e delegação

1. Na aba **Planejamento**, defina a data de referência, o horizonte de dias e a janela diária de trabalho (hora inicial e final).
2. Toque em **Gerar cronograma com agenda do dispositivo** para ler os eventos do calendário nativo do Android e alocar automaticamente suas tarefas pendentes nos horários livres (respeitando durações estimadas, dependências, prioridades relativas e janelas de prazo flexível).
3. O painel calcula a **Previsão de carga de trabalho** e alerta caso os minutos necessários superem sua disponibilidade (**Excesso**).
4. Para reduzir a sobrecarga, os contatos são inferidos automaticamente do seu histórico de comentários e listas compartilhadas (ou podem ser informados no formato `nome;categoria;minutos`). Toque em **Sugerir delegação para reduzir excesso** para ver quais tarefas delegar e a qual contato.

### Importação em massa (CSV/texto) e Google Tasks

- **Importação CSV/Texto:** Na aba **Importar / Google**, escolha entre **CSV** ou **Texto (uma tarefa por linha)**, selecione um arquivo do dispositivo (ou cole o conteúdo), toque em **Validar e visualizar** e confirme em **Confirmar importação**. Exemplo de CSV:
  ```csv
  title,description,dueDate,dueTime,priority,category,estimatedMinutes
  Revisar relatório,Conferir os números,2026-12-10,17:00,Alta,Trabalho,45
  "Estudar, revisar e praticar",Capítulo 3,2026-12-11,,Média,Estudos,60
  ```
- **Google Tasks:** Expanda **Google Tasks**, informe o token OAuth com escopo `https://www.googleapis.com/auth/tasks` e o ID da lista (`@default`), mantenha a **Sincronização automática** ativada e toque em **Sincronizar e salvar configuração Google Tasks**.

### Modo de apresentação (slides) e compartilhamento em imagem PNG

- Na aba **Slides / imagem**, navegue pelos slides dos seus projetos ativos e tarefas filtradas usando **← Slide anterior** e **Próximo slide →** para conduzir reuniões de planejamento.
- Expanda **Imagem da lista filtrada** para visualizar o cartão estilizado com os rituais e seus status e toque em **Gerar e compartilhar PNG** para exportar e enviar a imagem.

---

## 10. Personalização

Em **Foco → Preferências**, personalize:
- **Tema de cores:** *Arcano*, *Floresta* ou *Oceano*.
- **Modo noturno:** *Desativado*, *Ativado* ou *Por horário* (ajustando hora de início e fim para ativação automática).
- **Densidade de informação:** *Confortável* ou *Compacta*.
- **Layout inicial:** *Lista*, *Kanban* ou *Matriz*.
- **Ritmo e metas:** Nível de energia atual (*Inferir por horário e histórico*, *Baixa*, *Média*, *Alta*), contexto atual, meta mínima diária, duração do foco/pausa e cronômetro automático.

---

## 11. Sincronização e backup

1. Abra **Foco → Nuvem**.
2. Informe a **URL HTTPS do servidor**, o **Token de acesso** (mínimo 32 caracteres) e a **Senha de criptografia** (mínimo 12 caracteres).
3. Toque em **Conectar e sincronizar**. O aplicativo sincroniza automaticamente ao reconectar à internet, ao voltar ao foco e durante o uso, mantendo um backup diário criptografado no servidor.
4. Para restaurar uma cópia anterior, toque em **Consultar backups diários** e selecione a data desejada. Conflitos entre edições simultâneas preservam ambas as versões para recuperação com 1 toque.

---

## 12. Listas compartilhadas e equipe

1. Após conectar seu servidor em **Nuvem**, abra **Mais → Listas compartilhadas e convites**.
2. Selecione as tarefas, informe o nome da lista e seu nome de autor e toque em **Criar lista com tarefas selecionadas**.
3. Para convidar familiares ou colegas de equipe, informe nome, e-mail opcional e a permissão (**Visualização** ou **Editar e concluir**) e gere o convite.
4. Para entrar em uma lista, cole o link ou código de convite em **Link de convite recebido** e toque em **Abrir convite**.
5. Em **Dependências e responsáveis**, atribua subtarefas da tarefa mestre a qualquer membro editor da equipe. O membro atribuído recebe aviso em tempo real na lista, notificação local e notificação push FCM (ao ativar **Ativar avisos de atribuição neste dispositivo**).
6. Acompanhe os comentários da equipe e o **Histórico de alterações** completo mostrando quem criou, editou ou concluiu cada item.

---

## 13. Dúvidas e solução de problemas

| Situação | O que fazer |
| --- | --- |
| Uma tarefa não aparece | Toque em **Limpar** na barra de filtros; confira a aba *Hoje*, a pasta selecionada e **Mais → Arquivo**. |
| Uma tarefa não pode ser iniciada ou concluída | Verifique em **Dependências e planejamento** se ela possui tarefas predecessoras ainda pendentes. |
| Como arrastar cartões no Quadro Kanban | Arraste pela barra superior do cartão (**`⠿ Arrastar [Título]`**) até o cabeçalho da coluna desejada (*A fazer*, *Em andamento* ou *Concluído*). |
| O ditado por voz não funciona | Verifique a permissão do microfone e a disponibilidade do reconhecimento de fala do Google no Android. |
| Um lembrete ou push não chega | Confira prazo futuro, permissão de notificações, registro do Project ID EAS em Preferências e conexão com o servidor. |
| O Não Perturbe não ativa no Foco Profundo | Toque em **Abrir API Não Perturbe do Android**, conceda a permissão ao Grimório nas configurações do sistema e tente novamente. |

Para consultar o mapeamento completo das histórias e requisitos técnicos, veja o [Product Backlog](PRODUCT-BACKLOG.md), a [Análise de requisitos](ANALISE-REQUISITOS.md) e a [Arquitetura](ARCHITECTURE.md).
