// Trilhas de treino: 12, montadas com os blocos de js/blocos.js. Cada trilha tem 5 fases, uma por rank (D, C, B, A, S).
// Trilha combinada (força + corrida) é uma trilha só: todo treino tem as duas coisas, com um rank e uma etapa.
// Cada fase tem N etapas; uma etapa avança a cada 6 treinos com pelo menos 80% dos exercícios no alvo (todas as séries
// feitas; um exercício está no alvo quando todas as séries dele ficaram verdes).
// Progressão: o VOLUME (séries × reps) cresce de forma contínua do início ao fim da fase; quando entra
// uma série nova, as reps se redistribuem (sem salto de volume). A cada 4 etapas há uma semana leve (−30%).
// No fim da fase, a Dungeon de Rank libera o rank seguinte e revela a próxima meta.
import { S } from "./store.js";
import { today, addDays, daysBetween } from "./util.js";
import { principalId } from "./rank.js";
import { registrarRecorde } from "./feitos.js";
import { nomeDungeonRank } from "./classes.js";
import { situacao } from "./proporcoes.js";
import { CAL, CALV, ACAV, ACAH, CORRIDA21, CORRIDA42, combinar, runIndoor, V_MIN } from "./blocos.js";
import { DIST, NOME_PROVA, TEMPOS, ehTempo, ajustado, velDe, minDe, tempoTxt, ritmoTxt } from "./tempos.js";
export { V_MIN, ehTempo };

export const SESSIONS_PER_STAGE = 6;
export const ETAPA_ALVO = 0.8; // parte dos exercícios no alvo para o treino contar na etapa
export const DELOAD_EVERY = 4, DELOAD_FACTOR = 0.7;

// ---- as 12 trilhas ---------------------------------------------------------------------------------
// Prova contra o tempo: o bloco guarda os minutos; aqui a meta vira velocidade (tempos.js), ajustada ao jogador na hora.
const comTempo = fases => fases.map(f => f.tests.some(([, , un]) => ehTempo(un))
  ? { ...f, provas: f.tests, get tests() { return this.provas.map(([n, m, un, g]) => [n, ehTempo(un) ? velDe(ajustado(m), un) : m, un, g]); } } : f);
