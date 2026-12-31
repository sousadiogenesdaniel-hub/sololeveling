# O Sistema

App pessoal de evolução fitness em formato de RPG, inspirado na estética de "janela do Sistema":
missões diárias, XP, níveis, ranks (E a S), Ouro e Zona de Penalidade.

É um PWA: um site que se instala na tela inicial do celular e funciona offline. A versão nova chega ao abrir o
jogo ou ao voltar para ele (de 10 em 10 minutos, no máximo), e a página recarrega uma vez sozinha; se você estiver
com uma janela aberta ou digitando, ela espera o app ir para o fundo (ou voltar dele, no app Android). Em **Mais**,
no fim da lista, aparece a versão do jogo em uso (ex.: v101) e o botão **Procurar atualização**, que busca na hora.
Não tem servidor nem conta. Todos os dados ficam no próprio aparelho (IndexedDB).

## O que tem

| Tela | Conteúdo |
|---|---|
| **Início** | Topo maior, com o título em destaque, Ouro e a energia da classe (rank D em diante); tocar no losango do rank abre o resumo do jogador (foto meta, rank, nível, artefatos, coleção e Janela de Status). Resumo do dia: missão diária (com a barra do caminho até a Dungeon de Rank: o que já foi, o que hoje soma e o que falta), impulso, quantas calorias ainda pode consumir, macros, lembretes de tudo o que ainda dá XP no dia, menos a missão (peso e abdômen, Condição de ontem e de hoje, medidas semanais, meta de calorias, a próxima faixa das atividades extras, dungeons abertas, o estudo do dia), cada um com o prêmio e o atalho para o lugar certo, sequência, contagem para a Loja, peso e dívida do mês. |
| **Missão** | Treino do dia da trilha escolhida, ponto por GPS (entrada e saída), séries para marcar, treino indoor em dia de chuva forte e Dungeon de Rank. |
| **Comida** | **Dieta padrão** que entra sozinha em todos os dias, e **Dia**, onde você altera só aquele dia sem mexer na dieta. Busca na tabela TACO e alimentos próprios pelo rótulo. |
| **Evolução** | Gráficos de peso, abdômen, Proporções do V, calorias consumidas × gastas (com as médias do período: consumo, gasto estimado, déficit e quanto ele dá em kg de gordura por semana, ao lado do ritmo real da balança e da fita), medidas semanais e treinos por semana; quadro de Assiduidade (missões) e quadro da Dieta (verde = na meta ou até 100 kcal acima, a margem de erro; amarelo = de 101 a 200 kcal acima; vermelho = mais de 200 kcal acima; cinza = dia de Loja ou de descanso; a meta de cada dia fica guardada no fechamento); Contadores; e, no fim, o Relatório semanal, com as semanas anteriores. |
| **Mais** | Nesta ordem: Perfil (com o Meu porquê), Condição, Medidas (diárias, semanais e, no fim, as Fotos), Atividades extras, Salão do Saber, Dungeons (com o Registro das vencidas), Salão dos Títulos, Exército (com o nome da classe), Salão dos Artefatos, Diário, Loja, Penalidades, Impulso, Registro do Sistema e Bloqueio de apps. |

## Regras do jogo

- **Treino concluído:** +100 XP e +100 Ouro. Todas as séries marcadas: +20 XP.
- **Medidas do dia** (peso e abdômen): +5 XP. **Condição** de um dia registrada inteira (sono, celular na cama,
  energia e os campos seus marcados como "todo dia"), até o dia seguinte: +5 XP, seja qual for a resposta e o número de campos. **Medidas semanais:** +15 XP cada, até 2 por semana. **Dia dentro
  da meta de calorias:** +20 XP.
- **Gasto do dia** (Início, Comida e Evolução): repouso × 1,2 + a soma de tudo o que foi feito: missão, atividades extras,
  Dungeon de Campo, as outras dungeons (a parte de força pelos itens marcados como feitos, do mesmo jeito que o treino
  abaixo, mais até 30 min do resto do tempo lá dentro como esforço leve; as corridas pelo GPS já entram como atividade)
  e os impulsos vencidos. O Início mostra de onde veio cada parte.
- **Atividades com distância** (caminhada, corrida, trilha): equações do ACSM pela velocidade média. Na corrida, média
  abaixo de 8 km/h conta como corrida com caminhada: o tempo se divide entre correr a 8 km/h e caminhar a 5 km/h (o que
  dá a mesma média), e cada parte paga o seu custo; abaixo de 5 km/h, é tudo caminhada. O registro mostra a parte
  estimada correndo. As corridas antigas foram recalculadas assim.
- **Gasto do treino** (missão e segundo treino, desde a 2.5.1): pelo que o treino pede e você marcou, não pelo tempo
  entre a entrada e a saída. Cada exercício tem o seu MET (Compendium of Physical Activities) e o seu tempo: o alvo em
  minutos (caminhada 3 a 4,5; trote 6; corrida leve 7; ritmo 8,3 a 10,5; tiros 10 com a recuperação à parte), a
  distância no ritmo da fase (equação do ACSM) ou as repetições × 3 s (5 s nas lentas; "cada perna" conta 2×; força
  MET 8, isometria MET 4). Série abaixo do alvo vale 70%; desmarcada, nada. O resto do tempo no local conta como
  esforço leve (MET 2), e os exercícios encolhem se passarem do tempo da sessão. Avaliação, Dungeon de Rank e
  Medição usam um MET médio para a sessão (calistenia 4, corrida 6, academia 5). As kcal são (MET − 1) × repouso por hora ×
  horas. Os treinos antigos foram recalculados assim (os sem séries marcadas, como se o plano inteiro tivesse sido feito).
- **Atividades extras do dia** (somadas; o percurso da Dungeon de Campo não entra): três faixas de +25 XP, em 250, 500
  e mais de 700 kcal (+1, +1 e +2 HP com o Manto do Necromante), no máximo 75 XP, abaixo dos 100 da missão. A atividade
  rastreada pelo GPS conta inteira; a registrada à mão conta metade das calorias para as faixas (o gasto do dia usa o
  valor inteiro). Editar ou excluir recalcula; um dia da regra antiga (+10/+20) editado é acertado pela regra nova. A tela mostra a
  barra do dia até as duas faixas e um diário (como o da Comida): totais da semana e do mês e cada dia com as suas
  atividades, kcal e XP.
- **Guardar para depois:** o celular mede um percurso por vez. Um rastreamento em pausa (inclusive a Dungeon de Campo) pode ser
  guardado para liberar o GPS para a missão ou outra atividade, e depois retomado de onde parou, com a distância e o tempo que
  tinha. Só um fica guardado por vez. A missão oferece guardar sozinha ao tocar em "Sair correndo de casa" ou "Correr agora".
- **Passos** (app Android 2.2): na caminhada, trilha e corrida rastreadas pelo GPS, o app conta os passos com o contador
  do próprio celular (permissão "Atividade física"). Aparecem ao vivo, ficam na atividade salva e somam no diário. Só
  informativo: não muda kcal, XP nem a Dungeon de Campo.
- **Animação de ganho:** todo Ouro e XP ganho aparece: o Ouro cai em moedas girando, tilintando; o XP sobe em aura e
  faíscas azuis, como poder absorvido; os números contam e o contador do topo pulsa. A partir de 50, a animação
  inteira (toque para pular); abaixo disso, a mini: faíscas voando até o contador do topo, sem cobrir a tela. Ganhos
  juntos viram uma animação só, com o total, depois da comemoração do que foi feito (missão, dungeon, baú). Se subiu
  de nível, só a chuva de Ouro e depois a animação do nível (o XP faz parte dela). Perdas não têm chuva.
