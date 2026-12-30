// Medição de Rank (a primeira missão de um personagem novo): o resultado e os chefes dos ranks pulados.
// - O rank medido vale na hora: a trilha vai para a fase dele e, do D em diante, a classe abre (o item dela vem junto).
// - Os chefes dos ranks pulados vêm depois, um por semana e em ordem (D, C, B…), no formato da Dungeon de Rank. As provas
//   são as do rank medido, então as lutas também confirmam a Medição. Cada uma dá o chefe, +500 XP e +300 Ouro.
//   progress.atras = { prox (ranks já vencidos: o próximo chefe é o do rank prox + 1), ate (rank medido), desde }
import { S } from "./store.js";
import { today } from "./util.js";
import { RANK_ORDER } from "./rank.js";
import { grant, levelInfo, R, mudancas } from "./game.js";
import { trackById, progress, rankMedido } from "./tracks.js";
import { marcarPulados } from "./atrasados.js";

export const nomeTrilha = id => trackById(id)?.nome || id;

// vals = média das 2 medições por prova
export function aplicarMedicao(id, vals) {
  const p = progress(id), antes = p.phase || 0, medido = rankMedido(id, vals), r = Math.max(antes, medido), before = levelInfo();
  p.medicao = { feito: today(), rank: medido, vals };
  if (r > antes) {
    p.phase = r; p.week = 1; p.sessions = 0; p.lastTestTry = null; delete p.antecipada; delete p.provas; delete p.provasAtras;
    p.atras = { prox: antes, ate: r };
    marcarPulados(antes, r); // Artefatos e vagas dos ranks pulados vêm aos poucos, nas dungeons
  }
  const ev = grant(0, 0, `Medição de Rank (${nomeTrilha(id)}): rank ${RANK_ORDER[medido]}`);
  return { r, medido, antes, subiu: r > antes, ev: { ...ev, ...mudancas(before, levelInfo()) } };
}
export function pularMedicao(id) {
  progress(id).medicao = { feito: today(), rank: 0, pulou: true };
  grant(0, 0, `Medição de Rank pulada (${nomeTrilha(id)}): começa do rank E`);
}

// ---- chefes dos ranks pulados ---------------------------------------------------------------------
export function vencerAtrasado(id = S.track?.id) {
  const p = progress(id), a = p.atras, r = RANK_ORDER[a.prox + 1];
  a.prox++; a.desde = today(); p.vitorias = (p.vitorias || 0) + 1; (p.ranks ||= {})[r] = today();
  delete p.provasAtras;
  if (a.prox >= a.ate) delete p.atras;
  const ev = grant(R.testeXp, R.testeOuro, `Chefe do rank ${r} vencido (rank pulado na Medição)`);
  return { ...ev, rank: r, falta: p.atras ? a.ate - a.prox : 0 };
}
export function falhouAtrasado(id = S.track?.id) { progress(id).atras.desde = today(); } // nova tentativa na outra semana
