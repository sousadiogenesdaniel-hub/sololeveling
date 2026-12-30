// Motor das dungeons (3.0): monta o desafio com os exercícios da trilha, o volume pelos seus máximos e o tempo pelo volume.
// 1) lê o jogador (trilha, rank, máximos, corrida, treino de hoje e de ontem); 2) sorteia o formato pela trilha;
// 3) escolhe os exercícios (pelo menos dois grupos, liberados no rank, fugindo do grupo mais pesado do dia);
// 4) volume total de 3×, 3,5× ou 4× o máximo (Comum, Difícil, Brutal), com teto de 5 min de trabalho por exercício;
// 5) tempo: o trabalho ocupa 50, 60 ou 70% do limite; 6) ajuste automático (S.dgAjuste, de 0,8 a 1,3).
// Só sabe gerar: abrir, entrar, vencer e pagar ficam em portoes.js. Um desafio = { modo, titulo, desc, limite, itens,
// equip, motor: 2, ... }. Item: { nome, alvo, un: reps|s } · rodada: { un: "rodada", partes: [...] } · corrida pelo GPS
// dentro da dungeon: { un: "m", corre: true, alvo (metros), ate (segundos, se tiver tempo) }.
import { S } from "./store.js";
import { today, addDays } from "./util.js";
import { levelInfo, weightOn, RANK_ORDER } from "./game.js";
import { pr, currentTrack, temTag, combinada, testKey, workoutFor, ehTempo, ehCarga } from "./tracks.js";
import { DIST, minDe, tempoTxt } from "./tempos.js";

export const MOTOR = 2;
export const VOLUME = { comum: 3, dificil: 3.5, brutal: 4 }, DENSIDADE = { comum: .5, dificil: .6, brutal: .7 };
export const JANELA = { normal: [15, 30], vermelho: [30, 40], emergencia: [8, 12] };
export const AJUSTE = { min: .8, max: 1.3, sobe: 1.04, sobeRitmo: 1.02, desce: .94, folga: .15 };
const TETO_S = 300, TETO_DENS = .88, LEVE = .7;
const APERTO = { relogio: 1.25, circuito: 1.25 }; // nesses dois o descanso é livre e um exercício descansa o outro: o tempo é mais justo
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
const r = Math.random, sorteia = a => a[Math.floor(r() * a.length)];
function peso(pares) { // [[valor, peso]…]
  let n = r() * pares.reduce((s, [, p]) => s + p, 0);
  for (const [v, p] of pares) if ((n -= p) < 0) return v;
  return pares.at(-1)[0];
}
const kgTxt = v => String(Math.round(v * 10) / 10).replace(".", ",");
const arred = (v, passo) => Math.max(passo, Math.round(v / passo) * passo);
const kmTxt = m => m >= 1000 ? `${kgTxt(m / 1000)} km` : `${m} m`;

// ---- banco de exercícios -------------------------------------------------------------------------
// g: grupo · s: segundos de trabalho por repetição (nos de poucas repetições, já com o respiro) · un "s": sustentação ·
// eq: o que precisa · deriva: de onde vem o máximo quando o exercício não tem prova · min: menor máximo que libera
const B = {
  flexoes: { nome: "Flexões", g: "empurrar", s: 2, min: 5 },
  diamante: { nome: "Flexões diamante", g: "empurrar", s: 2.5, deriva: ["flexoes", .6], min: 5 },
  mergulhos: { nome: "Mergulhos nas paralelas", g: "empurrar", s: 3, eq: "paralelas", min: 4 },
  pike: { nome: "Flexões pike", g: "ombro", s: 3.5, min: 4 },
  pikeAlto: { nome: "Flexões pike com os pés no banco", g: "ombro", s: 4, eq: "banco", min: 5 },
  parada: { nome: "Parada de mão na parede", g: "ombro", s: 1, un: "s", min: 20, prova: true },
  remadas: { nome: "Remadas australianas", g: "puxar", s: 3, eq: "paralelas", min: 5 },
  barra: { nome: "Barras fixas", g: "puxar", s: 5, eq: "barra", min: 3 },
  barraPeito: { nome: "Barras até o peito", g: "puxar", s: 6, eq: "barra", min: 3, prova: true },
  suspensao: { nome: "Suspensão na barra", g: "puxar", s: 1, un: "s", eq: "barra", deriva: ["prancha", .35], teto: 90, min: 15 },
  mochila: { nome: "Remadas curvadas com a mochila", g: "puxar", s: 3, deriva: ["remadas", 1.4], min: 5, sem: true },
  superman: { nome: "Superman com pausa de 2 s", g: "puxar", s: 3.5, deriva: ["abdominais", .35], teto: 45, min: 8, sem: true },
  agachamentos: { nome: "Agachamentos", g: "pernas", s: 2, min: 15 },
  salto: { nome: "Agachamentos com salto", g: "pernas", s: 2.5, deriva: ["agachamentos", .3], teto: 60, min: 8 },
  afundos: { nome: "Afundos alternados (somando as duas pernas)", g: "pernas", s: 2, deriva: ["agachamentos", .55], teto: 120, min: 10 },
  pistola: { nome: "Agachamentos pistola (cada perna)", g: "pernas", s: 8, min: 3, prova: true },
  panturrilha: { nome: "Elevações de panturrilha", g: "pernas", s: 1.5, deriva: ["agachamentos", .6], teto: 120, min: 15 },
  ponte: { nome: "Pontes de glúteo unilaterais (cada perna)", g: "pernas", s: 4, deriva: ["agachamentos", .2], teto: 40, min: 6 },
  cadeira: { nome: "Cadeira na parede", g: "pernas", s: 1, un: "s", deriva: ["prancha", .8], teto: 180, min: 25 },
  abdominais: { nome: "Abdominais supra", g: "core", s: 2, min: 12 },
  joelhos: { nome: "Elevações de joelhos nas paralelas", g: "core", s: 3, eq: "paralelas", min: 5 },
  pernasRetas: { nome: "Elevações de pernas retas nas paralelas", g: "core", s: 3.5, eq: "paralelas", min: 5 },
  deitado: { nome: "Elevações de pernas deitado", g: "core", s: 3, deriva: ["abdominais", .35], teto: 60, min: 8 },
  escalador: { nome: "Escaladores (somando as duas pernas)", g: "core", s: 1, deriva: ["abdominais", 1], teto: 160, min: 20 },
  prancha: { nome: "Prancha", g: "core", s: 1, un: "s", min: 25 },
  lateral: { nome: "Prancha lateral (cada lado)", g: "core", s: 2, un: "s", deriva: ["prancha", .45], teto: 90, min: 15 },
  oca: { nome: "Prancha oca", g: "core", s: 1, un: "s", deriva: ["prancha", .4], teto: 90, min: 15 },
  lsit: { nome: "L-sit nas paralelas", g: "core", s: 1.5, un: "s", eq: "paralelas", min: 10, prova: true },
  burpees: { nome: "Burpees", g: "corpo", s: 4.5, deriva: ["flexoes", .5], teto: 40, min: 5 },
  // academia: levantamentos das provas, com carga pelo máximo estimado
  supino: { nome: "Supino reto", g: "empurrar", gym: true },
  agachamentoBarra: { nome: "Agachamento livre", g: "pernas", gym: true },
  terra: { nome: "Levantamento terra", g: "pernas", gym: true },
  desenvolvimento: { nome: "Desenvolvimento em pé", g: "ombro", gym: true },
  remadaBarra: { nome: "Remada curvada", g: "puxar", gym: true },
};
// Circuito da academia: máquinas e halteres, com a carga do treino do jogador
const MAQUINAS = [["Leg press 45°", "pernas", 5], ["Puxada frontal na polia", "puxar", 2.5], ["Supino inclinado com halteres", "empurrar", 2, true],
  ["Elevação lateral com halteres", "ombro", 1, true], ["Cadeira extensora", "pernas", 2.5], ["Face pull na polia", "ombro", 2.5], ["Tríceps na polia com corda", "empurrar", 2.5]];
