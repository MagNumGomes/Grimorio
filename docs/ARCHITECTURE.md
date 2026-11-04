# Arquitetura do Grimório

Este documento descreve a arquitetura de tarefas, projetos, produtividade, captura e colaboração (Sprints 1 e 2, US10/US11 da Sprint 3). Configuração: [SPRINT-2.md](SPRINT-2.md) e [SPRINT-3.md](SPRINT-3.md).

## Visão geral

O desenho separa a interface, os casos de uso da aplicação, as regras do domínio e a persistência local. A interface observa e aciona operações por meio do hook; o repositório é responsável por ler, validar e persistir o estado.

```text
index.ts → HomeScreen → useTasks → TaskRepository → AsyncStorage
               ↓           ↓            ↓
           componentes   serviços      validação
                         de domínio
```

## Domínios e responsabilidades

- `src/domain/entities/task.ts`: `Task`, `Subtask`, `Project`, DTOs e estados canônicos `todo | in_progress | done`.
- `src/domain/services/taskValidation.ts`: regras de campos, categorias, estados, datas reais, esforço e subtarefas. Os limites são verificados em runtime.
- `src/domain/services/taskFiltering.ts`: filtro usado tanto pela aplicação quanto pelos testes; exclui arquivados e combina estado, categoria, prioridade, projeto e vencimento.
- `src/domain/services/prioritization.ts`: pontuação determinística por prazo, importância, esforço, energia e contexto; tarefas concluídas ficam depois das ativas. A assinatura sem contexto mantém a pontuação anterior para compatibilidade.
- `src/domain/services/projectService.ts`: contadores e percentual de conclusão, excluindo tarefas arquivadas.
- `src/shared/utils/dateUtils.ts`: operações de calendário local e apresentação de prazo.
- `src/domain/entities/productivity.ts`: sessões, metas, modelos, preferências, snapshots e conflitos.
- `src/domain/services/recurrence.ts`: calendário de ocorrências por âncora, com exceções e limite final.
- `src/domain/services/productivity.ts`: tempo decorrido, sugestões de horário, energia inferida, XP e progresso de metas.
- `src/domain/services/stateValidation.ts`: normalização compatível e validação dos novos registros.
- `src/domain/services/synchronization.ts`: mesclagem determinística por entidade, tombstones e preservação de divergências.
- `src/infrastructure/sync`: AES-GCM/PBKDF2, configuração segura no Android, protocolo HTTP com revisão e restauração de backups.
- `src/infrastructure/device/reminders.ts`: adaptadores Expo para notificações, push, agenda e geofences; definição global da tarefa de entrada em região.
- `server/server.mjs`: servidor pessoal Node.js autenticado, persistência por rename, revisões otimistas, backups diários e envio de push.

Na apresentação, `HomeScreen` compõe Lista, Kanban, Projetos e Matriz. `ProductivityModal` reúne Foco, Histórico, Modelos, Metas, Preferências e Nuvem. `TaskDetailsFields` e `CompletionModal` coletam os atributos adicionais e as medições. `ThemeProvider` aplica tema/densidade também aos componentes existentes. `useTasks` aciona operações, filtros, sincronização/reconexão e reconciliação de lembretes. Regras e persistência ficam fora da interface.

## Dados e persistência local

`TaskRepository` aceita um `IStorage` injetável. `null` habilita armazenamento apenas em memória para testes. A aplicação usa AsyncStorage no navegador e no React Native.

O documento `@grimorio_state_v2` conserva `version: 2` e acrescenta `templates`, `sessions`, `goals`, `preferences`, `tombstones`, `undo`, `redo` e `conflicts` a `tasks`/`projects`. Documentos v2 existentes recebem valores padrão para os novos campos. Remoção de projeto/desvinculação, conclusão/próxima ocorrência e atualização de tempo são persistidas junto com a pilha de undo em uma gravação do documento; isso evita gravações parciais entre chaves, mas não promete durabilidade/transação do sistema de arquivos.

1. Cada leitura/mutação entra na fila da instância do repositório.
2. A mutação trabalha em uma cópia isolada do estado.
3. Validação verifica dados, identidades e referências antes de gravar.
4. O cache é atualizado somente depois do sucesso de `setItem`.
5. Exceções são propagadas até a interface e a fila continua disponível para nova tentativa.

Na ausência de v2, o repositório lê `@grimorio_tasks_v1` e `@grimorio_projects_v1`. `pending/completed` são convertidos em `todo/done`; subtarefas ausentes em dados antigos recebem `[]`. As chaves legadas são preservadas. JSON inválido, esquema inválido e falha de leitura não são tratados como armazenamento vazio.

IDs e datas de criação de subtarefas existentes são preservados. `projectId: null` desvincula uma tarefa; datas/horários vazios removem os campos. `undefined` em atualização significa não alterar.

A fila protege operações concorrentes na mesma instância. Sincronização entre dispositivos passa pelo servidor configurado e pelo protocolo de revisão/mesclagem; não coordena múltiplas abas simultâneas compartilhando o mesmo AsyncStorage. AsyncStorage não adiciona criptografia aos dados. Snapshots enviados ao servidor excluem pilhas de undo/redo, conflitos e credenciais; o documento remoto é criptografado antes do envio.

