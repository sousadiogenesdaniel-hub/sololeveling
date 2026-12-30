// Ritual do dia: na primeira abertura do dia, antes de qualquer aviso, o Sistema lembra por que você começou.
// Um painel de identificação (rank, nível e título), as fotos de frente (Antes e Agora lado a lado, a Meta maior
// embaixo), a frase do Meu porquê e o botão "Eu lembro", que só ativa depois de 5 s e precisa ser segurado.
// As frases e as fotos ficam só neste aparelho.
import { S, save, photos, meusDias } from "./store.js";
import { today, daysBetween, esc, fmt, fmtDate } from "./util.js";
import { isRestDay, levelInfo, weightOn } from "./game.js";
import { workoutFor } from "./tracks.js";
import { FRASES_CLASSE } from "./frases-classe.js";
import { tituloAtual } from "./conquistas.js";
import { RAR } from "./premios.js";
import { rotuloClasse } from "./classes.js";
import { RANK_COLORS } from "./fx.js";

// Frases que aparecem ao abrir o jogo (a do ritual é outra: S.ritual.porque)
export const CONTEXTOS = {
  geral: { nome: "Geral", desc: "Ao abrir o jogo, a qualquer hora." },
  noite: { nome: "Noite / toque de recolher", desc: "Ao abrir o jogo das 20h às 5h. As de até 90 caracteres também vão para a tela do toque de recolher." },
};
export const CURTA = 90, PORQUE_MAX = 280, ESPERA_S = 5, SEGURAR_MS = 1500;
// 3.0: as categorias Depois de uma falta, Zona de Penalidade, Semana perfeita e Dia de Dungeon viram Geral
export const ritual = () => {
  const r = (S.ritual ||= { msgs: [], ultimas: [] });
  if (r.v !== 3) { for (const m of r.msgs) if (!CONTEXTOS[m.ctx]) m.ctx = "geral"; r.porque ||= ""; r.v = 3; }
  return r;
};
export const curtas = ctx => ritual().msgs.filter(m => m.ctx === ctx && m.txt.length <= CURTA).map(m => m.txt);
// O Meu porquê numa linha, para a tela de bloqueio da Zona de Penalidade: a primeira frase dele, se for curta, ou o começo
export function porqueCurto() {
  const t = ritual().porque.replace(/\s+/g, " ").trim(); if (t.length <= CURTA) return t;
  const frase = /^.*?[.!?](?=\s|$)/.exec(t)?.[0]; if (frase && frase.length <= CURTA) return frase;
  return `${t.slice(0, CURTA - 1).replace(/\s+\S*$/, "").replace(/[,;:]$/, "")}…`;
}

// Contextos que valem agora, do mais forte para o mais fraco
export const contextosHoje = (hora = new Date().getHours()) => hora >= 20 || hora < 5 ? ["noite"] : [];

// Mensagem ao abrir: a do contexto da hora, se houver alguma; senão, uma Geral. Evita as últimas 3.
export function mensagemDoDia() {
  const r = ritual(), ctxs = [...contextosHoje(), "geral"];
  for (const c of ctxs) {
    const lista = r.msgs.filter(m => m.ctx === c); if (!lista.length) continue;
    const novas = lista.filter(m => !r.ultimas.includes(m.id));
    const pool = novas.length ? novas : lista;
    return { msg: pool[Math.floor(Math.random() * pool.length)], ctx: c };
  }
  return null;
}

// Mensagem de abertura: toda vez que o jogo abre (ou volta depois de 1 min fora), uma frase sem foto, por uns 2 s e
// pulável. Desliga em Meu porquê. Uma vez vem uma mensagem sua (a mesma escolha do ritual: contexto do momento, sem
// repetir as 3 últimas); na outra, uma frase da classe (3.0). Na primeira abertura do dia a da classe não aparece.
export const frasesDaClasse = () => FRASES_CLASSE[S.classe] || [];
export const aberturaLigada = () => S.porqueAbertura !== false && (ritual().msgs.length > 0 || frasesDaClasse().length > 0);
// A próxima frase da classe: todas passam uma vez, embaralhadas, antes de qualquer uma repetir
function proximaFraseClasse() {
  const l = frasesDaClasse(); if (!l.length) return null;
  const f = S.frasesClasse?.classe === S.classe ? S.frasesClasse : (S.frasesClasse = { classe: S.classe, fila: [], ultima: null });
  if (!f.fila.length) {
    f.fila = l.map((_, i) => i).sort(() => Math.random() - .5);
    if (f.fila[0] === f.ultima) f.fila.push(f.fila.shift()); // a primeira da volta nova não repete a última da anterior
  }
  f.ultima = f.fila.shift();
  return l[f.ultima];
}
export function mensagemAbertura(t = today()) {
  const r = ritual(), primeira = S.aberturaDia !== t; S.aberturaDia = t;
  const vezDaClasse = !primeira && frasesDaClasse().length && (!r.msgs.length || S.ultimaAbertura !== "classe");
  if (vezDaClasse) { S.ultimaAbertura = "classe"; const txt = proximaFraseClasse(); save(); return txt; }
  const m = mensagemDoDia();
  if (m) { S.ultimaAbertura = "sua"; r.ultimas = [m.msg.id, ...r.ultimas.filter(id => id !== m.msg.id)].slice(0, 3); }
  save();
  return m?.msg.txt || null;
}
// Fotos: Antes e Meta você sobe (tipo "ritual-antes" / "ritual-meta"); Agora é a de frente mais recente de Fotos
export async function fotosRitual() {
  const todas = await photos.all();
  const antes = todas.find(p => p.tipo === "ritual-antes") || null, meta = todas.find(p => p.tipo === "ritual-meta") || null;
  const agora = todas.filter(p => p.tipo === "progresso" && p.angulo === "frente").sort((a, b) => b.date.localeCompare(a.date) || b.criado - a.criado)[0] || null;
  return { antes, agora, meta };
}
export const configurado = () => ritual().msgs.length > 0 || !!ritual().temFoto || !!ritual().porque;

