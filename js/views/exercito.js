// Tela do Exército: a coleção da classe (sombras, feras, Fedayeen, irmãos de armas ou golens), o poder da semana e os
// chefes. Os nomes e os textos vêm de js/classes/. O equipamento fica no Arsenal.
import { views, actions, refresh } from "../core.js";
import { S, save } from "../store.js";
import { esc, fmt, fmtDate, addDays, today, $ } from "../util.js";
import { header, panel, toast, confirmBox, aviso, modal, showEvents } from "../ui.js";
import { extracaoFx, falhaFx, soundOn, audio, tone } from "../fx.js";
import { gestoFx, poderFx, cenaFx } from "../fx-classe.js";
import { weekStart, levelInfo, isObligated } from "../game.js";
import { bonus, arsenalFinal, HP } from "../premios.js";
import { K, desperto, classeAtual, chefeDe, grauDe, formaAtual, nomeForma, itemClasse, poderEquipado, RANKS_REG } from "../classes.js";
import { precisaDespertar, sombras, corpos, corDe, nomeSombra, nivelSombra, poderSombra, poderTotal, levantar, chanceExtracao, invocar, podeInvocar,
  invocacaoHoje, poderesHoje, statusMarechal, podeInvocarTodos, catBase, destinoCorpo, preverAlvos, NIVEL, EVOLUI, podeDevolver, devolverCinza, usosPoder,
  podeTrocarChefe, trocarChefe, comandantesSeus, missaoFeita, recadoDoDia } from "../colecao.js";
import { escolhasAbertas, trocarEscolha } from "../recompensas.js";
import { checarConquistas } from "../conquistas.js";
import { trackById } from "../tracks.js";
import { arteCol } from "../arte-colecao.js";
import { cenaEzer, pegadaForma, LUGAR } from "../arte/ezer.js";
import { registroPanel, comCatalogo, nPeca } from "./registros.js";
import { mostrarTitulos, escolhaDeClasse, mudancaDeClasse, listaClasses, mostrarCrescimento } from "./recompensas-ui.js";
import { botaoCompartilhar } from "../cartao.js";

const pct = v => `${Math.round(v * 100)}%`, maiuscula = s => s[0].toUpperCase() + s.slice(1);
const compartilhar = (s, rotulo = "Compartilhar") => botaoCompartilhar("sombra", { nome: nomeSombra(s), grau: grauDe(s.grau).nome, cor: corDe(s), arte: arteCol(comCatalogo(s), { tam: 200 }) }, rotulo);

// ---- antes do rank D: Aprendiz -----------------------------------------------------------------------
function aprendizPanel() {
  const c = classeAtual(), n = corpos().length;
  if (!c) return `${panel("Exército", `<p style="margin-top:0">Escolha a sua classe para começar. Você entra como <b>Aprendiz</b>; ao vencer o chefe do rank <b>D</b>, ela abre de verdade.</p>
    <button class="btn primary block" data-act="abrirClasse">Escolher a classe</button>`)}${panel("As classes", listaClasses())}`;
  return `${panel(maiuscula(c.exercito), `<div class="row" style="align-items:flex-start">${arteCol({ cmd: "D" }, { tam: 96, bloqueado: true })}
    <div class="grow"><p style="margin-top:0">Você é <b>Aprendiz de ${c.nome}</b>. Vença a Dungeon de Rank D, <b>${esc(chefeDe("D").dungeon)}</b>, e a classe abre de verdade: ${c.exercitoArt === "os" ? "os" : c.exercitoArt} <b>${c.exercito}</b>, o Arsenal e o poder da semana.</p>
    <p class="small">Os seus feitos já valem: <b class="glow">${c.t.guardado(n)}</b> esperando por você.</p></div></div>
    ${precisaDespertar() ? `<button class="btn primary block" data-act="abrirDespertar">Fazer a mudança de classe</button>` : `<button class="btn block" data-act="abrirClasse">Trocar de classe (só até o rank D)</button>`}
    <p class="small muted" style="margin-bottom:0">${c.t.linhaCombustivel}</p>`)}`;
}

