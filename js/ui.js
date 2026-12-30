// Componentes de interface: modal, notificação do Sistema, toast, cabeçalho.
import { $, esc, fmt } from "./util.js";
import { S } from "./store.js";
import { levelInfo, rankDe } from "./game.js";
import { multi, ativas, trackById } from "./tracks.js";
import { tituloAtual, corRar } from "./conquistas.js";
import { celebrate, RANK_COLORS } from "./fx.js";
import { K, classeAtual } from "./classes.js";

export function toast(msg, ms = 2600) {
  let t = $("#toast"); if (t) t.remove();
  t = document.createElement("div"); t.id = "toast"; t.textContent = msg; t.setAttribute("role", "status");
  document.body.append(t);
  setTimeout(() => t.remove(), ms);
}

// Fecha o modal aberto. onEnd (de quem esperava por ele) é avisado mesmo quando outro modal toma o lugar.
export function closeModal() { const o = $(".overlay"); if (o) { o.remove(); o._fim?.(); } }

// Abre um modal com HTML. Fecha ao clicar fora ou em [data-close].
// onClose: o usuário fechou. onEnd: o modal sumiu por qualquer motivo (para encadear telas com await).
export function modal(html, { sys = false, onClose, onEnd } = {}) {
  closeModal();
  const o = document.createElement("div");
  o.className = "overlay";
  o.innerHTML = `<div class="panel ${sys ? "sysmsg" : ""}" role="dialog" aria-modal="true">${html}</div>`;
  o._fim = onEnd;
  o.addEventListener("click", e => {
    if (e.target === o || e.target.closest("[data-close]")) { o.remove(); onClose?.(); onEnd?.(); }
  });
  document.body.append(o);
  return o;
}

// Janela no estilo "notificação do Sistema"
export function sysMessage(titulo, corpoHtml, { botao = "Entendido", onClose, onEnd } = {}) {
  return modal(`
    <div class="ptitle"><span class="bang">!</span><h2>${esc(titulo)}</h2></div>
    <div class="stack center">${corpoHtml}</div>
    <button class="btn primary block" data-close style="margin-top:14px">${esc(botao)}</button>`, { sys: true, onClose, onEnd });
}
// Como sysMessage, mas devolve uma Promise que resolve quando a janela fecha
export const aviso = (titulo, corpoHtml, opts = {}) => new Promise(res => sysMessage(titulo, corpoHtml, { ...opts, onEnd: res }));

export function confirmBox(titulo, texto, sim = "Confirmar") {
  return new Promise(resolve => {
    const o = modal(`
      <div class="ptitle"><h2>${esc(titulo)}</h2></div>
      <p>${esc(texto)}</p>
      <div class="row"><button class="btn ghost grow" data-close>Cancelar</button>
      <button class="btn primary grow" id="cf-yes">${esc(sim)}</button></div>`, { onClose: () => resolve(false) });
    $("#cf-yes", o).onclick = () => { o.remove(); resolve(true); };
  });
}

// Mostra os eventos de XP/Ouro (vindos de game.grant) como notificação
export function showEvents(titulo, events, extra = "") {
  if (!events.length) return Promise.resolve();
  const linhas = events.map(e => {
    const parts = [];
    if (e.xp) parts.push(`<b class="${e.xp > 0 ? "ok" : "bad"}">${e.xp > 0 ? "+" : ""}${e.xp} XP</b>`);
    if (e.gold) parts.push(`<b class="${e.gold > 0 ? "gold" : "bad"}">${e.gold > 0 ? "+" : ""}${e.gold} Ouro</b>`);
    if (e.hp) parts.push(`<b class="hpv">${e.hp > 0 ? "+" : ""}${e.hp} ${K().energia.nome}</b>`);
    return `<li><span class="grow" style="text-align:left">${esc(e.motivo)}</span><span class="num">${parts.join(" ")}</span></li>`;
  }).join("");
  const up = events.filter(e => e.levelUp).pop(), down = events.filter(e => e.levelDown).pop();
  const rUp = events.filter(e => e.rankUp).pop(), rDown = events.filter(e => e.rankDown).pop();
  const lvl = (rUp ? `<div class="rank" style="margin:14px auto 18px;border-color:${RANK_COLORS[rUp.rankUp]};color:${RANK_COLORS[rUp.rankUp]}"><span>${rUp.rankUp}</span></div><p class="mid glow">NOVO RANK: ${rUp.rankUp}</p>` : "")
    + (rDown ? `<p class="mid bad">Você caiu para o rank ${rDown.rankDown}</p>` : "")
    + (up ? `<p class="${rUp ? "" : "mid "}glow">SUBIU DE NÍVEL! Nível ${up.levelUp}</p>`
      : down ? `<p class="${rDown ? "" : "mid "}bad">Você caiu para o nível ${down.levelDown}</p>` : "");
  // comemoração antes da janela do Sistema (só para subir; cair não tem festa)
  return celebrate(events).then(() => aviso(titulo, `${lvl}<ul class="list">${linhas}</ul>${extra}`));
}