- **Séries da missão:** cada quadradinho tem som e faísca (no alvo: verde e brilhante; abaixo do alvo: âmbar e grave;
  desmarcar: clique). Fechar todas as séries de um exercício toca um acorde; fechar o treino inteiro, uma fanfarra.
- **Missão concluída:** ao bater o ponto de saída, antes das comemorações de nível e rank, um selo animado:
  "Missão perfeita" (verde, com faíscas) com todas as séries no alvo, ou "Missão concluída" (âmbar) com séries
  abaixo do alvo ou sem marcar (o selo diz se ela contou para a etapa pela regra dos 80%).
- **A cada 7 treinos seguidos:** +50 Ouro.
- **Faltou ao treino:** −150 XP, −50 Ouro e **Zona de Penalidade** (o app fica vermelho e a Loja tranca).
- **Doente de verdade** (febre, dor no corpo), sem treinar: com comprovante, o dia vale como falta (−150 XP, −50 Ouro,
  HP e a sequência zera), mas **sem Zona de Penalidade** (sem multa e sem treino de redenção). Comprovante: foto do
  atestado ou da dispensa médica, ou um vídeo curto (até 60 s) de um **Auditor do Sistema** dizendo o nome, a data e o
  código do dia que o app mostra (muda todo dia, então vídeo antigo não serve). O app não reconhece rostos: a garantia
  é o próprio Auditor, que abre mão da multa ao gravar. Vale para hoje (botão "Estou doente" na Missão) ou para ontem,
  se a multa ainda não teve pagamento (no card da multa). O comprovante fica guardado. Resfriado leve: a missão
  continua, mais leve (séries marcadas "abaixo do alvo").
- **Sair da Zona de Penalidade:** pagar a multa por PIX a cada Auditor do Sistema (cadastrados em Penalidades),
  enviar o print de cada comprovante para o app ler (valor, data, hora e recebedor; o mesmo comprovante não vale
  duas vezes) e concluir um treino. Cada dia com multa pendente custa 30 XP. As imagens não são guardadas.
- **Grandes Prêmios** (topo da Loja): cinco na vida inteira, um por rank, do D ao S. São coisas do mundo real que o próprio
  jogador escolhe, da menos à mais valiosa, com foto e preço opcionais (com o preço, o app diz quanto guardar por mês).
  Ficam com cadeado até vencer a Dungeon de Rank daquele rank; aí abrem com animação própria, a última da subida. Não custam
  Ouro. Dá para trocar um prêmio até a Dungeon de Rank dele abrir; depois, trava. Liberado, fica liberado para sempre.
  Ao buscar o prêmio, registra-se a data e uma foto.
- **Salão do Saber** (Mais): livro, curso ou material de estudo, com páginas, exercícios e meta por dia, por semana ou prazo, e
  o Anki do dia. Um resultado por dia de estudo: tudo feito dá +5 XP e +10 Ouro; faltou, −10 XP e −20 Ouro. O jogador
  escolhe os dias de estudo; descanso e viagem não cobram, o primeiro dia não cobra e o estudo de ontem pode ser
  corrigido hoje. **Prova final** opcional: o app monta o pedido para levar ao Claude e importa a prova; as fechadas se
  corrigem sozinhas, as abertas pelo gabarito, e o material só conclui com a nota mínima. Concluir um material dá o prêmio
  de uma missão (+100 XP, +100 Ouro e um baú), uma vez, se ele levou pelo menos 7 dias. No app Android 3.0, o Anki é
  conferido no AnkiDroid do mesmo celular (zerou o baralho escolhido, o dia é marcado sozinho).
- **Loja:** só abre de sexta a domingo. Uma semana perfeita (6 treinos = 600 de Ouro) paga exatamente uma pizza.
- **Dungeon de Campo (no lugar da antiga missão bônus de GPS):** opcional: o jogador escolhe entrar (animação com som)
  e escolhe o percurso. Lá dentro é **um percurso só**, rastreado pelo GPS do começo ao fim (pode pausar; não dá para
  editar). **As metas sobem com o rank** (a meta de cada tentativa é a do rank em que ela começou; o prêmio não muda,
  porque cada nível já custa mais XP e o Ouro compra comida de verdade):

  | Rank | Corrida | Caminhada | Trilha | Bike |
  |---|---|---|---|---|
  | E | 5 km | 10 km | 10 km | 35 km |
  | D | 6 km | 12 km | 12 km | 40 km |
  | C | 8 km | 14 km | 14 km | 50 km |
  | B | 10 km | 16 km | 16 km | 60 km |
  | A | 12 km | 18 km | 18 km | 70 km |
  | S | 15 km | 20 km | 20 km | 80 km |

  **Uma tentativa por tipo no dia**: só a
  primeira de cada tipo conta (desistir antes de 100 m não gasta). O percurso da dungeon **não é atividade extra**
  (não soma para as faixas de 250/700 kcal nem para a corrida das outras dungeons), mas as calorias entram no gasto do
  dia. Vence num dia de missão cumprida (1 por dia; o prêmio entra ao concluir a missão). O prêmio é **sorteado
  (50/50) entre Ouro e XP**, com um medalhão girando: **125 Ouro ou 100 XP** em semana sem falta; em semana com falta,
  **75 Ouro ou 60 XP** se as últimas 3 missões foram cumpridas (o descanso não quebra a sequência). O XP vale 80% do
  Ouro (nada opcional dá mais XP que a missão) e conta no teto semanal pelo valor em Ouro. Às vezes vem uma surpresa (sem itens do
  Salão dos Artefatos nem corpos). Cada vitória entra no Registro de Dungeons (card verde). **Bônus da dieta:** semana inteira
  dentro da meta de calorias, +150 (só em semana sem falta). Nada na Zona de Penalidade; até 300 de Ouro de bônus por
  semana. A semana do jogo começa no dia seguinte ao descanso (descanso na sexta → sábado a sexta). O rastreamento
  tem pausa (o tempo parado não conta).
- **Trocar o descanso de uma semana** (Perfil): o descanso de uma semana do jogo (a atual ou a próxima) vai para outro
  dia da mesma semana, e o descanso de sempre daquela semana vira dia de missão. **Uma troca por mês** (o mês do novo
  descanso), só de hoje em diante; dá para desfazer até a véspera do novo descanso. A troca fica guardada por data:
  a semana do jogo, a dungeon semanal (se ela caía no novo descanso, passa para o dia que virou de missão), os bônus,
  a Disciplina e o histórico continuam certos. Para mudar de vez, use o campo Dia de descanso (trocas que ainda não
  começaram caem).
- **Nível e rank são separados.** O **nível** mede a constância: vem do XP, começa rápido (~1 nível por missão
  na 1ª semana) e desacelera (cada nível pede 16 XP a mais que o anterior); jogando perfeito, nível ~29 em 2 meses,
  ~77 em 1 ano e 100 em ~20 meses, sem teto. O **rank** mede o que o corpo faz: vem só da Dungeon de Rank. Venceu,
  sobe na hora, em qualquer nível, e a trilha já passa para a fase seguinte.
- **Meta de calorias automática** (opcional, no Perfil): toda semana recalcula gasto − déficit pelo peso de tendência;
  depois de ~5 semanas, também pelo que você comeu e emagreceu de fato. Muda no máximo 100 kcal por semana,
  respeita um piso e, perto da meta, reduz o déficit até virar manutenção. A primeira conta (ao ligar) vale inteira.
