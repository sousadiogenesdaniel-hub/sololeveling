// O conteúdo das trilhas, em BLOCOS que se combinam (js/tracks.js monta as 12 trilhas com eles): corrigir um bloco
// corrige todas as trilhas que o usam. Força: calistenia, calistenia V, academia heavy e academia V. Corrida: 10 km,
// meia e maratona. Só dados, sem importar nada.
// Cada fase leva a um rank (D, C, B, A, S) e tem 6 treinos, feitos em fila.
//   treino: [título, exercícios, { barraAlta }] · barraAlta: precisa de barra livre por cima e de um poste ou espaldar
//   exercício: [nome, sériesIni, repsIni, sériesFim, repsFim, unidade, dica, extra]
//   prova: [nome, meta, unidade, grupo] · grupo: em que dia da Dungeon de Rank ela cai (fases com `grupos`)
// Unidades das provas: reps, s, km, "x" (máximo estimado ÷ peso do corpo), "xc" (o mesmo, somando o peso do corpo à
// carga extra) e "t10", "t21", "t42" (tempo da corrida, em minutos; ver tempos.js).
// Fase 1 sem barra fixa (só paralelas e banco). Barra fixa entra a partir do rank D.
// Muscle up, handstand push up e human flag (3.0): treinados a partir do rank D e cobrados do B em diante. Tudo estrito,
// sem balanço, no começo do treino, com poucas reps e longe da falha (tendão, punho e ombro adaptam mais devagar que
// músculo), no lugar de exercícios parecidos. Muscle up e human flag ficam nos mesmos dias (barraAlta).
const DM = {
  parada: "De costas ou de frente para a parede, corpo reto, ombros empurrando o chão. Desça antes de perder a forma.",
  negHspu: "Suba na parada de mão com os pés na parede e desça em 5 s até a cabeça tocar de leve no chão. Suba de novo pelos pés.",
  hspu: "Pés na parede, mãos um pouco mais largas que os ombros. A cabeça toca de leve no chão (use uma toalha dobrada) e sobe sem balanço.",
  mu: "Puxe explosivo até o peito passar da barra, vire os cotovelos para cima e estenda, sem balanço. Ainda não sai? Suba com um pulo e desça em 5 s: vale como rep.",
  explosiva: "Puxe o mais rápido que conseguir, até o peito encostar na barra. Sem balanço. É o motor do muscle up.",
  barraReta: "Apoiado em cima da barra, desça até o peito quase tocar nela e estenda. É a segunda metade do muscle up.",
  poste: "Uma mão alta e outra baixa no poste ou espaldar, braços firmes, corpo de lado: apoie os pés no chão e tire o peso deles aos poucos.",
  flagIni: "Comece grupada (joelhos no peito). Segurou 10 s? Estenda uma perna; depois, as duas abertas. O braço de baixo empurra, o de cima puxa. A Dungeon de Rank A pede pernas abertas por 5 s.",
  flag: "Corpo reto e na horizontal, pernas juntas. O braço de baixo empurra, o de cima puxa, quadril alinhado com os ombros.",
};
const ALTA = { barraAlta: true };
const DIAS_CAL = ["Habilidades e força", "Resistência"]; // a Dungeon de Rank A e a S são em 2 dias
export const CAL = [
    {
      nome: "Despertar", rank: "D", prazo: "2 meses", stages: 8,
      meta: "Criar o hábito e a base: flexões, mergulhos e remadas com boa forma. Ainda sem barra fixa.",
      tests: [
        ["Flexões seguidas", 25, "reps"], ["Mergulhos nas paralelas seguidos", 12, "reps"],
        ["Remadas australianas seguidas", 18, "reps"], ["Agachamentos seguidos", 75, "reps"],
        ["Abdominais supra seguidos", 60, "reps"], ["Elevações de joelhos nas paralelas", 15, "reps"], ["Prancha", 90, "s"],
      ],
      days: [
        ["Empurrar A — Peito e tríceps", [
          ["Flexão de braço", 3, 10, 4, 18, "reps", "Corpo reto, peito quase no chão."],
          ["Flexão com as mãos no banco", 3, 10, 3, 16, "reps", "Mais leve: soma volume sem perder a forma."],
          ["Série longa de mergulhos", 1, 6, 1, 13, "reps", "Sem parar, nas paralelas: treina para a Dungeon de Rank."],
          ["Flexão pike", 2, 5, 3, 8, "reps", "Quadril alto, cabeça desce entre as mãos (ombros)."],
          ["Prancha", 3, 30, 3, 60, "s", "Abdômen e glúteos contraídos."],
        ]],
        ["Puxar A — Costas e bíceps", [
          ["Remada australiana nas paralelas", 3, 8, 4, 14, "reps", "Deite sob a barra, puxe o peito até ela."],
          ["Remada australiana pegada supinada", 3, 5, 3, 9, "reps", "Palmas viradas para você: mais bíceps."],
          ["Série longa de remadas australianas", 1, 10, 1, 20, "reps", "Sem parar: treina para a Dungeon de Rank."],
          ["Superman", 3, 10, 3, 18, "reps", "Deitado de bruços, eleve braços e pernas."],
          ["Abdominal supra", 3, 20, 3, 35, "reps", "Tire só os ombros do chão, sem puxar o pescoço."],
        ]],
        ["Pernas e core A", [
          ["Agachamento", 3, 20, 4, 35, "reps", "Desça até a coxa ficar paralela ao chão."],
          ["Afundo (cada perna)", 3, 8, 3, 14, "reps", "Passo largo, joelho de trás quase no chão."],
          ["Subida no banco (cada perna)", 3, 10, 3, 15, "reps", "Suba sem impulso da perna de baixo."],
          ["Elevação de panturrilha", 3, 15, 3, 25, "reps", "Na borda do banco, amplitude total."],
          ["Elevação de joelhos nas paralelas", 3, 6, 3, 13, "reps", "Apoiado nas barras, joelhos até o peito."],
          ["Abdominal bicicleta", 3, 16, 3, 30, "reps", "Cotovelo no joelho oposto, sem pressa."],
        ]],
        ["Empurrar B — Paralelas", [
          ["Mergulho nas paralelas", 3, 4, 4, 9, "reps", "Desça até o ombro ficar na altura do cotovelo."],
          ["Flexão diamante", 3, 4, 3, 8, "reps", "Mãos juntas sob o peito (tríceps)."],
          ["Flexão aberta", 3, 6, 3, 12, "reps", "Mãos mais largas que os ombros (peito)."],
          ["Série longa de flexões", 1, 15, 1, 28, "reps", "Uma série sem parar, ritmo constante: treina para a Dungeon de Rank."],
          ["Prancha lateral (cada lado)", 2, 20, 3, 35, "s", "Quadril alto, corpo em linha."],
        ]],
        ["Puxar B — Largura das costas", [
          ["Remada australiana nas paralelas", 4, 8, 4, 13, "reps", "Cotovelos junto ao corpo, aperte as costas."],
          ["Remada com pausa de 2 s no topo", 3, 4, 3, 8, "reps", "Segure com o peito perto da barra."],
          ["Superman em Y", 3, 10, 3, 15, "reps", "Braços em Y, polegares para cima."],
          ["Série longa de abdominais supra", 1, 25, 1, 65, "reps", "Sem parar: resistência para a Dungeon de Rank."],
          ["Hollow hold (canoa)", 3, 15, 3, 30, "s", "Lombar colada no chão."],
        ]],
        ["Pernas e core B", [
          ["Série longa de agachamentos", 1, 35, 1, 80, "reps", "Sem parar, ritmo constante."],
          ["Agachamento búlgaro no banco (cada perna)", 3, 6, 3, 10, "reps", "Pé de trás apoiado no banco."],
          ["Ponte de glúteo unilateral (cada perna)", 3, 10, 3, 15, "reps", "Costas no chão, suba o quadril."],
          ["Panturrilha unilateral (cada perna)", 3, 10, 3, 15, "reps", "Segure no banco para equilibrar."],
          ["Elevação de joelhos nas paralelas", 3, 8, 3, 15, "reps", "Sem balançar o corpo."],
          ["Prancha", 2, 45, 2, 95, "s", "Respire, não prenda o ar."],
        ]],
      ],
    },
    {
      nome: "Fundação", rank: "C", prazo: "4 meses", stages: 8,
      meta: "Primeiras barras fixas e as primeiras séries longas de verdade.",
      tests: [
        ["Flexões seguidas", 40, "reps"], ["Mergulhos nas paralelas seguidos", 18, "reps"], ["Barras fixas seguidas", 5, "reps"],
        ["Agachamentos seguidos", 120, "reps"], ["Abdominais supra seguidos", 100, "reps"],
        ["Elevações de joelhos nas paralelas", 20, "reps"], ["Prancha", 120, "s"],
      ],
      days: [
        ["Empurrar A — Peito e tríceps", [
          ["Parada de mão na parede", 3, 10, 4, 30, "s", DM.parada],
          ["Flexão de braço", 4, 16, 4, 24, "reps", "Ritmo controlado, amplitude total."],
          ["Flexão com os pés no banco", 3, 6, 3, 12, "reps", "Parte de cima do peito."],
          ["Mergulho nas paralelas", 3, 8, 4, 12, "reps", "Desça até o ombro ficar na altura do cotovelo."],
          ["Série longa de flexões", 1, 28, 1, 43, "reps", "Sem parar."],
        ]],
        ["Puxar A — Barra fixa", [
          ["Barra fixa", 2, 1, 4, 4, "reps", "Pegada um pouco mais larga que os ombros. Se não sair nenhuma, faça negativas."],
          ["Barra negativa (desça em 5 s)", 3, 3, 3, 5, "reps", "Suba com um pulo e desça bem devagar."],
          ["Remada australiana", 4, 10, 4, 15, "reps", "Na barra baixa ou nas paralelas."],
          ["Suspensão na barra", 3, 20, 3, 40, "s", "Ombros ativos, longe das orelhas."],
          ["Série longa de abdominais supra", 1, 65, 1, 105, "reps", "Sem parar."],
        ]],
        ["Pernas e core A", [
          ["Série longa de agachamentos", 1, 80, 1, 125, "reps", "Sem parar."],
          ["Afundo (cada perna)", 3, 12, 4, 16, "reps", "Tronco reto."],
          ["Agachamento búlgaro (cada perna)", 3, 8, 3, 12, "reps", "Desça em 2 s."],
          ["Panturrilha unilateral (cada perna)", 3, 12, 3, 20, "reps", "Pausa no alto."],
          ["Elevação de joelhos nas paralelas", 3, 13, 4, 20, "reps", "Joelhos acima do quadril."],
          ["Abdominal bicicleta", 3, 30, 3, 40, "reps", "Oblíquos."],
        ]],
        ["Empurrar B — Paralelas", [
          ["Série longa de mergulhos", 1, 12, 1, 19, "reps", "Sem parar: treina para a Dungeon de Rank."],
          ["Flexão diamante", 3, 8, 4, 12, "reps", "Tríceps."],
          ["Flexão aberta", 3, 12, 3, 18, "reps", "Peito."],
          ["Flexão pike com os pés no banco", 3, 4, 3, 8, "reps", "Ombros."],
          ["Prancha", 2, 95, 2, 125, "s", "Resistência para a Dungeon de Rank."],
        ]],
        ["Puxar B — Barra fixa", [
          ["Barra supinada (chin-up)", 2, 1, 4, 4, "reps", "Palmas para você: costuma sair antes da barra pronada."],
          ["Remada australiana com pausa de 2 s", 4, 8, 4, 12, "reps", "Aperte as escápulas no topo."],
          ["Barra negativa (desça em 5 s)", 3, 3, 3, 5, "reps", "Controle total."],
          ["Encolhimento escapular na barra", 3, 8, 3, 12, "reps", "Braços retos, suba e desça só os ombros."],
          ["Hollow hold (canoa)", 3, 30, 3, 45, "s", "Core."],
        ]],
        ["Pernas e core B", [
          ["Agachamento", 4, 30, 4, 45, "reps", "Ritmo constante."],
          ["Agachamento com salto", 3, 10, 3, 15, "reps", "Aterrisse macio."],
          ["Ponte de glúteo unilateral (cada perna)", 3, 15, 3, 20, "reps", "Glúteo e posterior."],
          ["Elevação de pernas deitado", 3, 10, 3, 15, "reps", "Pernas retas, desça devagar."],
          ["Abdominal supra", 3, 35, 3, 55, "reps", "Volume."],
          ["Prancha lateral (cada lado)", 3, 40, 3, 65, "s", "Oblíquos: a base da human flag."],
        ]],
      ],
    },
    {
      nome: "Ascensão", rank: "B", prazo: "7 meses", stages: 12,
      meta: "Volume alto e as primeiras habilidades: barra até o peito, parada de mão e a base da human flag.",
      tests: [
        ["Flexões seguidas", 55, "reps"], ["Mergulhos nas paralelas seguidos", 25, "reps"], ["Barras fixas seguidas", 12, "reps"],
        ["Agachamentos seguidos", 160, "reps"], ["Abdominais supra seguidos", 160, "reps"],
        ["Elevações de pernas retas nas paralelas", 12, "reps"], ["Prancha", 180, "s"], ["L-sit nas paralelas", 15, "s"],
        ["Barras até o peito seguidas", 3, "reps"], ["Parada de mão na parede", 45, "s"],
      ],
      days: [
        ["Empurrar A — Peito e tríceps", [
          ["Parada de mão na parede", 3, 25, 3, 50, "s", DM.parada],
          ["Série longa de flexões", 1, 43, 1, 58, "reps", "Sem parar."],
          ["Flexão de braço", 4, 20, 5, 25, "reps", "Volume."],
          ["Mergulho nas paralelas", 4, 12, 4, 18, "reps", "Incline o tronco para pegar mais peito."],
          ["Flexão pike com os pés no banco", 3, 8, 4, 10, "reps", "Ombros."],
        ]],
        ["Puxar A — Barra fixa", [
          ["Barra explosiva (peito na barra)", 4, 1, 5, 4, "reps", DM.explosiva],
          ["Mergulho na barra reta", 3, 4, 3, 8, "reps", DM.barraReta],
          ["Suporte no poste para a human flag (cada lado)", 3, 10, 3, 20, "s", DM.poste],
          ["Barra fixa", 4, 4, 5, 8, "reps", "Queixo acima da barra, descida controlada."],
          ["Remada australiana com os pés no banco", 3, 10, 4, 15, "reps", "Corpo na horizontal."],
          ["Elevação de joelhos na barra", 3, 8, 3, 12, "reps", "Sem balançar."],
        ], ALTA],
        ["Pernas e core A", [
          ["Série longa de agachamentos", 1, 125, 1, 165, "reps", "Sem parar."],
          ["Afundo andando (cada perna)", 4, 16, 4, 20, "reps", "Passos longos."],
          ["Agachamento búlgaro (cada perna)", 3, 12, 4, 15, "reps", "Desça em 3 s."],
          ["Panturrilha unilateral (cada perna)", 4, 20, 4, 25, "reps", "Amplitude total."],
          ["Elevação de pernas retas nas paralelas", 3, 5, 4, 12, "reps", "Pernas até a altura do quadril."],
          ["L-sit nas paralelas (comece com joelhos dobrados)", 3, 8, 4, 18, "s", "Ombros para baixo, braços travados."],
        ]],
        ["Empurrar B — Paralelas", [
          ["Handstand push up negativo na parede (desça em 5 s)", 3, 2, 4, 4, "reps", DM.negHspu],
          ["Série longa de mergulhos", 1, 19, 1, 27, "reps", "Sem parar."],
          ["Flexão arqueiro (cada lado)", 3, 3, 3, 6, "reps", "Um braço trabalha, o outro só apoia esticado."],
          ["Flexão explosiva", 3, 5, 3, 8, "reps", "Empurre forte, as mãos saem do chão."],
          ["Prancha", 1, 125, 1, 185, "s", "Mental."],
        ]],
        ["Puxar B — Barra fixa", [
          ["Série longa de barras", 1, 5, 1, 13, "reps", "Sem parar, sem balanço."],
          ["Barra com pausa de 2 s no topo", 3, 3, 3, 6, "reps", "Queixo acima da barra."],
          ["Remada australiana pegada aberta, pés no banco", 4, 10, 4, 14, "reps", "Largura das costas."],
          ["Suspensão na barra", 2, 40, 2, 60, "s", "Pegada e ombros."],
          ["Hollow hold (canoa)", 3, 45, 3, 60, "s", "Core."],
        ]],
        ["Pernas e core B", [
          ["Agachamento pistola assistido (cada perna)", 3, 4, 3, 8, "reps", "Segure numa barra para equilibrar."],
          ["Agachamento com salto", 4, 12, 4, 15, "reps", "Explosivo."],
          ["Ponte de glúteo unilateral, pé no banco", 3, 15, 3, 20, "reps", "Posterior e glúteo."],
          ["Série longa de abdominais supra", 1, 105, 1, 165, "reps", "Sem parar."],
          ["Elevação de pernas retas nas paralelas", 3, 6, 3, 12, "reps", "Controle na descida."],
          ["Prancha lateral com elevação de quadril (cada lado)", 3, 12, 3, 20, "reps", "Oblíquos."],
        ]],
      ],
    },
    {
      nome: "Elite", rank: "A", prazo: "1 ano", stages: 20,
      meta: "Força de elite: os primeiros muscle ups, handstand push ups e a human flag de pernas abertas, com barras e mergulhos em volume alto.",
      tests: [
        ["Muscle ups seguidos", 3, "reps", 0], ["Handstand push ups na parede seguidos", 5, "reps", 0],
        ["Human flag com pernas abertas (cada lado)", 5, "s", 0], ["Barras fixas seguidas", 20, "reps", 0],
        ["Agachamentos pistola (cada perna)", 5, "reps", 0], ["L-sit nas paralelas", 30, "s", 0],
        ["Elevações de pernas retas nas paralelas", 20, "reps", 0],
        ["Flexões seguidas", 75, "reps", 1], ["Mergulhos nas paralelas seguidos", 35, "reps", 1],
        ["Agachamentos seguidos", 200, "reps", 1], ["Abdominais supra seguidos", 200, "reps", 1], ["Prancha", 240, "s", 1],
      ], grupos: DIAS_CAL,
      days: [
        ["Empurrar A — Peito e tríceps", [
          ["Handstand push up na parede", 4, 1, 5, 4, "reps", DM.hspu],
          ["Série longa de flexões", 1, 55, 1, 80, "reps", "Sem parar."],
          ["Flexão de braço", 5, 25, 5, 35, "reps", "Volume."],
          ["Flexão arqueiro (cada lado)", 3, 6, 4, 10, "reps", "Caminho para a flexão com um braço."],
          ["Mergulho nas paralelas", 4, 16, 5, 22, "reps", "Amplitude completa."],
        ]],
        ["Puxar A — Barra fixa", [
          ["Muscle up", 4, 1, 5, 3, "reps", DM.mu],
          ["Human flag, da grupada às pernas abertas (cada lado)", 4, 3, 4, 7, "s", DM.flagIni],
          ["Barra fixa", 5, 8, 5, 14, "reps", "Sem balanço."],
          ["Barra arqueiro (cada lado)", 3, 2, 3, 5, "reps", "Puxe para um lado, o outro braço fica quase reto."],
          ["Tuck front lever na barra", 3, 8, 4, 20, "s", "Joelhos no peito, costas paralelas ao chão."],
        ], ALTA],
        ["Pernas e core A", [
          ["Série longa de agachamentos", 1, 160, 1, 210, "reps", "Sem parar."],
          ["Agachamento pistola (cada perna)", 3, 2, 4, 6, "reps", "Sem apoio quando der."],
          ["Afundo com salto (cada perna)", 3, 8, 4, 12, "reps", "Troque as pernas no ar."],
          ["Panturrilha unilateral (cada perna)", 4, 25, 4, 30, "reps", "Pausa de 2 s no alto."],
          ["Elevação de pernas retas nas paralelas", 4, 12, 4, 18, "reps", "Pés acima do quadril."],
          ["L-sit nas paralelas", 4, 18, 4, 32, "s", "Pernas retas e altas."],
        ]],
        ["Empurrar B — Paralelas", [
          ["Handstand push up na parede", 3, 1, 4, 3, "reps", DM.hspu],
          ["Série longa de mergulhos", 1, 22, 1, 38, "reps", "Sem parar."],
          ["Flexão explosiva com palma", 3, 5, 4, 10, "reps", "Potência."],
          ["Flexão com um braço, só a descida (cada lado)", 3, 2, 3, 5, "reps", "Desça em 3 s com um braço, pés afastados."],
          ["Prancha", 1, 185, 1, 245, "s", "Mental."],
        ]],
        ["Puxar B — Barra fixa", [
          ["Barra explosiva (peito na barra)", 3, 3, 4, 5, "reps", DM.explosiva],
          ["Human flag, da grupada às pernas abertas (cada lado)", 3, 3, 4, 6, "s", DM.flagIni],
          ["Série longa de barras", 1, 13, 1, 22, "reps", "Sem parar."],
          ["Remada australiana arqueiro (cada lado)", 3, 6, 3, 10, "reps", "Costas unilaterais."],
          ["Elevação de pernas retas na barra", 3, 5, 3, 10, "reps", "Sem balanço."],
        ], ALTA],
        ["Pernas e core B", [
          ["Agachamento", 4, 40, 4, 50, "reps", "Ritmo."],
          ["Agachamento búlgaro lento (cada perna)", 4, 12, 4, 16, "reps", "5 s na descida."],
          ["Deslizamento de posterior (cada perna)", 3, 8, 3, 12, "reps", "Ponte com um pé, estenda e recolha a perna."],
          ["Série longa de abdominais supra", 1, 160, 1, 210, "reps", "Sem parar."],
          ["Elevação de pernas retas nas paralelas", 3, 12, 3, 20, "reps", "Controle."],
          ["Prancha lateral com elevação de quadril (cada lado)", 3, 20, 3, 25, "reps", "Oblíquos."],
        ]],
      ],
    },
    {
      nome: "Monarca", rank: "S", prazo: "~20 meses", stages: 40,
      meta: "O topo: 100 flexões, 30 barras e 300 agachamentos seguidos, 10 muscle ups, 15 handstand push ups e a human flag completa.",
      tests: [
        ["Muscle ups seguidos", 10, "reps", 0], ["Handstand push ups na parede seguidos", 15, "reps", 0],
        ["Human flag completa (cada lado)", 15, "s", 0], ["Barras fixas seguidas", 30, "reps", 0],
        ["Flexões com um braço (cada lado)", 5, "reps", 0], ["Agachamentos pistola (cada perna)", 15, "reps", 0],
        ["L-sit nas paralelas", 60, "s", 0], ["Elevações de pernas retas nas paralelas", 25, "reps", 0],
        ["Flexões seguidas", 100, "reps", 1], ["Mergulhos nas paralelas seguidos", 50, "reps", 1],
        ["Agachamentos seguidos", 300, "reps", 1], ["Abdominais supra seguidos", 300, "reps", 1], ["Prancha", 300, "s", 1],
      ], grupos: DIAS_CAL,
      days: [
        ["Empurrar A — Peito e tríceps", [
          ["Handstand push up na parede", 5, 4, 6, 9, "reps", DM.hspu],
          ["Série longa de flexões", 1, 80, 1, 105, "reps", "Sem parar: a Dungeon de Rank S pede 100."],
          ["Flexão de braço", 5, 35, 6, 40, "reps", "Volume."],
          ["Flexão arqueiro (cada lado)", 4, 10, 4, 14, "reps", "Força unilateral."],
          ["Mergulho nas paralelas", 5, 22, 5, 30, "reps", "Amplitude completa."],
        ]],
        ["Puxar A — Barra fixa", [
          ["Muscle up", 5, 3, 6, 6, "reps", DM.mu.replace(/ Ainda não sai.*$/, "")],
          ["Human flag completa (cada lado)", 4, 3, 5, 10, "s", DM.flag],
          ["Barra fixa", 5, 14, 6, 18, "reps", "Sem balanço."],
          ["Barra arqueiro (cada lado)", 3, 5, 4, 8, "reps", "Força unilateral."],
          ["Front lever avançado (tuck aberto)", 3, 10, 4, 20, "s", "Costas retas, joelhos longe do peito."],
        ], ALTA],
        ["Pernas e core A", [
          ["Série longa de agachamentos", 1, 210, 1, 310, "reps", "Sem parar: a Dungeon de Rank S pede 300."],
          ["Agachamento pistola (cada perna)", 4, 6, 4, 15, "reps", "Sem apoio."],
          ["Afundo com salto (cada perna)", 4, 12, 4, 18, "reps", "Explosão."],
          ["Panturrilha unilateral (cada perna)", 4, 30, 4, 40, "reps", "Pausa no alto."],
          ["Elevação de pernas retas nas paralelas", 4, 18, 4, 25, "reps", "Controle."],
          ["L-sit nas paralelas", 4, 32, 4, 60, "s", "Pernas retas e altas."],
        ]],
        ["Empurrar B — Paralelas", [
          ["Série longa de handstand push ups", 1, 5, 1, 16, "reps", `${DM.hspu} Sem parar: a Dungeon de Rank S pede 15.`],
          ["Série longa de mergulhos", 1, 38, 1, 52, "reps", "Sem parar."],
          ["Flexão com um braço (cada lado)", 3, 1, 4, 6, "reps", "Pés afastados, quadril alinhado."],
          ["Flexão explosiva com palma", 4, 10, 4, 15, "reps", "Potência."],
          ["Prancha", 1, 245, 1, 305, "s", "A Dungeon de Rank S pede 5 min."],
        ]],
        ["Puxar B — Barra fixa", [
          ["Série longa de muscle ups", 1, 3, 1, 11, "reps", "Sem parar e sem balanço: a Dungeon de Rank S pede 10."],
          ["Human flag completa (cada lado)", 3, 4, 4, 15, "s", DM.flag],
          ["Série longa de barras", 1, 22, 1, 31, "reps", "Sem parar: a Dungeon de Rank S pede 30."],
          ["Skin the cat na barra", 3, 3, 3, 6, "reps", "Giro completo e controlado."],
          ["Remada australiana arqueiro (cada lado)", 3, 10, 4, 15, "reps", "Costas unilaterais."],
        ], ALTA],
        ["Pernas e core B", [
          ["Agachamento", 4, 50, 4, 75, "reps", "Resistência."],
          ["Agachamento búlgaro com salto (cada perna)", 3, 8, 4, 12, "reps", "Potência."],
          ["Deslizamento de posterior (cada perna)", 3, 12, 4, 15, "reps", "Posterior."],
          ["Série longa de abdominais supra", 1, 210, 1, 310, "reps", "Sem parar: a Dungeon de Rank S pede 300."],
          ["Elevação de pernas retas nas paralelas", 3, 20, 3, 25, "reps", "Controle."],
          ["Prancha lateral com elevação de quadril (cada lado)", 3, 25, 3, 30, "reps", "Oblíquos."],
        ]],
      ],
    },
];

