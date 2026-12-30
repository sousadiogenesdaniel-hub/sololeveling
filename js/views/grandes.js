// Grandes Prêmios: a vitrine na Loja, a tela de escolher, a animação de liberação e o resgate. Regras em js/grandes.js.
import { views, actions, refresh, go } from "../core.js";
import { S, save } from "../store.js";
import { today, esc, fmt, num, fmtDate, shrinkImage, $ } from "../util.js";
import { header, panel, modal, closeModal, toast, confirmBox, aviso } from "../ui.js";
import { RANK_COLORS, grandePremioFx } from "../fx.js";
import { inPenalty } from "../game.js";
import * as G from "../grandes.js";

let urls = [];
const NOME = { D: "O primeiro", C: "O segundo", B: "O terceiro", A: "O quarto", S: "O maior de todos" };
const cadeado = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h2v12H5V10zm2.4 0h5.2V7a2.6 2.6 0 0 0-5.2 0zM12 14a1.6 1.6 0 0 0-.8 3v2h1.6v-2a1.6 1.6 0 0 0-.8-3z" fill-rule="evenodd"/></svg>`;
const selo = r => `<span class="gp-rk" style="--rk:${RANK_COLORS[r]}"><b>${r}</b></span>`;
const meses = m => m < 1.5 ? "cerca de 1 mês" : `cerca de ${Math.round(m)} meses`;
const guardar = r => { const v = G.porMes(r), m = G.mesesAte(r); return v ? `Guardando <b class="num">R$ ${fmt(v)}</b> por mês, o dinheiro fica pronto quando o rank ${r} chegar (${meses(m)}, treinando todo dia).` : ""; };

// Foto do prêmio: entra depois de desenhar a tela (fica no IndexedDB)
const foto = (r, meu = false) => `<div class="gp-foto" data-gp="${G.fotoId(r, meu)}"></div>`;
async function porFotos() {
  urls.forEach(URL.revokeObjectURL); urls = [];
  const els = document.querySelectorAll("[data-gp]"); if (!els.length) return;
  const f = await G.fotosGrandes();
  for (const el of els) { const b = f[el.dataset.gp]; if (!b || !el.isConnected) continue; const u = URL.createObjectURL(b); urls.push(u); el.style.backgroundImage = `url(${u})`; el.classList.add("tem"); }
}

function cartao(r, destaque = false) {
  const g = G.grande(r), e = G.estado(r), cor = RANK_COLORS[r], preso = e === "guardado" || e === "travado";
  const linha = { vazio: "Escolher o prêmio", guardado: `Libera no rank ${r}`, travado: "Travado: a Dungeon de Rank já abriu", liberado: "Liberado: vá buscar", resgatado: g?.resgate ? `Conquistado em ${fmtDate(g.resgate.d)}` : "" }[e];
  return `<button type="button" class="gp ${destaque ? "gp-hero" : ""} gp-${e}" style="--rk:${cor}" data-act="${e === "vazio" ? "gpEditar" : "gpVer"}" data-r="${r}" aria-label="Rank ${r}: ${esc(g?.nome || "sem prêmio")}. ${linha}">
    ${e === "vazio" ? `<div class="gp-foto"><span class="gp-mais">+</span></div>` : foto(r, e === "resgatado" && g.resgate.foto)}
    ${preso ? `<span class="gp-cad">${cadeado}</span>` : e === "resgatado" ? `<span class="gp-cad ok">✔</span>` : ""}${selo(r)}
    <span class="gp-txt"><b>${esc(g?.nome || NOME[r])}</b><span>${linha}</span></span></button>`;
}
// O lugar de destaque na Loja: o próximo grande, os outros quatro embaixo
export function vitrine() {
  const heroi = G.RANKS_G.find(r => G.estado(r) === "liberado") || G.proximoRank() || "S", resto = G.RANKS_G.filter(r => r !== heroi);
  return panel("Grandes Prêmios", `<p class="small muted" style="margin-top:0">Cinco na vida inteira, um por rank. O rank é o preço: não custam Ouro.</p>
    ${cartao(heroi, true)}${guardar(heroi) && !G.grande(heroi)?.liberado ? `<p class="small muted center" style="margin:8px 0">${guardar(heroi)}</p>` : ""}
    <div class="gp-resto">${resto.map(r => cartao(r)).join("")}</div>`, "gp-p");
}
export const fotosDaVitrine = porFotos;

const EXPLICA = `<p style="margin-top:0">Estes prêmios são <b>raros</b>: só <b class="glow">cinco em toda a sua vida</b> no jogo, um por rank. Cada um é algo do mundo real que você quer muito e só vai buscar quando o Sistema liberar.</p>
  <ul class="small" style="padding-left:18px;margin:0">
    <li><b>Monte uma escada:</b> o menos valioso no rank D, subindo até o mais valioso no S.</li>
    <li><b>Venceu a Dungeon de Rank, o prêmio daquele rank abre</b> na Loja, e continua aberto para sempre.</li>
    <li><b>Dá para trocar até a Dungeon de Rank dele abrir.</b> Depois, trava.</li>
    <li>Não custam Ouro. O preço em reais é opcional: com ele, o Sistema diz quanto guardar por mês.</li></ul>`;
