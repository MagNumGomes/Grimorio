![Banner do Grimório — organizador pessoal offline-first](assets/banner.svg)

# 📖 Grimório — Aplicativo para celular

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

O Grimório ajuda a transformar intenções em trabalho organizado: capturar uma tarefa, detalhar os próximos passos, definir quando e com que prioridade agir, acompanhar seu estado e relacioná-la a um objetivo maior. Lista e Kanban atendem diferentes formas de visualizar o trabalho; projetos e pastas simples agrupam atividades; a visão do dia aproxima o planejamento da execução.

A direção do produto é ampliar esse fluxo com apoio a rotinas recorrentes, foco, notificações, consulta de progresso e portabilidade dos dados. O backlog separa o que já está implementado do que continua planejado, sem apresentar intenções futuras como recursos disponíveis.

## ✨ O que está disponível

Os recursos abaixo descrevem a implementação atual, sem depender da divisão do trabalho em sprints:

- 📜 **Rituais (Tarefas):** Cadastro com título, descrição, categoria (*Estudos*, *Trabalho*, *Pessoal*, *Organização*, *Bem-estar*, *Grimório*, *Outros*), prioridade (*Baixa*, *Média*, *Alta*), prazo e estimativa de esforço.
- ☑️ **Checklists Dinâmicos:** Subtarefas em lista expansível por tarefa, com contadores de progresso imediatos e marcação individual.
- ⎇ **Quadro Kanban:** Visualização dinâmica em três colunas (*A Fazer*, *Em Andamento*, *Concluído*), com contadores em tempo real, transições diretas nos cards e layout adaptativo (colunas no desktop/web e abas no mobile).
- 📁 **Projetos e Pastas:** Agrupamento de tarefas por projeto e nome de pasta, com barra de progresso, cores e símbolos. Pastas são agrupamentos simples, não hierárquicos.
- ⚖️ **Priorização & Ordenação:** Sugestão determinística por prazo, importância, esforço, energia e contexto; também é possível ordenar por prazo, prioridade ou esforço.
- ⌂ **Visão Hoje:** Resumo e filtro das tarefas com vencimento para o dia atual, incluindo seu estado de conclusão.
- 📦 **Arquivo de Rituais:** Arquive tarefas pelos cards e use a tela de arquivo para restaurá-las ou excluí-las definitivamente.
- 🛡️ **Persistência & Resiliência:** Um documento local `AsyncStorage` (`@grimorio_state_v2`), operações serializadas, validação em runtime e migração de dados legados (`v1`). O documento local não é criptografado; a criptografia se aplica à sincronização e aos backups remotos.
- 🔁 **Rotinas:** Recorrência diária, semanal, mensal, anual ou por intervalo; exceções, reagendamento e salto de ocorrências.
- ◷ **Foco e histórico:** Pomodoro, pausas, cronômetros persistentes, atividade paralela, tempo real, dificuldade, XP e insígnias.
- 🏷️ **Organização ampliada:** Notas formatadas, tags coloridas, busca local, filtros por datas, matriz de Eisenhower, modelos, múltiplos projetos e metas hierárquicas.
- 🎨 **Personalização:** Temas, modo noturno por horário, densidade e layout; sugestões sensíveis a energia e contexto.
- ↶ **Desfazer/refazer:** Até 20 ações locais persistidas, incluindo conclusão, recorrência e exclusões.
- ☁️ **Continuidade:** Servidor Node.js opcional para sincronização após reconexão, resolução de conflitos e backup diário criptografado. No Android, lembretes locais, push, agenda e geofences mediante configuração e permissões. Consulte [Sprint 2: uso e configuração](docs/SPRINT-2.md).
- 🎙️ **Captura e anexos:** Imagens, PDF, planilhas, notas de voz, ditado em português e interpretação local de datas com sugestões de passos revisáveis.
- ▦ **Calendário e colaboração:** Visões diária/semanal/mensal; listas compartilhadas por convite ou e-mail, permissões, conclusão por participantes, atualizações em tempo real, comentários e histórico. Consulte [US10 e US11 da Sprint 3](docs/SPRINT-3.md).

---

## 🧭 Product Backlog

O backlog organiza a evolução do Grimório em três sprints. As estimativas são Story Points iniciais. A Sprint 2 e as duas primeiras histórias da Sprint 3 possuem implementação. Requisitos de implantação e limites de validação estão em [Sprint 2](docs/SPRINT-2.md) e [Sprint 3 — US10/US11](docs/SPRINT-3.md).

