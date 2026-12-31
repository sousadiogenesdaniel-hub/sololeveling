// Missão: trilha, treino do dia, ponto por GPS, treino indoor em dia de chuva, Dungeon de Rank
import { views, actions, refresh } from "../core.js";
import { S, day, save, photos } from "../store.js";
import { today, addDays, daysBetween, esc, fmt, fmtTime, fmtDate, getPosition, getPreciseFix, distM, shrinkImage, uid, $, num } from "../util.js";
import { header, panel, toast, sysMessage, showEvents, modal, closeModal, confirmBox, aviso } from "../ui.js";
import { panel as panelBase } from "../ui.js";
import { completeWorkout, completeTreino2, slotHoje, sessaoAtiva, passTest, isRestDay, kcalSessao, minDepois, duracaoPlano, grant, R, RANK_ORDER } from "../game.js";
import { TRACKS, trackById, currentTrack, currentPhase, progress, workoutFor, precisaAparelho, testStatus, TEST_COOLDOWN, JANELA_2A, trackFinished, unitLabel, SESSIONS_PER_STAGE, testKey, setPR,
  nomeDungeonRank, CHEFE_DIAS, chefeAtrasado, medicaoStatus, provasMedicao, medicaoHoje, rankMedido, propV, vOk, V_DIAS, V_MIN,
  GRUPOS_TRILHA, linhaCorrida, gravarParte, PARTE_VALE, ehCarga, ehTempo, temTag, SEM_BARRA_ALTA } from "../tracks.js";
import { nomeTrilha, aplicarMedicao, pularMedicao, vencerAtrasado, falhouAtrasado } from "../medicao.js";
import { premiarAtividades, corridaMissao, marcarCorrida, ligarTrecho, fecharTrecho, soltarCorridas, trechoAoVivo, corridaEmAtividades, trechosTxt, mostrador, medidorVivo, abrirVaga, guardadoTxt, corridaIncompleta, contarCorrida } from "./extras.js";
import { statusList, avaliacaoLiberada, avaliacaoForm, provasHoje, avaliouHoje } from "./avaliacao.js";
import { camposProva, lerProva, metaEmKg, cargaSugerida, registrarCargas } from "../carga.js";
import { posMissao } from "../recompensas.js";
import { derrotarChefe, avancarForma } from "../colecao.js";
import { K, chefeDe, desperto, noExercito } from "../classes.js";
import { arteCol } from "../arte-colecao.js";
import { telaMissaoConcluida, mostrarRecordes, mostrarClasseSePreciso, mostrarFormaNova, mostrarTitulos } from "./recompensas-ui.js";
import { mostrarGrandes } from "./grandes.js";
import { checarConquistas } from "../conquistas.js";
import { botaoCompartilhar } from "../cartao.js";
import { trilhaFx, serieFx, RANK_COLORS } from "../fx.js";
import { botaoDoente } from "./doenca.js";

const INDOOR_MIN = 25;        // minutos mínimos do treino indoor
const PUNCH_EXPIRES_H = 5;    // ponto de entrada vence depois disso

// Regras do ponto (pisos fixos: o Perfil pode aumentar, nunca diminuir)
export const MIN_DIST = 1000, MIN_MIN = 30;
const minDist = () => Math.max(MIN_DIST, S.profile.minDist ?? MIN_DIST);
const minMin = () => Math.max(MIN_MIN, S.profile.minMin ?? MIN_MIN);
const elapsedMin = w => (Date.now() - w.in.t) / 60000; // no local

// Treino dividido em dois horários (trilhas combinadas): ponto de entrada e de saída nas duas partes, no mesmo dia
const PARTE_MIN = 15;         // minutos mínimos de cada parte
const pausado = w => !!w && !w.done && !w.in && !!w.partes?.length;
const emCurso = t => sessaoAtiva(t) || (pausado(S.days[t]?.workout) ? S.days[t].workout : null); // andando ou entre as duas partes
const minFeitos = w => (w.partes || []).reduce((n, x) => n + x.min, 0);

// Missão correndo de casa: a ida e a volta contam na corrida da missão. O percurso medido pelo GPS é a prova, e o tempo
// de um trecho só conta com TRECHO_M medidos (o local fica sempre a mais de 1 km de casa). w.rota: { saiu (hora de casa),
// voltando, fim }. O treino só existe a partir do ponto no local: antes disso há só o GPS ligado (S.tracking.missao).
const TRECHO_M = 900;
const saiuEm = w => w.rota?.saiu || w.in.t;
const minPedidos = w => w.partes ? Math.max(PARTE_MIN, minMin() - minFeitos(w)) : minMin();
// Quantos minutos faltam para poder sair do local, e se quem segura é o mínimo no local
function faltaSair(w) {
  const total = minPedidos(w) - (Date.now() - saiuEm(w)) / 60000, local = w.rota?.saiu ? PARTE_MIN - elapsedMin(w) : 0;
  return { min: Math.ceil(Math.max(total, local)), local: local > total };
}
const temCorrida = (w, seg = false) => !seg && !w.indoor && !!linhaCorrida(w);
// A corrida da missão até agora, somando os trechos: barra e texto (o relógio da tela atualiza os dois)
const faltaCorrida = c => { const n = c.un === "km" ? Math.max(.01, c.alvo - c.feito) : Math.max(1, Math.ceil(c.alvo - c.feito));
  return `falta${n >= 2 ? "m" : ""} <b>${c.un === "km" ? fmt(n, 2) : n} ${c.un}</b>`; };
const txtCorrida = c => !c.mede ? `${fmt(c.km, 2)} km corridos. Os tiros você marca na lista.`
  : c.pronta ? `✔ Corrida completa: ${fmt(c.feito, c.un === "km" ? 2 : 0)} de ${fmt(c.alvo, c.alvo % 1 ? 1 : 0)} ${c.un}`
  : `${c.un === "km" ? fmt(c.feito, 2) : Math.floor(c.feito)} de ${fmt(c.alvo, c.alvo % 1 ? 1 : 0)} ${c.un} · ${faltaCorrida(c)}`;
const barraCorrida = c => `${c.mede ? `<div class="bar" style="height:8px"><i id="cm-bar" style="width:${Math.min(100, c.feito / c.alvo * 100)}%"></i></div>` : ""}
  <p class="center small ${c.pronta ? "ok" : "muted"}" id="cm-txt" style="margin:4px 0 0">${txtCorrida(c)}</p>`;

// Locais de treino: o ponto só vale dentro do raio de um local cadastrado
export const SPOT = { raio: 100, folgaMax: 50, max: 3, carenciaDias: 3 };
const spots = () => (S.spots ||= []);
const activeSpots = () => spots().filter(s => s.validFrom <= today());

// ---- Modo viagem ---------------------------------------------------------------------------
// Só ativa a 50 km ou mais de casa (GPS preciso, descontando a margem). Na viagem, o ponto vale em qualquer lugar a
// 50 km+ de casa e a saída tem que ser no mesmo lugar da entrada; o tempo mínimo é o de sempre. Termina sozinho no
// primeiro ponto batido perto de casa (a menos de 50 km). Chegou a 30 dias, o jogador informa quantos dias a mais
// vai ficar (o ponto de viagem só volta a valer depois disso). O dia de estrada é um dia normal: sem treino, é falta.
export const VIAGEM = { km: 50, dias: 30, maxExtra: 60 };
export const viagem = () => S.viagem || null;
const viagemLimite = v => v.ate || addDays(v.inicio, VIAGEM.dias);
const viagemVencida = () => { const v = viagem(); return !!v && today() >= viagemLimite(v); };
const emViagem = pos => !!viagem() && pos.garantida >= VIAGEM.km * 1000;
function encerrarViagem() {
  const v = viagem(); if (!v) return null;
  const dias = daysBetween(v.inicio, today());
  (S.viagens ||= []).push({ inicio: v.inicio, fim: today(), dias, ...(v.extensoes ? { extensoes: v.extensoes } : {}) });
  delete S.viagem;
  grant(0, 0, `Modo viagem encerrado: ${dias} dia${dias === 1 ? "" : "s"} fora`);
  return dias;
}
function viagemCard() {
  const v = viagem(); if (!v) return "";
  const dias = daysBetween(v.inicio, today()), vencida = viagemVencida(), t = today();
  return panel(`Modo viagem · dia ${dias + 1}`, `<p style="margin-top:0">Desde ${fmtDate(v.inicio)}. O ponto vale em qualquer lugar a <b>${VIAGEM.km} km ou mais de casa</b>, com a saída no mesmo lugar da entrada e o tempo mínimo de sempre.</p>
    ${vencida ? `<p class="warn">A viagem chegou a ${dias} dias. Quantos dias a mais você fica? Até responder, o ponto de viagem não vale.</p>
      <form data-act="estenderViagem" class="row" style="gap:8px"><input id="vg-dias" name="dias" inputmode="numeric" placeholder="dias" style="max-width:90px" aria-label="Dias a mais">
      <button class="btn primary grow">Confirmar</button></form>`
      : `<p class="small muted">${v.ate ? `Estendida até ${fmtDate(v.ate)}.` : `Até ${VIAGEM.dias} dias sem precisar avisar nada.`} O modo acaba sozinho quando você bater o ponto perto de casa.</p>`}
    <p class="small">Sem barras por perto? Na missão, toque em <b>Sem aparelhos hoje</b>: barra, paralela e banco viram exercícios no chão e com a mochila.</p>
    <p class="small muted" style="margin-bottom:0">O dia de estrada é um dia normal: sem treino, é falta. Se tiver 100 HP, usar a folga fica a seu critério.</p>
    <button class="btn ghost sm block" style="margin-top:8px" data-act="encerrarViagem">Já voltei: encerrar o modo viagem</button>`, "", `<span class="chip warn">✈️ Viagem</span>`);
}
actions.ativarViagem = async () => {
  if (viagem()) return;
  const pos = await locate(); if (!pos) return;
  if (pos.garantida < VIAGEM.km * 1000) return sysMessage("Modo viagem não ativado", `<p>${posLine(pos)}</p><p>O modo viagem só ativa a <b>${VIAGEM.km} km ou mais</b> de casa, descontando a margem do GPS.</p>
    <p class="small muted">Mais perto que isso, cadastre o local de treino (vale ${SPOT.carenciaDias} dias depois).</p>`);
  if (!await confirmBox("Ativar o modo viagem", `Você está a ${fmt(pos.dist / 1000)} km de casa. O ponto passa a valer em qualquer lugar a ${VIAGEM.km} km ou mais de casa, até você bater o ponto perto de casa de novo.`, "Ativar")) return;
  S.viagem = { inicio: today() };
  grant(0, 0, `Modo viagem ativado a ${fmt(pos.dist / 1000)} km de casa`);
  save(); refresh();
};
actions.estenderViagem = d => {
  const v = viagem(), n = Math.round(num(d.dias) ?? 0); if (!v) return;
  if (!(n >= 1 && n <= VIAGEM.maxExtra)) return toast(`Informe de 1 a ${VIAGEM.maxExtra} dias.`);
  v.ate = addDays(today(), n); (v.extensoes ||= []).push({ d: today(), dias: n });
  grant(0, 0, `Viagem estendida: mais ${n} dias (até ${fmtDate(v.ate)})`);
  save(); refresh(); toast(`Modo viagem até ${fmtDate(v.ate)}.`);
};
actions.encerrarViagem = async () => {
  if (!await confirmBox("Encerrar o modo viagem", "O ponto volta a valer só no seu local de treino de sempre.", "Encerrar")) return;
  const dias = encerrarViagem(); save(); refresh();
  if (dias != null) toast(`Modo viagem encerrado (${dias} dias).`);
};

// As 12 trilhas, por grupo. acao: o botão de cada uma ("Iniciar"); também usada na abertura de um personagem novo
export function listaTrilhas(botao = t => `<button class="btn sm primary" data-act="pickTrack" data-id="${t.id}">Iniciar</button>`, fora = []) {
  return GRUPOS_TRILHA.map(([g, nome]) => { const l = TRACKS.filter(t => t.grupo === g && !fora.includes(t.id)); return !l.length ? "" : `<h3 class="tl-grupo">${nome}</h3>
    <ul class="list tl-lista">${l.map(t => `<li><span class="tl-ico">${t.icone}</span>
      <div class="grow"><div class="row between"><b>${esc(t.nome)}</b>${botao(t)}</div><p class="small muted" style="margin:4px 0 0">${esc(t.resumo)}</p>
        <details class="tl-provas"><summary class="small glow">O que o rank S pede</summary>
          <ul class="small muted">${t.phases.at(-1).tests.map(([n, m, un]) => `<li>${esc(n)}: <b class="num">${unitLabel(m, un)}</b></li>`).join("")}${t.phases.at(-1).vMin ? `<li>Ombro ÷ cintura: <b class="num">${fmt(t.phases.at(-1).vMin, 2)}</b></li>` : ""}</ul></details></div></li>`).join("")}</ul>`; }).join("");
}
function chooseTrack() {
  return `${header()}<div class="stack">
    ${panel("Escolha sua trilha", `<p>A trilha define seus treinos diários. O Sistema aumenta as cargas conforme você cumpre as missões.</p>
    <p class="small muted">Nas combinadas, todo treino tem força e corrida juntas, com um rank só: o treino é mais longo.</p>${listaTrilhas()}`)}</div>`;
}
// Começa a trilha do personagem. O primeiro personagem começa amanhã; quem já joga, hoje.
export function iniciarTrilha(id, desde = null) {
  S.track = { id, startDate: desde || (S.game.log.length || Object.keys(S.days).length ? today() : addDays(today(), 1)) };
  S.trackSince ??= S.track.startDate;
  const p = progress(id);
  p.inicio ??= S.track.startDate;
  if (!p.phase && !p.medicao?.feito) p.medicao = { ...(p.medicao || {}), pendente: true }; // 1ª missão: Medição de Rank
  return p;
}
export async function trilhaIniciada(depois = refresh) {
  const id = S.track.id, p = progress(id), ph = currentPhase(), tr = trackById(id);
  await trilhaFx({ id, nome: tr.nome, icone: tr.icone, fase: ph.nome, rank: ph.rank });
  await new Promise(res => sysMessage("Trilha iniciada", `<p class="mid glow">${tr.nome}</p>
    ${p.medicao?.pendente ? `<p>A primeira missão é a <b>Medição de Rank</b>: as provas de todos os ranks da trilha, para o Sistema saber de onde você parte.</p>` : `<p>Fase <b>${ph.nome}</b>. Sua primeira meta tem prazo de <b>${ph.prazo}</b>.</p>`}
    <p class="small muted">6 treinos por semana, 1 dia de descanso. Faltou, pagou.</p>`, { onClose: res }));
  depois();
}
actions.pickTrack = async ({ id }) => {
  if (S.track || !trackById(id)) return; // uma trilha por personagem
  iniciarTrilha(id); save();
  await trilhaIniciada();
};

