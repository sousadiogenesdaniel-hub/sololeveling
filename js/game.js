// Regras do Sistema: XP, nível, rank, Ouro, fechamento dos dias, Zona de Penalidade.
import { diaCompleto } from "./condicao.js";
import { S, day, save, meu } from "./store.js";
import { today, addDays, weekday, daysBetween, fmt, fmtDate, parseDay } from "./util.js";
import { progress, currentPhase, currentTrack, earlyFrom, advanceQueue, SESSIONS_PER_STAGE, DELOAD_EVERY, ETAPA_ALVO, trackById, temTag, combinada, linhaCorrida } from "./tracks.js";
import { RANK_ORDER, rankJogadorIdx } from "./rank.js";
import { K, escudoDaFalta } from "./classes.js";
import { fecharSaber } from "./saber.js";
export { RANK_ORDER };

export const R = {
  treinoXp: 100, treinoOuro: 100,      // treino do dia concluído
  completoXp: 20,                      // todas as séries marcadas
  medidasXp: 5,                        // peso + abdômen do dia
  condicaoXp: 5,                       // Condição de um dia registrada inteira (até o dia seguinte)
  semanalXp: 15,                       // cada uma das 2 medições da semana (3.0; antes, uma só de 30)
  kcalXp: 20,                          // fechou o dia dentro da meta de calorias
  streakOuro: 50,                      // a cada 7 treinos seguidos
  faltaXp: -150, faltaOuro: -50,       // não treinou
  faltaHp: -25,                        // e tira a energia da classe (HP, Vínculo, Sigilo, Firmeza ou Mana)
  corrosaoXp: -30,                     // por dia com dívida não comprovada
  testeXp: 500, testeOuro: 300,        // venceu a Dungeon de Rank (e cada chefe de rank pulado na Medição)
  // dieta (avaliada no fechamento do dia, não entra na Zona de Penalidade)
  dietaTolerancia: 100,                // kcal acima da meta sem punição (erro de registro)
  dietaPor100: 10,                     // −XP e −Ouro a cada 100 kcal acima da meta
  dietaXpMax: 150, dietaOuroMax: 100,  // limite por dia
  saberXp: 5, saberOuro: 10,           // Salão do Saber: leitura e Anki do dia feitos
  saberFaltaXp: -10, saberFaltaOuro: -20, // dia de estudo sem os dois
  cotaPorOuro: 2,                      // compra na Loja libera 2 kcal por Ouro gasto naquele dia
};

// ---- nível e rank ------------------------------------------------------------------
// Duas medidas separadas:
// - NÍVEL = constância. Vem do XP. Começa rápido (~1 nível por missão na 1ª semana) e desacelera: cada nível
//   pede 16 XP a mais que o anterior. Jogando perfeito (~1.030 XP/semana): nível ~8 na 1ª semana, ~29 em 2 meses,
//   ~77 em 1 ano e 100 em ~20 meses. Não tem teto.
// - RANK = o que o seu corpo faz. Vem da Dungeon de Rank: venceu, sobe na hora, em qualquer nível.
//   Cada trilha tem o seu rank (fases concluídas); o rank do jogador é o da trilha PRINCIPAL (rank.js).
export const xpToReach = L => 100 * (L - 1) + 8 * (L - 1) * (L - 2);
const xpToReachV1 = L => 150 * (L - 1) + 17 * (L - 1) * (L - 2); // curva antiga (68 níveis até o S), para a migração
// Dungeons de Rank necessários para cada rank (fases concluídas numa trilha): um teste por rank
export const RANK_TESTS = { E: 0, D: 1, C: 2, B: 3, A: 4, S: 5 };

// Rank de uma trilha: fases concluídas nela (testes já passados continuam valendo mesmo se a trilha for encerrada)
export const rankDe = id => RANK_ORDER[Math.min(5, S.progress?.[id]?.phase || 0)];
// Rank do jogador: a fase da trilha
export const testsPassed = () => rankJogadorIdx();

function nivelDe(xp, curva = xpToReach) {
  let L = 1;
  while (curva(L + 1) <= xp) L++;
  return L;
}
export function levelInfo(xp = S.game.xp) {
  const L = nivelDe(xp), base = xpToReach(L), next = xpToReach(L + 1);
  return { level: L, into: xp - base, need: next - base, pct: (xp - base) / (next - base) * 100, rank: RANK_ORDER[testsPassed()] };
}

// O que falta para o próximo rank: só a Dungeon de Rank
export function nextRank(li = levelInfo()) {
  const r = RANK_ORDER[RANK_ORDER.indexOf(li.rank) + 1];
  return r ? { rank: r, teste: true } : null;
}

// Migração para a curva de 100 níveis (uma vez): o XP fica igual, só o nível é recalculado
export function migrarCurva() {
  const g = S.game;
  if ((g.curva || 1) >= 2) return null;
  g.curva = 2;
  if (!g.xp) return null; // jogador novo: nada a avisar
  const de = nivelDe(g.xp, xpToReachV1), para = nivelDe(g.xp);
  return { levelFrom: de, levelTo: para, levelUp: para > de ? para : null, rankFrom: levelInfo().rank };
}

export { changes as mudancas };
function changes(a, b) {
  const ia = RANK_ORDER.indexOf(a.rank), ib = RANK_ORDER.indexOf(b.rank);
  return { levelUp: b.level > a.level ? b.level : null, levelDown: b.level < a.level ? b.level : null,
    rankUp: ib > ia ? b.rank : null, rankDown: ib < ia ? b.rank : null,
    levelFrom: a.level, levelTo: b.level, rankFrom: a.rank };
}

export function grant(xp, gold, motivo, date = today()) {
  const g = S.game;
  const before = levelInfo();
  g.xp = Math.max(0, g.xp + xp);
  g.gold = Math.max(0, g.gold + gold);
  g.log.push({ d: date, xp, gold, motivo });
  if (g.log.length > 400) g.log.splice(0, g.log.length - 400);
  return { xp, gold, motivo, ...changes(before, levelInfo()) };
}

// ---- nutrição ------------------------------------------------------------------------
// Dia em modo viagem (ativado na Missão; o dia em que você volta já é normal). Na viagem a comida não começa com a
// dieta padrão: o dia começa vazio e você anota o que comer (rancho, restaurante). As medidas são só com a fita.
export const emViagemDia = (d = today()) => (!!S.viagem && d >= S.viagem.inicio) || (S.viagens || []).some(v => d >= v.inicio && d < v.fim);
// Início da viagem em que o dia cai (null fora de viagem)
export const inicioViagem = (d = today()) => S.viagem && d >= S.viagem.inicio ? S.viagem.inicio
  : (S.viagens || []).find(v => d >= v.inicio && d < v.fim)?.inicio || null;
