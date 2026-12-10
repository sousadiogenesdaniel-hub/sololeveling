// Trilhas de treino. Cada trilha tem 5 fases, uma por rank (D, C, B, A, S).
// Cada fase tem N etapas; uma etapa avança a cada 6 treinos com pelo menos 80% dos exercícios no alvo (todas as séries
// feitas; um exercício está no alvo quando todas as séries dele ficaram verdes).
// Progressão: o VOLUME (séries × reps) cresce de forma contínua do início ao fim da fase; quando entra
// uma série nova, as reps se redistribuem (sem salto de volume). A cada 4 etapas há uma semana leve (−30%).
// No fim da fase, a Dungeon de Rank libera o rank seguinte e revela a próxima meta.
import { S } from "./store.js";
import { today, addDays, daysBetween } from "./util.js";
import { principalId } from "./rank.js";
import { registrarRecorde } from "./feitos.js";
import { situacao } from "./proporcoes.js";

export const SESSIONS_PER_STAGE = 6;
export const ETAPA_ALVO = 0.8; // parte dos exercícios no alvo para o treino contar na etapa
export const DELOAD_EVERY = 4, DELOAD_FACTOR = 0.7;

// exercício: [nome, sériesIni, repsIni, sériesFim, repsFim, unidade, dica]
// Fase 1 sem barra fixa (só paralelas e banco). Barra fixa entra a partir do rank D.
const cal = {
  id: "calistenia", nome: "Calistenia", icone: "💪", met: 6,
  resumo: "6 treinos por semana com o peso do corpo: paralelas, banco e, a partir do rank D, barra fixa. Do zero a 100 flexões seguidas.",
  phases: [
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
          ["Flexão de braço", 4, 16, 4, 24, "reps", "Ritmo controlado, amplitude total."],
          ["Flexão com os pés no banco", 3, 6, 3, 12, "reps", "Parte de cima do peito."],
          ["Mergulho nas paralelas", 3, 8, 4, 12, "reps", "Desça até o ombro ficar na altura do cotovelo."],
          ["Flexão pike", 3, 6, 3, 10, "reps", "Ombros."],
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
          ["Prancha lateral (cada lado)", 3, 35, 3, 50, "s", "Oblíquos."],
        ]],
      ],
    },
    {
      nome: "Ascensão", rank: "B", prazo: "7 meses", stages: 12,
      meta: "Volume alto e as primeiras habilidades: o V shape começa a aparecer.",
      tests: [
        ["Flexões seguidas", 55, "reps"], ["Mergulhos nas paralelas seguidos", 25, "reps"], ["Barras fixas seguidas", 12, "reps"],
        ["Agachamentos seguidos", 160, "reps"], ["Abdominais supra seguidos", 160, "reps"],
        ["Elevações de pernas retas nas paralelas", 12, "reps"], ["Prancha", 180, "s"], ["L-sit nas paralelas", 15, "s"],
      ],
      days: [
        ["Empurrar A — Peito e tríceps", [
          ["Série longa de flexões", 1, 43, 1, 58, "reps", "Sem parar."],
          ["Flexão de braço", 4, 20, 5, 25, "reps", "Volume."],
          ["Flexão com os pés no banco", 3, 12, 4, 16, "reps", "Parte de cima do peito."],
          ["Mergulho nas paralelas", 4, 12, 4, 18, "reps", "Incline o tronco para pegar mais peito."],
          ["Flexão pike com os pés no banco", 3, 8, 4, 10, "reps", "Ombros."],
        ]],
        ["Puxar A — Barra fixa", [
          ["Barra fixa", 4, 4, 5, 8, "reps", "Queixo acima da barra, descida controlada."],
          ["Barra supinada (chin-up)", 3, 4, 4, 8, "reps", "Bíceps."],
          ["Remada australiana com os pés no banco", 3, 10, 4, 15, "reps", "Corpo na horizontal."],
          ["Elevação de joelhos na barra", 3, 8, 3, 12, "reps", "Sem balançar."],
          ["Superman em Y", 3, 15, 3, 20, "reps", "Lombar e escápulas."],
        ]],
        ["Pernas e core A", [
          ["Série longa de agachamentos", 1, 125, 1, 165, "reps", "Sem parar."],
          ["Afundo andando (cada perna)", 4, 16, 4, 20, "reps", "Passos longos."],
          ["Agachamento búlgaro (cada perna)", 3, 12, 4, 15, "reps", "Desça em 3 s."],
          ["Panturrilha unilateral (cada perna)", 4, 20, 4, 25, "reps", "Amplitude total."],
          ["Elevação de pernas retas nas paralelas", 3, 5, 4, 12, "reps", "Pernas até a altura do quadril."],
          ["L-sit nas paralelas (comece com joelhos dobrados)", 3, 8, 4, 18, "s", "Ombros para baixo, braços travados."],
        ]],
        ["Empurrar B — Paralelas", [
          ["Série longa de mergulhos", 1, 19, 1, 27, "reps", "Sem parar."],
          ["Flexão diamante", 4, 12, 4, 18, "reps", "Tríceps."],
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
      meta: "Força de elite: barras e mergulhos em volume alto, pistola e front lever.",
      tests: [
        ["Flexões seguidas", 75, "reps"], ["Mergulhos nas paralelas seguidos", 35, "reps"], ["Barras fixas seguidas", 20, "reps"],
        ["Agachamentos seguidos", 200, "reps"], ["Abdominais supra seguidos", 200, "reps"],
        ["Elevações de pernas retas nas paralelas", 20, "reps"], ["Prancha", 240, "s"], ["L-sit nas paralelas", 30, "s"],
        ["Agachamentos pistola (cada perna)", 5, "reps"],
      ],
      days: [
        ["Empurrar A — Peito e tríceps", [
          ["Série longa de flexões", 1, 55, 1, 80, "reps", "Sem parar."],
          ["Flexão de braço", 5, 25, 5, 35, "reps", "Volume."],
          ["Flexão arqueiro (cada lado)", 3, 6, 4, 10, "reps", "Caminho para a flexão com um braço."],
          ["Mergulho nas paralelas", 4, 16, 5, 22, "reps", "Amplitude completa."],
          ["Flexão pike com os pés no banco", 4, 10, 4, 14, "reps", "Ombros."],
        ]],
        ["Puxar A — Barra fixa", [
          ["Barra fixa", 5, 8, 5, 14, "reps", "Sem balanço."],
          ["Barra supinada (chin-up)", 4, 8, 4, 12, "reps", "Bíceps."],
          ["Barra arqueiro (cada lado)", 3, 2, 3, 5, "reps", "Puxe para um lado, o outro braço fica quase reto."],
          ["Tuck front lever na barra", 3, 8, 4, 20, "s", "Joelhos no peito, costas paralelas ao chão."],
          ["Superman em Y", 3, 20, 3, 25, "reps", "Lombar."],
        ]],
        ["Pernas e core A", [
          ["Série longa de agachamentos", 1, 160, 1, 210, "reps", "Sem parar."],
          ["Agachamento pistola (cada perna)", 3, 2, 4, 6, "reps", "Sem apoio quando der."],
          ["Afundo com salto (cada perna)", 3, 8, 4, 12, "reps", "Troque as pernas no ar."],
          ["Panturrilha unilateral (cada perna)", 4, 25, 4, 30, "reps", "Pausa de 2 s no alto."],
          ["Elevação de pernas retas nas paralelas", 4, 12, 4, 18, "reps", "Pés acima do quadril."],
          ["L-sit nas paralelas", 4, 18, 4, 32, "s", "Pernas retas e altas."],
        ]],
        ["Empurrar B — Paralelas", [
          ["Série longa de mergulhos", 1, 22, 1, 38, "reps", "Sem parar."],
          ["Flexão diamante com os pés no banco", 4, 12, 4, 18, "reps", "Tríceps."],
          ["Flexão explosiva com palma", 3, 5, 4, 10, "reps", "Potência."],
          ["Flexão com um braço, só a descida (cada lado)", 3, 2, 3, 5, "reps", "Desça em 3 s com um braço, pés afastados."],
          ["Prancha", 1, 185, 1, 245, "s", "Mental."],
        ]],
        ["Puxar B — Barra fixa", [
          ["Série longa de barras", 1, 13, 1, 22, "reps", "Sem parar."],
          ["Barra com pausa de 2 s no topo", 3, 6, 4, 8, "reps", "Força no topo."],
          ["Remada australiana arqueiro (cada lado)", 3, 6, 3, 10, "reps", "Costas unilaterais."],
          ["Elevação de pernas retas na barra", 3, 5, 3, 10, "reps", "Sem balanço."],
          ["Hollow hold (canoa)", 3, 60, 3, 90, "s", "Core de aço."],
        ]],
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
      meta: "O topo: 100 flexões, 30 barras e 300 agachamentos seguidos, flexão com um braço.",
      tests: [
        ["Flexões seguidas", 100, "reps"], ["Mergulhos nas paralelas seguidos", 50, "reps"], ["Barras fixas seguidas", 30, "reps"],
        ["Agachamentos seguidos", 300, "reps"], ["Abdominais supra seguidos", 300, "reps"],
        ["Elevações de pernas retas nas paralelas", 25, "reps"], ["Prancha", 300, "s"], ["L-sit nas paralelas", 60, "s"],
        ["Agachamentos pistola (cada perna)", 15, "reps"], ["Flexões com um braço (cada lado)", 5, "reps"],
      ],
      days: [
        ["Empurrar A — Peito e tríceps", [
          ["Série longa de flexões", 1, 80, 1, 105, "reps", "Sem parar: a Dungeon de Rank S pede 100."],
          ["Flexão de braço", 5, 35, 6, 40, "reps", "Volume."],
          ["Flexão arqueiro (cada lado)", 4, 10, 4, 14, "reps", "Força unilateral."],
          ["Mergulho nas paralelas", 5, 22, 5, 30, "reps", "Amplitude completa."],
          ["Flexão pseudo-planche", 3, 6, 4, 12, "reps", "Mãos na linha da cintura, ombros à frente."],
        ]],
        ["Puxar A — Barra fixa", [
          ["Barra fixa", 5, 14, 6, 18, "reps", "Sem balanço."],
          ["Barra supinada (chin-up)", 4, 12, 4, 15, "reps", "Bíceps."],
          ["Barra arqueiro (cada lado)", 3, 5, 4, 8, "reps", "Força unilateral."],
          ["Front lever avançado (tuck aberto)", 3, 10, 4, 20, "s", "Costas retas, joelhos longe do peito."],
          ["Superman em Y", 3, 25, 3, 25, "reps", "Lombar."],
        ]],
        ["Pernas e core A", [
          ["Série longa de agachamentos", 1, 210, 1, 310, "reps", "Sem parar: a Dungeon de Rank S pede 300."],
          ["Agachamento pistola (cada perna)", 4, 6, 4, 15, "reps", "Sem apoio."],
          ["Afundo com salto (cada perna)", 4, 12, 4, 18, "reps", "Explosão."],
          ["Panturrilha unilateral (cada perna)", 4, 30, 4, 40, "reps", "Pausa no alto."],
          ["Elevação de pernas retas nas paralelas", 4, 18, 4, 25, "reps", "Controle."],
          ["L-sit nas paralelas", 4, 32, 4, 60, "s", "Pernas retas e altas."],
        ]],
        ["Empurrar B — Paralelas", [
          ["Série longa de mergulhos", 1, 38, 1, 52, "reps", "Sem parar."],
          ["Flexão com um braço (cada lado)", 3, 1, 4, 6, "reps", "Pés afastados, quadril alinhado."],
          ["Flexão explosiva com palma", 4, 10, 4, 15, "reps", "Potência."],
          ["Flexão diamante com os pés no banco", 4, 18, 4, 25, "reps", "Tríceps."],
          ["Prancha", 1, 245, 1, 305, "s", "A Dungeon de Rank S pede 5 min."],
        ]],
        ["Puxar B — Barra fixa", [
          ["Série longa de barras", 1, 22, 1, 31, "reps", "Sem parar: a Dungeon de Rank S pede 30."],
          ["Barra com pausa de 2 s no topo", 4, 8, 4, 12, "reps", "Força no topo."],
          ["Skin the cat na barra", 3, 3, 3, 6, "reps", "Giro completo e controlado."],
          ["Remada australiana arqueiro (cada lado)", 3, 10, 4, 15, "reps", "Costas unilaterais."],
          ["Hollow hold (canoa)", 3, 90, 3, 120, "s", "Core."],
        ]],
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
  ],
};

const aquece = ["Aquecimento: caminhada rápida", 1, 5, 1, 5, "min", "Solte tornozelos e quadril."];
const desaquece = ["Desaquecimento: caminhada + alongamento", 1, 5, 1, 8, "min", "Panturrilha, posterior e quadril."];
const coreRun = (p0, p1, f0, f1) => [
  ["Prancha", 3, p0, 3, p1, "s", "Core firme ajuda na postura da corrida."],
  ["Afundo (cada perna)", 3, f0, 3, f1, "reps", "Pernas fortes protegem os joelhos."],
  ["Elevação de panturrilha unilateral (cada perna)", 3, 12, 3, 25, "reps", "Tendão de Aquiles forte."],
];

const run = {
  id: "corrida", nome: "Corrida", icone: "🏃", met: 9,
  resumo: "6 sessões por semana: leves, tiros, ritmo e um longão. Do zero à maratona.",
  phases: [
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
    {
      nome: "Elite", rank: "A", prazo: "1 ano", stages: 20, meta: "Meia maratona: 21 km.",
      tests: [["Correr sem parar", 21, "km"]],
      days: [
        ["Corrida leve", [aquece, ["Corrida leve contínua", 1, 40, 1, 60, "min", "Ritmo de conversa."], desaquece]],
        ["Tiros de 800 m", [aquece, ["800 m forte + 400 m trotando", 5, 800, 8, 800, "m", "Controle o ritmo."], desaquece]],
        ["Regenerativo + core", [["Trote muito leve", 1, 30, 1, 45, "min", "Recuperação."], ...coreRun(90, 120, 16, 24)]],
        ["Ritmo", [aquece, ["Corrida em ritmo de prova", 1, 30, 1, 50, "min", "Ritmo de meia maratona."], desaquece]],
        ["Corrida leve", [aquece, ["Corrida leve contínua", 1, 35, 1, 50, "min", "Solto."], desaquece]],
        ["Longão", [aquece, ["Corrida longa e lenta", 1, 11, 1, 22, "km", "Leve água e algo para comer acima de 15 km."], desaquece]],
      ],
    },
    {
      nome: "Monarca", rank: "S", prazo: "~20 meses", stages: 40, meta: "A maratona: 42 km.",
      tests: [["Correr sem parar", 42, "km"]],
      days: [
        ["Corrida leve", [aquece, ["Corrida leve contínua", 1, 50, 1, 70, "min", "Ritmo de conversa."], desaquece]],
        ["Tiros de 1 km", [aquece, ["1 km forte + 2 min trotando", 5, 1000, 8, 1000, "m", "Ritmo um pouco mais rápido que o de prova."], desaquece]],
        ["Regenerativo + core", [["Trote muito leve", 1, 35, 1, 45, "min", "Recuperação."], ...coreRun(120, 150, 20, 24)]],
        ["Ritmo", [aquece, ["Corrida em ritmo de maratona", 1, 45, 1, 75, "min", "Constante, sem acelerar no fim."], desaquece]],
        ["Corrida leve", [aquece, ["Corrida leve contínua", 1, 45, 1, 60, "min", "Solto."], desaquece]],
        ["Longão", [aquece, ["Corrida longa e lenta", 1, 20, 1, 35, "km", "O longão máximo antes da maratona fica em 32 a 35 km."], desaquece]],
      ],
    },
  ],
};

// ---- Academia ------------------------------------------------------------------------------------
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
const gym = {
  id: "academia", nome: "Academia", icone: "🏋️", met: 5,
  resumo: "6 treinos por semana (Empurrar, Puxar e Pernas, 2× cada), focados no V: ombros largos, dorsal e peito, com progressão de carga.",
  phases: [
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
  ],
};

// Circuito para dias de chuva forte na trilha de corrida
const runIndoor = ["Circuito indoor (chuva)", [
  ["Corrida estacionária", 4, 3, 6, 4, "min", "Joelhos altos, ritmo constante."],
  ["Polichinelos", 4, 30, 5, 60, "reps", "Sem parar."],
  ["Escalador (mountain climber)", 3, 20, 4, 40, "reps", "Quadril baixo."],
  ["Agachamento com salto", 3, 10, 4, 18, "reps", "Aterrisse macio."],
  ["Prancha", 3, 30, 3, 90, "s", "Core."],
]];

export const TRACKS = [
  cal, run, gym,
  { id: "ciclismo", nome: "Ciclismo", icone: "🚴", building: true, resumo: "Pedal com metas de distância e elevação." },
  { id: "natacao", nome: "Natação", icone: "🏊", building: true, resumo: "Técnica e resistência na piscina." },
  { id: "hibrido", nome: "Híbrido", icone: "⚔️", building: true, resumo: "Calistenia + corrida na mesma semana." },
];
export const trackById = id => TRACKS.find(t => t.id === id);

export function progress(trackId = S.track?.id) {
  if (!trackId) return null;
  if (!S.progress[trackId]) S.progress[trackId] = { phase: 0, week: 1, sessions: 0 };
  return S.progress[trackId];
}

export function currentTrack() { return S.track ? trackById(S.track.id) : null; }
export function currentPhase() {
  const t = currentTrack(); if (!t) return null;
  return t.phases[Math.min(progress().phase, t.phases.length - 1)];
}
export const trackFinished = () => { const t = currentTrack(); return !!t && progress().phase >= t.phases.length; };
const concluida = id => (S.progress?.[id]?.phase || 0) >= trackById(id).phases.length;

// ---- várias trilhas ----------------------------------------------------------------------
// S.ativas = trilhas iniciadas. Com uma só, tudo funciona como antes. Com duas ou mais, a missão do dia é uma
// só (qualquer trilha ativa vale) e cada trilha tem fase, etapa, fila, máximos e rank próprios.
// S.track é a trilha "em foco" (a do treino de hoje).
export const ativas = () => {
  if (!S.ativas) S.ativas = S.track ? [S.track.id] : [];
  return S.ativas;
};
export const multi = () => ativas().length > 1;
// Ainda há cobrança de missão: alguma trilha ativa não foi concluída
export const todasConcluidas = () => !ativas().length ? !!S.track && trackFinished() : ativas().every(concluida);

export function setFoco(id) {
  S.track = { id, startDate: progress(id).inicio || S.track?.startDate || today() };
}
// Treino de pernas pesado (para não emendar dois no mesmo par de pernas)
export const pesaPernas = (trackId, titulo = "") => trackId === "corrida" ? /Tiros|Ritmo|Longão/.test(titulo) : /^Pernas/.test(titulo);
function proximoTitulo(id) {
  const t = trackById(id), p = progress(id);
  return t.phases[Math.min(p.phase, t.phases.length - 1)].days[p.nextIdx ?? 0]?.[0] || "";
}
// Trilha sugerida para o dia: a que está há mais tempo sem treino; se ontem foi pernas pesado e a sugerida
// também seria, e outra trilha não, sugere a outra
export function trilhaSugerida(date = today()) {
  const ids = ativas().filter(id => !concluida(id));
  if (!ids.length) return S.track?.id || null;
  const ultimo = id => Object.keys(S.days).filter(d => d < date && S.days[d].workout?.done && S.days[d].workout.trackId === id).sort().pop() || "";
  const ordem = [...ids].sort((a, b) => ultimo(a).localeCompare(ultimo(b)) || (a === S.track?.id ? -1 : b === S.track?.id ? 1 : 0));
  const ontem = S.days[addDays(date, -1)]?.workout;
  if (ontem?.done && pesaPernas(ontem.trackId, ontem.plano?.titulo) && pesaPernas(ordem[0], proximoTitulo(ordem[0]))) {
    const leve = ordem.find(id => !pesaPernas(id, proximoTitulo(id)));
    if (leve) return leve;
  }
  return ordem[0];
}
// Escolhe a trilha em foco do dia (só com 2+ trilhas): a do treino em andamento, a escolhida para o segundo treino,
// a da missão já feita, a escolhida hoje ou a sugerida. forcar = a principal, quando o mínimo semanal dela obriga
// (só para a missão que ainda não começou). Devolve true se mudou.
export function aplicarFoco(date = today(), forcar = null) {
  if (!multi()) return false;
  const antes = S.track?.id, dd = S.days[date], w = dd?.workout, w2 = dd?.treino2;
  let id;
  if (w2?.in && !w2.done) id = w2.trackId;
  else if (w?.in && !w.done) id = w.trackId;
  else if (dd?.foco2 && ativas().includes(dd.foco2) && !w2?.done) id = dd.foco2;
  else if (w?.done && w.trackId) id = w.trackId;
  else if (forcar && ativas().includes(forcar)) id = forcar;
  else if (S.focoDia?.d === date && ativas().includes(S.focoDia.id)) id = S.focoDia.id;
  else id = trilhaSugerida(date);
  if (id && id !== antes) setFoco(id);
  return !!id && id !== antes;
}

// ---- Dungeon de Rank (antes "Teste de Rank") -------------------------------------------------
// Cada rank tem a sua dungeon, com nome próprio, a cor do rank que ela dá e um chefe (COMANDANTES, em sombras.js).
// Internamente segue "test"/"teste" (testStatus, submitTest, testeFeito, S.progress.lastTestTry...): só o nome mudou.
// A etapa final da fase foi concluída: abre a Dungeon de Rank (uma entrada basta).
// Entrada antecipada: a partir da metade das etapas da fase (ex.: etapa 5 de 8), vale pela MÉDIA de 2 entradas
// em dias diferentes (a 2ª de 2 a 7 dias depois da 1ª): separa um dia inspirado do seu nível real.
// Não venceu: nova entrada em 7 dias (o resultado é autodeclarado; evita "chutar até passar").
// Confirmação (2.5): a trilha principal com rank medido acima do reconhecido sobe um degrau por vez: a cada 14 dias
// abre a Dungeon de Rank do degrau seguinte (uma entrada). Enquanto houver degrau, ela vem no lugar da dungeon da fase.
export const DUNGEON_RANK = {
  D: "Pântano Carmesim", C: "Gruta do Devorador", B: "Torre da Asa Negra", A: "Fortaleza das Mil Lâminas", S: "Cidadela do Eclipse",
};
export const nomeDungeonRank = rank => DUNGEON_RANK[rank] || `Dungeon de Rank ${rank}`;
export const TEST_COOLDOWN = 7;
export const JANELA_2A = { de: 2, ate: 7 };
export const earlyFrom = ph => Math.ceil(ph.stages / 2) + 1;
export const CONF_DIAS = 14;
// Degrau de confirmação aberto na trilha principal? { ph (fase cujas provas valem), rank, nextTry }
export function confirmacaoStatus(id = S.track?.id) {
  const p = S.progress?.[id], t = trackById(id);
  if (!p || !t?.phases || id !== principalId() || p.conf == null || p.conf >= p.phase) return null;
  const ph = t.phases[p.conf], next = addDays(p.confDesde || today(), CONF_DIAS);
  return { conf: true, ph, rank: ph.rank, early: false, tentativa: null, nextTry: next > today() ? next : null };
}
export function testStatus() {
  const ph = currentPhase(), p = progress();
  if (!ph || trackFinished()) return null;
  const conf = confirmacaoStatus();
  if (conf) return conf;
  const full = p.week > ph.stages, early = !full && p.week >= earlyFrom(ph);
  if (!full && !early) return null;
  const t1 = early && p.antecipada?.fase === p.phase && daysBetween(p.antecipada.d, today()) <= JANELA_2A.ate ? p.antecipada : null;
  if (t1) {
    const de = addDays(t1.d, JANELA_2A.de);
    return { ph, rank: ph.rank, early, tentativa: 2, t1, de, ate: addDays(t1.d, JANELA_2A.ate), nextTry: de > today() ? de : null };
  }
  const next = p.lastTestTry ? addDays(p.lastTestTry, TEST_COOLDOWN) : null;
  const expirou = early && p.antecipada?.fase === p.phase ? p.antecipada.d : null; // 1ª tentativa vencida
  return { ph, rank: ph.rank, early, tentativa: early ? 1 : null, expirou, nextTry: next && next > today() ? next : null };
}
export const testUnlocked = () => !!testStatus();
// A Dungeon de Rank está aberta agora (dá para entrar hoje)? Devolve o que anunciar, ou null.
// A chave muda quando ela abre (antecipada, confirmação ou no fim da fase), quando a 2ª entrada abre e quando
// reabre depois de 7 dias: o Sistema anuncia cada uma, uma vez.
export function dungeonRankAberta() {
  const st = testStatus(), p = progress();
  if (!st || st.nextTry || !S.track) return null;
  const ph = st.ph, tipo = st.conf ? "confirmacao" : st.tentativa === 2 ? "segunda" : st.early ? "antecipada" : "final";
  const chave = [S.track.id, p.phase, tipo, st.conf ? `${p.conf}:${p.confDesde}` : p.lastTestTry || "", st.t1?.d || ""].join("|");
  return { st, ph, rank: ph.rank, nome: nomeDungeonRank(ph.rank), tipo, reabriu: !st.conf && !!p.lastTestTry && tipo !== "segunda", chave };
}

// ---- Medição de Rank (2.5) ----------------------------------------------------------------------
// A primeira missão de toda trilha nova (como o teste de despertar dos caçadores): as provas de TODOS os ranks da
// trilha, pela média de 2 medições em dias diferentes (a 2ª de 2 a 7 dias depois da 1ª). O rank medido é o maior em
// que todas as provas dele e dos ranks de baixo batem a meta. Ele é provisório: a trilha vai direto para a fase dele,
// mas só vira rank do jogador pela regra da principal (principal.js). Trilha ainda na 1ª fase que nunca mediu também
// pode medir (opcional). p.medicao = { pendente (trilha nova: é a missão padrão), t1: {d, vals}, feito, rank, pulou }.
export function provasMedicao(id = S.track?.id) {
  const t = trackById(id), m = new Map();
  for (const ph of t?.phases || []) for (const [n, meta, un] of ph.tests) {
    const key = testKey(n) || n;
    if (!m.has(key)) m.set(key, { n, un, key, metas: {} });
    m.get(key).metas[ph.rank] = meta;
  }
  return [...m.values()];
}
// Maior rank (índice) em que as provas de todas as fases até ele batem a meta
export function rankMedido(id, vals) {
  let r = 0;
  for (const ph of trackById(id)?.phases || []) {
    if (ph.tests.every(([n, meta]) => (vals[testKey(n) || n] || 0) >= meta) && vOk(ph)) r++; else break;
  }
  return r;
}
// Proporção do V (ombro ÷ cintura), que a Academia pede do rank C em diante: a medida mais recente, de até 14 dias
export const V_DIAS = 14;
export function propV(date = today()) {
  const s = situacao("ombroCintura");
  return s.d ? { v: Math.round(s.v * 100) / 100, d: s.d, fresca: daysBetween(s.d, date) <= V_DIAS } : { falta: s.falta };
}
export const vOk = (ph, date = today()) => { if (!ph?.vMin) return true; const p = propV(date); return !!p.fresca && p.v >= ph.vMin; };
export function medicaoStatus(id = S.track?.id) {
  const p = S.progress?.[id], m = p?.medicao;
  if (!p || m?.feito || !trackById(id)?.phases) return null;
  if (!m?.pendente && (p.phase || 0) > 0) return null; // trilha que já tem rank de verdade não mede
  const t1 = m?.t1 && daysBetween(m.t1.d, today()) <= JANELA_2A.ate ? m.t1 : null;
  const padrao = !!m?.pendente;
  if (t1) {
    const de = addDays(t1.d, JANELA_2A.de);
    return { tentativa: 2, t1, de, ate: addDays(t1.d, JANELA_2A.ate), nextTry: de > today() ? de : null, padrao };
  }
  return { tentativa: 1, expirou: m?.t1?.d || null, padrao };
}
// Já registrou uma medição hoje nesta trilha?
export const medicaoHoje = (id = S.track?.id) => { const m = S.progress?.[id]?.medicao; return !!m && (m.t1?.d === today() || m.feito === today()); };

const lerp = (a, b, k) => a + (b - a) * k;

// Fila de treinos: o próximo é sempre o seguinte ao último CONCLUÍDO nesta trilha, independente do dia
// da semana. Faltou, o mesmo treino fica para o dia seguinte (e é ele que paga a penalidade).
export const DAYS_PER_CYCLE = 6;
export function workoutIndex() {
  const p = progress();
  if (p.nextIdx == null) { // migração: antes o treino era escolhido pelo dia da semana
    const last = Object.keys(S.days).sort().reverse().map(d => S.days[d].workout)
      .find(w => w?.done && w.trackId === S.track?.id && w.plano?.idx != null && !w.indoor);
    p.nextIdx = last ? (last.plano.idx + 1) % DAYS_PER_CYCLE : 0;
  }
  return p.nextIdx;
}
// Chamado ao concluir um treino: avança a fila da trilha do treino
export function advanceQueue(w) {
  if (!w.trackId || !S.progress?.[w.trackId] || w.plano?.idx == null) return;
  progress(w.trackId).nextIdx = (w.plano.idx + 1) % DAYS_PER_CYCLE;
}

// Semana leve: a cada 4 etapas, menos na última etapa da fase (véspera do teste)
export const isDeload = (stage, stages) => stage % DELOAD_EVERY === 0 && stage < stages;

// Carga de um exercício na etapa: o volume total cresce de forma contínua; as séries sobem
// no meio do caminho e as reps se redistribuem, sem salto de volume.
export function prescribe([s0, r0, s1, r1], k, leve) {
  const series = Math.round(lerp(s0, s1, k));
  const volume = lerp(s0 * r0, s1 * r1, k) * (leve ? DELOAD_FACTOR : 1);
  const v = volume / series;
  return { series, alvo: Math.max(1, Math.round(v)) };
}

// ---- máximos do jogador (Teste de Avaliação) e treino calibrado --------------------------
// Cada prova dos Dungeons de Rank tem uma chave; o jogador registra o seu máximo em cada uma.
export const TEST_KEY = {
  "Flexões seguidas": "flexoes", "Mergulhos nas paralelas seguidos": "mergulhos", "Remadas australianas seguidas": "remadas",
  "Barras fixas seguidas": "barra", "Agachamentos seguidos": "agachamentos", "Abdominais supra seguidos": "abdominais",
  "Elevações de joelhos nas paralelas": "joelhos", "Elevações de pernas retas nas paralelas": "pernasRetas", "Prancha": "prancha",
  "L-sit nas paralelas": "lsit", "Agachamentos pistola (cada perna)": "pistola", "Flexões com um braço (cada lado)": "umBraco",
  "Correr sem parar": "corrida",
  "Supino reto": "supino", "Agachamento livre": "agachamentoBarra", "Levantamento terra": "terra", "Desenvolvimento em pé": "desenvolvimento",
  "Remada curvada": "remadaBarra",
};
// Exercício do treino → prova que mede o mesmo movimento (só estes são calibrados)
export const EX_KEY = {
  "Flexão de braço": "flexoes", "Série longa de flexões": "flexoes",
  "Mergulho nas paralelas": "mergulhos", "Série longa de mergulhos": "mergulhos",
  "Remada australiana nas paralelas": "remadas", "Remada australiana": "remadas", "Série longa de remadas australianas": "remadas",
  "Barra fixa": "barra", "Série longa de barras": "barra",
  "Agachamento": "agachamentos", "Série longa de agachamentos": "agachamentos",
  "Abdominal supra": "abdominais", "Série longa de abdominais supra": "abdominais",
  "Elevação de joelhos nas paralelas": "joelhos", "Elevação de pernas retas nas paralelas": "pernasRetas",
  "Prancha": "prancha", "L-sit nas paralelas": "lsit", "Agachamento pistola (cada perna)": "pistola",
  "Flexão com um braço (cada lado)": "umBraco",
};
export const testKey = nome => TEST_KEY[nome] || null;
// Corpo de feito retido (2.5): só a principal dá corpos de feitos. Se o feito é de uma trilha secundária ativa e a
// principal não tem esse exercício, devolve a secundária (o corpo fica retido nela); senão null (vai para o Exército).
export function trilhaRetem(tem) {
  const pri = principalId(), donos = ativas().filter(tem);
  return !donos.length || donos.includes(pri) ? null : donos[0];
}
const chavesProva = {};
export const temProva = (id, key) => (chavesProva[id] ||= new Set((trackById(id)?.phases || []).flatMap(ph => ph.tests.map(([n]) => testKey(n))))).has(key);
export const pr = key => S.pr?.[key]?.v ?? null;
// Grava o máximo de uma prova. Se superar o melhor histórico (e já havia um), é RECORDE: devolve o recorde.
// origem ("teste" ou "avaliacao") guarda o resultado no histórico de provas, que soma nos Contadores; corrigir a
// mesma prova no mesmo dia substitui.
// Academia (extra = { kg, serie }): v é o máximo estimado ÷ peso do corpo; o recorde é pelo máximo estimado em kg (a
// razão também sobe só de emagrecer).
export function setPR(key, v, date = today(), origem = null, extra = null) {
  if (!key || !(v > 0)) return null;
  S.pr ||= {};
  const kg = extra?.kg > 0 ? extra.kg : null;
  if (origem) {
    const l = (S.provas ||= []), i = l.findIndex(x => x.d === date && x.key === key && x.o === origem), e = { d: date, key, v, o: origem, ...(kg ? { kg } : {}) };
    if (i >= 0) l[i] = e; else l.push(e);
  }
  const old = S.pr[key];
  S.pr[key] = { v, d: date, best: Math.max(v, old?.best ?? 0), ...(kg ? { kg, serie: extra.serie, bestKg: Math.max(kg, old?.bestKg ?? 0) } : {}) };
  const nome = (Object.keys(TEST_KEY).find(n => TEST_KEY[n] === key) || key).replace(/ seguid[oa]s$/, "");
  if (kg) return old?.bestKg != null && kg > old.bestKg
    ? registrarRecorde(key, `${nome} (máximo estimado, kg)`, Math.round(old.bestKg), Math.round(kg), trilhaRetem(id => temProva(id, key))) : null;
  if (old?.best != null && v > old.best) return registrarRecorde(key, nome, old.best, v, trilhaRetem(id => temProva(id, key)));
  return null;
}

// Séries normais: de ~70% a ~85% do seu máximo ao longo da fase. Série longa (sem parar): de ~90% a ~115%.
// O valor da tabela continua sendo o mínimo: a calibragem só aumenta.
export const CALIB = { serie: [0.7, 0.85], longa: [0.9, 1.15] };
function calibrate(it, k, leve) {
  const key = EX_KEY[it.nome], v = key && pr(key);
  if (!v) return it;
  const [a, b] = it.series === 1 ? CALIB.longa : CALIB.serie;
  const pct = lerp(a, b, k);
  const alvo = Math.max(1, Math.round(v * pct * (leve ? DELOAD_FACTOR : 1)));
  return alvo > it.alvo ? { ...it, alvo, calib: { v, pct: Math.round(pct * 100) } } : it;
}

// ---- Sem aparelhos (viagem ou chuva) ----------------------------------------------------------
// Troca o que precisa de barra, paralela ou banco por um exercício no chão ou com a mochila carregada, que trabalha os
// mesmos músculos. As séries ficam iguais; o alvo multiplica onde o substituto é mais fácil (deitado em vez de
// pendurado, prancha oca no lugar do L-sit). Cadeira e mesa ficam de fora: com o peso do corpo em cima, podem quebrar.
// A Dungeon de Rank e a Avaliação continuam pedindo o exercício de verdade.
const MOCHILA = "Encha a mochila (água, roupa, coturno). Tronco inclinado à frente, costas retas, puxe até a barriga e desça devagar.";
const S_DIAMANTE = ["Flexão diamante", 1, "Mãos juntas embaixo do peito, cotovelos rentes ao corpo: o foco vai para o tríceps."];
const S_JOELHOS = ["Elevação de joelhos deitado", 1.5, "De barriga para cima, mãos ao lado do corpo: traga os joelhos ao peito tirando o quadril do chão e desça devagar."];
const S_PERNAS = ["Elevação de pernas retas deitado", 1.5, "De barriga para cima, pernas esticadas: suba até 90° e desça devagar, sem encostar os pés no chão."];
const S_OCA = ["Prancha oca", 2, "Deitado de barriga para cima, lombar colada no chão, braços e pernas estendidos e fora do chão."];
const S_REMADA = ["Remada curvada com a mochila", 1.5, MOCHILA];
export const SEM_APARELHO = {
  "Mergulho nas paralelas": S_DIAMANTE, "Série longa de mergulhos": ["Série longa de flexões diamante", 1, S_DIAMANTE[2]],
  "Elevação de joelhos nas paralelas": S_JOELHOS, "Elevação de joelhos na barra": S_JOELHOS,
  "Elevação de pernas retas nas paralelas": S_PERNAS, "Elevação de pernas retas na barra": S_PERNAS,
  "L-sit nas paralelas": S_OCA, "L-sit nas paralelas (comece com joelhos dobrados)": ["Prancha oca (joelhos dobrados se precisar)", 2, S_OCA[2]],
  "Tuck front lever na barra": S_OCA, "Skin the cat na barra": ["Abdominal canivete", 1, "Deitado, suba braços e pernas ao mesmo tempo e toque as mãos nos pés."],
  "Remada australiana nas paralelas": S_REMADA, "Remada australiana": S_REMADA, "Remada australiana pegada supinada": S_REMADA,
  "Remada australiana pegada aberta, pés no banco": S_REMADA, "Remada australiana com os pés no banco": S_REMADA,
  "Remada australiana com pausa de 2 s": ["Remada com a mochila, pausa de 2 s em cima", 1.5, MOCHILA], "Remada com pausa de 2 s no topo": ["Remada com a mochila, pausa de 2 s em cima", 1.5, MOCHILA],
  "Série longa de remadas australianas": ["Série longa de remadas com a mochila", 1.5, MOCHILA],
  "Remada australiana arqueiro (cada lado)": ["Remada com a mochila com um braço (cada lado)", 1.5, MOCHILA],
  "Barra fixa": ["Remada curvada com a mochila pesada", 2, MOCHILA], "Barra supinada (chin-up)": ["Remada com a mochila, pegada supinada", 2, MOCHILA],
  "Barra com pausa de 2 s no topo": ["Remada com a mochila, pausa de 2 s em cima", 2, MOCHILA], "Barra negativa (desça em 5 s)": ["Remada com a mochila, descida em 5 s", 2, MOCHILA],
  "Barra arqueiro (cada lado)": ["Remada com a mochila com um braço (cada lado)", 2, MOCHILA], "Série longa de barras": ["Série longa de remadas com a mochila", 2, MOCHILA],
  "Suspensão na barra": ["Superman com pausa", 1, "Deitado de bruços, braços e pernas estendidos e fora do chão, olhando para o chão."],
  "Encolhimento escapular na barra": ["Superman apertando as escápulas", 1.5, "De bruços, braços à frente: puxe os cotovelos para trás apertando as escápulas, segure 1 s."],
  "Flexão pike com os pés no banco": ["Flexão pike", 1.3, "Quadril bem alto, cabeça desce entre as mãos."],
  "Flexão diamante com os pés no banco": ["Flexão diamante", 1.3, S_DIAMANTE[2]],
  "Flexão com os pés no banco": ["Flexão de braço, descida em 3 s", 1, "Desça contando 3 s, suba normal."],
  "Flexão com as mãos no banco": ["Flexão de braço", 0.8, "No chão é mais difícil que com as mãos no banco: se precisar, apoie os joelhos nas últimas."],
  "Agachamento búlgaro no banco (cada perna)": ["Afundo para trás (cada perna)", 1.3, "Passo longo para trás, joelho de trás quase no chão, tronco reto."],
  "Subida no banco (cada perna)": ["Afundo para trás (cada perna)", 1, "Ou suba num degrau de escada."],
  "Ponte de glúteo unilateral, pé no banco": ["Ponte de glúteo unilateral", 1.3, "Pé no chão, a outra perna esticada; suba o quadril e aperte o glúteo."],
};
export const precisaAparelho = it => !!SEM_APARELHO[it.nome];
export function semAparelhos(plano) {
  return { ...plano, semAparelhos: true, itens: plano.itens.map(it => {
    const s = SEM_APARELHO[it.nome]; if (!s) return it;
    const [nome, x, dica] = s, alvo = it.un === "km" ? it.alvo : Math.max(1, Math.round(it.alvo * x));
    return { ...it, nome, alvo, dica, orig: it.nome, calib: undefined };
  }) };
}

// Treino prescrito para a data, na etapa atual. { titulo, itens: [{nome, series, alvo, un, dica}] }
// No dia marcado "sem aparelhos" (viagem ou chuva), os exercícios de barra, paralela e banco vêm trocados.
export function workoutFor(date, indoor = false) {
  const plano = workoutBase(date, indoor);
  return plano && S.days[date]?.semAparelhos ? semAparelhos(plano) : plano;
}
function workoutBase(date, indoor = false) {
  const t = currentTrack(), ph = currentPhase(); if (!t || !ph) return null;
  const p = progress();
  const stage = Math.min(p.week, ph.stages);
  const k = ph.stages > 1 ? (stage - 1) / (ph.stages - 1) : 1;
  const leve = isDeload(stage, ph.stages);
  const idx = workoutIndex();
  const [titulo, exs] = indoor && t.id === "corrida" ? runIndoor : ph.days[idx];
  return {
    idx, titulo, stage, stages: ph.stages, leve,
    itens: exs.map(([nome, s0, r0, s1, r1, un, dica, extra]) => ({
      nome, ...(un === "km" || un === "m" && s0 === 1 ? { series: 1, alvo: Math.round(lerp(r0, r1, k) * (leve ? DELOAD_FACTOR : 1) * 10) / 10 }
        : un === "m" ? { series: Math.round(lerp(s0, s1, k) * (leve ? DELOAD_FACTOR : 1)) || 1, alvo: r0 }
        : prescribe([s0, r0, s1, r1], k, leve)), un, dica, ...(extra || {}), // extra: carga, inc, halter, prova (academia)
    })).map(it => t.id === "calistenia" ? calibrate(it, k, leve) : it),
  };
}

// "x" (academia): máximo estimado ÷ peso do corpo
export const unitLabel = (v, un) => un === "reps" ? `${v} reps` : un === "x" ? `${typeof v === "number" ? v.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) : v}× o peso` : `${v} ${un}`;