function trailCard() {
  const t = currentTrack(), p = progress(), ph = currentPhase(), fim = trackFinished();
  const fases = t.phases.map((f, i) => {
    if (i < p.phase) return `<li><span class="ok">✔</span><span class="grow">${f.nome} <span class="small muted">(${f.prazo})</span></span><span class="chip ok">Conquistada</span></li>`;
    if (i === p.phase) return `<li><span class="glow">▶</span><span class="grow"><b>${f.nome}</b> <span class="small muted">(${f.prazo})</span></span><span class="chip">Atual</span></li>`;
    return `<li class="muted"><span>🔒</span><span class="grow">??? <span class="small">Meta oculta</span></span></li>`;
  }).join("");
  const stage = fim ? ph.stages : Math.min(p.week, ph.stages);
  if (fim) return panel(`Trilha: ${t.nome}`, `<p class="mid glow" style="margin-top:0">Rank S: o topo da trilha</p>
    <p class="small">Os treinos da fase <b>${ph.nome}</b> continuam, na carga da etapa final, com uma semana leve a cada 4. Quem chega aqui treina para ficar.</p>
    <div class="row between small"><span class="muted">Semana desta manutenção</span><span class="num">${p.week} · ${p.sessions}/${SESSIONS_PER_STAGE} treinos</span></div>
    <h3 style="margin-top:10px">Seu status <span class="muted">(seu máximo / meta)</span></h3>${statusList(ph)}
    <a class="btn sm block" style="margin:8px 0 12px" href="#/avaliacao">Teste de Avaliação: atualizar meus máximos</a>
    <ul class="list small">${fases}</ul>
    <a class="btn sm ghost block" style="margin-top:8px" href="#/evolucao">Ver quadro de assiduidade</a>`);
  const pct = ((stage - 1) * SESSIONS_PER_STAGE + (p.week > ph.stages ? 0 : p.sessions)) / (ph.stages * SESSIONS_PER_STAGE) * 100;
  return panel(`Trilha: ${t.nome}`, `
    <div class="row between small"><span>Etapa <b class="glow">${stage}</b> de ${ph.stages}</span>
      <span class="muted">${p.week > ph.stages ? `Dungeon de Rank ${ph.rank} aberta` : `${p.sessions}/${SESSIONS_PER_STAGE} treinos no alvo para subir a carga`}</span></div>
    ${p.week <= ph.stages ? `<p class="small muted" style="margin:4px 0 0">Conta o treino com todas as séries feitas e pelo menos 80% dos exercícios no alvo (todas as séries verdes).</p>` : ""}
    ${p.week < Math.ceil(ph.stages / 2) + 1 ? `<p class="small muted" style="margin:4px 0 0">Entrada antecipada na Dungeon de Rank a partir da etapa ${Math.ceil(ph.stages / 2) + 1}.</p>` : ""}
    ${ph.grupos ? `<p class="small muted" style="margin:4px 0 0">A Dungeon de Rank ${ph.rank} é em ${ph.grupos.length} dias: ${ph.grupos.map(x => x.toLowerCase()).join(" · ")}.</p>` : ""}
    ${p.atras ? `<p class="small muted" style="margin:4px 0 0">Chefes dos ranks que a Medição pulou: ${p.atras.ate - p.atras.prox} por vencer, um por semana.</p>` : ""}
    <div class="bar" style="margin:6px 0 12px"><i style="width:${p.week > ph.stages ? 100 : pct}%"></i></div>
    <h3>Dungeon de Rank ${ph.rank}: <span style="color:${RANK_COLORS[ph.rank]}">${nomeDungeonRank(ph.rank)}</span> · ~${ph.prazo.replace("~", "")} de jogo perfeito</h3>
    <p class="small" style="margin:4px 0">${ph.meta}</p>
    <h3 style="margin-top:10px">Seu status <span class="muted">(seu máximo / meta)</span></h3>
    ${statusList(ph)}
    <a class="btn sm block" style="margin:8px 0 12px" href="#/avaliacao">${S.pr && Object.keys(S.pr).length ? "Teste de Avaliação: atualizar meus máximos" : "Fazer o Teste de Avaliação (seus máximos)"}</a>
    <ul class="list small">${fases}</ul>
    <a class="btn sm ghost block" style="margin-top:8px" href="#/evolucao">Ver quadro de assiduidade</a>`);
}

const fmtV = (v, un) => ehTempo(un) ? unitLabel(v, un) : unitLabel(fmt(v, ehCarga(un) ? 2 : un === "km" || v % 1 ? 1 : 0), un);
const aoMenos = (v, un) => `${ehTempo(un) ? "até" : "≥"} ${fmtV(v, un)}`;
// Quanto a 2ª tentativa precisa, prova a prova, para a média bater a meta
const precisaNa2a = (tests, t1) => tests.map(([n, meta, un], i) => { const q = ehTempo(un) ? 1e6 : ehCarga(un) ? 100 : 10;
  return { n, un, v1: t1.vals[i], min: Math.max(0, Math.ceil((2 * meta - (t1.vals[i] || 0)) * q - 1e-6) / q) }; });
const listaPrecisa = l => `<ul class="list small">${l.map(x => `<li><span class="grow">${esc(x.n)} <span class="muted">(1ª: ${fmtV(x.v1 || 0, x.un)})</span></span>
  <b class="num">${x.min ? aoMenos(x.min, x.un) : "já garantido"}</b></li>`).join("")}</ul>`;

// Academia, do rank C em diante: a proporção do V (ombro ÷ cintura) também é exigida
function reqV(ph) {
  if (!ph.vMin) return "";
  const p = propV(), ok = vOk(ph);
  const sua = p.v != null ? `a sua: <b class="num">${fmt(p.v, 2)}</b> em ${fmtDate(p.d, { day: "2-digit", month: "2-digit" })}${p.fresca ? "" : ` (mais de ${V_DIAS} dias: meça de novo)`}` : esc(p.falta || "ainda sem medida");
  return `<p class="small ${ok ? "ok" : "warn"}">${ok ? "✔" : "✗"} <b>Proporção do V:</b> ombro ÷ cintura de pelo menos <b>${fmt(ph.vMin, 2)}</b>, medida nos últimos ${V_DIAS} dias · ${sua}.${ok ? "" : ` Registre os ombros nas medidas semanais e o abdômen no mesmo dia (ou até 3 dias de diferença). Sem ela, a dungeon não abre o formulário.`}</p>`;
}
const vLinhaMedicao = id => trackById(id)?.phases.some(ph => ph.vMin) ? `<p class="small muted">Do rank C em diante, esta trilha também pede a <b>proporção do V</b> (ombro ÷ cintura, medida nos últimos ${V_DIAS} dias): ${Object.entries(V_MIN).map(([r, v]) => `${r} ${fmt(v, 2)}`).join(" · ")}${(p => p.v != null ? `. A sua: <b>${fmt(p.v, 2)}</b>${p.fresca ? "" : " (medida antiga)"}` : "")(propV())}.</p>` : "";
// Academia: como provar a força (uma série de 3 a 10 reps, até perto da falha; o Sistema estima o máximo)
const notaTempo = `<p class="small muted">Corrida contra o tempo: numa prova de rua ou sozinho, com o GPS do app em Atividades. O tempo já está ajustado à sua idade e ao seu sexo.</p>`;
const notaCarga = `<p class="small muted">Em cada levantamento, aqueça e faça <b>uma série só</b> com uma carga que dê de <b>3 a 10 reps</b>: faça todas as que conseguir com boa forma e pare quando a próxima sairia feia. Informe a carga e as reps: o Sistema estima o seu máximo e divide pelo seu peso de hoje. Peça ao professor para acompanhar o supino e o agachamento.</p>`;
// Dano no chefe: média de (resultado / meta) em cada prova, até 100% por prova. As partes vencidas contam inteiras; a
// 1ª entrada, o que ela fez.
const dano = (tests, vals) => tests.reduce((n, [, meta], i) => n + Math.min(1, (vals[i] || 0) / meta), 0);
const sofrido = st => st.partes.reduce((n, x) => n + (x.estado === "ok" ? x.tests.length : x.t1 ? dano(x.tests, x.t1.vals) : 0), 0) / st.ph.tests.length;
function chefeHtml(ph, st) {
  const k = chefeDe(ph.rank), d = sofrido(st), feitas = st.partes.filter(x => x.estado === "ok").length;
  return `<div class="cmd" style="margin-bottom:10px">${arteCol({ cmd: ph.rank }, { tam: 84 })}
    <div class="grow"><div class="small muted">Chefe da Dungeon de Rank ${ph.rank}</div><b style="color:${k.cor}">${k.nome}</b>
    <div class="hp" style="margin-top:6px"><i style="width:${Math.round(Math.max(0, 1 - d) * 100)}%"></i></div>
    <div class="small muted">${d ? `Ele já levou ${Math.round(d * 100)}% de dano${feitas ? ` (${feitas} de ${st.partes.length} dias vencidos)` : " na 1ª entrada"}. Cada prova é uma parte da vida dele.` : "Cada prova é uma parte da vida dele. Bata todas as metas para derrotá-lo."}</div>
    ${ph.rank === "D" && !desperto() ? `<div class="small glow" style="margin-top:4px">Vencer este chefe abre a sua classe: ${S.classe ? K().nome : `escolha uma ${noExercito()}`}.</div>` : ""}</div></div>`;
}
// O que a vitória dá
function sobreVitoria(ph, st) {
  if (st.atras) return `<p class="small glow">Venceu: +${R.testeXp} XP, +${R.testeOuro} Ouro e o chefe do seu lado, ${noExercito()}.</p>`;
  return `<p class="small glow">Venceu: rank ${ph.rank} na hora, em qualquer nível. ${ph.rank === "S" ? "É o topo: os treinos da fase continuam, e você" : "A fase seguinte começa (os treinos mudam) e você"} ganha +${R.testeXp} XP, +${R.testeOuro} Ouro e o chefe do seu lado, ${noExercito()}.</p>`;
}

// Formulário de uma parte (a dungeon inteira, quando é em um dia só)
function formParte(st, pt) {
  const ph = st.ph, precisa = pt.tentativa === 2 ? precisaNa2a(pt.tests, pt.t1) : null, id = i => `t${pt.g}-${i}`;
  if (!vOk(ph)) return reqV(ph);
  return `${reqV(ph)}<form data-act="submitTest" data-rascunho="teste${pt.g || ""}"><input type="hidden" name="g" value="${pt.g}">${pt.tests.some(([, , un]) => ehCarga(un)) ? notaCarga : ""}${pt.tests.some(([, , un]) => ehTempo(un)) ? notaTempo : ""}${pt.tests.map(([n, v, un], i) => `<div class="field">
      <label for="${id(i)}">${esc(n)} (meta: ${ehTempo(un) ? "até " : ""}${unitLabel(v, un)}${precisa ? ` · hoje: ${precisa[i].min ? aoMenos(precisa[i].min, un) : "qualquer valor"}` : ""})${ehCarga(un) ? `<br><span class="muted" style="text-transform:none;letter-spacing:0">${metaEmKg(precisa?.[i]?.min || v, undefined, un)}</span>` : ""}</label>
      ${camposProva(id(i), "t" + i, un)}</div>`).join("")}
      <button class="btn primary block">${pt.tentativa === 1 ? "Registrar 1ª entrada" : pt.tentativa === 2 ? "Registrar 2ª entrada" : "Enviar resultado"}</button></form>`;
}
const dm = d => fmtDate(d, { day: "2-digit", month: "2-digit" });
// Dungeon de Rank em mais de um dia: cada parte com o seu estado e o seu formulário
function partesHtml(st) {
  return st.partes.map((pt, i) => {
    const titulo = `Dia ${i + 1} · ${pt.nome}`, provas = `<p class="small muted" style="margin:4px 0">${pt.tests.map(([n, v, un]) => `${esc(n)}: <span class="num">${unitLabel(v, un)}</span>`).join(" · ")}</p>`;
    if (pt.estado === "ok") return `<div class="dr-parte ok"><div class="row between"><b>${titulo}</b><span class="chip ok">✔ vencido</span></div><p class="small muted" style="margin:4px 0 0">Em ${dm(pt.d)}. Vale até ${dm(pt.ate)}: vença os outros até lá.</p></div>`;
    if (pt.estado === "espera") return `<div class="dr-parte"><div class="row between"><b>${titulo}</b><span class="chip">${pt.tentativa === 2 ? "2ª entrada" : "Reabre"} ${dm(pt.nextTry)}</span></div>
      ${pt.tentativa === 2 ? `<p class="small muted" style="margin:4px 0">1ª entrada em ${dm(pt.t1.d)}. A 2ª vai de ${dm(pt.de)} a ${dm(pt.ate)} e pede:</p>${listaPrecisa(precisaNa2a(pt.tests, pt.t1))}` : provas}</div>`;
    return `<div class="dr-parte aberta"><div class="row between"><b>${titulo}</b><span class="chip glow">${pt.tentativa ? `${pt.tentativa}ª entrada` : "Aberto"}</span></div>${provas}
      ${pt.expirou ? `<p class="small warn" style="margin:4px 0">A 1ª entrada de ${dm(pt.expirou)} venceu sem a 2ª.</p>` : ""}
      <details><summary class="btn block" style="list-style:none">Registrar este dia</summary><div style="margin-top:12px">${formParte(st, pt)}</div></details></div>`;
  }).join("");
}