const soma = (forca, km) => comTempo(combinar(forca, km, TEMPOS.combinada[km], NOME_PROVA));
const GRUPOS = [["um", "Uma modalidade"], ["cal", "Calistenia + corrida"], ["aca", "Academia + corrida"]];
export const GRUPOS_TRILHA = GRUPOS;
const COMBO = [[10, "10 km", ["curta"]], [21, "meia maratona", ["longa"]], [42, "maratona", ["longa", "maratona"]]];
export const TRACKS = [
  { id: "calistenia", grupo: "um", nome: "Calistenia", icone: "💪", tags: ["calistenia"], phases: CAL,
    resumo: "Peso do corpo, do zero a 100 flexões seguidas, com muscle up, handstand push up e human flag." },
  { id: "calistenia-v", grupo: "um", nome: "Calistenia V shape", icone: "🔻", tags: ["calistenia", "v"], phases: CALV,
    resumo: "Ombro largo e dorsal: variações difíceis e carga extra, 6 a 15 reps. A proporção ombro ÷ cintura entra na prova." },
  { id: "academia-heavy", grupo: "um", nome: "Academia heavy lifting", icone: "🏋️", tags: ["academia", "heavy"], phases: ACAH,
    resumo: "Força máxima: agachamento, supino, terra e desenvolvimento pesados, de 3 a 6 reps." },
  { id: "academia", grupo: "um", nome: "Academia V shape", icone: "🏋️", tags: ["academia", "v"], phases: ACAV,
    resumo: "Empurrar, Puxar e Pernas, 2× cada: ombros largos, dorsal e peito, com progressão de carga." },
  { id: "corrida-21", grupo: "um", nome: "Corrida meia maratona", icone: "🏃", tags: ["corrida", "longa"], phases: comTempo(CORRIDA21),
    resumo: "Leves, tiros, ritmo e um longão. Do zero aos 21 km em ritmo de elite amadora." },
  { id: "corrida", grupo: "um", nome: "Corrida maratona", icone: "🏃", tags: ["corrida", "longa", "maratona"], phases: comTempo(CORRIDA42),
    resumo: "Leves, tiros, ritmo e um longão. Do zero aos 42 km em ritmo de elite amadora." },
  ...COMBO.map(([km, nome, t]) => ({ id: `cal-${km}`, grupo: "cal", nome: `Calistenia + ${nome}`, icone: "⚔️", tags: ["calistenia", "corrida", ...t], phases: soma(CAL, km),
    resumo: `A calistenia inteira, com muscle up, handstand push up e human flag, e corrida em todo treino${km === 10 ? ": o menor volume de corrida" : ""}.` })),
  ...COMBO.map(([km, nome, t]) => ({ id: `aca-${km}`, grupo: "aca", nome: `Academia + ${nome}`, icone: "⚔️", tags: ["academia", "v", "corrida", ...t], phases: soma(ACAV, km),
    resumo: `A academia do V shape e corrida em todo treino${km === 10 ? ": o menor volume de corrida" : ""}.` })),
];
export const trackById = id => TRACKS.find(t => t.id === id);
// Modalidades da trilha: calistenia, academia, corrida · v, heavy · curta, longa, maratona
export const temTag = (tag, id = S.track?.id) => !!trackById(id)?.tags.includes(tag);
export const combinada = (id = S.track?.id) => temTag("corrida", id) && (temTag("calistenia", id) || temTag("academia", id));
const soCorrida = id => temTag("corrida", id) && !combinada(id);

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
export const pesaPernas = (trackId, titulo = "") => soCorrida(trackId) ? /Tiros|Ritmo|Longão/.test(titulo) : /^Pernas/.test(titulo);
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
// Cada rank tem a sua dungeon, com nome próprio e chefe da classe do jogador (js/classes/), e a cor do rank que ela dá.
// Internamente segue "test"/"teste" (testStatus, submitTest, testeFeito, S.progress.lastTestTry...): só o nome mudou.
// A etapa final da fase foi concluída: abre a Dungeon de Rank (uma entrada basta).
// Entrada antecipada: a partir da metade das etapas da fase (ex.: etapa 5 de 8), vale pela MÉDIA de 2 entradas
// em dias diferentes (a 2ª de 2 a 7 dias depois da 1ª): separa um dia inspirado do seu nível real.
// Não venceu: nova entrada em 7 dias (o resultado é autodeclarado; evita "chutar até passar").
// Confirmação (2.5): a trilha principal com rank medido acima do reconhecido sobe um degrau por vez: a cada 14 dias
// abre a Dungeon de Rank do degrau seguinte (uma entrada). Enquanto houver degrau, ela vem no lugar da dungeon da fase.
export { nomeDungeonRank };
export const TEST_COOLDOWN = 7;
export const JANELA_2A = { de: 2, ate: 7 };
export const earlyFrom = ph => Math.ceil(ph.stages / 2) + 1;
export const CONF_DIAS = 14;
// Degrau de confirmação aberto na trilha principal? { ph (fase cujas provas valem), rank, nextTry }
export function confirmacaoStatus(id = S.track?.id) {
  const p = S.progress?.[id], t = trackById(id);
  if (!p || !t?.phases || id !== principalId() || p.conf == null || p.conf >= p.phase) return null;
  const ph = t.phases[p.conf], next = addDays(p.confDesde || today(), CONF_DIAS);
  return { ph, rank: ph.rank, nextTry: next > today() ? next : null };
}
// Dungeon de Rank em mais de um dia (3.0): as provas do A e do S (e a corrida das combinadas, do B em diante) são
// divididas em grupos (ph.grupos), um por dia, em qualquer ordem. Cada parte é como uma dungeon pequena: abre, pede uma
// ou duas entradas, e a parte vencida vale por 21 dias enquanto você faz as outras. Quem não vence uma parte refaz só
// ela, em 7 dias. Vencidas todas, o chefe cai. Uma meia ou uma maratona não se repete na mesma semana: nessas, uma
// entrada basta, mesmo na antecipada.
// p.provas = { chave (fase ou degrau), g: { [grupo]: { t1: {d, vals}, ok: {d, vals}, falhou: d } } }
export const PARTE_VALE = 21;
export const gruposDe = ph => (ph.grupos || [null]).map((nome, g) => ({ g, nome, tests: ph.tests.filter(t => (t[3] || 0) === g) }));
const umaVez = tests => tests.some(([, m, un]) => un === "t21" || un === "t42" || (un === "km" && m >= 21));
const chaveProvas = (p, conf) => conf ? `c${p.conf}` : `f${p.phase}`;
function registroProvas(p, ph, conf) {
  const chave = chaveProvas(p, conf);
  if (p.provas?.chave === chave) return p.provas;
  const g = {}; // antes da 3.0: uma entrada só, com p.antecipada (1ª) e p.lastTestTry (última que não venceu)
  if (!conf) gruposDe(ph).forEach(x => { if (p.lastTestTry) g[x.g] = { falhou: p.lastTestTry }; });
  if (!conf && !ph.grupos && p.antecipada?.fase === p.phase) (g[0] ||= {}).t1 = { d: p.antecipada.d, vals: p.antecipada.vals };
  return { chave, g };
}
// Grava o resultado de uma parte: campo = "t1" (1ª entrada), "ok" (vencida) ou "falhou"
export function gravarParte(st, g, campo, vals) {
  const p = progress(), r = p.provas = registroProvas(p, st.ph, st.conf);
  delete p.antecipada;
  r.g[g] = campo === "falhou" ? { falhou: today() } : { ...(campo === "t1" ? { t1: { d: today(), vals } } : { ok: { d: today(), vals } }) };
  if (campo === "falhou" && !st.conf) p.lastTestTry = today();
}
function parteStatus({ g, nome, tests }, rec = {}, early, conf) {
  const base = { g, nome, tests };
  if (rec.ok && daysBetween(rec.ok.d, today()) <= PARTE_VALE) return { ...base, estado: "ok", d: rec.ok.d, vals: rec.ok.vals, ate: addDays(rec.ok.d, PARTE_VALE) };
  const duas = early && !umaVez(tests), t1 = duas && rec.t1 && daysBetween(rec.t1.d, today()) <= JANELA_2A.ate ? rec.t1 : null;
  if (t1) {
    const de = addDays(t1.d, JANELA_2A.de), espera = de > today();
    return { ...base, estado: espera ? "espera" : "aberta", tentativa: 2, t1, de, ate: addDays(t1.d, JANELA_2A.ate), nextTry: espera ? de : null };
  }
  const volta = rec.falhou && !conf ? addDays(rec.falhou, TEST_COOLDOWN) : null;
  if (volta > today()) return { ...base, estado: "espera", tentativa: duas ? 1 : null, falhou: rec.falhou, nextTry: volta };
  return { ...base, estado: "aberta", tentativa: duas ? 1 : null, expirou: duas && rec.t1 ? rec.t1.d : null, nextTry: null };
}
export function testStatus() {
  const cur = currentPhase(), p = progress();
  if (!cur || trackFinished()) return null;
  const conf = confirmacaoStatus(), ph = conf ? conf.ph : cur;
  const full = p.week > ph.stages, early = !conf && !full && p.week >= earlyFrom(ph);
  if (!conf && !full && !early) return null;
  const reg = registroProvas(p, ph, !!conf), partes = gruposDe(ph).map(x => parteStatus(x, reg.g[x.g], early, !!conf));
  const abertas = partes.filter(x => x.estado === "aberta"), espera = partes.filter(x => x.estado === "espera").sort((a, b) => a.nextTry.localeCompare(b.nextTry));
  const foco = abertas[0] || espera[0] || partes[0];
  return { ph, rank: ph.rank, early, conf: !!conf, partes, tentativa: foco.tentativa ?? null, t1: foco.t1, de: foco.de, ate: foco.ate, expirou: foco.expirou,
    nextTry: conf?.nextTry || (abertas.length ? null : foco.nextTry || null) };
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
    if (ph.tests.every(([n, meta]) => (vals[testKey(n) || n] || 0) >= meta - 1e-9) && vOk(ph)) r++; else break;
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
  "Correr sem parar": "corrida", [NOME_PROVA.t10]: "t10", [NOME_PROVA.t21]: "t21", [NOME_PROVA.t42]: "t42",
  "Muscle ups seguidos": "muscleUp", "Handstand push ups na parede seguidos": "hspu", "Handstand push ups livres seguidos": "hspuLivre",
  "Human flag com pernas abertas (cada lado)": "bandeiraAberta", "Human flag completa (cada lado)": "bandeira",
  "Barras até o peito seguidas": "barraPeito", "Parada de mão na parede": "parada",
  "Flexões pike seguidas": "pike", "Flexões pike com os pés no banco seguidas": "pikeAlto",
  "Barra fixa com carga extra": "barraPeso", "Mergulho com carga extra": "mergulhoPeso",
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
  "Muscle up": "muscleUp", "Série longa de muscle ups": "muscleUp",
  "Handstand push up na parede": "hspu", "Série longa de handstand push ups": "hspu", "Handstand push up livre": "hspuLivre",
  "Human flag completa (cada lado)": "bandeira", "Human flag com pernas abertas (cada lado)": "bandeiraAberta",
  "Barra explosiva (peito na barra)": "barraPeito", "Parada de mão na parede": "parada",
  "Flexão pike": "pike", "Flexão pike com os pés no banco": "pikeAlto",
};
// Habilidades: treinadas longe da falha (a calibragem fica mais baixa que a das séries comuns)
const HABILIDADES = new Set(["muscleUp", "hspu", "bandeira", "bandeiraAberta", "barraPeito", "parada"]);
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
  if (ehTempo(key)) { // quem fecha a prova também correu a distância sem parar
    if (!(pr("corrida") >= DIST[key])) S.pr.corrida = { v: DIST[key], d: date, best: Math.max(DIST[key], S.pr.corrida?.best ?? 0) };
    return old?.best != null && v > old.best + 1e-9 ? registrarRecorde(key, `${nome}, tempo`, tempoTxt(minDe(old.best, key)), tempoTxt(minDe(v, key)), trilhaRetem(id => temProva(id, key))) : null;
  }
  if (kg) return old?.bestKg != null && kg > old.bestKg
    ? registrarRecorde(key, `${nome} (máximo estimado, kg)`, Math.round(old.bestKg), Math.round(kg), trilhaRetem(id => temProva(id, key))) : null;
  if (old?.best != null && v > old.best) return registrarRecorde(key, nome, old.best, v, trilhaRetem(id => temProva(id, key)));
  return null;
}

