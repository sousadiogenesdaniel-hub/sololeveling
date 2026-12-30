// Trilha principal e secundárias (versão 2.5). Regras (a tela fica em views/principal-ui.js):
// - O jogador escolhe UMA trilha principal; as outras são secundárias. Só a principal dá rank do jogador, escolha de
//   classe (no D), comandantes (chefe da Dungeon de Rank), corpos de feitos (recordes e marcos) e itens do Salão dos Artefatos.
// - Secundária dá missão, XP, Ouro, sequência, títulos da trilha e rank da trilha. Dungeon de Rank vencida nela:
//   +250 XP e +150 Ouro (na principal, +500 e +300), sem comandante.
// - Promoção: quando uma secundária sobe de rank e fica igual ou acima da principal, o Sistema pergunta se quer trocar.
//   Trocando, tudo fica, e a nova principal recebe o que teria ganho se fosse a principal desde sempre: a classe (no D),
//   o comandante de cada rank que ainda não tem e os corpos retidos dos feitos dela.
// - Rank provisório (da Medição de Rank) entra em degraus: um rank acima da principal antiga (nunca acima do medido) e
//   sobe um por vez, a cada 14 dias, pela Dungeon de Rank de confirmação. Cada degrau entrega os prêmios daquele rank.
// - Troca para uma trilha de rank menor: perde o que ganhou acima do rank dela (no E, tudo: volta a Aprendiz). XP, nível,
//   Ouro, sequência, títulos e recordes ficam. A principal antiga é encerrada: para treiná-la de novo, Medição de Rank.
// - Mínimo semanal de treinos da principal: 4 abaixo do rank C, 2 no C, nenhum a partir do B.
import { S } from "./store.js";
import { today, addDays } from "./util.js";
import { RANK_ORDER, principalId, reconhecido, rankTrilhaIdx, rankLegadoIdx, rankIdx, sugerirPrincipal } from "./rank.js";
import { grant, levelInfo, R, weekStart, isObligated, mudancas } from "./game.js";
import { trackById, ativas, multi, progress, setFoco, rankMedido } from "./tracks.js";
import { temComandante } from "./colecao.js";
import { chefeDe, itemClasse, RANKS_REG } from "./classes.js";
import { novoCorpo } from "./feitos.js";
import { possui } from "./premios.js";

export { principalId };
export const nomeTrilha = id => trackById(id)?.nome || id;
export const precisaEscolherPrincipal = () => ativas().length >= 2 && !(S.principal && ativas().includes(S.principal));
// "C", "C provisório" ou "D (medido C)"
export function rotuloRank(id) {
  const p = S.progress?.[id] || {}, fase = RANK_ORDER[rankTrilhaIdx(id)];
  if (id === principalId() && p.conf != null && p.conf < p.phase) return `${RANK_ORDER[p.conf]} (medido ${fase})`;
  return p.prov ? `${fase} provisório` : fase;
}

// ---- migração para a 2.5 (uma vez) ------------------------------------------------------------
// Vitórias em Dungeon de Rank antes da 2.5 = fases concluídas. O nivelamento vira Medição de Rank. Corpos e sombras
// antigos ganham o rank de quando foram ganhos (o melhor rank de antes; comandante: o rank dele). Com uma trilha só,
// ela é a principal; com duas ou mais, o jogador escolhe (precisaEscolherPrincipal).
// 2.5.2: o nivelamento antigo que já foi feito e não venceu (p.lastTestTry) já mediu o rank: E. Ele não deve pedir a
// Medição de novo.
export function migrarPrincipal() {
  if (S.v25 >= 2) return false;
  if (!S.v25) {
    const legado = RANK_ORDER[rankLegadoIdx()];
    for (const p of Object.values(S.progress || {})) {
      p.vitorias ??= p.phase || 0;
      if (p.nivelamento) { if (!p.phase) p.medicao ??= { pendente: true }; delete p.nivelamento; }
    }
    for (const c of S.corpos || []) c.rk ??= c.cmd || legado;
    for (const s of S.sombras || []) s.rk ??= s.cmd || legado;
    if (ativas().length === 1) S.principal = ativas()[0];
  }
  for (const p of Object.values(S.progress || {}))
    if (p.medicao?.pendente && !p.medicao.t1 && !(p.phase > 0) && p.lastTestTry) p.medicao = { feito: p.lastTestTry, rank: 0, nivelamento: true };
  S.v25 = 2;
  return true;
}

