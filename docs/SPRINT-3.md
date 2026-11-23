# Sprint 3 — implementação e validação

## Acesso

Em **Mais → Relatórios, planejamento, importação e apresentação**:

- **Relatórios:** semana (segunda a domingo) ou mês da data escolhida, histórico durável de conclusões, média apenas dos tempos registrados, categorias, anel de pontualidade, pendências vencidas e motivos informados de atraso. Gráficos usam `react-native-svg`.
- **Planejamento:** data inicial, horizonte de 1–90 dias e horas disponíveis por dia. Gera intervalos contínuos por estimativa, prioridade relativa, prioridade e prazo, respeitando predecessoras e início flexível. Consulta os calendários Android mediante permissão ou usa explicitamente só a disponibilidade informada. Mostra tarefas sem espaço e excesso de carga. Salvar preserva prazos, registra horários planejados e permite desfazer; tarefas modificadas durante a revisão invalidam o plano. A agenda e os cartões exibem os horários salvos.
- **Delegação:** informar contatos no formato `nome;categoria;minutos disponíveis`, um por linha. Sugestões consomem a capacidade informada e combinam a categoria. Atribuição efetiva é feita nas listas compartilhadas. Não consulta contatos do telefone nem infere competência automaticamente.
- **Importação:** selecionar ou colar CSV/texto, validar, revisar e confirmar. Até 500 tarefas/1 MB de texto, importadas em uma mutação; um erro impede a confirmação do lote. Texto usa um título por linha. CSV aceita aspas, vírgulas e quebras de linha dentro de campos.
- **Google Tasks:** sincronização manual bidirecional por lista, com paginação, IDs persistentes, revisão ETag e detecção de edições concorrentes. Token OAuth é mantido somente em memória. A lista remota é importada; tarefas locais do filtro atual são exportadas. Campos interoperáveis: título, notas, data e conclusão (em andamento corresponde a pendente no Google). Exclusões remotas são sinalizadas, preservando a cópia local.
- **Slides / imagem:** navegação por projetos ativos e tarefas do filtro atual. Imagens PNG Android contêm até oito tarefas por página, título, categoria, prazo e status; usam `react-native-view-shot` e o compartilhamento nativo.

CSV de exemplo:

```csv
title,description,dueDate,dueTime,priority,category,estimatedMinutes
Revisar relatório,Conferir os números,2026-12-10,17:00,Alta,Trabalho,45
"Estudar, revisar e praticar",Capítulo 3,2026-12-11,,Média,Estudos,60
```

## Dependências, responsáveis e Kanban

- Na edição pessoal, **Dependências e planejamento** permite escolher predecessoras, início flexível, prioridade relativa (-1000 a 1000) e motivo de atraso.
- Ciclos, referências inexistentes e início/conclusão/timer de tarefas bloqueadas são rejeitados pelo repositório. Concluir predecessoras libera as sucessoras sem mutação adicional. Remover uma predecessora exige desvinculá-la primeiro.
- **Listas compartilhadas → Dependências e responsáveis** aplica as mesmas regras no servidor. Responsáveis são o proprietário ou editores ativos. A cópia inicial remapeia dependências para os novos IDs; é necessário incluir todas as predecessoras selecionadas.
- Atribuições geram notificações persistentes visíveis somente ao destinatário. A lista aberta recebe atualizações por long polling; com permissão, o Android mostra avisos locais deduplicados. A próxima abertura recupera avisos não recebidos. **Entrega push com o aplicativo encerrado ainda não está implementada para atribuições.**
- No Quadro, arraste a alça `⠿` até o cabeçalho de destino. Em telas estreitas, os três destinos ficam no topo e a coluna selecionada é exibida abaixo. Botões acessíveis continuam disponíveis. Soltar em Concluído abre o registro de conclusão antes de persistir; cancelar preserva o status. O gesto usa `PanResponder`, equivalência à biblioteca de arraste citada na especificação, a homologar no aceite.

## Widget Android

O plugin `plugins/withCaptureWidget.cjs` gera provider, layout e declaração do widget. Após recompilar e instalar, adicionar **Capturar no Grimório** na tela inicial. O toque abre a captura por `grimorio://capture`, tanto com o aplicativo aberto quanto em inicialização fria. O widget é um atalho de captura; o formulário e o salvamento offline são realizados no aplicativo.

## Limites e aceite pendente

- Google Tasks requer access token com escopo `https://www.googleapis.com/auth/tasks`, obtido em uma autorização OAuth externa. Login integrado, renovação automática, resolução de conflitos pela interface e recuperação idempotente de uma criação remota cuja resposta se perdeu ainda são pendências. Validar conta real e reconexão antes de considerar US21 aceita.
- Planejamento utiliza as horas informadas em todos os dias do horizonte; não há configuração de dias úteis. Eventos externos alterados depois da geração exigem gerar novamente. O plano é local e não cria eventos no calendário externo.
- Motivos de atraso são declarados pelo usuário; não são conclusões causais inferidas. Tempos não registrados não contam como zero na média.
- Homologar em aparelho: widget, captura PNG de textos longos, permissões da agenda/notificações, gesto Kanban e dois participantes simultâneos. Compilação e testes automatizados não substituem esses passos.

## Verificações

- `npm run check`: tipagem e 81 testes (68 domínio/infraestrutura, 8 servidor, 5 tooling) aprovados nesta implementação.
- `npm run android:prebuild`: geração Android concluída com o novo widget e as bibliotecas nativas.
- `gradlew assembleDebug -PreactNativeArchitectures=arm64-v8a`: compilação nativa concluída. APK de desenvolvimento em `android/app/build/outputs/apk/debug/app-debug.apk` (requer Metro para carregar JavaScript).
- Exportação web concluída; verificação no navegador abriu o painel de relatórios e gerou um cronograma, exibindo horários e tarefas sem espaço antes do prazo. Isso não valida os gestos ou integrações Android.
- Testes novos cobrem importação atômica/undo, CSV, ciclos/bloqueios/liberação, persistência, conflitos de agenda, capacidade, relatórios duráveis, sincronização Google simulada e isolamento das notificações de responsáveis.
