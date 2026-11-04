# Revisão das sprints e da experiência Android

Data: 24/10/2026. Referência: critérios de aceitação de `PRODUCT-BACKLOG.md`, seções 4 e restrições técnicas. Os IDs históricos US10/US11 correspondem aos ranks 17/18, as duas primeiras histórias da Sprint 3.

## Parecer

**Há implementação para as 12 histórias da Sprint 2 e para US10/US11 da Sprint 3. A entrega integral ainda depende da homologação das integrações no ambiente Android e dos serviços externos.** Testes de domínio e HTTP comprovam regras e contratos, mas não comprovam entrega de push, fala real, eventos de GPS ou envio real de e-mail.

O projeto usa React Native/Expo, armazenamento local AsyncStorage e backend Node.js. A plataforma de entrega é Android; o navegador é uma ferramenta auxiliar de desenvolvimento.

## Conferência por história

| US | Resultado da revisão | Evidências e limites |
| --- | --- | --- |
| 05 — Recorrência | Implementada; regras testadas | `recurrence.ts`, `TaskRepository.advanceRecurrence/skipOccurrence`: frequências, intervalo, exceções, âncora de calendário, reagendamento e geração idempotente. Testes incluem fim de mês, ano bissexto, reabertura e salto. |
| 06 — Offline, sincronização e backup | Implementada; homologação de nuvem pendente | Repositório serializado, `useTasks`, `syncService.ts`, `synchronization.ts`, `encryption.ts`, `server.mjs`. Reconexão, versões concorrentes, tombstones e backup diário criptografado. Servidor deve estar implantado e em execução; alterações offline entram no backup após sincronizar. Sync não roda continuamente com o app encerrado. |
| 07 — Lembretes contextuais | Implementada; homologação Android/FCM pendente | `reminders.ts`, `reminderPlanning.ts` e formulário: múltiplos alertas, push Expo/FCM, consulta de agenda/histórico e geofences com permissões. Testes verificam cálculo dos alertas, não entrega pelo sistema. Exige credenciais EAS/FCM e testes de permissões, segundo plano e bateria. |
| 08 — Priorização | Implementada; regras testadas | `prioritization.ts`, `productivity.ts`: prazo, importância, esforço, energia inferida por horário/histórico e contexto; substituição manual e ordenações alternativas. Pontuação explicável no card. |
| 09 — Foco | Implementada; integração de sistema a homologar | `ProductivityModal`, sessões no repositório e `reminders.ts`: até três tarefas prioritárias, Pomodoro, pausa de 10 minutos após 50, tela cheia, XP/níveis/insígnias. Não Perturbe abre as configurações do Android; depende da escolha do usuário. |
| 15 — Organização e busca | Implementada; filtros testados | Notas com formatação básica, tags coloridas, matriz, busca em título/descrição/notas/comentários e filtros de criação/vencimento. `TaskDetailsFields`, `FormattedNotes`, `taskFiltering.ts`, `HomeScreen`. |
| 16 — Histórico e tempo | Implementada; persistência testada | Histórico por período/categoria/prioridade, conclusão com dificuldade/tempo, timer manual/automático e atividade paralela. Sessões usam timestamps persistidos; precisão, diferença estimado/real e linha do tempo em `ProductivityModal`. |
| 17 — Modelos | Implementada; ciclo testado | `saveTemplate/instantiateTemplate`: campos e checklist preservados, novas identidades, medições e marcações reiniciadas. |
| 21 — Pastas e arquivo | Implementada; vínculos testados | Pasta na tarefa/projeto, múltiplos projetos, arquivar/restaurar ambos e exclusão atômica de projeto com desvinculação. Pastas são agrupamentos por nome, conforme escopo. |
| 22 — Personalização | Implementada; ajuste nesta revisão | Temas, densidade, layout inicial e modo noturno. O modo por horário dependia de outra renderização; agora observa passagem do tempo e retorno ao app. Barra de status acompanha o tema efetivo. |
| 23 — Metas e reconhecimento | Implementada; cálculos testados | Meta diária, XP com bônus, níveis/insígnias e hierarquia anual/semestral → trimestral/mensal → tarefas. Validação impede ciclos; contagem evita duplicatas. |
| 25 — Desfazer/refazer | Implementada; persistência testada | Até 20 snapshots, incluindo exclusão, conclusão e recorrência; falhas de gravação preservam a pilha. Incorporação de alterações remotas limpa histórico incompatível. |
| 10 — Anexos e captura (Sprint 3) | Implementada; fala real a homologar | Arquivos em `expo-file-system`, seletor nativo, gravador `expo-audio`, transcrição `expo-speech-recognition`, parser local em português e subtarefas revisáveis. Testes cobrem formatos, integridade, 5 MB, datas e calendário local. Ditado exige build próprio e serviço/modelo de idioma disponível. |
| 11 — Calendário e colaboração (Sprint 3) | Implementada; implantação/SMTP a homologar | Dia/semana/mês, seleção de data, convites por link/e-mail, papéis aplicados no servidor, conclusão por editor, long polling, comentários e histórico com autor. Testes HTTP cobrem permissões, isolamento, concorrência, revogação, anexos e e-mail com transportador simulado. |