// ---- no topo: o que a classe tem de mais seu ----------------------------------------------------------
const faltouEm = d => isObligated(d) && !!S.days[d]?.closed && !S.days[d]?.workout?.done;
const FORMAS = () => { const i = RANKS_REG.indexOf(formaAtual()); return RANKS_REG.map((r, k) => ({ r, k, tem: k <= i, atual: k === i })); };
function ezerCard() {
  const f = formaAtual(), v = S.hp || 0, hoje = today(), folga = (S.folgas || []).includes(hoje);
  const faltou = !folga && faltouEm(addDays(hoje, -1));
  const onde = LUGAR(v), fala = folga ? "Hoje ele carrega você." : faltou ? "Você faltou ontem. Ele está na beira da mata, olhando de longe." : { mata: "Ele fica na beira da mata, desconfiado.", fogueira: "Ele senta perto da fogueira, do outro lado.", deitado: "Ele deita ao seu lado.", pe: "Ele fica de pé junto de você, pronto para correr." }[onde];
  const arr = S.equip?.anel;
  return `<section class="panel ezer-card"><button type="button" class="ezer-palco" data-act="tocarEzer" aria-label="Fazer carinho em Ezer">${cenaEzer({ forma: f, vinculo: v, arreio: arr, humor: folga ? "folga" : faltou ? "falta" : null })}</button>
    <div class="ezer-info"><div class="row between"><b class="mid glow">Ezer</b><span class="small muted">${esc(nomeForma(f))}</span></div>
    <p class="small" style="margin:4px 0 8px">${fala}</p>
    <div class="row between small"><span>Vínculo</span><b class="num">${v} / ${HP.max}</b></div><div class="enbar"><i style="width:${v / HP.max * 100}%"></i></div>
    <div class="formas-fut">${FORMAS().map(({ r, k, tem, atual }) => `<span class="${atual ? "atual" : tem ? "tem" : ""}">${pegadaForma(k, 34, tem ? "var(--glow)" : "#5a6475")}<small>${tem ? r : "???"}</small></span>`).join("")}</div></div></section>`;
}
function mantoCard() {
  const f = formaAtual(), l = sombras(), n = l.length;
  return `<section class="panel manto-card"><div class="mt-forro" data-act="tocarForro" role="button" tabindex="0" aria-label="O forro do Manto: um rosto por Fedai">
      <div class="mt-aba e"></div><div class="mt-aba d"></div>
      <div class="mt-rostos">${l.slice(0, 100).map((s, i) => `<span style="--i:${i % 24}" title="${esc(s.nome)}">${rosto(s)}</span>`).join("") || `<p class="small muted">Nenhum rosto ainda. Cada Fedai recrutado empresta o seu.</p>`}</div>
      <div class="mt-meu">${rosto({ nome: S.profile?.nome || "Você" }, true)}</div></div>
    <div class="row between"><b class="glow">${esc(nomeForma(f))}</b><span class="small muted">${n} de 100 rostos</span></div>
    <div class="formas-fut">${FORMAS().map(({ r, tem, atual }) => `<span class="${atual ? "atual" : tem ? "tem" : ""}"><svg viewBox="0 0 40 46" width="30" height="34" aria-hidden="true"><path d="M20 2C28 4 33 14 36 44H4C7 14 12 4 20 2Z" fill="${tem ? "rgba(60,195,196,.18)" : "#0a0e14"}" stroke="${tem ? "var(--glow)" : "#5a6475"}" stroke-width="1.500"/><path d="M13 18C14 10 26 10 27 18C27 26 24 30 20 31C16 30 13 26 13 18Z" fill="#05090d"/></svg><small>${tem ? r : "???"}</small></span>`).join("")}</div></section>`;
}
// rosto simples do forro: varia pelo nome
function rosto(s, meu = false) {
  let h = 7; for (const ch of s.nome) h = (h * 31 + ch.charCodeAt(0)) & 0x7fffffff;
  const pele = ["#e8c4a0", "#c99a72", "#a87850", "#8a5c3c", "#f0d4b8", "#6e4830"][h % 6], cab = ["#1c1410", "#3a2418", "#6a4a2c", "#8a8a90", "#4a1c14", "#c0a060"][(h >> 3) % 6], est = (h >> 6) % 4;
  return `<svg class="rosto${meu ? " meu" : ""}" viewBox="0 0 40 44" aria-hidden="true"><path d="M20 4C30 4 33 12 32 22C31 32 26 39 20 40C14 39 9 32 8 22C7 12 10 4 20 4Z" fill="${pele}"/>
    <path d="${["M8 20C6 6 14 1 20 1C27 1 34 6 32 20C30 12 26 9 20 9C14 9 10 12 8 20Z", "M7 26C4 8 12 1 20 1C28 1 36 8 33 26C32 14 28 10 20 10C12 10 8 14 7 26Z", "M8 16C10 3 30 3 32 16C26 9 14 9 8 16Z", "M6 18C6 4 34 4 34 18L30 12H10Z"][est]}" fill="${cab}"/>
    <g class="olho"><ellipse cx="15" cy="22" rx="2.200" ry="1.500" fill="#10141a"/><ellipse cx="25" cy="22" rx="2.200" ry="1.500" fill="#10141a"/></g><path d="M16 32C18 ${33 + h % 3} 22 ${33 + h % 3} 24 32" stroke="#5a3424" stroke-width="1.300" fill="none" stroke-linecap="round"/>${(h >> 9) % 3 === 0 ? `<path d="M12 30C14 38 26 38 28 30C26 36 24 34 20 34C16 34 14 36 12 30Z" fill="${cab}"/>` : ""}</svg>`;
}
const topoClasse = () => K().id === "ranger" ? ezerCard() : K().id === "assassino" ? mantoCard() : "";