const refeicoesVazias = () => S.diet.meals.map(m => ({ ...m, itens: [] }));
export function mealsOf(date = today()) { return S.days[date]?.meals || (emViagemDia(date) ? refeicoesVazias() : S.diet.meals); }
export function totals(meals) {
  const t = { kcal: 0, p: 0, c: 0, gord: 0 };
  for (const m of meals) for (const i of m.itens) { t.kcal += i.kcal; t.p += i.p; t.c += i.c; t.gord += i.gord; }
  return t;
}
export function weightOn(date = today()) {
  const ds = Object.keys(S.days).filter(d => d <= date && S.days[d].peso).sort();
  return ds.length ? S.days[ds[ds.length - 1]].peso : S.profile?.pesoInicial ?? 70;
}
export function age(date = today()) {
  if (!S.profile?.nasc) return 30;
  return Math.floor(daysBetween(S.profile.nasc, date) / 365.25);
}
export function tmb(date = today()) { // Mifflin-St Jeor
  const p = S.profile; if (!p) return 1700;
  const base = 10 * weightOn(date) + 6.25 * (p.altura || 170) - 5 * age(date);
  return Math.round(base + (p.sexo === "feminino" ? -161 : 5));
}
// Gasto do dia = repouso × 1,2 + a soma de tudo o que você fez (sem contar o repouso duas vezes): missão, atividades
// extras, Dungeon de Campo, as outras dungeons e os impulsos vencidos.
// As atividades da Dungeon de Campo ficam na lista do dia (campo: true), mas não são atividades extras: não contam
// para as faixas de 250, 500 e 700 kcal (campo: false tira elas da soma).
export const extrasKcal = (date, { campo = true } = {}) => (S.days[date]?.extras || []).filter(e => campo || !e.campo).reduce((n, e) => n + e.kcal, 0);
// Calorias que contam para as faixas de XP das atividades extras: a rastreada pelo GPS conta inteira, a registrada à
// mão conta metade (o gasto do dia usa sempre o valor inteiro). O percurso da Dungeon de Campo fica de fora.
// O segundo treino do dia (2.5) conta inteiro: tem ponto de entrada e saída.
export const kcalTreino2 = date => S.days[date]?.treino2?.done ? S.days[date].treino2.kcal || 0 : 0;
export const kcalFaixas = date => Math.round((S.days[date]?.extras || []).filter(e => !e.campo).reduce((n, e) => n + e.kcal * (e.gps ? 1 : 0.5), 0) + kcalTreino2(date));
const gastosKcal = date => Object.values(S.days[date]?.gastos || {}).reduce((n, v) => n + v, 0);
export function spent(date = today()) {
  return Math.round(tmb(date) * 1.2 + (S.days[date]?.workout?.kcal || 0) + kcalTreino2(date) + extrasKcal(date) + gastosKcal(date));
}
// As partes do gasto do dia (para mostrar de onde veio)
export function gastoPartes(date = today()) {
  const g = S.days[date]?.gastos || {}, todas = extrasKcal(date), extras = extrasKcal(date, { campo: false });
  return { repouso: Math.round(tmb(date) * 1.2), missao: S.days[date]?.workout?.kcal || 0, extras: extras + kcalTreino2(date), campo: todas - extras,
    dungeons: g.dungeon || 0, impulsos: g.impulso || 0 };
}
// Esforço sem distância (dungeons de calistenia, impulsos): MET 8 = calistenia vigorosa; até 2 h por vez
export const kcalEsforco = (date, min, met = 8) => Math.round((met - 1) * (tmb(date) / 24) * (Math.min(Math.max(0, min), 120) / 60));
export function somarGasto(date, tipo, kcal) {
  if (!(kcal > 0)) return;
  const g = (day(date).gastos ||= {});
  g[tipo] = (g[tipo] || 0) + kcal;
}
// ---- Gasto do treino ---------------------------------------------------------------------------
// Pelo que o treino pede e você marcou, não pelo tempo entre a entrada e a saída. Cada exercício tem um MET e um
// tempo: o alvo em minutos, a distância no ritmo da fase (corrida) ou as repetições × 3 s (5 s nas lentas, com pausa
// ou negativas; "cada perna/lado" conta 2×). Série abaixo do alvo vale 70%; desmarcada, nada. O resto do tempo no
// local (descanso entre séries, ir e voltar) conta como esforço leve (MET 2). Se os exercícios marcados passarem do
// tempo da sessão, eles encolhem para caber nela. Sessões sem séries (Avaliação, Dungeon de Rank, Medição) usam um
// MET médio para a sessão toda. MET corrigido pelo repouso: (MET − 1) × repouso por hora × horas (o 1 é o repouso,
// que já está no gasto do dia). METs do Compendium of Physical Activities; na distância, pela equação do ACSM.
const MET_LEVE = 2, metModo = id => temTag("corrida", id) ? (combinada(id) ? 5 : 6) : temTag("academia", id) ? 5 : 4, MET_INDOOR = 5, MET_FORCA = 8, MET_ISO = 4;
const RITMO = { leve: [8, 7, 6.5, 6, 5.75], forte: [6, 5.5, 5, 4.6, 4.3] }; // min/km por fase (D, C, B, A, S)
const metCorrida = minKm => (0.2 * 1000 / minKm + 3.5) / 3.5; // ACSM: VO2 = 0,2 × m/min + 3,5 (ml/kg/min)
const MET_MIN = [ // exercícios em minutos: vale o primeiro que casar
  [/Prancha|Suspensão|Hollow|L-sit|lever|flag|parada de mão/i, MET_ISO], [/^Aquecimento|^Caminhada rápida/i, 4.3], [/^Desaquecimento/i, 3], [/caminhada$/i, 4.5], [/Trote/i, 6],
  [/leve contínua/i, 7], [/moderado-forte/i, 9], [/moderado/i, 8.3], [/maratona/i, 9.8], [/prova/i, 10.5], [/estacionária/i, 8],
];
// [minutos, MET] de UMA série do exercício
export function partesItem(it, fase = 0) {
  const n = it.nome, lv = RITMO.leve[fase] ?? 8, ft = RITMO.forte[fase] ?? 6;
  let m = n.match(/^Tiro de (\d+) min \+ (\d+) min (caminhando|trotando)/i);
  if (m) return [[+m[1], 10], [+m[2], /caminhando/i.test(m[3]) ? 3.5 : 6]];
  m = n.match(/^(\d+) (m|km) forte \+ (\d+) (m|min) (trotando|caminhando)/i);
  if (m) { const km = +m[1] * (m[2] === "km" ? 1 : 0.001); return [[km * ft, metCorrida(ft)], [m[4] === "min" ? +m[3] : +m[3] / 1000 * (/caminhando/i.test(m[5]) ? 11 : lv), /caminhando/i.test(m[5]) ? 3.5 : 6]]; }
  if (it.un === "min") return [[it.alvo, (MET_MIN.find(([re]) => re.test(n)) || [0, 6])[1]]];
  if (it.un === "km" || it.un === "m") { const r = /longa e lenta/i.test(n) ? lv + 0.5 : /último terço/i.test(n) ? lv + 0.1 : /ritmo/i.test(n) ? ft + 0.2 : lv; return [[it.alvo * (it.un === "m" ? 0.001 : 1) * r, metCorrida(r)]]; }
  const lados = /cada (perna|lado)/i.test(n) ? 2 : 1;
  if (it.un === "s") return [[it.alvo * lados / 60, MET_ISO]];
  const seg = /pausa|negativa|lento|só a descida/i.test(n) ? 5 : /polichinelo|escalador/i.test(n) ? 1 : 3;
  return [[it.alvo * lados * seg / 60, MET_FORCA]];
}
// Duração estimada de um treino: o tempo dos exercícios mais o descanso entre as séries (75 s; 3 min nos levantamentos
// pesados, de até 6 reps com carga). Em minutos: { forca, corrida }.
export function duracaoPlano(plan, fase = 0) {
  const r = { forca: 0, corrida: 0 };
  for (const it of plan.itens) {
    const min = partesItem(it, fase).reduce((n, [m]) => n + m, 0) * it.series, corre = ["min", "km", "m"].includes(it.un);
    r[corre ? "corrida" : "forca"] += min + (corre ? 0 : it.series * (it.carga && it.alvo <= 6 ? 3 : 1.25));
  }
  return { forca: Math.round(r.forca), corrida: Math.round(r.corrida) };
}
// Até 2 h por sessão (esquecer o ponto de saída não vira gasto), a não ser que o próprio treino peça mais: um longão,
// ou a Dungeon de Rank de corrida, até 4 h.
// Minutos da corrida da missão feitos depois do ponto de saída (a corrida completada mais tarde, no mesmo dia)
export function minDepois(date, w) {
  const fim = w === S.days[date]?.workout && w.done ? w.rota?.fim ?? w.out?.t : null; if (!fim) return 0;
  return Math.round((S.days[date].extras || []).filter(e => e.missao && e.dados?.tempo).reduce((n, e) => {
    const ini = e.gps?.ini ?? (e.salvo ? e.salvo - e.dados.tempo * 60000 : 0);
    return n + (ini ? Math.min(e.dados.tempo, Math.max(0, (ini - fim) / 60000 + e.dados.tempo)) : 0);
  }, 0));
}
export function kcalSessao(date, w, { semMarcasTudo = false } = {}) {
  const longa = !w.plano?.itens?.length && temTag("corrida", w.trackId || S.track?.id) ? 240 : 120;
  const durMin = Math.max(0, w.durMin || 0) + minDepois(date, w);
  let dur = Math.min(durMin, longa);
  const hora = tmb(date) / 24, k = (met, min) => (met - 1) * hora * min / 60;
  const itens = w.plano?.itens || [], tid = w.trackId || S.track?.id;
  if (!itens.length) return Math.round(k(w.indoor ? MET_INDOOR : metModo(tid), dur));
  const fase = w.fase ?? S.progress?.[tid]?.phase ?? 0, partes = [];
  const tudo = semMarcasTudo && !Object.values(w.sets || {}).flat().some(Boolean); // antigos sem marcas: o plano inteiro
  // corrida da missão medida pelo GPS: vale o tempo e o ritmo dela, no lugar da estimativa da linha. Linha no alvo com o GPS
  // cobrindo só um pedaço (ou só a ida e a volta, num dia de tiros): o resto entra pela estimativa
  const gps = (S.days[date]?.extras || []).filter(e => e.missao && e.dados?.tempo && e.met), corre = gps.length ? linhaCorrida(w)?.i : null;
  if (corre != null) for (const e of gps) partes.push([e.dados.tempo, e.met]);
  itens.forEach((it, e) => {
    const marcas = tudo ? Array(it.series).fill(true) : w.sets?.[e] || [];
    let feito = 0; for (let i = 0; i < it.series; i++) feito += marcas[i] === true ? 1 : marcas[i] === "low" ? 0.7 : 0;
    if (e === corre) {
      if (it.un === "m") { if (gps.some(x => !["ida", "volta"].includes(x.gps?.trecho))) return; }
      else {
        const medido = gps.reduce((n, x) => n + (it.un === "km" ? x.dados.dist || x.gps?.km || 0 : x.dados.tempo), 0);
        feito = marcas.includes("low") ? 0 : feito - medido / it.alvo;
        if (feito < .1) return;
      }
    }
    if (feito) for (const [min, met] of partesItem(it, fase)) partes.push([min * feito, met]);
  });
  const ativo = partes.reduce((n, [m]) => n + m, 0);
  dur = Math.min(durMin, Math.max(120, ativo + 45));
  const f = ativo > dur ? dur / ativo : 1;
  return Math.round(partes.reduce((n, [m, met]) => n + k(met, m * f), 0) + k(MET_LEVE, Math.max(0, dur - ativo)));
}
// Parte de força de uma dungeon: os itens marcados como feitos, como na missão (reps × 3 s com MET 8, segundos com
// MET 4; a rodada do circuito soma o que pede), mais até 30 min do resto do tempo lá dentro como esforço leve (MET 2).
export function kcalForca(date, itens = [], feitos = [], minutos = 0) {
  const hora = tmb(date) / 24, k = (met, min) => (met - 1) * hora * min / 60, partes = [];
  itens.forEach((it, i) => {
    if (!feitos[i] || it.corre) return; // a corrida entra pelo GPS
    if (it.partes) return it.partes.forEach(x => partes.push(...partesItem({ ...x, series: 1 })));
    if (it.un === "rodada") for (const seg of it.nome.replace(/^Rodada \d+: /, "").split(" · ")) {
      const m = seg.match(/^(\d+) (s )?/); if (!m) continue;
      partes.push(m[2] ? [+m[1] / 60, MET_ISO] : [+m[1] * 3 / 60, MET_FORCA]);
    } else if (it.un === "reps" || it.un === "s") partes.push(...partesItem({ ...it, series: 1 }));
  });
  const dur = Math.min(Math.max(0, minutos), 120), ativo = partes.reduce((n, [m]) => n + m, 0), f = ativo > dur ? dur / ativo : 1;
  return Math.round(partes.reduce((n, [m, met]) => n + k(met, m * f), 0) + k(MET_LEVE, Math.min(30, Math.max(0, dur - ativo))));
}
// Caminhada, corrida e trilha com distância: equações do ACSM pela velocidade média (m/min). Na corrida, média abaixo
// de 8 km/h é corrida com caminhada no meio: o tempo se divide entre correr a 8 km/h e caminhar a 5 km/h (o que dá a
// mesma média), e cada parte paga o seu custo (correr custa o dobro de caminhar a mesma distância).
export const V_CORRE = 134, V_ANDA = 83;
export function metPercurso(tipo, v, grade = 0) {
  const corre = u => 0.2 * u + 0.9 * u * grade, anda = u => 0.1 * u + 1.8 * u * grade;
  let vo2, correndo;
  if (v > V_CORRE) { vo2 = corre(v); correndo = 1; }
  else if (tipo !== "corrida" || v <= V_ANDA) { vo2 = anda(v); correndo = 0; }
  else { correndo = (v - V_ANDA) / (V_CORRE - V_ANDA); vo2 = correndo * corre(V_CORRE) + (1 - correndo) * anda(V_ANDA); }
  return { met: (vo2 + 3.5) / 3.5 * (tipo === "trilha" ? 1.15 : 1), correndo };
}
// Estimativa de uma sessão típica (meta automática, antes do primeiro treino): MET médio de 4,5
export const workoutKcal = (date, durMin) => Math.round(3.5 * (tmb(date) / 24) * (Math.min(durMin, 120) / 60));
// Até a 2.5.1 o gasto era o MET da trilha × o tempo todo entre a entrada e a saída: recalcula os treinos antigos
// e a corrida das atividades extras usava a equação da corrida mesmo com caminhada no meio: recalcula as antigas
export function migrarKcal() {
  if (S.kcalV >= 3) return false;
  for (const [d, dd] of Object.entries(S.days || {})) {
    if (!(S.kcalV >= 2)) for (const w of [dd.workout, dd.treino2]) if (w?.done && w.durMin != null) w.kcal = kcalSessao(d, w, { semMarcasTudo: true });
    for (const e of dd.extras || []) {
      const { dist, tempo, elev } = e.dados || {};
      if (e.tipo !== "corrida" || !(dist > 0) || !(tempo > 0)) continue;
      const { met } = metPercurso("corrida", dist * 1000 / tempo, Math.min(0.3, (elev || 0) / (dist * 1000)));
      e.kcal = Math.max(0, Math.round((met - 1) * tmb(d) / 24 * tempo / 60)); e.met = Math.round(met * 10) / 10;
    }
  }
  S.kcalV = 3;
  return true;
}

