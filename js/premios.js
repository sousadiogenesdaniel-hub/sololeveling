// Recompensas: raridades, Baú do Sistema, o Salão dos Artefatos, a energia da classe (o HP) e a soma dos bônus. Vale para toda classe.
import { S } from "./store.js";
import { today, uid } from "./util.js";
import { grant, levelInfo, isRestDay, RANK_ORDER } from "./game.js";
import { CLASSES, K, classeDe, desperto, energia, itensDe, itemClasse, temFormas, formaAtual } from "./classes.js";

export const RAR = {
  comum: { nome: "Comum", cor: "#9aa7b8", ouro: 30 },
  raro: { nome: "Raro", cor: "#3fb8ff", ouro: 80 },
  epico: { nome: "Épico", cor: "#a26bff", ouro: 200 },
  lendario: { nome: "Lendário", cor: "#ffc94d", ouro: 500 },
  mitico: { nome: "Mítico", cor: "#ff2e4d", ouro: 1000 },
};
export const ORDEM_RAR = ["comum", "raro", "epico", "lendario", "mitico"];

// ---- Salão dos Artefatos -----------------------------------------------------------------------------
// Coleção finita, por classe (js/classes/): 9 armas, 6 itens de chance, 5 de XP e o item da classe.
// Por rank: D 5 (com o da classe), C 8, B 4, A 3, S 1. Raridades: 10 Comuns, 5 Raros, 4 Épicos e 2 Lendários.
// O item da classe vem com a mudança de classe; os Lendários só caem nas Dungeons nomeadas (Inferno no A, Trono no S);
// o resto cai das Dungeons. Nunca cai repetido. Um item cai em qualquer rank igual ou maior que o dele.
// Os espaços são sempre arma, livro, anel e manto; o nome na tela é o da classe (slotNome).
export const slotNome = slot => K().slots[slot];
export const itensAtuais = () => itensDe();
export const itemBase = id => CLASSES.map(c => itensDe(c).find(i => i.id === id)).find(Boolean) || null;
export const livrosDaClasse = () => itensDe().filter(i => i.slot === "livro").map(i => i.id);
export const itemNomeado = portao => itensDe().find(i => i.portao === portao);

// Poderes: cada espaço tem um só. arma = Ouro, anel = XP, livro = chance de obter a peça, manto = a energia da classe.
// O bônus vale no que se ganha (missões, Dungeons e baús), nunca diminui o que se perde. Alguns itens têm um poder extra.
export const PODER = { pct: { comum: 5, raro: 10, epico: 15, lendario: 25 }, ext: { comum: 3, raro: 5, epico: 8, lendario: 12 } };
export const extraTxt = b => b.extra ? (classeDe(b.classe) || K()).poderes[b.extra] : "";
export const efeitoTxt = b => (b.slot === "arma" ? `+${PODER.pct[b.rar]}% de Ouro nas missões, Dungeons e baús`
  : b.slot === "anel" ? `+${PODER.pct[b.rar]}% de XP nas missões e Dungeons`
  : b.slot === "livro" ? `+${PODER.ext[b.rar]} pontos na ${K().t.chance}`
  : `Guarda ${energia()}: ${HP.folga} valem um dia de folga`) + (b.extra ? `; ${extraTxt(b)}` : "");
export const ondeCai = b => b.dado === "classe" ? `Mudança de classe, ao virar ${classeDe(b.classe).nome} no rank D`
  : b.portao ? `Só na ${PORTAO_NOME[b.portao]} (abre no rank ${b.rank})`
  : `${{ comum: "Dungeons comuns e de Emergência", raro: "Dungeons de Emergência e Red Dungeons", epico: "Red Dungeons" }[b.rar]}, a partir do rank ${b.rank}`;
export const PORTAO_NOME = { inferno: "Dungeon do Inferno", trono: "Dungeon do Trono" };

