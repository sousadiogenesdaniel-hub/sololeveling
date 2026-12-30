// Rank do jogador. Só dados, sem tela e sem importar outros módulos do jogo, para poder ser usado por qualquer um sem
// import circular. Uma trilha por personagem (3.0): o rank é a fase em que a trilha está.
import { S } from "./store.js";

export const RANK_ORDER = ["E", "D", "C", "B", "A", "S"];
const daFicha = () => S.v3 ? S.track?.id : S.principal || S.track?.id; // ficha da versão 2, antes da conversão: a principal dela
export function rankTrilhaIdx(id = daFicha()) { // 0 = E ... 5 = S
  const p = S.progress?.[id] || {}; return Math.min(5, (S.v3 ? null : p.conf) ?? p.phase ?? 0);
}
export const rankJogadorIdx = () => rankTrilhaIdx();
export const rankJogador = () => RANK_ORDER[rankJogadorIdx()];
export const rankIdx = r => Math.max(0, RANK_ORDER.indexOf(r));