// ---- Calistenia V shape ------------------------------------------------------------------------------
// O V com o peso do corpo: ombro largo e dorsal. Poucas séries longas, variações difíceis e carga extra (mochila ou
// colete), de 6 a 15 reps. Do rank C em diante, a proporção ombro ÷ cintura entra na Dungeon de Rank, como na Academia V.
// corpo: a carga é extra, somada ao peso do corpo (pode ser 0). A progressão é dupla, como na academia (carga.js).
const lastro = (nome, sr, dica, extra = {}) => [nome, ...sr, "reps", `${dica} Bateu todas as séries? Some carga na mochila ou no colete.`, { carga: true, corpo: true, inc: 2.5, ...extra }];
const LADO = "O ombro de lado: é ele que alarga o V. Halteres, galões de água ou elástico; suba até a altura dos ombros, cotovelos levemente dobrados, sem balançar.";
const lateral = (...sr) => ["Elevação lateral com peso (cada braço)", ...sr, "reps", LADO, { carga: true, halter: true, inc: 1 }];
const mochila = (nome, sr, dica, inc = 2.5) => [nome, ...sr, "reps", dica, { carga: true, inc }];
const PIKE_ALTO = "Pés no banco, quadril alto, a cabeça desce à frente das mãos. O exercício que mais constrói ombro sem barra.";
const REMADA_M = "Tronco inclinado, costas retas; puxe a mochila até a barriga apertando as escápulas.";
const BARRA_ABERTA = "Pegada um pouco mais larga que os ombros, do braço esticado ao queixo acima da barra: a largura das costas.";
const PV = (barra, mergulho) => [["Barra fixa com carga extra", barra, "xc"], ["Mergulho com carga extra", mergulho, "xc"]];
export const CALV = [
  {
    nome: "Despertar", rank: "D", prazo: "2 meses", stages: 8,
    meta: "A base do V: ombro, dorsal e core com boa forma. Ainda sem barra fixa.",
    tests: [["Flexões pike seguidas", 10, "reps"], ["Mergulhos nas paralelas seguidos", 10, "reps"], ["Remadas australianas seguidas", 15, "reps"],
      ["Flexões seguidas", 20, "reps"], ["Prancha", 75, "s"]],
    days: [
      ["Empurrar A — Ombro", [
        ["Flexão pike", 4, 5, 4, 9, "reps", "Quadril bem alto, a cabeça desce entre as mãos."],
        ["Flexão com os pés no banco", 3, 6, 4, 12, "reps", "Peito superior: a parte de cima do V."],
        ["Mergulho nas paralelas", 3, 4, 4, 8, "reps", "Desça até o ombro ficar na altura do cotovelo."],
        lateral(3, 12, 4, 15),
        ["Prancha", 3, 30, 3, 60, "s", "Abdômen e glúteos contraídos."],
      ]],
      ["Puxar A — Largura", [
        ["Remada australiana pegada aberta", 4, 6, 4, 12, "reps", "Mãos bem afastadas, puxe o peito até a barra: largura das costas."],
        ["Remada australiana pegada supinada", 3, 6, 3, 11, "reps", "Palmas viradas para você: mais bíceps."],
        ["Superman em Y", 3, 10, 3, 15, "reps", "Braços em Y, polegares para cima."],
        ["Hollow hold (canoa)", 3, 15, 3, 35, "s", "Lombar colada no chão."],
        ["Elevação de joelhos nas paralelas", 3, 6, 3, 12, "reps", "Joelhos até o peito, sem balançar."],
      ]],
      ["Pernas e core A", [
        ["Agachamento búlgaro no banco (cada perna)", 3, 6, 4, 11, "reps", "Pé de trás apoiado no banco, desça em 2 s."],
        mochila("Agachamento com a mochila", [3, 10, 4, 15], "Mochila à frente do peito, coxa abaixo da paralela.", 2),
        ["Ponte de glúteo unilateral (cada perna)", 3, 10, 3, 15, "reps", "Costas no chão, suba o quadril."],
        ["Panturrilha unilateral (cada perna)", 3, 12, 3, 18, "reps", "Pausa no alto."],
        ["Prancha lateral (cada lado)", 3, 20, 3, 40, "s", "Quadril alto, corpo em linha."],
      ]],
      ["Empurrar B — Peito superior e ombro", [
        ["Mergulho nas paralelas", 4, 4, 4, 9, "reps", "Tronco inclinado à frente para pegar mais peito."],
        ["Flexão pike", 3, 5, 4, 9, "reps", "Quadril bem alto."],
        ["Flexão diamante", 3, 5, 3, 10, "reps", "Mãos juntas sob o peito (tríceps)."],
        lateral(3, 12, 4, 15),
        ["Flexão de braço", 3, 10, 3, 18, "reps", "Desça em 3 s, suba normal."],
      ]],
      ["Puxar B — Dorsal e espessura", [
        ["Remada com pausa de 2 s no topo", 4, 5, 4, 10, "reps", "Segure com o peito perto da barra."],
        mochila("Remada curvada com a mochila", [3, 10, 4, 13], REMADA_M),
        ["Remada australiana nas paralelas", 3, 8, 4, 13, "reps", "Cotovelos junto ao corpo, aperte as costas."],
        ["Superman", 3, 12, 3, 18, "reps", "Deitado de bruços, eleve braços e pernas."],
        ["Elevação de joelhos nas paralelas", 3, 8, 3, 14, "reps", "Sem balançar o corpo."],
      ]],
      ["Pernas e core B", [
        ["Subida no banco (cada perna)", 3, 8, 4, 13, "reps", "Suba sem impulso da perna de baixo."],
        ["Afundo (cada perna)", 3, 8, 3, 14, "reps", "Passo largo, joelho de trás quase no chão."],
        ["Agachamento com salto", 3, 8, 3, 13, "reps", "Aterrisse macio."],
        ["Elevação de panturrilha", 3, 15, 3, 25, "reps", "Na borda do banco, amplitude total."],
        ["Prancha", 2, 40, 2, 80, "s", "Respire, não prenda o ar."],
      ]],
    ],
  },
  {
    nome: "Fundação", rank: "C", prazo: "4 meses", stages: 8, vMin: 1.3,
    meta: "As primeiras barras fixas e o ombro subindo na parede. Ombro ÷ cintura de 1,30.",
    tests: [["Barras fixas seguidas", 6, "reps"], ["Mergulhos nas paralelas seguidos", 16, "reps"], ["Flexões pike com os pés no banco seguidas", 10, "reps"],
      ["Flexões seguidas", 35, "reps"], ["Elevações de joelhos nas paralelas", 18, "reps"]],
    days: [
      ["Empurrar A — Ombro", [
        ["Parada de mão na parede", 3, 10, 4, 30, "s", DM.parada],
        ["Flexão pike com os pés no banco", 4, 4, 4, 9, "reps", PIKE_ALTO],
        lastro("Mergulho com carga extra", [4, 8, 4, 10], "Tronco inclinado, desça até o ombro na altura do cotovelo. Comece sem carga."),
        lateral(4, 12, 4, 15),
        ["Flexão com os pés no banco", 3, 10, 3, 15, "reps", "Peito superior."],
      ]],
      ["Puxar A — Largura", [
        ["Barra fixa", 3, 1, 5, 4, "reps", `${BARRA_ABERTA} Se não sair nenhuma, faça negativas.`],
        ["Barra negativa (desça em 5 s)", 3, 3, 3, 5, "reps", "Suba com um pulo e desça bem devagar."],
        ["Remada australiana pegada aberta, pés no banco", 4, 7, 4, 12, "reps", "Largura das costas."],
        ["Encolhimento escapular na barra", 3, 8, 3, 12, "reps", "Braços retos, suba e desça só os ombros."],
        ["Hollow hold (canoa)", 3, 30, 3, 50, "s", "Core."],
      ]],
      ["Pernas e core A", [
        mochila("Agachamento búlgaro com a mochila (cada perna)", [3, 8, 4, 11], "Pé de trás no banco, desça em 2 s.", 2),
        ["Agachamento pistola assistido (cada perna)", 3, 3, 3, 7, "reps", "Segure numa barra para equilibrar."],
        ["Ponte de glúteo unilateral, pé no banco", 3, 10, 3, 15, "reps", "Posterior e glúteo."],
        ["Panturrilha unilateral (cada perna)", 4, 14, 4, 20, "reps", "Pausa no alto."],
        ["Elevação de joelhos nas paralelas", 3, 12, 4, 17, "reps", "Joelhos acima do quadril."],
      ]],
      ["Empurrar B — Peito superior e ombro", [
        ["Flexão pike com os pés no banco", 3, 5, 4, 10, "reps", PIKE_ALTO],
        lastro("Mergulho com carga extra", [3, 8, 4, 9], "Desça até o ombro na altura do cotovelo."),
        ["Flexão diamante", 3, 9, 4, 13, "reps", "Tríceps."],
        lateral(4, 12, 4, 15),
        ["Flexão arqueiro (cada lado)", 3, 3, 3, 7, "reps", "Um braço trabalha, o outro só apoia esticado."],
      ]],
      ["Puxar B — Dorsal e espessura", [
        ["Barra supinada (chin-up)", 3, 2, 4, 5, "reps", "Palmas para você: costuma sair antes da barra pronada."],
        ["Remada australiana com pausa de 2 s", 4, 7, 4, 12, "reps", "Aperte as escápulas no topo."],
        mochila("Remada curvada com a mochila", [4, 10, 4, 12], REMADA_M),
        ["Suspensão na barra", 3, 20, 3, 45, "s", "Ombros ativos, longe das orelhas."],
        ["Superman em Y", 3, 12, 3, 18, "reps", "Lombar e escápulas."],
      ]],
      ["Pernas e core B", [
        mochila("Subida no banco com a mochila (cada perna)", [3, 8, 4, 12], "Suba sem impulso da perna de baixo.", 2),
        ["Agachamento com salto", 4, 10, 4, 14, "reps", "Explosivo, aterrisse macio."],
        ["Deslizamento de posterior", 3, 5, 3, 10, "reps", "Ponte com os calcanhares numa toalha; estenda e recolha as pernas."],
        ["Elevação de pernas deitado", 3, 10, 3, 16, "reps", "Pernas retas, desça devagar."],
        ["Prancha lateral (cada lado)", 3, 35, 3, 55, "s", "Oblíquos."],
      ]],
    ],
  },
  {
    nome: "Ascensão", rank: "B", prazo: "7 meses", stages: 12, vMin: 1.35,
    meta: "Carga na barra e no mergulho, parada de mão firme. Ombro ÷ cintura de 1,35.",
    tests: [...PV(1.3, 1.35), ["Barras fixas seguidas", 12, "reps"], ["Parada de mão na parede", 45, "s"],
      ["Agachamentos pistola (cada perna)", 3, "reps"], ["Elevações de pernas retas nas paralelas", 10, "reps"]],
    days: [
      ["Empurrar A — Ombro", [
        ["Handstand push up negativo na parede (desça em 5 s)", 3, 2, 4, 4, "reps", DM.negHspu],
        ["Flexão pike com os pés no banco", 4, 8, 4, 12, "reps", PIKE_ALTO],
        lastro("Mergulho com carga extra", [4, 8, 5, 8], "Tronco inclinado, amplitude completa."),
        lateral(4, 13, 5, 15),
        ["Parada de mão na parede", 3, 25, 3, 50, "s", DM.parada],
      ]],
      ["Puxar A — Largura", [
        lastro("Barra fixa com carga extra", [4, 4, 5, 6], `${BARRA_ABERTA} Comece sem carga.`),
        ["Remada australiana pegada aberta, pés no banco", 4, 10, 4, 14, "reps", "Largura das costas."],
        ["Barra com pausa de 2 s no topo", 3, 3, 3, 6, "reps", "Queixo acima da barra."],
        ["Elevação de joelhos na barra", 3, 8, 3, 14, "reps", "Sem balançar."],
        ["Superman em Y", 3, 15, 3, 20, "reps", "Lombar e escápulas."],
      ]],
      ["Pernas e core A", [
        ["Agachamento pistola assistido (cada perna)", 4, 5, 4, 9, "reps", "Use cada vez menos o apoio."],
        mochila("Agachamento búlgaro com a mochila (cada perna)", [4, 9, 4, 12], "Desça em 3 s.", 2),
        ["Deslizamento de posterior (cada perna)", 3, 5, 3, 9, "reps", "Ponte com um pé, estenda e recolha a perna."],
        ["Panturrilha unilateral (cada perna)", 4, 18, 4, 24, "reps", "Amplitude total."],
        ["Elevação de pernas retas nas paralelas", 3, 5, 4, 11, "reps", "Pernas até a altura do quadril."],
      ]],
      ["Empurrar B — Peito superior e ombro", [
        lastro("Mergulho com carga extra", [4, 7, 5, 7], "Reps firmes, sem perder a amplitude."),
        ["Flexão pike com os pés no banco", 4, 7, 4, 11, "reps", PIKE_ALTO],
        ["Flexão arqueiro (cada lado)", 3, 6, 4, 9, "reps", "Força unilateral de peito."],
        lateral(4, 13, 5, 15),
        ["Flexão diamante com os pés no banco", 3, 8, 3, 13, "reps", "Tríceps."],
      ]],
      ["Puxar B — Dorsal e espessura", [
        ["Barra fixa", 4, 5, 5, 9, "reps", BARRA_ABERTA],
        mochila("Remada curvada com a mochila com um braço (cada lado)", [4, 8, 4, 12], "Mão livre apoiada, puxe até o quadril."),
        ["Barra supinada (chin-up)", 3, 5, 4, 8, "reps", "Bíceps."],
        ["Suspensão na barra", 2, 40, 2, 60, "s", "Pegada e ombros."],
        ["Hollow hold (canoa)", 3, 45, 3, 60, "s", "Core."],
      ]],
      ["Pernas e core B", [
        mochila("Subida no banco com a mochila (cada perna)", [4, 10, 4, 13], "Carga maior que na fase anterior.", 2),
        ["Afundo com salto (cada perna)", 3, 6, 4, 10, "reps", "Troque as pernas no ar."],
        ["Ponte de glúteo unilateral, pé no banco", 3, 14, 3, 20, "reps", "Posterior e glúteo."],
        ["L-sit nas paralelas (comece com joelhos dobrados)", 3, 8, 4, 18, "s", "Ombros para baixo, braços travados."],
        ["Prancha lateral com elevação de quadril (cada lado)", 3, 12, 3, 18, "reps", "Oblíquos."],
      ]],
    ],
  },
  {
    nome: "Elite", rank: "A", prazo: "1 ano", stages: 20, vMin: 1.45,
    meta: "Handstand push up, barra com 45% do seu peso a mais e ombro ÷ cintura de 1,45.",
    tests: [...PV(1.45, 1.55), ["Handstand push ups na parede seguidos", 5, "reps"], ["Barras fixas seguidas", 17, "reps"],
      ["Agachamentos pistola (cada perna)", 7, "reps"], ["L-sit nas paralelas", 25, "s"]],
    days: [
      ["Empurrar A — Ombro", [
        ["Handstand push up na parede", 4, 1, 5, 4, "reps", DM.hspu],
        lastro("Mergulho com carga extra", [5, 7, 5, 8], "Amplitude completa, sem pressa."),
        ["Flexão pike com os pés no banco", 4, 10, 4, 14, "reps", PIKE_ALTO],
        lateral(5, 13, 5, 15),
        ["Flexão pseudo-planche", 3, 4, 3, 8, "reps", "Mãos na linha da cintura, ombros à frente."],
      ]],
      ["Puxar A — Largura", [
        lastro("Barra fixa com carga extra", [5, 5, 5, 7], BARRA_ABERTA),
        ["Barra arqueiro (cada lado)", 3, 2, 4, 5, "reps", "Puxe para um lado, o outro braço fica quase reto."],
        ["Remada australiana arqueiro (cada lado)", 3, 6, 4, 10, "reps", "Costas unilaterais."],
        ["Tuck front lever na barra", 3, 8, 4, 20, "s", "Joelhos no peito, costas paralelas ao chão."],
        ["Elevação de pernas retas na barra", 3, 5, 3, 10, "reps", "Sem balanço."],
      ]],
      ["Pernas e core A", [
        ["Agachamento pistola (cada perna)", 4, 2, 5, 6, "reps", "Sem apoio quando der."],
        mochila("Agachamento búlgaro com a mochila (cada perna)", [4, 10, 5, 12], "5 s na descida.", 2),
        ["Deslizamento de posterior (cada perna)", 3, 8, 4, 12, "reps", "Ponte com um pé, estenda e recolha a perna."],
        ["Panturrilha unilateral (cada perna)", 4, 24, 4, 30, "reps", "Pausa de 2 s no alto."],
        ["L-sit nas paralelas", 4, 14, 4, 28, "s", "Pernas retas e altas."],
      ]],
      ["Empurrar B — Peito superior e ombro", [
        ["Handstand push up na parede", 3, 1, 4, 3, "reps", DM.hspu],
        lastro("Mergulho com carga extra, mais leve", [4, 9, 5, 10], "Menos carga que no outro dia, mais reps."),
        ["Flexão arqueiro (cada lado)", 4, 8, 4, 12, "reps", "Força unilateral."],
        lateral(5, 13, 5, 15),
        ["Flexão explosiva com palma", 3, 5, 4, 9, "reps", "Potência."],
      ]],
      ["Puxar B — Dorsal e espessura", [
        ["Série longa de barras", 1, 11, 1, 18, "reps", "Sem parar."],
        lastro("Barra supinada com carga extra", [4, 6, 4, 8], "Palmas para você: dorsal e bíceps."),
        mochila("Remada curvada com a mochila com um braço (cada lado)", [4, 10, 5, 12], "Mochila pesada, puxe até o quadril."),
        ["Barra com pausa de 2 s no topo", 3, 6, 4, 8, "reps", "Força no topo."],
        ["Hollow hold (canoa)", 3, 60, 3, 80, "s", "Core de aço."],
      ]],
      ["Pernas e core B", [
        ["Agachamento pistola (cada perna)", 3, 2, 4, 5, "reps", "Desça em 3 s."],
        ["Afundo com salto (cada perna)", 4, 9, 4, 13, "reps", "Potência."],
        mochila("Subida no banco com a mochila (cada perna)", [4, 12, 4, 15], "Suba em 1 s, desça em 3 s.", 2),
        ["Elevação de pernas retas nas paralelas", 4, 12, 4, 18, "reps", "Pés acima do quadril."],
        ["Prancha lateral com elevação de quadril (cada lado)", 3, 18, 3, 25, "reps", "Oblíquos."],
      ]],
    ],
  },
  {
    nome: "Monarca", rank: "S", prazo: "~20 meses", stages: 40, vMin: 1.55,
    meta: "O V de 1,55, a barra com 60% do seu peso a mais e 12 handstand push ups.",
    tests: [...PV(1.6, 1.75), ["Handstand push ups na parede seguidos", 12, "reps"], ["Barras fixas seguidas", 23, "reps"],
      ["Agachamentos pistola (cada perna)", 12, "reps"], ["L-sit nas paralelas", 45, "s"]],
    days: [
      ["Empurrar A — Ombro", [
        ["Handstand push up na parede", 5, 4, 6, 8, "reps", DM.hspu],
        lastro("Mergulho com carga extra", [5, 7, 6, 7], "Pesado, amplitude completa."),
        ["Flexão pseudo-planche", 3, 8, 4, 12, "reps", "Mãos na linha da cintura, ombros à frente."],
        lateral(5, 14, 6, 15),
        ["Flexão pike com os pés no banco", 3, 14, 3, 18, "reps", "Até perto da falha: bombeia o ombro."],
      ]],
      ["Puxar A — Largura", [
        lastro("Barra fixa com carga extra", [5, 6, 6, 7], BARRA_ABERTA),
        ["Barra arqueiro (cada lado)", 4, 5, 4, 8, "reps", "Força unilateral."],
        ["Remada australiana arqueiro (cada lado)", 4, 10, 4, 14, "reps", "Costas unilaterais."],
        ["Front lever avançado (tuck aberto)", 3, 10, 4, 20, "s", "Costas retas, joelhos longe do peito."],
        ["Elevação de pernas retas na barra", 3, 10, 4, 14, "reps", "Sem balanço."],
      ]],
      ["Pernas e core A", [
        ["Agachamento pistola (cada perna)", 5, 6, 5, 12, "reps", "Sem apoio."],
        mochila("Agachamento búlgaro com a mochila (cada perna)", [5, 10, 5, 13], "Mochila pesada, 3 s na descida.", 2),
        ["Deslizamento de posterior (cada perna)", 4, 11, 4, 15, "reps", "Posterior."],
        ["Panturrilha unilateral (cada perna)", 4, 30, 4, 40, "reps", "Pausa no alto."],
        ["L-sit nas paralelas", 4, 26, 4, 48, "s", "Pernas retas e altas."],
      ]],
      ["Empurrar B — Peito superior e ombro", [
        ["Série longa de handstand push ups", 1, 5, 1, 13, "reps", `${DM.hspu} Sem parar: a Dungeon de Rank S pede 12.`],
        lastro("Mergulho com carga extra, mais leve", [5, 9, 5, 11], "Menos carga que no outro dia, mais reps."),
        ["Flexão com um braço (cada lado)", 3, 1, 4, 5, "reps", "Pés afastados, quadril alinhado."],
        lateral(5, 14, 6, 15),
        ["Flexão explosiva com palma", 4, 9, 4, 14, "reps", "Potência."],
      ]],
      ["Puxar B — Dorsal e espessura", [
        ["Série longa de barras", 1, 18, 1, 24, "reps", "Sem parar: a Dungeon de Rank S pede 23."],
        lastro("Barra supinada com carga extra", [5, 6, 5, 8], "Palmas para você: dorsal e bíceps."),
        mochila("Remada curvada com a mochila com um braço (cada lado)", [5, 10, 5, 13], "Mochila pesada, puxe até o quadril."),
        ["Barra com pausa de 2 s no topo", 4, 8, 4, 11, "reps", "Força no topo."],
        ["Hollow hold (canoa)", 3, 80, 3, 110, "s", "Core."],
      ]],
      ["Pernas e core B", [
        ["Agachamento pistola (cada perna)", 4, 5, 5, 9, "reps", "Desça em 3 s."],
        ["Agachamento búlgaro com salto (cada perna)", 3, 8, 4, 12, "reps", "Potência."],
        mochila("Subida no banco com a mochila (cada perna)", [4, 13, 5, 15], "Suba em 1 s, desça em 3 s.", 2),
        ["Elevação de pernas retas nas paralelas", 4, 16, 4, 22, "reps", "Controle."],
        ["Prancha lateral com elevação de quadril (cada lado)", 3, 22, 3, 30, "reps", "Oblíquos."],
      ]],
    ],
  },
];

