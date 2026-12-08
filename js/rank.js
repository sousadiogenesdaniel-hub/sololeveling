// Rank do jogador e trilha principal (versão 2.5). Só dados, sem tela e sem importar outros módulos do jogo,
// para poder ser usado por qualquer um sem import circular.
// - Cada trilha tem o seu rank (fase em que está). Medido pela Medição de Rank, ele é PROVISÓRIO (p.prov) até a trilha
//   vencer uma Dungeon de Rank.
// - O rank do JOGADOR é o rank RECONHECIDO da trilha principal: p.conf enquanto ela sobe degrau por degrau até o rank
//   medido (confirmação a cada 14 dias), senão a fase dela.
import { S } from "./store.js";

export const RANK_ORDER = ["E", "D", "C", "B", "A", "S"];
const lista = () => S.ativas || (S.track ? [S.track.id] : []);
// Rank reconhecido de uma trilha (índice 0 = E ... 5 = S)
export const reconhecido = id => { const p = S.progress?.[id]; return p ? Math.min(5, p.conf ?? p.phase ?? 0) : 0; };
// Rank da trilha (a fase dela), mesmo provisório
export const rankTrilhaIdx = id => Math.min(5, S.progress?.[id]?.phase || 0);
// Sem principal escolhida: a de maior rank (empate: a mais treinada na missão; depois, a mais antiga)
const missoes = id => Object.values(S.days || {}).filter(d => d.workout?.done && d.workout.trackId === id).length;
export function sugerirPrincipal() {
  const l = lista(); if (!l.length) return null;
  return [...l].sort((a, b) => reconhecido(b) - reconhecido(a) || missoes(b) - missoes(a)
    || (S.progress?.[a]?.inicio || "").localeCompare(S.progress?.[b]?.inicio || ""))[0];
}
export const principalId = () => (S.principal && lista().includes(S.principal) ? S.principal : sugerirPrincipal());
export const ehPrincipal = id => !!id && id === principalId();
export const rankJogadorIdx = () => { const id = principalId(); return id ? reconhecido(id) : 0; };
export const rankJogador = () => RANK_ORDER[rankJogadorIdx()];
// Antes da 2.5: o rank do jogador era o melhor entre todas as trilhas
export const rankLegadoIdx = () => Math.min(5, Math.max(0, ...Object.values(S.progress || {}).map(p => p.phase || 0)));
// Rank de quando algo foi ganho (corpos, sombras, itens): usado na troca para uma principal de rank menor
export const rankIdx = r => Math.max(0, RANK_ORDER.indexOf(r));