// Séries normais: de ~70% a ~85% do seu máximo ao longo da fase. Série longa (sem parar): de ~90% a ~115%.
// O valor da tabela continua sendo o mínimo: a calibragem só aumenta.
export const CALIB = { serie: [0.7, 0.85], longa: [0.9, 1.15], habilidade: [0.5, 0.65] };
function calibrate(it, k, leve) {
  const key = EX_KEY[it.nome], v = key && pr(key);
  if (!v) return it;
  const [a, b] = it.series === 1 ? CALIB.longa : HABILIDADES.has(key) ? CALIB.habilidade : CALIB.serie;
  const pct = lerp(a, b, k);
  const alvo = Math.max(1, Math.round(v * pct * (leve ? DELOAD_FACTOR : 1)));
  return alvo > it.alvo ? { ...it, alvo, calib: { v, pct: Math.round(pct * 100) } } : it;
}

// ---- corrida ajustada ao que você corre hoje (trilhas combinadas) ----------------------------------
// A força pode estar numa etapa que a corrida ainda não acompanha (ou o contrário). O longão do dia não passa de 15%
// acima da sua maior corrida sem parar das últimas 6 semanas, até alcançar o plano; e, se você já corre bem mais que o
// plano, sobe até 70% dela (no máximo 1,4× o plano). As outras linhas de corrida do treino acompanham na mesma proporção.
export const CORRIDA_DIAS = 42, CORRIDA_SOBE = 1.15;
export function maiorCorrida6sem(date = today()) {
  let m = 0;
  for (let i = 0; i <= CORRIDA_DIAS; i++) {
    const rec = S.days[addDays(date, -i)]; if (!rec) continue;
    for (const e of rec.extras || []) if (e.gps?.tipo === "corrida") m = Math.max(m, e.gps.km || 0);
    for (const w of [rec.workout, rec.treino2]) if (w?.done) (w.plano?.itens || []).forEach((it, e) => {
      if (it.un === "km" && /corrida/i.test(it.nome) && w.sets?.[e]?.[0]) m = Math.max(m, it.alvo * (w.sets[e][0] === "low" ? .8 : 1));
    });
  }
  const p = S.pr?.corrida; // a prova da Avaliação: inteira por 6 semanas, depois conta 80%
  if (p?.v > 0) m = Math.max(m, daysBetween(p.d, date) <= CORRIDA_DIAS ? p.v : p.v * .8);
  return Math.round(m * 10) / 10;
}
function fatorCorrida(ph, k, date) {
  const l = ph.days.flatMap(([, exs]) => exs).find(x => x[7]?.corrida === "longao"); if (!l) return null;
  const plano = lerp(l[2], l[4], k), maior = maiorCorrida6sem(date), teto = Math.max(2, maior * CORRIDA_SOBE), piso = Math.min(maior * .7, plano * 1.4);
  const f = plano > teto ? teto / plano : piso > plano ? piso / plano : 1;
  return Math.abs(f - 1) < .02 ? null : { f, maior, menos: f < 1 };
}
function ajustarCorrida(it, a) {
  if (!a || !it.corrida || it.corrida === "trote") return it;
  const alvo = it.un === "km" ? Math.max(1, Math.round(it.alvo * a.f * 10) / 10) : it.alvo, series = it.un === "m" ? Math.max(2, Math.round(it.series * a.f)) : it.series;
  return alvo === it.alvo && series === it.series ? it : { ...it, alvo, series, corridaAj: { maior: a.maior, menos: a.menos } };
}
// Ritmos da prova da fase nas dicas: {ritmo} (o da prova) e {tiro} (20 s/km mais rápido na meia e na maratona, 8 s nos 10 km)
function comRitmo(dica, ph) {
  if (!dica.includes("{")) return dica;
  const t = ph.tests.find(([, , un]) => ehTempo(un)); if (!t) return dica.replace(/\{\w+\}/g, "o ritmo da sua prova");
  const min = minDe(t[1], t[2]) / DIST[t[2]];
  return dica.replace("{ritmo}", ritmoTxt(min)).replace("{tiro}", ritmoTxt(min - (t[2] === "t10" ? 8 : 20) / 60));
}