// ---- o que se perde numa troca para uma principal de rank menor -----------------------------------
const rankDoGanho = x => x.cmd ? rankIdx(x.cmd) : rankIdx(x.rk || "E");
export function perdasAcima(r) {
  const acima = x => r === 0 || rankDoGanho(x) > r;
  return {
    classe: r === 0 && !!S.classeEm, // no rank E, volta a ser Aprendiz da mesma classe
    sombras: (S.sombras || []).filter(acima),
    corpos: (S.corpos || []).filter(acima),
    itens: (S.itens || []).filter(i => r === 0 || rankIdx(i.rank || "E") > r),
  };
}
export const temPerdas = l => l.classe || l.sombras.length || l.corpos.length || l.itens.length;
function aplicarPerdas(r) {
  const l = perdasAcima(r);
  S.sombras = (S.sombras || []).filter(x => !l.sombras.includes(x));
  S.corpos = (S.corpos || []).filter(x => !l.corpos.includes(x));
  S.itens = (S.itens || []).filter(x => !l.itens.includes(x));
  for (const [slot, id] of Object.entries(S.equip || {})) if (!possui(id)) delete S.equip[slot];
  if (!possui(itemClasse()?.id)) delete S.hp; // a energia vem com o item da classe
  if (l.classe) { delete S.classeEm; delete S.forma; delete S.invocacao; }
  else if (S.forma && RANKS_REG.indexOf(S.forma.r) > r - 1) S.forma = { r: RANKS_REG[r - 1], desde: today() };
  return { classe: l.classe, sombras: l.sombras.length, corpos: l.corpos.length, itens: l.itens.length };
}

// ---- prêmios de rank da principal ("como se fosse a principal desde sempre") -------------------------
// O comandante de cada rank até o reconhecido que ainda não é seu, e os corpos retidos dos feitos dela.
// A classe é escolhida na tela (mostrarClasseSePreciso), como sempre no rank D.
export function entregarPremiosAte(id) {
  const out = { comandantes: [], corpos: 0 };
  if (id !== principalId()) return out;
  const r = reconhecido(id);
  for (let i = 1; i <= r; i++) {
    const k = RANK_ORDER[i];
    if (temComandante(k)) continue;
    novoCorpo({ grau: chefeDe(k).grau || "comandante", cmd: k, origem: `Chefe do rank ${k} (${nomeTrilha(id)}, trilha principal)` });
    out.comandantes.push(k);
  }
  const ret = S.retidos?.[id] || [];
  for (const c of ret) { delete c.retido; c.rk = RANK_ORDER[r]; (S.corpos ||= []).push(c); }
  out.corpos = ret.length;
  if (S.retidos) delete S.retidos[id];
  return out;
}

// ---- trocar a principal --------------------------------------------------------------------------
// Rank que a trilha teria como principal agora: provisório entra um rank acima da principal antiga (nunca acima do
// medido); confirmado (vencido em Dungeon de Rank) entra direto.
export function rankAoPromover(id, r0 = reconhecido(principalId())) {
  const p = S.progress?.[id] || {}, fase = rankTrilhaIdx(id);
  return p.prov ? Math.min(fase, r0 + 1) : fase;
}
// A secundária chegou ao rank da principal (ou passou): o Sistema pergunta se quer trocar
export const podePromover = id => multi() && !!id && id !== principalId() && ativas().includes(id) && rankTrilhaIdx(id) >= reconhecido(principalId());

// Torna a trilha a principal. Rank igual ou maior que o da principal antiga: promoção (tudo fica). Menor: troca com
// perdas, e a antiga é encerrada. Na primeira escolha (2.5), "antiga" é a trilha que dava o rank até agora.
export function tornarPrincipal(id) {
  const antiga = principalId() && principalId() !== id ? principalId() : null;
  const primeira = !S.principal || !ativas().includes(S.principal);
  const r0 = primeira ? rankLegadoIdx() : antiga ? reconhecido(antiga) : reconhecido(id);
  const fonte = primeira ? sugerirPrincipal() : antiga; // de onde vinha o rank
  const before = levelInfo(), p = progress(id), sobe = rankTrilhaIdx(id) >= r0;
  const novo = rankAoPromover(id, r0);
  if (novo < p.phase) { p.conf = novo; p.confDesde = today(); } else { delete p.conf; delete p.confDesde; if (p.prov && novo >= p.phase) p.prov = false; }
  S.principal = id;
  const perdas = novo < r0 ? aplicarPerdas(novo) : null;
  const encerrada = !sobe && fonte && fonte !== id ? encerrarAntiga(fonte) : null;
  const premios = entregarPremiosAte(id);
  const ev = grant(0, 0, `Trilha principal: ${nomeTrilha(id)}${primeira ? "" : antiga ? ` (antes: ${nomeTrilha(antiga)})` : ""}`);
  return { id, sobe, perdas, encerrada, premios, degraus: p.conf != null ? p.phase - p.conf : 0, ev: { ...ev, ...mudancas(before, levelInfo()) } };
}
// A principal antiga, numa troca para baixo: sai da lista e volta à estaca zero (treinar de novo pede a Medição de Rank)
function encerrarAntiga(id) {
  const old = S.progress[id] || {};
  (S.encerradas ||= []).push({ id, d: today(), rank: RANK_ORDER[rankTrilhaIdx(id)] });
  S.progress[id] = { phase: 0, week: 1, sessions: 0, vitorias: old.vitorias || 0, medicao: { pendente: true } };
  S.ativas = ativas().filter(x => x !== id);
  if (S.focoDia?.id === id) delete S.focoDia;
  if (S.track?.id === id) setFoco(S.principal);
  return id;
}

