// Personagens (3.0). Um personagem = uma classe + uma trilha, com rank, etapas, XP, nível, Ouro, sequência, títulos,
// coleção, Artefatos e dungeons. O resto é da pessoa e vale em todos: peso, medidas, fotos, dieta, Condição, Salão do
// Saber, diário, ritual, viagem, dia de descanso, multas (Zona de Penalidade), toque de recolher e Grandes Prêmios.
// - S é sempre o personagem logado. Os outros ficam guardados em S.personagens = [{ id, criado, classe, trilha, dados }]
//   (o logado está na lista, sem dados). S.eu = id do logado.
// - Cada dia do histórico é de um personagem só (S.days[d].dono). A troca vale a partir do dia seguinte, então a missão
//   do dia é sempre de quem começou o dia. Enquanto há um personagem só, os dias não têm dono.
// - Trocar: depois da missão do dia (ou num dia sem missão, ou em viagem), até 23:59, e nunca com multa ou treino da Zona
//   pendente. S.troca = { para, em, vale }.
// - Quem está deslogado não tem missão nem penalidade: os prazos das dungeons abertas esperam por ele.
import { S, blank } from "./store.js";
import { today, addDays, uid, daysBetween } from "./util.js";
import { processDays, inPenalty, isObligated, grant, levelInfo, pendingDebts, doenteEm } from "./game.js";
import { passesDoRecomeco } from "./passe.js";
import { trackById, progress, temTag } from "./tracks.js";
import { classeDe } from "./classes.js";
import { converterClasse } from "./colecao.js";
import { adiarPrazos, portaoAberto, nomeados } from "./portoes.js";
import { temComandante, derrotarChefe } from "./colecao.js";
import { RANK_ORDER } from "./rank.js";

// O que é da pessoa. Tudo o que não está aqui é do personagem.
const PESSOA = new Set(["v", "v3", "eu", "personagens", "troca", "salaoDia", "abre", "antes3", "profile", "days", "weekly", "kcalV",
  "diet", "foods", "cargas", "shop", "purchases", "debts", "grupo", "pixIds", "passes", "viagem", "viagens", "trocasDescanso",
  "doencas", "doencaCod", "spots", "spotsEver", "tracking", "condCampos", "condV", "saber", "diario", "grandes", "ritual",
  "ritualApresentado", "frasesClasse", "aberturaDia", "ultimaAbertura", "porqueAbertura", "missaoFxDia", "nativeCfg",
  "toqueManha", "toqueApresentado", "emergenciaCobrada", "lastPhoto", "chuvaFotos", "avisoMedidas", "relatorioVisto", "rascunhos"]);
const doPersonagem = k => !PESSOA.has(k);

const guardar = () => Object.fromEntries(Object.entries(S).filter(([k]) => doPersonagem(k)));
function vestir(dados) {
  for (const k of Object.keys(S)) if (doPersonagem(k)) delete S[k];
  for (const [k, v] of Object.entries({ ...blank(), ...dados })) if (doPersonagem(k)) S[k] = v;
}