// ---- Condição ------------------------------------------------------------------------------
// Um dia registrado inteiro (sono, celular na cama, energia e os campos seus marcados como "todo dia") vale +5 XP, uma vez
// por dia, se registrado até o dia seguinte. O XP não depende das respostas nem do número de campos: é pelo hábito.
export const condicaoPendente = d => !!S.profile && d >= (S.profile.criado || d) && !S.days[d]?.condXp && !diaCompleto(S.days[d]?.cond, d);
export function premiarCondicao(d) {
  const rec = S.days[d], t = today();
  if (!rec || rec.condXp || !diaCompleto(rec.cond, d) || d > t || d < addDays(t, -1)) return null;
  rec.condXp = true;
  return grant(R.condicaoXp, 0, `Condição de ${d === t ? "hoje" : "ontem"} registrada`, t);
}

// ---- medidas semanais: dois dias fixos da semana (3.0) ------------------------------------------
// S.profile.diasMedidas = [dia, dia] (null = sem esse dia), escolhidos em Medidas → Semanais. Antes de escolher, valem o
// dia de descanso (sem o inchaço do treino nos músculos) e 3 dias depois. O dia único da 2.x vira o primeiro dos dois.
export const MEDICOES = { porSemana: 2, intervalo: 2 }; // no mínimo 2 dias entre uma medição e a outra
export function diasMedidasSel() {
  const p = S.profile || {};
  if (Array.isArray(p.diasMedidas)) return p.diasMedidas;
  const d = p.diaMedidas === undefined ? p.restDay ?? 0 : p.diaMedidas;
  return d == null ? [null, null] : [d, (d + 3) % 7];
}
export const diasMedidas = () => diasMedidasSel().filter(d => d != null);
export const ultimaSemanal = () => Object.keys(S.weekly || {}).sort().pop() || null;
// A medição desse dia dá XP? No máximo 2 por semana, com 2 dias ou mais entre elas. Olha 5 dias para cada lado: uma medição
// atrasada não tira o XP da próxima.
export function semanalDaXp(t = today()) {
  if (S.weekly?.[t]) return false;
  const pagas = Object.keys(S.weekly || {}).filter(k => S.weekly[k].xp !== false).map(k => Math.abs(daysBetween(k, t))); // as que não deram XP não atrapalham
  return !pagas.some(n => n < MEDICOES.intervalo) && pagas.filter(n => n <= 5).length < MEDICOES.porSemana;
}
const jaMediu = d => { const u = ultimaSemanal(); return !!u && u >= addDays(d, -1); }; // no dia ou na véspera
// Hoje é um dos dias fixos e a medição ainda não foi feita
export const diaDeMedirHoje = (t = today()) => diasMedidas().includes(weekday(t)) && !jaMediu(t);
// O último dia fixo passou em branco: devolve a data dele (sem dia fixo, depois de uma semana sem medir)
export function medicaoAtrasada(t = today()) {
  const dias = diasMedidas(), u = ultimaSemanal();
  if (!dias.length) return !u || daysBetween(u, t) >= 7 ? { d: null } : null;
  for (let i = 1; i <= 7; i++) { const d = addDays(t, -i); if (dias.includes(weekday(d))) return jaMediu(d) ? null : { d: d >= (S.profile?.criado || d) ? d : null }; }
  return null;
}

