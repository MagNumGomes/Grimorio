![Banner do Grimório — organizador pessoal offline-first](assets/banner.svg)

# 📜 Grimório — Aplicativo para celular

> **Um espaço pessoal para planejar, acompanhar e concluir o que importa — dos afazeres do dia a objetivos maiores.**

O **Grimório** é um **aplicativo mobile de organização pessoal para celulares Android**, desenvolvido com React Native e Expo e instalável por APK. Reúne tarefas, checklists, projetos e diferentes formas de acompanhar o progresso em uma experiência com identidade visual arcana. Seu desenvolvimento busca equilibrar organização cotidiana, foco, autonomia e uma experiência simples de usar. A versão web serve como preview auxiliar de desenvolvimento.

---

## 📑 Índice

- [Visão do Produto](#-visão-do-produto)
- [O que está disponível](#-o-que-está-disponível)
- [Product Backlog](#-product-backlog)
- [Estrutura do Projeto e Arquitetura](#-estrutura-do-projeto-e-arquitetura)
- [Tecnologias Utilizadas](#-tecnologias-utilizadas)
- [Como Instalar, Executar, Usar e Testar o Projeto](#-como-instalar-executar-usar-e-testar-o-projeto)
- [Documentação](#-documentação)

---

## 🔮 Visão do Produto

O Grimório ajuda a transformar intenções em trabalho organizado: capturar uma tarefa, detalhar os próximos passos, definir quando e com que prioridade agir, acompanhar seu estado e relacioná-la a um objetivo maior. Lista, Quadro Kanban, Matriz de Eisenhower e Calendário atendem diferentes formas de visualizar o trabalho; projetos e pastas simples agrupam atividades; a visão do dia aproxima o planejamento da execução.

Além da gestão cotidiana, o produto integra relatórios de produtividade em SVG com análise automática de atrasos, widget Android de captura em um toque, dependências entre tarefas, planejamento diário integrado à agenda do dispositivo, previsão de carga com sugestões de delegação e exportação visual em slides ou imagem PNG.

## ✨ O que está disponível

Os recursos abaixo descrevem a implementação atual, cobrindo todas as 27 histórias do backlog (R01–R62):

- 📜 **Rituais (Tarefas):** Cadastro com título, descrição, categoria (*Estudos*, *Trabalho*, *Pessoal*, *Organização*, *Bem-estar*, *Grimório*, *Outros*), prioridade (*Baixa*, *Média*, *Alta*), prazo, horário e estimativa de esforço.
- ☑️ **Checklists Dinâmicos:** Subtarefas hierárquicas aninhadas com status e prazos próprios, contadores de progresso e atualização automática do status da tarefa principal.
- ⎇ **Quadro Kanban com Arraste:** Visualização dinâmica em três colunas (*A fazer*, *Em andamento*, *Concluído*), com contadores em tempo real, arraste pela alça (`⠿`) até o cabeçalho de destino, transições diretas nos cards e layout adaptativo (colunas no desktop/web e abas no mobile).
- 📁 **Projetos, Pastas e Painel de Progresso:** Tarefas vinculadas a múltiplos projetos, anéis SVG de progresso em tempo real por projeto e categoria, cores e sigilos; movimentação entre pastas por arraste.
- ⚖️ **Priorização, Energia & Ordenação Relativa:** Sugestão determinística por prazo, importância, esforço, contexto e nível de energia (inferido por horário e histórico), além de comparação direta par a par (*"Mais importante que…"*).
- ⛓️ **Dependências & Subtarefas em Equipe:** Definição de tarefas predecessoras com validação contra ciclos e bloqueio automático de início/conclusão; atribuição de subtarefas a membros em listas compartilhadas com avisos individuais e push FCM.
- ⌂ **Visão Hoje:** Resumo e filtro das tarefas com vencimento para o dia atual, incluindo seu estado de conclusão.
- 📦 **Arquivo de Rituais:** Arquive tarefas e projetos e use a tela de arquivo para restaurá-los ou excluí-los definitivamente.
- 🛡️ **Persistência & Resiliência:** Um documento local `AsyncStorage` (`@grimorio_state_v2`), operações serializadas, validação em runtime e migração de dados legados (`v1`). O documento local não é criptografado; a criptografia se aplica à sincronização e aos backups remotos.
- 🔁 **Rotinas & Exceções:** Recorrência diária, semanal, mensal, anual ou personalizada (a cada X dias) ancorada no último prazo; datas excluídas, reagendamento de ocorrência isolada e salto de ocorrências.
- ◷ **Foco, Tela Cheia e Histórico:** Modo Foco do Dia com Pomodoro integrado, pausas sugeridas (50/10 min), foco em tarefa única em tela cheia, Foco Profundo nativo Android (Não Perturbe + fixação de tela), atividades paralelas de fundo (ex.: podcast), histórico durável pesquisável, linha do tempo em barras, precisão de estimativas e feedback pós-conclusão.
- 🏷️ **Organização Ampliada & Planejamento Estratégico:** Notas formatadas, histórico cronológico de comentários, tags coloridas, busca full-text indexada, filtros por data de criação/vencimento com calendário, matriz de Eisenhower, modelos reutilizáveis em 1 toque e metas anuais/semestrais com desdobramento automático em plano trimestral, mensal e diário, além de XP, níveis e insígnias.
- 📊 **Relatórios, Planejamento Diário & Delegação:** Gráficos semanais/mensais em SVG (concluídas, tempo médio, categorias, pontualidade), diagnóstico automático de padrões de atraso com sugestões de melhoria, cronograma diário considerando prazos flexíveis e eventos do calendário nativo do dispositivo, previsão de carga e sugestões de delegação com inferência de contatos do histórico.
- 📥 **Importação, Google Tasks, Slides & Imagem:** Importação em massa atômica via CSV/texto, sincronização bidirecional automática e manual com Google Tasks, modo de apresentação em slides, geração de cartão visual em PNG (`react-native-view-shot`) e widget Android de adição rápida em 1 toque.
- 🎨 **Personalização & Modo Noturno:** Temas (*Arcano*, *Floresta*, *Oceano*), modo noturno manual ou automático por horário, densidade e layout inicial.
- ↶ **Desfazer/Refazer:** Até 20 ações locais persistidas em pilha, incluindo conclusão, importação em lote, recorrência e exclusões.
- ☁️ **Continuidade:** Servidor Node.js opcional para sincronização após reconexão, resolução de conflitos e backup diário criptografado. No Android, lembretes locais, múltiplos alertas push FCM, agenda, sugestões inteligentes de horário e geofences GPS. Consulte a [configuração do servidor](docs/ARCHITECTURE.md#servidor-opcional).
- 🎙️ **Captura, Voz e Anexos:** Imagens, PDF, planilhas, gravação de notas de voz, ditado em português e assistente em linguagem natural que interpreta datas/horários e sugere subtarefas.
- ▦ **Calendário e Colaboração:** Visões diária/semanal/mensal; listas compartilhadas por convite ou e-mail, permissões de visualização/edição, atualização em tempo real por long polling, comentários e histórico de quem fez o quê. Configuração e limites na [Arquitetura](docs/ARCHITECTURE.md).

---

## 🧭 Product Backlog

O backlog organiza a evolução do Grimório em três sprints. As estimativas são Story Points; os IDs das histórias correspondem aos ranks. Todas as histórias 1–27 possuem implementação no código e cobertura por testes automatizados, com integrações externas e gestos sujeitos a validação em dispositivo físico. Evidências e detalhes estão na [Análise de requisitos](docs/ANALISE-REQUISITOS.md).

| Rank | Prioridade | User Story | Estimativa | Sprint |
| :---: | :---: | :--- | :---: | :---: |
| 1 | Alta | Como usuário, desejo cadastrar, listar, editar e concluir tarefas com título, prazo e prioridade, para organizar minhas atividades. | 8 | 1 |
| 2 | Alta | Como usuário, desejo decompor tarefas em subtarefas hierárquicas com status e prazos próprios, para acompanhar os passos de atividades maiores. | 8 | 1 |
| 3 | Alta | Como usuário, desejo visualizar e mover tarefas entre etapas em um quadro Kanban, para acompanhar o andamento do meu trabalho. | 8 | 1 |
| 4 | Alta | Como usuário, desejo agrupar tarefas em projetos e pastas e acompanhar seu progresso, para organizar objetivos maiores. | 8 | 1 |
| 5 | Alta | Como usuário, desejo configurar tarefas recorrentes com periodicidades e exceções flexíveis, para automatizar atividades repetitivas sem perder controle das ocorrências. | 13 | 2 |
| 6 | Alta | Como usuário, desejo trabalhar offline e sincronizar e fazer backup criptografado dos meus dados com resolução de conflitos, para mantê-los disponíveis e protegidos. | 16 | 2 |
| 7 | Alta | Como usuário, desejo receber múltiplos lembretes e notificações contextuais, para agir no momento adequado e não esquecer atividades importantes. | 16 | 2 |
| 8 | Alta | Como usuário, desejo receber sugestões de prioridade que considerem urgência, esforço, energia e contexto, para escolher melhor a próxima tarefa. | 10 | 2 |
| 9 | Média | Como usuário, desejo usar modos de foco com cronômetro Pomodoro, pausas e acompanhamento de progresso, para manter a concentração. | 13 | 2 |
| 10 | Alta | Como usuário, desejo organizar tarefas com notas formatadas e tags, classificá-las por urgência e importância e pesquisar seus conteúdos, para localizar e priorizar atividades. | 13 | 2 |
| 11 | Média | Como usuário, desejo consultar meu histórico de tarefas e registrar tempo e dificuldade, para compreender hábitos e melhorar minhas estimativas. | 16 | 2 |
| 12 | Baixa | Como usuário, desejo criar e reutilizar modelos de tarefas, para iniciar atividades frequentes rapidamente. | 3 | 2 |
| 13 | Média | Como usuário, desejo mover tarefas entre pastas e arquivar ou restaurar itens, para manter a organização sem perder registros. | 5 | 2 |
| 14 | Baixa | Como usuário, desejo personalizar temas, layouts e densidade da interface, para adequá-la às minhas preferências. | 5 | 2 |
| 15 | Média | Como usuário, desejo definir metas diárias e de longo prazo e receber pontos e insígnias, para transformar objetivos em ações e acompanhar meu progresso. | 13 | 2 |
| 16 | Média | Como usuário, desejo desfazer e refazer ações importantes, para corrigir enganos sem perder trabalho. | 5 | 2 |
| 17 | Média | Como usuário, desejo anexar documentos e áudio, gravar notas de voz e criar tarefas por voz ou linguagem natural, para registrar informações com facilidade. | 21 | 2 |
| 18 | Média | Como usuário, desejo consultar tarefas em um calendário e compartilhá-las com permissões, para visualizar compromissos e colaborar quando necessário. | 21 | 2 |
| 19 | Média | Como usuário, desejo consultar relatórios de produtividade, progresso e atrasos, para compreender meus hábitos e identificar melhorias. | 13 | 3 |
| 20 | Baixa | Como usuário, desejo acessar e registrar tarefas por um widget Android, para capturar atividades rapidamente. | 5 | 3 |
| 21 | Média | Como usuário, desejo importar tarefas de CSV/texto e sincronizá-las com uma plataforma externa de tarefas, para integrar minhas ferramentas. | 13 | 3 |
| 22 | Alta | Como usuário, desejo definir dependências entre tarefas e atribuir subtarefas com notificações, para organizar trabalhos relacionados. | 13 | 3 |
| 23 | Média | Como usuário, desejo planejar meu dia considerando tarefas, agenda e prazos flexíveis, para evitar conflitos e distribuir o trabalho. | 13 | 3 |
| 24 | Média | Como usuário, desejo prever minha carga de trabalho, ordenar prioridades relativas e receber sugestões de delegação, para planejar de forma realista. | 10 | 3 |
| 25 | Baixa | Como usuário, desejo compartilhar uma lista de tarefas como imagem, para comunicar meu planejamento. | 3 | 3 |
| 26 | Baixa | Como usuário, desejo apresentar minhas tarefas em formato de slides, para conduzir reuniões de planejamento. | 5 | 3 |
| 27 | Alta | Como usuário, desejo mover cartões Kanban por arrastar e soltar, para atualizar o estado das tarefas diretamente no quadro. | 5 | 3 |

**Total estimado:** 282 Story Points em 27 histórias — Sprint 1: 32 pts; Sprint 2: 170 pts; Sprint 3: 80 pts. Todas as 27 histórias estão implementadas no repositório. O [Product Backlog detalhado](docs/PRODUCT-BACKLOG.md) contém critérios e estado de cada entrega.

---

## 🏗️ Estrutura do Projeto e Arquitetura

> 📐 *Para entender em detalhes as decisões arquiteturais e o formato do documento de armazenamento, leia o [Guia de Arquitetura](docs/ARCHITECTURE.md).*

---

## 🛠️ Tecnologias Utilizadas

| Camada | Tecnologia | Finalidade |
| :--- | :--- | :--- |
| **Ecossistema Mobile** | **Expo ~57.0.31** & **React Native 0.86.3** | Framework unificado e tooling para desenvolvimento mobile |
| **Execução Web** | **React 19** & **React Native Web** | Preview rápido e responsivo no navegador durante o desenvolvimento |
| **Linguagem** | **TypeScript ~6.0.3** | Tipagem estática para aplicação e testes |
| **Armazenamento** | **AsyncStorage ~2.2.0** | Persistência local offline-first |
| **Suíte de Testes** | **Node.js Test Runner** (`node:test`) | Execução de testes de unidade e integração sem dependências externas |
| **Design & Assets** | **Sharp** | Pipeline de conversão automatizada do `logo.svg` para ícones do Android |
| **Build Android** | **Gradle** & **Android SDK** (JDK 17) | Compilação do pacote nativo `.apk` via script PowerShell |

---

## 🚀 Como Instalar, Executar, Usar e Testar o Projeto

### 1. Pré-requisitos

- **Node.js 22.13+ (22 LTS) ou 24.3+ (24 LTS)**, compatível com o React Native e o runner de testes usado pelo projeto
- **npm** (incluso com o Node)
- *(Opcional para compilar o APK nativo)*: JDK 17 e Android Studio com Android SDK configurados.

### 2. Instalação

Clone o repositório e instale as dependências:

```bash
git clone https://github.com/MagNumGomes/Grimorio.git
cd Grimorio
npm ci
```

*(Opcional)* Para regenerar os ícones do aplicativo a partir do arquivo vetorial:

```bash
npm run icons
```

---

### 3. Como Executar

#### Opção A: No Emulador Android ou Dispositivo Físico

```bash
# Iniciar o servidor Metro do Expo
npm run start

# Compilar e instalar no emulador ou dispositivo Android conectado
npm run android
```

O reconhecimento de voz e os demais módulos nativos exigem um build próprio; use `npm run android`. Após alterações em plugins ou dependências nativas, execute `npm run android:prebuild` e recompile.

O Metro inicia em `localhost`. Para usar um celular por USB, habilite a depuração USB e execute `adb reverse tcp:8081 tcp:8081`. Para conectar pela mesma rede Wi-Fi, inicie com `npx expo start --lan`.

#### Opção B: Gerar o APK Instalável (Android)

```bash
npm run android:apk
```

O script PowerShell (Windows) gera os ícones adaptativos, cria o projeto Android e compila o pacote de release para ARM64 e x86_64:
```text
builds/grimorio-1.0.0-preview.apk
```

O APK de preview usa a configuração de assinatura local do projeto; não é um artefato de distribuição assinado para publicação.

Para instalar via cabo USB com depuração ativada:
```bash
adb install -r builds/grimorio-1.0.0-preview.apk
```

---

#### Preview auxiliar no navegador

`npm run web` abre o preview em `http://localhost:8081`. O aceite do produto é feito no Android.

### 4. Como Usar o Aplicativo

- **Criar Tarefas (Rituais):** Toque em `+ Nova tarefa` na barra inferior. Defina título, categoria, prioridade e prazo usando os seletores nativos. Expanda as seções para checklist, tempo, dependências, prioridade relativa, recorrência e anexos; salvar fica sempre no rodapé.
- **Checklists & Subtarefas:** Inclua itens e subitens aninhados no formulário, defina status e prazos próprios e expanda o checklist no card para marcá-los.
- **Quadro Kanban:** Em Tarefas, selecione `Quadro`. Arraste os cartões pela alça `⠿` até o cabeçalho da coluna de destino, ou use Iniciar/Concluir nos cards e `Mais` para outras transições, compartilhamento e arquivamento.
- **Projetos, Pastas e Metas:** Abra `Projetos` na navegação inferior para acompanhar anéis de progresso por projeto e categoria, criar pastas, arrastar tarefas entre pastas ou tocar em `+ Novo projeto`. Gerencie metas estratégicas na área `Foco`.
- **Foco Diário:** Use a aba `⌂ Hoje` para ver o resumo e as tarefas com prazo para o dia, concluídas ou não.
- **Sugestão de Prioridades:** A ordenação sugerida considera prazo, importância, esforço, energia, contexto e prioridade relativa. Ajuste sua energia/contexto em Preferências ou altere a ordenação pela barra.
- **Arquivo & Histórico:** Abra `Mais → Arquivo` para restaurar rituais antigos ou excluí-los em definitivo. O histórico durável e a precisão das estimativas ficam em `Foco → Histórico`.
- **Produtividade & Foco Profundo:** Abra `◷ Foco` para Foco do Dia com Pomodoro, tarefa em tela cheia, Foco Profundo (Não Perturbe + fixação de tela), atividades paralelas, modelos em 1 toque, metas estratégicas, temas e nuvem.
- **Relatórios, Planejamento, Importação e Apresentação:** Abra `Mais → Relatórios, planejamento, importação e apresentação` para consultar gráficos semanais/mensais e diagnóstico de atrasos, gerar cronogramas diários com a agenda e sugestões de delegação, importar CSV/texto, sincronizar com Google Tasks, apresentar slides ou exportar a lista como imagem PNG.
- **Captura, Widget e Colaboração:** Use `✦ Capturar` (ou o widget Android na tela inicial para adição em 1 toque) para criar tarefas por voz/linguagem natural; adicione arquivos/áudio no formulário. Abra `Agenda` para navegar pelos prazos e `Mais → Listas compartilhadas e convites` para colaborar e atribuir subtarefas à equipe. Configuração e limites na [Arquitetura](docs/ARCHITECTURE.md).

---

### 5. Como Verificar e Testar

```bash
# Tipagem e testes de domínio, persistência, servidor e segurança das dependências
npm run check

# Auditoria das dependências (falha em alertas altos ou críticos)
npm run audit

# Compatibilidade das dependências e configuração Expo
npx expo-doctor

# Gerar o bundle Android de produção
npx expo export --platform android --output-dir dist/android-check
```

Os testes automatizados não substituem a validação no celular: voz, notificações, GPS, agenda e integrações de nuvem/SMTP precisam ser exercitados com permissões e serviços configurados. Os testes do servidor iniciam instâncias locais temporárias, sem exigir um servidor de produção.

As correções de dependências, incluindo a revisão temporária fixada do `node-forge`, estão documentadas na seção [Rede, arquivos e segurança](docs/ARCHITECTURE.md#rede-arquivos-e-segurança).

---

## 📚 Documentação

Para conhecer a direção do produto e como a implementação atual está organizada:

- 📖 [**Manual do usuário**](docs/MANUAL-USUARIO.md) — Primeiros passos, instruções de uso e solução de problemas.
- 📋 [**Product Backlog**](docs/PRODUCT-BACKLOG.md) — Objetivos, prioridades, estado e escopo das histórias.
- 📱 [**Análise de requisitos**](docs/ANALISE-REQUISITOS.md) — Evidências de implementação, equivalências técnicas e validação.
- 🏛️ [**Guia de Arquitetura**](docs/ARCHITECTURE.md) — Organização da aplicação, domínios, persistência local e servidor.
- 🎨 [**Identidade Visual e UI Arcana**](docs/UI-ARCANA.md) — Vocabulário temático, regras de XP/insígnias e diretrizes visuais.