// ---- painel de identificação: rank, nível e título, com cara de tela tática ----
function hud(t) {
  const p = S.profile || {}, li = levelInfo(), tit = tituloAtual(), cor = RANK_COLORS[li.rank];
  const desde = S.trackSince || S.track?.startDate || p.criado, falta = p.metaPeso ? weightOn(t) - p.metaPeso : 0;
  const missoes = meusDias().filter(([, d]) => d.workout?.done).length;
  const hoje = !S.track ? "Escolha a sua trilha" : isRestDay(t) ? "Dia de descanso" : workoutFor(t)?.titulo || "";
  const dados = [desde && desde <= t && ["Jornada", `dia ${daysBetween(desde, t) + 1}`], ["Missões", fmt(missoes)], falta > .05 ? ["Falta perder", `${fmt(falta, 1)} kg`] : li.rank !== "S" && ["Alvo", "rank S"]].filter(Boolean);
  const riscos = Array.from({ length: 60 }, (_, i) => `<path d="M100 ${i % 5 ? 9 : 4}V14" transform="rotate(${i * 6} 100 100)"/>`).join("");
  return `<section class="rt-hud" style="--rk:${cor}" aria-label="Rank ${li.rank}, nível ${li.level}${tit ? `, título ${esc(tit.nome)}` : ""}">
    <i class="rt-q q1"></i><i class="rt-q q2"></i><i class="rt-q q3"></i><i class="rt-q q4"></i><i class="rt-scan"></i>
    <div class="rt-linha"><span>[ O SISTEMA ]</span><span class="rt-led">Jogador identificado</span></div>
    <div class="rt-corpo"><svg class="rt-mira" viewBox="0 0 200 200" aria-hidden="true">
        <g class="gira" stroke="currentColor" stroke-width="2" opacity=".75">${riscos}</g>
        <circle class="gira ao" cx="100" cy="100" r="78" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="70 26 12 26 150 40"/>
        <circle class="xp" cx="100" cy="100" r="68" fill="none" stroke="var(--glow)" stroke-width="5" pathLength="100" stroke-dasharray="${li.pct} 100" transform="rotate(-90 100 100)"/>
        <path class="los" d="M100 44l56 56-56 56-56-56z" fill="#05070e" stroke="currentColor" stroke-width="4"/>
        <text class="los" x="100" y="121" text-anchor="middle" font-size="60" font-weight="800" fill="currentColor">${li.rank}</text></svg>
      <div class="rt-id"><b class="rt-nome">${esc(p.nome || "Jogador")}</b>${S.classe ? `<span class="rt-classe">${esc(rotuloClasse())}</span>` : ""}
        <span class="rt-nv">Nível <b class="num" data-nv="${li.level}">${li.level}</b></span></div></div>
    ${tit ? `<div class="rt-titulo" style="--tc:${RAR[tit.rar]?.cor || "#bcd4ff"}"><span>Título</span><b>${esc(tit.nome)}</b></div>` : ""}
    <div class="rt-leitura">${dados.map(([n, v]) => `<div><span>${n}</span><b class="num">${v}</b></div>`).join("")}</div>
    ${hoje ? `<p class="rt-hoje"><span>Missão de hoje</span> ${esc(hoje)}</p>` : ""}</section>`;
}
// O nível conta de zero até o seu, junto com a varredura
function contarNivel(o) {
  const el = o.querySelector("[data-nv]"), alvo = +el?.dataset.nv; if (!el || !alvo || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const t0 = performance.now() + 700; el.textContent = "0";
  const passo = agora => { const k = Math.max(0, Math.min(1, (agora - t0) / 900)); el.textContent = Math.round(alvo * (1 - (1 - k) ** 3)); if (k < 1 && o.isConnected) requestAnimationFrame(passo); };
  requestAnimationFrame(passo);
}

const legenda = (rot, foto, extra) => `<figcaption><b>${rot}</b>${extra ? ` · ${extra.replace(" ", "&nbsp;")}` : ""}${foto?.date ? `<br>${fmtDate(foto.date, { month: "short", year: "numeric" }).replace(".", "")}` : ""}</figcaption>`;

// Mostra o ritual (ou a prévia, em Meu porquê). Resolve quando o jogador segura "Eu lembro".
export async function mostrarRitual({ previa = false } = {}) {
  const t = today(), r = ritual(), f = await fotosRitual(), p = S.profile || {};
  const urls = [];
  const img = (foto, alt) => { if (!foto?.blob) return `<div class="rt-vazio">sem foto</div>`; const u = URL.createObjectURL(foto.blob); urls.push(u); return `<img src="${u}" alt="${alt}">`; };
  const pesoDe = foto => foto?.peso ? `${fmt(foto.peso, 1)} kg` : foto?.date && S.days[foto.date]?.peso ? `${fmt(S.days[foto.date].peso, 1)} kg` : "";
  const o = document.createElement("div");
  o.className = "ritual"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Ritual do dia");
  o.innerHTML = `<div class="rt-in">${hud(t)}
    <h2 class="rt-tit">Lembre por que você começou.</h2>
    ${f.antes || f.agora ? `<div class="rt-fotos dupla">
      <figure>${img(f.antes, "Antes")}${legenda("Antes", f.antes, pesoDe(f.antes))}</figure>
      <figure>${img(f.agora, "Agora")}${legenda("Agora", f.agora, pesoDe(f.agora))}</figure></div>` : ""}
    ${f.meta ? `<div class="rt-fotos alvo"><figure class="meta">${img(f.meta, "Meta")}<figcaption><b>Meta</b> · rank S${p.metaPeso ? ` · ${fmt(p.metaPeso, 0)} kg` : ""}</figcaption></figure></div>` : ""}
    ${r.porque || previa ? `<blockquote class="rt-msg">${r.porque ? esc(r.porque) : "A frase do seu Meu porquê aparece aqui."}</blockquote>`
      : `<div class="field rt-escreve"><label for="rt-porque">Meu porquê</label><textarea id="rt-porque" rows="3" maxlength="${PORQUE_MAX}" placeholder="Por que você começou? Uma frase sua: ela aparece aqui todo dia."></textarea></div>`}
    <button type="button" class="btn primary block rt-botao" id="rt-ok" disabled aria-label="Eu lembro: segure o botão">
      <span class="rt-fill"></span><span class="rt-txt">Leia com calma… ${ESPERA_S}</span></button>
    ${previa ? `<button type="button" class="btn ghost sm block" id="rt-sair" style="margin-top:8px">Fechar a prévia</button>` : ""}</div>`;
  document.body.append(o);
  contarNivel(o);
  const btn = o.querySelector("#rt-ok"), txt = o.querySelector(".rt-txt"), fill = o.querySelector(".rt-fill");
  return new Promise(resolve => {
    const fim = () => { urls.forEach(URL.revokeObjectURL); o.classList.add("out"); setTimeout(() => o.remove(), 250); resolve(true); };
    o.querySelector("#rt-sair")?.addEventListener("click", fim);
    let falta = ESPERA_S;
    const tick = setInterval(() => {
      falta--;
      if (falta > 0) { txt.textContent = `Leia com calma… ${falta}`; return; }
      clearInterval(tick); btn.disabled = false; txt.textContent = "Segure: Eu lembro";
    }, 1000);
    let ini = 0, raf = 0;
    const solta = () => { cancelAnimationFrame(raf); ini = 0; fill.style.width = "0%"; };
    const passo = () => {
      const k = Math.min(1, (performance.now() - ini) / SEGURAR_MS);
      fill.style.width = `${k * 100}%`;
      if (k < 1) { raf = requestAnimationFrame(passo); return; }
      navigator.vibrate?.([30, 40, 120]);
      if (!previa) {
        r.dia = t;
        const novo = o.querySelector("#rt-porque")?.value.trim(); if (novo) r.porque = novo.slice(0, PORQUE_MAX);
        save();
      }
      fim();
    };
    const segura = e => { if (btn.disabled || ini) return; e.preventDefault(); ini = performance.now(); raf = requestAnimationFrame(passo); };
    btn.addEventListener("pointerdown", segura);
    ["pointerup", "pointerleave", "pointercancel"].forEach(ev => btn.addEventListener(ev, solta));
    btn.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) segura(e); });
    btn.addEventListener("keyup", e => { if (e.key === "Enter" || e.key === " ") solta(); });
    btn.addEventListener("contextmenu", e => e.preventDefault());
  });
}

// Na primeira abertura do dia (com algo configurado): o ritual vem antes de qualquer outro aviso
export async function ritualDoDia() {
  if (!S.profile || ritual().dia === today() || !configurado()) return false;
  await mostrarRitual();
  S.aberturaDia = today(); save(); // a primeira abertura do dia foi esta
  return true;
}