// ---- símbolos: Ouro (◆), XP (divisa dupla subindo, com uma centelha) e a energia de cada classe ----
const ico = (vb, corpo, cls, rot) => `<svg class="ico ${cls}" viewBox="${vb}" role="img" aria-label="${rot}">${corpo}</svg>`;
export const xpIco = () => ico("0 0 24 24", `<path d="M12 10.8 22 19v5l-10-8.2L2 24v-5z"/><path d="M12 0c.7 3.3 1.7 4.3 5 5-3.3.7-4.3 1.7-5 5-.7-3.3-1.7-4.3-5-5 3.3-.7 4.3-1.7 5-5z"/>`, "ico-xp", "XP");
export const ouroIco = () => `<span class="ico-ouro" role="img" aria-label="Ouro">◆</span>`;
const ENERGIA = {
  necromante: `<path d="M12 21 3.6 12.7a5.3 5.3 0 0 1 0-7.5 5.2 5.2 0 0 1 7.4 0l1 1 1-1a5.2 5.2 0 0 1 7.4 0 5.3 5.3 0 0 1 0 7.5z"/>`, // coração
  ranger: `<path d="M12 11.5c3 0 6 3.2 6 6 0 2.2-1.7 3-3.2 3-1.2 0-1.8-.5-2.8-.5s-1.6.5-2.8.5c-1.5 0-3.2-.8-3.2-3 0-2.8 3-6 6-6z"/><ellipse cx="4.6" cy="11.2" rx="2" ry="2.7" transform="rotate(-25 4.6 11.2)"/><ellipse cx="9" cy="6.3" rx="2.1" ry="3" transform="rotate(-8 9 6.3)"/><ellipse cx="15" cy="6.3" rx="2.1" ry="3" transform="rotate(8 15 6.3)"/><ellipse cx="19.4" cy="11.2" rx="2" ry="2.7" transform="rotate(25 19.4 11.2)"/>`, // pata
  assassino: `<path transform="rotate(45 12 12)" d="M12-1 14.4 3v11H9.6V3zM6 14.8h12v2.6h-4.6v3.8l1 1.4L12 25l-2.4-2.4 1-1.4v-3.8H6z"/>`, // punhal
  tanque: `<path d="M12 2 4 4.8V11c0 5.2 3.3 9 8 11 4.7-2 8-5.8 8-11V4.8zM11 6.5h2v4h3.8v2H13v5.3h-2v-5.3H7.2v-2H11z" fill-rule="evenodd"/>`, // escudo
  mago: `<path d="M12 1.5 18.5 9 12 22.5 5.5 9zM12 5 8.3 9.3h7.4z" fill-rule="evenodd"/>`, // cristal
};
export const energiaIco = () => ico("0 0 24 24", ENERGIA[classeAtual()?.id] || ENERGIA.necromante, "ico-en", K().energia.nome);

// Topo de todas as telas. No Início ({ grande: true }) ele é maior: o título em destaque, a energia da classe (do rank D
// em diante) ao lado do Ouro, e o losango do rank abre o resumo do jogador.
export function header({ grande = false } = {}) {
  const li = levelInfo(), g = S.game, tit = tituloAtual();
  // com 2+ trilhas: o rank de cada uma em selos pequenos (o grande é o melhor)
  const selos = multi() ? ` · ${ativas().map(id => `<span title="${esc(trackById(id).nome)}: rank ${rankDe(id)}">${trackById(id).icone}<b>${rankDe(id)}</b></span>`).join(" ")}` : "";
  const barra = `<div class="xpbar" role="progressbar" aria-label="XP do nível" aria-valuenow="${Math.round(li.pct)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${li.pct}%"></i></div>`;
  if (grande) return `<header class="topbar tb-g">
    <button type="button" class="rank" data-act="resumoPlayer" aria-label="Rank ${li.rank}: ver o resumo do jogador"><span>${li.rank}</span></button>
    <div class="tb-id">
      <h1>${esc(S.profile?.nome || "Jogador")}</h1>
      ${tit ? `<a href="#/titulos" class="tb-tit" style="--tc:${corRar(tit.rar)}">${esc(tit.nome)}</a>` : ""}
    </div>
    <div class="tb-saldo"><span class="gold num" title="Ouro">${ouroIco()} ${fmt(g.gold)}</span>
      ${typeof S.hp === "number" ? `<a href="#/arsenal" class="hpv num" title="${K().energia.nome}">${energiaIco()} ${S.hp}</a>` : ""}</div>
    <div class="tb-nv"><div class="row between small muted"><span>Nível <b class="glow">${li.level}</b>${selos}</span><span class="num">${fmt(li.into)} / ${fmt(li.need)} XP</span></div>${barra}</div></header>`;
  return `<header class="topbar">
    <div class="rank" title="Rank ${li.rank}"><span>${li.rank}</span></div>
    <div class="grow">
      <div class="row between"><h1>${esc(S.profile?.nome || "Jogador")}</h1><span class="gold num" title="Ouro">◆ ${fmt(g.gold)}</span></div>
      ${tit ? `<a href="#/titulos" class="titulo-tag" style="color:${corRar(tit.rar)};text-decoration:none;display:block">${esc(tit.nome)}</a>` : ""}
      <div class="row between small muted"><span>Nível <b class="glow">${li.level}</b>${selos}</span><span class="num">${fmt(li.into)} / ${fmt(li.need)} XP</span></div>
      ${barra}
    </div></header>`;
}

export const panel = (titulo, body, cls = "", right = "") =>
  `<section class="panel ${cls}"><div class="ptitle"><h2>${esc(titulo)}</h2>${right}</div>${body}</section>`;