Cada mutação salva até vinte snapshots locais para desfazer/refazer; falhas de persistência não avançam a pilha. Undo/redo renova timestamps e registra exclusões para propagação. Ao incorporar mudanças remotas, essas pilhas são limpas para impedir que snapshots antigos sobrescrevam registros remotos. Até cem conflitos mantêm ambas as versões localmente.

Sessões persistem timestamps, tarefa/atividade, tipo e duração planejada. A duração de foco é limitada ao prazo do ciclo; a interface consolida ciclos vencidos ao executar/retomar. Sessões livres e de fundo derivam o tempo dos timestamps. Não é necessário executar JavaScript continuamente em segundo plano.

## Fluxo de dados e apresentação

1. `HomeScreen` obtém dados e ações de `useTasks` e compõe lista, quadro Kanban, projetos, arquivo e formulários.
2. `useTasks` carrega tarefas/projetos, aplica filtros e ordenação, e solicita as mutações ao repositório.
3. `TaskRepository` valida a entrada, altera uma cópia do estado e persiste o documento local antes de atualizar o cache.
4. Erros de carregamento ou gravação são propagados para a interface, que pode informar o problema e oferecer nova tentativa.

O resumo diário utiliza a data local. Listas são apresentadas com `FlatList`; no Kanban, três colunas aparecem a partir de 900 px e abas de coluna em larguras menores. Projetos são ordenados por pasta e nome; `Project.folder` é um agrupamento textual, sem hierarquia recursiva.

## Captura, arquivos e listas compartilhadas

- `naturalLanguageCapture.ts` interpreta datas/horários em português e propõe passos localmente. `CaptureModal` integra ditado via `expo-speech-recognition` e revisão antes do formulário.
- `AttachmentRepository` valida metadados e hash/tamanho dos bytes; um adaptador usa IndexedDB na web e FileSystem no Android. `Task.attachments` contém apenas metadados opcionais, mantendo compatibilidade com documentos v2. `AttachmentFields` integra seleção de arquivos, gravação, reprodução e prévia.
- `attachmentSync.ts` transfere arquivos criptografados por `/blobs`, antes da publicação do snapshot; restauração resolve seus arquivos antes de alterar o estado. Arquivos permanecem disponíveis para undo/modelos/backups, sem coleta automática de órfãos.
- `TaskCalendar` usa serviços de calendário local para dia/semana/mês, compartilhados entre a tela pessoal e a colaborativa.
- `sharingService` e `useSharedList` operam listas próprias no servidor, criadas como cópias explícitas de tarefas pessoais. Elas não entram no merge nem no undo do cofre privado. Cache local permite leitura offline; mutações exigem conexão e revisão `If-Match`.
- `server/collaboration.mjs` serializa mutações, valida permissões por credencial individual, guarda comentários e histórico e publica revisões via long polling de até 25 segundos. Uma mudança libera imediatamente os leitores; revogação revalida as conexões em espera.
- O servidor persiste hashes dos tokens de convite, `shares.enc` e arquivos compartilhados AES-GCM com chave derivada do token proprietário. Colaboração é legível pelo servidor; o cofre pessoal continua criptografado com a senha do cliente. SMTP é um adaptador injetável, com Nodemailer em produção.

## Qualidade e validação

- `npm test`: 53 testes com `node:test`, incluindo concorrência, persistência, migração, produtividade, captura, calendário, integridade de arquivos e criptografia de anexos de 5 MB.
- `npm run test:server`: 6 testes HTTP de autenticação, revisões concorrentes, backup, push, permissões de colaboração, atualização em tempo real, revogação, anexos e entrega de e-mail simulada.
- `npm run typecheck`: valida aplicação e arquivos de teste; remoção de tipos no runner não substitui essa verificação.
- `npm run test:tooling`: 5 testes de segurança e compatibilidade das dependências usadas pelo Expo CLI (RSA, certificados e schemas Zod).
- `npm run audit`: auditoria npm com falha para alertas altos ou críticos. Overrides e sua manutenção estão em [Segurança das dependências](DEPENDENCY-SECURITY.md).
- `npm run check`: executa a checagem de tipos e as suítes de domínio, infraestrutura, servidor e dependências (64 testes). O script legado `test:e2e` foi removido porque não havia Playwright nem casos E2E configurados.

Em 19/10/2026, os 59 testes e `npm run typecheck` passaram; bundles web e Android foram gerados. Isso não substitui instalação de APK, implantação em nuvem, SMTP real nem validação de integrações em aparelho Android.

## Limites e evolução arquitetural

A arquitetura é local-first com servidor pessoal opcional. Integrações Android, SMTP e nuvem exigem configuração explícita. Backup diário contém o último estado sincronizado; o cliente encerrado não executa sincronização contínua. A consulta à agenda serve às sugestões de lembretes; o calendário visual usa os prazos das tarefas. Relatórios, widget, importação/exportação e demais histórias da Sprint 3 permanecem no [Product Backlog](PRODUCT-BACKLOG.md).