// A linha principal de corrida de um treino (sem aquecimento e trote): { i, it } ou null
export function linhaCorrida(w) {
  const l = w?.plano?.modo ? [] : w?.plano?.itens || [];
  const i = l.findIndex(it => it.corrida ? it.corrida !== "trote" : ["km", "m", "min"].includes(it.un) && /corrida|trote|tiro|forte \+/i.test(it.nome) && !/aquec|estacion/i.test(it.nome));
  return i < 0 ? null : { i, it: l[i] };
}

// ---- Sem barra alta hoje ------------------------------------------------------------------------------
// Muscle up e human flag pedem uma barra livre por cima e um poste ou espaldar. Nos dias deles, quem não consegue ir ao
// local com barra alta troca só esses exercícios; a missão vale igual e a Dungeon de Rank continua pedindo o de verdade.
const S_BANDEIRA = ["Prancha lateral com elevação de quadril (cada lado)", 1.5, "O mais perto da human flag sem poste: quadril sobe e desce, corpo em linha.", "reps"];
export const SEM_BARRA_ALTA = {
  "Muscle up": ["Barra explosiva (peito na barra)", 1.3, "Puxe o mais rápido que conseguir, até o peito encostar na barra. Sem balanço."],
  "Série longa de muscle ups": ["Barra explosiva (peito na barra)", 1.3, "Sem parar, o mais rápido que conseguir."],
  "Mergulho na barra reta": ["Mergulho nas paralelas", 1.5, "Tronco inclinado, amplitude completa."],
  "Suporte no poste para a human flag (cada lado)": S_BANDEIRA,
  "Human flag, da grupada às pernas abertas (cada lado)": [S_BANDEIRA[0], 2.5, S_BANDEIRA[2], "reps"],
  "Human flag completa (cada lado)": [S_BANDEIRA[0], 2, S_BANDEIRA[2], "reps"],
};
const trocar = (it, s) => {
  const [nome, x, dica, un] = s, { corrida, ...resto } = it;
  return { ...resto, nome, un: un || it.un, alvo: it.un === "km" ? it.alvo : Math.max(1, Math.round(it.alvo * x)), dica, orig: it.nome, calib: undefined };
};
export const semBarraAlta = plano => ({ ...plano, semBarraAlta: true, itens: plano.itens.map(it => SEM_BARRA_ALTA[it.nome] ? trocar(it, SEM_BARRA_ALTA[it.nome]) : it) });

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
  "Muscle up": ["Flexão explosiva", 2, "Empurre forte, as mãos saem do chão."], "Série longa de muscle ups": ["Flexão explosiva", 1.5, "Sem parar, as mãos saem do chão."],
  "Barra explosiva (peito na barra)": ["Remada curvada com a mochila, explosiva", 2.5, MOCHILA], "Mergulho na barra reta": S_DIAMANTE,
  "Suporte no poste para a human flag (cada lado)": S_BANDEIRA, "Human flag, da grupada às pernas abertas (cada lado)": SEM_BARRA_ALTA["Human flag, da grupada às pernas abertas (cada lado)"],
  "Human flag completa (cada lado)": SEM_BARRA_ALTA["Human flag completa (cada lado)"],
  "Barra fixa com carga extra": ["Remada curvada com a mochila pesada", 2, MOCHILA], "Barra supinada com carga extra": ["Remada com a mochila, pegada supinada", 2, MOCHILA],
  "Mergulho com carga extra": ["Flexão com a mochila nas costas", 1.8, "Mochila carregada nas costas, corpo reto, peito quase no chão."],
  "Mergulho com carga extra, mais leve": ["Flexão com a mochila nas costas", 1.6, "Mochila carregada nas costas, corpo reto, peito quase no chão."],
  "Front lever avançado (tuck aberto)": S_OCA,
  "Agachamento pistola assistido (cada perna)": ["Agachamento pistola até um banco baixo ou sofá (cada perna)", 1, "Sente devagar e levante com uma perna só."],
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
    return trocar({ ...it, carga: undefined, corpo: undefined }, s);
  }) };
}