// ---- Medição de Rank: o resultado --------------------------------------------------------------
// vals = média das 2 medições por prova. A trilha vai direto para a fase do rank medido (provisório). Se ela é a
// principal, o rank do jogador entra pela regra dos degraus e os prêmios de rank chegam.
export function aplicarMedicao(id, vals) {
  const p = progress(id), antes = p.phase || 0, medido = rankMedido(id, vals), r = Math.max(antes, medido), before = levelInfo();
  const principal = id === principalId();
  p.medicao = { feito: today(), rank: medido, vals };
  let premios = null;
  if (r > antes) {
    p.phase = r; p.week = 1; p.sessions = 0; p.lastTestTry = null; delete p.antecipada; delete p.provas; p.prov = true;
    if (principal) {
      const conf = Math.min(r, antes + 1);
      if (conf < r) { p.conf = conf; p.confDesde = today(); } else p.prov = false;
      premios = entregarPremiosAte(id);
    }
  }
  const ev = grant(0, 0, `Medição de Rank (${nomeTrilha(id)}): rank ${RANK_ORDER[medido]}${r > antes && p.prov ? " provisório" : ""}`);
  return { r, medido, antes, subiu: r > antes, principal, premios, prov: !!p.prov, conf: p.conf, ev: { ...ev, ...mudancas(before, levelInfo()) } };
}
export function pularMedicao(id) {
  progress(id).medicao = { feito: today(), rank: 0, pulou: true };
  grant(0, 0, `Medição de Rank pulada (${nomeTrilha(id)}): começa do rank E`);
}

// ---- Dungeon de Rank de confirmação (degrau da principal) -----------------------------------------
export function confirmarDegrau(id) {
  const p = progress(id), before = levelInfo(), r = RANK_ORDER[p.conf + 1];
  p.conf++; p.confDesde = today(); p.vitorias = (p.vitorias || 0) + 1; (p.ranks ||= {})[r] = today();
  if (p.conf >= p.phase) { delete p.conf; delete p.confDesde; p.prov = false; }
  const ev = grant(R.testeXp, R.testeOuro, `Dungeon de Rank ${r} vencida (confirmação, ${nomeTrilha(id)})`);
  return { ...ev, ...mudancas(before, levelInfo()), rank: r, falta: p.conf != null ? p.phase - p.conf : 0 };
}
export function falhouDegrau(id) { progress(id).confDesde = today(); }

// ---- mínimo semanal da principal ----------------------------------------------------------------
export const MINIMO = [4, 4, 2, 0, 0, 0]; // pelo rank reconhecido da principal: E e D → 4, C → 2, B em diante → nenhum
// Treinos da principal na semana (missão ou segundo treino), quantos faltam e se hoje só ela vale a missão: quando os
// dias de missão que sobram na semana são só os que faltam para o mínimo.
export function minimoSemanal(t = today()) {
  if (!multi()) return null;
  const id = principalId(), p = S.progress?.[id], tr = trackById(id);
  if (!id || !p || !tr?.phases || p.phase >= tr.phases.length) return null;
  const min = MINIMO[reconhecido(id)];
  if (!min) return null;
  const ws = weekStart(t), dias = [...Array(7)].map((_, i) => addDays(ws, i));
  const conta = d => ["workout", "treino2"].filter(k => S.days[d]?.[k]?.done && S.days[d][k].trackId === id).length;
  const feitos = dias.filter(d => d <= t).reduce((n, d) => n + conta(d), 0);
  const hojeFeita = !!S.days[t]?.workout?.done || !!S.days[t]?.workout?.in;
  const restantes = dias.filter(d => d >= t && !(d === t && hojeFeita) && isObligated(d)).length;
  const faltam = Math.max(0, min - feitos);
  return { id, min, feitos, faltam, restantes, obriga: faltam > 0 && faltam >= restantes };
}
export const obrigaPrincipal = (t = today()) => !!minimoSemanal(t)?.obriga;