function recadoPanel() {
  const r = recadoDoDia(); if (!r) return "";
  return `<section class="panel recado rc-${K().id}"><div class="row" style="align-items:flex-start">${arteCol(comCatalogo(r.sombra), { tam: 64 })}<div class="grow"><div class="rc-tit">${r.titulo}</div><p>${esc(r.txt[0].toUpperCase() + r.txt.slice(1))}</p><div class="small muted">${esc(nomeSombra(r.sombra))}${catBase(r.sombra.cat)?.detalhe && K().id === "assassino" ? ` · ${esc(catBase(r.sombra.cat).detalhe)}` : ""}</div></div></div></section>`;
}

// ---- resumo -------------------------------------------------------------------------------------------
function exercitoPanel() {
  const ss = sombras(), b = bonus(), c = K(), t = c.t, G = c.graus;
  const cont = g => ss.filter(s => s.grau === g).length;
  return panel(maiuscula(c.exercito), `<div class="row between"><div><div class="small muted">Poder total</div><div class="big glow num">${fmt(poderTotal())}</div><div class="small">Registro: <b>${ss.filter(x => x.cat).length}/100</b></div></div>
      <div class="small" style="text-align:right">${["comandante", "cavaleiro", "elite", "soldado"].map(g => `${maiuscula(G[g].pl)}: <b>${cont(g) + (g === "comandante" ? cont("marechal") : 0)}</b>`).join("<br>")}</div></div>
    <p class="small muted" style="margin-bottom:0">Por missão: <b class="gold">+${b.ouroSombras} Ouro</b> (${t.passivos}) · sorte no baú <b>+${b.sorteSombras}%</b> (${t.sorte}).
      ${S.cinzas ? `<br>${t.fimN(S.cinzas)}` : ""} Cada ${t.peca} sobe 1 nível a cada 10 missões. ${G.soldado.nome} vira ${G.elite.nome} no nível ${EVOLUI.elite.nivel} (com você no rank ${EVOLUI.elite.rank} ou acima); ${G.elite.nome} vira ${G.cavaleiro.nome} no ${EVOLUI.cavaleiro.nivel} (rank ${EVOLUI.cavaleiro.rank} ou acima).</p>`);
}

