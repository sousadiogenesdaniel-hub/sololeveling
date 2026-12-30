// Salão dos Artefatos: a coleção de itens da classe (armas, itens de chance, itens de XP e o item da classe).
// Itens não obtidos aparecem como silhueta "???" com a raridade; tocar num obtido abre a ficha, e tocar no desenho
// da ficha toca a animação e o som dele. Aqui também ficam a energia da classe e o dia de folga.
import { momento } from "../momentos.js";
import { views, actions, refresh } from "../core.js";
import { S, save } from "../store.js";
import { esc, fmt, fmtDate, today, $ } from "../util.js";
import { header, panel, toast, modal, confirmBox, showEvents } from "../ui.js";
import { playItem, RANK_COLORS } from "../fx.js";
import { cenaFx } from "../fx-classe.js";
import { arteItem } from "../arte-itens.js";
import { RAR, slotNome, itensAtuais, itemBase, possui, registroItem, equipados, equipar, efeitoTxt, ondeCai, temHp, HP, podeFolga, usarFolga, arsenalFinal } from "../premios.js";
import { K, desperto, itemClasse, formaAtual, nomeForma, temFormas, RANKS_REG } from "../classes.js";
import { numeroVivo } from "../conquistas.js";
import { arteDoItem } from "./recompensas-ui.js";
import { NOMEADOS, nomeados, NOM } from "../portoes.js";
import { botaoCompartilhar } from "../cartao.js";

// O número gravado no escudo do Tanque: tudo o que ele já levantou, correu ou repetiu
const vivoTxt = () => { if (!K().item.numeroVivo) return ""; const n = numeroVivo(); return `Gravado hoje: ${fmt(n.v, n.dec)} ${n.un}`; };
// HP, Vínculo, Sigilo, Firmeza ou Mana: o mesmo motor, com o nome e a folga da classe
function energiaPanel() {
  if (!temHp()) return "";
  const pf = podeFolga(), hoje = (S.folgas || []).includes(today()), e = K().energia, n = (S.folgas || []).length;
  return panel(e.nome, `<div class="row between"><b class="hpv num" style="font-size:1.4rem">${S.hp} / ${HP.max}</b>
      <span class="small muted">${n} folga${n === 1 ? "" : "s"} usada${n === 1 ? "" : "s"}</span></div>
    <div class="enbar" style="margin:8px 0"><i style="width:${S.hp / HP.max * 100}%"></i></div>
    <p class="small muted" style="margin:0">+1 por missão cumprida e por Dungeon vencida; nas atividades do dia, +1 em 250 kcal, +1 em 500 e +2 acima de 700. Uma falta tira 25.
      Com ${HP.folga}, dá para usar <b>${e.folga}</b>: ${K().id === "ranger" ? e.folgaTxt : e.folgaTxt[0].toLowerCase() + e.folgaTxt.slice(1)} Só no próprio dia e antes de cumprir a missão.</p>
    ${pf.ok ? `<button class="btn primary block" style="margin-top:10px" data-act="usarFolga">${e.folga} hoje (−${HP.folga} ${e.nome})</button>`
      : hoje ? `<p class="ok small" style="margin-bottom:0">${e.folga}: hoje é o seu dia de folga.</p>` : ""}`);
}

// O item da classe em destaque: a forma de hoje, a história e as formas que ainda vêm ("???")
function classePanel() {
  const it = itemClasse(); if (!it || !desperto() || !temFormas()) return "";
  const f = formaAtual(), F = K().item.formas, iF = RANKS_REG.indexOf(f), vivo = vivoTxt();
  return panel(K().item.nome, `<button type="button" class="ic-card" data-act="fichaItem" data-id="${it.id}" style="--r:${it.cor}">${arteDoItem(it, 128)}
      <span class="grow"><b class="mid" style="color:${it.cor}">${esc(F[f].nome)}</b><span class="small">${F[f].desc}</span>${vivo ? `<span class="ic-vivo">${vivo}</span>` : ""}</span></button>
    <div class="ic-formas">${RANKS_REG.map((r, i) => `<span class="${i === iF ? "atual" : ""}">${arteItem({ ...it, forma: r }, { tam: 48, bloq: i > iF })}<small>${i <= iF ? `${r} · ${esc(F[r].nome)}` : "???"}</small></span>`).join("")}</div>`);
}