function testCard() {
  const st = testStatus(), ph = st.ph, varias = st.partes.length > 1, so = st.partes[0];
  // a cor é a do rank que a dungeon dá (classe dr-<rank> no CSS); o nome é próprio de cada rank
  const topo = `<p class="dr-nome">${nomeDungeonRank(ph.rank)}</p>`;
  const panel = (titulo, corpo, cls) => panelBase(titulo, topo + chefeHtml(ph, st) + corpo, `${cls || ""} dr dr-${ph.rank}`);
  const titulo = `Dungeon de Rank ${ph.rank}${st.atras ? " · rank pulado" : st.early ? " · entrada antecipada" : ""}`;
  const sobre = sobreVitoria(ph, st), form = () => formParte(st, so);
  const emDias = varias ? `<p class="small">São <b>${st.partes.length} dias</b>, em qualquer ordem. O dia vencido vale por ${PARTE_VALE} dias, enquanto você faz os outros; o que não vencer, você refaz só ele.</p>` : "";
  const volta = st.partes.some(x => x.tests.some(([, , un]) => un === "t21" || un === "t42")) ? "a corrida longa pede 3 semanas desde a última luta" : "um chefe por semana";
  const intro = st.atras ? `<p>Você entrou no rank <b>${st.medido}</b> pela Medição, e este chefe ficou para trás. As provas são as do rank <b>${st.medido}</b>: vencer confirma o que você mediu.${varias ? "" : " Uma entrada basta."}</p>` : "";
  if (st.atras && st.nextTry) return panel(titulo, `${intro}<p>Ele aparece em <b>${fmtDate(st.nextTry)}</b> (${volta}). Enquanto isso, siga os treinos da fase normalmente.</p>${sobre}`);
  if (varias) {
    const cedo = st.early ? `<p>Você já completou metade da fase <b>${ph.nome}</b>. Se já consegue as metas do rank <b>${ph.rank}</b>, prove agora${ph.rank === "S" ? ": é o último rank" : " e pule direto para a próxima fase"}.</p>
      <p class="small">Cada dia vale pela <b>média de 2 entradas</b> (a 2ª de ${JANELA_2A.de} a ${JANELA_2A.ate} dias depois da 1ª)${st.partes.some(x => x.tests.some(([, , un]) => un === "t21" || un === "t42")) ? "; a corrida longa, por uma só" : ""}.</p>`
      : st.atras ? intro : `<p>Você concluiu todas as etapas da fase <b>${ph.nome}</b>. Prove que está pronto para o rank <b>${ph.rank}</b>. No fim da fase, uma entrada por dia basta.</p>`;
    return panel(titulo, `${cedo}${emDias}${partesHtml(st)}${sobre}<p class="small muted" style="margin-bottom:0">Não venceu um dia? Nada se perde: ele reabre em ${st.atras ? CHEFE_DIAS : TEST_COOLDOWN} dias, e os treinos seguem normais.</p>`, st.nextTry ? "" : "good");
  }
  if (st.atras) return panel(titulo, `${intro}${sobre}<p class="small muted">Se não vencer, nada perde: o rank continua seu e o chefe volta em ${CHEFE_DIAS} dias.</p>${form()}`, "good");
  if (st.tentativa === 2) {
    if (st.nextTry) {
      return panel(titulo, `<p>1ª entrada feita em ${fmtDate(st.t1.d)}. A 2ª abre em <b>${fmtDate(st.de)}</b> e vai até <b>${fmtDate(st.ate)}</b>: descanse entre as duas.</p>
        <p class="small muted">Passa se a média das duas bater a meta em cada prova. Na 2ª, você vai precisar de:</p>${listaPrecisa(precisaNa2a(so.tests, so.t1))}${sobre}`);
    }
    return panel(titulo, `<p><b>2ª entrada</b> na Dungeon de Rank <b>${ph.rank}</b> (a 1ª foi em ${fmtDate(st.t1.d)}). Vale até ${fmtDate(st.ate)}.</p>
      <p class="small muted">Passa se a média das duas entradas bater a meta em cada prova. Faça descansado, no início do treino.</p>
      ${sobre}${form()}`, "good");
  }
  if (st.nextTry) {
    return panel(titulo, `<p>A Dungeon de Rank <b>${ph.rank}</b> reabre em <b>${fmtDate(st.nextTry)}</b>.</p>
      <p class="small muted">Uma entrada a cada ${TEST_COOLDOWN} dias. Enquanto isso, siga a fase normalmente; o Sistema avisa quando ela reabrir.</p>`);
  }
  if (st.early) {
    return panel(titulo, `<p>Você já completou metade da fase <b>${ph.nome}</b>. Se já consegue as metas do rank <b>${ph.rank}</b>, prove agora${ph.rank === "S" ? ": é o último rank" : " e pule direto para a próxima fase"}.</p>
      ${st.tentativa === 1 ? `<p class="small">Vale pela <b>média de 2 entradas em dias diferentes</b>: a 2ª entre ${JANELA_2A.de} e ${JANELA_2A.ate} dias depois da 1ª. Assim um dia inspirado não engana o Sistema.</p>`
        : `<p class="small">Uma entrada basta: uma corrida dessas não se repete na mesma semana.</p>`}
      ${st.expirou ? `<p class="small warn">A 1ª entrada de ${fmtDate(st.expirou)} venceu sem a 2ª. Comece de novo.</p>` : ""}
      ${sobre}<p class="small muted">Se não vencer, nada perde: continua a fase normalmente e a dungeon reabre em ${TEST_COOLDOWN} dias.</p>
      <details><summary class="btn block" style="list-style:none">Fazer a ${st.tentativa === 1 ? "1ª entrada" : "entrada"} agora</summary><div style="margin-top:12px">${form()}</div></details>`);
  }
  return panel(titulo, `<p>Você concluiu todas as etapas da fase <b>${ph.nome}</b>. Prove que está pronto para o rank <b>${ph.rank}</b>:
    informe seu melhor resultado em cada prova (faça descansado, de preferência no início do treino). No fim da fase, uma entrada basta.</p>
    ${sobre}${form()}`, "good");
}

const textoChefe = (ch, ph, trilha) => {
  const k = chefeDe(ph.rank), t = K().t;
  return `<p>${ch.corpo.cmd ? `Chefe derrotado: <b style="color:${k.cor}">${esc(k.nome)}</b>. ${!desperto() ? `Ele espera por você ${noExercito()}.`
      : ch.corpo.grau === "marechal" ? `${t.final} espera ${noExercito()}: exige ${t.finalExige}.` : t.chefeEspera}`
    : `Chefe derrotado de novo: ${t.pistaGrau.cavaleiro} ${noExercito()}.`}</p>${botaoCompartilhar("rank", { rank: ph.rank, trilha })}`;
};

actions.submitTest = async data => {
  const st = testStatus(), p = progress(), id = S.track.id;
  if (!st || st.nextTry) return toast("A Dungeon de Rank não está aberta agora.");
  const ph = st.ph, g = +data.g || 0, pt = st.partes.find(x => x.g === g), varias = st.partes.length > 1;
  if (pt?.estado !== "aberta") return toast("Esta parte não está aberta agora.");
  if (!vOk(ph)) return toast(`Antes, a proporção do V: ombro ÷ cintura de ${fmt(ph.vMin, 2)}, medida nos últimos ${V_DIAS} dias.`, 5000);
  const lidos = pt.tests.map(([, , un], i) => lerProva(data, "t" + i, un));
  if (lidos.some(x => !x)) return toast("Preencha todas as provas (com carga, a carga e as reps).");
  const vals = lidos.map(x => x.v);
  pt.tests.forEach(([n], i) => setPR(testKey(n), vals[i], today(), "teste", lidos[i])); // cada tentativa, mesmo reprovada, atualiza seus máximos
  day().testeFeito = id; // vale para concluir o "Dia de Dungeon de Rank" desta trilha
  if (S.rascunhos) delete S.rascunhos[`teste${g || ""}`];
  if (pt.tentativa === 1) {
    gravarParte(st, g, "t1", vals);
    save(); refresh();
    return aviso("1ª entrada registrada", `<p>Agora descanse. A 2ª entrada${varias ? ` de "${pt.nome}"` : ""} abre em <b>${fmtDate(addDays(today(), JANELA_2A.de))}</b> e vai até <b>${fmtDate(addDays(today(), JANELA_2A.ate))}</b>.</p>
      <p class="small muted">Passa se a média das duas bater a meta em cada prova. Na 2ª, você vai precisar de:</p>${listaPrecisa(precisaNa2a(pt.tests, { vals }))}
      <p class="small muted">O chefe levou ${Math.round(sofrido(testStatus()) * 100)}% de dano.</p>`).then(mostrarRecordes);
  }
  const media = pt.tentativa === 2;
  const finais = media ? vals.map((v, i) => (v + (pt.t1.vals[i] || 0)) / 2) : vals;
  const falhas = pt.tests.map(([n, meta, un], i) => ({ n, meta, un, v: finais[i] })).filter(x => x.v < x.meta - 1e-9);
  if (falhas.length) {
    const resta = Math.max(1, Math.round((1 - (sofrido({ ...st, partes: st.partes.filter(x => x !== pt) }) + dano(pt.tests, finais) / ph.tests.length)) * 100));
    gravarParte(st, g, "falhou"); if (st.atras) falhouAtrasado(id);
    save(); refresh();
    return aviso("O chefe resistiu", `<p>${chefeDe(ph.rank).nome} resistiu com ${resta}% da vida. ${media ? "Na média das duas entradas, ainda" : "Ainda"} falta em:</p>
      <ul class="list small">${falhas.map(f => `<li><span class="grow">${esc(f.n)}</span><b class="num">${fmtV(f.v, f.un)} de ${unitLabel(f.meta, f.un)}</b></li>`).join("")}</ul>
      <p class="small muted">${st.atras ? "Sem problema: o rank continua seu." : st.early ? "Sem problema: continue a fase normalmente." : "Continue treinando na etapa final."} ${varias ? `O dia "${pt.nome}" reabre` : "A dungeon reabre"} em ${fmtDate(testStatus()?.nextTry || addDays(today(), TEST_COOLDOWN))}.</p>`).then(mostrarRecordes);
  }
  gravarParte(st, g, "ok", finais);
  const faltam = testStatus().partes.filter(x => x.estado !== "ok");
  if (faltam.length) {
    save(); refresh();
    return aviso("Dia vencido", `<p class="mid ok">✔ ${esc(pt.nome)}</p><p>Falta${faltam.length > 1 ? "m" : ""}: <b>${faltam.map(x => esc(x.nome)).join(" e ")}</b>. Este dia vale até <b>${fmtDate(addDays(today(), PARTE_VALE))}</b>.</p>
      <p class="small muted">O chefe já levou ${Math.round(sofrido(testStatus()) * 100)}% de dano.</p>`).then(mostrarRecordes);
  }
  const trilha = currentTrack().nome;
  if (st.atras) { // chefe de um rank pulado na Medição
    const ev = vencerAtrasado(id), ch = derrotarChefe(ph.rank); save(); refresh();
    const prox = chefeAtrasado(id);
    await showEvents("Chefe derrotado", [ev], textoChefe(ch, ph, trilha) + `<p>${ev.falta ? `O próximo chefe, do rank <b>${prox.rank}</b>, aparece em <b>${fmtDate(prox.nextTry || today())}</b>.` : "Todos os chefes que a Medição pulou já caíram: o seu rank está confirmado."}</p>`);
    await mostrarRecordes(); await mostrarClasseSePreciso(); await mostrarTitulos(checarConquistas()); save();
    await mostrarGrandes(ph.rank);
    return;
  }
  const ev = passTest(st.early), ch = derrotarChefe(ph.rank); save();
  const acabou = trackFinished(), prox = currentPhase();
  refresh();
  await showEvents("Meta conquistada", [ev], textoChefe(ch, ph, trilha) + (acabou
    ? `<p class="glow">Você venceu o último rank. O Sistema reconhece um Monarca.</p><p class="small muted">Os treinos da fase continuam, na carga da etapa final.</p>`
    : `<p>Rank <b class="glow">${ph.rank}</b>${media ? " (pela média das duas entradas)" : ""}. Nova meta revelada: <b class="glow">${prox.nome}</b>, rumo ao rank ${prox.rank}. Os treinos já são os da fase nova.</p>`));
  await mostrarRecordes(); await mostrarClasseSePreciso();
  if (await mostrarFormaNova(avancarForma({ venceu: true }))) refresh();
  await mostrarGrandes(ph.rank); // por último: o prêmio do mundo real daquele rank
};

// ---- Medição de Rank (a primeira missão de um personagem novo) ----------------------------------------
const metasProva = x => Object.entries(x.metas).map(([r, v]) => `${r}: ${fmtV(v, x.un)}`).join(" · ");
function medicaoCard() {
  const st = medicaoStatus(); if (!st) return "";
  const t = currentTrack(), id = S.track.id, provas = provasMedicao(id);
  const lista = `<ul class="list small">${provas.map(x => `<li style="display:block"><b>${esc(x.n)}</b><div class="muted num">${metasProva(x)}</div></li>`).join("")}</ul>`;
  const form = () => `<form data-act="submitMedicao" data-rascunho="medicao">${provas.some(x => ehCarga(x.un)) ? notaCarga : ""}
      <p class="small">Deixe <b>em branco</b> o que você ainda não consegue fazer (e as versões fáceis de um exercício que você já faz na difícil). Pode dividir as provas em 2 dias antes de registrar: o que você digita fica guardado.${provas.some(x => ehTempo(x.un)) ? ` Na corrida contra o tempo, vale a sua melhor marca dos últimos 60 dias, sem precisar repetir.` : ""}</p>${provas.map((x, i) => `<div class="field">
      <label for="m${i}">${esc(x.n)} (${ehCarga(x.un) ? `uma série: ${x.un === "xc" ? "carga extra" : "carga"} × reps` : ehTempo(x.un) ? "seu tempo" : `seu máximo, em ${x.un}`})</label>${camposProva("m" + i, "m" + i, x.un, { required: false })}</div>`).join("")}
      <button class="btn primary block">${st.tentativa === 2 ? "Registrar 2ª medição" : "Registrar 1ª medição"}</button></form>`;
  const regra = `O rank medido <b>vale na hora</b>: os treinos já são os da fase dele e, do D em diante, a classe abre. Os chefes dos ranks que você pular vêm depois, um por semana.`;
  if (st.tentativa === 2) {
    const r1 = RANK_ORDER[rankMedido(id, st.t1.vals)];
    if (st.nextTry) return panel("Medição de Rank · 2ª medição", `<p style="margin-top:0">1ª medição em ${fmtDate(st.t1.d)} (por ela, rank <b>${r1}</b>). A 2ª abre em <b>${fmtDate(st.de)}</b> e vai até <b>${fmtDate(st.ate)}</b>.</p>
      <p class="small muted" style="margin-bottom:0">Descanse entre as duas. Enquanto isso, os treinos da trilha seguem normais.</p>`, "", `<span class="chip">📏</span>`);
    return panel("Medição de Rank · 2ª medição", `<p style="margin-top:0">A 1ª foi em ${fmtDate(st.t1.d)} (por ela, rank <b>${r1}</b>). Vale até ${fmtDate(st.ate)}. O rank sai da <b>média das duas</b>, prova a prova.</p>
      ${lista}<p class="small">${regra}</p>${form()}`, "good", `<span class="chip">📏</span>`);
  }
  const como = `<p class="small">Faça cada prova descansado (3 a 5 min entre elas) e registre o seu máximo. Vale a <b>média de 2 medições em dias diferentes</b> (a 2ª de ${JANELA_2A.de} a ${JANELA_2A.ate} dias depois da 1ª).</p>
    ${lista}<p class="small muted">Metas de cada rank. O rank medido é o maior em que você bate todas as provas dele e dos ranks de baixo.</p>${vLinhaMedicao(id)}
    <p class="small">${regra}</p>`;
  const venceu = st.expirou ? `A 1ª medição, de ${fmtDate(st.expirou)}, venceu: a 2ª não veio até ${fmtDate(addDays(st.expirou, JANELA_2A.ate))}.` : "";
  if (st.padrao) return panel("Medição de Rank", `<p style="margin-top:0">A primeira missão da <b>${t.nome}</b> é medir o seu rank, como o teste de despertar dos caçadores.</p>
    ${como}${venceu ? `<p class="small warn">${venceu} Comece de novo.</p>` : ""}
    <details><summary class="btn block" style="list-style:none">Registrar a 1ª medição</summary><div style="margin-top:12px">${form()}</div></details>
    <button class="btn ghost sm block" style="margin-top:8px" data-act="pularMedicao">Começar do rank E sem medir</button>`, "good", `<span class="chip">📏</span>`);
  // opcional (trilha na 1ª fase que nunca mediu): compacta, com tudo dentro do "Ver as provas"
  return panel("Medição de Rank (opcional)", `<p style="margin-top:0">${venceu ? `${venceu} ` : `A <b>${t.nome}</b> ainda está na primeira fase e nunca foi medida. `}Se você acha que já está acima do rank E nela, dá para medir e pular etapas. Se não, é só seguir os treinos: o rank sobe pelas Dungeons de Rank.</p>
    <details><summary class="btn block" style="list-style:none">Ver as provas e medir</summary><div style="margin-top:12px">${como}${form()}</div></details>
    <button class="btn ghost sm block" style="margin-top:8px" data-act="pularMedicao" data-opcional="1">Não vou medir: esconder</button>`, "", `<span class="chip">📏</span>`);
}