const aquece = ["Aquecimento: caminhada rápida", 1, 5, 1, 5, "min", "Solte tornozelos e quadril."];
const desaquece = ["Desaquecimento: caminhada + alongamento", 1, 5, 1, 8, "min", "Panturrilha, posterior e quadril."];
const coreRun = (p0, p1, f0, f1) => [
  ["Prancha", 3, p0, 3, p1, "s", "Core firme ajuda na postura da corrida."],
  ["Afundo (cada perna)", 3, f0, 3, f1, "reps", "Pernas fortes protegem os joelhos."],
  ["Elevação de panturrilha unilateral (cada perna)", 3, 12, 3, 25, "reps", "Tendão de Aquiles forte."],
];

// ---- Só corrida ------------------------------------------------------------------------------------
// Meia e maratona têm as mesmas três primeiras fases (sair do zero até 10 km). Do rank A em diante, cada uma tem o seu
// tempo de prova. {ritmo} e {tiro} nas dicas viram o ritmo da prova da fase, já ajustado a idade e sexo.
const BASE_CORRIDA = [
    {
      nome: "Despertar", rank: "D", prazo: "2 meses", stages: 8, meta: "Sair do zero e correr sem parar.",
      tests: [["Correr sem parar", 3, "km"]],
      days: [
        ["Corrida leve", [aquece, ["Trote leve (caminhe 1 min quando precisar)", 1, 12, 1, 20, "min", "Ritmo em que dá para conversar."], desaquece]],
        ["Tiros", [aquece, ["Tiro de 1 min + 2 min caminhando", 4, 1, 6, 1, "min", "Forte, mas sem ser sprint máximo."], desaquece]],
        ["Regenerativo + core", [["Caminhada rápida", 1, 25, 1, 35, "min", "Recuperação ativa."], ...coreRun(30, 50, 8, 12)]],
        ["Ritmo", [aquece, ["Corrida em ritmo moderado", 1, 6, 1, 12, "min", "Desconfortável, mas sustentável."], desaquece]],
        ["Corrida leve", [aquece, ["Trote leve (caminhe 1 min quando precisar)", 1, 10, 1, 18, "min", "Bem solto."], desaquece]],
        ["Longão", [aquece, ["Corrida longa e lenta", 1, 1.5, 1, 3.5, "km", "Pode intercalar caminhada no começo."], desaquece]],
      ],
    },
    {
      nome: "Fundação", rank: "C", prazo: "4 meses", stages: 8, meta: "5 km sem parar.",
      tests: [["Correr sem parar", 5, "km"]],
      days: [
        ["Corrida leve", [aquece, ["Corrida leve contínua", 1, 20, 1, 30, "min", "Ritmo de conversa."], desaquece]],
        ["Tiros", [aquece, ["Tiro de 2 min + 2 min trotando", 4, 2, 6, 2, "min", "Mesmo ritmo do primeiro ao último."], desaquece]],
        ["Regenerativo + core", [["Trote muito leve ou caminhada", 1, 30, 1, 40, "min", "Recuperação."], ...coreRun(50, 70, 12, 16)]],
        ["Ritmo", [aquece, ["Corrida em ritmo moderado-forte", 1, 12, 1, 20, "min", "Ritmo de prova de 5 km."], desaquece]],
        ["Corrida leve", [aquece, ["Corrida leve contínua", 1, 18, 1, 25, "min", "Solto."], desaquece]],
        ["Longão", [aquece, ["Corrida longa e lenta", 1, 3.5, 1, 6, "km", "Sem parar."], desaquece]],
      ],
    },
    {
      nome: "Ascensão", rank: "B", prazo: "7 meses", stages: 12, meta: "10 km sem parar.",
      tests: [["Correr sem parar", 10, "km"]],
      days: [
        ["Corrida leve", [aquece, ["Corrida leve contínua", 1, 30, 1, 45, "min", "Ritmo de conversa."], desaquece]],
        ["Tiros de 400 m", [aquece, ["400 m forte + 200 m trotando", 6, 400, 10, 400, "m", "Mesmo ritmo do primeiro ao último."], desaquece]],
        ["Regenerativo + core", [["Trote muito leve", 1, 30, 1, 40, "min", "Recuperação."], ...coreRun(70, 90, 16, 20)]],
        ["Ritmo", [aquece, ["Corrida em ritmo de prova", 1, 20, 1, 30, "min", "Ritmo de prova de 10 km."], desaquece]],
        ["Corrida leve", [aquece, ["Corrida leve contínua", 1, 25, 1, 40, "min", "Solto."], desaquece]],
        ["Longão", [aquece, ["Corrida longa e lenta", 1, 6, 1, 11, "km", "Hidrate-se."], desaquece]],
      ],
    },
];
const elite21 = {
  nome: "Elite", rank: "A", prazo: "1 ano", stages: 20, meta: "A meia maratona contra o relógio.",
  tests: [["Meia maratona (21 km)", 95, "t21"]],
  days: [
    ["Corrida leve", [aquece, ["Corrida leve contínua", 1, 40, 1, 60, "min", "Ritmo de conversa."], desaquece]],
    ["Tiros de 800 m", [aquece, ["800 m forte + 400 m trotando", 5, 800, 8, 800, "m", "Cada tiro perto de {tiro}, igual do primeiro ao último."], desaquece]],
    ["Regenerativo + core", [["Trote muito leve", 1, 30, 1, 45, "min", "Recuperação."], ...coreRun(90, 120, 16, 24)]],
    ["Ritmo", [aquece, ["Corrida em ritmo de prova", 1, 25, 1, 45, "min", "Ritmo da sua meia: {ritmo}."], desaquece]],
    ["Corrida leve", [aquece, ["Corrida leve contínua", 1, 35, 1, 50, "min", "Solto."], desaquece]],
    ["Longão", [aquece, ["Corrida longa e lenta", 1, 11, 1, 22, "km", "Leve água e algo para comer acima de 15 km."], desaquece]],
  ],
};
export const CORRIDA21 = [...BASE_CORRIDA, elite21, {
  nome: "Monarca", rank: "S", prazo: "~20 meses", stages: 40, meta: "A meia maratona em ritmo de elite amadora.",
  tests: [["Meia maratona (21 km)", 82, "t21"]],
  days: [
    ["Corrida leve", [aquece, ["Corrida leve contínua", 1, 50, 1, 70, "min", "Ritmo de conversa."], desaquece]],
    ["Tiros de 1 km", [aquece, ["1 km forte + 2 min trotando", 5, 1000, 9, 1000, "m", "Cada tiro perto de {tiro}, igual do primeiro ao último."], desaquece]],
    ["Regenerativo + core", [["Trote muito leve", 1, 35, 1, 45, "min", "Recuperação."], ...coreRun(120, 150, 20, 24)]],
    ["Ritmo", [aquece, ["Corrida em ritmo de prova", 1, 30, 1, 50, "min", "Ritmo da sua meia: {ritmo}."], desaquece]],
    ["Corrida leve", [aquece, ["Corrida leve contínua", 1, 45, 1, 60, "min", "Solto."], desaquece]],
    ["Longão", [aquece, ["Corrida longa, último terço em ritmo de prova", 1, 16, 1, 24, "km", "Comece leve e feche o último terço perto de {ritmo}. Leve água e algo para comer."], desaquece]],
  ],
}];
export const CORRIDA42 = [...BASE_CORRIDA, elite21, {
  nome: "Monarca", rank: "S", prazo: "~20 meses", stages: 40, meta: "A maratona, 42 km, em ritmo de elite amadora.",
  tests: [["Maratona (42 km)", 170, "t42"]],
  days: [
    ["Corrida leve", [aquece, ["Corrida leve contínua", 1, 50, 1, 75, "min", "Ritmo de conversa."], desaquece]],
    ["Tiros de 1 km", [aquece, ["1 km forte + 2 min trotando", 5, 1000, 10, 1000, "m", "Cada tiro perto de {tiro}, igual do primeiro ao último."], desaquece]],
    ["Regenerativo + core", [["Trote muito leve", 1, 35, 1, 45, "min", "Recuperação."], ...coreRun(120, 150, 20, 24)]],
    ["Ritmo", [aquece, ["Corrida em ritmo de maratona", 1, 45, 1, 80, "min", "Constante, sem acelerar no fim: {ritmo}."], desaquece]],
    ["Corrida leve", [aquece, ["Corrida leve contínua", 1, 45, 1, 65, "min", "Solto."], desaquece]],
    ["Longão", [aquece, ["Corrida longa e lenta", 1, 20, 1, 35, "km", "O longão máximo antes da maratona fica em 32 a 35 km."], desaquece]],
  ],
}];

