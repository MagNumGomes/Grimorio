# Manual do usuário — Grimório

**Plataforma:** Android · **Atualização:** 22/11/2026

O Grimório ajuda a organizar tarefas, projetos e metas, acompanhar o tempo e manter o foco. No aplicativo, uma tarefa também é chamada de **ritual**.

## Índice

1. [Primeiros passos](#1-primeiros-passos)
2. [Navegação](#2-navegação)
3. [Criar e acompanhar tarefas](#3-criar-e-acompanhar-tarefas)
4. [Organizar e encontrar tarefas](#4-organizar-e-encontrar-tarefas)
5. [Rotinas e lembretes](#5-rotinas-e-lembretes)
6. [Captura, voz e anexos](#6-captura-voz-e-anexos)
7. [Foco e registro de tempo](#7-foco-e-registro-de-tempo)
8. [Histórico, modelos e metas](#8-histórico-modelos-e-metas)
9. [Personalização](#9-personalização)
10. [Sincronização e backup](#10-sincronização-e-backup)
11. [Listas compartilhadas](#11-listas-compartilhadas)
12. [Dúvidas e solução de problemas](#12-dúvidas-e-solução-de-problemas)

## 1. Primeiros passos

1. Obtenha o APK do Grimório com o responsável pelo projeto e abra-o no celular.
2. Se solicitado, autorize o Android a instalar aplicativos pela origem utilizada.
3. Conclua a instalação e abra **Grimório**.
4. Toque em **+ Novo ritual**, preencha uma tarefa e salve.

Tarefas pessoais, projetos e registros locais podem ser usados sem internet e sem configurar um servidor. Sincronização, backup remoto e colaboração precisam de configuração adicional.

O aplicativo solicita acesso a microfone, arquivos, notificações, calendário ou localização conforme o recurso utilizado. Para gerar o APK, consulte as [instruções no README](../README.md).

## 2. Navegação

| Área | Para que serve |
| --- | --- |
| **Hoje** | Consultar tarefas com prazo para hoje, incluindo as concluídas. |
| **Rituais** | Consultar tarefas e alternar entre Lista, Quadro e Matriz. |
| **Projetos** | Agrupar tarefas e acompanhar o progresso. |
| **Agenda** | Consultar prazos nas visões diária, semanal e mensal. |
| **Foco** | Acessar cronômetros, Histórico, Modelos, Metas, Preferências e Nuvem. |
| **Capturar** | Criar tarefas por texto ou voz. |
| **Mais** | Abrir arquivo, listas compartilhadas e ações de desfazer/refazer. |

## 3. Criar e acompanhar tarefas

### Criar ou editar

1. Toque em **+ Novo ritual**. Para editar uma tarefa existente, use a ação de edição do cartão.
2. Informe título, categoria, prioridade, prazo e esforço estimado em minutos.
3. Expanda as seções do formulário para acrescentar detalhes.
4. Salve pelo botão no rodapé. Se houver erro, corrija o campo indicado e tente novamente.

Exemplo: **Estudar para a prova**, categoria **Estudos**, prioridade **Alta**, prazo amanhã e esforço de **50 minutos**.

### Subtarefas, notas e comentários

- No formulário, crie subtarefas e organize sua hierarquia. Elas podem ter status e prazos próprios.
- Expanda o checklist no cartão para marcar os passos concluídos; o andamento dos itens pode atualizar o estado da tarefa principal.
- Em **Notas e tags**, registre notas com `**negrito**`, `*itálico*`, `# título` ou `- lista`.
- Para registrar uma observação cronológica, preencha autor e novo comentário, toque em **Registrar comentário no histórico** e salve a tarefa.

### Iniciar, concluir e arquivar

- Use **Iniciar** para colocar uma tarefa em andamento e **Concluir** ao terminá-la.
- Na conclusão, informe o tempo real e a dificuldade quando solicitado. Esses registros ajudam nas futuras sugestões de esforço.
- Use **Arquivar** para retirar uma tarefa da lista ativa. Abra **Mais → Arquivo** para restaurar ou excluir itens arquivados.
- Para corrigir uma ação recente, abra **Mais → Desfazer**. Use **Refazer** para reaplicá-la. O histórico mantém até 20 ações locais; mudanças remotas podem limpar essa sequência.

Arquivar conserva a tarefa para consulta; excluir remove o item. O registro de uma conclusão anterior pode continuar no histórico mesmo após a exclusão da tarefa.

## 4. Organizar e encontrar tarefas

### Lista, Quadro e Matriz

- **Lista:** consulte cartões e use filtros ou ordenação.
- **Quadro:** acompanhe as colunas A Fazer, Em Andamento e Concluído. Mude o estado pelos botões dos cartões; arrastar entre colunas ainda não está disponível.
- **Matriz:** distribua tarefas por urgência e importância. Esses atributos são definidos em **Organização e prioridade**, no formulário.

A ordenação sugerida considera prazo, prioridade, esforço, energia e contexto por regras automáticas. Você também pode escolher outra ordenação.

### Projetos e pastas

1. Abra **Projetos** e toque em **+ Novo projeto**.
2. Preencha os dados e salve.
3. Ao editar uma tarefa, selecione os projetos em **Organização e prioridade**. Uma tarefa pode participar de mais de um projeto.
4. Acompanhe o avanço pelos indicadores de progresso.

Crie pastas pelo campo **Nova pasta** e pelo botão **Criar pasta**. Para associar uma tarefa, preencha **Pasta da tarefa** no formulário ou use o arraste entre pastas na área correspondente. Pastas são agrupamentos simples, sem subpastas.

### Pesquisa, filtros e agenda

- Use a busca para localizar conteúdos das tarefas, incluindo notas e comentários pessoais.
- Combine filtros de status, categoria, prioridade, projeto, pasta e datas. Limpe os filtros se uma tarefa não aparecer.
- Em **Notas e tags**, informe marcadores separados por vírgula. Exemplo: `estudo:#778b72, prova:#c08050`.
- Na **Agenda**, alterne entre dia, semana e mês e selecione uma data para consultar ou iniciar uma tarefa com aquele prazo.

O calendário mostra ocorrências já criadas. Comentários de listas compartilhadas são consultados na própria lista, não na busca pessoal.

## 5. Rotinas e lembretes

### Repetir uma tarefa

1. Abra a tarefa e expanda **Repetição e lembretes**.
2. Em **Repetir**, escolha diária, semanal, mensal, anual ou a cada X dias.
3. Ajuste o intervalo e, se necessário, a data final.
4. Para excluir dias específicos, preencha **Pular datas** com datas `AAAA-MM-DD` separadas por vírgula.
5. Salve. Ao concluir a ocorrência, o aplicativo gera a próxima conforme a regra.

Para ignorar apenas a ocorrência atual, abra sua edição e toque em **Pular esta ocorrência**. Para ajustar o prazo atual, edite sua data; confira também a regra da série.

### Receber alertas

1. Em **Foco → Preferências**, toque em **Ativar notificações locais** e autorize o Android.
2. Na tarefa, informe os minutos antes do prazo. Exemplo: `0, 15, 60` gera alertas no horário, 15 minutos antes e uma hora antes.
3. Salve a tarefa.

**Sugerir alerta pela agenda e histórico** consulta a agenda mediante permissão. Para lembrar ao chegar a um local, use **Lembrar ao chegar ao local atual (GPS)**, ajuste nome/raio e autorize geofences em segundo plano nas Preferências.

Push é uma configuração adicional: o responsável pelo projeto deve fornecer o Project ID EAS e configurar o serviço. Alertas dependem das permissões e das restrições de bateria/segundo plano do Android.

## 6. Captura, voz e anexos

### Criar por texto ou voz

1. Toque em **Capturar**.
2. Digite uma descrição, por exemplo: “Estudar amanhã às 18h”, ou use **Ditar tarefa por voz (pt-BR)**.
3. Termine a transcrição antes de prosseguir.
4. Escolha **Interpretar e revisar passos**, selecione os passos desejados e toque em **Revisar no formulário completo**.
5. Confira título, data e subtarefas e salve.

Também é possível usar **Criar tarefa automaticamente com data e subtarefas**. Essa ação cria a tarefa diretamente; abra-a depois para conferir a interpretação. O reconhecimento no dispositivo depende da disponibilidade do serviço/modelo de fala no celular.

### Acrescentar arquivos e áudio

Na seção de anexos do formulário, selecione um arquivo ou grave uma nota de voz. Autorize o acesso solicitado, finalize a gravação ou importação e salve a tarefa. O aplicativo informa formatos ou tamanhos não aceitos.

Uma nota de voz fica como anexo de áudio; o ditado transforma fala em texto para criar a tarefa.

## 7. Foco e registro de tempo

1. Abra **Foco** e escolha uma tarefa.
2. Use **Pomodoro** para um período definido ou **Cronômetro livre** para contar o tempo sem duração prevista.
3. Ao terminar, toque em **Encerrar e registrar tempo**.
4. Use **Pausa de 10 minutos** ou a pausa personalizada antes de iniciar outro período.

**Ativar Foco do Dia e iniciar Pomodoro** inicia uma sessão e restringe a visualização ao foco. **Modo tela cheia desta tarefa** concentra a tela em uma atividade. Uma **atividade paralela** registra separadamente algo como ouvir um podcast.

### Foco profundo

1. Selecione a opção de foco profundo.
2. Caso solicitado, autorize o acesso a **Não Perturbe** nas configurações Android e volte ao aplicativo.
3. Na tela cheia, você também pode escolher **Fixar o aplicativo na tela** e confirmar no Android.
4. Ao terminar, use **Desbloquear foco profundo** para restaurar notificações e navegação. Se fixou a tela, siga o gesto ou combinação de botões que o próprio Android informa para desafixá-la.

Esse recurso precisa do APK com o módulo nativo atualizado. A duração do foco e das pausas é ajustada em **Preferências**.

## 8. Histórico, modelos e metas

### Consultar o histórico

Em **Foco → Histórico**, pesquise por conteúdo e filtre por período de conclusão, categoria ou prioridade. Compare tempo estimado, tempo real e dificuldade. **Abrir tarefa original** fica disponível enquanto a tarefa ainda existir.

### Reutilizar um modelo

1. Crie e salve a tarefa que servirá de base.
2. Abra sua edição e toque em **Salvar versão gravada como modelo**. Alterações ainda não salvas não entram no modelo.
3. Vá a **Foco → Modelos** e toque em **Instanciar modelo com 1 toque**.
4. Edite a nova tarefa para ajustar o prazo e outros detalhes.

### Criar uma meta

1. Abra **Foco → Metas**.
2. Informe título, período, quantidade de tarefas e prazo.
3. Se necessário, selecione um objetivo superior.
4. Escolha se deseja desdobrar automaticamente e toque em **Criar meta estratégica**.
5. Vincule tarefas pelo campo **Meta vinculada**, no formulário da tarefa.

O desdobramento gera metas intermediárias e ações genéricas editáveis. Revise o plano para adequá-lo ao objetivo. Acompanhe também a meta diária, XP e insígnias disponíveis.

## 9. Personalização

Em **Foco → Preferências**, ajuste:

- Tema: **Arcano**, **Floresta** ou **Oceano**.
- Modo noturno: ativado, desativado ou por horário.
- Densidade e layout inicial.
- Energia e contexto atual para as sugestões.
- Meta mínima diária e duração do foco/pausa.
- Cronômetro automático ao iniciar uma tarefa.

Nos campos que exibem um botão **Salvar**, toque nele após alterar o valor.

## 10. Sincronização e backup

### Conectar ao servidor

1. Solicite ao responsável pela instalação a URL HTTPS e o token de acesso.
2. Abra **Foco → Nuvem**.
3. Preencha a URL, o token e uma senha de criptografia com pelo menos 12 caracteres.
4. Toque em **Conectar e sincronizar** e aguarde a confirmação.
5. Para acessar o mesmo cofre em outro aparelho, use as mesmas configurações e senha.

Guarde a senha: ela é necessária para abrir os dados criptografados. A sincronização acontece ao reconectar, retornar ao aplicativo e durante sua execução; não depende de execução contínua com o app encerrado.

### Restaurar dados

1. Em **Nuvem**, toque em **Consultar backups diários**.
2. Escolha **Restaurar backup de [data]**.
3. Aguarde a confirmação e confira as tarefas restauradas. A restauração pode ser desfeita pela ação de desfazer.

O backup remoto contém o último estado sincronizado. Se aparecer um conflito, confira as versões e use a recuperação dos campos locais ou remotos quando disponível.

Os dados pessoais locais ficam no celular sem criptografia do documento. O cofre remoto é criptografado no cliente. Antes de limpar os dados do aplicativo ou desinstalá-lo, confira se os dados necessários foram sincronizados.

## 11. Listas compartilhadas

### Criar e convidar

1. Configure a conexão em **Nuvem**.
2. Abra **Mais → Listas compartilhadas e convites**.
3. Informe o nome da lista, seu nome no histórico e selecione as tarefas.
4. Toque em **Criar lista com tarefas selecionadas**.
5. Informe o participante e escolha **Visualização** ou **Editar e concluir**.
6. Toque em **Gerar convite / enviar e-mail** e compartilhe o link individual. O envio por e-mail exige SMTP configurado pelo responsável pelo servidor.

### Participar

1. Abra **Listas compartilhadas e convites**.
2. Cole o link recebido em **Link de convite recebido** e toque em **Abrir convite**.
3. Consulte a lista ou seu calendário. Com permissão de edição, altere/conclua tarefas e publique comentários.
4. Use **Baixar anexos desta lista** para disponibilizar os arquivos no dispositivo.

As listas contêm cópias independentes das tarefas pessoais. Alterar uma tarefa pessoal não atualiza automaticamente sua cópia compartilhada. Edições compartilhadas exigem conexão; o conteúdo já carregado pode ser consultado em cache.

O proprietário pode alterar permissões ou revogar acesso. Cada link identifica um participante; compartilhe-o apenas com seu destinatário. A colaboração é cifrada no servidor, mas não usa criptografia ponta a ponta.

## 12. Dúvidas e solução de problemas

| Situação | O que fazer |
| --- | --- |
| Uma tarefa não aparece | Limpe filtros; confira Hoje, prazo, pasta, projeto e Arquivo. |
| Uma alteração não foi salva | Confira a mensagem no formulário, corrija os campos e toque em salvar novamente. |
| Não consigo arrastar no Kanban | Use os botões de mudança de estado dos cartões. |
| O ditado não funciona | Confira a permissão do microfone e o serviço de reconhecimento de fala. Se o modo no dispositivo não estiver disponível, desative essa opção e tente com internet. |
| Um lembrete não chega | Confira prazo futuro, minutos de antecedência, permissão de notificações e restrições de bateria. Push exige configuração do serviço. |
| O lembrete por local não funciona | Confira GPS, permissão em segundo plano e autorização de geofences nas Preferências. |
| Não Perturbe não é ativado | Autorize o acesso nas configurações Android e confirme que instalou o APK atualizado. |
| A sincronização falha | Confira internet, URL HTTPS, token, senha e disponibilidade do servidor com o responsável. |
| O convite não permite edição | Solicite ao proprietário a permissão Editar e concluir; confira também a conexão. |
| O convite não chegou por e-mail | Peça o link diretamente e solicite ao responsável verificar o serviço SMTP. |
| Um anexo compartilhado não abre | Use Baixar anexos desta lista; o proprietário pode reenviar anexos locais pendentes. |

Ao comunicar um problema, informe a versão do Android, a ação realizada e a mensagem exibida. Não envie senha de criptografia, token ou links de convite em relatos públicos.

Para consultar as funcionalidades planejadas e os limites de validação da versão, veja o [Product Backlog](PRODUCT-BACKLOG.md) e a [Análise de requisitos](ANALISE-REQUISITOS.md). A configuração técnica está na [Arquitetura](ARCHITECTURE.md).
## Novidades da Sprint 3

As ferramentas novas ficam em **Mais → Relatórios, planejamento, importação e apresentação**. Dependências e prioridade relativa ficam na edição da tarefa; responsáveis, nas listas compartilhadas. O Quadro permite arrastar pela alça `⠿` até o cabeçalho de destino. O widget Android requer reinstalar uma versão recompilada.

Consulte [Sprint 3](SPRINT-3.md) para exemplos de CSV, conexão Google Tasks, cronogramas, slides, imagens e limites atuais.

## Sua jornada arcana: XP, níveis e insígnias

Na lista de rituais e em **Foco**, o cartão **Sua jornada arcana** mostra experiência, nível e meta diária. Toque em **Como ganhar XP?** para ver regras, exemplos e requisitos das três insígnias.

Concluir uma tarefa rende **10 XP**, com **+10 XP** por prioridade Alta e **+5 XP** por retomada após o prazo. A cada **100 XP**, você sobe um nível, começando no nível 1. A tela de conclusão detalha a recompensa prevista antes da confirmação. Meta diária conta conclusões feitas hoje e não concede XP extra.

As insígnias são **Primeiro ritual** (1 conclusão), **Constância** (10 conclusões) e **Mestre do foco** (500 XP). Reabrir ou excluir tarefas recalcula os pontos; arquivar os mantém. Nenhuma ferramenta depende do seu nível. Mais detalhes e propostas em [UI arcana](UI-ARCANA.md).
# Palavras do Grimório: guia rápido

Os nomes arcanos acompanham funções comuns. Você pode consultar **Mais → Guia de palavras e símbolos** a qualquer momento; as telas também explicam seus termos.

| Nome na interface | Significado |
| --- | --- |
| Ritual | Tarefa que você quer realizar. |
| Capítulo | Projeto que reúne tarefas. |
| Sigilo | Símbolo escolhido para identificar um projeto; o anel mostra seu progresso. |
| Selo de conclusão | Marca visual de tarefa concluída; uma ocorrência pulada tem outro rótulo. |
| Santuário | Área de foco e cronômetros. Pomodoro é uma sessão com duração definida, seguida de pausa. |
| Escriba | Assistente local de captura por texto e voz, que prepara um rascunho. |
| Observatório | Relatórios de produtividade com seus dados registrados. |
| Crônicas | Histórico e arquivo, em áreas separadas. Arquivar não significa concluir. |
| Fórmula | Modelo reutilizável que cria uma tarefa para hoje com passos reiniciados. |
| Reserva de energia | Comparação de esforço estimado com tempo disponível, em minutos. |
| Encadeamento | Dependências: tarefas que precisam terminar antes de outras. |
| Pergaminho compartilhável | Imagem da lista de tarefas para compartilhar. |
| XP / insígnia | Pontos de experiência / marca de progresso. Consulte “Como ganhar XP?” na jornada. |

**Para começar:** toque em **Nova tarefa**, informe o título e salve. Use **Foco** para trabalhar com um cronômetro. Encerrar uma sessão registra tempo; concluir a tarefa é uma ação separada. Os nomes temáticos não exigem etapas adicionais.