// ---- a lista ----------------------------------------------------------------------------------------
export function personagens() {
  if (!S.personagens?.length) { S.eu ||= uid(); S.personagens = [{ id: S.eu, criado: S.trackSince || S.profile?.criado || today() }]; }
  return S.personagens;
}
export const logado = () => personagens().find(p => p.id === S.eu);
// O resumo de um personagem para os cartões, sem precisar logar nele
export function ficha(p) {
  const x = p.id === S.eu ? S : p.dados, prog = x.progress?.[x.track?.id] || {}, fase = Math.min(5, prog.phase || 0);
  return { id: p.id, eu: p.id === S.eu, criado: p.criado, visto: p.visto || null, classe: classeDe(x.classe), desperto: !!x.classeEm, trilha: trackById(x.track?.id), rank: RANK_ORDER[fase],
    medir: !!prog.medicao?.pendente, nivel: levelInfo(x.game?.xp || 0).level, xp: x.game?.xp || 0, ouro: x.game?.gold || 0, sequencia: x.game?.streak || 0,
    missoes: Object.values(S.days).filter(r => (r.dono || S.eu) === p.id && r.workout?.done).length, novo: !x.track?.startDate };
}
// Personagem novo: do zero, com a classe (Aprendiz) e a trilha. Fica guardado até a troca.
export function criarPersonagem(classe, trilha) {
  personagens();
  const p = { id: uid(), criado: today(), dados: { classe, track: { id: trilha, startDate: null },
    progress: { [trilha]: { phase: 0, week: 1, sessions: 0, medicao: { pendente: true } } } } };
  S.personagens.push(p);
  return p;
}
// Desistiu antes de jogar com ele uma vez: dá para apagar
export function apagarNovo(id) {
  const p = personagens().find(x => x.id === id);
  if (!p?.dados || p.dados.track?.startDate) return false;
  S.personagens = S.personagens.filter(x => x !== p);
  if (S.troca?.para === id) delete S.troca;
  return true;
}

// ---- a troca ----------------------------------------------------------------------------------------
// Dá para pedir agora? Devolve o motivo de não dar, ou null.
export function motivoSemTroca(t = today()) {
  const d = S.days[t] || {};
  if (inPenalty()) return "Você está na Zona de Penalidade. Pague a multa e cumpra o treino da Zona com este personagem antes de trocar.";
  if (S.tracking || S.guardado) return "Há uma atividade em andamento ou guardada. Termine ou descarte a atividade primeiro.";
  if (["workout", "treino2"].some(k => d[k] && !d[k].done && (d[k].in || d[k].partes))) return "Há um treino em andamento. Termine ou cancele o treino primeiro.";
  if (portaoAberto()?.status === "ativo" || Object.values(nomeados()).some(g => g.status === "ativo")) return "Há uma dungeon em andamento. Termine a dungeon primeiro.";
  if (isObligated(t) && !d.workout?.done && !S.viagem) return "A troca abre depois da missão de hoje: quem começou o dia termina o dia.";
  return null;
}
// O que o personagem deixa em aberto e corre enquanto ele está fora (a janela das duas entradas)
export function emAberto() {
  const p = S.progress?.[S.track?.id], l = [];
  if (p?.medicao?.t1 && !p.medicao.feito) l.push("a 1ª medição da Medição de Rank (a 2ª vai até 7 dias depois dela)");
  if ([p?.provas, p?.provasAtras].some(x => Object.values(x?.g || {}).some(g => g.t1 || g.ok))) l.push("a Dungeon de Rank já começada (cada entrada tem prazo)");
  return l;
}
export function pedirTroca(id, t = today()) {
  if (id === S.eu || !personagens().some(p => p.id === id) || motivoSemTroca(t)) return false;
  S.troca = { para: id, em: t, vale: addDays(t, 1) };
  return true;
}
export const trocaPedida = () => S.troca && personagens().some(p => p.id === S.troca.para) ? S.troca : null;
export const trocaDevida = (t = today()) => { const x = trocaPedida(); return !!x && t >= x.vale && !S.tracking && !S.guardado; };