const HABIL = { muscleUp: "Muscle ups", hspu: "Handstand push ups na parede", bandeiraAberta: "Human flag com pernas abertas (cada lado)", bandeira: "Human flag completa (cada lado)" };

// Máximo típico de quem está em cada rank (E a S), para quem não tem nem registro nem meta na trilha
const GERAL = { flexoes: [12, 25, 40, 55, 75, 100], mergulhos: [5, 12, 18, 25, 35, 50], remadas: [9, 18, 22, 26, 30, 35], barra: [1, 3, 5, 12, 20, 30],
  agachamentos: [35, 75, 120, 160, 200, 300], abdominais: [30, 60, 100, 160, 200, 300], prancha: [45, 90, 120, 180, 240, 300], joelhos: [8, 15, 20, 25, 30, 35],
  pernasRetas: [0, 5, 8, 12, 20, 25], pike: [5, 10, 16, 20, 25, 30], pikeAlto: [0, 6, 10, 14, 18, 22] };
// Metade da prova da D para quem ainda é E; a meta do rank já vencido para os outros
const META_KG = { supino: .75, agachamentoBarra: 1, terra: 1.3, desenvolvimento: .5, remadaBarra: .6 };

// ---- 1) o jogador ----------------------------------------------------------------------------------
export const grupoDe = nome => /pike|desenvolvimento|elevação lateral|parada de mão|handstand|face pull/i.test(nome) ? "ombro"
  : /abdominal|prancha|joelhos|pernas retas|l-sit|hollow|canivete|human flag/i.test(nome) ? "core"
  : /agach|afundo|leg press|cadeira|panturr|subida no banco|ponte|stiff|terra|pélvica|corrida|trote|forte \+/i.test(nome) ? "pernas"
  : /flex[aã]o|flexões|supino|mergulho|tríceps|peck deck/i.test(nome) ? "empurrar"
  : /barra|remada|puxada|muscle|rosca|suspens|lever|crucifixo inverso/i.test(nome) ? "puxar" : null;
const LONGO_TIRO = it => it.corrida === "longao" || /corrida longa|longão|tiro|forte \+|sprint/i.test(it.nome);
function maisPesado(itens = []) {
  const n = {}; for (const it of itens) { const g = grupoDe(it.nome); if (g && g !== "core") n[g] = (n[g] || 0) + (it.series || 1); }
  return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
}
// Corridas dos últimos `dias` dias: { km, min } (min só pelo GPS com tempo)
function corridas(t, dias) {
  const l = [];
  for (let i = 0; i <= dias; i++) {
    const rec = S.days[addDays(t, -i)]; if (!rec) continue;
    for (const e of rec.extras || []) if (e.gps?.tipo === "corrida" && e.gps.km > 0) l.push({ km: e.gps.km, min: e.dados?.tempo || 0, km1: e.gps.km1 || 0, i });
    for (const w of [rec.workout, rec.treino2]) if (w?.done) (w.plano?.itens || []).forEach((it, e) => {
      if (it.un === "km" && /corrida/i.test(it.nome) && w.sets?.[e]?.[0] && !(rec.extras || []).some(x => x.missao)) l.push({ km: it.alvo * (w.sets[e][0] === "low" ? .8 : 1), min: 0, i });
    });
  }
  return l;
}
const RITMO_RANK = [8, 7, 6.2, 5.6, 4.9, 4.4]; // min/km de um esforço de 5 km, sem histórico
export function lerJogador(t = today()) {
  const tr = currentTrack(), id = tr?.id, li = levelInfo(), rank = Math.max(0, RANK_ORDER.indexOf(li.rank));
  const corre = temTag("corrida", id), forca = temTag("academia", id) ? (temTag("heavy", id) ? "heavy" : "acav") : temTag("calistenia", id) ? (temTag("v", id) ? "calv" : "cal") : "corrida";
  const l90 = corridas(t, 90), l30 = l90.filter(c => c.i <= 30), longa30 = l30.reduce((m, c) => Math.max(m, c.km), 0), semana = l90.filter(c => c.i < 7).reduce((n, c) => n + c.km, 0);
  // melhores esforços → projeção (Riegel): do 1 km para cima com expoente mais pesado, por ser curto
  const esf = l90.filter(c => c.km >= 1.5 && c.min > 0 && c.min / c.km < 10 && c.min / c.km > 2.7).map(c => ({ d: c.km, t: c.min, e: 1.06 }));
  for (const c of l90) if (c.km1 > 160 && c.km1 < 600) esf.push({ d: 1, t: c.km1 / 60, e: 1.08 });
  for (const k of ["t10", "t21", "t42"]) if (pr(k)) esf.push({ d: DIST[k], t: minDe(pr(k), k), e: 1.06 });
  const base = { d: 5, t: RITMO_RANK[rank] * 5, e: 1.06 };
  const projetar = km => Math.min(...(esf.length ? esf : [base]).map(x => x.t * (km / x.d) ** (km < x.d ? 1.06 : x.e)));
  const metaKm = (tr?.phases || []).slice(0, rank).flatMap(ph => ph.tests).filter(([, , un]) => un === "km").at(-1)?.[1]; // sem corrida em 30 dias: metade da prova, até 3 km
  const longa = longa30 || Math.min(3, (pr("corrida") || metaKm || 2) * .5);
  const plano = d => { const w = S.days[d]?.workout; return w?.plano || (d === t ? workoutFor(d) : null); };
  const hoje = plano(t), ontem = plano(addDays(t, -1));
  return { id, forca, corre, comb: combinada(id), maratona: temTag("maratona", id), rank, longa, semana, projetar, temCorrida: esf.length > 0,
    ajuste: lim(S.dgAjuste || 1, AJUSTE.min, AJUSTE.max), leve: !!hoje?.leve, hoje: maisPesado(hoje?.itens), ontem: maisPesado(ontem?.itens),
    diaCorrida: (hoje?.itens || []).some(LONGO_TIRO), peso: weightOn(t), fases: tr?.phases || [], cargas: S.cargas || {} };
}
// Máximo de um exercício: o registro; sem ele, a meta do rank já vencido na trilha; senão, uma parte da próxima meta
export function maximo(k, J = lerJogador()) {
  const b = B[k]; if (b?.deriva) return Math.min(b.teto || 1e9, maximo(b.deriva[0], J) * b.deriva[1]);
  const v = pr(k); if (v > 0) return v;
  if (k === "barra" && pr("barraPeso")) return Math.max(1, (pr("barraPeso") - 1) * 30);
  if (k === "mergulhos" && pr("mergulhoPeso")) return Math.max(4, (pr("mergulhoPeso") - 1) * 30);
  if (b?.prova) return 0; // habilidade: só com registro
  for (let i = Math.min(J.rank, J.fases.length) - 1; i >= 0; i--) { const x = J.fases[i].tests.find(([n]) => testKey(n) === k); if (x) return x[1]; }
  for (let i = J.rank; i < J.fases.length; i++) { const x = J.fases[i].tests.find(([n]) => testKey(n) === k); if (x) return Math.floor(x[1] * (i === J.rank ? .5 : .35)); }
  return Math.floor((GERAL[k]?.[J.rank] || 0) * ({ cal: 1, calv: .9, acav: .65, heavy: .6, corrida: .5 }[J.forca]));
}
// Máximo estimado de um levantamento, em kg
export function maxKg(k, J = lerJogador()) {
  if (S.pr?.[k]?.kg) return S.pr[k].kg;
  const deK = i => J.fases[i]?.tests.find(([n]) => testKey(n) === k)?.[1];
  for (let i = Math.min(J.rank, J.fases.length) - 1; i >= 0; i--) if (deK(i)) return deK(i) * J.peso;
  return META_KG[k] * .8 * J.peso;
}