// ---- obrigação de treino ---------------------------------------------------------------
// Dia de folga (100 de energia da classe): conta como descanso, sem missão e sem penalidade
export const isFolga = date => (S.folgas || []).includes(date) || (S.diasNomeados || []).includes(date); // folga ou dia de Portão nomeado
export const isRestDay = date => { const x = trocaDoDia(date); return (x ? x.para === date : weekday(date) === (S.profile?.restDay ?? 0)) || isFolga(date); };

// ---- troca do descanso de uma semana ----------------------------------------------------------
// Uma vez por mês (o mês do novo descanso), o descanso de uma semana do jogo vai para outro dia da mesma semana: o
// novo dia vira descanso e o descanso de sempre (o último dia da semana) vira dia de missão. A semana do jogo não
// muda, então a dungeon semanal, os bônus e as métricas seguem certos. Só de hoje em diante, para a semana atual ou a
// próxima. Dá para desfazer até a véspera do novo descanso (aí a troca do mês volta).
const trocas = () => S.trocasDescanso || [];
export const trocaDoDia = d => trocas().find(x => x.de === d || x.para === d) || null;
export const trocaNoMes = mes => trocas().find(x => x.para.slice(0, 7) === mes) || null;
export const podeDesfazerTroca = (x, t = today()) => t < x.para;
export function opcoesTroca(t = today()) {
  if (!S.track) return { motivo: "Escolha uma trilha primeiro: sem trilha não há missão para trocar." };
  const hojeOcupado = ["workout", "treino2"].some(k => S.days[t]?.[k]?.done || S.days[t]?.[k]?.in || S.days[t]?.[k]?.partes);
  return { semanas: [0, 7].map(n => {
    const ws = addDays(weekStart(t), n), de = addDays(ws, 6), feita = trocas().find(x => x.de === de) || null;
    const dias = feita ? [] : [...Array(6)].map((_, i) => addDays(ws, i))
      .filter(d => d >= t && !isRestDay(d) && !trocaNoMes(d.slice(0, 7)) && !(d === t && hojeOcupado));
    return { ws, de, dias, feita };
  }) };
}
export function trocarDescanso(para, t = today()) {
  const s = opcoesTroca(t).semanas?.find(s => s.dias.includes(para));
  if (!s) return null;
  const x = { de: s.de, para, em: t };
  const p = S.portoes?.[s.ws]; // a dungeon semanal escondida nesse dia passa para o dia que virou de missão
  if (p?.status === "oculto" && p.dia === para) { p.dia = s.de; x.portao = true; }
  (S.trocasDescanso ||= []).push(x);
  grant(0, 0, `Descanso trocado: ${fmtDate(para)} no lugar de ${fmtDate(s.de)}`, t);
  save();
  return x;
}
export function desfazerTroca(de, t = today()) {
  const i = trocas().findIndex(x => x.de === de), x = trocas()[i];
  if (!x || !podeDesfazerTroca(x, t)) return false;
  const p = x.portao && S.portoes?.[weekStart(x.de)];
  if (p?.status === "oculto" && p.dia === x.de) p.dia = x.para;
  S.trocasDescanso.splice(i, 1);
  grant(0, 0, `Troca do descanso desfeita (${fmtDate(x.para)})`, t);
  save();
  return true;
}
export function isObligated(date) {
  const desde = S.trackSince || S.track?.startDate; // vale mesmo no intervalo entre trocar de trilha e escolher outra
  return !!desde && date >= desde && meu(date) && !isRestDay(date) && !noRecomeco(date); // dia de outro personagem não é cobrado deste
}
// Recomeço limpo (chegada da versão 2, personagens.js): os dias entre o backup e a 3.0 não são cobrados nem contam como falta
export const noRecomeco = d => !!S.recomeco && d >= S.recomeco.de && d <= S.recomeco.ate;
export const pendingDebts = () => S.debts.filter(d => d.status !== "validado");

// ---- Doente: dia de doença comprovado ------------------------------------------------------
// Doente de verdade (febre, dor no corpo), sem treinar: o dia vale como falta (XP, Ouro, HP e sequência), mas sem a
// Zona de Penalidade (sem multa por PIX nem treino de redenção). Só com comprovante: foto do atestado ou da dispensa
// médica, ou um vídeo curto de um Auditor do Sistema (quem receberia a multa) dizendo o código do dia. Vale para hoje
// ou para ontem, se a multa de ontem ainda não teve pagamento.
export const doenteEm = d => (S.doencas || []).find(x => x.d === d) || null;
export function codigoDoenca(d) {
  const c = (S.doencaCod ||= {});
  for (const k of Object.keys(c)) if (k < addDays(today(), -2)) delete c[k];
  return (c[d] ||= String(1000 + Math.floor(Math.random() * 9000)));
}
export function registrarDoenca(d, prova) {
  if (doenteEm(d)) return null;
  (S.doencas ||= []).push({ d, ...prova, em: Date.now() });
  const debt = S.debts.find(x => x.date === d && x.status !== "validado" && !(x.pagamentos || []).length);
  if (debt) { S.debts = S.debts.filter(x => x !== debt); if (!pendingDebts().length) S.game.needsWorkout = false; }
  const quem = prova.tipo === "atestado" ? "atestado médico" : `vídeo do Auditor ${prova.auditor}`;
  grant(0, 0, `Dia de doença comprovado em ${fmtDate(d)} (${quem}, código ${prova.codigo})${debt ? ": a multa saiu" : ""}`);
  return { multaSaiu: !!debt };
}
export const inPenalty = () => S.game.needsWorkout || pendingDebts().length > 0;

