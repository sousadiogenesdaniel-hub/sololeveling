# Plano da versão 3.0

Lista viva de tudo o que foi conversado para a 3.0. **Nada é feito de memória:** antes de construir, tudo é lido
daqui; cada item tem número e status, e o arquivo é atualizado (e enviado ao GitHub) a cada conversa que decide algo.

Status: **[decidido]** pronto para fazer · **[discutir]** ainda em conversa · **[feito]** já está no ar (vira regra no
README e no Manual).

## Decisões gerais

1. **[feito] Recomeço limpo** (`recomecoLimpo`, `js/personagens.js`).
   - Parte do backup de 24/12/2026.
   - Saem as penalidades: as multas pendentes e a missão da Zona de Penalidade.
   - Os dias desde então até o recomeço não são cobrados.
   - XP, nível, Ouro e o resto continuam como estavam em 24/12. As perdas das faltas até 24/12 ficam.
   - A sequência recomeça do zero.
   - Acontece na chegada da versão 2, seja o backup restaurado ou os dados que já estavam no aparelho: se há multa, Zona ou dia sem
     missão, a tela avisa o que sai. Os prazos das dungeons abertas esperam. Quem está em dia não recomeça: a sequência continua.
2. **[decidido em 27/12] Classes voltam para a 3.0** (a pausa foi desfeita: elas estão no motor do jogo). Plano em
   `PLANO-CLASSES.md`. **[feito em 29/12, branch `versao-3`]** As cinco classes estão prontas. A branch só vai para a
   main quando o resto da 3.0 estiver pronto: uma migração só do save.
3. **[decidido] Foco da 3.0:** layout e problemas do app.
4. **[feito] App Android novo, com chave de assinatura nova** (a antiga se perdeu). Certificado SHA-256 `35e8da62…e4e4`.
   - O jogador reinstala uma vez, levando o backup e as fotos (Perfil → Baixar backup e Baixar fotos).
   - A chave nova vai para o jogador guardar num lugar privado.
   - O jogo muda para a 3.0 também dentro do app 2.6 (ele abre o site), então a troca do app pode ser feita com calma. O Início mostra o
     passo a passo enquanto o app instalado for o antigo.

- **[decidido em 27/12] Premissa do rank S:** o rank S é elite, um ponto fora da curva, bem acima do 1% da humanidade;
  alguém que as pessoas admiram. Toda meta de S (trilhas, títulos, dungeons, classes) tem que passar por essa régua:
  na dúvida, a mais difícil.

## Layout e problemas

### Ritual (primeira abertura do dia) e Meu porquê

5. **[decidido]** O ritual mostra **uma frase só**, da nova categoria **Meu porquê**, que o jogador edita. Ela não vem
   mais da categoria Geral.
6. **[decidido]** Saem as categorias de frase Depois de uma falta, Zona de Penalidade, Semana perfeita e Dia de
   Dungeon. Fica **Noite / toque de recolher**. As frases continuam aparecendo no seu contexto ao abrir o app, como hoje.
   - **[decidido]** A Geral fica (mensagem ao abrir o app). As frases das categorias que saem vão para a Geral.
   - **[decidido, proposta sem objeção]** A tela de bloqueio da Zona de Penalidade, que usava as frases curtas da
     categoria Zona de Penalidade, passa a mostrar a frase do Meu porquê.
7. **[decidido]** Fotos do ritual: **antes** e **atual** lado a lado; a da **meta** embaixo, maior e centralizada.
   Depois, a frase e o botão "Eu lembro" (do jeito de hoje). Pode rolar a tela até o botão.
8. **[decidido]** No topo do ritual: um painel estilizado, com cara de tela tática, mostrando **rank, nível e título**,
   com animação.

### Menu (Mais)