export const inventario = () => (S.itens ||= []);
export const equipados = () => (S.equip ||= {});
export const possui = id => inventario().some(i => i.base === id);
export const registroItem = id => inventario().find(i => i.base === id) || null;

// Dá um item (nunca repetido). Guarda quando, de onde, nível e rank. O primeiro de cada espaço já entra equipado.
export function darItem(id, motivo) {
  const b = itemBase(id); if (!b || possui(id)) return null;
  const li = levelInfo();
  inventario().push({ id: uid(), base: id, d: today(), motivo, nivel: li.level, rank: li.rank });
  if (!equipados()[b.slot]) equipados()[b.slot] = id;
  if (b.slot === "manto") S.hp ??= 0;
  return { item: b };
}
export function equipar(id) {
  const b = itemBase(id);
  if (b && possui(id)) equipados()[b.slot] = id;
}
export const equipado = id => Object.values(equipados()).includes(id);

// Itens que ainda podem cair num Portão: da classe, não obtidos, de rank igual ou menor que o seu
export function itensDisponiveis(rar) {
  const r = RANK_ORDER.indexOf(levelInfo().rank);
  return !desperto() ? [] : itensDe().filter(i => i.rar === rar && !i.portao && !i.dado && RANK_ORDER.indexOf(i.rank) <= r && !possui(i.id));
}
// Portão comum: Comum. Emergência: Raro (40%) ou Comum. Vermelho (o mais difícil): Épico (40%) ou Raro.
// Sem item daquela raridade disponível, tenta a de baixo.
export const DROP = { normal: { chance: .3, rar: [["comum", 1]] }, emergencia: { chance: .4, rar: [["raro", .4], ["comum", .6]] },
  vermelho: { chance: .5, rar: [["epico", .4], ["raro", .6]] } };
// Qual item a Dungeon guarda (sem a chance de soltar). O Santo Graal mostra isto antes de entrar.
export function candidatoItem(tipo) {
  const d = DROP[tipo]; if (!d || !desperto()) return null;
  let r = Math.random(), escolhida = d.rar[d.rar.length - 1][0];
  for (const [k, p] of d.rar) if ((r -= p) < 0) { escolhida = k; break; }
  const ordem = ["epico", "raro", "comum"];
  for (const k of ordem.slice(ordem.indexOf(escolhida))) {
    const pool = itensDisponiveis(k);
    if (pool.length) return pool[Math.floor(Math.random() * pool.length)];
  }
  return null;
}
export function sortearItemPortao(tipo, guardado = null) {
  const d = DROP[tipo]; if (!d || !desperto() || Math.random() >= d.chance) return null;
  return (guardado && !possui(guardado) && itemBase(guardado)) || candidatoItem(tipo);
}

// A peça final da coleção só responde a quem tem os 6 itens de chance e o item da classe (na última forma, se tiver formas)
export function arsenalFinal() {
  const l = livrosDaClasse(), livros = l.filter(possui).length, tem = possui(itemClasse()?.id), manto = tem && (!temFormas() || formaAtual() === "S");
  return { livros, total: l.length, manto, ok: livros === l.length && manto };
}

// Os 17 itens provisórios (antes do Salão dos Artefatos) viram Ouro; o Manto do Necromante continua.
const PROVISORIOS = { "adagas-enferrujadas": "comum", "adagas-primeiro-portao": "raro", "lamina-rubra": "epico", "espada-cacador": "epico",
  "adaga-rei-silencioso": "lendario", "lamina-monarca": "mitico", "foice-lua": "lendario", "capa-viajante": "comum", "capuz-vigia": "raro",
  "manto-noite": "epico", "manto-carmesim": "lendario", "anel-cobre": "comum", "colar-sobrevivente": "raro", "anel-impulso": "raro",
  "brinco-vontade": "epico", "selo-monarca": "lendario" };
