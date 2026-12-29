// O Registro das 100 peças, do jeito de cada classe: a grade por rank (Necromante e Ranger), o Quadro de operações
// (Assassino), a Linha (Tanque) e a Torre em corte (Mago). As que faltam aparecem como silhueta.
import { esc } from "../util.js";
import { panel } from "../ui.js";
import { levelInfo, RANK_ORDER } from "../game.js";
import { arteCol } from "../arte-colecao.js";
import { cenario } from "../arte/cenarios.js";
import { RANK_COLORS } from "../fx.js";
import { K, grauDe, RANKS_REG } from "../classes.js";
import { catalogo, catBase, sombras, nomeSombra, nivelSombra, corDe } from "../colecao.js";

export const nPeca = c => "#" + String(c.n).padStart(3, "0");
export const comCatalogo = s => ({ ...catBase(s.cat), ...s }); // junta o detalhe e o rank de nascimento, para a arte
const TAM = { necromante: 54, ranger: 58, assassino: 58, tanque: 50, mago: 54 };

function peca(c, s, tam) {
  if (!s) return `<div class="reg-item bloq"><span class="num">${nPeca(c)}</span>${arteCol(c.cmd ? { cmd: c.cmd } : { grau: c.grau }, { tam, bloqueado: true })}<span class="nm">???</span><span class="nv">${grauDe(c.grau).curto || grauDe(c.grau).nome}</span></div>`;
  const nv = nivelSombra(s), g = grauDe(s.grau);
  return `<button type="button" class="reg-item g-${s.grau}" data-act="fichaSombra" data-id="${s.id}" style="--r:${corDe(s)}">
    <span class="num">${nPeca(c)}</span>${arteCol(comCatalogo(s), { tam })}<span class="nm">${esc(K().nomeComGrau ? s.nome : nomeSombra(s))}</span>
    ${K().id === "assassino" && !s.cmd ? `<span class="disf">${esc(c.detalhe || "")}</span>` : ""}<span class="nv">${s.cmd ? g.nome : `${g.curto || g.nome} · Nv ${nv}`}</span></button>`;
}
// fio ciano ligando as fotos de uma fileira do quadro
const fios = `<svg class="qd-fios" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M4 12L38 30L70 10L96 34M8 58L40 44L74 62L94 48M10 92L44 74L68 94L92 80M38 30L40 44M70 10L74 62M44 74L40 44" vector-effect="non-scaling-stroke"/></svg>`;

export function registroPanel() {
  const c = K(), minhas = new Map(sombras().map(s => [s.cat, s])), meu = RANK_ORDER.indexOf(levelInfo().rank), tam = TAM[c.id];
  const ordem = c.id === "mago" ? [...RANKS_REG].reverse() : RANKS_REG; // a Torre é vista de cima para baixo
  const blocos = ordem.map(r => {
    const l = catalogo().filter(x => x.rank === r), tenho = l.filter(x => minhas.has(x.id)).length, fechado = RANK_ORDER.indexOf(r) > meu, cheio = tenho === l.length;
    const terra = c.t.terras?.[r];
    const cab = `<span class="lt" style="color:${RANK_COLORS[r]}"><b>${r}</b></span>${terra ? esc(terra) : `Rank ${r}`}<small>${tenho}/${l.length}${fechado ? ` · libera no rank ${r}` : cheio ? " · completo" : ""}</small>`;
    const grade = `<div class="reg-grade">${c.id === "assassino" ? fios : ""}${l.map(x => peca(x, minhas.get(x.id), tam)).join("")}</div>`;
    const corpo = c.id === "necromante" ? grade
      : c.id === "tanque" ? linhaDe(l, minhas)
      : `<div class="reg-lugar${cheio ? " aceso" : ""}">${cenario(c.id, r)}${grade}</div>`;
    return fechado ? `<details class="reg-det"><summary class="ars-rank">${cab}</summary>${corpo}</details>` : `<div class="ars-rank">${cab}</div>${corpo}`;
  }).join("");
  return panel(c.t.registro, `<p class="small muted" style="margin-top:0">${c.t.registroTxt}</p><div class="registro rg-${c.id}">${blocos}</div>`, "", `<span class="chip">${minhas.size}/100</span>`);
}

// A Linha: os escudos lado a lado, em fileiras; quem falta é um buraco na muralha
function linhaDe(l, minhas) {
  return `<div class="ln-parede">${l.map((x, i) => { const s = minhas.get(x.id);
    return s ? `<button type="button" class="ln-escudo g-${s.grau}" data-act="fichaSombra" data-id="${s.id}" style="--r:${corDe(s)};--i:${i}" aria-label="${esc(nomeSombra(s))}, ${esc(x.detalhe || grauDe(s.grau).nome)}">${arteCol(comCatalogo(s), { tam: 46 })}<span>${esc(s.nome)}</span></button>`
      : `<div class="ln-buraco" style="--i:${i}" title="${nPeca(x)}"><i>???</i></div>`; }).join("")}</div>`;
}
