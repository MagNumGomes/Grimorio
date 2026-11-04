# Sprint 3 — US10 e US11

Implementação das duas primeiras histórias da Sprint 3 (ranks 17 e 18 da tabela consolidada). As demais histórias continuam no backlog.

## US10 — Anexos, notas de voz e captura

- No formulário, **Anexar arquivos** aceita imagens JPEG/PNG/WebP/GIF/HEIC, PDF, CSV/XLS/XLSX/ODS e áudio. Limites: 20 arquivos por tarefa, 5 MB por arquivo.
- **Gravar nota de voz** solicita o microfone, grava por até dois minutos e associa o áudio ao formulário ao parar. Salve a tarefa para confirmar a associação. Sair do formulário descarta a gravação em andamento. O salvamento fica desabilitado durante gravação/importação.
- Expanda **Anexos** no card para visualizar imagens, ouvir áudio ou abrir/baixar arquivos. No Android, a abertura usa o compartilhador do sistema e aplicativos compatíveis instalados.
- **Captura por voz ou texto** aceita texto digitado ou fala transcrita em `pt-BR`. Reconhece hoje, amanhã, depois de amanhã, “em N dias”, dias da semana, `DD/MM[/AAAA]`, `AAAA-MM-DD`, `14h`, `14h30`, `14:30` e “às 14 horas”.
- “apresentar relatório na sexta às 14h”, em uma segunda-feira, propõe a sexta seguinte às 14:00. Na própria sexta, inclui hoje quando o horário não passou; “próxima sexta” avança sete dias. Datas usam o calendário local do dispositivo.
- A interpretação e as sugestões de subtarefas são regras locais determinísticas. A tela apresenta título, prazo, avisos e passos selecionáveis; **Revisar no formulário** permite corrigir tudo antes de salvar.
- A transcrição usa o serviço de fala do sistema/navegador. O modo **Reconhecimento no dispositivo** exige suporte e modelo de idioma instalado. Sem ele, o serviço de fala pode usar a rede. A nota de voz e a transcrição são fluxos separados.

### Armazenamento e sincronização de arquivos

Metadados (UUID, nome, MIME, tamanho, SHA-256, tipo, data e duração opcional) ficam em `Task.attachments`. Os bytes ficam em `Paths.document/attachments` no Android e no IndexedDB `grimorio-attachments` na web. Não há base64 dentro do documento de tarefas nem das pilhas de undo.

Ao sincronizar o cofre, `/blobs/:id` recebe um envelope AES-256-GCM/PBKDF2 com senha do usuário, como o documento principal. Os arquivos são enviados antes do snapshot que os referencia. Outro dispositivo baixa e verifica tamanho/hash; a restauração também recupera os arquivos antes de substituir o documento. Atualize o servidor para esta versão para usar anexos remotos.

Os arquivos são imutáveis no fluxo da interface e mantidos ao remover uma associação, para suportar undo, modelos e backups históricos. Ainda não há coleta automática de arquivos órfãos; capacidade em disco/IndexedDB limita o acervo. A cópia de segurança do servidor deve incluir `blobs/` junto com `backups/`. Arquivos e caches locais não são criptografados pela aplicação.

## US11 — Calendário e colaboração

### Calendário

Abra **Agenda** na navegação inferior e escolha **Dia**, **Semana** ou **Mês**. A semana começa na segunda-feira; o mês mostra seis semanas. Selecionar uma data lista suas tarefas, ordenadas pelo horário; **+ Ritual neste dia** preenche o prazo. Filtros da tela principal também se aplicam. Tarefas sem prazo permanecem na lista e têm contador no calendário. O calendário inclui as ocorrências recorrentes já materializadas pelo repositório.

### Compartilhamento

1. Configure o servidor pessoal em **Foco → Nuvem**, conforme [Sprint 2](SPRINT-2.md).
2. Use **Mais → Compartilhar** no card para selecionar uma tarefa, ou **Mais → Listas compartilhadas e convites** na navegação inferior para selecionar várias.
3. Informe o nome da lista e seu nome de exibição. A criação publica uma cópia das tarefas selecionadas em uma lista colaborativa, com título, descrição, notas, prazo, prioridade, categoria, esforço, status, checklist e anexos. Os originais pessoais ficam independentes; continue a colaboração pela lista compartilhada.
4. Convide cada participante pelo nome, com **Visualização** ou **Editar e concluir**. O link pode ser copiado/compartilhado; informar e-mail solicita envio SMTP.
5. O destinatário abre o link ou o cola em **Link de convite recebido**. Não precisa do token nem da senha do cofre. Um link identifica um participante; encaminhá-lo transfere esse acesso.

| Papel | Permissões |
| --- | --- |
| Proprietário | Criar/editar/concluir tarefas, checklist, anexos e comentários; criar convites, alterar permissões e revogar/restaurar acesso |
| Editor | Consultar, criar/editar/concluir tarefas, checklist, anexos e comentários |
| Visualizador | Consultar tarefas, calendário, arquivos, comentários e histórico |

Cada lista possui calendário próprio. Comentários podem pertencer à lista inteira ou a uma tarefa. O histórico registra ator, horário, ação e valores anteriores/novos de edições. A identidade é a credencial do convite, associada ao nome escolhido pelo proprietário; não há autenticação individual por senha nem verificação de titularidade do e-mail.