9. **[decidido]** Ordem: 1 Perfil · 2 Condição · 3 Medidas · 4 Atividades extras · 5 Dungeons · 6 Salão dos Títulos ·
   7 Exército (com o nome da classe, item 13) · 8 Salão dos Artefatos · 9 Diário · 10 Loja · 11 Penalidades · 12 Impulso · 13 Registro do Sistema ·
   14 Bloqueio de apps.
   - **[decidido]** O **Meu porquê** (editar a frase e as fotos do ritual) fica dentro do **Perfil**.
10. **[decidido]** **Fotos** entra em **Medidas**, no fim da tela.
11. **[decidido]** **Registro de Dungeons** entra em **Dungeons**.
12. **[decidido]** **Relatório semanal** vai para o fim da aba **Evolução**.
    - **[decidido]** Continua abrindo sozinho, como pop-up, na primeira abertura do app em cada semana.
13. **[decidido]** Renomear: Sala dos Títulos → **Salão dos Títulos**; Arsenal → **Salão dos Artefatos** (o layout do Arsenal
    fica como está, em todos os textos que falam dele).
    - **[decidido em 29/12, feito na branch `versao-3`]** O menu Exército leva o nome do exército da classe: Exército das
      Sombras, Exército Selvagem, Fedayeen, Ordem do Templo ou Legião de Emet. Os avisos que apontam para ele usam o
      mesmo nome. "Exército" só aparece para quem ainda não escolheu a classe.

### Condição

14. **[decidido]** **Campos de acompanhamento cadastráveis:** o jogador cria o campo (nome, unidade, tipo). Sono,
    energia e celular à noite vêm prontos (embutidos). O **Foco deixa de ser embutido**: vira um campo cadastrado, e o
    histórico de hoje migra para ele.
    - **[decidido]** Tipos de campo: número (com unidade: horas, copos, mg…), escala de 3 níveis
      (ruim/ok/bom, como energia), sim/não (como celular à noite) e horário (ex.: hora de dormir).
    - **[decidido]** Para colorir o quadro, cada campo precisa dizer o que é bom: maior é melhor, menor é melhor, faixa
      ideal (ex.: sono de 7 a 9 h) ou "sim é bom / não é bom".
    - **[decidido]** Cada campo diz se vale para o próprio dia ou para a noite anterior (como sono e celular hoje).
    - **[decidido]** XP: continua +5 por dia registrado, não por campo (senão vira farm de XP).
15. **[decidido]** Todo campo novo ganha **quadro de assiduidade** automático (como hoje) e entra nas análises.
16. **[decidido]** O **quadro** sobe para logo abaixo do registro da Condição; o resto vem depois, como hoje.
17. **[decidido]** **Condição + Evolução:** cruzar os dados (sono, energia, campos novos) com treino, dieta, peso e
    medidas para dar análises melhores.
    - **[decidido]** Uma seção de análises que só mostra um cruzamento quando há dados suficientes (ex.: 14
      dias com os dois dados), escrita em frases ("nos dias com X, você Y").

### Exército

18. **[decidido, corrigido em 29/12, feito na branch `versao-3`]** Tudo segue a classe do jogador: textos, cores e
    design, como na prévia das classes. Não existe mais versão neutra, porque todo jogador escolhe a classe no início.
19. **[decidido]** Remover a parte de **Classes do rank D** do Exército.
    - Superado pelo item 23: todo jogador escolhe a classe no início.

### Títulos

20. **[decidido, corrigido em 29/12]** Três tipos de título: **para todos**, **de trilha** (dependem da trilha do jogador)
    e **de classe** (9 por classe, já definidos em `js/classes/`; não mudam). A anotação de que títulos por classe foram
    descartados estava errada.
21. **[decidido]** Remover as escadas por trilha ("Calistênico rank X", "Corredor rank Y"…). Os títulos de trilha novos
    são feitos (reps, km, habilidades), não ranks.