- **Comemorações:** subir de nível tem uma animação curta e subir de rank, uma mais longa, com som (desligável no Perfil).
- **Abertura do jogo (3.0):** Despertar → dados → **qual classe** → **qual trilha** → conferir → Grandes Prêmios (dá para
  escolher depois). O mesmo caminho serve para criar outro personagem. Quem vem da versão 2 responde às duas perguntas
  uma vez, e nada se perde: nível, XP, Ouro, sequência, histórico, recordes e coleção ficam (a coleção vira a da classe
  nova, peça por peça). A trilha nova continua da etapa da trilha antiga da mesma modalidade; nas combinadas, a de
  força, com a corrida calibrada pelo que o jogador já corre. Sem nenhuma da mesma modalidade, começa pela Medição.
- **Personagens (3.0):** um personagem é **uma classe e uma trilha**. Para outra trilha, cria-se outro (Mais →
  Personagens), que começa do zero.
  - **Do personagem:** rank, etapas, máximos, XP, nível, Ouro, sequência, títulos, coleção, Artefatos e dungeons.
    **Da pessoa, igual em todos:** peso, medidas, fotos, dieta, cargas da academia, Condição, Salão do Saber, diário, ritual,
    viagem, descanso, multas e Zona de Penalidade, toque de recolher e Grandes Prêmios (rank vencido por um
    personagem libera o prêmio para sempre).
  - **Troca:** abre depois da missão do dia (ou num dia sem missão, ou em viagem), vai até as 23:59 e vale no dia
    seguinte. Não abre na Zona de Penalidade, nem com treino, atividade ou dungeon em andamento. Se o dia do pedido
    acabar em falta, a troca cai.
  - Quem está fora não tem missão nem penalidade, e os prazos das dungeons abertas esperam por ele. Cada dia do
    histórico é de um personagem só, e as contagens de cada um usam os dias dele.
  - Com mais de um personagem, o Salão aparece na primeira abertura do dia.
  - **Backup:** leva todos os personagens. Ao restaurar um da 3.0, o Sistema pergunta "Continuar com a classe e a
    trilha?". Com "não", cria-se um personagem novo e o do backup fica guardado no Salão.
- **Medição de Rank:** é a primeira missão de todo personagem novo (dá para pular e começar do E). Tem as provas de todos
  os ranks da trilha e vale a média de 2 medições (a 2ª de 2 a 7 dias depois da 1ª). Uma prova mais difícil cobre as mais
  fáceis do mesmo movimento. O rank medido **vale na hora**: os treinos vão para a fase dele e, do D em diante, a classe
  abre com o item dela.
  - **Chefes dos ranks pulados:** um por semana, em ordem (D, C, B…), no formato da Dungeon de Rank e com as provas do
    rank medido. Cada um dá o chefe, +500 XP, +300 Ouro e o Grande Prêmio daquele rank. A meia e a maratona só entram na
    última luta.
- **Treino no dia de descanso (opcional):** o próximo treino da fila anda a etapa, sem valer como missão (sem XP, Ouro nem
  baú da missão); as calorias entram nas faixas das atividades extras.
- **Depois do rank S** a missão continua, na etapa final, com semana leve a cada 4.
- **Trilhas (3.0): 12**, cada uma com 5 fases (uma por rank): Calistenia, Calistenia V shape, Academia heavy lifting,
  Academia V shape, Corrida meia maratona, Corrida maratona, e as combinadas Calistenia ou Academia + 10 km, meia ou
  maratona. O conteúdo fica em blocos que se combinam (`js/blocos.js`): corrigir um bloco corrige todas as trilhas
  que o usam. O volume sobe a cada 6 treinos **no alvo**, com semana leve a cada 4 etapas. Um treino está no alvo com
  todas as séries feitas e **pelo menos 80% dos exercícios com todas as séries verdes** (série tocada 2× = abaixo do
  alvo); com 4 exercícios ou menos, isso quer dizer todos. A missão mostra a **duração estimada** (3 s por rep, 75 s de
  descanso, 3 min nos levantamentos pesados).
  - **Calistenia:** muscle up, handstand push up e human flag entram do rank D em diante, no começo do treino e com
    poucas reps. Provas novas: B, 3 barras até o peito e 45 s de parada de mão; A, 3 muscle ups, 5 handstand push ups na
    parede e human flag de pernas abertas por 5 s; S, 10 muscle ups, 15 handstand push ups e human flag completa por
    15 s, com 100 flexões, 50 mergulhos, 30 barras, 300 agachamentos e 300 abdominais seguidos.
  - **Dia do local com barra alta:** muscle up e human flag ficam juntos em 1 ou 2 treinos da fila, marcados com 📍. Sem
    a barra naquele dia, o botão "Não tenho a barra alta hoje" troca os dois por exercícios parecidos, e a missão vale.
  - **Calistenia V shape:** 6 a 15 reps com variações difíceis e carga extra (mochila, colete ou cinto). S: barra fixa
    com 60% do peso do corpo a mais, mergulho com 75%, 12 handstand push ups, 23 barras, 12 pistolas, 45 s de L-sit e
    ombro ÷ cintura 1,55.
  - **Academia heavy lifting:** 3 a 6 reps nos principais. S (× o peso do corpo): supino 1,6, agachamento 2,1, terra 2,5,
    desenvolvimento 1,05 e barra fixa com 60% a mais.
  - **Combinadas:** um rank e uma etapa só. **Todo treino tem força e corrida**: longão, leve, trote, leve, forte (tiros
    numa etapa, ritmo na outra) e trote. A Academia das combinadas é a do V.
  - **Corrida contra o tempo** (`js/tempos.js`): do rank A em diante, a prova é um tempo, ajustado por idade e sexo
    (aproximação das tabelas de age grade da WMA e da USATF; referência: homem de ~30 anos).

    | Trilha | Rank A | Rank S |
    |---|---|---|
    | Combinada 10 km | 10 km em 47 min | 10 km em 41 min |
    | Combinada meia | 21 km em 1h45 | 21 km em 1h30 |
    | Combinada maratona | 21 km em 1h45 | 42 km em 3h10 |
    | Só corrida, meia | 21 km em 1h35 | 21 km em 1h22 |
    | Só corrida, maratona | 21 km em 1h35 | 42 km em 2h50 |

  - **Corrida calibrada:** a distância do treino parte da maior corrida das últimas 6 semanas e sobe até 15% por vez,
    até alcançar o plano da etapa. Quem já corre bem mais do que o plano pede recebe até 1,4× dele.
  - **Corrida da missão pelo GPS:** no treino em andamento, o quadro "Corrida da missão" liga e para o GPS e mostra quanto
    falta. Cada vez que liga é um **trecho**, e a soma de todos marca a linha da corrida sozinha: no alvo com 97% ou mais, abaixo do
    alvo com metade ou mais (só no fim). Vale para as linhas por distância e por tempo corrido, inclusive o trote do dia de pernas;
    os tiros são marcados à mão. Km e calorias contam só na missão (com o tempo e o ritmo do GPS): não valem para as faixas de
    atividades extras nem para dungeons. Uma corrida ligada em Atividades extras pode ser trazida ("Contar na missão"), ou
    marcada como "Foi a corrida da missão de hoje" ao salvar. Recordes de corrida sem parar usam cada trecho, não a soma.
  - **Sair correndo de casa:** nos treinos com corrida, a ida e a volta contam (ver "Como o treino é verificado").
  - **Treino dividido:** nas combinadas, dá para bater a saída, descansar e voltar no mesmo dia. Ponto nas duas partes, 15 min
    no mínimo em cada; a missão só vale com as duas.
- **Dungeon de Rank em mais de um dia:** nas combinadas, do B em diante, a corrida é um dia próprio; na Calistenia A e S,
  a força se divide em "habilidades e força" e "resistência" (3 dias na Calistenia + corrida). Qualquer ordem; o dia
  vencido vale por 21 dias, e o que não vencer reabre sozinho em 7. Na entrada antecipada, cada dia vale pela média de 2
  entradas, menos a meia e a maratona, que valem por uma.