// ---- Corrida das trilhas combinadas ------------------------------------------------------------------
// Uma linha de corrida em cada treino de força: treino 1 longão · 2 e 4 leve · 3 e 6 (pernas) trote de aquecimento ·
// 5 forte (tiros numa etapa, ritmo na outra). O foco é a força: a corrida tem o volume que as provas pedem. Valores em
// km, do início ao fim da fase. Semana (km) da meia: D 9→14 · C 14→22 · B 22→33 · A 33→45 · S 43→56.
//   tiros: [nome, sériesIni, sériesFim, metros]
const T200 = ["200 m forte + 200 m caminhando", 6, 9, 200], T400 = (a, b) => ["400 m forte + 200 m trotando", a, b, 400],
  T800 = (a, b) => ["800 m forte + 400 m trotando", a, b, 800], T1000 = (a, b) => ["1 km forte + 2 min trotando", a, b, 1000];
export const CORRIDA_COMBO = {
  10: [
    { longao: [2.3, 4], leve: [1.5, 2.2], tiros: T200, ritmo: [1, 1.8] },
    { longao: [4, 6.5], leve: [2, 3], tiros: T400(4, 6), ritmo: [1.8, 3] },
    { longao: [6.5, 11], leve: [3, 4], tiros: T400(6, 9), ritmo: [3, 4.5] },
    { longao: [10, 13], leve: [4, 5.5], tiros: T800(4, 7), ritmo: [4.5, 6.5] },
    { longao: [12, 15], leve: [5.5, 7], tiros: T800(6, 10), ritmo: [6, 8] },
  ],
  21: [
    { longao: [2.5, 4.5], leve: [1.5, 2.5], tiros: T200, ritmo: [1.2, 2] },
    { longao: [4.5, 8], leve: [2.5, 4], tiros: T400(5, 8), ritmo: [2.2, 3.5] },
    { longao: [8, 14], leve: [4, 5.5], tiros: T400(8, 12), ritmo: [3.8, 5.5] },
    { longao: [14, 19], leve: [5.5, 7.5], tiros: T1000(5, 7), ritmo: [5.5, 8] },
    { longao: [18, 22], leve: [7.5, 10], tiros: T1000(7, 10), ritmo: [8, 11] },
  ],
  42: [
    { longao: [2.5, 4.5], leve: [1.5, 2.5], tiros: T200, ritmo: [1.2, 2] },
    { longao: [4.5, 8.5], leve: [2.5, 4], tiros: T400(5, 8), ritmo: [2.2, 3.5] },
    { longao: [8.5, 16], leve: [4, 6], tiros: T400(8, 12), ritmo: [4, 6] },
    { longao: [16, 24], leve: [6, 8.5], tiros: T1000(5, 8), ritmo: [6, 9] },
    { longao: [22, 32], leve: [8.5, 12], tiros: T1000(7, 10), ritmo: [9, 14] },
  ],
};
const QUANDO = ["longao", "leve", "trote", "leve", "forte", "trote"], TITULO_CORRIDA = { longao: "Longão", leve: "Corrida leve", trote: "Trote", forte: "Corrida forte" };
// Linhas de corrida do treino j (0 a 5) na fase i. extra.corrida marca a linha: ela se ajusta ao que o jogador corre hoje.
// extra.semana: 1 = só nas etapas ímpares (tiros), 0 = só nas pares (ritmo).
function linhasCorrida(km, i, j) {
  const R = CORRIDA_COMBO[km][i], tipo = QUANDO[j], ex = (nome, [a, b], dica, extra = {}) => [nome, 1, a, 1, b, "km", dica, { corrida: tipo, ...extra }];
  if (tipo === "longao") return [i < 3 ? ex("Corrida longa e lenta", R.longao, i ? "Ritmo de conversa, sem parar. Acima de 12 km, leve água." : "Ritmo de conversa. No começo, pode intercalar caminhada.")
    : ex("Corrida longa, último terço em ritmo de prova", R.longao, "Comece leve e feche o último terço perto de {ritmo}. Leve água e algo para comer acima de 15 km.")];
  if (tipo === "leve") return [ex("Corrida leve", R.leve, "Ritmo em que dá para conversar: é recuperação que soma volume.")];
  if (tipo === "trote") return [["Trote muito leve (aquecimento)", 1, 10, 1, 10, "min", "Bem solto, para aquecer antes das pernas."]];
  const [nome, s0, s1, m] = R.tiros;
  return [[nome, s0, m, s1, m, "m", i < 3 ? "Forte, sem ser sprint máximo: o mesmo ritmo do primeiro ao último." : "Cada tiro perto de {tiro}, igual do primeiro ao último.", { corrida: "forte", semana: 1 }],
    ex("Corrida em ritmo forte", R.ritmo, i < 3 ? "Desconfortável, mas sustentável até o fim." : "Perto de {ritmo}: o ritmo da sua prova.", { semana: 0 })];
}
// Prova de corrida de cada fase: distância sem parar até o B; contra o tempo no A e no S (TEMPOS, em tempos.js)
const PROVA_KM = [3, 5, 10];
// Junta um bloco de força com a corrida: todo treino tem as duas coisas, um rank e uma etapa só. Do rank B em diante a
// corrida é um dia à parte da Dungeon de Rank.
export function combinar(forca, km, tempos, nomes) {
  return forca.map((f, i) => {
    const grupos = f.grupos || ["Força"], sep = i >= 2, dia = sep ? grupos.length : 0;
    const prova = i < 3 ? ["Correr sem parar", PROVA_KM[i], "km", dia] : (([un, min]) => [nomes[un], min, un, dia])(tempos[f.rank]);
    return {
      ...f, meta: `${f.meta} E a corrida: ${i < 3 ? `${PROVA_KM[i]} km sem parar` : `${prova[0]} contra o relógio`}.`,
      tests: [...f.tests, prova], ...(sep ? { grupos: [...grupos, "Corrida"] } : {}),
      days: f.days.map(([titulo, exs, op], j) => {
        const linhas = linhasCorrida(km, i, j), curto = titulo.replace(/ — .*$/, "");
        return [`${curto} + ${TITULO_CORRIDA[QUANDO[j]]}`, QUANDO[j] === "trote" ? [...linhas, ...exs] : [...exs, ...linhas], op];
      }),
    };
  });
}

