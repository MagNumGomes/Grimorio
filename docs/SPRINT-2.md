# Sprint 2 — rotina, continuidade e organização

## Uso

Na tela inicial, abra **◷ Foco**. O formulário de tarefa reúne os atributos em seções expansíveis; em **Rituais → Matriz**, consulte os quatro quadrantes de urgência/importância. Desfazer/refazer e Arquivo ficam no menu **Mais**. A [revisão mobile](REVISAO-SPRINTS-MOBILE.md) registra o parecer de requisitos e as mudanças de interface.

| História (ID do detalhamento original) | Fluxo entregue |
| --- | --- |
| US05 | Recorrência diária, semanal, mensal, anual e a cada X dias; intervalo, fim e datas excluídas. Concluir gera uma próxima ocorrência; editar o prazo reagenda apenas a atual; “Pular esta ocorrência” arquiva sem conceder XP. Fins de mês e anos bissextos preservam a data âncora. |
| US06 | Operações locais offline; sincronização automática ao reconectar, ao voltar ao app, após alterações e a cada minuto enquanto o app executa. Backend Node.js, revisões otimistas, exclusões propagadas, conflitos preservados e backup diário remoto criptografado. |
| US07 | Até dez alertas por tarefa, em minutos antes do prazo; notificações locais Android, push opcional, sugestões por histórico e horários livres da agenda, geofence de entrada com consentimento explícito. |
| US08 | Energia necessária e contexto por tarefa, importância/urgência explícitas; energia atual inferida por horário e conclusões anteriores, com substituição manual nas preferências. Pontuação explicada no card. |
| US09 | Até três tarefas prioritárias para hoje/atrasadas/sem prazo, Pomodoro configurável, pausa de dez minutos ou personalizada, tela de foco profundo, tela acordada e acesso ao Não Perturbe do Android. XP, níveis e insígnias. |
| US15 (rank 10) | Notas com títulos, listas, negrito, itálico e código; tags com cor, filtro por tag, pasta e datas; busca em título, descrição, notas, comentários e tags; matriz de Eisenhower. |
| US16 (rank 11) | Conclusão com tempo real opcional e dificuldade; cronômetro livre/automático, atividade paralela independente, sessões persistidas, histórico por período/categoria/prioridade, precisão das estimativas e linha do tempo. |
| US17 (rank 12) | Salvar a versão gravada de uma tarefa como modelo, instanciar para hoje e excluir modelos. Novos IDs, checklist reiniciado e medições zeradas. |
| US21 (rank 13) | Pasta diretamente na tarefa, projetos adicionais, mover pasta de projeto, arquivar/restaurar tarefas e projetos. Arquivar projeto preserva vínculos e tarefas; excluir desvincula todos os projetos afetados atomicamente. |
| US22 (rank 14) | Temas Arcano/Floresta/Oceano, modo noturno manual ou por horário, densidade confortável/compacta e layout inicial lista/Kanban/matriz. |
| US23 (rank 15) | Meta mínima diária, metas anuais/semestrais desdobradas em objetivos trimestrais/mensais e tarefas diárias. Pontos por conclusão, bônus por prioridade alta e atraso, níveis e insígnias derivados do estado. |
| US25 (rank 16) | Desfazer/refazer até vinte mutações locais, persistidas entre reinícios, incluindo exclusão, conclusão e geração da próxima ocorrência. |

O backlog original mistura IDs pré-consolidação e ranks novos. A tabela acima mantém os IDs da seção de aceitação da Sprint 2 e explicita a correspondência.

### Regras de continuidade

- Uma tarefa recorrente precisa de prazo. A próxima ocorrência parte do calendário original, não do momento em que foi concluída. Reabrir e concluir novamente não duplica a ocorrência seguinte.
- Cronômetros persistem horários de início/fim; não dependem de manter um `setInterval` ativo em segundo plano. O foco para no limite planejado; ao retornar, a sessão vencida é consolidada no repositório. A atividade paralela mantém sua própria duração.
- A precisão de cada estimativa é `min(estimado, real) / max(estimado, real)`, expressa em percentual; a tela mostra a média dos registros medidos no filtro atual.
- XP: 10 por conclusão, +10 para prioridade alta e +5 se concluída após o prazo. Pular não concede pontos; reabrir/desfazer recalcula o progresso sem duplicar recompensas.
- As pastas são nomes simples, sem hierarquia de pastas. A hierarquia está nas metas.
- Sincronização que incorpora mudanças remotas limpa as pilhas locais de desfazer/refazer, evitando aplicar snapshots antigos sobre trabalho remoto. Restaurações de backup podem ser desfeitas antes de uma nova incorporação remota.

## Servidor de sincronização e backup

O servidor incluído é um **cofre pessoal por implantação**, com token compartilhado entre seus dispositivos. Requer Node.js 22+, um processo único e armazenamento persistente. Não é um serviço multiusuário. Não depende de credenciais de um provedor de nuvem específico.

### Executar localmente (PowerShell)

```powershell
$env:GRIMORIO_TOKEN = (node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))")
$env:GRIMORIO_DATA_DIR = 'C:\GrimorioData'
$env:GRIMORIO_ORIGIN = 'http://localhost:8081'
$env:PORT = '3001'
npm run server
```

Guarde o token gerado para configurá-lo nos clientes. O bind padrão é `127.0.0.1`; use `HOST` se necessário. Para publicar em nuvem, execute o mesmo serviço com um volume persistente e proxy HTTPS, configure a origem web exata em `GRIMORIO_ORIGIN` e mantenha o token nas variáveis do ambiente. O diretório de dados não deve ser servido como conteúdo público.

