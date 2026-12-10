// Contadores da vida inteira, marcos, títulos (conquistas) com raridade, atributos da Janela de Status e o
// relatório semanal do Sistema.
import { S } from "./store.js";
import { today, addDays, daysBetween, fmt, iso } from "./util.js";
import { levelInfo, isObligated, weightOn, weightGoal, mealsOf, totals as totalDieta, cotaKcal, RANK_ORDER, weekStart, V_ANDA } from "./game.js";
import { pr, EX_KEY, TEST_KEY, TRACKS, trackById, trilhaRetem, ativas } from "./tracks.js";
import { principalId, reconhecido, RANK_ORDER as RANKS } from "./rank.js";
import { novoCorpo } from "./feitos.js";
import { RAR, ORDEM_RAR } from "./premios.js";

// ---- contadores da vida inteira ------------------------------------------------------------
// Somam tudo o que foi feito (missão, Dungeon de Rank, Avaliação e dungeons; ver feitosExercicios), por família de movimento.
export const CONTADORES = [
  { id: "flexoes", nome: "Flexões", re: /flex[aã]o|flexões/i, un: "reps" },
  { id: "agachamentos", nome: "Agachamentos", re: /agachamento/i, un: "reps" },
  { id: "abdominais", nome: "Abdominais", re: /abdominal|abdominais/i, un: "reps" },
  { id: "barras", nome: "Barras", re: /^barra|série longa de barras/i, un: "reps" },
  { id: "mergulhos", nome: "Mergulhos", re: /mergulho/i, un: "reps" },
  { id: "remadas", nome: "Remadas", re: /remada/i, un: "reps" },
  { id: "prancha", nome: "Prancha e isometria", re: /prancha|hollow|l-sit|suspensão|front lever/i, un: "s" },
];
// ---- tudo o que foi feito, de todas as fontes ----------------------------------------------------
// Missão (séries marcadas × alvo), Dungeon de Rank e Avaliação (o resultado de cada prova), dungeons (os itens marcados
// como feitos, vencida ou não) e Dungeons nomeadas. As provas e os itens de dungeon entram com o nome do exercício da
// missão ("Flexões seguidas" e "Flexões" da dungeon → "Flexão de braço"). "cada perna/lado" conta os dois lados.
const PROVA = Object.fromEntries(Object.entries(TEST_KEY).map(([n, k]) => [n.replace(/ seguid[oa]s$/, ""), k]));
const CANON = {}; for (const [n, k] of Object.entries(EX_KEY)) CANON[k] ??= n;
export function nomeCanonico(nome) {
  if (EX_KEY[nome]) return nome;
  const k = TEST_KEY[nome] || PROVA[nome] || (/^prancha/i.test(nome) ? "prancha" : null);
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
  for (const [d, rec] of Object.entries(S.days)) for (const w of [rec.workout, rec.treino2]) { // missão e segundo treino
    if (!w?.done || w.plano?.modo) continue;
    (w.plano?.itens || []).forEach((it, e) => {
      const n = (w.sets?.[e] || []).filter(Boolean).length, kg = it.carga ? (w.cargas?.[e] > 0 ? w.cargas[e] * (it.halter ? 2 : 1) : -1) : 0;
      add(d, it.nome, it.un, it.alvo * n, "missao", d, n, kg);
    });
  }
  for (const p of S.provas || []) if (p.key !== "corrida" && CANON[p.key]) add(p.d, CANON[p.key], unProva(p.key), p.v, p.o, p.d + p.o); // teste, avaliacao ou anterior
  const itensDungeon = (d, ref, itens) => itens.forEach(it => {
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
// Família do contador de um exercício (pelo nome e pela unidade)
export const familia = (nome, un) => un === "x" ? null : CONTADORES.find(c => c.re.test(nome) && (c.un === "s") === (un === "s")) || null;

export function totais(ate = today(), desde = "") {
  const t = { missoes: 0, km: 0, ton: 0 };
  CONTADORES.forEach(c => { t[c.id] = 0; });
  for (const [d, rec] of Object.entries(S.days)) {
    if (d < desde || d > ate) continue;
    if (rec.workout?.done) t.missoes++;
    for (const e of rec.extras || []) if (e.dados?.dist) t.km += e.dados.dist;
  }
  for (const f of feitosExercicios()) {
    if (f.d < desde || f.d > ate) continue;
    if (f.un === "km") { if (f.fonte === "missao") t.km += f.qtd; continue; }
    if (f.carga) { t.ton += f.kg; continue; }
    const c = familia(f.nome, f.un); if (c) t[c.id] += f.qtd;
  }
  t.km = Math.round(t.km * 10) / 10;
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
  const f = new Set(), add = (nome, un, carga) => { if (un === "km") f.add("km"); if (carga || un === "x") return f.add("ton"); const c = familia(nome, un); if (c) f.add(c.id); };
  for (const ph of trackById(id)?.phases || []) {
    for (const [, exs] of ph.days || []) for (const ex of exs) add(ex[0], ex[5], ex[7]?.carga);
    for (const [n, , un] of ph.tests) add(n, un);
  }
  return (FAM[id] = f);
}
// Marco de um exercício que só uma secundária tem: o corpo fica retido nela (2.5)
export function checarMarcos() {
  const t = totais(), novos = [];
  S.marcos ||= {};
  for (const [k, lista] of Object.entries(MARCOS)) lista.forEach((v, i) => {
    const key = `${k}:${v}`;
    if (S.marcos[key] || t[k] < v) return;
    S.marcos[key] = today();
    novos.push({ k, v, texto: textoMarco(k, v), corpo: novoCorpo({ grau: i >= 3 ? "elite" : "soldado", origem: `Marco: ${textoMarco(k, v)}`, reter: trilhaRetem(id => familiasDe(id).has(k)) }) });
  });
  return novos;
}

// ---- contexto para títulos e atributos ------------------------------------------------------
function semanasPerfeitas() {
  const desde = S.trackSince || S.track?.startDate; if (!desde) return 0;
  let n = 0;
  for (let ws = weekStart(desde); addDays(ws, 6) < today(); ws = addDays(ws, 7)) {
    const dias = [...Array(7)].map((_, i) => addDays(ws, i)).filter(d => isObligated(d));
    if (dias.length && dias.every(d => S.days[d]?.workout?.done)) n++;
  }
  return n;
}
export function contexto() {
  const li = levelInfo(), feitos = Object.values(S.days).filter(r => r.workout?.done);
  const portoes = Object.values(S.portoes || {}).filter(p => p.status === "vencido");
  return {
    t: totais(), li, nivel: li.level, rankIdx: RANK_ORDER.indexOf(li.rank), streak: S.game.bestStreak || 0,
    semanas: semanasPerfeitas(), testes: Object.values(S.progress || {}).reduce((n, p) => n + (S.v25 ? p.vitorias || 0 : p.phase || 0), 0), // vitórias em Dungeon de Rank (a Medição não conta)
    trilhas: Object.fromEntries(Object.entries(S.progress || {}).map(([id, p]) => [id, p.prov ? (id === principalId() ? p.conf ?? 0 : 0) : p.phase || 0])),
    portoes: portoes.length, vermelhos: portoes.filter(p => p.tipo === "vermelho").length,
    sombras: (S.sombras || []).length, comandantes: (S.sombras || []).filter(s => s.cmd).length,
    cavaleiros: (S.sombras || []).filter(s => s.grau === "cavaleiro").length, cmdD: (S.sombras || []).some(s => s.cmd === "D"),
    impulsos: S.impulso?.total || 0, recordes: (S.recordes || []).length, classe: S.classe || null,
    antes6: feitos.filter(r => r.workout.in?.t && new Date(r.workout.in.t).getHours() < 6).length,
    chuva: feitos.filter(r => r.workout.indoor).length,
  };
}

// ---- títulos ---------------------------------------------------------------------------------
// rar: comum → mítico. secreto: o nome e a regra só aparecem quando conquista. classe: título da classe
// (trocar de classe recomeça esses). prog: [atual, meta] para a barra de progresso.
export const TITULOS = [
  { id: "mais-fraco", nome: "O Mais Fraco", rar: "comum", desc: "Todo caçador começa de algum lugar.", cond: () => true },
  { id: "primeiro-passo", nome: "Primeiro Passo", rar: "comum", desc: "Concluir a primeira missão.", prog: c => [c.t.missoes, 1] },
  { id: "recordista", nome: "Além do Limite", rar: "comum", desc: "Bater o primeiro recorde pessoal.", prog: c => [c.recordes, 1] },
  { id: "despertou", nome: "Aquele que Despertou", rar: "raro", desc: "Uma semana perfeita: todas as missões, sem falta.", prog: c => [c.semanas, 1] },
  { id: "punho-ferro", nome: "Punho de Ferro", rar: "raro", desc: "1.000 flexões no total.", prog: c => [c.t.flexoes, 1000] },
  { id: "pernas-aco", nome: "Pernas de Aço", rar: "raro", desc: "2.500 agachamentos no total.", prog: c => [c.t.agachamentos, 2500] },
  { id: "vontade", nome: "Vontade Inquebrável", rar: "raro", desc: "Vencer 10 impulsos.", prog: c => [c.impulsos, 10] },
  { id: "desbravador", nome: "Desbravador de Dungeons", rar: "raro", desc: "Vencer a primeira Dungeon.", prog: c => [c.portoes, 1] },
  { id: "antes-sol", nome: "Antes do Sol", rar: "raro", secreto: true, desc: "10 treinos começados antes das 6h.", prog: c => [c.antes6, 10] },
  { id: "tempestade", nome: "Caçador da Tempestade", rar: "raro", secreto: true, desc: "3 treinos em dia de chuva forte.", prog: c => [c.chuva, 3] },
  // ---- a jornada do Necromante (só aparecem para quem é da classe) ----
  { id: "aprendiz-sombras", nome: "Aprendiz das Sombras", rar: "comum", classe: "necromante", desc: "Escolher a classe Necromante.", cond: c => c.classe === "necromante" },
  { id: "ergue-mortos", nome: "Aquele que Ergue os Mortos", rar: "raro", classe: "necromante", desc: "Extrair a primeira sombra.", prog: c => [c.sombras, 1] },
  { id: "guarda-carmesim", nome: "Senhor da Guarda Carmesim", rar: "raro", classe: "necromante", desc: "Ter O Carmesim no exército.", cond: c => c.cmdD },
  { id: "comandante-sombras", nome: "Comandante de Sombras", rar: "raro", classe: "necromante", desc: "10 sombras no exército.", prog: c => [c.sombras, 10] },
  { id: "senhor-cavaleiros", nome: "Senhor dos Cavaleiros Negros", rar: "epico", classe: "necromante", desc: "5 Cavaleiros no exército.", prog: c => [c.cavaleiros, 5] },
  { id: "matador-chefes", nome: "Matador de Chefes", rar: "epico", desc: "Vencer 3 Dungeons de Rank.", prog: c => [c.testes, 3] },
  { id: "lamina-incansavel", nome: "Lâmina que Não Descansa", rar: "epico", desc: "60 missões seguidas sem falta.", prog: c => [c.streak, 60] },
  { id: "quebra-portoes", nome: "Quebrador de Dungeons", rar: "epico", desc: "Vencer 5 Dungeons.", prog: c => [c.portoes, 5] },
  { id: "incansavel", nome: "O Incansável", rar: "epico", desc: "100 km no total (corrida, caminhada, bike).", prog: c => [c.t.km, 100] },
  { id: "sem-limites", nome: "Quebrador de Limites", rar: "epico", desc: "20 recordes pessoais.", prog: c => [c.recordes, 20] },
  { id: "senhor-sombras", nome: "Senhor das Sombras", rar: "epico", classe: "necromante", desc: "Um Comandante e 25 sombras no exército.", cond: c => c.comandantes >= 1 && c.sombras >= 25, prog: c => [c.sombras, 25] },
  { id: "senhor-portoes", nome: "Senhor das Dungeons", rar: "lendario", desc: "Vencer 20 Dungeons.", prog: c => [c.portoes, 20] },
  { id: "portao-vermelho", nome: "Sobrevivente da Red Dungeon", rar: "lendario", desc: "Vencer 3 Red Dungeons.", prog: c => [c.vermelhos, 3] },
  { id: "dez-mil", nome: "Dez Mil Golpes", rar: "lendario", desc: "10.000 flexões no total.", prog: c => [c.t.flexoes, 10000] },
  { id: "monstro-disciplina", nome: "Monstro da Disciplina", rar: "lendario", desc: "180 missões seguidas sem falta.", prog: c => [c.streak, 180] },
  { id: "exercito-silencioso", nome: "General do Exército Silencioso", rar: "lendario", classe: "necromante", desc: "3 Comandantes no exército.", prog: c => [c.comandantes, 3] },
  { id: "mil-soldados", nome: "Rei dos Mil Soldados", rar: "mitico", classe: "necromante", desc: "As 100 sombras do Registro (o exército completo).", prog: c => [c.sombras, 100] },
  { id: "transcendeu", nome: "Aquele que Transcendeu", rar: "mitico", desc: "Chegar ao nível 100.", prog: c => [c.nivel, 100] },
  { id: "monarca-sombras", nome: "Monarca das Sombras", rar: "mitico", classe: "necromante", desc: "Rank S como Necromante.", cond: c => c.classe === "necromante" && c.rankIdx >= 5 },
];
// Títulos das trilhas (2.5): um por rank confirmado em cada trilha (vencido em Dungeon de Rank ou degrau da principal;
// o rank provisório da Medição não conta). Aparecem os das trilhas ativas, e os já conquistados.
const NOME_TRILHA = { calistenia: "Calistênico", corrida: "Corredor", academia: "Atleta de Academia", ciclismo: "Ciclista", natacao: "Nadador", hibrido: "Híbrido" };
const RAR_RANK = { D: "comum", C: "raro", B: "epico", A: "lendario", S: "mitico" };
for (const tr of TRACKS.filter(t => t.phases)) for (const r of ["D", "C", "B", "A", "S"]) {
  const i = RANKS.indexOf(r);
  TITULOS.push({ id: `trilha-${tr.id}-${r}`, nome: `${NOME_TRILHA[tr.id] || tr.nome} rank ${r}`, rar: RAR_RANK[r], trilha: tr.id,
    desc: `Rank ${r} confirmado na trilha ${tr.nome}.`, cond: c => (c.trilhas[tr.id] || 0) >= i });
}
export const tituloVisivel = (t, tem = S.conquistas || {}) => (!t.classe || t.classe === S.classe || tem[t.id]) && (!t.trilha || ativas().includes(t.trilha) || tem[t.id]);
export const tituloPorId = id => TITULOS.find(t => t.id === id) || null;
const cumpre = (t, c) => t.cond ? t.cond(c) : (([a, m]) => a >= m)(t.prog(c));
export const tituloAtual = () => tituloPorId(S.titulo) || null;

// Confere os títulos. Os novos entram na lista; o título exibido troca sozinho se o novo for mais raro.
export function checarConquistas() {
  const c = contexto(), novos = [];
  S.conquistas ||= {};
  for (const t of TITULOS) {
    if (S.conquistas[t.id] || (t.classe && t.classe !== S.classe) || (t.trilha && !ativas().includes(t.trilha)) || !cumpre(t, c)) continue;
    S.conquistas[t.id] = today();
    novos.push(t);
  }
  const atual = tituloAtual();
  const melhor = [...novos].sort((a, b) => ORDEM_RAR.indexOf(b.rar) - ORDEM_RAR.indexOf(a.rar))[0];
  if (melhor && (!atual || ORDEM_RAR.indexOf(melhor.rar) > ORDEM_RAR.indexOf(atual.rar))) S.titulo = melhor.id;
  if (!S.titulo) S.titulo = "mais-fraco";
  return novos.filter(t => t.id !== "mais-fraco");
}
export const corRar = r => RAR[r]?.cor || "#9aa7b8";

// ---- atributos da Janela de Status (10 a 100; 100 = nível de Monarca) ----------------------
const media = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const escala = f => 10 + Math.round(90 * Math.max(0, Math.min(1, f)));
export function atributos() {
  const t = today();
  const metasS = { flexoes: 100, mergulhos: 50, barra: 30, agachamentos: 300, abdominais: 300, prancha: 300 };
  const cal = media(Object.entries(metasS).map(([k, m]) => Math.min(1, (pr(k) || 0) / m)));
  // academia (× o peso): de 60% da meta do rank D (quem nunca treinou já levanta isso) até a meta do S
  const fasesG = trackById("academia")?.phases || [], provasS = fasesG.at(-1)?.tests || [];
  const gym = media(provasS.map(([n, m], i) => { const b = .6 * fasesG[0].tests[i][1]; return Math.max(0, Math.min(1, ((pr(TEST_KEY[n]) || 0) - b) / (m - b))); }));
  const forca = Math.max(cal, gym);
  // só corrida (a maratona é corrida): caminhada e trilha não contam, nem uma "corrida" em ritmo de caminhada (até 5 km/h)
  const ehCorrida = e => e.gps?.tipo === "corrida" && !(e.dados?.tempo > 0 && (e.gps.km || 0) * 1000 / e.dados.tempo <= V_ANDA);
  const kmGps = Object.values(S.days).flatMap(r => (r.extras || []).filter(ehCorrida).map(e => e.gps.km || 0));
  const kmMax = Math.max(pr("corrida") || 0, ...kmGps, 0);
  const p0 = S.profile?.pesoInicial, meta = weightGoal()?.alvo, pa = weightOn(t);
  const vit = p0 && meta && p0 !== meta ? (p0 - pa) / (p0 - meta) : 0;
  const ult = n => [...Array(n)].map((_, i) => addDays(t, -i - 1));
  const per = ult(30).filter(d => S.days[d]?.peso || S.days[d]?.abdomen).length / 30; // na viagem não tem balança: a fita conta
  const metaK = S.profile?.metaKcal;
  // dieta: últimos 60 dias (ou desde o começo do jogo), cada dia com a meta que valia nele
  const nInt = Math.max(1, Math.min(60, S.profile?.criado ? daysBetween(S.profile.criado, t) : 60));
  const intel = metaK ? ult(nInt).filter(d => { const k = totalDieta(S.days[d]?.meals || mealsOf(d)).kcal;
    return k > 0 && k <= (S.days[d]?.dietaMeta ?? metaK) + cotaKcal(d); }).length / nInt : 0;
  const obrig = ult(90).filter(d => isObligated(d));
  const dis = obrig.length ? obrig.filter(d => S.days[d]?.workout?.done).length / obrig.length : 0;
  return [
    { id: "FOR", nome: "Força", v: escala(forca), como: "Seus máximos de calistenia ou de academia (vale o maior) comparados às metas do rank S." },
    { id: "AGI", nome: "Agilidade", v: escala(kmMax / 42), como: `Maior distância corrida sem parar (${fmt(kmMax, 1)} km) rumo à maratona. Só corrida: caminhada e trilha não contam.` },
    { id: "INT", nome: "Inteligência", v: escala(intel), como: `Dias dentro da meta de calorias nos últimos ${nInt < 60 ? `${nInt} (desde o começo; a conta vai até 60)` : 60}, cada um com a meta que valia nele.` },
    { id: "VIT", nome: "Vitalidade", v: escala(vit), como: meta ? "Quanto do caminho até o seu peso-meta você já percorreu." : "Defina um peso-meta no Perfil." },
    { id: "PER", nome: "Percepção", v: escala(per), como: "Dias com peso registrado nos últimos 30." },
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
    ws, we, missoes: dias.filter(d => S.days[d]?.workout?.done).length, cobradas: dias.filter(d => isObligated(d)).length,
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