// ---- Academia V shape ---------------------------------------------------------------------------------
// Foco no V (2.6.2): ombros largos (deltoide lateral 3× por semana), dorsal (barra fixa e puxadas), peito superior
// (supino inclinado abrindo um dos dias de empurrar) e a cintura, que entra no rank a partir do C pela proporção ombro
// ÷ cintura. 6 treinos por semana: Empurrar, Puxar e Pernas, 2× cada (A e B). Hipertrofia com carga: principais de
// 6 a 10 reps (5 a 8 no S), secundários de 8 a 12, isolados de 12 a 15; a evolução vem da carga e das séries, não de
// baixar as reps. Cada exercício com carga tem um incremento (inc, em kg) e, nos levantamentos das provas, a prova do
// movimento (para sugerir a carga inicial pelo máximo estimado). Progressão dupla (carga.js).
// Provas da Dungeon de Rank: o máximo estimado (Epley, por uma série de 3 a 10 reps) dividido pelo peso do corpo, e a
// barra fixa em reps (a mesma prova da calistenia). O terra é treinado, mas não é prova.
const ex = (nome, sr, dica, inc, extra = {}) => [nome, ...sr, "reps", dica, { carga: true, inc, ...extra }];
const DG = {
  supino: "Escápulas para trás e para baixo, pés firmes. A barra desce até a linha do mamilo, cotovelos a ~45° do tronco. Peça ao professor para acompanhar as séries pesadas.",
  inclinado: "Banco a ~30°, escápulas presas. A barra desce até o alto do peito. É o peito superior: a parte de cima do V.",
  agach: "Barra no trapézio, pés na largura dos ombros. Desça até a coxa passar da paralela, joelhos na direção dos pés, tronco firme. Use os pinos de segurança do rack.",
  terra: "Barra rente às canelas, costas neutras (sem arredondar), braços retos. Empurre o chão com os pés e estenda o quadril no fim. Desça controlando. Reps moderadas: aqui não é prova.",
  desenv: "Em pé, glúteos e abdômen contraídos, sem arquear a lombar. A barra sobe em linha reta, a cabeça passa por baixo dela no fim.",
  remada: "Tronco inclinado a ~45°, costas neutras. Puxe a barra até a barriga levando os cotovelos para trás, sem dar tranco com o corpo.",
  stiff: "Joelhos levemente dobrados e fixos. Leve o quadril para trás com a barra rente às pernas até sentir o posterior alongar; costas neutras.",
  lateral: "O ombro de lado: é ele que alarga o V. Suba até a altura dos ombros, cotovelos levemente dobrados, sem balançar o tronco. Carga leve e controle; as últimas reps devem queimar.",
  halter: "Carga de cada halter.",
};
const H = { halter: true };
// Séries × reps por papel, em cada fase: [sériesIni, repsIni, sériesFim, repsFim]. "ombro" é a elevação lateral; "barra",
// a barra fixa (peso do corpo; sem conseguir as reps, o graviton).
const VOL = {
  D: { pri: [3, 10, 4, 8], sec: [3, 12, 3, 10], aux: [3, 15, 3, 12], ombro: [3, 15, 3, 15], terra: [3, 8, 3, 6], barra: [3, 5, 4, 6] },
  C: { pri: [4, 8, 4, 6], sec: [3, 10, 4, 8], aux: [3, 12, 4, 12], ombro: [4, 15, 4, 15], terra: [3, 6, 4, 6], barra: [4, 6, 4, 8] },
  B: { pri: [4, 8, 5, 6], sec: [4, 10, 4, 8], aux: [4, 12, 4, 12], ombro: [4, 15, 5, 15], terra: [4, 6, 4, 5], barra: [4, 8, 5, 8] },
  A: { pri: [4, 8, 5, 6], sec: [4, 10, 5, 8], aux: [4, 12, 5, 12], ombro: [5, 15, 5, 15], terra: [4, 6, 5, 5], barra: [5, 8, 5, 10] },
  S: { pri: [5, 8, 5, 5], sec: [5, 10, 5, 8], aux: [5, 12, 5, 12], ombro: [5, 15, 6, 15], terra: [4, 6, 5, 5], barra: [5, 10, 5, 12] },
};
// Os 6 treinos de uma fase. var = variações da fase (exercícios que mudam para continuar progredindo)
function treinosAcademia(r, v = {}) {
  const V = VOL[r], barra = ["Barra fixa (ou graviton)", ...V.barra, "reps",
    "Pegada um pouco mais larga que os ombros, do braço esticado ao queixo acima da barra. Sem conseguir as reps, complete no graviton (barra assistida). Passou de 12 com folga? Pendure peso no cinto."];
  return [
    ["Empurrar A — Peito e ombro", [
      ex("Supino reto com barra", V.pri, DG.supino, 2.5, { prova: "supino" }),
      ex("Supino inclinado com halteres", V.sec, `Banco a ~30°. ${DG.halter}`, 2, H),
      ex("Elevação lateral com halteres", V.ombro, `${DG.lateral} ${DG.halter}`, 1, H),
      ex("Crucifixo na máquina (peck deck)", V.aux, "Braços levemente dobrados; junte as mãos à frente do peito sem bater as alças.", 5),
      ex("Tríceps na polia com corda", V.aux, "Cotovelos colados ao corpo; abra a corda no fim do movimento.", 2.5),
    ]],
    ["Puxar A — Largura", [
      barra,
      ex("Remada curvada com barra", V.pri, DG.remada, 2.5, { prova: "remadaBarra" }),
      ex("Puxada frontal na polia", V.sec, "Pegada aberta. Puxe a barra até o alto do peito, peito aberto, sem jogar o tronco para trás. É a dorsal: a largura das costas.", 5),
      ex("Face pull na polia", V.aux, "Corda na altura do rosto; puxe abrindo os cotovelos para fora e para trás. O fundo do ombro, e ombro saudável.", 2.5),
      ex("Rosca direta com barra", V.aux, "Cotovelos parados ao lado do corpo, sem embalar com as costas.", 2),
    ]],
    ["Pernas A — Agachamento", [
      ex(v.agach || "Agachamento livre com barra", V.pri, DG.agach, 5, { prova: "agachamentoBarra" }),
      ex("Leg press 45°", V.sec, "Pés na largura do quadril; desça até ~90° nos joelhos sem tirar a lombar do encosto.", 10),
      ex("Cadeira flexora", V.aux, "Quadril colado no banco; suba rápido e desça em 2 a 3 s.", 5),
      ex("Panturrilha em pé na máquina", V.aux, "Desça até alongar bem e suba até a ponta dos pés, com pausa em cima.", 5),
      ["Prancha", 3, 40, 3, 75, "s", "Corpo reto da cabeça aos pés, abdômen e glúteos contraídos."],
    ]],
    ["Empurrar B — Peito superior e ombro", [
      ex("Supino inclinado com barra", V.sec, DG.inclinado, 2.5),
      ex("Desenvolvimento em pé com barra", V.pri, DG.desenv, 2, { prova: "desenvolvimento" }),
      ex("Elevação lateral na polia (cada lado)", V.ombro, "Um braço por vez, cabo passando por trás ou pela frente do corpo. Tensão o tempo todo, inclusive embaixo.", 2.5),
      ex("Crucifixo inverso na máquina", V.aux, "Braços quase retos; abra até a linha dos ombros, focando o fundo do ombro.", 5),
      ex(v.triceps || "Tríceps francês com halter", V.aux, v.triceps ? "Pegada na largura dos ombros, cotovelos perto do corpo. Tríceps e peito." : "Sentado, halter atrás da cabeça com as duas mãos; cotovelos apontando para cima.", v.triceps ? 2.5 : 2),
    ]],
    ["Puxar B — Dorsal e posterior", [
      ex("Levantamento terra", V.terra, DG.terra, 5),
      ex("Puxada na polia com pegada neutra", V.sec, "Triângulo ou pegada neutra; puxe até o peito levando os cotovelos para baixo e para trás.", 5),
      ex("Remada unilateral com halter (cada lado)", V.sec, "Mão e joelho no banco, costas retas; puxe o halter até o quadril.", 2),
      ex("Elevação lateral com halteres", V.ombro, `${DG.lateral} ${DG.halter}`, 1, H),
      ex("Rosca martelo com halteres", V.aux, `Pegada neutra (polegares para cima), cotovelos parados. ${DG.halter}`, 2, H),
    ]],
    ["Pernas B — Posterior e glúteo", [
      ex("Stiff com barra", V.sec, DG.stiff, 5),
      ex("Agachamento búlgaro com halteres (cada perna)", V.sec, `Pé de trás no banco; desça reto até o joelho de trás quase tocar o chão. ${DG.halter}`, 2, H),
      ex("Elevação pélvica com barra", V.aux, "Costas no banco, barra no quadril (use a almofada); suba até o tronco alinhar e contraia o glúteo.", 5),
      ex("Cadeira extensora", V.aux, "Suba até estender os joelhos e desça em 2 a 3 s.", 5),
      ex("Abdominal na polia (ajoelhado)", V.aux, "Corda atrás da cabeça; enrole o tronco levando os cotovelos aos joelhos, quadril parado.", 5),
    ]],
  ];
}
// Metas das provas: máximo estimado ÷ peso do corpo (nível de elite no S, como a calistenia) e barras seguidas.
// A partir do C, a Dungeon de Rank (e a Medição) também pede a proporção ombro ÷ cintura (vMin), medida há até 14 dias.
const PROVAS_ACADEMIA = [["Supino reto", [0.75, 0.95, 1.15, 1.3, 1.5], "x"], ["Agachamento livre", [1, 1.2, 1.4, 1.6, 1.75], "x"],
  ["Desenvolvimento em pé", [0.5, 0.6, 0.72, 0.85, 1], "x"], ["Remada curvada", [0.6, 0.75, 0.9, 1.05, 1.2], "x"],
  ["Barras fixas seguidas", [5, 8, 12, 15, 20], "reps"]];