Mudanças chegam por **long polling**: a conexão aguarda até 25 segundos e é liberada imediatamente quando há nova revisão. O cliente reconecta enquanto a lista está aberta/em primeiro plano. Toda edição verifica `If-Match`; concorrência gera erro 409, preservando a versão já gravada. Feche e reabra o editor para revisar a versão atual antes de reaplicar sua alteração. Não há sobrescrita silenciosa nem fila de edição offline das listas compartilhadas.

Uma cópia local permite consultar a última versão sem rede; edição exige conexão. A revogação interrompe a próxima consulta e remove o cache da lista naquele cliente, mas não desfaz arquivos ou cópias já baixados. Convites persistem em SecureStore no Android e somente na memória da sessão web; mantenha o link para reabrir depois de recarregar o navegador.

### Servidor e SMTP

O servidor existente agora oferece `/shares` e `/shares/:id/{tasks,invitations,members,comments,attachments}`. Permissões são verificadas no servidor em todas as operações. Cada convite usa 32 bytes aleatórios; apenas seu hash é persistido. Tokens de participantes não acessam o cofre, backups, blobs privados nem outras listas.

Dados colaborativos ficam em `shares.enc` e `shared-files/`, criptografados em disco com AES-GCM e chave derivada do token do servidor. **A colaboração não é criptografada ponta a ponta:** o servidor lê os dados compartilhados para aplicar permissões e registrar alterações. O cofre pessoal continua criptografado no cliente com sua senha. Preserve `GRIMORIO_TOKEN` ao recuperar uma instalação, pois ele também permite abrir os arquivos colaborativos existentes.

Configuração adicional para envio real de e-mail (PowerShell):

```powershell
$env:GRIMORIO_APP_URL = 'grimorio://invite'
$env:GRIMORIO_ORIGIN = 'https://app.exemplo.com'
$env:SMTP_HOST = 'smtp.exemplo.com'
$env:SMTP_PORT = '587'
$env:SMTP_SECURE = 'false' # true para TLS direto, normalmente porta 465
$env:SMTP_USER = 'usuario'
$env:SMTP_PASSWORD = 'senha-do-provedor'
$env:SMTP_FROM = 'Grimório <convites@exemplo.com>'
npm run server
```

Use também `GRIMORIO_TOKEN`, `GRIMORIO_DATA_DIR`, `HOST` e `PORT` conforme a documentação da Sprint 2. Publique a API via HTTPS e distribua o aplicativo Android. `GRIMORIO_APP_URL=grimorio://invite` gera convites para o app instalado; se o cliente de e-mail não tornar o esquema clicável, cole o link em **Link de convite recebido**. `GRIMORIO_ORIGIN` só se aplica ao preview web. O proxy deve aceitar corpos de pelo menos 16 MB e permitir conexões HTTP de mais de 30 segundos. O processo Node.js é único por diretório de dados; não use múltiplas instâncias gravando os mesmos arquivos.

Sem SMTP ou em falha de entrega, o convite continua utilizável por link e a interface informa que o e-mail não foi enviado. Links web guardam a credencial no fragmento `#invite=`; no Android, o esquema `grimorio://invite` abre o app. O campo de colagem também aceita links web em uma instalação Android. Limites iniciais: 200 tarefas, 100 convites e 50.000 eventos de histórico por lista.

## Voz e build Android

Foram adicionados `expo-document-picker`, `expo-file-system`, `expo-audio`, `expo-sharing`, `expo-linking` e `expo-speech-recognition` compatíveis com SDK 57. `app.json` registra os plugins e o esquema `grimorio`.

O reconhecimento nativo exige um build próprio, pois `expo-speech-recognition` não está no Expo Go:

```powershell
npm ci
npm run android:prebuild
npm run android
```

Também é possível usar `npm run android:apk`. No navegador, áudio/transcrição dependem de APIs compatíveis e de HTTPS ou localhost. Permissão recusada ou serviço indisponível produz erro visível; a digitação continua disponível.

## Verificações

- `npm test`: 53 testes de domínio/persistência/criptografia, incluindo captura em português, viradas de data, calendário, validação, integridade de anexos e arquivo de 5 MB.
- `npm run test:server`: 6 testes HTTP, incluindo permissões, isolamento de credenciais, conclusão por participante, comentários, histórico, concorrência, atualização imediata, revogação, persistência, anexos de 5 MB e entrega de convite com transportador de e-mail simulado.
- `npm run typecheck`: aplicação e testes.
- `npx expo export --platform web --output-dir dist/web` e `npx expo export --platform android --output-dir dist/android`: bundles.
- `npx expo config --type prebuild --json`: resolução dos plugins e permissões nativas.
- Navegador com servidor local: proposta de sexta às 14h, revisão e salvamento de três subtarefas; importação de CSV pelo seletor; gravação de nota com uma fonte de áudio sintética; persistência e sincronização criptografada dos dois arquivos; criação de lista/convite; conclusão e comentário por participante; recebimento de alteração remota sem recarregar; seleção de dia no calendário mensal.

Validação em aparelho Android, reconhecimento de fala com microfone real, serviço SMTP real e implantação pública precisam ser executados no ambiente de destino. Não há suíte E2E automatizada; o script legado `test:e2e` foi removido por não ter implementação.