// A prova em que o jogador está mais longe do próximo rank: { key, corre }
export function pontoFraco(J = lerJogador()) {
  const ph = J.fases[Math.min(J.rank, J.fases.length - 1)]; if (!ph) return null;
  const l = ph.tests.map(([n, meta, un]) => {
    const key = testKey(n), corre = un === "km" || ehTempo(un);
    let v = pr(key) || 0;
    if (!v) v = corre ? (un === "km" ? J.longa : 60 * DIST[un] / J.projetar(DIST[un])) : ehCarga(un) ? (un === "x" ? maxKg(key, J) / J.peso : 1) : maximo(key, J);
    if (un === "xc") return { key, corre, f: Math.max(0, v - 1) / Math.max(.01, meta - 1) };
    return { key, corre, f: (v / meta) ** (ehTempo(un) ? 3 : 1) };
  });
  return l.sort((a, b) => a.f - b.f)[0] || null;
}
// Exercício do banco que trabalha uma prova (com e sem equipamento)
const APOIO = { muscleUp: "barra", barraPeito: "barra", hspu: "pikeAlto", hspuLivre: "pikeAlto", parada: "pike", bandeira: "lateral", bandeiraAberta: "lateral", umBraco: "diamante",
  barraPeso: "barra", mergulhoPeso: "mergulhos", pistola: "afundos" };
const APOIO_SEM = { barra: "mochila", barraPeito: "mochila", muscleUp: "mochila", remadas: "mochila", barraPeso: "mochila", remadaBarra: "mochila", mergulhos: "diamante", mergulhoPeso: "diamante",
  joelhos: "deitado", pernasRetas: "deitado", lsit: "oca", pikeAlto: "pike", hspu: "pike", supino: "flexoes", desenvolvimento: "pike", agachamentoBarra: "salto", terra: "ponte" };

// ---- 3) escolha dos exercícios ---------------------------------------------------------------------
const FOCO = {
  cal: { flexoes: 1, mergulhos: 1, diamante: .4, pike: .5, remadas: .8, barra: 1.3, barraPeito: .5, agachamentos: 1, salto: .5, afundos: .5, pistola: .6, abdominais: .7, joelhos: .8, pernasRetas: .8, burpees: .5 },
  calv: { pike: 1, pikeAlto: 1.1, barra: 1.4, remadas: 1, barraPeito: .4, mergulhos: 1, flexoes: .6, joelhos: .5, pernasRetas: .5, pistola: .4, afundos: .3, burpees: .2 },
  corrida: { afundos: 1.1, agachamentos: .8, panturrilha: 1, ponte: .8, salto: .6, abdominais: .7, escalador: .8, deitado: .5, burpees: .5, flexoes: .3 },
  sem: { flexoes: 1, diamante: .6, pike: .8, mochila: .9, superman: .5, agachamentos: 1, salto: .7, afundos: .8, abdominais: .8, deitado: .6, escalador: .6, burpees: .8 },
};
const SEGURA = { com: { prancha: 1, lateral: .7, oca: .7, lsit: .8, parada: .7, suspensao: .7, cadeira: .7 }, sem: { prancha: 1, lateral: .8, oca: .8, cadeira: .9 } };
const usa = (id, J, sem) => { const b = B[id]; return !b.gym && !(sem && b.eq) && maximo(id, J) >= (b.min || 1); };
const pernaHoje = (g, J) => J.diaCorrida && (g === "pernas" || g === "corpo");
// Sorteia sem repetir grupo enquanto der. `ja` = os que já estão dentro
function escolher(tabela, n, J, sem, ja = []) {
  const out = [...ja];
  while (out.length < n) {
    const grupos = new Set(out.map(id => B[id].g));
    let l = Object.entries(tabela).filter(([id]) => !out.includes(id) && usa(id, J, sem) && !pernaHoje(B[id].g, J));
    const novos = l.filter(([id]) => !grupos.has(B[id].g) && B[id].g !== J.hoje);
    if (novos.length) l = novos;
    else { const semRepetir = l.filter(([id]) => !grupos.has(B[id].g)); if (semRepetir.length) l = semRepetir; }
    if (!l.length) break;
    out.push(peso(l.map(([id, p]) => [id, p * (B[id].g === J.ontem ? .4 : 1) * (J.rank >= 4 && ["remadas", "agachamentos", "abdominais"].includes(id) ? .5 : 1)])));
  }
  return out;
}
const doBanco = (id, J) => { const b = B[id]; return { id, nome: b.nome, g: b.g, s: b.s, un: b.un || "reps", m: maximo(id, J), eq: b.eq }; };
// Levantamento com carga (fração do máximo): m = reps que ele aguenta nela (Epley)
function doFerro(k, frac, s, J) {
  const kg = arred(maxKg(k, J) * frac, 2.5);
  return { id: k, nome: `${B[k].nome} com ${kgTxt(kg)} kg`, curto: `${B[k].nome.toLowerCase()} com ${kgTxt(kg)} kg`, g: B[k].g, s, un: "reps", m: Math.floor(30 * (1 / frac - 1)), kg, eq: "academia", teto: 420 };
}
function escolherFerro(n, J, fraco) {
  const lista = (J.forca === "heavy" ? ["supino", "agachamentoBarra", "terra", "desenvolvimento"] : ["supino", "agachamentoBarra", "desenvolvimento", "remadaBarra"]).filter(k => !pernaHoje(B[k].g, J));
  const foco = J.forca === "heavy" ? {} : { desenvolvimento: 1.4, remadaBarra: 1.4 }, out = fraco && B[fraco]?.gym && lista.includes(fraco) ? [fraco] : [];
  while (out.length < Math.min(n, lista.length)) {
    const gr = new Set(out.map(k => B[k].g)), livre = lista.filter(k => !out.includes(k));
    let l = livre.filter(k => !gr.has(B[k].g) && B[k].g !== J.hoje); if (!l.length) l = livre.filter(k => !gr.has(B[k].g)); if (!l.length) l = livre;
    out.push(peso(l.map(k => [k, (foco[k] || 1) * (B[k].g === J.ontem ? .4 : 1)])));
  }
  return out;
}