// Veste o personagem `id` a partir do dia `d`
function entrar(id, d) {
  const de = logado(), para = personagens().find(p => p.id === id); if (!para || para === de) return null;
  for (const [k, r] of Object.entries(S.days)) if (k < d && !r.dono) r.dono = de.id; // os dias até aqui foram dele
  de.dados = JSON.parse(JSON.stringify(guardar())); de.visto = addDays(d, -1);
  const fora = para.visto ? daysBetween(para.visto, d) - 1 : 0;
  vestir(para.dados); delete para.dados; S.eu = id;
  S.game.lastProcessed = addDays(d, -1); S.game.needsWorkout = false;
  if (S.track && !S.track.startDate) { S.track.startDate = d; progress().inicio ??= d; }
  S.trackSince ??= S.track?.startDate;
  if (fora > 0) adiarPrazos(fora);
  delete S.rascunhos;
  grant(0, 0, para.visto ? `De volta ao jogo depois de ${fora} dia${fora === 1 ? "" : "s"} fora` : "Personagem criado", d);
  return ficha(para);
}
// Fecha os dias que passaram, com a troca no meio, se ela foi pedida: os dias até o do pedido são do personagem antigo;
// do seguinte em diante, do novo. Se o dia do pedido acabou em penalidade, a troca cai.
export function fecharDias() {
  const x = S.troca; let r = [], chegou = null, caiu = false;
  if (x && today() >= x.vale) {
    if (S.tracking || S.guardado) return { report: [], chegou, caiu }; // atividade atravessou a meia-noite: espera ela terminar
    r = processDays(x.vale); delete S.troca;
    if (inPenalty()) caiu = true; else chegou = entrar(x.para, x.vale);
  }
  return { report: [...r, ...processDays()], chegou, caiu };
}
// Sem esperar o dia seguinte: só na importação de um backup, num dia que ainda não tem dono
export function trocarHoje(id) {
  const d = S.days[today()] || {};
  if (inPenalty() || S.tracking || S.guardado || d.workout || d.treino2 || (d.extras || []).length) return false;
  fecharDias(); if (inPenalty()) return false;
  return !!entrar(id, today());
}