// ---- dívidas -------------------------------------------------------------------------------
// Código de identificação de cada falta
export function makeSerial(date) {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
  return `PEN-${date.slice(2).replace(/-/g, "")}-${String(n).padStart(6, "0")}`;
}
// ---- dívidas pagas por PIX ----------------------------------------------------------------
// Cada falta custa a multa para CADA pessoa do grupo. Sai da Zona de Penalidade quando cada uma
// recebeu pelo menos a multa (soma dos comprovantes de PIX lidos pelo app) e o treino foi cumprido.
export const grupo = () => (S.grupo ||= []);
// Multa PENDENTE segue o valor e as pessoas atuais (Perfil e Penalidades); multa PAGA guarda o que
// valia quando foi quitada.
const pago = debt => debt.status === "validado";
export const debtMembers = debt => pago(debt) && debt.membros?.length ? debt.membros : grupo().map(({ id, nome }) => ({ id, nome }));
export const MULTA_MIN = 5;
export const multaAtual = () => Math.max(MULTA_MIN, S.profile?.multa ?? 10);
export const debtValor = debt => pago(debt) && debt.valor != null ? debt.valor : multaAtual();
export function debtState(debt) {
  const valor = debtValor(debt), pags = debt.pagamentos || [];
  const membros = debtMembers(debt).map(m => {
    const pago = pags.filter(p => p.membro === m.id).reduce((n, p) => n + p.valor, 0);
    return { ...m, pago, falta: Math.max(0, valor - pago) };
  });
  const total = valor * membros.length, pago = pags.reduce((n, p) => n + p.valor, 0);
  return { valor, membros, total, pago, ok: membros.length > 0 && membros.every(m => m.falta === 0) };
}
export function monthDebt(ym = today().slice(0, 7)) {
  const ds = S.debts.filter(d => d.date.startsWith(ym));
  const st = ds.map(debtState);
  return { faltas: ds.length, total: st.reduce((n, x) => n + x.total, 0), pago: st.reduce((n, x) => n + x.pago, 0) };
}
// Registra um comprovante lido. Devolve o estado atualizado da dívida.
export function addPayment(debt, pag) {
  (debt.pagamentos ||= []).push(pag);
  (S.pixIds ||= []).push(pag.chave, ...(pag.id ? [pag.id] : []));
  const st = debtState(debt);
  if (st.ok) settle(debt, st);
  save();
  return st;
}
// Quita: congela valor e pessoas da época
function settle(debt, st) {
  debt.status = "validado"; debt.validatedAt = today();
  debt.valor = st.valor; debt.membros = st.membros.map(({ id, nome }) => ({ id, nome }));
}
// Depois de mudar a multa ou o grupo: reconfere as pendentes (ex.: removeu a única pessoa que faltava pagar)
export function revalidateDebts() {
  const quitadas = [];
  for (const d of pendingDebts()) { const st = debtState(d); if (st.ok) { settle(d, st); quitadas.push(d.date); } }
  if (quitadas.length) save();
  return quitadas;
}

// ---- conclusão do treino -----------------------------------------------------------------
// Séries marcadas: total, feitas, abaixo do alvo; full = todas feitas; hit = todas no alvo (conta para subir a carga)
function contarSeries(w) {
  const totalSets = w.plano.itens.reduce((n, i) => n + i.series, 0);
  const marks = Object.values(w.sets || {}).flat();
  const doneSets = marks.filter(Boolean).length, lowSets = marks.filter(m => m === "low").length;
  w.series = { total: totalSets, feitas: doneSets, baixas: lowSets }; // para a animação de missão concluída
  const especial = !!w.plano?.modo;        // Dia de Avaliação / Dungeon de Rank / Medição: vale a sessão, não a carga
  w.full = !especial && doneSets >= totalSets;  // todas as séries feitas (mesmo abaixo do alvo)
  w.hit = w.full && lowSets === 0;              // todas no alvo: missão perfeita
  // exercícios no alvo (todas as séries verdes); com todas as séries feitas e 80% dos exercícios no alvo, conta na etapa
  const itens = w.plano.itens || [];
  const verdes = itens.filter((it, e) => Array.from({ length: it.series }, (_, i) => w.sets?.[e]?.[i] === true).every(Boolean)).length;
  w.exAlvo = { verdes, total: itens.length };
  w.etapa = w.full && itens.length > 0 && verdes >= Math.ceil(itens.length * ETAPA_ALVO - 1e-9);
  return { especial, lowSets, verdes, n: itens.length };
}
// Aviso quando sobrou série abaixo do alvo: conta ou não para a etapa
function avisoAlvo(w, lowSets, verdes, n) {
  const series = `${lowSets} série${lowSets > 1 ? "s" : ""} abaixo do alvo`;
  return { motivo: w.etapa ? `${series}, mas ${verdes} de ${n} exercícios no alvo: conta para a etapa`
    : `${series} e só ${verdes} de ${n} exercícios no alvo (precisa de ${Math.ceil(n * ETAPA_ALVO - 1e-9)}): a carga não sobe neste treino`, xp: 0, gold: 0 };
}
// Treino com 80% dos exercícios no alvo: soma na etapa da trilha dele
function avancarEtapa(trackId, events) {
  const t = trackById(trackId), p = S.progress?.[trackId];
  if (!t?.phases || !p) return;
  if (p.phase >= t.phases.length) { // rank S vencido: manutenção na etapa final, com uma semana leve a cada 4
    if (++p.sessions >= SESSIONS_PER_STAGE) { p.sessions = 0; p.week++; if (p.week % DELOAD_EVERY === 0) events.push({ motivo: "A próxima semana é leve: volume 30% menor", xp: 0, gold: 0 }); }
    return;
  }
  const ph = t.phases[p.phase];
  if (p.week > ph.stages) return;
  p.sessions++;
  if (p.sessions >= SESSIONS_PER_STAGE) {
    p.sessions = 0; p.week++;
    events.push({ motivo: p.week > ph.stages ? `Etapa final concluída: Dungeon de Rank ${ph.rank} aberta!` : `Avançou para a etapa ${p.week}: cargas aumentadas`, xp: 0, gold: 0 });
    if (p.week === earlyFrom(ph)) events.push({ motivo: `Metade da fase concluída: entrada antecipada na Dungeon de Rank ${ph.rank} liberada (opcional)`, xp: 0, gold: 0 });
  }
}
// 2.6.8: o treino passa a contar na etapa com 80% dos exercícios no alvo (antes, só com todas as séries no alvo). Os
// treinos da etapa atual de cada trilha que já cumpriam a regra nova e não contaram entram agora, uma vez.
export function migrarEtapa80() {
  if (S.etapa80) return false;
  S.etapa80 = true;
  const desde = addDays(today(), -60);
  for (const d of Object.keys(S.days || {}).filter(d => d >= desde).sort()) {
    for (const k of ["workout", "treino2"]) {
      const w = S.days[d][k];
      if (!w?.done || w.plano?.modo || !w.plano?.itens || w.hit || w.etapa !== undefined) continue;
      const id = w.trackId || S.track?.id, p = S.progress?.[id], t = trackById(id), ph = t?.phases?.[p?.phase];
      if (!ph || w.plano.stage !== p.week || w.plano.stages !== ph.stages) continue; // só a etapa atual
      contarSeries(w);
      if (w.hit || !w.etapa) continue; // perfeito já contou pela regra antiga
      const ev = [];
      avancarEtapa(id, ev);
      grant(0, 0, `Regra dos 80%: o treino de ${fmtDate(d)} (${t.nome}) passou a contar na etapa`);
      for (const e of ev) grant(0, 0, e.motivo);
    }
  }
  return true;
}
export function completeWorkout(date = today()) {
  const d = day(date), w = d.workout, events = [];
  w.done = true;
  advanceQueue(w);
  const { especial, lowSets, verdes, n } = contarSeries(w);
  events.push(grant(R.treinoXp, R.treinoOuro, especial ? `Missão diária concluída: ${w.plano.titulo}` : "Missão diária concluída", date));
  if (especial) events.push({ motivo: "O treino da fila fica para amanhã", xp: 0, gold: 0 });
  if (w.full) events.push(grant(R.completoXp, 0, "Todas as séries concluídas", date));
  fimDaMedicaoPadrao(w, especial);
  const g = S.game;
  g.streak++; g.bestStreak = Math.max(g.bestStreak, g.streak);
  if (g.streak % 7 === 0) events.push(grant(0, R.streakOuro, `Sequência de ${g.streak} treinos`, date));
  if (g.needsWorkout) { g.needsWorkout = false; events.push({ motivo: "Treino de redenção cumprido", xp: 0, gold: 0 }); }
  const bonus = checkGpsBonus(date); // atividade longa feita antes da missão: o bônus entra agora
  if (bonus) events.push(bonus);
  if (w.full && !w.hit) events.push(avisoAlvo(w, lowSets, verdes, n));
  if (w.etapa) avancarEtapa(w.trackId || S.track?.id, events);
  save();
  return events;
}
// A corrida foi completada depois do ponto de saída: refaz a conta das séries e dá só o que faltou (nunca tira nada)
export function reavaliarMissao(date = today()) {
  const w = S.days[date]?.workout, events = []; if (!w?.done || w.plano?.modo) return events;
  const { full, etapa } = w; contarSeries(w);
  if (w.full && !full) events.push(grant(R.completoXp, 0, "Todas as séries concluídas", date));
  if (w.etapa && !etapa) { events.push({ motivo: "O treino passou a contar para a etapa", xp: 0, gold: 0 }); avancarEtapa(w.trackId || S.track?.id, events); }
  return events;
}
// O 1º treino normal de uma trilha nova encerra a Medição de Rank como missão padrão (ela continua disponível)
function fimDaMedicaoPadrao(w, especial) {
  const m = !especial && w.trackId && S.progress?.[w.trackId]?.medicao;
  if (m?.pendente && !m.t1) delete m.pendente;
}