const provasAcademia = i => PROVAS_ACADEMIA.map(([n, m, un]) => [n, m[i], un]);
export const V_MIN = { C: 1.3, B: 1.35, A: 1.45, S: 1.55 };
export const ACAV = [
    { nome: "Despertar", rank: "D", prazo: "2 meses", stages: 8, tests: provasAcademia(0), days: treinosAcademia("D"),
      meta: "Aprender a técnica e criar a base: 8 a 15 reps, as últimas séries perto da falha. 5 barras seguidas." },
    { nome: "Fundação", rank: "C", prazo: "4 meses", stages: 8, tests: provasAcademia(1), days: treinosAcademia("C"), vMin: V_MIN.C,
      meta: "O V começa a aparecer: mais séries de ombro de lado, 8 barras e ombro ÷ cintura de 1,30." },
    { nome: "Ascensão", rank: "B", prazo: "7 meses", stages: 12, tests: provasAcademia(2), days: treinosAcademia("B", { agach: "Agachamento livre com pausa de 1 s embaixo" }), vMin: V_MIN.B,
      meta: "Volume e carga: supino de 1,15× o seu peso, 12 barras e ombro ÷ cintura de 1,35." },
    { nome: "Elite", rank: "A", prazo: "1 ano", stages: 20, tests: provasAcademia(3), days: treinosAcademia("A", { triceps: "Supino fechado com barra" }), vMin: V_MIN.A,
      meta: "Físico avançado: supino de 1,3× o seu peso, 15 barras e ombro ÷ cintura de 1,45." },
    { nome: "Monarca", rank: "S", prazo: "~20 meses", stages: 40, tests: provasAcademia(4), days: treinosAcademia("S", { agach: "Agachamento livre com pausa de 1 s embaixo", triceps: "Supino fechado com barra" }), vMin: V_MIN.S,
      meta: "Elite: supino de 1,5×, agachamento de 1,75× e desenvolvimento de 1× o seu peso, 20 barras e o V de 1,55." },
];