22. **[decidido]** Revisar a dificuldade: título tem que ser um desafio de verdade, difícil mas possível, dentro do que a
    jornada até o rank pede. Ex.: **O Incansável** = 295 km de **corrida** (7 maratonas).
    - **[decidido]** Quem já tem um título que ficou mais difícil **perde** até cumprir a regra nova. O que já foi feito
      continua contando.
    - **[decidido]** Títulos de classe só aparecem para quem é daquela classe.
    - **[aprovado e feito na branch `versao-3`, 30/12]** Lista completa no documento "Títulos da 3.0"
      (https://claude.ai/artifact/KRgjwwKmmDtgzgcMSP7R6x): 24 para todos, 24 de trilha e 45 de classe
      (`js/lista-titulos.js` e `js/classes/`). As trilhas novas dizem as modalidades delas em `tags` (calistenia, academia,
      corrida, v, heavy, curta, longa, maratona, combo); é isso que decide quais títulos aparecem.
    - As provas novas da calistenia precisam gravar os máximos com estas chaves: `muscleUp`, `bandeira` (s por lado) e
      `hspuLivre`. Nas trilhas novas, todo item de corrida deve ser em km ou m (os por minuto não somam quilômetros).

## Início do jogo, trilhas e personagens (27/12/2026)

23. **[decidido]** Ao iniciar o jogo, duas perguntas: **qual classe você será** e **qual trilha escolhe percorrer**.
    - **[decidido]** **Uma trilha só por personagem.** Para outra trilha, cria-se outro personagem. Quem quer duas
      modalidades escolhe uma trilha combinada (item 28). Saem do jogo: principal e secundárias, promoção, mínimo
      semanal da principal e corpos retidos.
    - **[decidido]** A 3.0 é lançada com **todas as classes** prontas.
24. **[decidido]** Importar dados: antes das duas perguntas vem **"Continuar com a classe e a trilha?"**. Se sim, elas
    não aparecem. Classe, trilhas e todos os personagens vão no backup.
    - **[decidido]** Exceção: na primeira importação do jogador atual, as duas perguntas aparecem sempre, e a classe e
      a trilha do backup são ignoradas. **[confirmado em 29/12]** Ele abre a 3.0 como um jogador novo, com as duas
      perguntas, mesmo com os dados da versão 2 importados.
    - **[decidido]** Para ele: nível, XP e Ouro continuam (como no item 1); saem as três trilhas de hoje (calistenia,
      corrida e academia) e entra **Calistenia + meia maratona**.
    - **[decidido, proposta sem objeção]** O histórico e os títulos que ainda valem continuam. A trilha segue na
      etapa em que a calistenia dele está, e a corrida entra calibrada pelo que ele corre hoje (Avaliação). Se a classe escolhida não for
      Necromante, a coleção **vira a da classe nova** **[decidido em 29/12, motor feito na branch `versao-3`]**: cada
      corpo guardado, sombra e item vira o par dele (mesmo grau, rank e nível). Nada se perde (`converterClasse`).
25. **[decidido]** Troca de trilha = personagem novo. Salão de seleção quando houver mais de um. A troca é pedida depois
    da missão do dia e vale no dia seguinte; em dia de descanso ou viagem, o pedido é livre (detalhes no `PLANO-CLASSES.md`, seção 2).

## Trilha Calistenia: muscle up, handstand push up e human flag

26. **[decidido]** Os três passam a ser treinados e a cair nas provas de rank, sem treino deles no rank E. O resto da
    trilha fica como está. O conteúdo das trilhas é responsabilidade do Claude.
27. **[decidido, proposta sem objeção]** Escada (linha = rank em que o jogador está; a prova é a do rank seguinte):

    | Está no rank | Muscle up | Handstand push up | Human flag |
    |---|---|---|---|
    | E | nada novo (base: mergulho e remada) | nada novo (flexão pike, já existe) | nada novo (prancha lateral, já existe) |
    | D | base: primeiras barras | sustentar a parada de mão na parede | prancha lateral mais longa |
    | C | barra explosiva, mergulho na barra reta. **Prova B: 3 barras até o peito** | pike com pés altos, negativa na parede. **Prova B: parada de mão na parede, 45 s** | só preparação: suporte no poste, pernas no chão. Sem prova |
    | B | negativas e os primeiros. **Prova A: 3 seguidos** | na parede. **Prova A: 5 seguidos** | grupada e depois pernas abertas. **Prova A: pernas abertas, 5 s de cada lado** |
    | A | volume. **Prova S: 10 seguidos** | na parede. **Prova S: 15 seguidos, cabeça até o chão** | completa. **Prova S: 15 s de cada lado** |

    - Tudo estrito (sem balanço). Entram **no lugar** de exercícios parecidos, no começo do treino, com poucas
      repetições e longe da falha: tendão, punho e ombro adaptam mais devagar que músculo.
    - Handstand push up **livre** (sem parede): não entra na prova (equilíbrio e risco de queda); vira título Mítico.
    - Provas A e S em **2 dias** (dia 1: habilidades e força; dia 2: resistência). A do S passa de 10 para 13 provas.
    - **Local:** o jogador atual não tem poste, espaldar nem barra livre onde treina no parque, mas tem mais afastado.
      Então muscle up e human flag ficam juntos em 1 ou 2 dias da semana, marcados como "dia do local com barra alta"
      (o app já aceita até 3 locais de treino); nos outros dias, só o que dá para fazer no local de sempre.

## Lista de trilhas (27/12/2026)

28. **[decidido]** Trilhas da 3.0 (outras podem entrar no futuro):

    | Só uma modalidade | Calistenia + corrida | Academia + corrida |
    |---|---|---|
    | Calistenia (a de hoje, com o item 26) | + corrida curta (10 km) | + corrida curta (10 km) |
    | Calistenia V shape | + meia maratona | + meia maratona |
    | Academia heavy lifting | + maratona | + maratona |
    | Academia V shape (a de hoje) | | |
    | Corrida meia maratona | | |
    | Corrida maratona (a de hoje) | | |

    - **[decidido]** Rank S com corrida curta: 10 km em ritmo de atleta amador. Com meia maratona: ver o item 30.
    - **Como construir:** blocos que se combinam (calistenia, calistenia V, academia heavy, academia V, corrida 10 km,
      meia e maratona), não 12 trilhas escritas uma a uma. Corrigir um bloco corrige todas as trilhas que o usam.
    - **Calistenia V shape:** outro foco, sim. Menos séries longas de resistência, mais ombro e dorsal com variações
      difíceis e carga extra (mochila ou colete), 6 a 15 reps, e a proporção ombro ÷ cintura entra na prova de rank,
      como na Academia V.
    - **Academia + corrida** usa o bloco Academia V: a perna pesada do heavy lifting briga mais com a corrida.
29. **[decidido em 27/12] Trilha combinada é uma trilha só** (corrige a proposta anterior, de 3 dias de força e 3 de
    corrida com etapas separadas, que foi descartada):
    - **Todo treino tem calistenia e corrida juntas.** A calistenia é a de hoje inteira, com os exercícios novos (item
      26). O treino fica mais longo, e tudo bem.
    - **Um rank só e uma etapa só.** A corrida é um exercício do treino como a flexão: um tiro de 1.000 m é uma linha
      da lista. Conta nos 80% do alvo e tem que ser feita para o treino valer na etapa. A Dungeon de Rank tem provas
      dos dois tipos, para um rank único.
    - O foco é a calistenia: a corrida é leve em vários dias, com o volume necessário para cumprir as provas no prazo.
    - Vale para todas as trilhas combinadas (calistenia ou academia + corrida).
    - **Semana da Calistenia + meia maratona (conteúdo a cargo do Claude):**

      | Dia da fila | Calistenia | Corrida |
      |---|---|---|
      | 1 (depois do descanso) | Empurrar A | Longão |
      | 2 | Puxar A | Leve |
      | 3 | Pernas e core A | Trote de ~10 min, como aquecimento |
      | 4 | Empurrar B | Leve |
      | 5 | Puxar B | Forte: tiros numa semana, ritmo na outra |
      | 6 | Pernas e core B | Trote de ~10 min, como aquecimento |

    - Volume estimado por semana, do início ao fim de cada fase: D 9 → 14 km · C 14 → 22 · B 22 → 33 · A 33 → 45 ·
      S 43 → 56. Longão: até 4,5 / 8 / 14 / 19 / 22 km, com trechos em ritmo de prova no A e no S. A semana leve (−30%)
      vale também para a corrida.
    - Duração estimada (2,5 s por rep, 75 s de descanso): dias normais de 40 a 65 min no começo e de ~80 a 100 min no
      fim; dia do longão de ~45 min no começo a ~3 h no fim do S.
    - **[decidido, proposta sem objeção]** Poder dividir o treino do dia em dois horários (ex.: corrida de manhã, calistenia à noite), com
      ponto nas duas partes. A missão só vale com as duas feitas no mesmo dia.
30. **[decidido em 27/12] Provas de corrida da Calistenia + meia maratona** (as 2h30 citadas antes foram erro de
    digitação):

    | Rank | Prova | Prazo mínimo, contado do zero |
    |---|---|---|
    | D | 3 km sem parar | 2 meses |
    | C | 5 km sem parar | 4 meses |
    | B | 10 km sem parar | 6 a 7 meses |
    | A | 21 km em 1h45 (~4:59/km) | 11 meses (perto do fim de 2027) |
    | S | **21 km em 1h30** (~4:16/km) | 20 meses |

    - O app ajusta os tempos por idade e sexo (tabela de age grade; referência: homem de ~30 anos).
    - O prazo é o mínimo: a carga só sobe com 80% do treino no alvo, então a etapa se repete até a corrida acompanhar.
31. **[decidido em 30/12]** Rank S das outras trilhas com corrida, no mesmo nível de dificuldade:

    | | 10 km | Meia maratona | Maratona |
    |---|---|---|---|
    | Combinadas (calistenia ou academia) | 41 min | 1h30 | 3h10 |
    | Só corrida | não existe essa trilha | 1h22 | 2h50 |

## Dungeons

32. **[feito]** As dungeons refletem a trilha do personagem e são difíceis para o nível dele, conforme as
    características de cada dungeon. Motor em `js/motor-dungeon.js` (itens 45 e 49).

## Em aberto, de antes

- **[decidido em 30/12, feito na branch `versao-3`]** Passe de viagem vale também na Zona de Penalidade (só Netflix,
  Crunchyroll e Prime Video), **se o modo viagem estiver ligado**. Precisa do app Android 3.0 (código pronto e testado; falta
  gerar o instalador com a chave nova).

## Mudanças de 30/12/2026

### Feitas na branch `versao-3`

33. **[feito]** **Topo do Início maior**, com destaque para o título. Ao lado do Ouro aparece a energia da classe (HP,
    Vínculo, Sigilo, Firmeza ou Mana), do rank D em diante, com um símbolo por classe.
34. **[feito]** **Toque no losango do rank** abre o resumo do jogador em uma tela só: foto meta grande e centralizada, nome,
    título, rank, nível, artefatos, peças da coleção (no rank E, as pistas guardadas), Janela de Status e "Ir para Perfil".
35. **[feito]** **Card da missão** mais limpo: nome do treino, barra do caminho até a Dungeon de Rank (o que já foi, o que a
    missão de hoje soma, o que falta; uma divisão por etapa), prêmio com os símbolos de XP e Ouro e o botão. 100% da barra é
    a hora em que a Dungeon de Rank abre pela primeira vez.
36. **[feito]** **Ordem do Início:** Zona de Penalidade, dungeons e baú (quando houver), Missão diária, impulso, avisos da
    classe, Calorias, Lembretes, Janela de Status.
37. **[feito]** **Contadores com a família Corrida:** longão, leve, ritmo, tiros, trote e corrida livre, somados em km. As trilhas
    novas entram nela pelo nome do exercício (`tipoCorrida`).
38. **[feito]** **Duas medições por semana**, +15 XP cada, com dois dias escolhidos pelo jogador (no mínimo um dia de intervalo) e
    lembrete nos dois.

### Itens 9 a 12 da lista de 29/12 (aprovados em 30/12)

39. **[feito]** **Frases da classe** na abertura do app, menos na primeira do dia: 8 por classe (`js/frases-classe.js`), em rodízio
    (todas passam antes de repetir), alternando com as mensagens do jogador. Sem mensagens próprias, só as da classe.
40. **[feito]** **Grandes Prêmios** (`js/grandes.js`): um por rank (D a S), do mundo real, em hierarquia de valor, com foto e preço
    opcionais. Ficam no topo da Loja, com cadeado, e abrem com animação própria, a última da subida de rank.
    - São da pessoa, não do personagem; sem custo em Ouro (o rank é o preço); liberado fica liberado, mesmo perdendo o rank; o
      prêmio trava quando a Dungeon de Rank dele abre; ao resgatar, guarda a data e uma foto; com o preço, mostra quanto guardar
      por mês até o rank. Lugar vazio de um rank já conquistado abre assim que o prêmio é escolhido, e não muda mais.
    - Falta: entrar no cadastro do primeiro acesso, junto com a classe e a trilha (item do primeiro acesso). Hoje o convite
      aparece na abertura do app, uma vez, e continua em Lembretes.
41. **[feito]** **Janela de Status:** FOR igual (nas trilhas só de corrida, o 1 km mais rápido no GPS: 7:00/km vale 10 pontos e 3:10/km,
    100); AGI em relação à corrida do rank S da trilha (10 km, meia ou maratona), até 80 pontos pela distância e o resto pelo ritmo
    projetado; sem corrida na trilha, a referência são os 10 km; INT = Salão do Saber; PER = meta de calorias (a INT antiga); VIT e
    DIS iguais. Tempos do S: 41 min, 1h30 e 3h10 nas combinadas; 38 min, 1h22 e 2h50 nas só de corrida (mulheres: 12% a mais).
    - O melhor 1 km é medido durante o percurso, na web e no Android (`Percurso.java`). Corridas antigas usam o ritmo médio.
42. **[feito na web; Android compilado e testado só em testes automáticos]** **Salão do Saber** (`js/saber.js`): livro, curso ou material
    com páginas e exercícios, meta por dia, por semana ou prazo (uma calcula as outras), prova final com nota mínima, leitura e Anki
    todo dia, em Lembretes. Feito: +5 XP e +10 Ouro; não feito: −10 XP e −20 Ouro.
    - O jogador escolhe os dias de estudo (descanso e viagem não cobram); um resultado só por dia, com os dois feitos; a leitura é
      registrada pela página em que parou, e a meta se recalcula; ontem pode ser corrigido hoje; mudanças valem a partir do dia
      seguinte, e o primeiro dia dá prêmio sem cobrar.
    - INT = regularidade nos últimos 30 dias (80%) e sequência (20%), média da leitura e do Anki de quem usa os dois.
    - **Anki comprovado** (`Anki.java`): o app Android 3.0 lê no AnkiDroid, com a permissão do jogador, quantos cards faltam no
      baralho escolhido, ao abrir, na hora do lembrete, às 23h50 e às 3h50 (o dia do Anki vira às 4h). Só vale para o AnkiDroid
      no mesmo celular. Sem o app, vale o check do jogador. **Falta testar num celular de verdade.**
    - **Prova final:** o app monta o pedido (material, nº de questões fechadas e abertas), o jogador leva ao Claude e importa a
      prova; as fechadas se corrigem sozinhas e as abertas, pelo gabarito.
    - **[decidido em 30/12, feito]** Concluir um material dá o prêmio de uma missão: +100 XP, +100 Ouro e um baú, uma vez por
      material. Com prova final, só ao passar nela. Material de menos de 7 dias, do cadastro ao fim, conclui sem prêmio (senão
      um texto curto por dia viraria farm de XP). Não conta como missão na etapa, na sequência nem nos títulos.

### Ritual e menu (30/12/2026, feitos na branch `versao-3`)

43. **[feito]** Itens 5 a 8 (ritual): painel de identificação animado, Antes e Agora lado a lado, Meta maior embaixo, uma
    frase só (Meu porquê, até 280 caracteres). As categorias Depois de uma falta, Zona de Penalidade, Semana perfeita e Dia
    de Dungeon saíram; as frases delas foram para Geral. A Zona mostra o Meu porquê.
44. **[feito]** Itens 9 a 13 (menu): ordem e nomes novos. O **Salão do Saber**, criado depois da lista, entrou logo depois de
    Atividades extras, porque também é do dia a dia. Os endereços antigos (Fotos, Registro de Dungeons, relatório) levam
    para o lugar novo.
45. **[aprovada e feita]** Dungeons (item 32): https://claude.ai/artifact/T3e4EAjNXvSxwXPnsfnJbm. Achado que
    motivou a proposta: os limites de tempo de hoje são fixos (20, 25 e 15 min) e o volume cresce com os máximos, então do
    rank C em diante boa parte das dungeons não cabe no tempo nem sem descanso (circuito comum: 26 min no C, 37 no B, 48 no
    A, 68 no S). O motor novo só é construído depois das respostas às 6 perguntas do documento.

### Condição (30/12/2026, feita na branch `versao-3`)

46. **[feito]** Itens 14 a 17. Campos do jogador (até 12) com os 4 tipos, o que é bom, noite ou dia, e "preencher todo dia"
    (desligado, o campo não entra na conta dos +5 XP: serve para o que só acontece às vezes). Editar, pausar (guarda o
    histórico) e apagar (some com ele). Quem já registrava o Foco ganha o campo Foco com o histórico inteiro.
    - As análises cruzam cada campo com missão, séries no alvo, calorias, proteína, os outros campos, o peso e o abdômen
      da semana e os dias da semana. Só mostram o que passa num controle de falsas descobertas (10%), porque são dezenas
      de comparações de uma vez. Medido com dados aleatórios: cerca de 9 em 10 telas sem nenhuma pista falsa.
    - As três pistas mais fortes também aparecem em Evolução.

### Trilhas (30/12/2026, feitas na branch `versao-3`)

47. **[feito]** Itens 26 a 31: as 12 trilhas, em blocos. Escolhas de conteúdo, a cargo do Claude, além do que estava decidido:
    - **Tempos do rank A que faltavam:** só corrida, meia em 1h35 (meia e maratona); 10 km combinado em 47 min; combinada
      maratona, meia em 1h45.
    - **Dungeon de Rank em 3 dias** na Calistenia + corrida, A e S (habilidades e força, resistência, corrida); 2 dias nas
      outras combinadas do B em diante e na Calistenia A e S. O dia vencido vale 21 dias. Na antecipada, a meia e a
      maratona pedem uma entrada só.
    - **Medição de Rank** com muitas provas: o que o jogador não faz ainda fica em branco e vale zero. Tempo de corrida: vale
      a melhor marca dos últimos 60 dias.
    - Provas da Calistenia V e do heavy lifting: no `js/blocos.js` (resumo no README).
    - O ajuste por idade é uma aproximação das tabelas de age grade (o acesso às tabelas completas falhou): conferir se alguém
      de mais de 40 anos for jogar.
    - Falta testar num celular de verdade.

### Primeiro acesso, uma trilha por personagem e personagens (30/12/2026, feitos na branch `versao-3`)

48. **[feito]** Itens 23 a 25 e seções 2 e 3 do `PLANO-CLASSES.md` (menos os prêmios atrasados dos ranks pulados, que vêm com
    o motor novo das dungeons). Principal e secundárias, promoção, mínimo semanal, rank provisório e corpos retidos saíram do
    código. Escolhas a cargo do Claude, além do que estava decidido:
    - Ordem da abertura: dados, classe, trilha, conferir e Grandes Prêmios ("Escolher depois" segue o jogo).
    - Da pessoa, além da tabela: Condição, Salão do Saber, cargas da academia, multas pagas e Grandes Prêmios.
    - A troca também não abre com treino, atividade ou dungeon em andamento. Uma atividade que atravessa a meia-noite segura a
      troca até terminar. Se o dia do pedido acabar em falta, a troca cai.
    - Vários dias sem abrir o app depois do pedido: o personagem novo responde pelos dias a partir do seguinte ao pedido.
    - O Salão aparece uma vez por dia, na primeira abertura, com mais de um personagem.
    - Backup da 3.0 com "não": o personagem novo entra no mesmo dia se o dia ainda estiver livre; os do backup ficam guardados.
    - O Grande Prêmio de um rank pulado pela Medição abre quando o chefe daquele rank cair. Rank vencido por um personagem
      libera o prêmio para a pessoa, seja quem for o logado.
    - O treino no dia de descanso continua; o segundo treino de outra trilha saiu junto com as secundárias.
    - Depois do rank S, a missão continua na etapa final, com semana leve a cada 4.
    - Falta testar num celular de verdade.

### Dungeons: respostas do jogador (30/12/2026, noite)

49. **[feito]** A proposta do motor (item 45) está aprovada, com estas mudanças:
    - **Corrida em dungeon** (fora de Inferno e Trono): até **75% da mais longa dos últimos 30 dias**, sem teto de km nas trilhas até meia
      maratona; nas trilhas com maratona, até 21 km.
    - 1: a Red caça o ponto fraco. 2: a dificuldade se ajusta sozinha. 3: trilha sem corrida pode receber corrida (até 2 km, em 1 de
      cada 5). 4: a **Emergência é sem equipamento só com o modo viagem ligado; fora dele, é com equipamento**. 5: a Estrada de Inferno
      e Trono muda por trilha. 6: sair no meio da Red continua sendo derrota.
    - **Calibragem:** a meta é vencer cerca de 8 em 10 Comuns, 6 em 10 Difíceis e 4 em 10 Brutais. O simulador de atleta (modelo grosseiro)
      dá mais que isso (97, 90 e 75%), mas a conta de cabeça com treinos reais indica que apertar mais passaria do ponto. O ajuste
      automático corrige com os resultados do jogador. Conferir depois das primeiras dungeons de verdade.
    - Testado: mais de 60 mil dungeons geradas sem quebrar nenhuma regra (tempo, máximos, corrida, pernas, equipamento). Cerca de 3% saem
      um pouco fora da duração prevista, quase todas no rank E.
    - Falta testar num celular de verdade, principalmente o GPS dentro da dungeon com a tela apagada.
50. **[feito, publicada em 30/12 à noite com o ok do jogador]** Lançar a 3.0 para o jogador começar o dia **31/12/2026** nela: escolher classe e trilha, importar os dados e fazer a
    missão. O recomeço limpo (item 1) acontece na chegada do backup da versão 2.
51. **[feito em 31/12, a pedido do jogador]** Missão correndo de casa, com ida e volta: a corrida de casa ao parque, a feita no parque e a
    da volta contam como a corrida da missão. Cada trecho é um rastreamento próprio (o GPS fica desligado durante a força) e a soma
    marca a linha. O tempo mínimo conta desde a saída de casa, com 15 min no local; na volta, a missão fecha na chegada. Corrigido junto:
    uma segunda corrida mais curta rebaixava para "abaixo do alvo" uma corrida já no alvo, porque os trechos não eram somados.
    - Falta testar num celular de verdade.
52. **[feito em 31/12, a pedido do jogador]** Guardar um rastreamento em pausa para ligar outro: a Dungeon de Campo pausada não trava mais a
    corrida da missão. Um guardado por vez; retoma, finaliza ou desiste em Atividades extras.
53. **[feito em 31/12, a partir de um erro do jogador]** O ponto de saída pergunta antes de fechar a missão com corrida faltando, e a corrida
    pode ser completada depois da saída, no mesmo dia, sem pagar nada em dobro.