// ---- o poder da semana ----------------------------------------------------------------------------------
const nomeCurto = k => k.curto || k.nome;
function poderPanel() {
  const meus = RANKS_REG.filter(r => sombras().some(s => s.cmd === r));
  if (!meus.length) return "";
  const a = K().ativo, inv = invocacaoHoje(), ps = poderesHoje(), usos = usosPoder(), trocar = podeTrocarChefe();
  const estado = inv ? `<div class="ok" style="margin-top:0">Hoje: ${inv.cmd === "todos" ? `<b>${esc(a.todos)}</b>` : ""}<ul class="list small">${ps.map(p => { const k = chefeDe(p.cmd); return `<li><span class="grow"><b style="color:${k.cor}">${esc(nomeCurto(k))}</b> · ${k.poder}<br><span class="muted">${p.escolha != null ? esc(k.opcoes[p.escolha].nome) : k.efeito}</span></span></li>`; }).join("")}</ul>
        ${inv.ate > today() ? `<p class="small muted" style="margin:4px 0 0">Vale até ${fmtDate(inv.ate)}.</p>` : ""}</div>`
    : !usos ? `<p class="muted" style="margin-top:0">${maiuscula(a.artigo)} ${a.nome} desta semana já foi. Volta em ${fmtDate(addDays(weekStart(), 7))}.</p>`
    : `<p style="margin-top:0">${usos > 1 ? `<b class="glow">2 guardadas.</b> ` : ""}Uma por semana: o chefe empresta o poder dele.</p>`;
  return panel(a.nome, `${estado}
    ${inv && !trocar ? "" : `<ul class="list">${meus.map(r => { const k = chefeDe(r), pode = trocar ? inv.cmd !== r : podeInvocar(r);
      return `<li><span class="grow"><b style="color:${k.cor}">${esc(k.nome)}</b> · ${k.poder}${(k.dias || 1) > 1 ? ` <span class="chip">${k.dias} dias</span>` : ""}<br><span class="small muted">${k.efeito}</span></span>
        <button class="btn sm ${pode ? "primary" : "ghost"}" data-act="${trocar ? "trocarChefe" : "invocar"}" data-r="${r}" ${pode ? "" : "disabled"}>${trocar ? "Trocar" : a.verbo}</button></li>`; }).join("")}</ul>`}
    ${trocar ? `<p class="small muted">${esc(poderEquipado("trocar").nome)}: dá para trocar o chefe 1 vez, antes da missão.</p>` : ""}
    ${podeInvocarTodos() ? `<button class="btn primary block" style="margin-top:8px" data-act="invocar" data-r="todos">${a.todos} (${esc(poderEquipado("todos").nome)})</button>` : ""}
    ${!inv && usos && meus.some(r => chefeDe(r).missao) && missaoFeita() ? `<p class="small muted" style="margin-bottom:0">Os poderes da missão valem para a missão do dia: chame antes de concluir.</p>` : ""}`);
}
// Tábua de Esmeralda: refazer a escolha depois do prêmio
function esmeraldaPanel() {
  const l = escolhasAbertas(); if (!l.length) return "";
  return panel(poderEquipado("reescolher").nome, `<p class="small" style="margin-top:0">O prêmio de hoje já saiu, mas a escolha ainda pode mudar. Uma vez só.</p>
    ${l.map(e => { const k = chefeDe(e.cmd); return `<p class="small"><b style="color:${k.cor}">${esc(nomeCurto(k))}</b>: você ficou com <b>${esc(k.opcoes[e.i].nome)}</b>.</p>
      ${k.opcoes.map((o, i) => i === e.i ? "" : `<button class="btn block" data-act="reescolher" data-r="${e.cmd}" data-i="${i}">Trocar por: ${esc(o.nome)}</button>`).join("")}`; }).join("")}`);
}

function chefesPanel() {
  const g = grauDe("comandante"), extra = K().chefes;
  return panel(maiuscula(g.pl), `${RANKS_REG.map(r => {
    const s = sombras().find(x => x.cmd === r), k = extra[r];
    if (!s) return `<div class="cmd">${arteCol({ cmd: r }, { tam: 78, bloqueado: true })}<div class="grow"><b class="muted">???</b><br><span class="small muted">Chefe da Dungeon de Rank ${r}</span></div></div>`;
    return `<div class="cmd">${arteCol(comCatalogo(s), { tam: 96 })}<div class="grow"><b style="color:${k.cor}">${esc(s.nome)}</b>
      <span class="raro-chip" style="color:${k.cor}">${grauDe(s.grau).nome}</span><br>
      <span class="small">Nível ${nivelSombra(s)} · poder ${fmt(poderSombra(s))}</span><br><span class="small muted">${k.poder}: ${k.efeito}</span></div></div>`;
  }).join("")}`);
}