- **Academia (2.6; foco no V desde a 2.6.2):** 6 treinos por semana em fila, Empurrar, Puxar e Pernas 2× cada, com
  barra, halteres e máquinas, pensados para o V: deltoide lateral 3× por semana (elevação lateral: 9 séries por
  semana no D, 12 a 18 do C em diante), dorsal com barra fixa e puxadas nos 2 dias de puxar, supino inclinado
  abrindo o Empurrar B, fundo do ombro com face pull e crucifixo inverso. Hipertrofia com carga: principais de 6 a
  10 reps (5 a 8 no S), secundários de 8 a 12, isolados de 12 a 15, e a evolução vem da carga e das séries, não de
  baixar as reps. O terra é treinado com reps moderadas, mas não é prova. Fases com os prazos da calistenia. As
  provas: supino, agachamento, desenvolvimento em pé e remada curvada **× o peso do corpo**, pelo máximo estimado
  (uma série de 3 a 10 reps, até perto da falha com boa forma, com carga e reps informadas; Epley: carga × (1 +
  reps ÷ 30), dividido pelo peso do dia), e barras fixas seguidas (a mesma prova da calistenia). Metas (D/C/B/A/S):
  supino 0,75/0,95/1,15/1,3/1,5; agachamento 1/1,2/1,4/1,6/1,75; desenvolvimento 0,5/0,6/0,72/0,85/1; remada
  0,6/0,75/0,9/1,05/1,2; barras 5/8/12/15/20. **Do rank C em diante**, a Dungeon de Rank e a Medição também pedem a
  proporção ombro ÷ cintura (ombros das medidas semanais ÷ abdômen do mesmo dia, ou até 3 dias, medida nos últimos
  14 dias): C 1,30, B 1,35, A 1,45, S 1,55. Sem ela, o formulário da Dungeon de Rank não abre, e a Medição não
  passa do D. O recorde de uma prova com carga é pelo máximo em kg.
- **Carga dos exercícios (academia):** cada exercício tem um campo de carga (nos de halter, a de cada halter). A
  sugestão segue a **progressão dupla**: todas as séries no alvo, a próxima sobe o incremento do exercício (5 kg no
  agachamento, no terra e nas máquinas de perna e costas; 2 a 2,5 kg no supino, remada, desenvolvimento e halteres;
  10 kg no leg press; 1 kg na elevação lateral); mais da metade abaixo do alvo, desce 10%; senão, repete. Sem
  histórico, a carga inicial sai do máximo estimado da prova do movimento (para as reps do alvo, com ~2 de folga);
  sem prova, o jogador escolhe a primeira. Na academia não há Dungeon Indoor por chuva. Exercícios com carga não
  entram nas famílias de peso do corpo dos Contadores: somam a **carga levantada** (carga × reps; 2 halteres contam
  2×), com marcos de 5, 25, 100, 250, 500, 1.000 e 2.500 toneladas. A Força da Janela de Status vale o maior
  entre calistenia e academia (na academia, de 60% da meta do D até a meta do S). Na Dungeon nomeada, cada prova da
  academia vira uma série com 75% do máximo estimado por 11 a 12 reps.
- **Fila de treinos:** os 6 treinos da semana seguem em fila, não pelo dia da semana. O próximo é sempre o que
  vem depois do último concluído; faltou, o mesmo treino fica para o dia seguinte e é ele que tira da penalidade.
- **Teste de Avaliação e treino calibrado:** o jogador registra o seu máximo em cada prova da Dungeon de Rank
  (1 vez por semana; entradas na Dungeon de Rank também atualizam). Os números aparecem como Status na trilha
  (máximo / meta) e ajustam os treinos: séries de ~70% a ~85% do máximo e série longa de ~90% a ~115%,
  nunca abaixo da tabela. Metas: D 25 flexões, 12 mergulhos, 18 remadas, 75 agachamentos, 60 abdominais,
  15 elevações de joelhos, 90 s de prancha; C 40/18/5 barras/120/100/20/2 min; B 55/25/12/160/160.
  O modelo anterior está salvo no branch `modelo-anterior-ranks`.
- **Dia de Avaliação / Dia de Dungeon de Rank:** na Missão, escolher um deles faz as provas valerem como a missão do
  dia (com ponto e mínimo de 30 min). O treino da fila fica para amanhã e o dia não conta para subir a carga.
  Na Zona de Penalidade, o Dia de Avaliação vale como redenção (o treino pendente continua na fila e passa para
  o dia seguinte); o Dia de Dungeon de Rank não aparece na penalidade.
- **Dungeon de Rank** (antes "Teste de Rank"): é ela que dá o rank. Cada uma tem nome próprio e a cor do rank
  que dá: D **Pântano Carmesim** (verde), C **Gruta do Devorador** (azul), B **Torre da Asa Negra** (roxo),
  A **Fortaleza das Mil Lâminas** (vermelho) e S **Cidadela do Eclipse** (dourado). Abre na **metade das etapas da
  fase** como entrada antecipada, opcional, que vale pela **média de 2 entradas em dias diferentes** (a 2ª de 2 a 7
  dias depois da 1ª), para um dia inspirado não enganar o Sistema; o app mostra quanto a 2ª precisa em cada prova.
  No fim da fase, uma entrada basta. Não venceu: reabre em 7 dias, sem punição. Venceu: rank na hora, próxima fase,
  +500 XP e +300 Ouro. Quando ela abre, reabre ou libera a 2ª entrada, o Sistema anuncia com a animação de portal
  (na cor do rank, uma vez só) e uma janela com o chefe e o prêmio; o Início lembra enquanto ela estiver aberta.
- **Dieta (conferida no dia seguinte, sem Zona de Penalidade):** até 100 kcal acima da meta, nada; acima disso,
  −10 XP e −10 Ouro a cada 100 kcal (máx. −150 XP e −100 Ouro por dia). Compra na Loja libera 2 kcal por Ouro gasto.

## Recompensas

- **Baú do Sistema:** toda missão concluída abre um baú com animação. Chances base: Comum 70% (10–40 Ouro), Raro 22%
  (60–100 Ouro ou "XP em dobro na próxima missão"), Épico 7% (150–250 Ouro), Lendário 1% (350–500 Ouro). Treino com
  todas as séries no alvo dá +5% de sorte. Itens do Salão dos Artefatos não caem do baú.
- **Recordes e marcos:** superar o melhor histórico numa prova (Avaliação ou Dungeon de Rank) mostra "Novo recorde!".
  Contadores da vida inteira (flexões, agachamentos, abdominais, barras, mergulhos, remadas, prancha, km) têm marcos
  (100, 500, 1.000…). **Relatório semanal** ao abrir o app no começo da semana do jogo, comparando com a anterior.
- **Janela de Status:** atributos de 10 a 100 tirados dos dados reais, nesta ordem: Força (máximos × metas do rank S; em
  trilha só de corrida, o 1 km mais rápido no GPS, de 7:00 a 3:10), Agilidade (rumo à corrida do rank S da trilha, 10 km,
  meia ou maratona: até 80 pontos pela maior distância sem parar e o resto pelo ritmo; quem não corre na trilha usa os
  10 km; caminhada, trilha e "corrida" em ritmo de caminhada, até 5 km/h, não contam), Inteligência (Salão do Saber: 80%
  a regularidade nos últimos 30 dias e 20% a sequência, na leitura e no Anki), Vitalidade (caminho até o peso-meta),
  Percepção (dias na meta de calorias nos últimos 60, ou desde o começo, cada dia com a meta que valia nele) e
  Disciplina (missões nos dias cobrados dos últimos 90).