actions.submitMedicao = async data => {
  const id = S.track.id, st = medicaoStatus(id), p = progress(id);
  if (!st || st.nextTry) return toast("A Medição de Rank não está aberta agora.");
  const provas = provasMedicao(id), vals = {}, lidos = provas.map((x, i) => lerProva(data, "m" + i, x.un));
  if (!lidos.some(Boolean)) return toast("Preencha pelo menos uma prova (com carga, a carga e as reps).");
  provas.forEach((x, i) => { vals[x.key] = lidos[i]?.v || 0; });
  provas.forEach((x, i) => setPR(x.key, vals[x.key], today(), "medicao", lidos[i]));
  if (S.rascunhos) delete S.rascunhos.medicao;
  if (st.tentativa === 1) {
    p.medicao = { ...(p.medicao || {}), t1: { d: today(), vals } };
    grant(0, 0, `Medição de Rank (${nomeTrilha(id)}): 1ª medição`);
    save(); refresh();
    await aviso("1ª medição registrada", `<p>Por esta medição, você estaria no rank <b class="glow">${RANK_ORDER[rankMedido(id, vals)]}</b>.</p>
      <p>A 2ª abre em <b>${fmtDate(addDays(today(), JANELA_2A.de))}</b> e vai até <b>${fmtDate(addDays(today(), JANELA_2A.ate))}</b>. O rank sai da média das duas.</p>
      <p class="small muted">Enquanto isso, treine normalmente.</p>`);
    return mostrarRecordes();
  }
  const finais = Object.fromEntries(provas.map(x => [x.key, ehTempo(x.un) ? Math.max(vals[x.key] || 0, st.t1.vals[x.key] || 0) : ((vals[x.key] || 0) + (st.t1.vals[x.key] || 0)) / 2]));
  const res = aplicarMedicao(id, finais);
  save(); refresh();
  const linhas = provas.map(x => `<li><span class="grow">${esc(x.n)}</span><b class="num">${fmtV(finais[x.key], x.un)}</b></li>`).join("");
  const rm = RANK_ORDER[res.medido];
  await showEvents("Rank medido", [res.ev], `<p class="mid" style="color:${RANK_COLORS[rm]}">Rank ${rm}</p>
    <ul class="list small">${linhas}</ul><p class="small muted">Média das duas medições.</p>
    ${!res.subiu ? `<p>Você começa da fase ${esc(currentPhase().nome)}, rumo ao rank ${currentPhase().rank}.</p>`
      : `<p>O seu rank agora é <b>${rm}</b>, e os treinos já são os da fase <b>${esc(currentPhase().nome)}</b>.</p>
        <p class="small muted">Os chefes dos ranks que você pulou (${RANK_ORDER.slice(res.antes + 1, res.r + 1).join(", ")}) aparecem um por semana, em Dungeon de Rank: o primeiro já está aberto.</p>`}`);
  await mostrarRecordes(); await mostrarClasseSePreciso();
  if (await mostrarFormaNova(avancarForma())) refresh();
  await mostrarGrandes(); // o de cada rank pulado abre quando o chefe dele cair
};

actions.pularMedicao = async ({ opcional }) => {
  const id = S.track.id;
  if (!await (opcional
    ? confirmBox("Não medir", `A Medição de Rank some de vez e a trilha segue o caminho normal: o rank sobe pelas Dungeons de Rank.`, "Não medir")
    : confirmBox("Começar sem medir", `A ${nomeTrilha(id)} começa do rank E, na primeira fase, e a Medição de Rank fecha: o rank sobe pelas Dungeons de Rank.`, "Começar do E"))) return;
  pularMedicao(id);
  const d = day(); if (d.modo === "medicao") delete d.modo;
  save(); refresh();
};

// "Sem aparelhos hoje": na viagem ou em dia de chuva forte, troca barra, paralela e banco por chão e mochila
const podeSemAparelhos = (cur = sessaoAtiva()) => !!viagem() || !!S.days[today()]?.rain?.heavy || !!cur?.indoor;
function botaoSemAparelhos(plan, cur = null) {
  if (!plan || plan.modo || !podeSemAparelhos(cur)) return "";
  if (plan.semAparelhos) {
    const n = plan.itens.filter(it => it.orig).length;
    return `<p class="small ok" style="margin-bottom:4px">🎒 Sem aparelhos: ${n} exercício${n === 1 ? "" : "s"} trocado${n === 1 ? "" : "s"} por chão e mochila. A missão vale normal; a Dungeon de Rank e a Avaliação continuam com os aparelhos.</p>
      <button class="btn ghost sm block" data-act="semAparelhos" data-on="0">Voltar aos aparelhos</button>`;
  }
  const n = plan.itens.filter(precisaAparelho).length;
  return n ? `<button class="btn block" style="margin-top:8px" data-act="semAparelhos" data-on="1">🎒 Sem aparelhos hoje (só chão e mochila)</button>
    <p class="small muted" style="margin:4px 0 0">Troca ${n} exercício${n === 1 ? "" : "s"} de barra, paralela ou banco. Cadeira e mesa ficam de fora: podem quebrar.</p>` : "";
}
actions.semAparelhos = ({ on }) => {
  const t = today(), w = emCurso(t);
  if (+on) day(t).semAparelhos = true; else delete day(t).semAparelhos;
  if (w && !w.plano?.modo) w.plano = workoutFor(t, !!w.indoor); // em andamento: as séries marcadas ficam
  save(); refresh();
  toast(+on ? "Sem aparelhos: exercícios trocados por chão e mochila." : "De volta aos aparelhos.");
};

// Dia do local com barra alta: muscle up e human flag pedem barra livre por cima e poste ou espaldar
function barraAltaHtml(plan) {
  if (!plan?.barraAlta || plan.semAparelhos) return "";
  const n = plan.itens.filter(it => SEM_BARRA_ALTA[it.nome]).length;
  return plan.semBarraAlta
    ? `<p class="small ok" style="margin-bottom:4px">↔ Sem barra alta hoje: muscle up e human flag viraram exercícios parecidos. A missão vale normal; a Dungeon de Rank continua pedindo os de verdade.</p>
      <button class="btn ghost sm block" data-act="barraAlta" data-on="1">Tenho a barra alta: voltar</button>`
    : `<p class="small" style="color:var(--glow);margin-bottom:4px">📍 <b>Dia do local com barra alta:</b> ${n > 1 ? "estes exercícios pedem" : "este exercício pede"} uma barra livre por cima e um poste ou espaldar. Bata o ponto no local que tem.</p>
      <button class="btn ghost sm block" data-act="barraAlta" data-on="0">Não tenho a barra alta hoje</button>`;
}
actions.barraAlta = ({ on }) => {
  const t = today(), w = emCurso(t);
  if (+on) delete day(t).semBarraAlta; else day(t).semBarraAlta = true;
  if (w && !w.plano?.modo) w.plano = workoutFor(t, !!w.indoor);
  save(); refresh();
};

function exerciseList(w, plan, active) {
  return `<ul class="list">${plan.itens.map((it, e) => `<li style="display:block">
    <div class="row between"><b>${esc(it.nome)}</b><span class="chip">${it.series} × ${unitLabel(it.alvo, it.un)}</span></div>
    ${it.orig ? `<div class="small" style="color:var(--glow)">${plan.semBarraAlta ? "↔" : it.corrida ? "🌧" : "🎒"} No lugar de: ${esc(it.orig)}</div>` : ""}
    <div class="small muted">${esc(it.dica)}</div>
    ${it.calib ? `<div class="small glow">⚡ Ajustado ao seu máximo (${it.calib.v}): ${it.calib.pct}%</div>` : ""}
    ${it.corridaAj ? `<div class="small glow">🏃 ${it.corridaAj.maior ? `Ajustado à sua maior corrida das últimas 6 semanas (${fmt(it.corridaAj.maior, 1)} km)` : "Começo leve: ainda não há corrida sua registrada"}${it.corridaAj.menos ? ": sobe até 15% por vez, até alcançar o plano" : ""}</div>` : ""}
    ${it.carga ? cargaLinha(w, it, e, active) : ""}
    <div class="sets">${Array.from({ length: it.series }, (_, i) => `<button class="set ${w?.sets?.[e]?.[i] === true ? "on" : w?.sets?.[e]?.[i] === "low" ? "low" : ""}"
      ${active ? "" : "disabled"} data-act="toggleSet" data-e="${e}" data-i="${i}" aria-pressed="${!!w?.sets?.[e]?.[i]}" aria-label="Série ${i + 1} de ${esc(it.nome)}">${i + 1}</button>`).join("")}</div>
  </li>`).join("")}</ul>`;
}

// Academia: a carga do exercício (sugerida pela progressão dupla; o jogador corrige se usou outra)
const fmtKg = v => fmt(v, v % 1 ? 1 : 0);
function cargaLinha(w, it, e, active) {
  const sug = cargaSugerida(it), kg = w?.cargas?.[e] ?? sug?.kg;
  return `<div class="row" style="gap:8px;align-items:center;margin:6px 0 2px"><label class="small" for="kg${e}">${it.corpo ? "Carga extra" : "Carga"}${it.halter ? " (cada halter)" : ""}</label>
      <input id="kg${e}" style="width:88px" inputmode="decimal" value="${kg != null ? kg : ""}" placeholder="kg" ${active ? "" : "disabled"} data-chg="cargaEx" data-e="${e}"><span class="small muted">kg</span></div>
    <div class="small muted">${sug ? `Sugerida: <b>${fmtKg(sug.kg)} kg</b> (${sug.motivo}). Ficou leve ou pesada? Mude aqui: a próxima parte do que você anotar.` : "Primeira vez: comece leve e ajuste a cada série até achar a carga que faz todas as reps com boa forma, sobrando umas 2. Anote essa aqui: o Sistema sugere a próxima a partir dela."}</div>`;
}
actions.cargaEx = ({ e }, el) => {
  const w = sessaoAtiva(); if (!w) return;
  const v = num(el.value);
  (w.cargas ||= {})[e] = v != null && v >= 0 ? v : undefined;
  if (w.cargas[e] === undefined) delete w.cargas[e];
  save();
};

// 1º toque: série no alvo (verde) · 2º: feita abaixo do alvo (amarelo) · 3º: desmarca
actions.toggleSet = ({ e, i }, el) => {
  const w = sessaoAtiva(); if (!w) return;
  w.sets ??= {}; w.sets[e] ??= [];
  const cur = w.sets[e][i];
  w.sets[e][i] = !cur ? true : cur === true ? "low" : false;
  el.classList.toggle("on", w.sets[e][i] === true); el.classList.toggle("low", w.sets[e][i] === "low");
  el.setAttribute("aria-pressed", !!w.sets[e][i]);
  el.setAttribute("aria-label", el.getAttribute("aria-label").replace(/( —.*)?$/, w.sets[e][i] === "low" ? " — abaixo do alvo" : w.sets[e][i] ? " — no alvo" : ""));
  save();
  // som e efeito: série no alvo, abaixo do alvo ou desmarcada; e se fechou o exercício ou o treino inteiro
  const estado = w.sets[e][i] === true ? "on" : w.sets[e][i] === "low" ? "low" : "off";
  const feito = k => w.plano.itens[k] && Array.from({ length: w.plano.itens[k].series }, (_, j) => w.sets[k]?.[j]).every(Boolean);
  const extra = estado === "off" ? null : w.plano.itens.every((_, k) => feito(k)) ? "treino" : feito(+e) ? "exercicio" : null;
  serieFx(el, estado, extra);
};