// ---- 4 e 5) volume e tempo -------------------------------------------------------------------------
// Densidade = quanto do tempo é trabalho. Volume abaixo do cheio (teto de 5 min, ou dungeon curta) é relativamente mais
// fácil: a densidade sobe junto. O ajuste automático mexe no volume e deixa o tempo como estaria.
const cheio = (x, C) => VOLUME[C.dif] * x.m * C.a;
const volume = (x, C) => Math.min(cheio(x, C), (x.teto || TETO_S) / x.s * C.a) * C.L;
const dens = (x, v, C) => { const rel = v / (cheio(x, C) || 1), d = DENSIDADE[C.dif] * C.a * (C.aperto || 1); return lim(rel <= 1 ? d * (1 + (1 - rel) * .6) : d * (1 - (rel - 1) * .35), .3, TETO_DENS); };
const minutos = (its, C) => its.reduce((n, [x, v]) => n + v * x.s / dens(x, v, C), 0) / 60;
const bonito = v => v >= 60 ? Math.round(v / 5) * 5 : Math.max(1, Math.round(v));
// Faz o volume caber na duração da dungeon. Devolve [[exercício, total]…]
function encaixar(exs, C, [a, b]) {
  let its = exs.map(x => [x, volume(x, C)]);
  const f0 = () => minutos(its, C), alvo = f0() > b ? b * .95 : f0() < a ? a * 1.03 : 0;
  if (alvo) for (let i = 0; i < 40; i++) { const t = f0(); if (Math.abs(t - alvo) < .15) break; const f = (alvo / t) ** .8; its = its.map(([x, v]) => [x, Math.min(v * f, cheio(x, C) * 1.9)]); }
  return its;
}
const LEV = (j, C) => C.L < 1 ? [j[0] * LEVE, j[1]] : j; // semana leve: pode ficar mais curta