- **Títulos** com raridade (Comum, Raro, Épico, Lendário, Mítico), alguns secretos, no Salão dos Títulos: 24 para todos, 24
  de trilha (cada personagem vê os das modalidades da trilha dele) e 9 por classe. A raridade segue o ponto da jornada em
  que o título cai no melhor ritmo (`js/lista-titulos.js`). Ex.: **O Incansável** = 295 km correndo (7 maratonas). O título
  escolhido aparece embaixo do nome; um título novo mais raro entra sozinho.
- **Classes:** no rank E o jogador escolhe uma das cinco e entra como **Aprendiz** (dá para trocar até o rank D). Vencer
  o chefe do rank D faz a mudança de classe: abre a coleção, o Salão dos Artefatos, a energia e o poder da semana. A classe não muda
  o treino, o XP nem o Ouro; muda a coleção, os poderes, as cores, as cenas e os títulos.

  | | Necromante | Ranger | Assassino | Tanque | Mago |
  |---|---|---|---|---|---|
  | Coleção (100) | sombras | feras | Fedayeen | irmãos de armas | golens |
  | Graus | Soldado, Elite, Cavaleiro | Batedor, Caçador, Guardião | Informante, Agente, Infiltrado | Escudeiro, Sargento, Templário | Barro, Bronze, Cristal |
  | Chefes e peça final | Comandantes, Marechal das Trevas | Titãs, Primeiro Rastro | Grão-Mestres, Ancião da Montanha | Campeões, Primeiro Templário | Colossos, Golem de Praga |
  | Pista | corpo | rastro | informação | chamado | matéria-prima |
  | Gesto | tocar | segurar 2 s | bater 3 vezes | erguer o escudo | traçar a runa |
  | Item da classe | Manto | Ezer | Manto de Annatar | Beauséant | Cajado de Olórin |
  | Energia | HP | Vínculo | Sigilo | Firmeza | Mana |
  | Poder da semana | Invocação | Cavalgada | Operação | Formação | Conjuração |

  Por dentro o motor é um só: os graus se chamam sempre soldado, elite, cavaleiro, comandante e marechal, e os espaços,
  arma, livro, anel e manto. Os nomes de cada classe vêm de `js/classes/<classe>.js`.
- **Nome do menu:** o menu do exército leva o nome dele em cada classe (Exército das Sombras, Exército Selvagem, Fedayeen,
  Ordem do Templo, Legião de Emet), e os avisos usam o mesmo nome. "Exército" só aparece antes de escolher a classe.
- **Conversão de classe** (só para quem importa o jogo da versão 2 e escolhe outra classe): cada corpo, sombra e item vira
  o par dele na classe nova, com o mesmo grau, rank, nível e data (`converterClasse` em `js/colecao.js`). Nada se perde.