// Chuva forte: a corrida da trilha combinada vira corrida parada (ou esteira), em minutos, até 40
const RITMO_IND = 6, corridaIndoor = it => it.corrida && it.corrida !== "trote"
  ? { nome: "Corrida estacionária (ou esteira)", series: 1, un: "min", corrida: it.corrida, orig: it.nome, dica: "Joelhos altos, ritmo constante. Tem esteira? Faça a distância normal nela.",
    alvo: Math.min(40, Math.max(8, Math.round((it.un === "km" ? it.alvo : it.series * it.alvo / 1000 * 1.5) * RITMO_IND))) } : it;

// Treino prescrito para a data, na etapa atual. { titulo, itens: [{nome, series, alvo, un, dica}], barraAlta }
// No dia marcado "sem aparelhos" (viagem ou chuva), os exercícios de barra, paralela e banco vêm trocados; no dia "sem
// barra alta", só o muscle up e a human flag.
export function workoutFor(date, indoor = false) {
  const plano = workoutBase(date, indoor), d = S.days[date]; if (!plano) return plano;
  return d?.semAparelhos ? semAparelhos(plano) : d?.semBarraAlta && plano.barraAlta ? semBarraAlta(plano) : plano;
}
function workoutBase(date, indoor = false) {
  const t = currentTrack(), ph = currentPhase(); if (!t || !ph) return null;
  const p = progress(), stage = Math.min(p.week, ph.stages), k = ph.stages > 1 ? (stage - 1) / (ph.stages - 1) : 1;
  const leve = isDeload(stage, ph.stages), idx = workoutIndex(), comb = combinada(t.id);
  const [titulo, exs, op] = indoor && soCorrida(t.id) ? runIndoor : ph.days[idx], aj = comb ? fatorCorrida(ph, k, date) : null;
  return {
    idx, titulo, stage, stages: ph.stages, leve, ...(op?.barraAlta ? { barraAlta: true } : {}), ...(comb ? { combinado: true } : {}),
    itens: exs.filter(x => x[7]?.semana == null || x[7].semana === stage % 2).map(([nome, s0, r0, s1, r1, un, dica, extra]) => ({
      nome, ...(un === "km" || un === "m" && s0 === 1 ? { series: 1, alvo: Math.round(lerp(r0, r1, k) * (leve ? DELOAD_FACTOR : 1) * 10) / 10 }
        : un === "m" ? { series: Math.round(lerp(s0, s1, k) * (leve ? DELOAD_FACTOR : 1)) || 1, alvo: r0 }
        : prescribe([s0, r0, s1, r1], k, leve)), un, dica: comRitmo(dica, ph), ...(extra || {}), // extra: carga, inc, halter, corpo, prova; corrida
    })).map(it => temTag("calistenia", t.id) ? calibrate(it, k, leve) : it).map(it => ajustarCorrida(it, aj)).map(it => comb && indoor ? corridaIndoor(it) : it),
  };
}

// "x" (academia) e "xc" (com o peso do corpo): máximo estimado ÷ peso do corpo · "t10", "t21", "t42": velocidade → tempo
export const ehCarga = un => un === "x" || un === "xc";
export const unitLabel = (v, un) => un === "reps" ? `${v} reps` : ehCarga(un) ? `${typeof v === "number" ? v.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) : v}× o peso`
  : ehTempo(un) ? (v > 0 ? tempoTxt(minDe(v, un)) : "sem tempo") : `${v} ${un}`;