const parte = (x, q) => ({ nome: x.nome, alvo: q, un: x.un, ...(x.kg ? { kg: x.kg * (x.halter ? 2 : 1) } : {}), ...(x.carga ? { carga: true } : {}) });
// "1 flexões pike" → "1 flexão pike": singular das palavras até a primeira preposição
function singular(nome) {
  let fim = false;
  return nome.split(" ").map(p => { fim ||= /^(de|da|na|nas|no|nos|com|até|o|em|\(.*)$/.test(p); return fim ? p : p.replace(/ões$/, "ão").replace(/ais$/, "al").replace(/ores$/, "or").replace(/s$/, ""); }).join(" ");
}
const curto = (x, q) => { const n = x.curto || x.nome.toLowerCase(); return x.un === "s" ? `${q} s de ${n}` : x.kg || x.carga ? `${q}× ${n}` : `${q} ${q === 1 ? singular(n) : n}`; };
const rodada = (rot, l) => ({ nome: `${rot}: ${l.map(([x, q]) => curto(x, q)).join(" · ")}`, alvo: 1, un: "rodada", partes: l.map(([x, q]) => parte(x, q)) });
const equipDe = exs => [...new Set(exs.map(x => x.eq).filter(Boolean))];

// ---- formatos de força -----------------------------------------------------------------------------
function junta(exs, C, jan, mais, max = 5) { // acrescenta exercícios até dar a duração mínima
  let l = exs;
  while (l.length < max && minutos(l.map(x => [x, volume(x, C)]), C) < jan[0]) { const n = mais(l); if (!n) break; l = [...l, n]; }
  return l;
}
function banco(C) { // tabela do banco e quem é o primeiro (a Red começa pelo ponto fraco)
  const { J, sem } = C, tab = sem ? (J.forca === "corrida" ? FOCO.corrida : FOCO.sem) : FOCO[J.forca] || FOCO.cal;
  let p = C.fraco && !C.fraco.corre ? C.fraco.key : null;
  if (p && !B[p]) p = APOIO[p];
  if (p && !sem && B[p] && !usa(p, J, false)) p = APOIO[p];
  if (p && sem && (B[p]?.eq || B[p]?.gym || !usa(p, J, true))) p = APOIO_SEM[p];
  return { tab, primeiro: p && B[p] && !B[p].gym && usa(p, J, sem) && !pernaHoje(B[p].g, J) ? p : null };
}
const ferro = C => !C.sem && ["heavy", "acav"].includes(C.J.forca);
function exsRelogio(C, n) {
  const { J, sem } = C;
  if (ferro(C)) {
    const ks = escolherFerro(n - 1, J, C.fraco?.key), exs = ks.map(k => doFerro(k, .7, 8, J));
    const extra = maximo("barra", J) >= 3 && C.fraco?.key?.startsWith("barra") ? "barra" : peso([["barra", maximo("barra", J) >= 3 && !ks.some(k => B[k].g === "puxar") ? 1 : 0], ["prancha", .7], ["abdominais", .7], ["joelhos", .5]]);
    return { exs: [...exs, doBanco(extra, J)], mais: l => { const falta = escolherFerro(4, J).find(k => !l.some(x => x.id === k)); return falta ? doFerro(falta, .7, 8, J) : null; } };
  }
  const { tab, primeiro } = banco(C), ids = escolher(tab, n, J, sem, primeiro ? [primeiro] : []);
  return { exs: ids.map(id => doBanco(id, J)), mais: l => { const id = escolher(tab, l.length + 1, J, sem, l.map(x => x.id)).at(-1); return id && !l.some(x => x.id === id) ? doBanco(id, J) : null; } };
}
const N_EX = { normal: 3, vermelho: 4, emergencia: 2 };
function relogio(C0) {
  const C = { ...C0, aperto: APERTO.relogio };
  const jan = LEV(JANELA[C.tipo], C), { exs, mais } = exsRelogio(C, N_EX[C.tipo] + (C.tipo !== "vermelho" && r() < .35 ? 1 : 0));
  const its = encaixar(junta(exs, C, jan, mais), C, jan).map(([x, v]) => [x, bonito(v)]);
  return { modo: "relogio", titulo: "Contra o relógio", exs, its, limite: Math.ceil(minutos(its, C)),
    desc: "Complete o total de cada exercício, em quantas séries quiser, antes do tempo acabar.",
    itens: its.map(([x, q]) => ({ ...parte(x, q), ...(x.un === "s" ? { nome: `${x.nome} (segundos somados)` } : {}) })) };
}
function circuito(C0) {
  const C = { ...C0, aperto: APERTO.circuito }, { J } = C, jan = LEV(JANELA[C.tipo], C), n = C.tipo === "emergencia" ? 3 : r() < .5 ? 3 : 4;
  let exs, mais;
  if (ferro(C)) {
    const gr = new Set(), l = [...MAQUINAS].sort(() => r() - .5).filter(([, g]) => !pernaHoje(g, J)).sort((a, b) => (a[1] === J.hoje) - (b[1] === J.hoje)), fr = C.fraco && (B[C.fraco.key]?.g || B[APOIO[C.fraco.key]]?.g);
    if (fr && !pernaHoje(fr, J)) l.sort((a, b) => (b[1] === fr) - (a[1] === fr)); // a Red começa pelo grupo do ponto fraco
    const maq = ([nome, g, passo, halter]) => { const kg = J.cargas[nome]?.kg; gr.add(g);
      return { id: nome, nome: kg ? `${nome} com ${kgTxt(arred(kg, passo))} kg${halter ? " cada" : ""}` : nome, curto: kg ? `${nome.toLowerCase()} (${kgTxt(arred(kg, passo))} kg${halter ? " cada" : ""})` : nome.toLowerCase(), g, s: 4, un: "reps", m: 13, kg: kg ? arred(kg, passo) : 0, halter, carga: true, eq: "academia" }; };
    exs = []; for (const m of l) if (exs.length < n - 1 && !gr.has(m[1])) exs.push(maq(m));
    exs.push(doBanco(sorteia(["prancha", "abdominais"]), J));
    mais = at => { const m = l.find(x => !at.some(y => y.id === x[0])); return m ? maq(m) : null; };
  } else ({ exs, mais } = exsRelogio(C, n));
  const R0 = Math.max(2, Math.round(({ comum: 5, dificil: 6, brutal: 7 }[C.dif] + (C.tipo === "vermelho" ? 1 : C.tipo === "emergencia" ? -2 : 0)) * (C.L < 1 ? .8 : 1)));
  exs = junta(exs, C, jan, mais);
  const cheios = encaixar(exs, C, jan), por = R => cheios.map(([x, v]) => [x, Math.max(1, Math.min(Math.round(v / R), Math.floor(.7 * x.m)))]), dura = R => minutos(por(R).map(([x, q]) => [x, q * R]), C);
  let R = Math.min(10, Math.max(R0, ...cheios.map(([x, v]) => Math.ceil(v / (.65 * x.m) - .05)))); while (R < 10 && dura(R) < jan[0]) R++;
  const its = por(R), limite = Math.ceil(dura(R));
  return { modo: "circuito", titulo: `Circuito de ${R} rodadas`, exs, limite, desc: `Faça as ${R} rodadas em sequência, descansando o mínimo entre elas.${exs.some(x => x.carga && !x.kg) ? " Onde não tem carga marcada, use uma com que você faria umas 13 repetições." : ""}`,
    itens: Array.from({ length: R }, (_, i) => rodada(`Rodada ${i + 1}`, its)) };
}
function resistencia(C) {
  const { J, sem } = C, jan = LEV(JANELA[C.tipo], C), seg = sem || J.forca === "corrida" ? SEGURA.sem : ferro(C) ? { prancha: 1, lateral: .7, suspensao: .7, cadeira: .6 } : SEGURA.com;
  const p = banco(C).primeiro, f = p && B[p].un === "s" ? [p] : [], hs = escolher(seg, 2, J, sem, f).map(id => doBanco(id, J));
  const perna = () => ferro(C) && !J.diaCorrida ? doFerro("agachamentoBarra", .6, 4.5, J) : doBanco(p && B[p].un !== "s" ? p : sorteia(J.diaCorrida ? ["flexoes", "abdominais"] : ["agachamentos", "afundos"]), J);
  const exs = junta([...hs, perna()], C, jan, l => { const id = escolher(seg, l.filter(x => x.un === "s").length + 1, J, sem, l.filter(x => x.un === "s").map(x => x.id)).at(-1);
    return id && !l.some(x => x.id === id) ? doBanco(id, J) : ["abdominais", "flexoes", "agachamentos"].filter(k => !l.some(x => x.id === k) && !pernaHoje(B[k].g, J)).map(k => doBanco(k, J))[0] || null; });
  if (p && B[p].un !== "s") exs.sort((a, b) => (b.id === p) - (a.id === p));
  const its = encaixar(exs, C, jan).map(([x, v]) => [x, bonito(v)]);
  return { modo: "resistencia", titulo: "Resistência", exs, limite: Math.ceil(minutos(its, C)), desc: "Some os segundos de cada sustentação e as repetições, em quantas séries quiser, antes do tempo acabar.",
    itens: its.map(([x, q]) => ({ ...parte(x, q), ...(x.un === "s" ? { nome: `${x.nome} (segundos somados)` } : {}) })) };
}
// Escada: 1, 2, 3… até o topo e desce. O exercício mais difícil dá o degrau; os outros sobem em múltiplos dele
function escada(C) {
  const jan = LEV(JANELA[C.tipo], C), { exs: e0, mais } = exsRelogio(C, C.tipo === "vermelho" ? 3 : 2 + (r() < .5));
  let exs = e0.filter(x => x.un === "reps"), melhor = null;
  for (let n = 0; n < 4 && exs.length >= 2; n++) {
    const base = exs.reduce((a, b) => b.m < a.m ? b : a), topo = Math.floor(.8 * base.m);
    if (topo < 3) return null;
    for (let N = Math.min(10, topo, Math.round(Math.sqrt(cheio(base, C) * C.L)) + 1); N >= 3; N--) {
      const mult = exs.map(x => x === base ? 1 : lim(Math.floor(Math.min(volume(x, C) / (N * N), .85 * x.m / N)), 1, 8));
      const V = lim(Math.floor(1.15 * cheio(base, C) * C.L / (N * N)), 1, 4);
      for (let v = V; v >= 1; v--) {
        const its = exs.map((x, i) => [x, N * N * mult[i] * v]), t = minutos(its, C);
        if (t >= jan[0] - 1 && t <= jan[1] && its.every(([x, q]) => q <= 1.35 * cheio(x, C)) && (!melhor || Math.abs(t - (jan[0] + jan[1]) / 2) < Math.abs(melhor.t - (jan[0] + jan[1]) / 2))) melhor = { N, mult, v, t, exs, its };
      }
    }
    if (melhor) break;
    const x = mais(exs); if (!x) break; exs = [...exs, x].filter(y => y.un === "reps");
  }
  if (!melhor) return null;
  const { N, mult, v } = melhor, degraus = [...Array(N).keys()].map(i => i + 1).concat([...Array(N - 1).keys()].map(i => N - 1 - i));
  const de = melhor.exs.map((x, i) => [x, mult[i]]), passo = de.map(([x, m]) => curto(x, m)).join(" + ");
  return { modo: "escada", titulo: `Escada até ${N}${v > 1 ? `, ${v} vezes` : ""}`, exs: melhor.exs, limite: Math.ceil(melhor.t),
    desc: `Degrau 1: ${passo}. No degrau 2, o dobro; no 3, o triplo… até o ${N}, e desce de volta ao 1.${v > 1 ? ` São ${v} escadas inteiras.` : ""}`,
    itens: v > 1 ? Array.from({ length: v }, (_, i) => rodada(`Escada ${i + 1}, sobe até ${N} e desce (total)`, de.map(([x, m]) => [x, m * N * N])))
      : degraus.map(d => rodada(`Degrau ${d}`, de.map(([x, m]) => [x, m * d]))) };
}
// A cada minuto: uma tarefa por minuto (na academia, os dois levantamentos a cada 2 min). Não coube, acabou.
function minuto(C) {
  const { J, tipo, dif, a, L } = C, i = ["comum", "dificil", "brutal"].indexOf(dif);
  if (ferro(C)) {
    const n = tipo === "vermelho" ? 3 : 2, seg = n * 60, R = Math.max(3, Math.round({ normal: [8, 9, 10], vermelho: [10, 11, 12], emergencia: [4, 5, 5] }[tipo][i] * L));
    const exs = escolherFerro(n, J, C.fraco?.key).map(k => doFerro(k, Math.min(.82, [.725, .75, .775][i] * (1 + (a - 1) * .3)), 5, J)); if (exs.length < 2) return null;
    return { modo: "minuto", titulo: `A cada ${n} minutos`, exs, limite: R * n + 2, minuto: { seg, n: R, prep: 60, tarefas: [exs.map(x => curto(x, 5)).join(" + ")] },
      desc: `A cada ${n} minutos, faça a rodada inteira; o que sobrar do tempo é o descanso. Não coube no tempo, acabou. São ${R} rodadas, e você tem 1 minuto para se preparar.`,
      itens: Array.from({ length: R }, (_, k) => rodada(`Rodada ${k + 1}`, exs.map(x => [x, 5]))) };
  }
  const n = tipo === "emergencia" ? 2 : tipo === "vermelho" ? 4 : 3, cap = Math.min(50, [33, 39, 45][i] * Math.sqrt(a));
  const { exs: e0, mais } = exsRelogio(C, n); let exs = e0; while (exs.length < n) { const x = mais(exs); if (!x) break; exs = [...exs, x]; }
  const alvo = { normal: [18, 21, 24], vermelho: [32, 32, 36], emergencia: [8, 10, 10] }[tipo][i] * L, R = Math.max(2, Math.round(alvo / exs.length)), M = R * exs.length;
  const its = exs.map(x => [x, Math.floor(Math.min(cheio(x, C) * L / R, cap / x.s, .7 * x.m))]).filter(([, q]) => q >= 1); if (its.length < exs.length || exs.length < 2) return null;
  if (its.reduce((n, [x, q]) => n + q * x.s, 0) < its.length * 60 * .3) return null; // máximos baixos demais: sobraria minuto
  return { modo: "minuto", titulo: "A cada minuto", exs, limite: M + 2, minuto: { seg: 60, n: M, prep: 60, tarefas: its.map(([x, q]) => curto(x, q)) },
    desc: `Uma tarefa por minuto; o que sobrar do minuto é o descanso. Não coube no minuto, acabou. São ${M} minutos (${R} voltas), e você tem 1 minuto para se preparar.`,
    itens: Array.from({ length: R }, (_, k) => rodada(`Volta ${k + 1}`, its)) };
}
// Séries pesadas: poucas repetições com carga alta e descanso contado
function pesadas(C) {
  if (!ferro(C) || C.tipo === "emergencia") return null;
  const { J, tipo, dif, a, L } = C, i = ["comum", "dificil", "brutal"].indexOf(dif), red = tipo === "vermelho";
  const n = red ? 3 : 2, ser = Math.max(2, Math.round((red ? 4 : [4, 5, 5][i]) * L)), desc = red ? [150, 120, 110][i] : [150, 120, 105][i];
  const ks = escolherFerro(n, J, C.fraco?.key); if (ks.length < 2) return null;
  const exs = ks.map(k => doFerro(k, Math.min(.86, [.775, .8, .825][i] * (1 + (a - 1) * .25)), 6, J)), limite = Math.ceil(ks.length * ser * (40 + desc) / 60 + 3);
  return { modo: "pesadas", titulo: "Séries pesadas", exs, limite, descanso: desc,
    desc: `${ser} séries de 5 em cada levantamento, com ${tempoTxt(desc / 60)} de descanso contado entre elas. Aqueça antes de entrar; o relógio do descanso começa quando você marca a série.`,
    itens: exs.flatMap(x => Array.from({ length: ser }, (_, s) => ({ ...parte(x, 5), serie: `${s + 1} de ${ser}` }))) };
}

// ---- formatos de corrida (medidos pelo GPS dentro da dungeon) ---------------------------------------------
// Teto: 75% da corrida mais longa dos últimos 30 dias; nas trilhas com maratona, até 21 km; sem corrida na trilha, 2 km
export const tetoCorrida = J => Math.min(J.longa * .75, !J.corre ? 2 : J.maratona ? 21 : 1e9);
const trecho = (m, extra = {}) => ({ nome: `Corrida de ${kmTxt(m)}`, alvo: m, un: "m", corre: true, ...extra });
const FATOR_RITMO = { comum: 1.05, dificil: 1.02, brutal: .99 };
const suave = a => 1 + (a - 1) * .25; // o ajuste no ritmo é mais leve: 1% de ritmo pesa como 4% de volume
function tiros(C) {
  const { J, dif, a, L } = C; if (C.tipo === "emergencia") return null;
  const teto = tetoCorrida(J), verba = Math.min(Math.max(1.6, J.semana * .08), 6, teto - 1) * L; if (verba < 1) return null;
  const km1 = J.projetar(1), ops = [[200, .93, 60], [400, .97, 90], [800, 1.02, 120], [1000, 1.05, 150]].filter(([m]) => { const n = Math.floor(verba * 1000 / m); return n >= 3 && n <= 12; });
  if (!ops.length) return null;
  const [m, f, desc] = sorteia(ops), ate = Math.round(km1 * 60 * m / 1000 * f * Math.max(.96, FATOR_RITMO[dif] / suave(a))), leve = 1000, fixo = km1 * 1.45 * leve / 1000 + (ate + desc) / 60 + 3;
  const n = Math.min(Math.floor(verba * 1000 / m), Math.max(3, Math.floor((JANELA[C.tipo][1] - fixo) * 60 / (ate + desc)))), limite = Math.ceil(fixo + n * (ate + desc) / 60);
  return { modo: "tiros", titulo: `Tiros de ${kmTxt(m)}`, exs: [], limite, descanso: desc,
    desc: `1 km leve para aquecer e ${n} tiros de ${kmTxt(m)} em até ${tempoTxt(ate / 60)} cada, com ${tempoTxt(desc / 60)} de descanso. O GPS mede e marca sozinho. Um tiro fora do tempo não conta: descanse e refaça, se o relógio deixar.`,
    itens: [trecho(leve, { nome: "1 km leve (aquecimento)" }), ...Array.from({ length: n }, (_, i) => trecho(m, { nome: `Tiro ${i + 1} de ${n}: ${kmTxt(m)}`, ate, tiro: true }))] };
}
function contra(C) {
  const { J, tipo, dif, a, L } = C, teto = tetoCorrida(J);
  let km = J.longa * ({ comum: .45, dificil: .55, brutal: .65 }[tipo === "vermelho" ? "brutal" : dif] + r() * .1) * L;
  if (tipo === "emergencia") { km = 1; while (km + .1 <= 6 && J.projetar(km + .1) <= 8.5) km += .1; }
  km = Math.floor(Math.min(km, teto) * 10 + 1e-6) / 10; if (km < 1) return null;
  const ate = Math.round(J.projetar(km) * 60 * Math.max(.97, { comum: 1.07, dificil: 1.035, brutal: 1 }[dif] / suave(a))), m = Math.round(km * 1000), folga = tipo === "emergencia" ? 2 : 10;
  const d = { modo: "contra", titulo: `Contra-relógio de ${kmTxt(m)}`, exs: [], limite: Math.ceil(ate / 60 + folga), itens: [trecho(m, { ate, nome: `${kmTxt(m)} de corrida` })],
    desc: `${kmTxt(m)} em até ${tempoTxt(ate / 60)}, o ritmo que o seu histórico projeta. O GPS mede sozinho. O limite já inclui ${folga} min para aquecer e começar.` };
  if (tipo === "vermelho" && d.limite < 30 && !J.diaCorrida) { // a Red dura pelo menos 30 min: fecha com força de corredor
    const C2 = { ...C, J: { ...J, forca: "corrida" }, sem: true, fraco: null }, falta = 31 - d.limite, exs = exsRelogio(C2, falta > 9 ? 3 : 2).exs, its = encaixar(exs, C2, [falta, falta + 3]).map(([x, v]) => [x, bonito(v)]);
    d.itens.push(...its.map(([x, q]) => parte(x, q))); d.limite += Math.ceil(minutos(its, C2)); d.desc += " Depois da corrida, complete a parte de força, em quantas séries quiser."; d.exs = exs;
  }
  return d;
}
function hibrida(C) {
  const { J, tipo, dif } = C, jan = LEV(JANELA[tipo], C), teto = Math.min(tetoCorrida(J), J.longa * .75), meio = Math.min((jan[0] + jan[1]) / 2, jan[1] - 2), gym = ferro(C);
  if (teto < .4) return null;
  const ritmo = J.projetar(Math.min(5, Math.max(2, teto))) / Math.min(5, Math.max(2, teto)) * { comum: 1.15, dificil: 1.1, brutal: 1.05 }[dif];
  const C2 = J.forca === "corrida" ? { ...C, sem: true } : C, { exs: e0, mais } = exsRelogio(C2, gym ? 3 : tipo === "emergencia" ? 2 : 2 + (r() < .6));
  const monta = (R, n) => { // R rodadas; se a corrida (que tem teto) ficar curta, a força cresce para dar a duração
    let m = Math.floor(Math.min(teto, meio * (J.corre ? .5 : .4) / ritmo) * 1000 / R / 100) * 100; if (m < 200) return null;
    const tCorre = m * R / 1000 * ritmo, jf = [Math.max(3, jan[0] - tCorre - R * .4), Math.max(4, jan[1] - tCorre - R * .4 - .5)], exs = junta(e0, C2, jf, mais, n);
    const parcial = encaixar(exs.map(x => ({ ...x, m: x.m * (gym ? .8 : .45) })), C2, jf);
    const its = parcial.map(([x, v], i) => [exs[i], Math.max(1, Math.min(Math.round(v / R), gym ? 1e9 : Math.floor(.6 * exs[i].m)))]);
    return { m, R, its, exs, tCorre, T: tCorre + minutos(its.map(([x, q], i) => [parcial[i][0], q * R]), C2) + R * .4 };
  };
  let h = null; const R0 = gym ? 1 : tipo === "emergencia" ? 2 : tipo === "vermelho" ? 4 : 3;
  for (const R of gym ? [1] : [R0, R0 + 1, R0 + 2, R0 + 3, 2]) { const x = monta(R, 4); if (x && (!h || x.T > h.T)) h = x; if (h && h.T >= jan[0] - .5) break; }
  if (!h) return null;
  const { m, R, its, exs } = h;
  const itens = []; for (let i = 0; i < R; i++) itens.push(trecho(m, R > 1 ? { nome: `Rodada ${i + 1}: corrida de ${kmTxt(m)}` } : {}), ...(R > 1 ? [rodada(`Rodada ${i + 1}`, its)] : its.map(([x, q]) => parte(x, q))));
  return { modo: "hibrida", titulo: R > 1 ? `Híbrida de ${R} rodadas` : `Híbrida: ${kmTxt(m)} e força`, exs, limite: Math.ceil(h.T), itens,
    desc: R > 1 ? `${R} rodadas de ${kmTxt(m)} de corrida e força, sem parar entre uma coisa e outra. O GPS mede a corrida dentro da dungeon.` : `Corra ${kmTxt(m)} pelo GPS e emende na força: o total de cada exercício, em quantas séries quiser, dentro do mesmo tempo.` };
}
function corredor(C) {
  const d = (r() < .5 ? relogio : circuito)({ ...C, J: { ...C.J, forca: "corrida" }, sem: true });
  return { ...d, modo: "corredor", titulo: "Força de corredor", desc: `Pernas e core, a força que segura a sua corrida. ${d.desc}` };
}

// ---- 2) formatos por trilha ------------------------------------------------------------------------
export const FORMATOS = {
  cal: { relogio: 25, circuito: 20, escada: 20, minuto: 20, resistencia: 15 }, calv: { minuto: 30, escada: 25, relogio: 25, circuito: 20 },
  heavy: { pesadas: 40, minuto: 30, relogio: 20, resistencia: 10 }, acav: { minuto: 30, circuito: 30, relogio: 25, pesadas: 15 },
  corrida: { tiros: 35, contra: 35, hibrida: 15, corredor: 15 },
};
const FAZ = { relogio, circuito, resistencia, escada, minuto, pesadas, tiros, contra, hibrida, corredor };
const CORRE = ["tiros", "contra", "hibrida"];
function sortearFormato(C) {
  const { J, tipo } = C, forca = () => peso(Object.entries(FORMATOS[J.forca]).filter(([k]) => tipo !== "emergencia" || k !== "pesadas"));
  if (J.forca === "corrida") return J.diaCorrida ? "corredor" : C.fraco ? peso([["contra", 45], ["tiros", 35], ["hibrida", 20]]) : peso(Object.entries(FORMATOS.corrida).filter(([k]) => tipo !== "emergencia" || k !== "tiros"));
  if (J.diaCorrida) return forca();
  if (J.comb) return C.fraco ? (C.fraco.corre ? peso([["contra", 50], ["hibrida", 30], ["tiros", 20]]) : r() < .4 ? "hibrida" : forca())
    : peso([["hibrida", 45], ["forca", 30], ["ritmo", 25]].map(([k, p]) => [k === "forca" ? forca() : k === "ritmo" ? (tipo === "emergencia" ? "contra" : sorteia(["tiros", "contra"])) : k, p]));
  return !C.fraco && r() < .2 ? "hibrida" : forca(); // sem corrida na trilha: 1 em cada 5, até 2 km
}

// Monta uma dungeon. sem = sem equipamento; modo = força um formato (a outra versão da mesma dungeon)
export function gerarDungeon(tipo, dif, { sem = false, modo = null, J = lerJogador() } = {}) {
  const C = { tipo, dif, sem, J, a: J.ajuste, L: J.leve ? LEVE : 1, fraco: null };
  if (tipo === "vermelho") { C.fraco = pontoFraco(J); if (C.fraco?.corre && J.diaCorrida) C.fraco = null; }
  const pedido = modo || sortearFormato(C), tenta = [pedido, ...(CORRE.includes(pedido) && J.forca === "corrida" ? ["hibrida", "corredor"] : []), "relogio", "circuito"];
  let d = null;
  for (const m of tenta) { if (J.diaCorrida && CORRE.includes(m)) continue; if (sem && m === "pesadas") continue; if ((d = FAZ[m](C))) break; }
  // habilidade (muscle up, handstand push up, human flag): abre a dungeon, até metade do máximo, com 2 min só dela
  const hab = !sem && ["cal", "calv"].includes(J.forca) && !["minuto", "contra", "tiros"].includes(d.modo) && tipo !== "emergencia" && r() < .3
    ? sorteia(Object.keys(HABIL).filter(k => pr(k) >= 2)) : null;
  if (hab) { d.itens.unshift({ nome: HABIL[hab], alvo: Math.floor(pr(hab) / 2), un: hab.startsWith("bandeira") ? "s" : "reps" }); d.limite += 2; d.desc += ` Comece por ${HABIL[hab].toLowerCase()}, descansado e sem pressa: o limite já inclui 2 min só para isso.`; }
  const { exs, its, ...resto } = d, equip = equipDe(exs); if (hab) equip.push("barra alta");
  if (d.itens.some(i => i.corre)) equip.push("rua");
  const fraco = C.fraco && (C.fraco.corre ? (d.itens.some(i => i.corre) ? "a corrida" : null) : exs[0]?.nome.replace(/ com [\d,]+ kg$/, "").toLowerCase());
  return { ...resto, ...(fraco ? { fraco } : {}), equip: [...new Set(equip)], motor: MOTOR };
}
// Precisa de equipamento de treino (a rua não conta)?
export const pedeEquip = d => (d?.equip || []).some(e => e !== "rua");
export const EQUIP_NOME = { barra: "barra fixa", paralelas: "paralelas", banco: "um banco", academia: "academia", "barra alta": "barra alta", rua: "rua, com o GPS" };

// Itens iguais juntos, para a tela: rodadas com o mesmo conteúdo e séries do mesmo levantamento.
// [{ txt (o conteúdo), rot ("Rodada", "Série"…), idx: [posições em itens] }]
export function agrupar(itens) {
  const gr = [], de = {}, mistura = itens.some(it => it.corre); // na híbrida, a ordem (corre, força, corre…) importa
  itens.forEach((it, i) => {
    const m = !mistura && it.un === "rodada" && it.nome.match(/^(\D+?) \d+(?:, .*)?: (.*)$/), k = m ? `${m[1]}|${m[2]}` : it.serie ? `Série|${it.nome}` : null;
    if (k && de[k]) return de[k].idx.push(i);
    const g = { idx: [i], rot: m ? m[1] : it.serie ? "Série" : null, txt: m && m[1] !== "Degrau" ? m[2] : it.nome, it }; gr.push(g); if (k) de[k] = g; // o degrau aparece duas vezes: sobe e desce
  });
  return gr;
}

// ---- 6) ajuste automático --------------------------------------------------------------------------
// Venceu com mais de 15% do tempo sobrando, a próxima sobe 4%. Nos formatos com ritmo próprio (a cada minuto, séries
// pesadas, tiros e contra-relógio) não sobra tempo: a vitória sobe 2%. Perdeu, desce 6%.
export function ajustar(venceu, d, min) {
  const a = S.dgAjuste || 1, ritmo = ["minuto", "pesadas", "tiros", "contra"].includes(d?.modo);
  const f = !venceu ? AJUSTE.desce : ritmo ? AJUSTE.sobeRitmo : min < d.limite * (1 - AJUSTE.folga) ? AJUSTE.sobe : 1;
  S.dgAjuste = Math.round(lim(a * f, AJUSTE.min, AJUSTE.max) * 1000) / 1000;
}

// ---- Inferno e Trono: os atos Força e Estrada pela trilha -------------------------------------------------
export function estrada(id = S.track?.id) {
  const [c, b] = !temTag("corrida", id) ? [10, 40] : temTag("maratona", id) ? [30, 50] : temTag("longa", id) ? [21, 40] : [15, 40];
  return [{ tipo: "corrida", nome: "Corrida", km: c }, { tipo: "bike", nome: "Bicicleta", km: b }];
}
export function forcaCorredor(mult) {
  const J = lerJogador();
  return ["agachamentos", "afundos", "panturrilha", "prancha"].map(k => ({ nome: B[k].nome, alvo: bonito(maximo(k, J) * mult()), un: B[k].un || "reps" }));
}
export const nomeEx = id => B[id]?.nome;