// Dias especiais: a avaliação, a Dungeon de Rank ou a Medição de Rank viram a missão do dia (com ponto). A fila de
// treinos não anda (o treino do dia fica para amanhã) e a carga não sobe; XP, Ouro e sequência valem normalmente.
// Na Zona de Penalidade, o Dia de Avaliação pode servir de redenção (o treino pendente continua na fila e vai
// para o dia seguinte); o Dia de Dungeon de Rank e o de Medição não aparecem na penalidade.
// Também valem no dia de descanso. O dia especial guarda a trilha dele (modoTrilha).
export const MODOS = {
  medicao: { titulo: "Dia de Medição de Rank", icone: "📏", link: null, botao: null,
    desc: "Faça cada prova da Medição de Rank descansado, com 3 a 5 min entre elas, e registre os resultados no card da Medição de Rank, nesta mesma tela.",
    pronto: () => { const st = medicaoStatus(); return !S.game.needsWorkout && !!st && !st.nextTry; }, feito: () => medicaoHoje() },
  avaliacao: { titulo: "Dia de Avaliação", icone: "📊", link: "#/avaliacao", botao: "Registrar meus máximos",
    desc: "Faça uma série máxima de cada prova da fase, com 3 a 5 min de descanso entre elas, e registre os números.",
    pronto: () => avaliacaoLiberada(), feito: () => avaliouHoje() },
  teste: { titulo: "Dia de Dungeon de Rank", icone: "⚔️", link: null, botao: null,
    desc: "Faça cada prova da Dungeon de Rank descansado e registre os resultados no card da Dungeon de Rank, nesta mesma tela.",
    pronto: () => { const st = testStatus(); return !S.game.needsWorkout && !!st && !st.nextTry; },
    feito: () => { const f = S.days[today()]?.testeFeito; return f === true || f === S.track?.id; } },
};
// Dia especial escolhido para a trilha em foco; senão, a Medição de Rank é a missão padrão de uma trilha nova
export function modoDoDia() {
  const d = S.days[today()], id = S.track?.id;
  if (d?.modo && MODOS[d.modo]?.pronto() && (!d.modoTrilha || d.modoTrilha === id)) return d.modo;
  const st = medicaoStatus();
  if (st?.padrao && MODOS.medicao.pronto() && d?.semModo !== id) return "medicao";
  return null;
}
// Duração estimada do treino, separada em força e corrida nas trilhas combinadas
function duracaoHtml(plan) {
  if (!plan?.itens?.length) return "";
  const d = duracaoPlano(plan, progress().phase), r5 = n => Math.max(5, Math.round(n / 5) * 5), txt = n => n >= 60 ? `${Math.floor(n / 60)}h${String(n % 60).padStart(2, "0")}` : `${n} min`;
  return `<p class="small muted" style="margin-top:0">⏱ Cerca de <b>${txt(d.forca && d.corrida ? r5(d.forca) + r5(d.corrida) : r5(d.forca + d.corrida))}</b>${d.forca && d.corrida ? `: força ~${txt(r5(d.forca))} e corrida ~${txt(r5(d.corrida))}. Dá para dividir em dois horários` : ""}.</p>`;
}
const segundoTit = (seg, titulo) => seg ? `Treino no descanso · ${titulo}` : titulo;

function modoCard(m, seg = false, extra = "") {
  const M = MODOS[m];
  return panel(segundoTit(seg, M.titulo), `${extra}<p style="margin-top:0">${M.desc}</p>
    <p class="small muted">${seg ? `Vale como treino no descanso (não é a missão): bata o ponto de entrada, faça as provas (mínimo de ${minMin()} min) e bata o ponto de saída no local.`
      : `Vale como a missão de hoje: bata o ponto de entrada, faça as provas (mínimo de ${minMin()} min) e bata o ponto de saída no local.`}
      O treino da fila (${esc(workoutFor(today()).titulo)}) fica para a próxima, e este dia não conta para subir a carga.</p>
    ${!seg && S.game.needsWorkout ? `<p class="small warn">Vale como treino de redenção da Zona de Penalidade. O treino que ficou pendente continua na fila e passa para amanhã.</p>` : ""}
    <button class="btn primary block" data-act="punchIn">Bater ponto: entrada</button>
    <button class="btn ghost block" style="margin-top:8px" data-act="setModo" data-m="">${m === "medicao" && !S.days[today()]?.modo ? "Treinar normal hoje (medir outro dia)" : "Voltar ao treino normal"}</button>`, "", `<span class="chip">${M.icone}</span>`);
}

actions.setModo = ({ m }) => {
  const d = day();
  if (m && !MODOS[m]?.pronto()) return toast("Não está disponível hoje.");
  if (m) { d.modo = m; d.modoTrilha = S.track.id; delete d.semModo; }
  else { if (modoDoDia() === "medicao") d.semModo = S.track.id; delete d.modo; delete d.modoTrilha; }
  save(); refresh();
};

// Missão fechada com a corrida pela metade: até a meia-noite dá para completar, e o que for corrido agora soma
function completarCaixa(w) {
  const tr = S.tracking;
  if (w.done && tr?.missao) return caixaCorrida(`${mostrador(tr, barraCorrida(corridaMissao()), "guarde a corrida")}<button class="btn primary block" data-act="guardarCorrida">■ Terminei: guardar a corrida</button>`);
  const c = corridaIncompleta(); if (!c) return "";
  const solta = corridaEmAtividades();
  return caixaCorrida(`<div style="margin:8px 0">${barraCorrida(c)}</div>
    <p class="small muted">Você fechou a missão com corrida faltando. Dá para completar até a meia-noite: o que correr agora soma com o que já fez.</p>
    <button class="btn primary block" data-act="completarCorrida">${solta ? `Contar a corrida ligada (${fmt(tr.dist / 1000, 2)} km)` : "▶ Completar a corrida com o GPS"}</button>
    <p class="small muted" style="margin:6px 0 0">Já correu? Em <a href="#/extras">Atividades extras</a>, registre a corrida (ou toque nela) e marque "Foi a corrida da missão de hoje".</p>`);
}
actions.completarCorrida = async () => { if (corridaIncompleta() && await abrirVaga()) { ligarTrecho("depois"); save(); refresh(); } };
actions.guardarCorrida = async () => {
  if (!trechoAoVivo()) return refresh();
  const date = S.tracking.date, f = fecharTrecho(), r = contarCorrida(date), tit = checarConquistas(); // o dia em que ela começou
  save(); refresh();
  await showEvents(r.marcou && !corridaIncompleta(date) ? "Corrida completada" : "Corrida guardada", r.ev.length ? r.ev : [{ motivo: f.m < 100 ? "Menos de 100 m: esse trecho não foi guardado" : `${fmt(f.km, 2)} km somados na missão`, xp: 0, gold: 0 }], `<p class="small muted">${r.marcou || txtCorrida(corridaMissao(date))}</p>`);
  if (tit.length) mostrarTitulos(tit);
};
// A corrida que faltava já foi salva, mas a missão não tinha sido refeita: acerta ao abrir o app (hoje, ou ontem se virou o
// dia). { mostrar } ou null
export function acertarCorrida() {
  if (trechoAoVivo()) return null;
  for (const date of [addDays(today(), -1), today()]) {
    const w = S.days[date]?.workout, l = w?.done && !w.indoor && !w.plano?.modo && !(S.days[date].dono && S.days[date].dono !== S.eu) ? linhaCorrida(w) : null;
    if (!l || w.sets?.[l.i]?.[0] === true || !corridaMissao(date).pronta) continue;
    const r = contarCorrida(date); save();
    if (r.marcou) return { mostrar: () => showEvents("Corrida completada", r.ev.length ? r.ev : [{ motivo: r.marcou, xp: 0, gold: 0 }]) };
  }
  return null;
}

// Resumo de um treino concluído (missão ou treino no descanso)
function feitoCard(w, seg = false) {
  return panel(seg ? "Treino no descanso" : "Missão de hoje", `<p class="mid ok">✔ ${seg ? "Treino concluído" : "Missão concluída"}</p>
    <p>${esc(w.plano.titulo)}${w.indoor ? " (indoor)" : ""}${w.plano.semAparelhos ? " · sem aparelhos" : ""}</p>
    <div class="grid3">
      <div class="tile"><div class="lbl">Duração</div><div class="val num">${w.durMin + (seg ? 0 : minDepois(today(), w))} min</div></div>
      <div class="tile"><div class="lbl">Gasto</div><div class="val num">~${w.kcal} kcal</div></div>
      <div class="tile"><div class="lbl">${w.plano.modo ? "Tipo" : "Séries"}</div><div class="val">${w.plano.modo ? MODOS[w.plano.modo].icone : w.hit ? "No alvo" : w.etapa ? `${w.exAlvo.verdes}/${w.exAlvo.total} no alvo` : w.full ? "Abaixo" : "Parcial"}</div></div></div>
    ${seg || w.indoor ? "" : completarCaixa(w)}
    <p class="small muted">${w.indoor ? "Treino indoor validado pelo clima." : `Ponto: entrada ${fmtTime(w.in.t)} (${fmt(w.in.dist / 1000, 1)} km de casa) · saída ${fmtTime(w.out.t)} (${fmt(w.out.dist / 1000, 1)} km)${w.partes?.length > 1 ? `. Dividido em duas partes: ${w.partes.map(x => `${x.min} min`).join(" + ")}` : ""}`}
    ${!seg && trechosTxt() ? `<br>🏃 Corrida medida pelo GPS: ${trechosTxt()}.` : ""}
    ${S.guardado ? `<br>${guardadoTxt()}. <a href="#/extras">Retomar</a>` : ""}
    ${seg ? "<br>Não é a missão: as calorias entraram nas atividades extras do dia." : ""}
    ${w.plano.modo ? "<br>Dia especial: o treino da fila fica para a próxima." : w.hit ? "" : w.etapa ? `<br>Algumas séries ficaram abaixo do alvo, mas ${w.exAlvo.verdes} de ${w.exAlvo.total} exercícios ficaram no alvo (80% ou mais): o treino conta para a etapa.` : w.full ? `<br>Séries abaixo do alvo em mais de 20% dos exercícios: a carga se mantém e esse treino não conta para a etapa.` : "<br>Como nem todas as séries foram marcadas, este treino não conta para subir a carga, e o gasto conta só as marcadas."}</p>`, "good");
}

// Treino em andamento (missão ou treino no descanso)
function andamentoCard(cur, seg = false) {
  const plan = cur.plano, need = cur.indoor ? INDOOR_MIN : cur.partes ? Math.max(PARTE_MIN, minMin() - minFeitos(cur)) : minMin();
  const chip = `<span class="chip warn">Em andamento</span>`;
  if (plan.modo) {
    const M = MODOS[plan.modo], feito = M.feito();
    return panel(segundoTit(seg, plan.titulo), `<div class="timer num glow" id="timer">00:00</div>
      <p class="center small muted">Entrada às ${fmtTime(cur.in.t)} · ${cur.in.spot ? esc(cur.in.spot) : fmt(cur.in.dist / 1000, 1) + " km de casa"} · mínimo ${need} min</p>
      <p>${M.desc}</p>
      <p class="small ${feito ? "ok" : "warn"}">${plan.modo === "avaliacao"
        ? (feito ? `✔ ${provasHoje(currentPhase())} de ${currentPhase().tests.length} provas salvas hoje. Pode continuar e depois bater o ponto de saída.` : "Salve pelo menos uma prova antes de bater o ponto de saída.")
        : (feito ? "✔ Resultados registrados." : "Registre os resultados antes de bater o ponto de saída.")}</p>
      ${plan.modo === "avaliacao" ? avaliacaoForm(currentPhase()) : ""}
      <button class="btn primary block" style="margin-top:8px" data-act="punchOut">Bater ponto: saída</button>
      <button class="btn ghost sm block" style="margin-top:8px" data-act="cancelWorkout">Cancelar</button>`, "", chip);
  }
  return panel(segundoTit(seg, plan.titulo), `
    <div class="timer num glow" id="timer">00:00</div>
    <p class="center small muted">${cur.indoor ? "Dungeon Indoor" : `${cur.rota?.saiu ? `Saiu de casa às ${fmtTime(cur.rota.saiu)} · chegou` : "Entrada"} às ${fmtTime(cur.in.t)} · ${cur.in.spot ? esc(cur.in.spot) : fmt(cur.in.dist / 1000, 1) + " km de casa"}`} · mínimo ${need} min${cur.rota?.saiu ? ` desde a saída, ${PARTE_MIN} deles aqui` : ""}</p>
    ${cur.partes ? `<p class="small center ok" style="margin-top:0">2ª parte. A 1ª foi das ${fmtTime(cur.partes[0].in.t)} às ${fmtTime(cur.partes[0].out.t)} (${cur.partes[0].min} min).</p>` : ""}${temCorrida(cur, seg) ? corridaNoLocal() : ""}${barraAltaHtml(plan)}
    <p class="small muted center">Toque 1× na série = no alvo · 2× = abaixo do alvo (a carga não sobe) · 3× = desmarca. O gasto do treino conta só as séries marcadas.</p>
    ${exerciseList(cur, plan, true)}
    ${botaoSemAparelhos(plan, cur)}
    ${cur.indoor
      ? `<label class="btn primary block" style="margin-top:12px">Concluir: tirar selfie de prova
          <input type="file" accept="image/*" capture="user" class="hidden" data-chg="finishIndoor"></label>`
      : temCorrida(cur, seg) ? saidaComCorrida() : `<button class="btn primary block" style="margin-top:12px" data-act="punchOut">Bater ponto: saída</button>`}
    ${plan.combinado && !cur.indoor && !cur.partes && !seg ? `<button class="btn block" style="margin-top:8px" data-act="dividirTreino">⏸ Dividir: sair agora e voltar hoje</button>
      <p class="small muted" style="margin:4px 0 0">Ex.: a corrida de manhã e a força à noite. Ponto nas duas partes, no mínimo ${PARTE_MIN} min em cada. A missão só vale com as duas no mesmo dia.</p>` : ""}
    <button class="btn ghost sm block" style="margin-top:8px" data-act="cancelWorkout">Cancelar este treino</button>`, "", chip);
}