// ---- as pistas esperando o gesto ----------------------------------------------------------------------------
function corposPanel() {
  const cs = corpos(), t = K().t, dev = podeDevolver();
  if (!cs.length && !dev) return "";
  const pode = c => c.grau !== "marechal" || statusMarechal(c).ok;
  const linha = c => {
    if (c.grau === "comandante") return "não tem como falhar";
    if (c.grau === "marechal") {
      const st = statusMarechal(c);
      return st.bloqueado ? `precisa de: ${t.finalExige} (${st.livros}/${st.total}${st.manto ? `, ${itemClasse()?.nome || "item da classe"} ✓` : ""})`
        : st.espera ? `${t.finalFalha[1]} · nova tentativa em ${fmtDate(st.espera)}` : `${pct(st.chance)} de chance · ${t.finalNunca}`;
    }
    return `${pct(chanceExtracao(c))} por tentativa · ${c.tentativas} tentativa${c.tentativas > 1 ? "s" : ""}${c.vantagem ? " · rola duas vezes" : ""}${c.falhaGratis ? " · a primeira falha não conta" : ""}`;
  };
  return panel(t.esperando, `<ul class="list">${cs.map(c => {
    const nome = c.qtd > 1 ? t.bando(c.qtd) : t.pistaGrau[c.grau], absorve = destinoCorpo(c) === "absorver", visto = preverAlvos(c);
    return `<li class="pista"><span>${arteCol(c.cmd ? { cmd: c.cmd } : { grau: c.grau }, { tam: 50, bloqueado: true })}</span>
      <span class="grow"><b>${nome}</b><br><span class="small muted">${esc(c.origem)} · ${absorve ? `${t.absorveTxt(grauDe(c.grau).nome)} (+${NIVEL.absorver * (c.qtd || 1)} XP para cada ${t.peca})` : linha(c)}</span>
      ${visto.length ? `<br><span class="small glow">Atrás da porta: ${visto.map(v => esc(v.nome)).join(", ")}</span>` : ""}</span>
      <button class="btn sm ${pode(c) ? "primary" : "ghost"}" data-act="levantar" data-id="${c.id}" ${pode(c) ? "" : "disabled"}>${absorve ? t.absorver : t.acao}</button></li>`;
  }).join("")}</ul>${dev ? `<div class="row between" style="margin-top:8px"><span class="small">${esc(poderEquipado("devolver").nome)}: traga de volta <b>${esc(S.ultimaCinza.origem)}</b>, com 1 tentativa.</span><button class="btn sm primary" data-act="devolver">Trazer de volta</button></div>` : ""}`,
  "", `<span class="chip">${cs.reduce((n, c) => n + (c.qtd || 1), 0)}</span>`);
}
// Pistas retidas nas trilhas secundárias (2.5): só vão para o Exército se ela virar a principal
function retidosPanel() {
  const l = Object.entries(S.retidos || {}).filter(([, cs]) => cs.length); if (!l.length) return "";
  const t = K().t;
  return panel(`${maiuscula(t.pistas)} retid${t.pf ? "as" : "os"}`, `<ul class="list small">${l.map(([id, cs]) => `<li><span class="grow">${esc(trackById(id)?.nome || id)}</span><b class="num">${cs.length}</b></li>`).join("")}</ul>
    <p class="small muted" style="margin-bottom:0">Recordes e marcos de exercícios que só uma trilha secundária tem. Vêm para o Exército se ela virar a principal.</p>`);
}

views.exercito = () => `${header()}<div class="stack">${desperto()
  ? `${topoClasse()}${recadoPanel()}${exercitoPanel()}${corposPanel()}${retidosPanel()}${esmeraldaPanel()}${poderPanel()}${chefesPanel()}${registroPanel()}
    ${panel("Arsenal", `<p class="small" style="margin-top:0">${maiuscula(K().slotsPl.livro)}: <b>${arsenalFinal().livros}/6</b>. ${K().t.final} exige ${K().t.finalExige}.</p><a class="btn block" href="#/arsenal">Abrir o Arsenal</a>`)}`
  : aprendizPanel() + retidosPanel()}</div>`;

// Ao entrar na tela (não a cada redesenho): Ezer chega, o Manto abre, os escudos batem no chão
let entrou = true;
addEventListener("hashchange", () => { entrou = true; });
views.exercito.after = () => {
  if (!entrou || !desperto()) return;
  entrou = false; $("#app .stack")?.classList.add("chega");
  const c = soundOn() && audio(); if (c && K().id === "tanque" && sombras().length) for (let i = 0; i < Math.min(8, sombras().length); i++) tone(c, { f: 92, t: .4 + i * .09, d: .12, type: "square", v: .05, slide: 60 });
};