const linhas = () => `${G.RANKS_G.map(r => { const g = G.grande(r), e = G.estado(r);
    return `<section class="panel gp-lin" style="--rk:${RANK_COLORS[r]}"><div class="row" style="gap:14px">${selo(r)}<div class="grow"><div class="lbl">${NOME[r]}</div>
      <b>${g?.nome ? esc(g.nome) : `<span class="muted">Ainda não escolhido</span>`}</b>${g?.preco ? `<div class="small muted num">R$ ${fmt(g.preco)}${G.porMes(r) ? ` · R$ ${fmt(G.porMes(r))} por mês` : ""}</div>` : ""}</div>
      ${e === "vazio" || e === "guardado" ? `<button class="btn sm ${e === "vazio" ? "primary" : ""}" data-act="gpEditar" data-r="${r}">${e === "vazio" ? "Escolher" : "Mudar"}</button>` : `<span class="chip ${e === "travado" ? "" : "ok"}">${{ travado: "Travado", liberado: "Liberado", resgatado: "Conquistado" }[e]}</span>`}</div></section>`; }).join("")}`;
// O passo dos prêmios na abertura do jogo (despertar.js)
export const passoGrandes = () => `${panel("Cinco na vida inteira", EXPLICA, "", `<span class="chip">${G.quantos()} de 5</span>`)}${linhas()}`;
views.grandes = () => `${header()}<div class="stack">
  ${panel("Grandes Prêmios", EXPLICA, "", `<span class="chip">${G.quantos()} de 5</span>`)}
  ${linhas()}
  <a class="btn block" href="#/loja">Ver na Loja</a></div>`;

actions.gpEditar = ({ r }) => {
  const g = G.grande(r), aberta = G.dungeonAberta(r), venceu = G.conquistado(r);
  const o = modal(`<div class="ptitle"><h2>Prêmio do rank ${r}</h2><button class="btn sm ghost" data-close aria-label="Fechar">✕</button></div>
    ${venceu ? `<p class="small ok" style="margin-top:0">Você já tem o rank ${r}: ao salvar, o prêmio abre na hora e não muda mais.</p>` : aberta ? `<p class="small warn" style="margin-top:0">A Dungeon de Rank ${r} já está aberta: ao salvar, o prêmio trava e não muda mais.</p>` : ""}
    <form data-act="gpSalvar" data-r="${r}">
      <div class="field"><label for="gp-nome">O que é?</label><input id="gp-nome" name="nome" maxlength="70" required value="${esc(g?.nome || "")}" placeholder="${r === "S" ? "O que você mais quer" : "Algo que você quer muito"}"></div>
      <div class="field"><label for="gp-preco">Preço estimado em reais (opcional)</label><input id="gp-preco" name="preco" inputmode="decimal" value="${g?.preco ?? ""}"></div>
      <div class="field"><label for="gp-foto">Foto (opcional)</label><input id="gp-foto" type="file" name="foto" accept="image/*"></div>
      ${g?.foto ? `<label class="row sb-chk"><input type="checkbox" name="tirar"><span>Tirar a foto de agora</span></label>` : ""}
      <button class="btn primary block">Salvar</button></form>
    ${g ? `<button class="btn ghost sm block" style="margin-top:8px" data-act="gpTirar" data-r="${r}">Deixar este rank sem prêmio</button>` : ""}`);
  $("#gp-nome", o)?.focus();
};
actions.gpSalvar = async (d, form) => {
  const r = form.dataset.r, nome = String(d.nome || "").trim(), file = form.foto?.files[0];
  if (!nome) return toast("Escreva qual é o prêmio.");
  // "1.200" e "1200,50" valem: ponto seguido de 3 dígitos é milhar
  const preco = num(String(d.preco || "").replace(/[R$\s]/g, "").replace(/\.(?=\d{3}(\D|$))/g, ""));
  let foto = null; if (file) { try { foto = await shrinkImage(file, 1100); } catch { return toast("Não consegui ler essa imagem."); } }
  if ((G.conquistado(r) || G.dungeonAberta(r)) && !await confirmBox(`Prêmio do rank ${r}`, `${nome}. Depois de salvar, não dá mais para trocar.`, "É este")) return;
  if (!await G.salvarGrande(r, { nome, preco, foto, tirarFoto: d.tirar === "on" })) return toast("Este prêmio já travou.");
  closeModal(); refresh(); if (!await mostrarGrandes()) toast(`Prêmio do rank ${r} guardado.`);
};
actions.gpTirar = async ({ r }) => { closeModal(); if (!await confirmBox(`Prêmio do rank ${r}`, "Este rank fica sem prêmio até você escolher outro.", "Tirar")) return; await G.tirarGrande(r); refresh(); };

