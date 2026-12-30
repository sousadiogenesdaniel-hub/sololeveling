// Grandes Prêmios (3.0): cinco prêmios do mundo real na vida inteira, um por rank (D a S), escolhidos pelo jogador no
// começo. O rank é o preço: não custam Ouro. São da pessoa, não do personagem, e o que foi liberado fica liberado.
// Trava: quando a Dungeon de Rank abre, o prêmio daquele rank não muda mais.
// S.grandes = { avisado, direito: { rank: dia }, D: { nome, preco, foto, salvoEm, travado, liberado, resgate: { d, foto } }, … }
// As fotos ficam só no aparelho (store "photos", tipo "grande").
import { S, save, photos } from "./store.js";
import { today } from "./util.js";
import { levelInfo, RANK_ORDER } from "./game.js";
import { SESSIONS_PER_STAGE, trackById, dungeonRankAberta } from "./tracks.js";

export const RANKS_G = ["D", "C", "B", "A", "S"];
export const grandes = () => (S.grandes ||= {});
export const grande = r => S.grandes?.[r] || null;
export const quantos = () => RANKS_G.filter(r => grande(r)?.nome).length;
export const fotoId = (r, resgate = false) => `grande-${r}${resgate ? "-meu" : ""}`;
const idx = r => RANK_ORDER.indexOf(r);
// Rank pulado na Medição: o prêmio dele abre quando o chefe dele cair (tracks.js, chefeAtrasado)
const pulado = r => { const a = S.progress?.[S.track?.id]?.atras; return !!a && idx(r) > a.prox && idx(r) <= a.ate; };
// O direito é da pessoa: rank vencido por um personagem continua valendo quando ela joga com outro (S.grandes.direito)
export const conquistado = r => !!S.grandes?.direito?.[r] || idx(levelInfo().rank) >= idx(r) && !pulado(r);
export const proximoRank = () => RANKS_G.find(r => !conquistado(r)) || null;

// "vazio" · "guardado" (dá para trocar) · "travado" (a Dungeon de Rank já abriu) · "liberado" · "resgatado"
export function estado(r) {
  const g = grande(r); if (!g?.nome) return "vazio";
  return g.resgate ? "resgatado" : g.liberado ? "liberado" : g.travado ? "travado" : "guardado";
}
// A Dungeon de Rank deste rank está aberta agora?
export function dungeonAberta(r) {
  const a = dungeonRankAberta(); return a?.rank === r;
}
// Confere travas e liberações. Devolve os ranks liberados agora (os que ainda vão ter a animação ficam em S.grandes.fila).
export function conferirGrandes(t = today()) {
  if (!S.profile || !S.v3) return [];
  const G = grandes(), novos = [];
  for (const r of RANKS_G) {
    if (conquistado(r) && !G.direito?.[r]) (G.direito ||= {})[r] = t;
    const g = G[r]; if (!g?.nome) continue;
    if (!g.travado && !g.liberado && dungeonAberta(r)) g.travado = t;
    if (!g.liberado && conquistado(r)) { g.liberado = t; G.fila = [...new Set([...(G.fila || []), r])]; novos.push(r); }
  }
  return novos;
}
export const podeMudar = r => ["vazio", "guardado"].includes(estado(r));
export async function salvarGrande(r, { nome, preco, foto, tirarFoto }) {
  if (!podeMudar(r)) return false;
  const G = grandes(), g = G[r] ||= {};
  g.nome = nome; g.preco = preco > 0 ? preco : null; g.salvoEm = today();
  if (foto) { await photos.add({ id: fotoId(r), tipo: "grande", angulo: `prêmio do rank ${r}`, date: today(), blob: foto }); g.foto = true; }
  else if (tirarFoto && g.foto) { await photos.del(fotoId(r)); delete g.foto; }
  conferirGrandes(); await save(); return true;
}
export async function tirarGrande(r) {
  if (!podeMudar(r)) return false;
  if (grande(r)?.foto) await photos.del(fotoId(r));
  delete grandes()[r]; await save(); return true;
}
export async function resgatar(r, d, foto) {
  const g = grande(r); if (!g?.liberado) return false;
  if (foto) await photos.add({ id: fotoId(r, true), tipo: "grande", angulo: `prêmio do rank ${r}, conquistado`, date: d, blob: foto });
  g.resgate = { d, ...(foto || g.resgate?.foto ? { foto: true } : {}) }; await save(); return true;
}
export async function fotosGrandes() {
  const m = {}; for (const p of await photos.all()) if (p.tipo === "grande" && p.blob) m[p.id] = p.blob;
  return m;
}

// Meses até o rank, treinando todo dia no ritmo da trilha (cada etapa é uma semana de 6 treinos)
export function mesesAte(r) {
  const t = trackById(S.track?.id), p = S.progress?.[t?.id]; if (!t?.phases || conquistado(r)) return 0;
  let sem = 0;
  t.phases.forEach((ph, i) => {
    if (idx(ph.rank) > idx(r) || i < (p?.phase || 0)) return;
    sem += i === (p?.phase || 0) ? Math.max(0, ph.stages - ((p?.week || 1) - 1) - (p?.sessions || 0) / SESSIONS_PER_STAGE) : ph.stages;
  });
  return sem / (365.25 / 12 / 7);
}
export const porMes = r => { const g = grande(r), m = mesesAte(r); return g?.preco && m > 0 ? Math.ceil(g.preco / Math.max(1, m)) : null; };
// Falta escolher? (o convite do começo do jogo e o lembrete)
export const faltaEscolher = () => !!S.profile && !!S.track && quantos() < RANKS_G.length;