### Decisões importantes para o aceite

- A colaboração publica **cópias** em listas próprias; alterações posteriores não atualizam as tarefas pessoais originais. Isso é explicitado na interface e em `SPRINT-3.md`.
- Participantes são identificados por credenciais de convite; o nome no histórico não equivale a autenticação individual por e-mail.
- O calendário exibe ocorrências já criadas, sem projetar toda uma série futura.
- A criptografia do cofre é aplicada na sincronização/backup. O armazenamento local não é criptografado pela aplicação; colaboração é criptografada em disco no servidor, não ponta a ponta.
- Não há suíte E2E automatizada configurada. O script legado `test:e2e`, sem implementação, foi removido na verificação de manutenção.

## Melhorias de interface aplicadas

- Navegação inferior persistente: Hoje, Rituais, Agenda, Projetos e Mais; Lista/Quadro/Matriz como alternativas da mesma área.
- Cabeçalho compacto, resumo diário, atalho de foco e ações de criação/captura ao alcance do polegar. A barra inferior se recolhe com o teclado na busca.
- Busca curta e filtros reunidos em painel rolável. A ordenação abre escolhas explícitas em vez de trocar silenciosamente a cada toque.
- Cards com tipografia maior, indicação de andamento/atraso e ações secundárias em “Mais”. Controles principais têm alvo mínimo de 48 dp, inclusive em densidade compacta.
- Formulário em tela inteira, ações de salvar fixas e seções expansíveis para checklist, tempo, notas, recorrência, metas e anexos. Campos mantêm seus rascunhos quando a seção é recolhida.
- Seletores de data/hora nativos do Android e apresentação de data em formato brasileiro.
- Áreas seguras medidas na tela e em cada janela modal; suporte ao redimensionamento pelo teclado Android. Foco, captura e colaboração têm cabeçalho fixo para voltar.
- Calendário com navegação de período, destaque do dia atual e contadores compactos nas células.
- Chips de filtros quebram linha em telas estreitas; a ação "Limpar" permanece visível sem rolagem horizontal.
- Abas de Foco/Preferências também quebram linha, mantendo "Preferências" e "Nuvem" alcançáveis em 360 dp.

### Ajustes encontrados na verificação no emulador (25/10/2026)

- A lista principal ganhou espaço inferior extra para que as ações do último card não fiquem atrás das barras fixas de captura e navegação.
- O rodapé do formulário de ritual agora sobe com o teclado Android; antes, "Cancelar" e "Criar ritual" ficavam encobertos.
- Contagens passaram a respeitar singular/plural ("1 ritual", "1 tarefa").
- O seletor nativo de data/hora foi migrado para `onValueChange`, eliminando o aviso de API depreciada.
- Foram exercitados no Pixel_6 (Android 16): navegação inferior, busca/filtros, chips ativos, calendário dia/mês, criação com data/hora nativas, seções expansíveis, teclado, menu Mais, captura e tema claro/escuro.

## Verificações desta revisão