No aplicativo, abra **Nuvem**, informe URL, token e uma senha de criptografia com pelo menos 12 caracteres. Use os mesmos valores em todos os dispositivos. HTTP só é aceito para `localhost`, `127.0.0.1` e `10.0.2.2` (emulador Android). A política de rede do build Android pode exigir HTTPS mesmo em desenvolvimento.

No Android, URL/token/senha ficam em Expo SecureStore. No navegador, permanecem somente em memória e precisam ser informados novamente após recarregar. A senha não é enviada ao servidor e não existe recuperação dela pelo backend.

### Protocolo e conflitos

- `GET /state`: revisão e documento criptografado.
- `PUT /state`, com `If-Match`: gravação condicional; revisão desatualizada retorna `409` e o cliente refaz a mesclagem.
- `GET /backups`: datas disponíveis; `GET /backups/AAAA-MM-DD`: envelope daquela data.
- `POST /reminders`: registro/substituição dos alertas push de um dispositivo.
- Todas as rotas de dados exigem `Authorization: Bearer TOKEN`. CORS aceita somente a origem configurada.

Cada coleção é mesclada por ID e `updatedAt`; empates usam comparação determinística. Exclusões são registradas como tombstones. Até cem divergências de registros ficam no histórico local de conflitos; a tela mostra as duas versões e permite recuperar uma tarefa como **nova cópia**. Não há mesclagem caractere a caractere de notas. Relógios corretos nos dispositivos são importantes para escolher a alteração mais recente.

O cliente cifra o snapshot inteiro com **AES-256-GCM**, nonce aleatório de 96 bits, salt aleatório de 128 bits e chave derivada por **PBKDF2-SHA256 (210.000 iterações)**. O servidor recebe apenas o envelope. Alteração do ciphertext ou senha incorreta impede a restauração antes de qualquer gravação local.

Uma cópia por dia UTC é criada na primeira gravação do dia ou pela manutenção a cada minuto, usando o último estado sincronizado. O servidor precisa estar em execução; dados ainda offline entram depois da reconexão. As cópias não são apagadas automaticamente. O documento local AsyncStorage continua sem criptografia. A fila local e as gravações por arquivo temporário/rename protegem contra gravações parciais; não há coordenação entre múltiplos processos do servidor ou múltiplas abas usando o mesmo AsyncStorage.

## Android: notificações, agenda, GPS e foco

1. Gere um novo build após instalar as dependências (`npm run android` ou `npm run android:apk`). Os plugins de notificações, localização, agenda e SecureStore estão configurados.
2. Em **Preferências**, toque em **Ativar notificações locais**. Alertas são reconciliados após alterações, conclusões, arquivamento e desfazer/refazer. São agendados os cem próximos alertas locais; o app atualiza a janela conforme executa.
3. Para geofences, selecione o local no formulário e autorize acesso em segundo plano em Preferências. O raio deve estar entre 100 e 10.000 metros; até cem regiões podem estar ativas. Entrada na região só avisa para tarefas pendentes e não arquivadas.
4. **Sugerir alerta pela agenda e histórico** pede acesso à agenda Android, evita sobreposições e usa os horários de conclusões anteriores. No navegador usa apenas o histórico local. Um prazo futuro é necessário para adicionar a sugestão.
5. Foco profundo oculta a barra de navegação quando suportado pelo sistema, oculta a barra de status e mantém a tela acordada enquanto a tela de foco está aberta. O botão de Não Perturbe abre as opções do Android; o aplicativo não altera essa política automaticamente.

### Push opcional

Push usa Expo Push Service/FCM e requer projeto EAS e credenciais Firebase Android do proprietário:

- Defina `EAS_PROJECT_ID` e `GOOGLE_SERVICES_JSON` (caminho do arquivo) ao gerar o build. `app.config.ts` incorpora esses valores; `google-services.json` está ignorado pelo Git.
- Configure a credencial FCM V1 do projeto no EAS; gere um build Android próprio (perfil `preview` em `eas.json`, se usar EAS Build).
- Conecte o servidor em **Nuvem** e registre o `projectId` em **Preferências → Registrar este dispositivo para push**.
- O servidor verifica alertas a cada minuto e envia mensagem genérica, sem título da tarefa. Tokens e horários são metadados operacionais armazenados pelo servidor, separados do documento criptografado. Até quinhentos alertas futuros por dispositivo são publicados a cada sincronização.

Notificações em segundo plano, geofences, FCM e políticas de foco dependem de permissões, bateria, versão do Android e configuração do build. O navegador serve para validar os fluxos locais e a sincronização; não implementa service worker de notificações ou GPS em segundo plano. O app encerrado não executa sincronização contínua: retoma ao abrir/reconectar, enquanto notificações previamente agendadas ficam com o sistema e push com o servidor.

## Verificações

```bash
npm run typecheck
npm test
npm run test:server
npx expo export --platform web
npx expo export --platform android
```

Em 19/10/2026: 46 testes de domínio/persistência/criptografia e um teste de integração HTTP aprovados; checagem TypeScript e geração dos bundles web/Android aprovadas. Verificação no navegador cobriu criação com recorrência/notas/tags, conclusão e próxima ocorrência, desfazer, início do foco, troca de tema/modo noturno, sincronização e consulta/restauração de backup criptografado com servidor local. A restauração também recuperou uma sessão vencida, consolidada uma única vez no tempo real.

A geração do bundle Android não substitui a instalação de APK nem testes em dispositivo. Não foi feita implantação em uma conta de nuvem ou validação de FCM/geofences/Não Perturbe em aparelho real. O comando legado `test:e2e` foi removido por não ter suíte configurada; `npm run check` reúne a tipagem e os testes de domínio, infraestrutura e servidor.