| Rank | Prioridade | User Story | Estimativa | Sprint |
| :---: | :---: | :--- | :---: | :---: |
| 1 | Alta | Como usuário, desejo cadastrar, listar, editar e concluir tarefas com título, prazo e prioridade, para organizar minhas atividades. | 8 | 1 |
| 2 | Alta | Como usuário, desejo decompor tarefas em itens de checklist que possam ser concluídos individualmente, para acompanhar os passos de atividades maiores. | 5 | 1 |
| 3 | Alta | Como usuário, desejo visualizar e mover tarefas entre etapas em um quadro Kanban, para acompanhar o andamento do meu trabalho. | 8 | 1 |
| 4 | Alta | Como usuário, desejo agrupar tarefas em projetos e pastas e acompanhar seu progresso, para organizar objetivos maiores. | 5 | 1 |
| 5 | Alta | Como usuário, desejo configurar tarefas recorrentes com periodicidades e exceções flexíveis, para automatizar atividades repetitivas sem perder controle das ocorrências. | 13 | 2 |
| 6 | Alta | Como usuário, desejo trabalhar offline e sincronizar e fazer backup criptografado dos meus dados com resolução de conflitos, para mantê-los disponíveis e protegidos. | 16 | 2 |
| 7 | Alta | Como usuário, desejo receber múltiplos lembretes e notificações contextuais, para agir no momento adequado e não esquecer atividades importantes. | 16 | 2 |
| 8 | Média | Como usuário, desejo receber sugestões de prioridade que considerem urgência, esforço, energia e contexto, para escolher melhor a próxima tarefa. | 10 | 2 |
| 9 | Média | Como usuário, desejo usar modos de foco com cronômetro Pomodoro, pausas e acompanhamento de progresso, para manter a concentração. | 13 | 2 |
| 10 | Alta | Como usuário, desejo organizar tarefas com notas formatadas e tags, classificá-las por urgência e importância e pesquisar seus conteúdos, para localizar e priorizar atividades. | 8 | 2 |
| 11 | Média | Como usuário, desejo consultar meu histórico de tarefas e registrar tempo e dificuldade, para compreender hábitos e melhorar minhas estimativas. | 13 | 2 |
| 12 | Baixa | Como usuário, desejo criar e reutilizar modelos de tarefas, para iniciar atividades frequentes rapidamente. | 3 | 2 |
| 13 | Média | Como usuário, desejo mover tarefas entre pastas e arquivar ou restaurar itens, para manter a organização sem perder registros. | 5 | 2 |
| 14 | Baixa | Como usuário, desejo personalizar temas, layouts e densidade da interface, para adequá-la às minhas preferências. | 5 | 2 |
| 15 | Média | Como usuário, desejo definir metas diárias e de longo prazo e receber pontos e insígnias, para transformar objetivos em ações e acompanhar meu progresso. | 13 | 2 |
| 16 | Média | Como usuário, desejo desfazer e refazer ações importantes, para corrigir enganos sem perder trabalho. | 5 | 2 |
| 17 | Média | Como usuário, desejo anexar documentos e áudio, gravar notas de voz e criar tarefas por voz ou linguagem natural, para registrar informações com facilidade. | 24 | 3 |
| 18 | Média | Como usuário, desejo consultar tarefas em um calendário e compartilhá-las com permissões, para visualizar compromissos e colaborar quando necessário. | 21 | 3 |
| 19 | Baixa | Como usuário, desejo consultar relatórios de produtividade, progresso e atrasos, para compreender meus hábitos e identificar melhorias. | 13 | 3 |
| 20 | Baixa | Como usuário, desejo acessar e registrar tarefas por um widget Android, para capturar atividades rapidamente. | 5 | 3 |
| 21 | Baixa | Como usuário, desejo importar e exportar tarefas em lote e integrá-las a serviços de agenda, para transportar meus dados entre ferramentas. | 16 | 3 |
| 22 | Alta | Como usuário, desejo definir dependências entre tarefas e acompanhar checklists atribuídos, para organizar trabalhos relacionados. | 8 | 3 |
| 23 | Média | Como usuário, desejo planejar meu dia considerando tarefas, agenda e prazos flexíveis, para evitar conflitos e distribuir o trabalho. | 8 | 3 |
| 24 | Média | Como usuário, desejo prever minha carga de trabalho, ordenar prioridades relativas e receber sugestões de delegação, para planejar de forma realista. | 8 | 3 |
| 25 | Baixa | Como usuário, desejo compartilhar uma lista de tarefas como imagem, para comunicar meu planejamento. | 3 | 3 |
| 26 | Baixa | Como usuário, desejo apresentar minhas tarefas em formato de slides, para conduzir reuniões de planejamento. | 5 | 3 |
| 27 | Média | Como usuário, desejo mover cartões Kanban por arrastar e soltar, para atualizar o estado das tarefas diretamente no quadro. | 3 | 3 |

