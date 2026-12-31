// Contadores da vida inteira, marcos, títulos (conquistas) com raridade, atributos da Janela de Status e o
// relatório semanal do Sistema.
import { S, meu, meusDias } from "./store.js";
import { today, addDays, daysBetween, fmt, iso } from "./util.js";
import { levelInfo, isObligated, weightOn, weightGoal, mealsOf, totals as totalDieta, cotaKcal, RANK_ORDER, weekStart, V_ANDA, inPenalty, emViagemDia } from "./game.js";
import { pr, EX_KEY, TEST_KEY, TRACKS, trackById, ativas, temTag, ehCarga, linhaCorrida } from "./tracks.js";
import { TEMPOS, FEM, DIST, ajustado, ritmoTxt as ritmo } from "./tempos.js";
import { valorEm } from "./proporcoes.js";
import { GERAIS, DE_TRILHA } from "./lista-titulos.js";
import { novoCorpo } from "./feitos.js";
import { RAR, ORDEM_RAR } from "./premios.js";
import { CLASSES, RANKS_REG, desperto, formaAtual } from "./classes.js";
import { inteligencia } from "./saber.js";

// ---- contadores da vida inteira ------------------------------------------------------------
// Somam tudo o que foi feito (missão, Dungeon de Rank, Avaliação e dungeons; ver feitosExercicios), por família de movimento.
export const CONTADORES = [
  { id: "flexoes", nome: "Flexões", re: /flex[aã]o|flexões/i, un: "reps" },
  { id: "agachamentos", nome: "Agachamentos", re: /agachamento/i, un: "reps" },
  { id: "abdominais", nome: "Abdominais", re: /abdominal|abdominais/i, un: "reps" },
  { id: "barras", nome: "Barras", re: /^barra|série longa de barras/i, un: "reps" },
  { id: "mergulhos", nome: "Mergulhos", re: /mergulho/i, un: "reps" },
  { id: "remadas", nome: "Remadas", re: /remada/i, un: "reps" },
  { id: "habilidades", nome: "Muscle ups e handstand push ups", re: /muscle up|handstand/i, un: "reps" },
  { id: "prancha", nome: "Prancha e isometria", re: /prancha|hollow|l-sit|suspensão|front lever|human flag|parada de mão/i, un: "s" },
];
// ---- tudo o que foi feito, de todas as fontes ----------------------------------------------------
// Missão (séries marcadas × alvo), Dungeon de Rank e Avaliação (o resultado de cada prova), dungeons (os itens marcados
// como feitos, vencida ou não) e Dungeons nomeadas. As provas e os itens de dungeon entram com o nome do exercício da
// missão ("Flexões seguidas" e "Flexões" da dungeon → "Flexão de braço"). "cada perna/lado" conta os dois lados.
const PROVA = Object.fromEntries(Object.entries(TEST_KEY).map(([n, k]) => [n.replace(/ seguid[oa]s$/, ""), k]));
const CANON = {}; for (const [n, k] of Object.entries(EX_KEY)) CANON[k] ??= n;
export function nomeCanonico(nome) {
  if (EX_KEY[nome]) return nome;
  const k = TEST_KEY[nome] || PROVA[nome] || (/^prancha( \(|$)/i.test(nome) ? "prancha" : null);
  return (k && CANON[k]) || nome;
}
let UN_PROVA = null; // unidade de cada prova (reps, s, km), pelas fases das trilhas
const unProva = key => (UN_PROVA ||= Object.fromEntries(TRACKS.flatMap(t => (t.phases || []).flatMap(ph => (ph.tests || []).map(([n, , un]) => [TEST_KEY[n], un])))))[key] || "reps";
const CIRCUITO = [[/(\d+) flexões/, "flexoes", "reps"], [/(\d+) agachamentos/, "agachamentos", "reps"], [/(\d+) abdominais/, "abdominais", "reps"], [/(\d+) s de prancha/, "prancha", "s"]];
// Antes do histórico de provas existir, só o último resultado de cada prova ficou guardado: ele entra uma vez
function migrarProvas() {
  if (S.provasV) return;
  S.provasV = 1;
  const l = (S.provas ||= []);
  for (const [key, r] of Object.entries(S.pr || {}))
    if (key !== "corrida" && r?.v > 0 && r.d && !l.some(x => x.key === key && x.d === r.d)) l.push({ d: r.d, key, v: r.v, o: "anterior" });
}
export function feitosExercicios() {
  migrarProvas();
  const out = [];
  const add = (d, nome, un, qtd, fonte, ref, series = 0, kg = 0) => {
    if (!d || !(qtd > 0)) return;
    const n = nomeCanonico(nome), lados = (un === "reps" || un === "s") && /cada (perna|lado)/i.test(n) ? 2 : 1;
    // academia: exercício com carga não entra nas famílias de peso do corpo; soma a carga levantada (carga × reps)
    out.push({ d, nome: n, un, qtd: qtd * lados, fonte, ref, series, ...(kg ? { carga: true, kg: Math.max(0, kg) * qtd * lados } : {}) }); // kg: por rep; −1 = com carga, sem registro
  };
  for (const [d, rec] of meusDias()) for (const w of [rec.workout, rec.treino2]) { // missão e segundo treino
    if (!w?.done || w.plano?.modo) continue;
    (w.plano?.itens || []).forEach((it, e) => {
      const n = (w.sets?.[e] || []).filter(Boolean).length, kg = it.carga && !it.corpo ? (w.cargas?.[e] > 0 ? w.cargas[e] * (it.halter ? 2 : 1) : -1) : 0;
      add(d, it.nome, it.un, it.alvo * n, "missao", d, n, kg);
    });
  }
  for (const p of S.provas || []) if (p.key !== "corrida" && CANON[p.key]) add(p.d, CANON[p.key], unProva(p.key), p.v, p.o, p.d + p.o); // teste, avaliacao ou anterior
  const itensDungeon = (d, ref, itens) => itens.flatMap(it => it.partes || [it]).forEach(it => {
    if (it.corre) return; // conta como corrida, pelo GPS
    if (it.kg || it.carga) return add(d, it.nome.replace(/ com [\d,]+ kg.*$/, ""), it.un, it.alvo, "dungeon", ref, 0, it.kg || -1);
    const comKg = it.nome.match(/ com ([\d,.]+) kg$/); // Dungeon nomeada da academia: "Supino reto com 60 kg"
    if (comKg) return add(d, it.nome, it.un, it.alvo, "dungeon", ref, 0, parseFloat(comKg[1].replace(",", ".")) || -1);
    if (it.un !== "rodada") return add(d, it.nome, it.un, it.alvo, "dungeon", ref);
    for (const [re, key, un] of CIRCUITO) { const m = it.nome.match(re); if (m) add(d, CANON[key], un, +m[1], "dungeon", ref); }
  });
  for (const [id, p] of Object.entries(S.portoes || {})) {
    if (!p.feitos?.length || !p.desafio?.itens || p.status === "ativo") continue;
    itensDungeon(p.fim ? iso(new Date(p.fim)) : p.abertoEm, "p" + id, p.desafio.itens.filter((_, i) => p.feitos[i]));
  }
  for (const [k, g] of Object.entries(S.nomeados || {})) {
    if (g.status === "vencido" && g.desafio?.itens) itensDungeon(g.vencidoEm || g.dia, "n" + k, g.desafio.itens.filter((_, i) => g.feitos?.[i]));
    (g.historico || []).forEach((h, i) => { if (h.itens) itensDungeon(h.d, `n${k}${i}`, h.itens); });
  }
  return out;
}
// ---- corrida: a família que junta todos os tipos (3.0) ------------------------------------------
// Conta a missão (longão, leve, ritmo, tiros…) e as atividades de corrida (GPS ou à mão). Caminhada, bike, corrida
// parada e "corrida" em ritmo de caminhada (até V_ANDA) ficam de fora. Os itens por tempo somam minutos, não km.
export const TIPOS_CORRIDA = { longao: "Longão", leve: "Corrida leve", ritmo: "Ritmo", tiros: "Tiros", trote: "Trote e regenerativo", livre: "Corrida livre (atividades)" };
export function tipoCorrida(nome, un = "km") {
  if (!["km", "m", "min"].includes(un) || !/corrida|correr|trote|tiro|longão|forte \+/i.test(nome) || /estacion|parad[ao] no|caminhada rápida/i.test(nome)) return null;
  return /tiro|forte \+|sprint/i.test(nome) ? "tiros" : /long[aã]o|longa/i.test(nome) ? "longao" : /ritmo|progressiv|tempo run/i.test(nome) ? "ritmo"
    : /muito leve|regenerat/i.test(nome) ? "trote" : "leve";
}
// Atividade extra que é corrida de verdade (tipo do GPS ou o escolhido à mão, e acima do ritmo de caminhada)
export const ehCorrida = e => {
  const km = e.gps?.km ?? e.dados?.dist ?? 0;
  return (e.gps ? e.gps.tipo : e.tipo) === "corrida" && km > 0 && !(e.dados?.tempo > 0 && km * 1000 / e.dados.tempo <= V_ANDA);
};
// A corrida da missão medida pelo GPS (a soma dos trechos) pode passar do que a linha pedia, e a linha por tempo nem tem
// km: { i (a linha), km (o que falta somar) }, ou null
function kmAMais(rec) {
  const w = rec.workout, km = (rec.extras || []).filter(e => e.missao).reduce((n, e) => n + (e.dados?.dist || 0), 0), l = w?.done && km ? linhaCorrida(w) : null;
  if (!l) return null;
  const q = l.it.alvo * (w.sets?.[l.i] || []).filter(Boolean).length, a = km - (l.it.un === "km" ? q : l.it.un === "m" ? q / 1000 : 0);
  return a > .05 ? { ...l, km: a } : null;
}
export function feitosCorrida() {
  const out = [];
  for (const [d, rec] of meusDias()) {
    let a = kmAMais(rec);
    for (const w of [rec.workout, rec.treino2]) {
      if (!w?.done || w.plano?.modo) continue;
      (w.plano?.itens || []).forEach((it, e) => {
        const tipo = tipoCorrida(it.nome, it.un), feitas = (w.sets?.[e] || []).filter(Boolean).length; if (!tipo || !feitas) return;
        const q = it.alvo * feitas, gps = w === rec.workout && a?.i === e && it.un !== "m" ? a.km : 0; if (gps) a = null; // medida pelo GPS: km de verdade
        out.push({ d, tipo, nome: it.nome, km: (it.un === "km" ? q : it.un === "m" ? q / 1000 : 0) + gps, min: it.un === "min" && !gps ? q : 0, series: feitas });
      });
    }
    if (a) out.push({ d, tipo: a.it.un === "m" ? "leve" : tipoCorrida(a.it.nome, a.it.un) || "leve", nome: a.it.nome, km: a.km, min: 0, series: 0 }); // linha não marcada, ou o que passa dos tiros (aquecimento e volta)
    for (const e of rec.extras || []) if (ehCorrida(e) && !e.missao) out.push({ d, tipo: "livre", nome: TIPOS_CORRIDA.livre, km: e.gps?.km ?? e.dados.dist, min: 0, tempo: e.dados?.tempo || 0, vezes: 1 });
  }
  return out;
}
// Família do contador de um exercício (pelo nome e pela unidade)
export const familia = (nome, un) => ehCarga(un) ? null : CONTADORES.find(c => c.re.test(nome) && (c.un === "s") === (un === "s")) || null;

export function totais(ate = today(), desde = "") {
  const t = { missoes: 0, km: 0, ton: 0, corrida: 0 };
  CONTADORES.forEach(c => { t[c.id] = 0; });
  for (const [d, rec] of meusDias()) {
    if (d < desde || d > ate) continue;
    if (rec.workout?.done) t.missoes++;
    for (const e of rec.extras || []) if (e.dados?.dist && !e.missao) t.km += e.dados.dist; // a da missão já conta na missão
    t.km += kmAMais(rec)?.km || 0;
  }
  for (const f of feitosExercicios()) {
    if (f.d < desde || f.d > ate) continue;
    if (f.un === "km" || (f.un === "m" && tipoCorrida(f.nome, "m"))) { if (f.fonte === "missao") t.km += f.un === "m" ? f.qtd / 1000 : f.qtd; continue; }
    if (f.carga) { t.ton += f.kg; continue; }
    const c = familia(f.nome, f.un); if (c) t[c.id] += f.qtd;
  }
  for (const f of feitosCorrida()) if (f.d >= desde && f.d <= ate) t.corrida += f.km;
  t.km = Math.round(t.km * 10) / 10;
  t.corrida = Math.round(t.corrida * 10) / 10;
  t.ton = Math.round(t.ton);
  return t;
}

// ---- marcos (cada marco novo deixa um corpo para o Exército) --------------------------------
export const MARCOS = {
  flexoes: [100, 500, 1000, 2500, 5000, 10000, 25000], agachamentos: [100, 500, 1000, 2500, 5000, 10000, 25000],
  abdominais: [100, 500, 1000, 2500, 5000, 10000, 25000], barras: [50, 100, 250, 500, 1000, 2500],
  mergulhos: [100, 500, 1000, 2500, 5000], remadas: [100, 500, 1000, 2500, 5000],
  prancha: [600, 1800, 3600, 10800, 36000], km: [10, 50, 100, 250, 500, 1000],
  ton: [5000, 25000, 100000, 250000, 500000, 1000000, 2500000], // kg levantados na academia (carga × reps)
};
export function textoMarco(k, v) {
  if (k === "km") return `${fmt(v)} km`;
  if (k === "prancha") return `${fmt(v / 60)} min de prancha e isometria`;
  if (k === "ton") return `${fmt(v / 1000)} tonelada${v > 1000 ? "s" : ""} levantada${v > 1000 ? "s" : ""}`;
  return `${fmt(v)} ${CONTADORES.find(c => c.id === k).nome.toLowerCase()}`;
}
// Famílias de movimento de uma trilha (dos treinos e das provas), para saber de quem é um marco
const FAM = {};
export function familiasDe(id) {
  if (FAM[id]) return FAM[id];
  const f = new Set(), add = (nome, un, carga) => { if (un === "km") f.add("km"); if (carga || un === "x") return f.add("ton"); if (un === "xc") un = "reps"; const c = familia(nome, un); if (c) f.add(c.id); };
  for (const ph of trackById(id)?.phases || []) {
    for (const [, exs] of ph.days || []) for (const ex of exs) add(ex[0], ex[5], ex[7]?.carga && !ex[7].corpo);
    for (const [n, , un] of ph.tests) add(n, un);
  }
  return (FAM[id] = f);
}
export function checarMarcos() {
  const t = totais(), novos = [];
  S.marcos ||= {};
  for (const [k, lista] of Object.entries(MARCOS)) lista.forEach((v, i) => {
    const key = `${k}:${v}`;
    if (S.marcos[key] || t[k] < v) return;
    S.marcos[key] = today();
    novos.push({ k, v, texto: textoMarco(k, v), corpo: novoCorpo({ grau: i >= 3 ? "elite" : "soldado", origem: `Marco: ${textoMarco(k, v)}`}) });
  });
  return novos;
}

// ---- contexto para títulos e atributos ------------------------------------------------------
// Semanas do jogo sem falta: total e a maior sequência. Semana sem dia cobrado (viagem, doença) não conta nem quebra.
function semanasPerfeitas() {
  const desde = S.trackSince || S.track?.startDate; if (!desde) return { total: 0, seguidas: 0 };
  let total = 0, seg = 0, seguidas = 0;
  for (let ws = weekStart(desde); addDays(ws, 6) < today(); ws = addDays(ws, 7)) {
    const dias = [...Array(7)].map((_, i) => addDays(ws, i)).filter(d => isObligated(d));
    if (!dias.length) continue;
    if (dias.every(d => S.days[d]?.workout?.done)) { total++; seguidas = Math.max(seguidas, ++seg); } else seg = 0;
  }
  return { total, seguidas };
}
// Maior número de missões entre uma entrada na Zona e a próxima (ou hoje), já fora dela
function missoesDepoisDaZona() {
  const zs = (S.debts || []).map(d => d.date).filter(meu).sort(); if (!zs.length) return 0;
  const feitas = meusDias().filter(([, r]) => r.workout?.done).map(([d]) => d);
  return Math.max(0, ...zs.map((z, i) => !zs[i + 1] && inPenalty() ? 0 : feitas.filter(d => d > z && (!zs[i + 1] || d < zs[i + 1])).length));
}
// Semanas seguidas com a média do peso dentro da faixa da meta (sem margem no Perfil, vale 1 kg para cada lado)
function semanasNoPeso() {
  const g = weightGoal(), ds = meusDias().filter(([, r]) => r.peso).map(([d]) => d).sort(); if (!g || !ds.length) return 0;
  const m = Math.max(1, g.margem);
  let seg = 0, melhor = 0;
  for (let ws = weekStart(ds[0]); addDays(ws, 6) < today(); ws = addDays(ws, 7)) {
    const dias = [...Array(7)].map((_, i) => addDays(ws, i)), ps = dias.map(d => S.days[d]?.peso).filter(Boolean);
    if (!ps.length) { if (!dias.some(d => emViagemDia(d))) seg = 0; continue; } // na viagem não tem balança: não conta nem quebra
    if (Math.abs(media(ps) - g.alvo) <= m + 1e-9) melhor = Math.max(melhor, ++seg); else seg = 0;
  }
  return melhor;
}
// Dias com a dieta registrada entre 80% e 100% da meta que valia (com a cota da Loja)
const diasNaDieta = () => meusDias().filter(([d, r]) => {
  const meta = (r.dietaMeta ?? S.profile?.metaKcal ?? 0) + cotaKcal(d); if (d >= today() || !r.meals || !meta) return false;
  const k = totalDieta(r.meals).kcal; return k >= meta * .8 && k <= meta;
}).length;
// O maior V que se manteve em 2 medições com 14 dias ou mais entre elas (a menor das duas)
function vFirme() {
  const vs = Object.keys(S.weekly || {}).filter(meu).sort().map(d => [d, valorEm("ombroCintura", d)]).filter(([, v]) => v);
  let m = 0;
  vs.forEach(([d, v], i) => vs.slice(i + 1).forEach(([e, u]) => { if (daysBetween(d, e) >= 14) m = Math.max(m, Math.min(v, u)); }));
  return Math.round(m * 100) / 100;
}
// Corrida e força na mesma missão: quantas com tudo no alvo, e o maior dia de corrida com a força toda no alvo
function combinadas() {
  let cheias = 0, centauro = 0;
  const km = {}; for (const f of feitosCorrida()) km[f.d] = (km[f.d] || 0) + f.km;
  for (const [d, rec] of meusDias()) {
    const w = rec.workout, itens = w?.done && !w.plano?.modo ? w.plano?.itens || [] : []; if (!itens.length) continue;
    const ok = e => Array.from({ length: itens[e].series }, (_, i) => w.sets?.[e]?.[i] === true).every(Boolean);
    const forca = itens.map((it, e) => e).filter(e => itens[e].un !== "min" && !tipoCorrida(itens[e].nome, itens[e].un)), corre = itens.some(it => tipoCorrida(it.nome, it.un));
    if (corre && forca.length && itens.every((_, e) => ok(e))) cheias++;
    if (forca.length && forca.every(ok)) centauro = Math.max(centauro, km[d] || 0);
  }
  return { cheias, centauro: Math.round(centauro * 10) / 10 };
}
const maiorCorrida = () => Math.max(pr("corrida") || 0, ...meusDias().map(([, r]) => r).flatMap(r => (r.extras || []).filter(e => e.gps && ehCorrida(e)).map(e => e.gps.km || 0)), 0);
// Melhor tempo de 10 km (min), pelas corridas rastreadas de 10 km ou mais, no ritmo médio delas
const melhor10k = () => { const t = meusDias().map(([, r]) => r).flatMap(r => (r.extras || []).filter(e => e.gps?.km >= 10 && ehCorrida(e) && e.dados?.tempo > 0).map(e => e.dados.tempo / e.gps.km * 10)); return t.length ? Math.min(...t) : 0; };

export function contexto() {
  const li = levelInfo(), feitos = meusDias().map(([, r]) => r).filter(r => r.workout?.done), t = totais(), sem = semanasPerfeitas(), comb = combinadas();
  const portoes = Object.values(S.portoes || {}).filter(p => p.status === "vencido"), venceu = k => S.nomeados?.[k]?.status === "vencido";
  const testes = Object.values(S.progress || {}).reduce((n, p) => n + (S.v25 ? p.vitorias || 0 : p.phase || 0), 0); // vitórias em Dungeon de Rank (a Medição não conta)
  return {
    t, li, nivel: li.level, rankIdx: RANK_ORDER.indexOf(li.rank), streak: S.game.bestStreak || 0, pr,
    semanas: sem.total, semanasSeg: sem.seguidas, semanasPeso: semanasNoPeso(), voltou: missoesDepoisDaZona(), diasDieta: diasNaDieta(),
    noites: meusDias().map(([, r]) => r).filter(r => r.cond?.sono >= 7 && r.cond.cama === "ok").length,
    chefes: testes + venceu("inferno") + venceu("trono"), inferno: venceu("inferno"), trono: venceu("trono"),
    portoes: portoes.length, vermelhos: portoes.filter(p => p.tipo === "vermelho").length,
    diasImpulso: Object.values(S.impulso?.dias || {}).filter(v => v > 0).length, diasRecorde: new Set((S.recordes || []).map(r => r.d)).size,
    kmMax: maiorCorrida(), min10k: melhor10k(), vFirme: vFirme(), comboCheio: comb.cheias, centauro: comb.centauro,
    sombras: (S.sombras || []).length, comandantes: (S.sombras || []).filter(s => s.cmd).length,
    cavaleiros: (S.sombras || []).filter(s => s.grau === "cavaleiro").length, cmdD: (S.sombras || []).some(s => s.cmd === "D"),
    classe: S.classe || null, desperto: desperto(), forma: RANKS_REG.indexOf(formaAtual()),
    antes6: feitos.filter(r => r.workout.in?.t && new Date(r.workout.in.t).getHours() < 6).length,
    chuva: feitos.filter(r => r.workout.indoor).length,
  };
}

// ---- títulos ---------------------------------------------------------------------------------
// 24 para todos e 24 de trilha (js/lista-titulos.js) e 9 por classe (js/classes/).
export const TITULOS = [...GERAIS, ...DE_TRILHA];
// Títulos das classes: 9 por classe, com as mesmas raridades e a mesma dificuldade (js/classes/). Só contam depois da
// mudança de classe.
const REGRA = {
  virar: { cond: c => c.desperto }, primeira: { prog: c => [c.sombras, 1] }, chefeD: { cond: c => c.cmdD }, dez: { prog: c => [c.sombras, 10] },
  cavaleiros: { prog: c => [c.cavaleiros, 5] }, vinteCinco: { cond: c => c.comandantes >= 1 && c.sombras >= 25, prog: c => [c.sombras, 25] },
  forma2e25: { cond: c => c.forma >= 1 && c.sombras >= 25, prog: c => [c.sombras, 25] }, chefes3: { prog: c => [c.comandantes, 3] },
  cem: { prog: c => [c.sombras, 100] }, rankS: { cond: c => c.desperto && c.rankIdx >= 5 },
};
for (const cl of CLASSES) for (const { regra, ...t } of cl.titulos) TITULOS.push({ ...t, classe: cl.id, ...REGRA[regra] });
// Modalidades de cada trilha: decidem quais títulos de trilha aparecem. As trilhas novas trazem as delas em `tags`.
// longa = meia ou maratona · curta = até 10 km · combo = força e corrida no mesmo dia · v = V shape · heavy = heavy lifting
export function tagsTrilha() {
  const g = new Set(ativas().flatMap(id => trackById(id)?.tags || []));
  if (g.has("corrida") && (g.has("calistenia") || g.has("academia"))) g.add("combo");
  return g;
}
const daTrilha = (t, g = tagsTrilha()) => !t.trilha || t.trilha.every(x => g.has(x));
export const tituloPorId = id => TITULOS.find(t => t.id === id && daTrilha(t)) || TITULOS.find(t => t.id === id) || null;
export const tituloVisivel = (t, tem = S.conquistas || {}) => t.classe ? t.classe === S.classe || !!tem[t.id] : daTrilha(t) || (!!tem[t.id] && tituloPorId(t.id) === t);
const cumpre = (t, c) => t.cond ? !!t.cond(c) : (([a, m]) => a >= m)(t.prog(c));
export const tituloAtual = () => tituloPorId(S.titulo) || null;
const maisRaro = l => [...l].sort((a, b) => ORDEM_RAR.indexOf(b.rar) - ORDEM_RAR.indexOf(a.rar))[0];

// 3.0: a régua dos títulos mudou. Sai o que não existe mais (os "rank X" por trilha) e o que ficou mais difícil, até
// cumprir a regra nova. O que já foi feito continua contando. Roda uma vez.
export const TITULOS_V = 3;
function migrarTitulos(c) {
  if (S.titulosV === TITULOS_V) return;
  S.titulosV = TITULOS_V;
  for (const id of Object.keys(S.conquistas)) { const t = tituloPorId(id); if (!t || (!t.classe && !cumpre(t, c))) delete S.conquistas[id]; }
  if (S.titulo && !S.conquistas[S.titulo]) S.titulo = maisRaro(TITULOS.filter(t => S.conquistas[t.id]))?.id || null;
}
// Confere os títulos. Os novos entram na lista; o título exibido troca sozinho se o novo for mais raro.
export function checarConquistas() {
  const c = contexto(), novos = [], g = tagsTrilha();
  S.conquistas ||= {};
  migrarTitulos(c);
  for (const t of TITULOS) {
    if (S.conquistas[t.id] || (t.classe && (t.classe !== S.classe || !desperto())) || !daTrilha(t, g) || !cumpre(t, c)) continue;
    S.conquistas[t.id] = today();
    novos.push(t);
  }
  const atual = tituloAtual(), melhor = maisRaro(novos);
  if (melhor && (!atual || ORDEM_RAR.indexOf(melhor.rar) > ORDEM_RAR.indexOf(atual.rar))) S.titulo = melhor.id;
  if (!S.titulo) S.titulo = "mais-fraco";
  return novos.filter(t => t.id !== "mais-fraco");
}
export const corRar = r => RAR[r]?.cor || "#9aa7b8";

// O número gravado no escudo do Tanque: o total da vida inteira na trilha
export function numeroVivo() {
  const t = totais(), id = S.track?.id;
  if (temTag("academia", id)) return { v: t.ton / 1000, un: "toneladas", dec: 1 };
  if (temTag("corrida", id) && !temTag("calistenia", id)) return { v: t.km, un: "km", dec: 1 };
  return { v: t.flexoes + t.agachamentos + t.abdominais + t.barras + t.mergulhos + t.remadas, un: "repetições", dec: 0 };
}

// ---- atributos da Janela de Status (10 a 100; 100 = nível de Monarca) ----------------------
const media = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const escala = f => 10 + Math.round(90 * Math.max(0, Math.min(1, f)));
// Corridas de verdade rastreadas por GPS, com tempo: [{ km, min, km1 }] (km1 = o 1 km mais rápido, em segundos)
const corridasGps = () => meusDias().map(([, r]) => r).flatMap(r => (r.extras || []).filter(e => e.gps && ehCorrida(e) && e.dados?.tempo > 0).map(e => ({ km: e.gps.km || 0, min: e.dados.tempo, km1: e.gps.km1 || null })));
// A corrida do rank S da trilha (tempos.js), já ajustada a idade e sexo. Sem corrida na trilha, a referência são os 10 km.
export function corridaS(g = tagsTrilha()) {
  const d = !g.has("corrida") ? 10 : g.has("maratona") ? 42 : g.has("longa") ? 21 : 10, so = g.has("corrida") && !g.has("calistenia") && !g.has("academia");
  const [un, min] = TEMPOS[so ? "corrida" : "combinada"][d].S;
  return { km: DIST[un], min: ajustado(min), nome: { 10: "10 km", 21: "meia maratona", 42: "maratona" }[d] };
}
const LENTO = 8;              // min/km: daqui para cima o ritmo vale zero
const KM1 = { zero: 420, s: 190 }; // melhor 1 km, em segundos: 7:00 vale zero, 3:10 é o rank S
// O 1 km mais rápido no GPS. Percurso sem essa medida (app antigo): o ritmo médio, que nunca é melhor que o melhor km.
export function melhorKm() {
  const l = corridasGps().filter(c => c.km >= 1).map(c => c.km1 || c.min * 60 / c.km); return l.length ? Math.min(...l) : null;
}
// Melhor ritmo projetado para a distância do rank S (fórmula de Riegel), só de corridas com pelo menos 1/5 dela (3 km no mínimo)
function ritmoProjetado(alvo) {
  const l = corridasGps().filter(c => c.km >= Math.max(3, alvo.km / 5)).map(c => c.km >= alvo.km ? c.min / c.km : c.min * (alvo.km / c.km) ** 1.06 / alvo.km);
  return l.length ? Math.min(...l) : null;
}
export function atributos() {
  const t = today(), g = tagsTrilha(), soCorrida = g.has("corrida") && !g.has("calistenia") && !g.has("academia"), fem = S.profile?.sexo === "feminino" ? FEM : 1;
  const lim = x => Math.max(0, Math.min(1, x));
  const metasS = { flexoes: 100, mergulhos: 50, barra: 30, agachamentos: 300, abdominais: 300, prancha: 300 };
  const cal = media(Object.entries(metasS).map(([k, m]) => Math.min(1, (pr(k) || 0) / m)));
  // calistenia V: as provas do rank S dela (a carga extra parte do peso do corpo: 1× vale zero)
  const calV = g.has("v") && g.has("calistenia") ? media(trackById("calistenia-v").phases.at(-1).tests.map(([n, m, un]) => un === "xc" ? lim(((pr(TEST_KEY[n]) || 0) - 1) / (m - 1)) : Math.min(1, (pr(TEST_KEY[n]) || 0) / m))) : 0;
  // academia (× o peso): de 60% da meta do rank D (quem nunca treinou já levanta isso) até a meta do S
  const fasesG = trackById(g.has("heavy") ? "academia-heavy" : "academia").phases, provasS = fasesG.at(-1)?.tests || [];
  const gym = media(provasS.map(([n, m], i) => { const b = .6 * fasesG[0].tests[i][1]; return lim(((pr(TEST_KEY[n]) || 0) - b) / (m - b)); }));
  const km1 = soCorrida ? melhorKm() : null, forca = soCorrida ? (km1 ? lim((KM1.zero * fem - km1) / ((KM1.zero - KM1.s) * fem)) : 0) : Math.max(cal, calV, gym);
  // AGI: até 80 pontos pela maior corrida sem parar (GPS; caminhada não conta) e 20 pelo ritmo, rumo ao rank S da trilha
  const alvo = corridaS(g), kmMax = maiorCorrida(), rit = ritmoProjetado(alvo), ritS = alvo.min / alvo.km;
  const agi = .8 * lim(kmMax / (alvo.km - .15)) + .2 * (rit ? lim((LENTO - rit) / (LENTO - ritS)) : 0); // 0,15 km: a folga normal do GPS
  const p0 = S.profile?.pesoInicial, meta = weightGoal()?.alvo, pa = weightOn(t);
  const vit = p0 && meta && p0 !== meta ? (p0 - pa) / (p0 - meta) : 0;
  const ult = n => [...Array(n)].map((_, i) => addDays(t, -i - 1));
  const metaK = S.profile?.metaKcal;
  // dieta: últimos 60 dias (ou desde o começo do jogo), cada dia com a meta que valia nele
  const nPer = Math.max(1, Math.min(60, S.profile?.criado ? daysBetween(S.profile.criado, t) : 60));
  const per = metaK ? ult(nPer).filter(d => { const k = totalDieta(S.days[d]?.meals || mealsOf(d)).kcal;
    return k > 0 && k <= (S.days[d]?.dietaMeta ?? metaK) + cotaKcal(d); }).length / nPer : 0;
  const est = inteligencia(t);
  const obrig = ult(90).filter(d => isObligated(d));
  const dis = obrig.length ? obrig.filter(d => S.days[d]?.workout?.done).length / obrig.length : 0;
  return [
    { id: "FOR", nome: "Força", v: escala(forca), como: soCorrida ? `Seu 1 km mais rápido no GPS (${km1 ? ritmo(km1 / 60) : "ainda nenhum"}) rumo a ${ritmo(KM1.s * fem / 60)}, o do rank S.` : "Seus máximos de calistenia ou de academia (vale o maior) comparados às metas do rank S." },
    { id: "AGI", nome: "Agilidade", v: escala(agi), como: `Rumo à corrida do rank S${g.has("corrida") ? " da sua trilha" : ""} (${alvo.nome}${g.has("corrida") ? "" : ", a referência de quem não corre na trilha"}): até 80 pontos pela maior distância sem parar (${fmt(kmMax, 1)} de ${fmt(alvo.km, 1)} km) e o resto pelo ritmo (${rit ? `${ritmo(rit)}, projetado para a distância toda` : "ainda sem corrida longa o bastante no GPS"}; meta ${ritmo(ritS)}). Caminhada e trilha não contam.` },
    { id: "INT", nome: "Inteligência", v: escala(est.v), como: est.partes.length ? `Salão do Saber: ${est.partes.map(p => `${p.tipo === "anki" ? "Anki" : "leitura"} em ${Math.round(p.reg * 100)}% dos dias de estudo dos últimos 30 (${p.seq} seguidos)`).join(" e ")}. A regularidade vale 80% e a sequência, 20%.` : "A sua regularidade na leitura e no Anki. Comece no Salão do Saber (menu Mais)." },
    { id: "VIT", nome: "Vitalidade", v: escala(vit), como: meta ? "Quanto do caminho até o seu peso-meta você já percorreu." : "Defina um peso-meta no Perfil." },
    { id: "PER", nome: "Percepção", v: escala(per), como: `Dias dentro da meta de calorias nos últimos ${nPer < 60 ? `${nPer} (desde o começo; a conta vai até 60)` : 60}, cada um com a meta que valia nele.` },
    { id: "DIS", nome: "Disciplina", v: escala(dis), como: "Missões cumpridas nos dias cobrados dos últimos 90." },
  ];
}

// ---- relatório semanal do Sistema -------------------------------------------------------------
export function relatorio(ws) {
  const we = addDays(ws, 6), dias = [...Array(7)].map((_, i) => addDays(ws, i));
  const log = S.game.log.filter(l => l.d >= ws && l.d <= we);
  const depois = S.game.log.filter(l => l.d > we).reduce((n, l) => n + l.xp, 0);
  const xpFim = S.game.xp - depois, xp = log.reduce((n, l) => n + l.xp, 0);
  const nivelDe = x => levelInfo(Math.max(0, x)).level;
  const pesos = dias.map(d => S.days[d]?.peso).filter(Boolean);
  const t = totais(we, ws), ant = totais(addDays(ws, -1), addDays(ws, -7));
  return {
    ws, we, missoes: dias.filter(d => S.days[d]?.workout?.done && meu(d)).length, cobradas: dias.filter(d => isObligated(d)).length,
    faltas: (S.debts || []).filter(x => x.date >= ws && x.date <= we).length,
    xp, ouro: log.reduce((n, l) => n + Math.max(0, l.gold), 0), nivelIni: nivelDe(xpFim - xp), nivelFim: nivelDe(xpFim),
    t, ant, recordes: (S.recordes || []).filter(r => r.d >= ws && r.d <= we),
    peso: pesos.length >= 2 ? pesos[pesos.length - 1] - pesos[0] : null,
    portao: S.portoes?.[ws] || null, sombras: (S.sombras || []).filter(s => s.d >= ws && s.d <= we).length,
    titulos: Object.entries(S.conquistas || {}).filter(([, d]) => d >= ws && d <= we).map(([id]) => tituloPorId(id)).filter(Boolean),
    impulsos: Object.entries(S.impulso?.dias || {}).filter(([d]) => d >= ws && d <= we).reduce((n, [, v]) => n + v, 0),
  };
}
// Relatório da semana que acabou, se ainda não foi visto (uma vez por semana, ao abrir o app)
export function relatorioPendente() {
  const atual = weekStart(), ws = addDays(atual, -7);
  if (S.relatorioVisto === atual) return null;
  if (!S.game.log.some(l => l.d >= ws && l.d < atual)) { S.relatorioVisto = atual; return null; }
  S.relatorioVisto = atual;
  return relatorio(ws);
}