// ---- treino no dia de descanso ------------------------------------------------------------------------
// No descanso (ou folga) dá para treinar mesmo assim. Não é a missão (sem XP, Ouro nem baú da missão): as calorias entram
// nas faixas das atividades extras (kcalFaixas), e a fila e a etapa da trilha andam. Fica em day.treino2: nas versões 2.5
// e 2.6 ele também era o segundo treino do dia, de outra trilha.
// Em qual "vaga" fica o treino de hoje: a missão, ou o treino do dia de descanso
export function slotHoje(t = today()) {
  if (isRestDay(t) && !S.game.needsWorkout) return "treino2";
  return "workout";
}
// O treino em andamento agora, ou null
export function sessaoAtiva(t = today()) {
  const w = S.days[t]?.[slotHoje(t)];
  return w?.in && !w.done ? w : null;
}
export function completeTreino2(date = today()) {
  const d = day(date), w = d.treino2, events = [];
  w.done = true;
  advanceQueue(w);
  const { especial, lowSets, verdes, n } = contarSeries(w);
  const tr = trackById(w.trackId);
  events.push({ motivo: `Treino no descanso concluído${tr ? ` (${tr.nome})` : ""}: ~${w.kcal} kcal nas atividades extras do dia`, xp: 0, gold: 0 });
  if (especial) events.push({ motivo: "Dia especial: o treino da fila fica para a próxima", xp: 0, gold: 0 });
  fimDaMedicaoPadrao(w, especial);
  if (w.full && !w.hit) events.push(avisoAlvo(w, lowSets, verdes, n));
  if (w.etapa) avancarEtapa(w.trackId, events);
  save();
  return events;
}

// Passar no teste dá só o bônus de XP (no máximo ~2 níveis): nunca pula direto para o nível do rank.
// +500 XP e +300 Ouro, e o chefe vira corpo de Comandante (em treino.js).
export function passTest(antecipado = false) {
  const p = progress(), ph = currentPhase(), before = levelInfo();
  // a trilha avança de fase na hora (treinos da fase seguinte), em qualquer nível, e o rank do jogador sobe junto
  p.phase++; p.week = 1; p.sessions = 0; p.lastTestTry = null; delete p.antecipada; delete p.provas;
  p.vitorias = (p.vitorias || 0) + 1;
  (p.ranks ||= {})[ph.rank] = today();
  const ev = grant(R.testeXp, R.testeOuro, `Dungeon de Rank ${ph.rank} vencida${antecipado ? " na entrada antecipada" : ""} (${currentTrack().nome}, fase ${ph.nome})`);
  save();
  return { ...ev, ...changes(before, levelInfo()) };
}

// ---- fechamento dos dias passados ----------------------------------------------------------
// Roda ao abrir o app: fecha cada dia entre o último processado e a véspera de `t` (hoje, ou o dia da troca de personagem).
export function processDays(t = today()) {
  const g = S.game, report = [];
  if (!S.profile) return report;
  if (!g.lastProcessed) { g.lastProcessed = addDays(t, -1); save(); return report; }
  let d = addDays(g.lastProcessed, 1);
  while (d < t) {
    const rec = day(d);
    if (!rec.meals) rec.meals = JSON.parse(JSON.stringify(mealsOf(d))); // congela a dieta do dia (na viagem, o dia vazio)
    if (pendingDebts().length) report.push(grant(R.corrosaoXp, 0, `Dívida sem comprovante em ${fmtDate(d)}`, d));
    if (isObligated(d) && !rec.workout?.done) {
      const doente = doenteEm(d); // doença comprovada: a falta vale, mas sem a Zona de Penalidade
      if (!doente) { S.debts.push({ date: d, serial: makeSerial(d), status: "pendente", pagamentos: [] }); g.needsWorkout = true; }
      g.streak = 0;
      const ev = { ...grant(R.faltaXp, R.faltaOuro, doente ? `Missão não cumprida em ${fmtDate(d)}: doente, comprovado (sem Zona de Penalidade)` : `Missão diária FALHOU em ${fmtDate(d)}`, d), falta: true };
      if (typeof S.hp === "number") { // falta = dano na energia da classe; 1 vez por mês, um item da classe pode segurar
        const esc = S.hp > 0 && escudoDaFalta(d), a = S.hp;
        if (esc) ev.motivo += ` · ${esc.nome}: ${K().energia.nome} protegid${K().energia.f ? "a" : "o"}`;
        else { S.hp = Math.max(0, a + R.faltaHp); ev.hp = S.hp - a; }
      }
      report.push(ev);
    }
    if (S.profile?.metaKcal) rec.dietaMeta = S.profile.metaKcal; // a meta daquele dia fica guardada (quadro da dieta)
    const dieta = dietVerdict(d, rec);
    if (dieta) report.push(grant(dieta.xp, dieta.gold, dieta.motivo, d));
    const estudo = fecharSaber(d); // Salão do Saber: dia de estudo sem a leitura ou o Anki
    if (estudo) report.push(estudo);
    // fim da semana do jogo: bônus da semana inteira dentro da meta de calorias
    if (d === weekEnd(d) && dietWeek(d, true).every(Boolean) && cleanWeek(d)) {
      const ev = payBonus(d, "dieta", BONUS.dietaOuro, "Bônus da dieta: semana inteira dentro da meta de calorias");
      if (ev) report.push(ev);
    }
    rec.closed = true;
    g.lastProcessed = d;
    d = addDays(d, 1);
  }
  save();
  return report;
}

// Loja aberta na sexta, no sábado e no domingo. daysToShop: 0 = aberta hoje; senão, dias até a próxima sexta.
export const SHOP_DAYS = [5, 6, 0];
export const shopOpen = (date = today()) => SHOP_DAYS.includes(parseDay(date).getDay());
export const daysToShop = (date = today()) => shopOpen(date) ? 0 : (5 - parseDay(date).getDay() + 7) % 7;

// ---- meta de peso -----------------------------------------------------------------------
// Faixa aceitável: alvo ± margem (ex.: 63 ± 4 → 59 a 67 kg)
export function weightGoal() {
  const p = S.profile || {}; if (!p.metaPeso) return null;
  const m = p.metaMargem || 0;
  return { alvo: p.metaPeso, piso: p.metaPeso - m, teto: p.metaPeso + m, margem: m };
}

// Tendência do peso (kg por semana) por regressão linear dos últimos `dias` dias.
// Precisa de pelo menos 6 pesagens espalhadas por 10 dias ou mais.
export function weightTrend(dias = 28, ate = today()) {
  const de = addDays(ate, -dias + 1);
  const pts = Object.keys(S.days).filter(d => d >= de && d <= ate && S.days[d].peso).map(d => [daysBetween(de, d), S.days[d].peso]);
  if (pts.length < 6 || pts[pts.length - 1][0] - pts[0][0] < 10) return null;
  const n = pts.length, mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n;
  const slope = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
  return { porSemana: slope * 7, atual: my + slope * (daysBetween(de, ate) - mx) };
}