**Total estimado:** 260 Story Points em 27 histórias — Sprint 1: 26 pts; Sprint 2: 120 pts; Sprint 3: 114 pts. As histórias dos ranks 1–18 possuem implementação; nuvem, SMTP e integrações Android dependem de configuração e validação no ambiente de destino. O [Product Backlog detalhado](docs/PRODUCT-BACKLOG.md) contém critérios, estado e referências técnicas.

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

# Ou abrir diretamente no emulador Android conectado
npm run android
```

O reconhecimento de voz e os demais módulos nativos exigem um build próprio; use `npm run android`. Novas dependências nativas também exigem recompilar o aplicativo.

O Metro inicia em `localhost`. Para usar um celular por USB, habilite a depuração USB e execute `adb reverse tcp:8081 tcp:8081`. Para conectar pela mesma rede Wi-Fi, inicie com `npx expo start --lan`.

#### Opção B: Gerar o APK Instalável (Android)

```bash
npm run android:apk
```

O script gera os ícones adaptativos, cria o projeto Android e compila o pacote de release:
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

- **Criar Tarefas (Rituais):** Toque em `+ Novo ritual` na barra inferior. Defina título, categoria, prioridade e prazo usando os seletores nativos. Expanda as seções para checklist, tempo, recorrência e anexos; salvar fica sempre no rodapé.
- **Checklists & Subtarefas:** Inclua itens no formulário da tarefa e expanda o checklist no card para marcá-los. Os itens têm um nível, sem hierarquia recursiva.
- **Quadro Kanban:** Em Rituais, selecione `Quadro`. Use Iniciar/Concluir nos cards e `Mais` para outras transições, compartilhamento e arquivamento.
- **Projetos e Metas:** Abra `Projetos` na navegação inferior e toque em `+ Novo projeto`. Vincule rituais para acompanhar a barra de progresso visual.
- **Foco Diário:** Use a aba `⌂ Hoje` para ver o resumo e as tarefas com prazo para o dia, concluídas ou não.
- **Sugestão de Prioridades:** A ordenação sugerida considera prazo, importância, esforço, energia e contexto. Ajuste sua energia/contexto em Preferências ou altere a ordenação pela barra.
- **Arquivo & Histórico:** Abra `Mais → Arquivo` para restaurar rituais antigos ou excluí-los em definitivo. O histórico de tempo fica em `Foco → Histórico`.
- **Sprint 2:** Abra `◷ Foco` para Pomodoro, histórico de tempo, modelos, metas, temas e nuvem. O formulário reúne recorrência, lembretes, notas e tags; Rituais oferece Matriz e o menu Mais contém desfazer/refazer.
- **Captura e colaboração:** Use `✦ Capturar` para propor uma tarefa por voz/texto; adicione arquivos/áudio no formulário. Abra `Agenda` para navegar pelos prazos e `Mais → Listas compartilhadas e convites` para colaborar. Configuração e limites em [Sprint 3](docs/SPRINT-3.md).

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

As correções de dependências, incluindo a revisão temporária fixada do `node-forge`, estão documentadas em [Segurança das dependências](docs/DEPENDENCY-SECURITY.md).

---

## 📚 Documentação

Para conhecer a direção do produto e como a implementação atual está organizada:

- 📋 [**Product Backlog**](docs/PRODUCT-BACKLOG.md) — Objetivos, prioridades, estado e escopo das histórias.
- 📱 [**Revisão das sprints e UI Android**](docs/REVISAO-SPRINTS-MOBILE.md) — Parecer por história, evidências, melhorias e pendências de homologação.
- 🏛️ [**Guia de Arquitetura**](docs/ARCHITECTURE.md) — Organização da aplicação, domínios, persistência local e validação.
- ◷ [**Sprint 2: uso e configuração**](docs/SPRINT-2.md) — Recursos, servidor de sincronização, backup, Android e verificações.
- 🎙️ [**Sprint 3 — US10 e US11**](docs/SPRINT-3.md) — Anexos, voz, calendário, colaboração, SMTP e verificações.