// ---- Academia heavy lifting ------------------------------------------------------------------------------
// Força máxima. Cada treino gira em torno de um levantamento pesado (agachamento, supino, costas, terra e
// desenvolvimento), de 3 a 6 reps e descanso longo, e o sexto é de volume e técnica. Provas: o máximo estimado dos
// quatro levantamentos e da barra fixa com carga, em vezes o peso do corpo.
const VOLH = {
  D: { pesado: [3, 8, 4, 6], volume: [3, 10, 3, 8], aux: [3, 12, 3, 10], terra: [3, 6, 3, 5], barra: [3, 4, 4, 5] },
  C: { pesado: [4, 6, 5, 5], volume: [3, 8, 4, 8], aux: [3, 12, 4, 10], terra: [3, 5, 4, 5], barra: [4, 5, 4, 6] },
  B: { pesado: [5, 5, 6, 4], volume: [4, 8, 4, 7], aux: [4, 10, 4, 12], terra: [4, 5, 5, 4], barra: [4, 6, 5, 5] },
  A: { pesado: [5, 5, 6, 4], volume: [4, 7, 5, 6], aux: [4, 10, 4, 12], terra: [4, 4, 5, 4], barra: [5, 5, 6, 5] },
  S: { pesado: [6, 4, 7, 3], volume: [5, 6, 5, 5], aux: [4, 10, 5, 10], terra: [5, 4, 6, 3], barra: [5, 5, 6, 4] },
};
const PESADO = "Descanse de 3 a 5 min entre as séries e aqueça com séries leves até chegar na carga.";
function treinosHeavy(r) {
  const V = VOLH[r], barra = (nome, sr) => [nome, ...sr, "reps", "Pegada um pouco mais larga que os ombros, do braço esticado ao queixo acima da barra. Bateu todas as séries? Pendure peso no cinto. Sem conseguir as reps, complete no graviton.",
    { carga: true, corpo: true, inc: 2.5, prova: "barraPeso" }];
  return [
    ["Agachamento pesado", [
      ex("Agachamento livre com barra", V.pesado, `${DG.agach} ${PESADO}`, 5, { prova: "agachamentoBarra" }),
      ex("Leg press 45°", V.volume, "Pés na largura do quadril; desça até ~90° nos joelhos sem tirar a lombar do encosto.", 10),
      ex("Cadeira flexora", V.aux, "Quadril colado no banco; suba rápido e desça em 2 a 3 s.", 5),
      ex("Panturrilha em pé na máquina", V.aux, "Desça até alongar bem e suba até a ponta dos pés, com pausa em cima.", 5),
      ["Prancha", 3, 40, 3, 75, "s", "Corpo reto da cabeça aos pés: tronco firme é carga a mais no agachamento."],
    ]],
    ["Supino pesado", [
      ex("Supino reto com barra", V.pesado, `${DG.supino} ${PESADO}`, 2.5, { prova: "supino" }),
      ex("Supino inclinado com halteres", V.volume, `Banco a ~30°. ${DG.halter}`, 2, H),
      ex("Supino fechado com barra", V.volume, "Pegada na largura dos ombros, cotovelos perto do corpo. Tríceps: é o que tranca o supino.", 2.5),
      ex("Elevação lateral com halteres", V.aux, `${DG.lateral} ${DG.halter}`, 1, H),
      ex("Face pull na polia", V.aux, "Corda na altura do rosto; puxe abrindo os cotovelos. Ombro saudável para empurrar pesado.", 2.5),
    ]],
    ["Costas pesadas", [
      barra("Barra fixa com carga extra", V.barra),
      ex("Remada curvada com barra", V.volume, DG.remada, 2.5, { prova: "remadaBarra" }),
      ex("Puxada na polia com pegada neutra", V.aux, "Triângulo ou pegada neutra; puxe até o peito levando os cotovelos para baixo e para trás.", 5),
      ex("Rosca direta com barra", V.aux, "Cotovelos parados ao lado do corpo, sem embalar com as costas.", 2),
      ex("Abdominal na polia (ajoelhado)", V.aux, "Corda atrás da cabeça; enrole o tronco levando os cotovelos aos joelhos, quadril parado.", 5),
    ]],
    ["Terra pesado", [
      ex("Levantamento terra", V.terra, "Barra rente às canelas, costas neutras (sem arredondar), braços retos. Empurre o chão com os pés e estenda o quadril no fim. Solte e reajuste a cada rep. " + PESADO, 5, { prova: "terra" }),
      ex("Agachamento frontal com barra", V.volume, "Barra nos ombros, cotovelos altos, tronco em pé. Leve: ajuda o arranque do terra e o agachamento.", 5),
      ex("Stiff com barra", V.volume, DG.stiff, 5),
      ex("Panturrilha sentado", V.aux, "Pausa embaixo e em cima.", 5),
      ["Prancha lateral (cada lado)", 3, 30, 3, 60, "s", "Quadril alto, corpo em linha."],
    ]],
    ["Desenvolvimento pesado", [
      ex("Desenvolvimento em pé com barra", V.pesado, `${DG.desenv} ${PESADO}`, 2, { prova: "desenvolvimento" }),
      ex("Supino reto com pausa de 1 s no peito", V.volume, "Mais leve que no dia pesado: pare a barra no peito 1 s e suba forte.", 2.5),
      ["Mergulho com carga extra", ...V.barra, "reps", "Tronco inclinado, amplitude completa. Bateu todas as séries? Pendure peso no cinto.", { carga: true, corpo: true, inc: 2.5 }],
      ex("Crucifixo inverso na máquina", V.aux, "Braços quase retos; abra até a linha dos ombros, focando o fundo do ombro.", 5),
      ex("Rosca martelo com halteres", V.aux, `Pegada neutra (polegares para cima), cotovelos parados. ${DG.halter}`, 2, H),
    ]],
    ["Volume e técnica", [
      ex("Agachamento livre com pausa de 1 s embaixo", V.volume, "~75% da carga do dia pesado. Técnica perfeita, pausa de 1 s no fundo.", 5),
      ["Barra fixa (ou graviton)", ...V.volume, "reps", "Sem carga extra, amplitude completa. Sem conseguir as reps, complete no graviton."],
      ex("Remada unilateral com halter (cada lado)", V.volume, "Mão e joelho no banco, costas retas; puxe o halter até o quadril.", 2),
      ex("Elevação pélvica com barra", V.aux, "Costas no banco, barra no quadril (use a almofada); suba até o tronco alinhar e contraia o glúteo.", 5),
      ex("Tríceps na polia com corda", V.aux, "Cotovelos colados ao corpo; abra a corda no fim do movimento.", 2.5),
    ]],
  ];
}
const PROVAS_HEAVY = [["Supino reto", [.8, 1, 1.2, 1.4, 1.6], "x"], ["Agachamento livre", [1.1, 1.35, 1.6, 1.85, 2.1], "x"],
  ["Levantamento terra", [1.3, 1.6, 1.9, 2.2, 2.5], "x"], ["Desenvolvimento em pé", [.5, .62, .75, .9, 1.05], "x"],
  ["Barra fixa com carga extra", [1.05, 1.15, 1.3, 1.45, 1.6], "xc"]];