// ---- ficha -------------------------------------------------------------------------------------------------
actions.fichaSombra = ({ id }) => {
  const s = sombras().find(x => x.id === id); if (!s) return;
  const c = catBase(s.cat), cor = corDe(s), n = nivelSombra(s), k = s.cmd ? chefeDe(s.cmd) : null, t = K().t, terra = c && t.terras?.[c.rank];
  const prox = s.grau === "soldado" ? "elite" : s.grau === "elite" ? "cavaleiro" : null;
  const faltaXp = n >= NIVEL.max ? 0 : n * NIVEL.porNivel - (s.xp || 0), li = (a, b) => `<li><span class="grow">${a}</span>${b}</li>`;
  const DET = { assassino: "Disfarce", tanque: "Antes da guerra", mago: "Função na Torre", ranger: "O que é" };
  modal(`<div class="row between"><span class="raro-chip" style="color:${cor}">${c ? nPeca(c) : ""} · ${grauDe(s.grau).nome}</span><button class="btn sm ghost" data-close>Fechar</button></div>
    <div style="display:grid;place-items:center;margin:6px 0">${arteCol(comCatalogo(s), { tam: 180 })}</div>
    <h3 class="center" style="margin:0;color:${cor};text-transform:none">${esc(nomeSombra(s))}</h3>
    ${k?.quem ? `<p class="center small" style="font-style:italic">${esc(k.quem)}</p>` : ""}
    <ul class="list small" style="margin-top:10px">
      ${k ? `${li("Poder", `<b>${k.poder}</b>`)}<li><span class="grow muted">${maiuscula(k.efeito)}.</span></li>`
        : `${c?.detalhe ? li(DET[K().id] || "Detalhe", `<b>${esc(maiuscula(c.detalhe))}</b>`) : ""}${terra ? li("De onde vem", `<span class="muted">${esc(terra)}</span>`) : ""}
        ${li("Nível", `<b class="num">${n}${n < NIVEL.max ? ` · faltam ${faltaXp} XP (${Math.ceil(faltaXp / NIVEL.xpMissao)} missões)` : " (máximo)"}</b>`)}
        ${prox ? li(`Evolui para ${grauDe(prox).nome}`, `<b>no nível ${EVOLUI[prox].nivel}, com você no rank ${EVOLUI[prox].rank}+</b>`) : ""}
        ${c && c.grau !== s.grau ? li(t.nasceu, `<b>${grauDe(c.grau).nome}</b>`) : ""}`}
      ${li("Poder de combate", `<b class="num">${fmt(poderSombra(s))}</b>`)}${li("Origem", `<span class="muted">${esc(s.origem || "—")}</span>`)}${li(t.obtida, `<span class="muted">${s.d ? fmtDate(s.d) : "—"}</span>`)}</ul>
    ${compartilhar(s)}`);
};

// ---- ações -------------------------------------------------------------------------------------------------
actions.abrirClasse = () => escolhaDeClasse();
actions.abrirDespertar = () => mudancaDeClasse();
actions.devolver = () => { const c = devolverCinza(); if (!c) return; save(); toast(`${maiuscula(c.origem)} voltou, com 1 tentativa.`, 3500); refresh(); };