const caixaCorrida = html => `<div class="tile" style="margin:8px 0 12px"><div class="lbl">🏃 Corrida da missão</div>${html}</div>`;
// No local, a corrida da missão: ligar, parar e quanto falta. Cada vez que liga é um trecho, e a força fica fora do GPS
function corridaNoLocal() {
  const c = corridaMissao(), tr = S.tracking, caixa = caixaCorrida;
  if (tr?.missao) return caixa(`${mostrador(tr, barraCorrida(c), "pare a corrida")}<button class="btn primary block" data-act="pararCorrida">■ Parar a corrida</button>`);
  if (corridaEmAtividades()) return caixa(`<p class="small" style="margin:6px 0">Há uma corrida ligada em Atividades extras (${fmt(tr.dist / 1000, 2)} km).</p><button class="btn block" data-act="correrMissao">Contar na missão</button>`);
  return caixa(`<div style="margin:8px 0">${barraCorrida(c)}</div><button class="btn ${c.pronta ? "ghost sm" : ""} block" data-act="correrMissao">▶ ${c.pronta ? "Correr mais" : c.trechos ? "Continuar a corrida" : "Correr agora com o GPS"}</button>`);
}
// As duas saídas. Com corrida faltando, voltar correndo vem primeiro, e a saída normal pergunta antes de fechar a missão
function saidaComCorrida() {
  const falta = !!corridaIncompleta(), saida = `<button class="btn ${falta ? "" : "primary"} block" style="margin-top:12px" data-act="punchOut">Bater ponto: saída${falta ? " (sem correr mais)" : ""}</button>`;
  if (corridaMissao().pronta) return `${saida}
     <p class="small muted" style="margin:6px 0 0">A corrida da missão já está completa. Se for voltar correndo, bata a saída e ligue o GPS em <a href="#/extras">Atividades extras</a>: a volta conta como atividade a mais.</p>`;
  const volta = `<button class="btn ${falta ? "primary" : ""} block" style="margin-top:${falta ? 12 : 8}px" data-act="sairVoltando">🏃 Bater a saída e voltar correndo</button>
     <p class="small muted" style="margin:4px 0 0">Falta corrida? O ponto de saída vale agora, a volta completa os km e a missão fecha quando você chegar.</p>`;
  return falta ? volta + saida : saida + volta;
}
// Saída normal com corrida faltando: "volta", "fim" ou null (continua no local)
const perguntaCorrida = c => new Promise(resolve => {
  const o = modal(`<div class="ptitle"><h2>Ainda falta corrida</h2></div><p class="center">${txtCorrida(c)}</p>
    <button class="btn primary block" data-r="volta">🏃 Bater a saída e voltar correndo</button>
    <button class="btn block" style="margin-top:8px" data-r="fim">Fechar a missão agora</button>
    <p class="small muted" style="margin:6px 0 0">Fechando agora, a corrida fica ${c.feito >= c.alvo * .5 ? "abaixo do alvo" : "sem marcar"}. Dá para completar depois, até a meia-noite.</p>
    <button class="btn ghost block" style="margin-top:8px" data-close>Continuar no local</button>`, { onClose: () => resolve(null) });
  o.querySelectorAll("[data-r]").forEach(b => { b.onclick = () => { o.remove(); resolve(b.dataset.r); }; });
});

// A caminho do local: o GPS está ligado e a missão só começa no ponto de entrada
function idaCard(w) {
  const plan = w?.plano || workoutFor(today()), c = corridaMissao(today(), plan);
  return panel(plan.titulo, `<p class="mid ok" style="margin-top:0">🏃 A caminho do local</p>
    ${mostrador(S.tracking, c ? barraCorrida(c) : "", "bata o ponto de entrada")}
    <button class="btn primary block" data-act="punchIn">Cheguei: bater ponto ${w ? "da 2ª parte" : "de entrada"}</button>
    <p class="small muted">No ponto, a corrida para sozinha e o Sistema mostra quanto falta. O tempo mínimo conta desde a saída de casa, com pelo menos ${PARTE_MIN} min no local.</p>
    <details><summary class="small">Ver o treino de hoje</summary>${exerciseList(w || null, plan, false)}</details>
    <button class="btn ghost sm block" style="margin-top:8px" data-act="naoChegou">Não vou mais ao local</button>`, "", `<span class="chip warn">Correndo</span>`);
}
// Voltando para casa: o ponto de saída já foi batido no local, e a missão fecha na chegada
function voltaCard(w) {
  const tr = S.tracking?.missao ? S.tracking : null, c = corridaMissao();
  return panel(w.plano.titulo, `<p class="mid ok" style="margin-top:0">🏃 Voltando para casa</p>
    <p class="small muted">Saída do local às ${fmtTime(w.out.t)}${w.out.spot ? ` · ${esc(w.out.spot)}` : ""}. Já são ${Math.round((w.out.t - saiuEm(w)) / 60000) + minFeitos(w)} min de missão.</p>
    ${tr ? mostrador(tr, barraCorrida(c), "feche a missão") : `${barraCorrida(c)}<p class="small warn">O GPS está desligado: a volta não está sendo medida.</p><button class="btn block" style="margin-bottom:8px" data-act="religarVolta">▶ Ligar o GPS</button>`}
    <button class="btn primary block" data-act="chegueiCasa">Cheguei em casa: fechar a missão</button>
    <p class="small muted">Se esquecer, o Sistema fecha a missão na virada do dia, com o que o GPS mediu.</p>
    <details><summary class="small">Ver ou corrigir as séries</summary>${exerciseList(w, w.plano, true)}</details>
    <button class="btn ghost sm block" style="margin-top:8px" data-act="aindaNoLocal">Ainda estou no local</button>`, "", `<span class="chip warn">Voltando</span>`);
}
const sairCorrendoHtml = `<button class="btn block" style="margin-top:8px" data-act="sairCorrendo">🏃 Sair correndo de casa</button>
    <p class="small muted" style="margin:4px 0 8px">O GPS liga agora, e a ida já conta na corrida de hoje. No local, você bate o ponto e faz o resto; a volta também pode contar.</p>`;

actions.sairCorrendo = async () => {
  if (!homeOk()) return void locate(); // explica como cadastrar a casa
  if (slotHoje() !== "workout" || S.days[today()]?.workout?.in) return refresh();
  if (corridaEmAtividades() && !await confirmBox("Sair correndo", `Já há uma corrida ligada em Atividades extras (${fmt(S.tracking.dist / 1000, 2)} km). Ela passa a ser a ida da missão.`, "Contar na missão")) return;
  if (!await abrirVaga()) return; // ex.: Dungeon de Campo em pausa
  if (!ligarTrecho("ida")) { save(); return refresh(); }
  save(); refresh(); toast("GPS ligado. Boa corrida!");
};
actions.naoChegou = async () => {
  if (!await confirmBox("Não vou mais ao local", "A corrida continua, agora como atividade extra comum: é só finalizar em Atividades. A missão de hoje segue aberta.", "Virar atividade extra")) return;
  soltarCorridas(); save(); location.hash = "#/extras";
};
actions.correrMissao = async () => { if (sessaoAtiva() && await abrirVaga()) { ligarTrecho("local"); save(); refresh(); } };
actions.pararCorrida = () => {
  if (trechoAoVivo() !== "local") return refresh();
  const f = fecharTrecho(), m = marcarCorrida(today(), false);
  save(); refresh();
  toast(m || (f.m < 100 ? "Menos de 100 m: esse trecho não foi guardado." : `Trecho de ${fmt(f.km, 2)} km guardado.`), 4000);
};
// Chegou correndo: a ida fecha, e o tempo dela conta se o GPS mediu o percurso. Devolve o texto da chegada
function chegada(w) {
  if (!linhaCorrida(w) || S.tracking.date !== today()) { delete S.tracking.missao; return ""; } // dia especial, ou saiu antes da meia-noite
  const f = fecharTrecho(), vale = f.m >= TRECHO_M;
  w.rota = vale ? { saiu: f.inicio } : {};
  marcarCorrida(today(), false);
  const c = corridaMissao();
  return `<p class="ok">🏃 Ida: <b>${fmt(f.km, 2)} km</b> em ${relogioMin(f.min)}</p>${barraCorrida(c)}
    <p class="small muted">${vale ? `O tempo conta desde a saída de casa, às ${fmtTime(f.inicio)}: no mínimo ${minPedidos(w) > PARTE_MIN ? `${minPedidos(w)} min no total e ` : ""}${PARTE_MIN} min aqui.` : `O GPS mediu menos de ${TRECHO_M} m, então o tempo conta a partir de agora: no mínimo ${minPedidos(w)} min.`}
    ${c.pronta || !c.mede ? "" : " O que falta da corrida pode ser aqui ou na volta."}</p>`;
}
const relogioMin = m => `${Math.floor(m)} min${m % 1 >= .05 ? ` ${Math.round(m % 1 * 60)} s` : ""}`;
actions.sairVoltando = async () => {
  const w = sessaoAtiva(); if (!w || !temCorrida(w) || w.rota?.voltando) return refresh();
  const falta = Math.ceil(PARTE_MIN - elapsedMin(w));
  if (falta > 0) return sysMessage("Ainda não", `<p>Faltam <b>${falta} min</b>: são pelo menos ${PARTE_MIN} min no local antes de voltar.</p>`);
  const pos = await locate(); if (!pos) return;
  const motivo = refuse(pos, true, w);
  if (motivo) return sysMessage("Ponto recusado", motivo);
  if (!await abrirVaga()) return;
  if (trechoAoVivo()) { fecharTrecho(); marcarCorrida(today(), false); }
  if (!ligarTrecho("volta")) { save(); return refresh(); } // sem GPS, nada muda: continua no local
  w.out = pos; w.rota = { ...w.rota, voltando: true };
  save(); refresh();
  const c = corridaMissao(), resta = Math.ceil(minPedidos(w) - (pos.t - saiuEm(w)) / 60000);
  sysMessage("Saída registrada", `<p>${posLine(pos)}</p><p class="mid glow">${fmtTime(pos.t)}</p>
    <p>${c.mede && !c.pronta ? `Da corrida, ${faltaCorrida(c)}.` : "A volta já está contando."}</p>
    ${resta > 0 ? `<p class="small warn">Até aqui foram menos de ${minPedidos(w)} min: a volta precisa durar pelo menos ${resta} min.</p>` : ""}
    <p class="small muted">Ao chegar, toque em <b>Cheguei em casa: fechar a missão</b>.</p>`, { botao: "Boa corrida" });
};
actions.religarVolta = async () => { if (sessaoAtiva()?.rota?.voltando && await abrirVaga()) { ligarTrecho("volta"); save(); refresh(); } };
actions.aindaNoLocal = async () => {
  const w = sessaoAtiva(); if (!w?.rota?.voltando) return refresh();
  if (!await confirmBox("Ainda estou no local", "O ponto de saída é desfeito, e você bate outro quando sair. O que o GPS já mediu continua guardado.", "Desfazer a saída")) return;
  fecharTrecho(); delete w.out; delete w.rota.voltando; marcarCorrida(today(), false);
  save(); refresh();
};
actions.chegueiCasa = async () => {
  const w = sessaoAtiva();
  if (!w?.rota?.voltando) { const v = fecharVolta(); refresh(); return v?.mostrar(); } // passou da meia-noite com a tela aberta
  const m = S.tracking?.missao ? S.tracking.dist : 0, vale = m >= TRECHO_M;
  const falta = Math.ceil(minPedidos(w) - ((vale ? Date.now() : w.out.t) - saiuEm(w)) / 60000);
  if (falta > 0) return sysMessage("Ainda não", `<p>Faltam <b>${falta} min</b> para o mínimo de ${minPedidos(w)} min.</p>${vale ? "" : `<p class="small muted">O tempo da volta só conta com pelo menos ${TRECHO_M} m medidos pelo GPS (até agora, ${fmt(m)} m). Continue correndo por perto.</p>`}`);
  const c = corridaMissao();
  if (c.mede && !c.pronta && w.sets?.[linhaCorrida(w).i]?.[0] !== true && !await confirmBox("Fechar a missão", `A corrida ainda não está completa: ${txtCorrida(c).replace(/<[^>]+>/g, "")}. Fechando agora, ${c.feito >= c.alvo * .5 ? "ela fica abaixo do alvo" : "ela não é marcada"}.`, "Fechar assim")) return;
  fecharMissaoNaVolta(w, vale ? Date.now() : w.out.t, today());
  return finish(w);
};
function fecharMissaoNaVolta(w, fim, date) {
  if (trechoAoVivo()) fecharTrecho();
  marcarCorrida(date); w.rota.fim = fim; delete w.rota.voltando;
}
// Voltou correndo e esqueceu de fechar: na virada do dia o Sistema fecha a missão com o que o GPS mediu, se deu o tempo
// mínimo. Uma ida que não chegou ao local vira atividade comum. Roda antes de fechar os dias; devolve { mostrar } ou null
export function fecharVolta() {
  const t = today(), d = Object.keys(S.days).find(k => k < t && k > (S.game.lastProcessed || "") && S.days[k].workout?.rota?.voltando && !S.days[k].workout.done);
  if (!d) { if (S.tracking?.missao && S.tracking.date !== t) { delete S.tracking.missao; save(); } return null; }
  const w = S.days[d].workout, f = trechoAoVivo() ? fecharTrecho({ limite: true }) : null, fim = w.out.t + (f?.m >= TRECHO_M ? f.min * 60000 : 0);
  if (minPedidos(w) > (fim - saiuEm(w)) / 60000) { soltarCorridas(d); save(); return null; }
  fecharMissaoNaVolta(w, fim, d);
  contasDoTreino(w, d);
  const events = completeWorkout(d), pos = posMissao(w, d);
  save();
  return { mostrar: () => telaMissaoConcluida(events, pos, w, d) };
}

// Treino dividido, entre as duas partes: o que já foi e o botão de voltar
function pausaCard(w) {
  const plan = w.plano, p = w.partes[0], falta = plan.itens.filter((it, e) => !Array.from({ length: it.series }, (_, i) => w.sets?.[e]?.[i]).every(Boolean));
  return panel(plan.titulo, `<p class="mid ok" style="margin-top:0">✔ 1ª parte feita</p>
    <p class="small muted">Das ${fmtTime(p.in.t)} às ${fmtTime(p.out.t)} (${p.min} min). ${falta.length ? `Faltam <b>${falta.length}</b> exercício${falta.length > 1 ? "s" : ""}: ${falta.map(it => esc(it.nome)).join(", ")}.` : "Todas as séries já estão marcadas."}</p>
    <p class="small warn">A missão ainda não vale: volte hoje, até a meia-noite, e bata o ponto da 2ª parte.</p>
    ${barraAltaHtml(plan)}${exerciseList(w, plan, false)}
    <button class="btn primary block" style="margin-top:12px" data-act="punchIn">Bater ponto: entrada da 2ª parte</button>
    ${temCorrida(w) && !corridaMissao().pronta ? sairCorrendoHtml : ""}
    <button class="btn ghost sm block" style="margin-top:8px" data-act="cancelWorkout">Cancelar este treino</button>`, "", `<span class="chip warn">Dividido</span>`);
}
actions.dividirTreino = async () => {
  const w = sessaoAtiva(); if (!w || w.partes) return refresh();
  const falta = Math.ceil(PARTE_MIN - elapsedMin(w));
  if (falta > 0) return sysMessage("Ainda não", `<p>Faltam <b>${falta} min</b>: cada parte tem no mínimo ${PARTE_MIN} min.</p>`);
  if (!Object.values(w.sets || {}).flat().some(Boolean)) return sysMessage("Nada marcado", `<p>Marque o que você fez nesta parte antes de sair.</p>`);
  const pos = await locate(); if (!pos) return;
  const motivo = refuse(pos, true, w);
  if (motivo) return sysMessage("Ponto recusado", motivo);
  if (trechoAoVivo()) { fecharTrecho(); marcarCorrida(today(), false); }
  w.partes = [{ in: w.in, out: pos, min: Math.round((pos.t - saiuEm(w)) / 60000) }];
  delete w.in; delete w.rota;
  save(); refresh();
  sysMessage("1ª parte registrada", `<p>${posLine(pos)}</p><p class="mid glow">${fmtTime(pos.t)}</p><p class="small">Volte <b>hoje</b> para a 2ª parte: ponto de entrada e de saída de novo.</p>`, { botao: "Até daqui a pouco" });
};

