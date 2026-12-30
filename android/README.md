# O Sistema — app Android

Casca nativa do app web. Abre o app publicado (`https://sousadiogenesdaniel-hub.github.io/sololeveling/`)
num WebView preso a esse endereço e adiciona o que o navegador não faz:

- **Bloqueio de apps na Zona de Penalidade**: WhatsApp, WhatsApp Business, Gmail, Instagram, TikTok, YouTube,
  Facebook, X (2.4), Netflix, Crunchyroll, Prime Video, Spotify e Chrome (1.9). O toque de recolher cobre os mesmos. A lista é **fixa** no código Android: não dá para
  desmarcar apps pela página, e bancos, telefone e Ajustes nunca podem entrar nela.
- **Bloqueio mesmo sem abrir o app:** todo dia às 07:05 (logo depois do modo dormir do jogador) o Android confere
  os dias anteriores: se algum dia cobrado passou sem missão, deduz a falta sozinho e bloqueia
  (`Prefs.missed` e `Scheduler.nextCheck`, cobertas por testes). Fora da penalidade nada fica rodando; durante a
  penalidade, um serviço com notificação cobre os apps bloqueados e, ao começar, olha as últimas horas para
  saber qual app já está aberto.
- **Desbloqueio de emergência**: espera de 10 min depois do pedido (dá para desistir), libera 15 min, 1 por dia,
  custa XP e Ouro. **Desligar o bloqueio só vale 24 h depois** do pedido.
- **Rastreamento de atividade com a tela bloqueada** (caminhada, corrida, trilha, bike): um serviço de
  localização com a notificação "Rastreando" soma a distância pelo GPS do aparelho, com as mesmas regras do app web
  (precisão até 35 m, ignora ruído parado e trechos rápidos demais: a pé 30 km/h, bike 70 km/h; `Percurso`,
  coberto por testes). Só roda enquanto você rastreia; não guarda o trajeto. Se o Android fechar o app no meio,
  o percurso fica salvo e continua ao abrir de novo. **Pausar/Retomar** pelo app ou pelo botão da notificação: na
  pausa o GPS desliga, o tempo parado não conta e, ao retomar, o percurso recomeça do ponto atual.
- **Passos** (2.2): na caminhada, trilha e corrida rastreadas, o serviço lê o contador de passos do próprio celular
  (`TYPE_STEP_COUNTER`, o mesmo que o app de saúde usa) e soma só a diferença entre as leituras, fora da pausa
  (`Rastreio.somaPassos`, testada em `PassosTest`). Pede a permissão "Atividade física" ao começar; sem ela, rastreia
  do mesmo jeito, só sem passos. Os passos aparecem na notificação, na tela do rastreamento e ficam na atividade salva.
- **O 1 km mais rápido** (3.0): na corrida rastreada, uma janela de 1 km anda junto com o percurso (`Percurso.km1`, coberto por
  testes). Alimenta a Força de quem está numa trilha só de corrida. A pausa começa uma janela nova.
- **Anki** (3.0): com a permissão do jogador, lê pela API oficial do AnkiDroid quantos cards faltam no baralho escolhido. Confere
  ao abrir o app, nos alarmes do vigia, às 23h50 e às 3h50 (o dia do Anki vira às 4h; `Anki`, coberto por `AnkiTest`).
- **Lembrete** à noite se a missão do dia não foi feita. Backup salvo em Downloads.
- **Toque de recolher** (1.8): 20h às 8h, o vigia cobre os apps de vício (lista da penalidade + Chrome) com a opção de
  pagar Ouro e XP (15 min, preço dobrando por noite; mesma lista da penalidade; regras em `Toque`, cobertas por `ToqueTest`), vencer o impulso
  ou sair. As cobranças ficam guardadas e o app web as lança no jogo (`toqueCobrancas`/`toqueConfirmar`). Alarmes às
  20h e às 8h; o vigia dorme com a tela apagada.
- **Passe de viagem** (2.6): o sync manda `passes` (`id`, `noite`, `de`, `ate`) e `Toque.receberPasses` só aceita um
  passe novo que chegou pelo menos 1h55 antes do início (o jogo pede 2 h), com a janela dentro das 20h às 8h e no máximo
  10 h (`Toque.passeAceito`, testada em `ToqueTest`). Passe já aceito continua; o que some da lista foi cancelado.
  Durante o passe, o vigia não cobre `Toque.PASSE_APPS` (Netflix, Crunchyroll, Prime Video). Na Zona de Penalidade o
  bloqueio total vence. O status devolve `toque.passes` e `toque.passeAte`.
