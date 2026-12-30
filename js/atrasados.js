// Prêmios atrasados (3.0): os Artefatos e as vagas do Registro dos ranks pulados na Medição de Rank.
// Não vêm de imediato: cada dungeon vencida traz, além do prêmio normal, um Artefato garantido e corpos extras, do rank
// mais baixo para o mais alto. O ritmo é calculado para zerar tudo dentro do rank atual; o que não couber passa para o próximo.
// S.pulados = ["D", "C"…]: os ranks entre o de antes e o medido (o medido não entra: os prêmios dele caem como os de todos).
import { S } from "./store.js";
import { RANK_ORDER } from "./rank.js";
import { currentPhase, progress } from "./tracks.js";
import { itensAtuais, possui, darItem } from "./premios.js";
import { catalogo, sombras } from "./colecao.js";
import { desperto } from "./classes.js";
import { novoCorpo } from "./feitos.js";

const VITORIAS_SEMANA = .7; // uma dungeon por semana, nem toda vencida
const TETO = { soldado: 8, elite: 3, cavaleiro: 2 };

export function marcarPulados(antes, medido) {
  const novos = RANK_ORDER.slice(antes + 1, medido).filter(r => !(S.pulados || []).includes(r));
  if (novos.length) S.pulados = [...(S.pulados || []), ...novos].sort((a, b) => RANK_ORDER.indexOf(a) - RANK_ORDER.indexOf(b));
}
// O que ainda falta: { itens: [do rank mais baixo ao mais alto], vagas: [peças do Registro, na mesma ordem] }
export function atrasados() {
  const r = S.pulados || []; if (!r.length || !desperto()) return { itens: [], vagas: [] };
  const ord = (a, b) => RANK_ORDER.indexOf(a.rank) - RANK_ORDER.indexOf(b.rank), tem = new Set(sombras().map(s => s.cat)), espera = { soldado: 0, elite: 0, cavaleiro: 0 };
  for (const c of S.corpos || []) if (!c.cmd && c.grau in espera) espera[c.grau] += c.qtd || 1; // já ganhou, falta erguer: não conta como atraso
  return { itens: itensAtuais().filter(i => r.includes(i.rank) && !i.portao && !i.dado && !possui(i.id)).sort(ord),
    vagas: catalogo().filter(c => !c.cmd && r.includes(c.rank) && !tem.has(c.id)).sort(ord).filter(c => --espera[c.grau] < 0) };
}
// Dungeons que o jogador ainda deve vencer até o fim do rank atual
export function dungeonsNoRank() {
  const ph = currentPhase(), sem = Math.max(1, (ph?.stages || 8) - (progress()?.week || 1) + 1);
  return Math.max(1, Math.round(sem * VITORIAS_SEMANA));
}
// Chamado ao vencer uma dungeon da semana. Devolve { itens: [base…], corpos: [corpo…] }
export function premioAtrasado(origem) {
  const { itens, vagas } = atrasados(), n = dungeonsNoRank(), out = { itens: [], corpos: [] };
  for (const it of itens.slice(0, Math.min(3, Math.ceil(itens.length / n)))) if (darItem(it.id, `${origem} (prêmio atrasado do rank ${it.rank})`)) out.itens.push(it);
  if (vagas.length) {
    const rk = vagas[0].rank;
    for (const g of ["soldado", "elite", "cavaleiro"]) {
      const v = vagas.filter(c => c.grau === g).length / n, q = Math.min(TETO[g], Math.floor(v) + (Math.random() < v % 1 ? 1 : 0));
      if (g === "soldado") { if (q) out.corpos.push(novoCorpo({ grau: g, qtd: q, origem: `${origem} · prêmio atrasado` })); }
      else for (let i = 0; i < q; i++) out.corpos.push(novoCorpo({ grau: g, origem: `${origem} · prêmio atrasado` }));
    }
    if (!out.corpos.length && !out.itens.length) out.corpos.push(novoCorpo({ grau: vagas[0].grau, origem: `${origem} · prêmio atrasado do rank ${rk}` }));
  }
  if (!itens.length && !vagas.length && S.pulados?.length) delete S.pulados; // tudo entregue
  return out;
}