// ---- da versão 2 para a 3.0 ---------------------------------------------------------------------------
// Quem já jogava responde às duas perguntas como um jogador novo, e nada se perde: nível, XP, Ouro, sequência, histórico,
// recordes e coleção ficam. A trilha nova continua da etapa da trilha antiga da mesma modalidade (a de força, nas
// combinadas; a corrida entra calibrada pelo que ele já corre). Sem nenhuma da mesma modalidade, começa pela Medição.
export const daVersao2 = () => !!S.profile && !S.v3;
const BASE = t => temTag("calistenia", t) ? "calistenia" : temTag("academia", t) ? "academia" : "corrida";
export function previaVersao2(trilha) {
  const id = BASE(trilha), p = S.progress?.[id], t = trackById(trilha);
  if (!p || p.medicao?.pendente && !p.phase || !(p.phase || p.nextIdx != null || p.sessions || (p.week || 1) > 1)) return { de: null, medir: true, rank: "E" };
  const fase = Math.min(p.phase || 0, 5), ph = t.phases[Math.min(fase, t.phases.length - 1)];
  return { de: trackById(id).nome, rank: RANK_ORDER[fase], fase: ph.nome, etapa: Math.min(p.week || 1, ph.stages), etapas: ph.stages };
}
// Recomeço limpo: quem chega devendo (multa pendente, treino da Zona ou dias sem missão desde o backup) entra na 3.0 sem a
// dívida. As multas pendentes e a Zona saem, os dias até ontem não são cobrados, a sequência volta a zero e os prazos das
// dungeons abertas esperam. XP, nível, Ouro e as perdas que já estavam no backup ficam. Sem nada pendente, null: tudo segue igual.
export function previaRecomeco() {
  const g = S.game, ontem = addDays(today(), -1), de = g.lastProcessed ? addDays(g.lastProcessed, 1) : today(), dias = [];
  for (let d = de; d <= ontem; d = addDays(d, 1)) dias.push(d);
  const multas = pendingDebts().length, livres = dias.filter(d => isObligated(d) && !S.days[d]?.workout?.done && !doenteEm(d));
  return multas || g.needsWorkout || livres.length ? { multas, zona: multas > 0 || g.needsWorkout, dias, livres: livres.length, de, ate: ontem } : null;
}
function recomecoLimpo() {
  const r = previaRecomeco(); if (!r) return null;
  const g = S.game, faltas = pendingDebts().map(d => d.date);
  S.debts = S.debts.filter(d => d.status === "validado"); g.needsWorkout = false; g.streak = 0; g.lastProcessed = r.ate;
  S.recomeco = { em: today(), de: r.de, ate: r.ate, faltas }; // faltas: as que já estavam no backup continuam no quadro
  if (r.dias.length) { adiarPrazos(r.dias.length); passesDoRecomeco(); }
  grant(0, 0, `Recomeço limpo${r.multas ? `: ${r.multas} multa${r.multas > 1 ? "s" : ""} pendente${r.multas > 1 ? "s" : ""} a menos` : ""}${r.livres ? `${r.multas ? "," : ":"} ${r.livres} dia${r.livres > 1 ? "s" : ""} sem cobrança` : ""}`);
  return r;
}
export function converterVersao2(classe, trilha) {
  recomecoLimpo();
  const antes = { track: S.track, progress: S.progress, principal: S.principal, ativas: S.ativas, classe: S.classe }, v = previaVersao2(trilha), t = today();
  const todas = Object.values(S.progress || {}), vit = todas.reduce((n, p) => n + (S.v25 ? p.vitorias || 0 : p.phase || 0), 0);
  let p = { phase: 0, week: 1, sessions: 0, medicao: { pendente: true } };
  if (!v.medir) {
    const { prov, conf, confDesde, nivelamento, antecipada, provas, ...o } = JSON.parse(JSON.stringify(S.progress[BASE(trilha)]));
    p = { ...o, week: Math.min(o.week || 1, v.etapas + 1) };
    if (conf != null && conf < p.phase) p.atras = { prox: conf, ate: p.phase, ...(confDesde ? { desde: confDesde } : {}) }; // degraus que faltavam
    if (o.medicao?.pendente) delete p.medicao;
  }
  p.vitorias = vit; p.inicio ??= t;
  // os feitos que esperavam nas trilhas secundárias entram na coleção
  for (const l of Object.values(S.retidos || {})) for (const c of l) { delete c.retido; (S.corpos ||= []).push(c); }
  for (const c of S.corpos || []) c.rk ??= c.cmd || v.rank;
  for (const s of S.sombras || []) s.rk ??= s.cmd || v.rank;
  S.track = { id: trilha, startDate: antes.track?.startDate || t }; S.trackSince ??= S.track.startDate;
  S.progress = { [trilha]: p }; S.antes3 = antes;
  for (const k of ["principal", "ativas", "retidos", "focoDia", "encerradas"]) delete S[k];
  S.v25 = 2; S.v3 = 1;
  if (S.classe && !S.classeEm && (S.sombras?.length || S.itens?.length)) S.classeEm = t; // já tinha a classe aberta
  S.v30 = 1;
  if (S.classe && S.classeEm) converterClasse(classe); else S.classe = classe;
  // a trilha de origem não era a principal: os chefes dos ranks dela ainda não vieram. Vencidos em dungeon, vêm agora;
  // medidos, um por semana (medicao.js)
  if (!v.medir && (antes.principal || antes.track?.id) !== BASE(trilha)) {
    const medido = S.antes3.progress[BASE(trilha)]?.prov; let x = 0;
    if (medido) { while (x < p.phase && temComandante(RANK_ORDER[x + 1])) x++; if (x < p.phase) p.atras = { prox: x, ate: p.phase }; }
    else for (x = 1; x <= Math.min(5, p.phase); x++) if (!temComandante(RANK_ORDER[x])) derrotarChefe(RANK_ORDER[x]);
  }
  const d = S.days[t]; if (d) { delete d.modo; delete d.modoTrilha; delete d.foco2; }
  personagens();
  grant(0, 0, `Versão 3.0: ${classeDe(classe).nome}, trilha ${trackById(trilha).nome}${v.medir ? "" : `, na etapa ${v.etapa} da fase ${v.fase}`}`);
  return v;
}