function resumo() {
  const eq = equipados(), its = itensAtuais(), n = its.filter(i => possui(i.id)).length, m = arsenalFinal(), c = K();
  return panel("Salão dos Artefatos", `<p style="margin-top:0">${desperto()
      ? `<b class="glow">${n}</b> de ${its.length} itens. Cada um tem história, poder e animação própria.`
      : `Os itens são da classe: o Salão dos Artefatos abre quando você virar ${c.nome}, no rank D. Até lá, tudo fica em silhueta.`}</p>
    <ul class="list small">${["arma", "livro", "anel", "manto"].map(k => { const b = eq[k] && itemBase(eq[k]);
      return `<li><span class="muted" style="width:6em">${slotNome(k)}</span><span class="grow">${b ? `<b style="color:${RAR[b.rar].cor}">${esc(b.dado === "classe" ? nomeForma() : b.nome)}</b><br><span class="muted">${efeitoTxt(b)}</span>` : `<span class="muted">vazio</span>`}</span></li>`; }).join("")}</ul>
    <p class="small muted" style="margin-bottom:0">Caem das Dungeons (nunca repetido); os Lendários, só das Dungeons do Inferno e do Trono.
      ${c.t.final} exige ${c.t.finalExige}: você tem <b>${m.livros}/${m.total} ${c.slotsPl.livro}</b>.</p>`);
}

function grade() {
  const its = itensAtuais();
  return RANKS_REG.map(r => {
    const lista = its.filter(i => i.rank === r);
    return `<div class="ars-rank"><span class="lt" style="color:${RANK_COLORS[r]}"><b>${r}</b></span>Rank ${r}<small>${lista.filter(i => possui(i.id)).length}/${lista.length}</small></div>
      <div class="ars-grade">${lista.map(it => {
        const tem = possui(it.id), R = RAR[it.rar], eq = Object.values(equipados()).includes(it.id);
        return `<button type="button" class="ars-item ${tem ? "" : "bloq"} ${eq ? "equip" : ""} ${tem && it.reliquia ? "reliquia" : ""}" style="--r:${R.cor}" ${tem ? `data-act="fichaItem" data-id="${it.id}"` : 'aria-disabled="true"'}>
          ${eq ? `<span class="eq">EQUIPADO</span>` : ""}${tem ? arteDoItem(it, 84) : arteItem(it, { tam: 84, bloq: true })}
          <span class="nm">${tem ? esc(it.nome) : "???"}</span><span class="tp">${tem ? slotNome(it.slot) + " · " : ""}${R.nome}</span></button>`;
      }).join("")}</div>`;
  }).join("");
}

function nomeadosPanel() {
  const ativos = Object.entries(NOMEADOS).filter(([k]) => nomeados()[k]);
  if (!ativos.length) return "";
  const st = { espera: "Vai abrir sem aviso", aberto: "Aberto: escolha o dia", marcado: "Dia marcado", ativo: "Em andamento", vencido: "Vencido", esgotado: "Chances esgotadas" };
  return panel("Dungeons nomeadas", `<ul class="list small">${ativos.map(([k, N]) => { const g = nomeados()[k];
    return `<li><span class="grow"><b style="color:${N.cor}">${N.nome}</b><br><span class="muted">${st[g.status]}${g.status === "marcado" ? ` · ${fmtDate(g.dia)}` : ""}
      ${g.status !== "vencido" ? ` · chance ${Math.min(g.usadas + 1, NOM.chances)} de ${NOM.chances} no rank ${g.fase}` : ""}</span></span>
      <a class="btn sm" href="#/portao">Ver</a></li>`; }).join("")}</ul>`);
}

views.arsenal = () => `${header()}<div class="stack">${classePanel()}${resumo()}${energiaPanel()}${nomeadosPanel()}${panel("Coleção", grade())}</div>`;