let ocupado = false; // um gesto por vez
actions.levantar = async ({ id }) => {
  const alvo = corpos().find(c => c.id === id); if (!alvo || ocupado) return;
  ocupado = true;
  try { await tentar(alvo); } finally { ocupado = false; }
};
async function tentar(alvo) {
  const t = K().t, final = alvo.grau === "marechal", st = final ? statusMarechal(alvo) : null;
  if (st?.bloqueado) return aviso(t.finalNega, `<p>Exige ${t.finalExige}.</p><p class="small muted">Você tem ${st.livros} de ${st.total} ${K().slotsPl.livro}${st.manto ? ` e ${itemClasse().nome} pronto` : ""}.</p>`);
  if (st?.espera) return toast(`${t.final}: nova tentativa em ${fmtDate(st.espera)}.`, 3500);
  if (destinoCorpo(alvo) !== "absorver") {
    const visto = preverAlvos(alvo), k = alvo.cmd ? chefeDe(alvo.cmd) : null; save();
    const ok = await gestoFx({ rank: alvo.cmd || levelInfo().rank, cor: k?.cor || grauDe(alvo.grau).cor, titulo: esc(k ? k.nome : visto.length ? visto.map(v => v.nome).join(", ") : alvo.qtd > 1 ? t.bando(alvo.qtd) : t.pistaGrau[alvo.grau]), sub: esc(alvo.origem),
      arte: visto.length === 1 ? arteCol(visto[0], { tam: 130 }) : arteCol(alvo.cmd ? { cmd: alvo.cmd } : { grau: alvo.grau }, { tam: 130, bloqueado: true }), chance: alvo.grau === "comandante" ? "Não tem como falhar" : `${pct(chanceExtracao(alvo))} de ${t.chance}` });
    if (!ok) return;
  }
  const r = levantar(alvo.id); if (!r) return;
  save();
  if (final && !r.ok) { await falhaFx(t.finalFalha[0], `${maiuscula(t.finalFalha[1])} · nova tentativa em ${fmtDate(r.volta)}, com mais chance`); return refresh(); }
  if (r.absorvido) {
    await aviso(t.absorvido, `<p>Não há vaga de ${grauDe(r.corpo.grau).nome} no Registro para o seu rank. <b>+${NIVEL.absorver * (r.corpo.qtd || 1)} XP</b> para cada ${t.peca}.</p>`);
    await mostrarCrescimento(r.niveis, r.evolucoes); save();
    return refresh();
  }
  const subNova = s => `${grauDe(s.grau).nome} · nível 1 · ${nPeca(catBase(s.cat))}`;
  if (r.esquadrao) {
    for (const s of r.novas) await extracaoFx({ grau: s.grau, arte: arteCol(comCatalogo(s), { tam: 300 }), nome: esc(nomeSombra(s)), cor: corDe(s), sub: subNova(s) });
    const li = (x, ruim) => `<li><span class="grow${ruim ? " bad" : ""}" style="text-align:left">${x}</span></li>`;
    await aviso(t.grupo, `<ul class="list">${r.novas.map(s => li(t.entrou(esc(nomeSombra(s))))).join("")}
      ${r.falharam ? li(`${t.naoEntrou(r.falharam)}: ${r.gratis ? "a primeira falha não contou, " : ""}${r.restantes} tentativa${r.restantes > 1 ? "s" : ""} restante${r.restantes > 1 ? "s" : ""}`, true) : ""}
      ${r.perdidos ? li(t.perdidos(r.perdidos), true) : ""}${r.absorvidos ? li(`${r.absorvidos} sem vaga no Registro: ${t.absorvido.toLowerCase()}`) : ""}</ul>`);
    if (r.niveis || r.evolucoes) await mostrarCrescimento(r.niveis, r.evolucoes);
  } else if (r.ok) {
    const s = r.sombra, k = s.cmd ? chefeDe(s.cmd) : null;
    if (k && s.grau === "marechal" && K().cenaFinal) await cenaFx(K().cenaFinal);
    await extracaoFx({ grau: s.grau, arte: arteCol(comCatalogo(s), { tam: 300 }), nome: esc(nomeSombra(s)), cor: corDe(s), sub: k ? k.poder : subNova(s), faixa: k ? grauDe(s.grau).nome.toUpperCase() : "" });
    if (k) await aviso(s.grau === "marechal" ? t.final : t.chefeNovo, `<p class="mid" style="color:${k.cor}">${esc(s.nome)}</p>${k.quem ? `<p class="small" style="font-style:italic">${esc(k.quem)}</p>` : ""}<p><b>${k.poder}</b>: ${k.efeito}.</p>
      <p class="small muted">Use uma vez por semana, n${K().ativo.artigo} ${K().ativo.nome}.</p>${compartilhar(s, undefined)}`);
  } else if (r.cinzas) await falhaFx(t.fim, esc(r.corpo.origem));
  else await falhaFx(t.falhou, r.gratis ? "A primeira falha não contou" : `${r.restantes} tentativa${r.restantes > 1 ? "s" : ""} restante${r.restantes > 1 ? "s" : ""}`);
  await mostrarTitulos(checarConquistas()); save();
  refresh();
}