export const ACAH = [
  ["Despertar", "D", "2 meses", 8, "A técnica dos quatro levantamentos e a base de força: 6 a 8 reps, sem falhar."],
  ["Fundação", "C", "4 meses", 8, "Supino com o seu peso, agachamento de 1,35× e terra de 1,6×."],
  ["Ascensão", "B", "7 meses", 12, "Séries de 5: supino de 1,2×, agachamento de 1,6× e terra de 1,9× o seu peso."],
  ["Elite", "A", "1 ano", 20, "Força avançada: supino de 1,4×, agachamento de 1,85× e terra de 2,2×."],
  ["Monarca", "S", "~20 meses", 40, "Elite: supino de 1,6×, agachamento de 2,1×, terra de 2,5× e barra com 60% do seu peso a mais."],
].map(([nome, rank, prazo, stages, meta], i) => ({ nome, rank, prazo, stages, meta, tests: PROVAS_HEAVY.map(([n, m, un]) => [n, m[i], un]), days: treinosHeavy(rank) }));

// Circuito para dias de chuva forte na trilha de corrida
export const runIndoor = ["Circuito indoor (chuva)", [
  ["Corrida estacionária", 4, 3, 6, 4, "min", "Joelhos altos, ritmo constante."],
  ["Polichinelos", 4, 30, 5, 60, "reps", "Sem parar."],
  ["Escalador (mountain climber)", 3, 20, 4, 40, "reps", "Quadril baixo."],
  ["Agachamento com salto", 3, 10, 4, 18, "reps", "Aterrisse macio."],
  ["Prancha", 3, 30, 3, 90, "s", "Core."],
]];