// ---- ficha do item ---------------------------------------------------------------------------
actions.fichaItem = ({ id }) => {
  const it = itemBase(id), reg = registroItem(id); if (!it || !reg) return;
  const R = RAR[it.rar], eq = equipados()[it.slot] === id, slot = slotNome(it.slot), cl = it.dado === "classe" && temFormas(), vivo = cl ? vivoTxt() : "";
  const nome = cl ? (K().id === "ranger" ? `Ezer, ${nomeForma().toLowerCase()}` : nomeForma()) : it.nome;
  const vistas = cl ? (S.cenas?.[K().id] || []) : [];
  const o = modal(`<div class="ars-ficha" style="--r:${R.cor}">
    <div class="row between"><span class="raro-chip" style="color:${R.cor}">${R.nome}</span>${it.reliquia ? `<span class="raro-chip" style="color:#ffe08a">Relíquia</span>` : ""}<button class="btn sm ghost" data-close>Fechar</button></div>
    <div class="ars-palco" id="ars-palco" role="button" tabindex="0" aria-label="Tocar a animação" style="--c:${it.cor}">${arteDoItem(it, 220)}</div>
    <p class="center small muted" style="margin:0">Toque no desenho</p>
    <h3>${esc(nome)}</h3><p class="center small muted" style="margin:2px 0 0;letter-spacing:.12em;text-transform:uppercase">${slot} · rank ${cl ? formaAtual() : it.rank}</p>
    ${vivo ? `<p class="center ic-vivo">${vivo}</p>` : ""}
    <dl><div><dt>Poder</dt><dd>${cl ? `Guarda ${K().energia.f ? "a" : "o"} ${K().energia.nome}: com ${HP.folga}, ${K().energia.folga}` : efeitoTxt(it)}</dd></div>
      ${cl ? `<div><dt>Forma de hoje</dt><dd>${K().item.formas[formaAtual()].desc}</dd></div>` : ""}
      <div><dt>Onde cai</dt><dd>${ondeCai(it)}</dd></div>
      <div><dt>Quando você conseguiu</dt><dd>${esc(reg.motivo || "—")} em ${fmtDate(reg.d)}${reg.nivel ? `, no nível ${reg.nivel}` : ""}${reg.rank ? `, rank ${reg.rank}` : ""}.</dd></div>
      <div><dt>História</dt><dd class="hist">${esc(it.hist)}</dd></div></dl>
    ${vistas.length || (cl && K().cenaClasse) ? `<div class="row" style="flex-wrap:wrap;gap:6px;margin-top:10px"><span class="small muted">Rever a cena:</span>${K().cenaClasse ? `<button class="btn sm" data-act="reverCena" data-r="D">D</button>` : ""}${vistas.map(r => `<button class="btn sm" data-act="reverCena" data-r="${r}">${r}</button>`).join("")}</div>` : ""}
    ${eq ? `<p class="center ok small" style="margin:12px 0 0">Equipado</p>` : `<button class="btn primary block" style="margin-top:12px" data-act="equiparItem" data-id="${id}">Equipar (${slot.toLowerCase()})</button>`}
    ${botaoCompartilhar("item", { nome, rar: it.rar, tipo: slot, arte: arteDoItem(it, 400) }, "Compartilhar")}</div>`);
  const palco = $("#ars-palco", o);
  palco.onclick = () => tocar(it, palco);
  palco.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tocar(it, palco); } };
};

function tocar(it, palco) {
  const svg = palco.querySelector("svg"), cls = "toca-" + it.slot, lend = it.rar === "lendario";
  svg.classList.remove(cls, "toca-lendario"); void svg.getBoundingClientRect(); svg.classList.add(cls); if (lend) svg.classList.add("toca-lendario");
  palco.querySelectorAll(".ars-fx").forEach(n => n.remove());
  const c = document.createElement("div"); c.className = "ars-fx"; c.style.setProperty("--c", it.cor);
  if (it.slot === "arma") c.innerHTML = `<svg viewBox="0 0 100 100" style="width:100%;height:100%;overflow:visible"><path class="ars-corte" d="M14 70C30 30 62 18 90 26" stroke="${it.cor}" style="filter:drop-shadow(0 0 4px ${it.cor})"/></svg>`;
  if (it.slot === "anel") c.innerHTML = `<span class="ars-onda"></span><span class="ars-onda" style="animation-delay:.25s"></span>`;
  if (it.slot === "livro") c.innerHTML = Array.from({ length: 9 }, (_, i) => `<span class="ars-faisca" style="left:${22 + i * 7}%;top:${42 + (i % 3) * 8}%;animation-delay:${(i % 4) * .12}s"></span>`).join("");
  if (it.slot === "manto") c.innerHTML = `<span class="ars-fumaca" style="left:8%"></span><span class="ars-fumaca" style="left:33%;animation-delay:.15s"></span><span class="ars-fumaca" style="left:58%;animation-delay:.3s"></span>`;
  palco.append(c);
  if (lend) { const f = document.createElement("div"); f.className = "ars-clarao"; document.body.append(f); setTimeout(() => f.remove(), 1000); }
  playItem(it, itensAtuais().indexOf(it));
  navigator.vibrate?.(lend ? [60, 40, 160] : 40);
  setTimeout(() => c.remove(), 1600);
}

actions.equiparItem = ({ id }) => {
  equipar(id); save(); refresh();
  const it = itemBase(id); toast(`${it.nome} equipado: ${efeitoTxt(it)}.`, 3500);
  actions.fichaItem({ id });
};

actions.reverCena = async ({ r }) => { document.querySelector(".overlay")?.remove(); await cenaFx(r === "D" ? K().cenaClasse : K().cenas[r], { repetida: true }); };

actions.usarFolga = async () => {
  const e = K().energia;
  if (!await confirmBox(e.folga, `${e.folgaTxt} Gasta ${HP.folga} de ${e.nome}.`, "Usar a folga")) return;
  const ev = usarFolga(); if (!ev) return toast(podeFolga().motivo);
  save(); refresh();
  showEvents(e.folga, [ev], `${momento("folga")}<p class="small muted">${e.folgaFim}</p>`);
};