export function migrarArsenal() {
  if (S.arsenalV) return null;
  S.arsenalV = 1;
  const velhos = inventario().filter(i => PROVISORIOS[i.base]);
  const ouro = velhos.reduce((n, i) => n + RAR[PROVISORIOS[i.base]].ouro, 0);
  S.itens = inventario().filter(i => itemBase(i.base));
  const eq = {};
  for (const [slot, id] of Object.entries(equipados())) { const b = itemBase(id); if (b && b.slot === slot && possui(id)) eq[slot] = id; }
  S.equip = eq;
  const manto = registroItem("manto-necromante");
  if (manto) { manto.rank ??= "D"; S.hp ??= 0; if (!eq.manto) eq.manto = "manto-necromante"; }
  const ev = ouro ? grant(0, ouro, `Artefatos: ${velhos.length} ${velhos.length > 1 ? "itens provisórios viraram" : "item provisório virou"} Ouro`) : null;
  return { velhos: velhos.length, ouro, ev };
}

// ---- a energia da classe: HP, Vínculo, Sigilo, Firmeza ou Mana (S.hp) ---------------------------------
// +1 por missão, por Dungeon vencida e nas faixas de atividades do dia (+1 em 250, +1 em 500, +2 acima de 700 kcal); uma falta tira 25.
// Com 100 HP dá para trocar por um dia de folga: só no próprio dia, antes de cumprir a missão, nunca para apagar
// uma falta. Guarda no máximo 100 (uma folga por vez).
export const HP = { max: 100, folga: 100, missao: 1, portao: 1 };
export const temHp = () => typeof S.hp === "number";
export function mudarHp(n) {
  if (!temHp() || !n) return 0;
  const a = S.hp; S.hp = Math.max(0, Math.min(HP.max, a + n));
  return S.hp - a;
}
export const eventoHp = (n, motivo) => { const hp = mudarHp(n); return hp ? { xp: 0, gold: 0, motivo, hp } : null; };
export function podeFolga(date = today()) {
  if (!temHp()) return { ok: false, motivo: "O dia de folga vem com o item da classe, no rank D." };
  if (S.hp < HP.folga) return { ok: false, motivo: `Faltam ${HP.folga - S.hp} de ${energia()} para um dia de folga.` };
  if (isRestDay(date)) return { ok: false, motivo: "Hoje já é dia de descanso." };
  if (S.days[date]?.workout?.done) return { ok: false, motivo: "A missão de hoje já foi cumprida." };
  return { ok: true };
}
export function usarFolga() {
  if (!podeFolga().ok) return null;
  S.hp -= HP.folga;
  (S.folgas ||= []).push(today());
  return { ...grant(0, 0, `${K().energia.folga}: sem missão e sem penalidade hoje`), hp: -HP.folga };
}

// ---- bônus somados -----------------------------------------------------------------------
// Coleção: cada Soldado +1 Ouro por missão, cada Cavaleiro +3 (até +40); cada Elite +1% de sorte no baú (até +10%).
// Equipamento: Ouro e XP em %, extração em pontos. Nada disso alivia penalidade.
export const TETO = { ouroSombras: 40, sorteSombras: 10, sorte: 25 };
export function bonus() {
  const ef = { ouroPct: 0, xpPct: 0, extracao: 0 };
  for (const id of Object.values(equipados())) {
    const b = itemBase(id); if (!b) continue;
    if (b.slot === "arma") ef.ouroPct += PODER.pct[b.rar];
    if (b.slot === "anel") ef.xpPct += PODER.pct[b.rar];
    if (b.slot === "livro") ef.extracao += PODER.ext[b.rar];
  }
  const sombras = desperto() ? S.sombras || [] : [];
  const n = g => sombras.filter(s => s.grau === g).length;
  const ouroSombras = Math.min(TETO.ouroSombras, n("soldado") + 3 * n("cavaleiro"));
  const sorteSombras = Math.min(TETO.sorteSombras, n("elite"));
  return { ...ef, ouroSombras, sorteSombras, sorteTotal: Math.min(TETO.sorte, sorteSombras) };
}
// Linhas de bônus do equipamento sobre um ganho (XP e Ouro base)
export function bonusEquip(xp, ouro, onde, date = today()) {
  const b = bonus(), eq = equipados(), ev = [];
  const x = xp > 0 && b.xpPct ? Math.max(1, Math.round(xp * b.xpPct / 100)) : 0;
  const o = ouro > 0 && b.ouroPct ? Math.max(1, Math.round(ouro * b.ouroPct / 100)) : 0;
  if (x) ev.push(grant(x, 0, `${itemBase(eq.anel).nome}: +${b.xpPct}% de XP ${onde}`, date));
  if (o) ev.push(grant(0, o, `${itemBase(eq.arma).nome}: +${b.ouroPct}% de Ouro ${onde}`, date));
  return ev;
}