// Antes de bater o ponto: o dia especial ou o treino da fila da trilha em foco
function antesCard(seg = false, extra = "") {
  const t = today();
  const modo = modoDoDia();
  if (modo) return modoCard(modo, seg, extra);
  const plan = workoutFor(t);
  const especiais = Object.entries(MODOS).filter(([, M]) => M.pronto());
  const escolha = especiais.length ? `<div class="row wrap" style="gap:6px;margin-top:8px">${especiais.map(([k, M]) =>
    `<button class="btn sm ghost grow" data-act="setModo" data-m="${k}">${M.icone} Hoje é ${M.titulo.replace("Dia de ", "dia de ")}</button>`).join("")}</div>` : "";
  const redencao = !seg && S.game.needsWorkout ? `<p class="small warn">Treino de redenção: é o treino que ficou pendente${isRestDay(t) ? ". Hoje seria descanso, mas você está na Zona de Penalidade" : ""}.</p>` : "";
  const leve = plan.leve ? `<p class="small ok">Semana leve: volume 30% menor para o corpo se recuperar. Faz parte do plano.</p>` : "";
  return panel(segundoTit(seg, plan.titulo), `${extra}${redencao}${leve}${duracaoHtml(plan)}${barraAltaHtml(plan)}
    ${exerciseList(null, plan, false)}
    ${botaoSemAparelhos(plan)}
    <p class="small muted">${viagem() ? `Em viagem: bata o ponto de entrada em qualquer lugar a ${VIAGEM.km} km ou mais de casa` : `Para valer: bata o ponto de entrada ${activeSpots().length ? "no seu local de treino" : `a mais de ${fmt(minDist() / 1000, 1)} km de casa`}`} (GPS preciso), treine pelo menos ${minMin()} min e bata o ponto de saída no ${viagem() ? "mesmo lugar" : "local"}.</p>
    <button class="btn primary block" data-act="punchIn">Bater ponto: entrada</button>
    ${temCorrida({ plano: plan }, seg) ? sairCorrendoHtml : ""}
    ${seg || (temTag("academia") && !temTag("corrida")) ? "" : `<button class="btn ghost block" style="margin-top:8px" data-act="checkRain">🌧 Chuva forte? Verificar clima</button>`}
    ${escolha}${seg ? "" : botaoDoente()}`,
    "", `<span class="chip ${plan.leve ? "ok" : ""}">${plan.leve ? "Semana leve · " : ""}Etapa ${plan.stage}/${plan.stages}</span>`);
}

// Ponto de entrada que passou de 5 h: vence
function vencerPonto(t) {
  for (const k of ["workout", "treino2"]) { const w = S.days[t]?.[k]; if (w?.in && !w.done && !w.rota?.voltando && elapsedMin(w) > PUNCH_EXPIRES_H * 60) { // voltando para casa: o ponto de saída já está batido
    if (w.partes?.length) { delete w.in; delete w.rota; if (S.tracking?.missao) delete S.tracking.missao; } // dividido: a 1ª parte fica
    else { delete day(t)[k]; if (k === "workout") soltarCorridas(t); }
    save(); } }
}

function todayCard() {
  const t = today();
  vencerPonto(t);
  if (slotHoje(t) === "treino2") {
    const w = S.days[t]?.workout;
    return (w?.done ? feitoCard(w) : panel("Missão de hoje", `<p class="mid">Dia de descanso</p><p class="muted" style="margin-bottom:0">Sem missão hoje. Durma bem e coma direito.</p>`)) + (w?.done ? "" : treino2Card(t));
  }
  const cur = S.days[t]?.workout;
  if (cur?.done) return feitoCard(cur);
  if (cur?.in) return cur.rota?.voltando ? voltaCard(cur) : andamentoCard(cur);
  if (trechoAoVivo()) return idaCard(cur);
  if (pausado(cur)) return pausaCard(cur);
  return antesCard();
}

// ---- treino no dia de descanso ----------------------------------------------------------------
function treino2Card(t) {
  const dd = S.days[t], w2 = dd?.treino2;
  if (w2?.done) return feitoCard(w2, true);
  if (w2?.in) return andamentoCard(w2, true);
  const regra = `<p class="small muted">Não é a missão: sem XP, Ouro nem baú da missão. As calorias entram nas atividades extras do dia (faixas de 250, 500 e 700 kcal), e a fila e a etapa da trilha andam.</p>`;
  if (!dd?.foco2) return panel("Treinar mesmo assim (opcional)", `<p style="margin-top:0">Hoje é descanso, e descansar também é treino. Se quiser, dá para adiantar o próximo treino da fila.</p>
    <button class="btn block" data-act="treinarNoDescanso">Ver o treino</button>`);
  return antesCard(true, regra);
}
actions.treinarNoDescanso = () => {
  const dd = day(); if (dd.treino2?.in) return;
  if (dd.foco2) delete dd.foco2; else dd.foco2 = S.track.id;
  save(); refresh();
};

const homeOk = () => !!S.profile.home?.acc; // casas cadastradas antes da checagem de precisão não têm .acc

async function locate() {
  if (!homeOk()) {
    sysMessage(S.profile.home ? "Recadastre sua casa" : "Casa não cadastrada", `<p>${S.profile.home
      ? "O Sistema passou a exigir GPS preciso, e o cadastro antigo da sua casa pode ter sido feito com localização aproximada."
      : "Para o ponto funcionar, o Sistema precisa saber onde é sua casa."}</p>
      <p class="small muted">Esteja em casa ao cadastrar.</p>
      <a class="btn block" href="#/perfil" data-close>Cadastrar no Perfil</a>`, { botao: "Fechar" });
    return null;
  }
  toast("Verificando sua localização pelo GPS…", 30000);
  try {
    const pos = await getPreciseFix({ onUpdate: b => { const t = $("#toast"); if (t) t.textContent = `Verificando sua localização… precisão ±${b.acc} m`; } });
    $("#toast")?.remove();
    const dist = Math.round(distM(pos, S.profile.home));
    // conta a favor da regra: a distância só vale descontando o erro do GPS e do cadastro da casa
    const garantida = Math.max(0, dist - pos.acc - S.profile.home.acc);
    // local de treino mais próximo; a folga cobre o erro do GPS, até 50 m
    const near = activeSpots().map(sp => ({ sp, d: Math.round(distM(pos, sp)) })).sort((x, y) => x.d - y.d)[0] || null;
    const raio = near ? SPOT.raio + Math.min(SPOT.folgaMax, pos.acc + near.sp.acc) : 0;
    return { ...pos, t: Date.now(), dist, garantida, spot: near && near.d <= raio ? near.sp.nome : null, spotDist: near?.d, spotNome: near?.sp.nome, raio };
  } catch (e) { $("#toast")?.remove(); sysMessage("Localização não verificada", `<p>${esc(e.message)}</p>`); return null; }
}

const posLine = pos => pos.spot
  ? `Você está no <b>${esc(pos.spot)}</b> (${fmt(pos.spotDist)} m do ponto cadastrado, GPS ±${pos.acc} m), a ${fmt(pos.dist / 1000, 1)} km de casa.`
  : `Você está a <b>${fmt(pos.dist)} m</b> de casa (precisão do GPS ±${pos.acc} m).`;

// Devolve o motivo da recusa, ou null se o ponto vale
function refuse(pos, saida, w = null) {
  if (saida ? w?.in?.viagem : emViagem(pos)) { // ponto de viagem
    if (saida) {
      const d = Math.round(distM(pos, w.in)), lim = SPOT.raio + Math.min(SPOT.folgaMax, pos.acc + (w.in.acc || 0));
      return d > lim ? `<p>Você está a <b>${fmt(d)} m</b> de onde bateu a entrada. Em viagem, a saída tem que ser no mesmo lugar (até ${lim} m).</p>` : null;
    }
    if (viagemVencida()) return `<p>A viagem chegou a ${daysBetween(viagem().inicio, today())} dias. Informe em Missão quantos dias a mais você fica para o ponto de viagem voltar a valer.</p>`;
    return null;
  }
  if (pos.garantida < minDist()) {
    return `<p>${posLine(pos)}</p><p>${saida ? "Bata o ponto de saída ainda no local de treino, a" : "O ponto só vale a"} mais de <b>${fmt(minDist() / 1000, 1)} km</b> de casa${pos.dist >= minDist() ? ", descontando a margem de erro do GPS" : ""}.</p>`;
  }
  if (!activeSpots().length) return null; // nenhum local ativo ainda: vale só a regra de 1 km
  if (!pos.spot) {
    return `<p>Você está a <b>${fmt(pos.spotDist)} m</b> do local de treino mais próximo (${esc(pos.spotNome)}). O ponto só vale num raio de ${pos.raio} m dele.</p>
      <p class="small muted">GPS ±${pos.acc} m. ${saida ? "Bata o ponto de saída no mesmo lugar onde treinou." : "Vá até o local de treino e tente de novo."}</p>`;
  }
  return null;
}

actions.punchIn = async () => {
  const pos = await locate(); if (!pos) return;
  const motivo = refuse(pos, false);
  if (motivo) return sysMessage("Ponto recusado", motivo);
  if (emViagem(pos)) pos.viagem = true;
  // de volta perto de casa: o modo viagem acaba no primeiro ponto
  const voltou = viagem() && pos.dist < VIAGEM.km * 1000 ? encerrarViagem() : null;
  const slot = slotHoje(), dd = day();
  if (dd[slot]?.in) return refresh();
  if (pausado(dd[slot])) { // 2ª parte do treino dividido
    dd[slot].in = pos; const veio = trechoAoVivo() ? chegada(dd[slot]) : ""; save(); refresh();
    return sysMessage("2ª parte iniciada", `<p>${posLine(pos)}</p><p class="mid glow">${fmtTime(pos.t)}</p>${veio}
      ${veio ? "" : `<p class="small muted">Pelo menos ${minPedidos(dd[slot])} min até a saída.</p>`}`, { botao: "Bom treino" });
  }
  const m = modoDoDia();
  const plano = m ? { titulo: MODOS[m].titulo, modo: m, itens: [], idx: null } : workoutFor(today());
  dd[slot] = { trackId: S.track.id, plano, in: pos, sets: {} };
  const veio = trechoAoVivo() ? chegada(dd[slot]) : "";
  save(); refresh();
  sysMessage(veio ? "Chegada registrada" : "Ponto de entrada registrado", `<p>${posLine(pos)}</p><p class="mid glow">${fmtTime(pos.t)}</p>${veio}
    ${voltou != null ? `<p class="ok small">Bem-vindo de volta: o modo viagem acabou (${voltou} dia${voltou === 1 ? "" : "s"} fora).</p>` : ""}
    ${pos.viagem ? `<p class="small">Ponto de viagem: bata a saída neste mesmo lugar.</p>` : activeSpots().length ? "" : `<p class="small warn">Cadastre seu local de treino abaixo: depois de ativo, o ponto só vale dentro dele.</p>`}
    ${veio ? "" : `<p class="small muted">Treine pelo menos ${minMin()} min e bata o ponto de saída ainda no local.</p>`}`, { botao: "Bom treino" });
};

actions.punchOut = async () => {
  const w = sessaoAtiva(); if (!w) return refresh();
  if (w.rota?.voltando) return actions.chegueiCasa();
  const resta = w === S.days[today()].workout && elapsedMin(w) >= PARTE_MIN && corridaIncompleta();
  if (resta && !w.sets?.[linhaCorrida(w).i]?.[0]) { // marcada à mão como abaixo do alvo: já decidiu
    const r = await perguntaCorrida(resta); if (!r) return;
    if (r === "volta") return actions.sairVoltando();
  }
  const falta = faltaSair(w);
  if (falta.min > 0) return sysMessage("Ainda não", `<p>Faltam <b>${falta.min} min</b> para o tempo mínimo de ${falta.local ? `${PARTE_MIN} min no local` : `${minPedidos(w)} min ${w.partes ? "desta parte" : "de treino"}`}.</p>`);
  if (w.plano.modo && !MODOS[w.plano.modo].feito()) return sysMessage("Faltam os resultados", `<p>Registre os resultados ${w.plano.modo === "avaliacao" ? "da avaliação" : "da Dungeon de Rank"} antes de bater o ponto de saída.</p>`);
  const pos = await locate(); if (!pos) return;
  const motivo = refuse(pos, true, w);
  if (motivo) return sysMessage("Ponto recusado", motivo);
  w.out = pos;
  if (trechoAoVivo()) fecharTrecho();
  if (w === S.days[today()].workout) marcarCorrida();
  finish(w);
};

// ---- cadastro de locais de treino ------------------------------------------------------
function spotsCard() {
  const list = spots();
  const item = sp => {
    const ativo = sp.validFrom <= today();
    return `<li><span style="font-size:1.3rem">📍</span><span class="grow"><b>${esc(sp.nome)}</b><br>
      <span class="small ${ativo ? "ok" : "warn"}">${ativo ? "Ativo" : `Passa a valer em ${fmtDate(sp.validFrom)}`}</span>
      <span class="small muted"> · GPS ±${sp.acc} m</span></span>
      <button class="btn sm danger" data-act="delSpot" data-id="${sp.id}" aria-label="Remover ${esc(sp.nome)}">✕</button></li>`;
  };
  return panel("Locais de treino", `
    ${list.length ? `<ul class="list">${list.map(item).join("")}</ul>` : `<p class="warn small">Nenhum local cadastrado. Enquanto isso, o ponto vale em qualquer lugar a mais de 1 km de casa.</p>`}
    <p class="small muted">O ponto de entrada e o de saída só valem num raio de ${SPOT.raio} m do local (+ até ${SPOT.folgaMax} m de margem do GPS).
      Cadastre estando no ponto exato onde treina (ex.: nas barras). ${list.length || S.spotsEver ? `Local novo só passa a valer depois de ${SPOT.carenciaDias} dias.` : "O primeiro local vale na hora; os seguintes, só depois de " + SPOT.carenciaDias + " dias."} Máximo de ${SPOT.max}.</p>
    <button class="btn block" data-act="addSpot" ${list.length >= SPOT.max ? "disabled" : ""}>${list.length >= SPOT.max ? "Limite de 3 locais" : "📍 Cadastrar: estou no local de treino"}</button>
    ${viagem() ? "" : `<button class="btn ghost block" style="margin-top:8px" data-act="ativarViagem">✈️ Estou viajando (a ${VIAGEM.km} km ou mais de casa)</button>`}`,
    "", `<span class="small muted">${list.length}/${SPOT.max}</span>`);
}

