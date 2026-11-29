# Arquitetura — Grimório

Aplicativo Android em React Native/Expo e TypeScript, com persistência local e backend Node.js opcional. Web serve como preview. Estado funcional: [Análise de requisitos](ANALISE-REQUISITOS.md).

## Estrutura e fluxo

```text
index.ts → HomeScreen → useTasks → TaskRepository → AsyncStorage
               ↓           ↓            ↓
          componentes   integrações   regras/validação
                            ↓
                      servidor Node.js
```

| Diretório | Responsabilidade |
| --- | --- |
| `src/domain/entities` | Tarefas, subtarefas, projetos, metas, sessões, histórico, anexos e compartilhamento. |
| `src/domain/services` | Validação, recorrência, priorização, busca indexada, estimativas, planos de metas e merge. |
| `src/infrastructure/repositories` | Operações serializadas, persistência, migração e undo/redo. |
| `src/infrastructure/sync` | Criptografia, sincronização de documentos/anexos e restauração. |
| `src/infrastructure/device` | Notificações, push, agenda, geofences e acesso ao foco profundo nativo. |
| `src/infrastructure/attachments` e `sharing` | Arquivos locais e cliente de listas compartilhadas. |
| `src/presentation` | Telas, componentes, hooks e temas; recebe erros e apresenta ações ao usuário. |
| `plugins` | Plugins Expo e código Android nativo (foco profundo e widget de captura). |
| `server` | API HTTP pessoal, backup, push, colaboração e convites por SMTP. |
| `tests` | Domínio, infraestrutura, servidor e regressões das dependências. |

## Persistência

- Documento local `@grimorio_state_v2`: tarefas, projetos, modelos, sessões, metas, preferências, histórico de conclusões, exclusões e pilhas de undo/redo.
- Subtarefas ficam em lista com `parentId`, status e prazo; comentários pessoais têm autor e data. `completionHistory` preserva conclusões após reabertura/exclusão da tarefa.
- Cada mutação entra na fila, altera uma cópia, valida referências e grava. O cache só é atualizado após sucesso; erros não são tratados como armazenamento vazio.
- Migração de chaves v1 preserva os dados legados; documentos v2 recebem campos padrão compatíveis.
- Undo/redo mantém até 20 snapshots. Alterações remotas limpam pilhas incompatíveis; conflitos preservam versões divergentes.
- A gravação única evita atualizações parciais entre chaves, mas não é uma transação de banco de dados. A fila coordena apenas a mesma instância. **O documento local não é criptografado.**

## Regras e interface

- `HomeScreen`: Lista, Kanban, Matriz, Agenda, Projetos, pastas e anéis de progresso. Pastas e `KanbanBoard` usam `PanResponder`, mantendo ações por botão.
- `InsightsModal`: relatórios SVG com diagnóstico automático de padrões de atraso e sugestões de melhoria, planejamento por agenda, previsão de carga e delegação (com inferência de contatos do histórico), importação CSV/texto, sincronização automática e manual com Google Tasks, slides e captura PNG. Regras isoladas em `reports`, `scheduling`, `taskImport` e `dependencies`; detalhes na [Análise de requisitos](ANALISE-REQUISITOS.md).
- `ProductivityModal`: foco, histórico pesquisável, modelos, metas, preferências e nuvem. Sessões calculam duração por timestamps, sem depender de JavaScript contínuo em segundo plano.
- Busca: índice de tokens/documentos normalizados em memória, com comentários e inclusão opcional de arquivados.
- Priorização e refinamento de esforço usam regras e histórico. O planejamento estratégico gera metas intermediárias e ações genéricas editáveis.
- Captura interpreta datas/passos localmente, com criação direta ou revisão. Ditado usa o serviço de fala do dispositivo.
- Foco profundo depende do módulo Android gerado pelo plugin, autorização de Não Perturbe e fixação de tela. Alterações nativas exigem prebuild e recompilação.

## Rede, arquivos e segurança

- Cofre pessoal: documentos/anexos criptografados no cliente com AES-GCM/PBKDF2; API usa revisão otimista, merge e marcadores de exclusão. Credenciais Android ficam em SecureStore.
- Sincronização ocorre na reconexão, retorno ao app e durante sua execução. Backup diário remoto contém o último estado sincronizado.
- Arquivos: FileSystem no Android e IndexedDB na web; metadados nas tarefas, validação de tamanho/hash e envio de anexos antes do snapshot. Arquivos são preservados para histórico, modelos e restauração.
- Colaboração: cópias de tarefas em listas independentes, permissões por credencial de convite, comentários/autoria e atualização por long polling. Leitura pode usar cache; mutações exigem rede e revisão.
- O servidor cifra listas compartilhadas em disco e pode ler seu conteúdo; essa colaboração não usa criptografia ponta a ponta. O cofre pessoal usa a senha do cliente.
- Dependências: `package.json` fixa Zod corrigido e uma revisão temporária de `node-forge` (`ceba34402e329f0365134f23fe19898756527d65`, PR upstream #1152). Reavaliar os overrides quando houver release estável corrigida; `tests/tooling` verifica regressões e compatibilidade.

## Servidor opcional

Execute `npm run server` com `GRIMORIO_TOKEN` configurado. Variáveis: `HOST`/`PORT` (padrões `127.0.0.1:3001`), `GRIMORIO_DATA_DIR`, `GRIMORIO_ORIGIN` e `GRIMORIO_APP_URL`. Convites por e-mail usam `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` e `SMTP_FROM`.

Para acesso pelo celular, configurar endereço acessível, HTTPS e as credenciais na área Nuvem do app. Push requer projeto EAS/Firebase e permissões Android. Dados e segredos locais são ignorados pelo Git.

### Firebase e notificações push

- `npm run server` carrega o `.env` na raiz. Copie `.env.example`, gere um `GRIMORIO_TOKEN` próprio (mínimo 32 caracteres) e configure os serviços necessários. O token não é exibido nos logs.
- O fluxo é **Android → token Expo → backend Node.js → Expo Push Service → Firebase Cloud Messaging → Android**. Firebase não substitui o backend de tarefas e backups.
- `google-services.json` configura o cliente Firebase Android; seu pacote deve coincidir com `android.package` em `app.json`. `GOOGLE_SERVICES_JSON` pode substituir o caminho do arquivo.
- Defina `EAS_PROJECT_ID` com o UUID do projeto Expo/EAS. No console EAS, associe a credencial de serviço FCM v1 do mesmo projeto Firebase ao aplicativo Android. A chave de serviço permanece no EAS; não deve entrar no APK.
- Em **Preferências**, informe o mesmo UUID EAS e registre o aparelho para push após conectar em **Nuvem**. Se a segurança adicional de push estiver ativada no Expo, configure `EXPO_ACCESS_TOKEN` apenas no servidor.
- `SMTP_HOST` e `SMTP_FROM` são necessários para habilitar envio de convites; autenticação depende do provedor. Sem SMTP, compartilhe o link do convite diretamente.
- Uma compilação bem-sucedida confirma a integração do cliente Firebase, mas não valida credenciais FCM no EAS, SMTP ou disponibilidade de um servidor HTTPS. Homologue envio/recebimento em aparelho físico.

## Verificação

`npm run check` reúne tipagem e testes; `npm run audit` consulta a auditoria de dependências; `npx expo-doctor` verifica configuração/compatibilidade Expo. Resultados atuais e limites de homologação estão na [Análise de requisitos](ANALISE-REQUISITOS.md). Escopo futuro: [Product Backlog](PRODUCT-BACKLOG.md).