actions.gpVer = ({ r }) => {
  const g = G.grande(r), e = G.estado(r), pen = inPenalty();
  const o = modal(`<div class="ptitle"><h2>Prêmio do rank ${r}</h2><button class="btn sm ghost" data-close aria-label="Fechar">✕</button></div>
    <div class="gp-ver gp-${e}" style="--rk:${RANK_COLORS[r]}">${g.foto || g.resgate?.foto ? foto(r, !!g.resgate?.foto) : ""}<p class="mid center" style="color:${RANK_COLORS[r]}">${esc(g.nome)}</p></div>
    ${g.preco ? `<p class="center num" style="margin:0">R$ ${fmt(g.preco)}</p>` : ""}
    ${e === "guardado" || e === "travado" ? `<p class="small center">${guardar(r) || `Abre quando você vencer a Dungeon de Rank ${r}.`}</p>${e === "guardado" ? `<button class="btn block" data-act="gpEditar" data-r="${r}">Mudar o prêmio</button>` : `<p class="small muted center">A Dungeon de Rank ${r} já abriu: agora é vencer.</p>`}`
      : e === "liberado" ? `<p class="center">Liberado em ${fmtDate(g.liberado)}. ${pen ? `<span class="bad">Saia da Zona de Penalidade para resgatar.</span>` : "Vá buscar no mundo real e registre aqui."}</p>
        <form data-act="gpResgatar" data-r="${r}"><div class="field"><label for="gr-d">Quando chegou às suas mãos</label><input id="gr-d" type="date" name="data" value="${today()}" min="${g.liberado}" max="${today()}" required></div>
          <div class="field"><label for="gr-f">Foto com ele (opcional)</label><input id="gr-f" type="file" name="foto" accept="image/*"></div>
          <button class="btn primary block" ${pen ? "disabled" : ""}>Já é meu</button></form>`
        : `<p class="center ok">Conquistado em ${fmtDate(g.resgate.d)}</p><p class="small muted center">Liberado no rank ${r} em ${fmtDate(g.liberado)}. É seu para sempre.</p>`}`);
  o.querySelector(".panel").style.setProperty("--rk", RANK_COLORS[r]); porFotos();
};
actions.gpResgatar = async (d, form) => {
  if (inPenalty()) return;
  const r = form.dataset.r, file = form.foto?.files[0]; let foto = null;
  if (file) { try { foto = await shrinkImage(file, 1100); } catch { return toast("Não consegui ler essa imagem."); } }
  await G.resgatar(r, d.data || today(), foto); closeModal(); refresh();
  aviso("Prêmio conquistado", `<p class="mid" style="color:${RANK_COLORS[r]}">${esc(G.grande(r).nome)}</p><p>Você pagou com o corpo. Aproveite.</p>`);
};

// Liberação: depois de todas as outras animações da subida de rank (e, se faltou mostrar, na próxima abertura)
export async function mostrarGrandes(rankNovo = null) {
  G.conferirGrandes();
  const fila = S.grandes?.fila || [];
  if (fila.length) {
    const f = await G.fotosGrandes();
    for (const r of [...fila]) {
      const b = f[G.fotoId(r)], u = b ? URL.createObjectURL(b) : null;
      S.grandes.fila = S.grandes.fila.filter(x => x !== r); save();
      await grandePremioFx(r, G.grande(r).nome, u); if (u) URL.revokeObjectURL(u);
    }
    refresh(); return true;
  }
  // subiu de rank sem ter escolhido: o direito existe do mesmo jeito
  if (rankNovo && G.RANKS_G.includes(rankNovo) && G.estado(rankNovo) === "vazio") {
    await aviso("Grande Prêmio", `<p class="mid" style="color:${RANK_COLORS[rankNovo]}">Rank ${rankNovo}</p><p>Você conquistou o direito a um Grande Prêmio, mas ainda não disse qual é.</p>
      <a class="btn primary block" href="#/grandes" data-close>Escolher agora</a>`, { botao: "Depois" });
    return true;
  }
  return false;
}
// O convite do começo do jogo: uma vez, depois de escolher a trilha e a classe
export async function convidarGrandes() {
  if (S.grandes?.avisado || !G.faltaEscolher() || !S.classe || document.querySelector(".overlay, .fx")) return false;
  G.grandes().avisado = today(); save();
  await aviso("Grandes Prêmios", `<div style="text-align:left">${EXPLICA}</div><a class="btn primary block" href="#/grandes" data-close>Escolher os meus prêmios</a>`, { botao: "Depois" });
  return true;
}