- **Troca do descanso** (2.5): o sync manda `restDates` (dias que viraram descanso) e `workDates` (descansos fixos que
  viraram dia de missão); a falta deduzida e o lembrete usam `Prefs.isRest` (testada em `PrefsTest`).
- **X** (2.4): o X (antigo Twitter) e o X Lite entram na lista fixa, na Zona de Penalidade e no toque de recolher.
- **Escrever em vez de abrir** (2.3): a tela do toque de recolher abre o Diário do app web (rota `diario`), com PIN.
- **Meu porquê** (2.0): o app web manda no sync (`frases`) as mensagens curtas (até 90 caracteres) que o jogador
  escreveu para a Zona de Penalidade e para a noite; a tela de bloqueio mostra uma delas, sorteada, abaixo do título
  (`Frases.java`, testada em `FrasesTest`). Ficam só no aparelho.
- **Compartilhar conquistas** (1.7): o card gerado pela página é salvo em Imagens/O Sistema e abre o "Compartilhar"
  do Android (`shareImage`), porque o WebView não tem o compartilhamento da web.

Sem bibliotecas de terceiros: só o SDK do Android.

## Segurança: o que o app pode e não pode

| Permissão | Para quê | O que NÃO permite |
|---|---|---|
| Acesso ao uso | Saber qual app está na frente (nome do pacote) | Ver conteúdo, mensagens ou senhas |
| Sobrepor a outros apps | Desenhar a tela da Zona de Penalidade por cima dos apps bloqueados | Ler a tela ou tocar por você |
| Localização (durante o uso) | Ponto e rastreamento de atividade, com a tela bloqueada só enquanto a notificação "Rastreando" estiver aberta | Localização em segundo plano: o app não pede "permitir o tempo todo" |
| Notificações | Lembrete e aviso da penalidade | Ler notificações de outros apps |
| AnkiDroid: ler os baralhos (3.0, opcional) | Conferir se o baralho escolhido no Salão do Saber foi zerado no dia (`Anki`, só leitura) | O app não lê o conteúdo dos cards nem muda nada no AnkiDroid |

O app **não pede** Acessibilidade, acesso a notificações, SMS, contatos, microfone nem câmera própria.
A página fala com o Android só pelos comandos de `NativeBridge.java`; ela não recebe a lista de apps usados.
Não existe servidor: nada é enviado a lugar nenhum.

## Build

Requer JDK 17+ e Android SDK (platform 35, build-tools 35).

```bash
export SISTEMA_KEYSTORE=/caminho/o-sistema.jks
export SISTEMA_KS_PASS='senha-da-chave'
gradle assembleRelease testReleaseUnitTest lintRelease
cp app/build/outputs/apk/release/app-release.apk ../download/o-sistema.apk
```

Depois atualize `../download/versao.json` (aumente `versionCode` aqui em `app/build.gradle` e lá). O app
avisa sozinho quando há versão nova.

**A chave de assinatura não fica neste repositório (público).** Sem ela não dá para publicar atualizações que
instalem por cima: seria preciso desinstalar e reinstalar (e restaurar o backup).
Foi o que aconteceu na 3.0: a chave antiga se perdeu, e o app passou a ser assinado com uma nova (o arquivo fica com o dono).

## Estrutura

```
MainActivity.java   WebView preso ao site, GPS, câmera/galeria, aviso de versão nova
NativeBridge.java   os únicos comandos que a página pode chamar
Prefs.java          estado do bloqueio e as regras (quando bloquear, emergência, desligar em 24 h)
BlockerService.java serviço que cobre os apps bloqueados enquanto houver penalidade
Scheduler.java      virada do dia, fim do desbloqueio, lembrete; notificações
TrackerService.java GPS da atividade rastreada, com a tela bloqueada
Rastreio.java       estado do rastreamento (salvo a cada ponto)
Percurso.java       soma da distância e da subida (as mesmas regras do app web)
```
- **Alarme de segurança** (2.1): enquanto houver penalidade ou toque de recolher ativo, um alarme exato a cada 15 min
  confere se o vigia continua vivo e religa se o Android (ou o economizador de bateria) tiver matado ele. O vigia não
  roda com a tela apagada; o Diagnóstico mostra se ele está ligado, desde quando, e por que parou da última vez.