actions.addSpot = () => {
  if (spots().length >= SPOT.max) return;
  const o = modal(`<div class="ptitle"><h2>Novo local de treino</h2></div>
    <form id="spf"><div class="field"><label for="spn">Nome</label><input id="spn" name="nome" required maxlength="30" placeholder="ex.: Parque — barras"></div>
    <p class="small muted">Esteja agora no ponto exato onde você treina. O Sistema vai ler seu GPS.</p>
    <div class="row"><button type="button" class="btn ghost grow" data-close>Cancelar</button><button class="btn primary grow">Cadastrar aqui</button></div></form>`);
  $("#spf", o).onsubmit = async e => {
    e.preventDefault();
    const nome = e.target.nome.value.trim(); closeModal();
    if (!homeOk()) return locate(); // mostra o aviso de casa não cadastrada
    toast("Verificando sua localização pelo GPS…", 30000);
    let pos;
    try { pos = await getPreciseFix({ onUpdate: b => { const t = $("#toast"); if (t) t.textContent = `Verificando sua localização… precisão ±${b.acc} m`; } }); }
    catch (err) { $("#toast")?.remove(); return sysMessage("Local não cadastrado", `<p>${esc(err.message)}</p>`); }
    $("#toast")?.remove();
    const dist = Math.round(distM(pos, S.profile.home));
    if (dist - pos.acc - S.profile.home.acc < minDist()) {
      return sysMessage("Local recusado", `<p>Este lugar fica a <b>${fmt(dist)} m</b> de casa (GPS ±${pos.acc} m). O local de treino precisa estar a mais de ${fmt(minDist() / 1000, 1)} km de casa.</p>`);
    }
    const primeiro = !S.spotsEver && !spots().length;
    const sp = { id: uid(), nome, lat: pos.lat, lon: pos.lon, acc: pos.acc, criado: today(), validFrom: primeiro ? today() : addDays(today(), SPOT.carenciaDias) };
    spots().push(sp); S.spotsEver = true;
    grant(0, 0, `Local de treino cadastrado: ${nome}${primeiro ? "" : ` (vale a partir de ${fmtDate(sp.validFrom)})`}`);
    save(); refresh();
    sysMessage("Local cadastrado", `<p class="mid glow">📍 ${esc(nome)}</p><p>${fmt(dist / 1000, 1)} km de casa · GPS ±${pos.acc} m</p>
      <p class="${primeiro ? "ok" : "warn"}">${primeiro ? "Já vale a partir de agora." : `Passa a valer em ${fmtDate(sp.validFrom)}.`}</p>`);
  };
};

actions.delSpot = async ({ id }) => {
  const sp = spots().find(x => x.id === id);
  if (!await confirmBox("Remover local", `Remover "${sp.nome}"? Um local novo só passa a valer depois de ${SPOT.carenciaDias} dias.`, "Remover")) return;
  S.spots = spots().filter(x => x.id !== id);
  grant(0, 0, `Local de treino removido: ${sp.nome}`);
  save(); refresh();
};

// Duração (com a ida e a volta correndo), cargas e calorias do treino que terminou
function contasDoTreino(w, date) {
  w.durMin = Math.round(((w.rota?.fim ?? w.out?.t ?? Date.now()) - saiuEm(w)) / 60000);
  if (w.partes?.length) { // dividido: a duração soma as duas partes, e o treino vai da 1ª entrada à última saída
    w.partes.push({ in: w.in, out: w.out, min: w.durMin });
    w.durMin = minFeitos(w); w.in = w.partes[0].in;
  }
  registrarCargas(w); // academia: a carga de cada exercício e a sugestão do próximo treino
  w.fase = S.progress?.[w.trackId]?.phase ?? 0; // o ritmo da corrida no gasto depende da fase
  w.kcal = kcalSessao(date, w);
}
async function finish(w) {
  contasDoTreino(w, today());
  if (w === S.days[today()].treino2) { // treino no descanso: soma nas atividades extras e anda a trilha
    const events = [...completeTreino2(), ...premiarAtividades(today())];
    delete day().foco2;
    save(); refresh();
    await showEvents("Treino no descanso concluído", events);
    return mostrarRecordes();
  }
  const events = completeWorkout();
  const pos = posMissao(w, today()); // baú, exército, marcos e títulos
  refresh();
  return telaMissaoConcluida(events, pos, w);
}

actions.cancelWorkout = async () => {
  const corre = (S.days[today()]?.extras || []).some(e => e.missao) || trechoAoVivo();
  if (!await confirmBox("Cancelar treino", `O ponto de entrada e as séries marcadas serão apagados.${corre ? " A corrida de hoje não se perde: vira atividade extra." : ""}`, "Cancelar treino")) return;
  const d = day(); let ev = [];
  if (d.treino2?.in && !d.treino2.done) delete d.treino2;
  else { delete d.workout; delete d.modo; delete d.modoTrilha; ev = soltarCorridas(); }
  save(); refresh();
  if (ev.length) showEvents("Atividade registrada", ev);
};

// ---- chuva forte: Dungeon Indoor ---------------------------------------------------
const HEAVY_CODES = [63, 65, 66, 67, 81, 82, 95, 96, 99]; // chuva moderada/forte, pancadas fortes, trovoada
// Chuva forte: agora (código do tempo ou 2 mm/h), na última hora ou na próxima (dados de 15 em 15 min, quando vêm),
// na hora atual da previsão, ou 8 h ou mais de chuva previstas no dia.
export function isHeavyRain(j) {
  const mm = j.current?.precipitation ?? 0, code = j.current?.weather_code;
  const horas = (j.hourly?.precipitation || []).slice(5, 23).filter(v => v >= 1).length;
  const q = j.minutely_15 || {}, qp = q.precipitation || [], qc = q.weather_code || [];
  let maxHora = 0; // maior chuva somada em 4 quartos de hora seguidos (mm/h)
  for (let i = 0; i + 4 <= qp.length; i++) maxHora = Math.max(maxHora, qp.slice(i, i + 4).reduce((n, v) => n + (v || 0), 0));
  const agora = (j.current?.time || "").slice(0, 13), hi = (j.hourly?.time || []).findIndex(t => t.slice(0, 13) === agora);
  const horaAtual = hi >= 0 ? Math.max(j.hourly.precipitation?.[hi] ?? 0, j.hourly.precipitation?.[hi + 1] ?? 0) : 0;
  const codHora = hi >= 0 ? [j.hourly.weather_code?.[hi], j.hourly.weather_code?.[hi + 1]] : [];
  const heavy = HEAVY_CODES.includes(code) || qc.some(c => HEAVY_CODES.includes(c)) || codHora.some(c => HEAVY_CODES.includes(c))
    || mm >= 2 || maxHora >= 2 || horaAtual >= 2 || horas >= 8;
  return { heavy, mm: Math.max(mm, maxHora, horaAtual), horas };
}
// Quando o Sistema não vê a chuva (a previsão é um modelo, em grade de quilômetros), dá para provar com uma foto,
// até 2 vezes por mês. A foto fica guardada como prova, como a selfie do treino indoor.
export const CHUVA_FOTO_MES = 2;
const chuvaFotosMes = () => (S.chuvaFotos || []).filter(d => d.slice(0, 7) === today().slice(0, 7)).length;

actions.checkRain = async () => {
  const d = day();
  if (!d.rain?.heavy) {
    toast("Consultando o clima…", 15000);
    try {
      const pos = viagem() ? await getPosition() : (S.profile.home || await getPosition()); // em viagem, o clima de onde você está
      // coordenadas arredondadas (~1 km): suficiente para o clima, sem expor o endereço
      const base = `https://api.open-meteo.com/v1/forecast?latitude=${pos.lat.toFixed(2)}&longitude=${pos.lon.toFixed(2)}&forecast_days=1&timezone=auto`;
      let res = await fetch(`${base}&current=precipitation,weather_code&hourly=precipitation,weather_code&minutely_15=precipitation,weather_code&past_minutely_15=4&forecast_minutely_15=4`);
      if (!res.ok) res = await fetch(`${base}&current=precipitation,weather_code&hourly=precipitation`); // consulta simples, se a completa falhar
      if (!res.ok) throw new Error();
      d.rain = isHeavyRain(await res.json());
      save();
    } catch { return toast("Não consegui consultar o clima. Verifique a internet e tente de novo.", 5000); }
    $("#toast")?.remove();
  }
  if (!d.rain.heavy) {
    const restam = CHUVA_FOTO_MES - chuvaFotosMes();
    return sysMessage("Sem chuva forte", `<p>Agora: <b>${fmt(d.rain.mm, 1)} mm/h</b>. O Sistema não detectou chuva forte na sua região.</p>
      <p class="small muted">A previsão é um modelo e às vezes não vê a chuva que está caindo. Garoa não vale: a missão continua no local de treino.</p>
      ${restam > 0 ? `<label class="btn block" style="margin-top:6px">🌧 Está chovendo forte aqui: provar com foto
        <input type="file" accept="image/*" capture="environment" class="hidden" data-chg="chuvaFoto"></label>
        <p class="small muted">Tire uma foto da chuva (rua, janela, céu). Ela fica guardada como prova. Restam ${restam} este mês.</p>`
        : `<p class="small warn">As ${CHUVA_FOTO_MES} provas por foto deste mês já foram usadas.</p>`}`,
      { onClose: () => { delete d.rain; save(); } });
  }
  const plan = workoutFor(today(), true);
  modal(`<div class="ptitle"><h2>Dungeon Indoor liberada</h2></div>
    <p>${d.rain.foto ? "Chuva forte confirmada pela sua foto." : `Chuva forte confirmada (${fmt(d.rain.mm, 1)} mm/h, ${d.rain.horas} h de chuva previstas hoje).`} Você pode cumprir a missão ${viagem() ? "onde está hospedado" : "em casa"}.</p>
    <ul><li>Treino: <b>${esc(plan.titulo)}</b></li><li>Mínimo de ${INDOOR_MIN} min com o cronômetro do app</li>
    <li>Todas as séries marcadas</li><li>Selfie de prova no final</li></ul>
    ${plan.itens.some(precisaAparelho) && !plan.semAparelhos ? `<p class="small muted">Sem barras ${viagem() ? "aí" : "em casa"}? Entre sem aparelhos: barra, paralela e banco viram exercícios no chão e com a mochila.</p>` : ""}
    <div class="row"><button class="btn ghost grow" data-close>Agora não</button>
    <button class="btn primary grow" data-act="startIndoor">Entrar na dungeon</button></div>
    ${plan.itens.some(precisaAparelho) && !plan.semAparelhos ? `<button class="btn block" style="margin-top:8px" data-act="startIndoor" data-sem="1">🎒 Entrar sem aparelhos</button>` : ""}`);
};

actions.chuvaFoto = async (_, el) => {
  const file = el.files[0]; el.value = "";
  if (!file || chuvaFotosMes() >= CHUVA_FOTO_MES) return;
  try { await photos.add({ date: today(), angulo: "chuva", tipo: "prova", blob: await shrinkImage(file, 1000) }); }
  catch { return toast("Não consegui ler essa foto."); }
  (S.chuvaFotos ||= []).push(today());
  day().rain = { heavy: true, foto: true, mm: 0, horas: 0 };
  grant(0, 0, "Chuva forte confirmada por foto (prova guardada)");
  save(); closeModal();
  actions.checkRain();
};

actions.startIndoor = ({ sem } = {}) => {
  if (sem) day().semAparelhos = true;
  day().workout = { trackId: S.track.id, plano: workoutFor(today(), true), in: { t: Date.now() }, sets: {}, indoor: true };
  save(); closeModal(); refresh();
};

actions.finishIndoor = async (_, el) => {
  const file = el.files[0]; el.value = "";
  if (!file) return;
  const w = sessaoAtiva(); if (!w) return;
  const falta = Math.ceil(INDOOR_MIN - elapsedMin(w));
  if (falta > 0) return toast(`Ainda faltam ${falta} min para o tempo mínimo.`, 4000);
  const total = w.plano.itens.reduce((n, i) => n + i.series, 0);
  const feitas = Object.values(w.sets).reduce((n, a) => n + a.filter(Boolean).length, 0);
  if (feitas < total) return toast(`Marque todas as séries antes de concluir (${feitas}/${total}).`, 4000);
  await photos.add({ date: today(), angulo: "prova", tipo: "prova", blob: await shrinkImage(file, 1000) });
  finish(w);
};

views.treino = () => {
  if (!S.track) return chooseTrack();
  // Dungeon de Rank do fim da fase fica no topo; a antecipada, a do chefe pulado e o aviso de espera ficam abaixo da
  // missão de hoje (e a do topo também desce com um treino normal em andamento ou entre as duas partes)
  const st = testStatus(), cur = emCurso(today()), topo = st && !st.early && !st.atras && !st.nextTry && !(cur && !cur.plano?.modo), med = medicaoStatus();
  return `${header()}<div class="stack">${viagemCard()}${topo ? testCard() : ""}${todayCard()}${med ? medicaoCard() : ""}${st && !topo ? testCard() : ""}${spotsCard()}${trailCard()}</div>`;
};

let tick = null;
views.treino.after = () => {
  clearInterval(tick);
  if (S.tracking?.missao) medidorVivo();
  const el = $("#timer"), cm = $("#cm-txt"); if (!el && !cm) return;
  const upd = () => {
    if (!(el || cm).isConnected) return clearInterval(tick);
    const w = sessaoAtiva();
    if (cm && S.tracking?.missao) { // a corrida da missão ao vivo
      const c = corridaMissao(today(), w?.plano || S.days[today()]?.workout?.plano || workoutFor(today()));
      if (c) { cm.innerHTML = txtCorrida(c); cm.className = `center small ${c.pronta ? "ok" : "muted"}`; const b = $("#cm-bar"); if (b) b.style.width = `${Math.min(100, c.feito / c.alvo * 100)}%`; }
    }
    if (!el || !w?.in) return;
    const s = Math.floor((Date.now() - saiuEm(w)) / 1000);
    const hh = Math.floor(s / 3600), mm = Math.floor(s / 60) % 60, ss = s % 60;
    el.textContent = (hh ? hh + ":" : "") + String(mm).padStart(2, "0") + ":" + String(ss).padStart(2, "0");
  };
  upd(); tick = setInterval(upd, 1000);
};