- `npm test`: **53/53** aprovados.
- `npm run test:server`: **6/6** aprovados.
- `npm run typecheck`: aprovado após as alterações de interface.
- `npx expo export --platform android --output-dir dist/android-review`: aprovado, bundle Hermes gerado (818 módulos).
- Build Android debug aprovado e APK instalado no Pixel_6 (Android 16); roteiros de navegação, filtros, calendário, formulário com teclado, captura, menu Mais e tema escuro executados no emulador.
- `git diff --check`: sem erros de whitespace; Git informa conversão de LF/CRLF no Windows.
- Dependências nativas de safe area e seleção de data/hora instaladas nas versões indicadas pelo SDK. Plugin de data/hora e teclado `resize` configurados.
- `npx expo install --check` identificou atualizações de patch disponíveis para Expo, Calendar, Location, Notifications e Sharing já presentes no projeto. A checagem de alinhamento de versões não ficou verde.

### Verificação de manutenção (25/10/2026)

- README atualizado para identificar o produto, já no título, como **aplicativo para celular Android**, com instruções de conexão por USB/Wi-Fi e execução das verificações.
- Expo, Calendar, Location, Notifications e Sharing alinhados aos patches do SDK 57. `expo-asset` declarado diretamente e configurado como plugin, atendendo ao requisito nativo do áudio. `expo-system-ui` adicionado para a configuração `userInterfaceStyle` no Android.
- Imports e variável sem uso removidos; `noUnusedLocals` e `noUnusedParameters` ativados no TypeScript. Todos os módulos de `src` têm referências de importação; nenhum arquivo-fonte foi identificado como órfão nessa conferência.
- Script E2E sem implementação removido; `npm run check` reúne tipagem e testes. Os **59 testes** passaram e o Expo Doctor aprovou **21/21 verificações**.
- `npm ci` concluído com o lockfile atualizado; prebuild Android e exportação do preview web aprovados. Links locais da documentação conferidos, sem destinos ausentes.
- `npm run icons` aprovado, sem mudanças nos arquivos gerados. O preview web abriu e renderizou a tela inicial sem erros de console.
- Build nativo de release aprovado: `./gradlew.bat assembleRelease -PreactNativeArchitectures=x86_64 --max-workers=2 --console=plain`, executado em `android`. APK em `android/app/build/outputs/apk/release/app-release.apk`, compilado apenas para o emulador x86_64 nesta verificação; para celulares, usar `npm run android:apk`.
- APK atualizado instalado no emulador Android 16, com abertura a frio bem-sucedida. Conferidos tela inicial, Agenda, Projetos, Foco, formulário, seletor nativo de data e expansão de anexos/áudio. Sem erros `ReactNativeJS` ou `AndroidRuntime` no processo durante esse roteiro. A checagem de interface não gravou nem excluiu tarefas existentes.
- `shell-quote` atualizado para 1.12.0, corrigindo o alerta crítico da auditoria. Os seis alertas altos restantes foram tratados na correção complementar abaixo.

### Correção complementar de segurança (25/10/2026)

- Zod do Expo CLI atualizado para `4.6.7` e `node-forge` fixado temporariamente no commit `ceba34402e329f0365134f23fe19898756527d65`, que contém a correção proposta na PR upstream #1152 (ainda sem release estável).
- `npm ci` e `npm run audit`: **zero vulnerabilidades**. `npm run check`: **64/64 testes aprovados**, incluindo cinco novos testes de regressão/compatibilidade. Expo Doctor: **21/21**.
- Bundles Android/web e introspecção da configuração nativa aprovados com as novas dependências.
- Procedência, limites, reprodução das falhas e manutenção dos overrides: [Segurança das dependências](DEPENDENCY-SECURITY.md).

### Homologação restante para concluir o aceite

1. Em aparelho físico, validar permissão recusada/concedida, gravação/reprodução de voz, ditado pt-BR e abertura de documentos.
2. Validar alertas locais com app em segundo plano/encerrado, push FCM real, entrada em geofence, leitura de agenda e foco profundo/Não Perturbe.
3. Com dois dispositivos e servidor HTTPS implantado, validar reconexão, conflitos, restauração de backup com anexos e continuidade entre reinícios.
4. Enviar convite por SMTP real e validar abertura no Android, papéis e mudanças recebidas por outro participante.