// A escolha de um poder com opções. Devolve o índice, ou null se a pessoa fechar.
const escolherOpcao = k => new Promise(res => {
  const o = modal(`<div class="ptitle"><h2>${esc(k.poder)}</h2></div><p>${esc(nomeCurto(k))} pergunta: o que você quer hoje?</p>
    <div class="stack">${k.opcoes.map((x, i) => `<button class="btn primary block" data-op="${i}">${esc(x.nome)}</button>`).join("")}<button class="btn ghost block" data-close>Agora não</button></div>`, { onClose: () => res(null) });
  o.querySelectorAll("[data-op]").forEach(b => b.onclick = () => { o.remove(); res(+b.dataset.op); });
});
async function chamar(cmds, usar, trocando = false) {
  const a = K().ativo, ks = cmds.map(chefeDe), todos = cmds.length > 1;
  if (!await confirmBox(trocando ? `Trocar por ${nomeCurto(ks[0])}` : todos ? a.todos : `${a.verbo}: ${nomeCurto(ks[0])}`,
    ks.map(k => `${todos ? nomeCurto(k) + " · " : ""}${k.poder}: ${k.efeito}${(k.dias || 1) > 1 ? `, por ${k.dias} dias` : ""}.`).join(" "), trocando ? "Trocar" : a.verbo)) return;
  const escolhas = {};
  for (const [i, k] of ks.entries()) if (k.opcoes) { const e = await escolherOpcao(k); if (e == null) return; escolhas[cmds[i]] = e; }
  if (!usar(escolhas)) return toast("Não dá para usar agora.");
  save();
  const efeito = todos ? "Todos os poderes valem hoje" : ks[0].opcoes ? ks[0].opcoes[escolhas[cmds[0]]].nome : ks[0].efeito;
  await poderFx({ cmds, palavra: a.palavra, nome: todos ? a.todos : ks[0].nome, efeito: `${todos ? "" : ks[0].poder + ": "}${efeito}`, cor: todos ? "#ffd98a" : ks[0].cor,
    frase: a.filhote && formaAtual() === "D" ? a.filhote : "", luzes: sombras().length });
  refresh();
}
actions.invocar = ({ r }) => { const cmds = r === "todos" ? comandantesSeus().map(s => s.cmd).sort((x, y) => RANKS_REG.indexOf(x) - RANKS_REG.indexOf(y)) : [r]; return chamar(cmds, e => { const ok = invocar(r, e); if (ok && S.invocacao.escolhas) save(); return ok; }); };
actions.trocarChefe = ({ r }) => chamar([r], e => { const ok = trocarChefe(r); if (ok) S.invocacao.escolhas = e; return ok; }, true);
actions.reescolher = async ({ r, i }) => {
  const ev = trocarEscolha(r, +i); if (!ev) return;
  refresh(); await showEvents(poderEquipado("reescolher")?.nome || "Escolha trocada", [ev], `<p class="small muted">A diferença entre as duas opções já entrou na conta.</p>`); refresh();
};

// ---- Ezer e o Manto reagem ao toque -----------------------------------------------------------------------
const reacao = (el, cls, ms) => { if (!el) return; el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); };
const FALA_EZER = { D: "Ezer morde o seu dedo.", C: "Ezer encosta o focinho na sua mão.", B: "Ezer encosta o focinho na sua mão.", A: "Ezer abaixa a cabeça até a sua altura.", S: "Ezer finge que vai morder, como quando era filhote." };
actions.tocarEzer = (d, el) => {
  const f = formaAtual(), longe = LUGAR(S.hp || 0) === "mata";
  reacao($(".cena-ezer", el), longe ? "rx-olha" : f === "D" || f === "S" ? "rx-morde" : f === "A" ? "rx-abaixa" : "rx-focinho", 1300);
  navigator.vibrate?.(longe ? 0 : 20);
  const c = soundOn() && audio(); if (c && !longe) { const g = { D: 620, C: 380, B: 240, A: 130, S: 110 }[f]; tone(c, { f: g, d: .16, type: "triangle", v: .1, slide: g * 1.4 }); if (f === "D") tone(c, { f: g * 1.2, t: .2, d: .12, type: "triangle", v: .08, slide: g * 1.7 }); }
  toast(longe ? "Ele olha para você e não chega perto. Ainda." : FALA_EZER[f], 1800);
};
actions.tocarForro = (d, el) => {
  const ss = sombras(); if (!ss.length) return;
  const s = ss[Math.floor(Math.random() * ss.length)], meu = $(".mt-meu", el); if (!meu || meu.dataset.troca) return;
  const antes = meu.innerHTML; meu.dataset.troca = "1"; meu.innerHTML = rosto(s); reacao(meu, "troca", 1000); navigator.vibrate?.(15);
  setTimeout(() => { if (meu.isConnected) { meu.innerHTML = antes; delete meu.dataset.troca; } }, 1000);
};
