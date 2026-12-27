# Plano: personagens e classes

Decidido em conversa em dezembro de 2026. **Ainda não implementado.** Quando for feito, cada parte sai daqui e vira
regra no README e no Manual. As decisões que ainda faltam estão no fim.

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

### Checklist de cada classe (entre parênteses, o Necromante de hoje)

**Identidade:** 1. Nome da classe e do Aprendiz · 2. Descrição em uma linha · 3. Cores · 4. Cena da mudança de
classe no rank D

**Treino (agora é da trilha, não da classe; 5 a 13 saem do documento de cada classe):** 5. Modalidades e o peso de cada uma · 6. Meta de cada rank, do D ao S · 7. Prazo de cada rank ·
8. Treinos da semana em cada rank (exercícios, séries, repetições, cargas, distâncias) · 9. Como a carga progride ·
10. Provas da Dungeon de Rank (inclui critérios de corpo, como o V) · 11. Provas da Medição de Rank · 12. Mínimo de
treinos por semana · 13. Exercícios das dungeons semanais

**Coleção:** 14. O que se coleciona (sombras) · 15. Combustível: quais feitos geram peças (recordes, marcos,
dungeons) · 16. Como se obtém (extração com chance) · 17. Graus e quantidade por rank (100: 65 Soldados, 20 Elites,
10 Cavaleiros, 4 Comandantes, 1 Marechal) · 18. Nomes · 19. Evolução das peças (Soldado → Elite → Cavaleiro) ·
20. Peça final e como se ganha (Marechal)

**Prêmios:** 21. Item que define a classe e o poder dele (Manto: HP e dia de folga) · 22. Prêmio de cada rank: nome,
cor e poder (comandantes) · 23. Prêmios do rank E · 24. Prêmios especiais (Ranger: maratona completa)

**Arsenal:** 25. Tipos de item e o poder de cada tipo (armas: Ouro; anéis: XP; livros: extração) · 26. Quantos por
rank e raridade (21 itens) · 27. Nomes

**Poderes:** 28. Bônus passivos da coleção (Soldados: Ouro; Elites: sorte no baú) · 29. Poder ativo (invocar
comandante)

**Títulos e arte:** 30. Escada de títulos · 31. Visual da coleção, do item da classe e dos chefes

## 5. Falta decidir

- O conteúdo de cada classe: plano e provas por rank, item da classe, coleção, prêmio de cada rank, cores, títulos e
  poderes.
- Prêmios do rank E, agora que o Aprendiz já tem classe.
- Títulos de cada classe, equivalentes aos do Necromante (sombras, comandantes, Monarca das Sombras). Títulos de
  classe só aparecem para quem é daquela classe; os gerais são iguais para todas.
- Migração do save atual: ver `PLANO-3.0.md`, item 24.
- Em aberto: o passe de viagem valer também na Zona de Penalidade (só Netflix, Crunchyroll e Prime). Precisa de app
  Android novo.
- **Chave do app Android:** ficou na máquina antiga e se perdeu. Na primeira mudança no Android: gerar uma chave nova,
  entregar ao jogador para guardar num lugar privado e reinstalar o app uma vez (backup → desinstalar → instalar →
  restaurar o backup).
- A lista de outras alterações que o jogador vai mandar (numerada, com [decidido] ou [discutir]).