- **Registro:** 100 peças com nome e número (#001–#100): 65 do 1º grau, 20 do 2º, 10 do 3º, 4 chefes e a peça final. Por
  rank: D 20, C 25, B 25, A 20, S 10; uma peça só vem com o jogador no rank dela ou acima, então o Registro só fecha no
  S. As que faltam aparecem como "???". Cada classe mostra o Registro do seu jeito: terras (Ranger), quadro de
  operações com fios (Assassino), a Linha de escudos (Tanque) e a Torre em corte (Mago).
  Cada feito deixa uma pista: recorde (1º grau, no máximo 1 por prova a cada 7 dias), marco (1º ou 2º), Dungeon comum
  (2º, às vezes 3º), Red Dungeon (3º + grupo de 3), de Emergência (grupo de 2), Inferno e Trono (grupo de 5) e chefe da
  Dungeon de Rank (o chefe). O gesto da classe tenta obter a peça: 80%, 50% e 35% por tentativa (+ os pontos do item de
  chance), 3 tentativas; o chefe nunca falha. **Errar o gesto não gasta tentativa**, e "Fazer por mim" faz o gesto. Sem
  vaga livre daquele grau, a pista é absorvida: +20 XP para cada peça. A **peça final** exige os 6 itens de chance e o
  item da classe na última forma: 40% (+ os pontos), +20% a cada falha, nova tentativa 14 dias depois; nunca se perde.
  **Nível e evolução:** +10 XP por missão, 1 nível a cada 10 missões (até o 30). O 1º grau vira o 2º no nível 10 (rank
  C+), e o 2º vira o 3º no nível 20 (rank B+). O nome fica e ganha a marca da classe. Por missão: +1 Ouro por peça do 1º
  grau e +3 por peça do 3º (até +40), +1% de sorte no baú por peça do 2º (até +10%).
- **Poder da semana:** 1 vez por semana, um chefe empresta o poder. No mesmo rank os poderes das cinco classes valem o
  mesmo em média: D melhora o baú; C soma perto de 100 entre XP e Ouro (o do Tanque dura 2 dias; o do Assassino é um
  crítico de 50%; no Mago você escolhe); B melhora o Ouro do baú; A ajuda nas tentativas; S dá um baú Épico ou melhor. O
  item do Trono chama todos de uma vez. Nada disso alivia penalidade.
- **Item da classe e formas:** nas quatro classes novas o item muda de forma a cada rank, com cena própria (dá para rever
  na ficha dele, no Salão dos Artefatos). Quem entra num rank alto pela Medição começa na primeira forma e avança uma por semana.
  Ezer (Ranger) mora no topo do Exército e muda de lugar com o Vínculo; o forro do Manto de Annatar mostra um rosto por
  Fedai; o Beauséant leva gravado o total levantado, corrido ou repetido. Missão cumprida, recorde, falta, volta e folga
  têm um "momento" de cada classe (`js/momentos.js`).
- **Visual por classe e rank:** o losango do rank tem a cor do rank (E cinza, D verde, C azul, B roxo, A vermelho, S
  dourado). O Aprendiz usa o azul do Sistema com a borda da classe. Necromante: roxos e fumaça, preto e dourado no S.
  Ranger: mata à noite com névoa e vaga-lumes, aurora no S. Assassino: telhados e chuva fina. Tanque: muralha com tochas
  e brasas. Mago: estrelas e círculo de giz. Nas quatro novas, dourado só nos detalhes do S. A Zona de Penalidade
  (vermelha) vence tudo.
- **Salão dos Artefatos** (um por classe): 21 itens com desenho, história e poder: 9 armas, 6 itens de chance, 5 de XP e o item da
  classe. Por rank: D 5, C 8, B 4, A 3, S 1. Os não obtidos aparecem como "???" com a raridade. Um de cada espaço
  equipado: **arma** = +5/10/15/25% de Ouro (missões, Dungeons e baús); **anel** (arreio, traje, armadura, adorno) = mesma
  % de XP; **livro** (chamado, fonte, símbolo, tábua) = +3/5/8/12 pontos na chance; **item da classe** = a energia. O item
  da classe vem com ela (rank D); os outros caem só das Dungeons, nunca repetidos, em qualquer rank igual ou maior que o
  do item: Dungeon comum dá Comum (30%), de Emergência Comum ou Raro (40%), Red Raro ou Épico (50%). Com item, metade das
  vezes vem só ele, sem baú. **Relíquias** (5 em cada uma: Assassino, Tanque e Mago) e Lendários têm tela cheia.
  **Poderes extras** em toda classe: devolver (1 vez por semana, a última pista perdida volta com 1 tentativa), escudo (a
  falta não tira energia, 1 vez por mês) e todos (chama todos os chefes). Do Assassino: guardar o poder de uma semana para
  outra e ver quem está atrás da porta. Do Tanque: ver o item que a dungeon guarda e trocar o chefe chamado. Do Mago:
  saber na véspera da Dungeon de Emergência e trocar a escolha do poder depois de ver o prêmio.
- **Energia e dia de folga:** o item da classe guarda energia: +1 por missão, por Dungeon vencida e nas faixas de
  atividades do dia (+1 em 250 kcal, +1 em 500, +2 acima de 700); uma falta tira 25. Guarda até 100. Com 100, troque por
  um dia de folga: sem missão e sem penalidade, só no próprio dia e antes de cumprir a missão (nunca apaga uma falta).
- **Dungeons nomeadas:** o **Dungeon do Inferno** (abre no rank A, dá o Grimório da Noite Eterna, o 6º livro) e o
  **Dungeon do Trono** (abre no S, dá o Anel do Domínio). Avisam ao abrir e dão 7 dias para escolher o dia. Desafio:
  todas as provas da fase a 110–120% do último máximo, em até 2 séries somadas (sem chegar à meta do próximo teste),
  100 burpees e 200 afundos (nas trilhas só de corrida, força de corredor no lugar das provas). A Estrada, pelo GPS do app, muda com a
  trilha: 10 km de corrida e 40 de bike sem corrida na trilha, 15 e 40 na de 10 km, 21 e 40 na de meia, 30 e 50 na de maratona. Umas 4 h ou mais. No dia, quem entra
  não deve a missão diária. Vencer: o item Lendário, +1000 XP e +500 Ouro. 3 chances por rank (a próxima abre 2 a 6
  semanas depois); gastou as 3, volta no rank seguinte; no S, 3 meses depois. Nunca some.
- **Dungeons:** uma por semana, num dia sorteado e sem aviso, e 2 dias para entrar: o dia em que abre e o seguinte, sem contar
  o descanso (aberta na quinta com descanso na sexta, vai até sábado à meia-noite; entrar no descanso pode, por escolha do
  jogador). Uma aberta por vez: se a da semana anterior ainda estiver aberta, a nova espera. Fechou pelo prazo (ou uma nomeada
  se perdeu), a próxima abertura do app mostra o portal se fechando, uma vez só. Normal (73%, opcional: +100 XP, baú Épico+,
  corpo e chance de item), Red (15%, caça o ponto fraco; depois de entrar, sair ou estourar o tempo custa 50 XP) e de Emergência
  (12%, curta e obrigatória: ignorar ou falhar custa 150 XP e 50 Ouro, sem Zona de Penalidade). Nunca na Zona de Penalidade nem
  colada numa Dungeon de Rank. Não substitui a missão do dia.
- **Motor das dungeons (3.0, `js/motor-dungeon.js`):** monta cada dungeon na hora, pela trilha e pelos números do jogador.
  - **Dificuldade**, sorteada e revelada na entrada: Comum 50%, Difícil 35%, Brutal 15% (a Red só Difícil 60% ou Brutal 40%). Muda o
    volume por exercício (3, 3,5 ou 4 vezes o máximo) e a folga de tempo (50, 60 ou 70% do tempo é trabalho). Difícil e Brutal pagam
    +25% e +50% de XP e dão +15 e +30 de sorte no baú.
  - **Tempo calculado, nunca fixo:** a soma do trabalho de cada exercício dividida pela densidade. A normal fica em 15 a 30 min, a Red em
    30 a 40 e a de Emergência em 8 a 12 (quem está começando pega mais curtas; corridas longas passam disso).
  - **10 formatos:** contra o relógio, circuito, resistência, escada, a cada minuto (com contador, som e vibração), séries pesadas
    (descanso contado), tiros de corrida, contra-relógio de corrida, híbrida (corrida e força) e força de corredor.
  - **O máximo de cada exercício** vem da prova; sem prova, da mais parecida; sem nenhuma, de metade da meta do rank.
  - **Ponto fraco:** a Red abre com o exercício (ou a corrida) mais longe da meta do rank.
  - **Ajuste automático:** vencer com mais de 15% de sobra deixa a próxima 4% mais pesada (2% nos formatos com ritmo próprio); perder,
    6% mais leve. Vai de −20% a +30% e é de cada personagem.
  - **Poupa o corpo:** no dia de treino longo ou no seguinte, sem corrida e sem pernas; o grupo treinado ontem pesa menos no sorteio.
  - **Corrida:** até 75% da mais longa dos últimos 30 dias (até 21 km nas trilhas com maratona). Trilha sem corrida pode receber até
    2 km, em cerca de 1 de cada 5. O GPS mede cada trecho **dentro da dungeon** ("Correr agora"), marca sozinho ao chegar na distância e
    pausa entre os trechos; tiro fora do tempo não conta e pode ser refeito. Se o GPS falhar (ou em esteira), dá para marcar à mão.
    No fim, a corrida vira uma atividade do dia.
  - **Com ou sem equipamento:** se o desafio pede barra, paralelas, banco ou academia, a entrada oferece as duas versões, com o mesmo
    formato e dificuldade. A de Emergência não dá escolha: com equipamento, e sem no modo viagem.
  - Dungeon aberta por uma versão antiga do app é refeita com o motor novo, na mesma dificuldade; em andamento, termina como estava.
- **Prêmios atrasados (3.0, `js/atrasados.js`):** quem pula ranks na Medição recebe o que pulou aos poucos: cada dungeon vencida traz,
  além do prêmio normal, um Artefato garantido e corpos extras desses ranks, do mais baixo para o mais alto, num ritmo que zera
  tudo dentro do rank atual. O que não couber continua no próximo.
- **Chefe da Dungeon de Rank:** o card mostra o chefe com barra de vida; cada prova é uma parte da vida dele.
- **Impulso:** bateu a vontade de um vício, o Sistema dá na hora um desafio de 1 a 10 min; os 3 primeiros do dia dão
  +15 XP e todos contam para títulos.
- **Toque de recolher** (app Android 1.8): todo dia das 20h às 8h, os apps da Zona de Penalidade (Chrome incluído) custam
  Ouro e XP para usar: 15 min por vez, 20 + 20 na primeira liberação da noite e dobrando a cada vez (até 640). Sem
  saldo, não libera. A tela do bloqueio oferece "Vencer o impulso" no lugar de pagar. Depois das 5h, abrir O Sistema
  pergunta se quer liberar a manhã (uma vez por dia), e o botão "Liberar a manhã" fica em Mais → Bloqueio até as 8h. As cobranças entram no Registro na próxima abertura do app. Na Zona de
  Penalidade vale o bloqueio total. Desligar leva 24 h.
- **Passe de viagem** (app Android 2.6, Mais → Bloqueio de apps): para viagem de madrugada, libera só Netflix,
  Crunchyroll e Prime Video numa janela de até 10 h dentro das 20h às 8h (os outros apps seguem no toque de recolher).
  Precisa ser agendado pelo menos 2 h antes de começar (o Android confere com o próprio relógio e recusa o que chega em
  cima da hora). Até 2 por mês; dá para cancelar antes de começar. Na Zona de Penalidade só vale com o modo
  viagem ligado (app Android 3.0). Prova: modo viagem
  ativo em algum dia entre a noite do passe e o dia seguinte ao fim; sem isso, o Sistema cobra 200 XP e 200 Ouro.
- **Proporções do V** (Evolução, js/proporcoes.js): quatro blocos com o valor atual, a faixa e o alvo de
  **ombro ÷ cintura** (alvo 1,618; faixa alvo 1,55–1,70), **cintura ÷ altura** (alvo 0,45; faixa 0,40–0,47; 0,50 é o
  limite de saúde), **cintura ÷ tórax** (alvo 0,72; faixa 0,68–0,76) e **% de gordura** (alvo 12%, faixa 10–13% para
  homens; 20% e 18–22% para mulheres). Tocar num bloco mostra o gráfico dele, com a linha do alvo e as faixas
  coloridas atrás, e uma dica do que falta em centímetros ou quilos. A cintura é o abdômen diário (linha do umbigo);
  ombros (medida semanal nova), tórax, pescoço e quadril vêm das semanais; a altura, do perfil. Cintura ÷ altura e
  gordura têm valor todo dia com abdômen (com média de 7 dias); as de ombros e tórax, só nos dias de medida semanal
  (com o abdômen do mesmo dia, ou até 3 dias antes ou depois). A gordura é estimada pelo método da Marinha dos EUA
  (erro de uns 3 pontos, mas a tendência é boa).
- **Medidas semanais com duas leituras:** cada medida tem dois campos; o app grava a média (é ela que vai para os
  gráficos) e guarda as duas leituras. Se elas ficarem longe uma da outra (mais de 1% da medida, no mínimo 0,5 cm),
  a média aparece em amarelo com ⚠ e, ao salvar, o Sistema sugere medir de novo (dá para salvar assim mesmo). Uma
  leitura só também vale. O que você digita fica como rascunho até salvar.
- **Dois dias de medir por semana:** escolhidos em Medidas → Semanais, com pelo menos um dia entre eles (antes de escolher,
  valem o dia de descanso, sem o inchaço do treino, e 3 dias depois; cada um pode ficar sem dia fixo). Nesses dias, a primeira
  abertura do app mostra um aviso com o botão "Medir agora", e o Início lembra até você medir. Se um dia passar em branco, o
  Início continua lembrando. Cada medição vale +15 XP, até 2 por semana; medir atrasado não tira o XP da próxima.
- **Contadores** (no fim de Evolução): quanto você já fez de cada exercício, somando a missão (séries marcadas × o
  alvo), a Dungeon de Rank e a Avaliação (o resultado de cada prova; corrigir no mesmo dia substitui) e as dungeons (os
  itens feitos, vencida ou não, inclusive as rodadas do circuito e as nomeadas). Provas e itens de dungeon entram no
  exercício da missão ("Flexões seguidas" → Flexão de braço). Primeiro as famílias dos marcos, com todos os
  exercícios delas (⚔ = prova da Dungeon de Rank) e a barra até o próximo marco; depois os sem família. A **Corrida** é uma
  família só, com todos os tipos (longão, leve, ritmo, tiros, trote e corrida livre): soma os km da missão e das atividades de
  corrida; os treinos por tempo mostram minutos. Cada linha diz
  de onde veio. "Cada perna/lado" conta os dois lados. Das provas feitas antes de 26/11/2026 só ficou guardado o
  último resultado de cada uma, e ele entra uma vez.
- **Registro de Dungeons:** cada dungeon vencida vira um card numerado por tipo (Dungeon #001, Red Dungeon #001,
  Dungeon de Emergência #001; as nomeadas só com o nome), com a cor do tipo (azul, vermelho, laranja), o desafio, os
  exercícios, o tempo e o que foi recebido. Só aparecem as vencidas. Filtro por tipo e por rank. Fica no fim de Mais → Dungeons.
- **Abertura da Missão:** ao entrar na aba Missão, o personagem da classe aparece com "MISSÃO DIÁRIA" e o treino do
  dia; completa na primeira vez do dia, curta nas outras. A imagem é a que você escolhe em Perfil →
  Abertura da Missão: fica só no aparelho (não vai para o repositório nem para o backup; só para o arquivo do Baixar fotos). Ao escolher, o fundo claro
  (o xadrez "falso" de PNG baixado da internet, ou branco) sai sozinho, se a opção estiver marcada; a imagem é
  recortada no contorno do personagem, preenche a altura da tela e é centralizada pelo personagem, não pelo meio do
  arquivo. Sem imagem escolhida: icons/classes/<classe>.png, se existir; senão, uma silhueta.
- **Ritual do dia (Meu porquê):** na primeira abertura de cada dia, antes de qualquer aviso, uma tela com o painel de
  identificação do jogador (rank, nível, classe, título, dia da jornada e a missão de hoje, com animação de varredura),
  as fotos de frente (Antes, que você escolhe, e Agora, a foto de frente mais recente, lado a lado; a Meta, maior,
  embaixo) e **uma frase só, a do seu Meu porquê**, que não muda até você editar. O botão "Eu lembro" só ativa depois de
  5 s e precisa ser segurado. Sem frase ainda, o próprio ritual oferece o campo para escrever. Configura em Perfil →
  Meu porquê; vazio, o ritual não aparece. A frase também aparece na tela de bloqueio da Zona de Penalidade (até 90
  caracteres; se for maior, vai a primeira frase ou o começo).
  **Mensagem ao abrir:** toda vez que o jogo abre (ou volta depois de 1 minuto fora), uma das suas mensagens aparece
  por uns 2 segundos, sem foto ("[ O SISTEMA ]"), sem repetir as últimas 3; um toque pula. Duas categorias: **Geral** e
  **Noite / toque de recolher** (das 20h às 5h; as de até 90 caracteres também vão para a tela do toque de recolher). Da
  segunda abertura do dia em diante, as suas mensagens se alternam com frases da classe (8 por classe, em rodízio). Liga
  e desliga em Perfil → Meu porquê. Tudo fica só no aparelho.
- **Condição** (Mais → Condição): sono, celular na cama e energia vêm prontos, e você cria até 12 campos seus: número (com
  unidade), escala de 3 níveis, sim ou não, ou horário. Cada campo diz o que é bom (maior, menor, faixa; até, a partir ou
  entre horários; "sim" ou "não"), se vale para o dia ou para a noite anterior e se é para preencher todo dia. Dá para
  editar, pausar (o histórico fica) e apagar (some com ele). Cada campo ganha um quadro do ano. **Análises:** frases que
  cruzam cada campo com a missão, as séries no alvo, as calorias, a proteína, os outros campos, o peso e o abdômen da
  semana e os dias da semana ("Depois de noites com sono de 7 a 9 h, você cumpriu a missão em 95% dos dias cobrados; nas
  outras, em 71%"). Um cruzamento só entra com 14 dias ou mais com os dois dados (8 semanas, no peso e no abdômen) e só
  aparece se passar num controle de falsas descobertas (Benjamini-Hochberg, 10%), porque são dezenas de comparações de
  uma vez. As três mais fortes também aparecem em Evolução. Sem penalidade.
- **Diário** (Mais → Diário): escrita livre, por data, com o dia em volta (missão, impulsos vencidos, sono). Não dá XP:
  é um lugar fora do jogo. Protegido por um PIN de 4 a 8 números e guardado criptografado (AES-GCM, chave tirada do PIN
  por PBKDF2): o backup leva o diário embaralhado. Sem o PIN não há como recuperar; dá só para apagar e começar de
  novo. Tranca sozinho depois de 3 minutos parado. O rascunho fica só na memória. O impulso oferece "Ou escreva no
  diário" e, no app Android 2.3, a tela do toque de recolher tem "Escrever em vez de abrir".
- **Trilha escolhida:** cada trilha tem a sua animação com som ao ser iniciada (Calistenia: a silhueta sobe na barra;
  Corrida: contagem, pegadas e largada; Academia: a barra sobe acima da cabeça).
- **Card de conquista** para compartilhar no WhatsApp (rank, recorde, título, sombra, item do Salão dos Artefatos, Dungeon, relatório). No app
  Android precisa da versão 1.7.

## Como o treino é verificado

1. Cadastre sua casa no Perfil (uma vez, estando em casa).
2. No local de treino, toque em **Bater ponto: entrada**. Só vale a mais de 1 km de casa, com GPS preciso
   (a distância é contada descontando a margem de erro do GPS; localização aproximada é recusada).
   Com **locais de treino** cadastrados (até 3, na tela Missão), entrada e saída só valem num raio de 100 m
   de um deles (+ até 50 m de margem do GPS). O primeiro local vale na hora; os seguintes, só 3 dias depois.
3. Depois de pelo menos 30 min, toque em **Bater ponto: saída**, ainda no local.

**Sair correndo de casa** (missões com corrida): o botão liga o GPS em casa. Chegando ao local, o ponto de entrada fecha a
ida, mostra quanto falta e os 30 min contam desde a saída de casa, com pelo menos 15 no local; para isso, o GPS precisa ter
medido 900 m ou mais (a prova é o percurso). A corrida que falta pode ser no local ou na volta: **Bater a saída e voltar
correndo** registra a saída no local, e a missão fecha em **Cheguei em casa: fechar a missão**. Quem esquece de fechar tem a
missão fechada na virada do dia, com o que o GPS mediu, se o tempo mínimo foi cumprido. Quem sai e não chega ao local fica com
uma corrida comum nas atividades extras, e a missão continua aberta. O treino no dia de descanso não tem essa opção.

**Corrida faltando na saída:** com a corrida medida pelo GPS incompleta, "Bater ponto: saída" pergunta antes de fechar (sair
e voltar correndo, fechar assim mesmo ou continuar no local). Fechou sem querer? Até a meia-noite dá para completar: pelo botão
"Completar a corrida com o GPS" na Missão ou marcando "Foi a corrida da missão de hoje" numa corrida de Atividades extras. Os
km somam com os que já havia, e a missão é refeita: entra só o que faltou (XP de todas as séries, etapa, calorias), uma vez.

**Chuva forte:** o botão "Verificar clima" consulta a previsão (Open-Meteo, com coordenadas arredondadas): o agora,
a última hora e a próxima (de 15 em 15 min) e a previsão do dia. Se confirmar chuva forte, libera o treino em casa:
25 min no cronômetro, todas as séries e uma selfie no final. Se a previsão não vir a chuva que está caindo, dá para
provar com uma foto da chuva, até 2 vezes por mês (a foto fica guardada como prova). Garoa não vale.

**Modo viagem:** em Missão (Locais de treino), "Estou viajando" só ativa a 50 km ou mais de casa (GPS preciso). Na
viagem, o ponto vale em qualquer lugar a 50 km+ de casa, com a saída no mesmo lugar da entrada e o tempo mínimo de
sempre; a chuva é conferida onde você está. Não precisa informar datas: o modo acaba sozinho no primeiro ponto batido
perto de casa. Chegou a 30 dias, o app pergunta quantos dias a mais você fica (até responder, o ponto de viagem não
vale). O dia de estrada é um dia normal: sem treino, é falta (a folga de 100 HP fica a critério do jogador).
Na viagem, a **Comida** não começa com a dieta padrão: o dia começa vazio e você anota o que comer (rancho,
restaurante); o Sistema confere a meta no dia seguinte como sempre (dia sem nada anotado não conta). As **Medidas** são
só com a fita: o abdômen sozinho vale os +5 XP do dia (sem balança, o peso fica em branco), e as semanais seguem
normais. As revisões da meta automática de calorias ficam pausadas; se você ligar o automático durante a viagem, a
primeira conta sai na hora, com os dados até a véspera dela. Ao voltar (o modo acaba), tudo volta ao normal.

**Sem aparelhos hoje** (na viagem ou em dia de chuva forte, antes ou durante o treino): troca o que precisa de barra,
paralela ou banco por exercícios no chão ou com a mochila carregada, que trabalham os mesmos músculos (mergulho →
flexão diamante; elevação de joelhos/pernas → deitado; L-sit e front lever → prancha oca; remada australiana e barra →
remada curvada com a mochila; banco → versão no chão ou afundo). As séries ficam iguais e o alvo sobe onde o substituto
é mais fácil; cada um mostra "no lugar de". Cadeira e mesa ficam de fora (podem quebrar). A missão vale normal (XP,
sequência e etapa); a Dungeon de Rank e a Avaliação continuam pedindo os aparelhos.

## Como publicar e instalar no celular

O app é só arquivos estáticos, sem etapa de build. O GPS exige HTTPS, então ele precisa estar hospedado.

**GitHub Pages:** no repositório, vá em *Settings → Pages*, escolha *Deploy from a branch*, selecione a branch
`main` e a pasta `/ (root)`. Em um ou dois minutos o endereço aparece nessa mesma página.
(No plano gratuito do GitHub, o Pages exige repositório público. O código fica visível, mas seus dados não:
eles nunca saem do aparelho.)

**No Android:** abra o endereço no Chrome → menu ⋮ → **Adicionar à tela inicial / Instalar app**.
Permita a localização quando o app pedir.

**Para testar no computador:**

```bash
python3 -m http.server 8000
```

Depois abra `http://localhost:8000`.

## App Android (opcional)

Em **Mais → App Android** há o instalador (`download/o-sistema.apk`, menos de 1 MB, fora da Play Store).
É o mesmo app, com o **bloqueio de WhatsApp, Gmail, redes sociais (Instagram, TikTok, YouTube, Facebook, X) e streaming na Zona de Penalidade** (mesmo sem abrir o app),
lembrete da missão e dados a salvo de "limpar dados do navegador". A partir do 2.5, o bloqueio e o lembrete respeitam
a troca do descanso de uma semana. Detalhes, permissões e build em
[`android/README.md`](android/README.md).

## Backup

Os dados ficam só no aparelho. Em **Perfil → Baixar backup** sai um arquivo `.json` com tudo, menos as fotos.
As fotos (progresso, Meu porquê, Abertura da Missão e comprovantes) saem em **Perfil → Baixar fotos**: um ou mais
arquivos `sistema-fotos-….json` (até ~6 MB cada, com as fotos em base64 e os dados de cada uma). **Restaurar fotos**
traz de volta, um arquivo de cada vez no app Android, sem duplicar.
Se você limpar os dados do navegador ou desinstalar o app sem backup, perde o histórico.

## Estrutura

```
index.html, manifest.webmanifest, sw.js   casca do PWA
css/styles.css                            tema (azul; vermelho na Zona de Penalidade)
js/app.js, core.js                        inicialização, rotas e eventos
js/store.js                               estado e fotos no IndexedDB
js/game.js                                XP, nível, rank, Ouro, fechamento dos dias, penalidades
js/tracks.js                              trilhas, progressão de carga, provas em partes e Medição
js/blocos.js, tempos.js                  conteúdo das trilhas em blocos; corrida contra o tempo, por idade e sexo
js/condicao.js, analises.js                campos da Condição e os cruzamentos com missão, dieta, peso e fita
js/saber.js, grandes.js                   Salão do Saber (estudos, Anki, prova final) e Grandes Prêmios
js/carga.js                               academia: máximo estimado, provas × o peso e carga de cada exercício
js/rank.js, medicao.js                    rank do jogador, Medição de Rank e chefes dos ranks pulados
js/personagens.js                         o que é da pessoa e o que é do personagem, troca e chegada da versão 2
js/ocr.js                                 leitura dos comprovantes de PIX (Tesseract.js, no aparelho)
js/classes.js, js/classes/                as cinco classes: nomes, coleção, chefes, itens, cenas e textos
js/colecao.js, premios.js                 coleção, poder da semana, formas, Salão dos Artefatos, energia e baú (o mesmo motor em todas)
js/fx-classe.js, momentos.js              gestos, cenas, poder da semana, relíquias e momentos de cada classe
js/arte/, arte-colecao.js, arte-itens.js  desenhos em SVG das peças, dos itens e dos cenários
js/views/                                 telas
data/taco.json                            Tabela TACO (NEPA/UNICAMP)
vendor/                                   Chart.js e Tesseract.js (embutidos para funcionar offline)
```

Para simular outra data em testes: `?hoje=AAAA-MM-DD` na URL.
