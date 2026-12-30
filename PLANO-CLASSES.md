# Plano: personagens e classes

Decidido em conversa em dezembro de 2026. **As cinco classes estão prontas na branch `versao-3`** (29/12/2026), seguindo
o documento do jogador. Falta o resto da 3.0 (personagens, uma trilha por personagem, Medição sem rank provisório) para
ir ao ar: as regras prontas já estão no README desta branch. O que ainda falta decidir está no fim.

## 1. Classe e trilha são coisas separadas (27/12/2026)

Substitui a decisão anterior ("a classe é o plano de treino"), que está no histórico do Git.

- **[decidido]** **Trilha** = o treino (calistenia, corrida, academia). **Classe** = a identidade: coleção, prêmios,
  poderes, cores, títulos. Qualquer classe pode ser jogada com qualquer trilha.
- **[decidido]** Classe + **uma** trilha formam o **personagem** e são escolhidas no início. Para mudar de trilha,
  cria-se outro personagem. A lista de trilhas está no `PLANO-3.0.md`, item 28.
- **[decidido]** A 3.0 é lançada com todas as classes.
- **[decidido]** **Rank E:** o jogador é **"Aprendiz de [classe]"** (não existe mais "Humano"). No rank D acontece a
  mudança de classe.
- **[decidido]** O conteúdo de cada classe vem num documento do jogador; os campos "A pensar" são decididos juntos.
- **[discutir]** Consequência: o combustível da coleção de cada classe tem que existir em **qualquer** trilha
  (missões, recordes, marcos, dungeons, sequência). Se depender de km ou de barras, trava quem escolheu outra trilha.
- Os alvos por classe da versão anterior (Guerreiro 10 km, Ranger meia maratona com prêmio para a maratona) saem: a
  distância passa a ser da trilha Corrida.

## 2. Personagens

> **Feito em 30/12/2026** na branch `versao-3` (`js/personagens.js`; escolhas no item 48 do `PLANO-3.0.md`).

- Cada personagem tem uma classe e começa **do zero** (coleção, nível, Ouro). O jogador pode ter vários.
- Tela de **Seleção de personagem**, como num MMO, sem senha (é a mesma pessoa no mesmo celular). O app abre no
  personagem logado; trocar fica em Mais → Personagens.
- **Sempre há um personagem logado.** A missão do dia é a dele.
- **Troca:** só depois de cumprida a **missão do dia** do personagem que começou o dia **[decidido em 27/12]**.
  O pedido vale até as 23:59 e a troca acontece no dia seguinte. Em dia sem missão (descanso, viagem), é livre.
- Com mais de um personagem, o app tem um **salão de seleção de personagem** na entrada.
- Personagem deslogado: sem missão, sem penalidade, não perde nada.

| É da pessoa (igual em todos os personagens) | É do personagem |
|---|---|
| Peso, medidas, fotos, dieta e calorias, modo viagem, dia de descanso, Zona de Penalidade, toque de recolher, diário e ritual | Classe e plano de treino, rank, etapas, XP e nível, Ouro, sequência, títulos, coleção da classe, Arsenal, dungeons |

- **Zona de Penalidade:** é da pessoa e vale em qualquer personagem, seja qual for o que falhou. Com penalidade
  ativa, **não dá para trocar de personagem** até cumprir o treino da Zona do personagem que sofreu a penalidade.

## 3. Medição de Rank e os prêmios dos ranks pulados

> **Feito em 30/12/2026** (`js/medicao.js`), menos os **prêmios atrasados**, que vêm com o motor novo das dungeons.

- Personagem novo faz a **Medição de Rank** para o treino começar na dificuldade certa. O rank medido vale na hora.
- **O rank provisório sai do jogo** (o que subia um degrau a cada 14 dias).
- **Item que define a classe** (o Manto, no Necromante; cada classe terá o seu): vem na mudança de classe, ao chegar
  no D treinando, ou **logo depois da Medição** se ela puser o personagem no D ou acima (mesmo no B).
- **Comandantes dos ranks pulados:** cada um vem numa luta de chefe no formato da Dungeon de Rank, logo depois da
  Medição, em ordem (D, depois C, depois B…), uma por semana. As lutas usam as provas do rank em que o personagem
  entrou, então também **confirmam a Medição**.