// ---- meta de calorias automática --------------------------------------------------------
// meta = gasto diário estimado − déficit. O gasto vem de duas fontes:
//  1. fórmula: repouso (Mifflin-St Jeor, pelo peso de tendência) × 1,2 + média dos treinos da semana;
//  2. dados reais (a partir de ~4 semanas): o que você comeu + o que emagreceu (7.700 kcal ≈ 1 kg).
// Com dados reais suficientes, usa a média das duas (corrige o erro de 10–20% da fórmula).
// Atividades extras ficam de fora de propósito: elas não viram "crédito" para comer mais.
export const KCAL_AUTO = { deficit: 500, piso: 1700, passoMax: 100, intervalo: 7 };

export function autoKcal(date = today()) {
  const p = S.profile, goal = weightGoal();
  const tr = weightTrend(28, date);
  const peso = tr?.atual ?? weightOn(date);
  // repouso pelo peso de tendência (menos sensível a uma pesagem fora da curva)
  const repouso = Math.round(10 * peso + 6.25 * (p.altura || 170) - 5 * age(date) + (p.sexo === "feminino" ? -161 : 5));
  const treinos = Object.keys(S.days).filter(d => d < date && S.days[d].workout?.done).sort().slice(-6).map(d => S.days[d].workout.kcal);
  const porTreino = treinos.length ? treinos.reduce((a, b) => a + b, 0) / treinos.length : (S.track ? workoutKcal(date, 50) : 0);
  const formula = Math.round(repouso * 1.2 + porTreino * 6 / 7);

  // gasto real: só depois de 2 semanas do início (a perda de água das primeiras semanas engana a conta)
  let real = null, base = { dias: 0 };
  const desde = p.criado ? addDays(p.criado, 14) : null;
  const janela = desde ? Math.min(28, daysBetween(desde, date)) : 0;
  if (janela >= 21) {
    const trR = weightTrend(janela, date);
    const de = addDays(date, -janela);
    const ingest = Object.keys(S.days).filter(d => d >= de && d < date).map(d => totals(mealsOf(d)).kcal).filter(k => k > 500);
    if (trR && ingest.length >= janela * 0.7) {
      const media = ingest.reduce((a, b) => a + b, 0) / ingest.length;
      real = Math.round(media - trR.porSemana * 7700 / 7);
      real = Math.round(Math.min(formula * 1.2, Math.max(formula * 0.8, real))); // protege de dados ruins
      base = { dias: janela, media: Math.round(media), porSemana: trR.porSemana };
    }
  }
  const gasto = real ? Math.round((formula + real) / 2) : formula;

  // perto da meta, o déficit diminui; no alvo, vira manutenção
  let deficit = p.kcalDeficit ?? KCAL_AUTO.deficit, fase = "emagrecer";
  if (goal && peso <= goal.alvo) { deficit = 0; fase = "manter"; }
  else if (goal && peso <= goal.teto) { deficit = Math.round(deficit / 2); fase = "faixa"; }
  const piso = p.kcalPiso ?? KCAL_AUTO.piso;
  const meta = Math.max(piso, Math.round((gasto - deficit) / 10) * 10);
  return { meta, gasto, formula, real, deficit, piso, peso: Math.round(peso * 10) / 10, fase, base, ate: date };
}

// Aplica o ajuste no máximo uma vez a cada 7 dias e com passo de até 100 kcal. Devolve a mudança, se houve.
// A primeira conta (ao ligar o automático ou mudar déficit/piso) vale inteira, sem limite de passo.
// Na viagem, as revisões semanais ficam pausadas (sem balança e com outra comida, ajustaria com dado errado); ligar
// o automático durante a viagem faz a primeira conta com os dados até a véspera dela.
export function applyAutoKcal(force = false, date = today()) {
  const p = S.profile;
  if (!p?.kcalAuto) return null;
  const primeira = force || !p.kcalAutoEm, viagem = inicioViagem(date);
  if (!primeira && viagem) return null;
  if (!primeira && daysBetween(p.kcalAutoEm, date) < KCAL_AUTO.intervalo) return null;
  const calc = autoKcal(viagem ? addDays(viagem, -1) : date), antes = p.metaKcal;
  let nova = calc.meta;
  if (!primeira && antes) nova = antes + Math.max(-KCAL_AUTO.passoMax, Math.min(KCAL_AUTO.passoMax, nova - antes));
  p.kcalAutoEm = date;
  p.kcalAutoCalc = calc;
  if (nova === antes) { save(); return null; }
  p.metaKcal = nova;
  grant(0, 0, `Meta de calorias ajustada: ${antes ? antes + " → " : ""}${nova} kcal`, date);
  save();
  return { antes, nova, calc };
}

// ---- dieta: cota da Loja e veredito do dia ------------------------------------------------
export const cotaKcal = date => (S.purchases || []).filter(p => p.date === date).reduce((n, p) => n + p.custo, 0) * R.cotaPorOuro;

// Avaliado só no fechamento do dia (no dia seguinte): durante o dia a dieta padrão já vem
// lançada e o total pode passar da meta só momentaneamente.
export function dietVerdict(d, rec = S.days[d]) {
  const meta = S.profile?.metaKcal, kcal = Math.round(totals(rec?.meals || mealsOf(d)).kcal);
  if (!meta || kcal <= 0) return null;
  if (kcal <= meta) return { xp: R.kcalXp, gold: 0, motivo: `Dentro da meta de calorias em ${fmtDate(d)}` };
  const limite = meta + cotaKcal(d), acima = kcal - limite;
  if (acima <= R.dietaTolerancia) return null; // dentro da tolerância ou da cota da Loja
  const n = Math.round(acima / 100) * R.dietaPor100;
  return { xp: -Math.min(R.dietaXpMax, n), gold: -Math.min(R.dietaOuroMax, n),
    motivo: `Passou ${acima} kcal da meta${cotaKcal(d) ? " (já contando a cota da Loja)" : ""} em ${fmtDate(d)}` };
}

// ---- semana do jogo e missões bônus -----------------------------------------------------
// A semana do jogo começa no dia seguinte ao descanso (descanso na sexta → semana de sábado a sexta).
// Missões bônus nunca substituem a missão do dia e têm teto semanal (a Dungeon de Campo sorteia Ouro ou XP; ver CAMPO_XP).
// Atividade longa por GPS: semana limpa (sem falta) vale gpsOuro; semana com falta vale gpsOuroSeq se as
// últimas `seguidos` missões estiverem cumpridas. Na Zona de Penalidade, nada.
export const BONUS = { gpsOuro: 125, gpsOuroSeq: 75, seguidos: 3, dietaOuro: 150, teto: 300 };
// Dungeon de Campo: o prêmio é sorteado (50/50) entre o Ouro e o XP equivalente: 125 Ouro ↔ 100 XP, 75 ↔ 60. O XP
// conta no teto semanal pelo valor em Ouro. (Nada opcional dá mais XP que a missão.)
export const CAMPO_XP = 0.8;
export const campoXp = ouro => Math.round(ouro * CAMPO_XP);
// Dungeon de Campo (no lugar da antiga missão bônus de GPS): o jogador escolhe entrar. Lá dentro, um percurso só,
// rastreado pelo GPS do começo ao fim (pode pausar): 5 km correndo, 10 km de caminhada, 10 km de trilha ou 35 km de
// bike. Uma tentativa por tipo no dia: só a primeira de cada tipo conta. O que é feito na dungeon não é atividade
// extra (exclusivos), mas as calorias entram no gasto do dia. A chave é o tipo da atividade.
export const CAMPO = { corrida: { nome: "correndo", rotulo: "Corrida", km: 5 }, caminhada: { nome: "de caminhada", rotulo: "Caminhada", km: 10 },
  trilha: { nome: "de trilha", rotulo: "Trilha", km: 10 }, bike: { nome: "de bike", rotulo: "Bike", km: 35 } };
