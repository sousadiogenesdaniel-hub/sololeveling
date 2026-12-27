# Plano da versão 3.0

Lista viva de tudo o que foi conversado para a 3.0. **Nada é feito de memória:** antes de construir, tudo é lido
daqui; cada item tem número e status, e o arquivo é atualizado (e enviado ao GitHub) a cada conversa que decide algo.

Status: **[decidido]** pronto para fazer · **[discutir]** ainda em conversa · **[feito]** já está no ar (vira regra no
README e no Manual).

## Decisões gerais

1. **[decidido] Recomeço limpo.**
   - Parte do backup de 24/12/2026.
   - Saem as penalidades: as multas pendentes e a missão da Zona de Penalidade.
   - Os dias desde então até o recomeço não são cobrados.
   - XP, nível, Ouro e o resto continuam como estavam em 24/12. As perdas das faltas até 24/12 ficam.
   - A sequência recomeça do zero.
   - Feito no app atual (antes da 3.0), no dia em que o jogador avisar.
2. **[decidido] Classes pausadas.** O plano fica em `PLANO-CLASSES.md` e volta depois da 3.0.
3. **[decidido] Foco da 3.0:** layout e problemas do app.
4. **[decidido] App Android novo, com chave de assinatura nova** (a antiga se perdeu).
   - O jogador reinstala uma vez, levando o backup e as fotos (Perfil → Baixar backup e Baixar fotos).
   - A chave nova vai para o jogador guardar num lugar privado.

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
   7 Exército · 8 Salão dos Artefatos · 9 Diário · 10 Loja · 11 Penalidades · 12 Impulso · 13 Registro do Sistema ·
   14 Bloqueio de apps.
   - **[decidido]** O **Meu porquê** (editar a frase e as fotos do ritual) fica dentro do **Perfil**.
10. **[decidido]** **Fotos** entra em **Medidas**, no fim da tela.
11. **[decidido]** **Registro de Dungeons** entra em **Dungeons**.
12. **[decidido]** **Relatório semanal** vai para o fim da aba **Evolução**.
    - **[decidido]** Continua abrindo sozinho, como pop-up, na primeira abertura do app em cada semana.
13. **[decidido]** Renomear: Sala dos Títulos → **Salão dos Títulos**; Exército das Sombras → **Exército**; Arsenal →
    **Salão dos Artefatos** (o layout do Arsenal fica como está, em todos os textos que falam dele).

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

18. **[decidido]** Tirar o que é específico do Necromante quando o jogador não é Necromante: textos e design neutros
    sem classe; com classe, linguagem e design da classe escolhida.
19. **[decidido]** Remover a parte de **Classes do rank D** do Exército.
    - **[decidido]** Com as classes pausadas, **fica sem classe** por enquanto (inclusive quem chega no D).
    - **[discutir]** O jogador atual é Necromante. Sem classe, ficam guardados (não apagados) e escondidos: Exército
      (sombras, comandantes, invocação), bônus das sombras, novos itens do Arsenal (só caem com classe) e os títulos
      do Necromante. Continua Necromante até a classe dele existir, ou fica sem classe já?

### Títulos

20. **[decidido]** **Mesmos títulos para todas as classes** (a ideia de títulos por classe foi descartada).
21. **[decidido]** Remover as escadas por trilha ("Calistênico rank X", "Corredor rank Y"…).
22. **[decidido]** Revisar a dificuldade: título tem que ser um desafio de verdade, dentro do que a jornada até o rank
    pede. Ex.: **O Incansável** = 211 km de **corrida** (5 maratonas), não 100 km somando caminhada e bike.
    - **[decidido]** Quem já tem um título que ficou mais difícil **perde** até cumprir a regra nova.
    - **[decidido]** Títulos de classe só aparecem para quem é daquela classe. Os do Necromante continuam (só para
      Necromantes). Os equivalentes das outras classes ficam para quando as classes forem construídas.
    - Falta: a tabela com cada título, a regra de hoje e a proposta nova.

## Em aberto, de antes

- **[discutir]** Passe de viagem valer também na Zona de Penalidade (só Netflix, Crunchyroll e Prime Video).