- **Prêmios atrasados** (itens do Arsenal e vagas do Registro dos ranks pulados): não vêm de imediato.
  - Cada dungeon do rank novo traz, além do prêmio normal, **um prêmio garantido dos atrasados**, do rank mais
    baixo para o mais alto.
  - O ritmo é calculado para zerar os atrasados dentro do rank atual. O que não couber passa para o próximo rank.
    Tudo tem que dar para fechar até o S.
  - Para as vagas atrasadas do Registro, as dungeons trazem corpos extras (os corpos também continuam vindo dos
    feitos: recordes e marcos).

## 4. Princípios para criar cada classe

- **Rank S é elite**, bem acima do 1% da humanidade, alguém que as pessoas admiram. Peça final, títulos e prêmios do S
  têm que passar por essa régua.
- Toda classe é **colecionável**, como o Necromante coleciona sombras.
- As 4 peças de cada classe: **combustível** (o esforço real que alimenta), **coleção**, **poderes** (só mais
  recompensa ou escolha; nunca treino mais leve nem penalidade menor) e **escada de títulos** própria.
- Cada classe tem: item que define a classe, cores, prêmio de cada rank (o equivalente dos comandantes), corpos
  colecionáveis e artefatos.

### As cinco classes

| | Necromante | Ranger | Assassino | Tanque | Mago |
|---|---|---|---|---|---|
| Coleção | sombras | feras | Fedayeen | irmãos de armas | golens |
| Pista | corpo | rastro | informação | chamado | matéria-prima |
| Palavra | Levante-se | Corra comigo | Seja meus olhos | Fique atrás de mim | Eu te dou um nome |
| Gesto | toque | segurar 2 s | 3 batidas | erguer o escudo | traçar a runa |
| Item da classe | Manto | Ezer | Manto de Annatar | Beauséant | Cajado de Olórin |
| Energia | HP | Vínculo | Sigilo | Firmeza | Mana |
| Poder da semana | Invocação | Cavalgada | Operação | Formação | Conjuração |

O Mago ocupa o lugar do Guerreiro da lista antiga. Dados em `js/classes/<classe>.js`; um motor só para todas.

**Equilíbrio** (valor médio de cada poder em XP + Ouro acima de uma missão comum, com sorte de 0 a 15%): rank D 39 a 50 ·
C 100 em todas · B 50 a 77 · A +1 tentativa em todas (chance igual) · S 129 a 155.

### O que foi completado fora do documento (29/12/2026, a revisar com o jogador)

- **Poderes de vantagem pequena que faltavam:** Necromante, Livro dos Nomes Esquecidos (1 vez por semana, a última pista
  perdida volta com 1 tentativa) e Anel dos Olhos Violeta (escudo da falta); Ranger, Sino do Passo Alto (devolve) e
  Peitoral do Marechal (escudo).
- **Ajustes de equilíbrio:** A Galhada sorteia o baú duas vezes com +8% de sorte; o segundo baú de O Ronco da Serra é
  normal; a opção mista de Khazgar dá 25% de XP, e não 50%.
- **Regras:** a marca de evolução no nome ("da Guarda", "Zero", "do Templo", "de Emet") só vai para quem evoluiu; os
  poderes do rank A não valem para a peça final; o Aprendiz pode trocar de classe até o rank D; o Santo Graal mostra o item
  que a dungeon guarda, mas cair continua sendo sorte; Durendal não troca um chefe do rank A (o efeito já aconteceu); um
  gesto errado nunca gasta tentativa; todo gesto tem "Fazer por mim" (acessibilidade).
- **Textos:** as frases do Relatório do dia e do Bilhete do dia, os textos e a duração das cenas, os textos das telas.
- **Arte:** cenários de cada terra, rostos do forro, runas (Barro, Página, Faísca, Astro, Emet), emblemas dos escudos,
  objetos dos golens, desenho dos chefes, silhueta do jogador ao lado do Ezer.
- **Cenas:** dá para rever pela ficha do item da classe, no Arsenal.

## 5. Falta decidir

- Prêmios do rank E, agora que o Aprendiz já tem classe (hoje: as pistas dos feitos ficam guardadas para o rank D).
- Migração do save atual: ver `PLANO-3.0.md`, item 24.
- Em aberto: o passe de viagem valer também na Zona de Penalidade (só Netflix, Crunchyroll e Prime). Precisa de app
  Android novo.
- **Chave do app Android:** ficou na máquina antiga e se perdeu. Na primeira mudança no Android: gerar uma chave nova,
  entregar ao jogador para guardar num lugar privado e reinstalar o app uma vez (backup → desinstalar → instalar →
  restaurar o backup).
- A lista de outras alterações que o jogador vai mandar (numerada, com [decidido] ou [discutir]).