// A distância sobe com o rank (o prêmio não: cada nível já custa mais XP, e o Ouro compra comida de verdade).
// No S fica abaixo da Dungeon do Inferno (21 km correndo + 40 km de bike).
export const CAMPO_KM = { E: { corrida: 5, caminhada: 10, trilha: 10, bike: 35 }, D: { corrida: 6, caminhada: 12, trilha: 12, bike: 40 },
  C: { corrida: 8, caminhada: 14, trilha: 14, bike: 50 }, B: { corrida: 10, caminhada: 16, trilha: 16, bike: 60 },
  A: { corrida: 12, caminhada: 18, trilha: 18, bike: 70 }, S: { corrida: 15, caminhada: 20, trilha: 20, bike: 80 } };
export const metaCampo = (k, rank = levelInfo().rank) => CAMPO_KM[rank]?.[k] ?? CAMPO[k]?.km ?? 5;
// A meta de uma tentativa é a do rank em que ela começou (guardada na atividade)
export const metaDe = e => e?.campo?.meta ?? CAMPO[e?.tipo]?.km ?? 5;
export const campoDe = k => CAMPO[k] || (k === "andando" ? CAMPO.caminhada : CAMPO.corrida); // "andando" = regra antiga
// A tentativa de cada tipo no dia: a primeira atividade da dungeon daquele tipo (null = ainda não tentou)
export const tentativaCampo = (date, k) => (S.days[date]?.extras || []).find(e => e.campo && e.tipo === k) || null;
export const tentouCampo = (date, k) => !!tentativaCampo(date, k) || (S.days[date]?.campoTent || []).includes(k);
export function kmCampo(date = today()) {
  return Object.fromEntries(Object.keys(CAMPO).map(k => { const e = tentativaCampo(date, k); return [k, e ? e.gps?.km || 0 : null]; }));
}
export const campoBatido = (date = today()) => Object.keys(CAMPO).find(k => { const e = tentativaCampo(date, k); return e && (e.gps?.km || 0) >= metaDe(e); }) || null;
export function weekStart(date = today()) {
  const ini = ((S.profile?.restDay ?? 0) + 1) % 7;
  let d = date; while (weekday(d) !== ini) d = addDays(d, -1);
  return d;
}
export const weekEnd = (date = today()) => addDays(weekStart(date), 6);
const bonusLog = () => (S.bonus ||= []);
export const bonusWeek = (date = today()) => bonusLog().filter(b => weekStart(b.date) === weekStart(date)).reduce((n, b) => n + b.ouro, 0);
// Semana limpa: nenhuma falta desde o início da semana do jogo e fora da Zona de Penalidade
export const cleanWeek = (date = today()) => !S.debts.some(d => d.date >= weekStart(date) && d.date <= date) && !pendingDebts().length;

function payBonus(date, tipo, ouro, motivo, emXp = false) {
  const v = Math.min(ouro, BONUS.teto - bonusWeek(date));
  if (v <= 0) return null;
  const lim = v < ouro ? " (limite semanal)" : "";
  bonusLog().push({ date, tipo, ouro: v, ...(emXp ? { xp: campoXp(v) } : {}) }); // ouro = o que conta no teto
  return emXp ? grant(campoXp(v), 0, motivo + lim, date) : grant(0, v, motivo + lim, date);
}

// Missões cumpridas seguidas até `date` (a do próprio dia conta se já foi feita), pulando o descanso
export function treinosSeguidos(date = today()) {
  let n = 0;
  for (let i = 0, d = date; i < 30; i++, d = addDays(d, -1)) {
    if (d < S.recomeco?.em) break; // a sequência recomeçou do zero
    if (S.days[d]?.workout?.done && meu(d)) { n++; continue; }
    if (d === date || isRestDay(d) || !meu(d)) continue; // hoje ainda dá tempo; descanso (ou dia de outro personagem) não quebra
    break; // falta (ou antes de começar a trilha)
  }
  return n;
}

// Quanto a atividade longa vale no dia (contando a missão do dia como feita): 125, 75 ou 0
export function gpsBonusValor(date = today()) {
  if (pendingDebts().length) return 0;
  if (cleanWeek(date)) return BONUS.gpsOuro;
  const n = treinosSeguidos(date) + (S.days[date]?.workout?.done ? 0 : 1);
  return n >= BONUS.seguidos ? BONUS.gpsOuroSeq : 0;
}

// Por que a Dungeon de Campo está (ou não) valendo no dia, e quanto vale
export function gpsBonusStatus(date = today()) {
  if (isRestDay(date)) return { ok: false, motivo: "No dia de descanso a Dungeon de Campo fica fechada: descansar faz parte do treino." };
  if (pendingDebts().length) return { ok: false, motivo: "Na Zona de Penalidade: a Dungeon de Campo fica fechada até você sair dela." };
  if (bonusLog().some(b => b.date === date && b.tipo === "gps")) return { ok: false, feito: true, motivo: "Dungeon de Campo de hoje vencida." };
  if (bonusWeek(date) >= BONUS.teto) return { ok: false, motivo: `Limite de ${BONUS.teto} de Ouro em bônus nesta semana atingido.` };
  const valor = gpsBonusValor(date), limpa = cleanWeek(date);
  const porque = limpa ? "semana sem falta" : `semana com falta, mas ${BONUS.seguidos} missões seguidas`;
  if (!valor) {
    const faltam = BONUS.seguidos - treinosSeguidos(date) - (S.days[date]?.workout?.done ? 0 : 1);
    return { ok: false, motivo: `Semana com falta: a Dungeon de Campo volta (${BONUS.gpsOuroSeq} Ouro ou ${campoXp(BONUS.gpsOuroSeq)} XP) depois de ${BONUS.seguidos} missões seguidas cumpridas. Falta${faltam > 1 ? "m" : ""} ${faltam} além da de hoje.` };
  }
  const premio = `${valor} Ouro ou ${campoXp(valor)} XP, no sorteio`;
  if (!S.days[date]?.workout?.done) return { ok: false, pendente: true, valor, motivo: `Vale ${premio} (${porque}). Ela é vencida quando a missão do dia for concluída (pode entrar antes; o prêmio entra ao concluir a missão).` };
  return { ok: true, valor, motivo: `Aberta hoje: ${premio} (${porque}).` };
}

// Paga o bônus se a tentativa de um tipo na Dungeon de Campo bateu a distância (chamado ao finalizar o percurso
// e ao concluir a missão)
export function checkGpsBonus(date = today()) {
  if (!gpsBonusStatus(date).ok) return null;
  const k = campoBatido(date); if (!k) return null;
  const km = kmCampo(date)[k];
  const emXp = Math.random() < .5; // sorteio: Ouro ou XP
  const ev = payBonus(date, "gps", gpsBonusValor(date), `Dungeon de Campo vencida: ${fmt(km, 1)} km ${CAMPO[k].nome} pelo GPS`, emXp);
  if (ev) { Object.assign(bonusLog().at(-1), { campo: k, km: Math.round(km * 10) / 10, meta: metaDe(tentativaCampo(date, k)) }); ev.sorteio = emXp ? "xp" : "ouro"; save(); }
  return ev;
}

// Dias da semana do jogo dentro da meta de calorias (contando a cota da Loja). Na tela, só os dias já
// fechados contam (incluirDia = false); no fechamento do último dia da semana, ele entra.
export function dietWeek(date = today(), incluirDia = false) {
  const ini = weekStart(date), meta = S.profile?.metaKcal;
  return Array.from({ length: 7 }, (_, i) => addDays(ini, i)).map(d => {
    if (d > date || (d === date && !incluirDia)) return null;
    const kcal = totals(S.days[d]?.meals || mealsOf(d)).kcal;
    return !!meta && kcal > 0 && kcal <= meta + cotaKcal(d) && d >= (S.profile?.criado || d);
  });
}