// ---- Baú do Sistema ----------------------------------------------------------------------
// Chances base: Comum 70% · Raro 22% · Épico 7% · Lendário 1%. "sorte" (pontos %) tira do Comum e dá 60/30/10
// para Raro/Épico/Lendário. "minimo" garante a raridade mínima (invocação, Portões). O baú dá Ouro (e às vezes a
// bênção do XP em dobro); itens do Salão dos Artefatos não caem do baú.
const BASE = { comum: 70, raro: 22, epico: 7, lendario: 1 };
const ORD_BAU = ["comum", "raro", "epico", "lendario"];
export function chances(sorte = 0, minimo = "comum") {
  const p = { ...BASE }, s = Math.max(0, Math.min(sorte, 60));
  const tira = Math.min(s, p.comum);
  p.comum -= tira; p.raro += tira * .6; p.epico += tira * .3; p.lendario += tira * .1;
  const m = ORD_BAU.indexOf(minimo);
  for (let i = 0; i < m; i++) { p[ORD_BAU[m]] += p[ORD_BAU[i]]; p[ORD_BAU[i]] = 0; }
  return p;
}
export function sortearRaridade(sorte = 0, minimo = "comum") {
  const p = chances(sorte, minimo);
  let r = Math.random() * 100;
  for (const k of ORD_BAU) if ((r -= p[k]) < 0) return k;
  return ORD_BAU.filter(k => p[k] > 0).pop();
}
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

// Abre um baú: sorteia e já entrega (o Ouro entra na hora; a animação só revela). A arma equipada soma a sua %.
// Devolve { raridade, premios: [texto], eventos }
// rolagens > 1: sorteia a raridade mais de uma vez e vale a melhor. bruto = o Ouro antes do multiplicador.
export function abrirBau({ sorte = 0, minimo = "comum", ouroX = 1, rolagens = 1, motivo = "Baú do Sistema" } = {}) {
  const raridade = Array.from({ length: rolagens }, () => sortearRaridade(sorte, minimo)).sort((a, b) => ORD_BAU.indexOf(b) - ORD_BAU.indexOf(a))[0];
  const premios = [], eventos = [];
  let ouro = 0;
  if (raridade === "comum") ouro = rnd(10, 40);
  else if (raridade === "raro") {
    if (Math.random() < .3) { (S.buffs ||= {}).xpDobro = true; premios.push("Bênção: XP em dobro na próxima missão"); ouro = 30; }
    else ouro = rnd(60, 100);
  } else if (raridade === "epico") ouro = rnd(150, 250);
  else ouro = rnd(350, 500);
  const bruto = ouro;
  ouro = Math.round(ouro * ouroX);
  eventos.push(grant(0, ouro, `${motivo} (${RAR[raridade].nome})`));
  premios.unshift(`+${ouro} Ouro`);
  const extra = bonusEquip(0, ouro, "no baú");
  if (extra.length) { eventos.push(...extra); premios.push(`+${extra[0].gold} Ouro da arma`); }
  return { raridade, premios, eventos, bruto, ouro };
}
