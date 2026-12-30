// Comemorações do Sistema: subir de nível (curta) e subir de rank (cinematográfica), com som e vibração.
// Tudo em CSS + JS puro, sem arquivos de áudio (os sons são sintetizados).
import { S } from "./store.js";
import { esc } from "./util.js";
import { K } from "./classes.js";

// As mesmas do losango do topo (body.rk-* no CSS): E cinza, D verde, C azul, B roxo, A vermelho, S dourado
export const RANK_COLORS = { E: "#9aa7b8", D: "#3dffb5", C: "#3fb8ff", B: "#9257ff", A: "#ff2e4d", S: "#f0c45c" };
export const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const soundOn = () => S.profile?.som !== false;

// ---- som ---------------------------------------------------------------------------
let ac = null;
export function audio() {
  try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume?.(); return ac; } catch { return null; }
}
export function tone(ctx, { f, t = 0, d = .3, type = "triangle", v = .18, slide }) {
  const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f, at);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, at + d);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(v, at + .015);
  g.gain.exponentialRampToValueAtTime(0.0001, at + d);
  o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + d + .05);
}
export function noise(ctx, t, d, v) {
  const n = ctx.createBufferSource(), buf = ctx.createBuffer(1, ctx.sampleRate * d, ctx.sampleRate), x = buf.getChannelData(0);
  for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 2;
  const f = ctx.createBiquadFilter(), g = ctx.createGain();
  f.type = "lowpass"; f.frequency.value = 900; g.gain.value = v;
  n.buffer = buf; n.connect(f).connect(g).connect(ctx.destination); n.start(ctx.currentTime + t);
}
export function playLevel() {
  const ctx = soundOn() && audio(); if (!ctx) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(ctx, { f, t: i * .09, d: .35 }));
  tone(ctx, { f: 2093, t: .36, d: .6, type: "sine", v: .08 });
}
export function playRank() {
  const ctx = soundOn() && audio(); if (!ctx) return;
  tone(ctx, { f: 220, t: 0, d: 1.1, type: "sawtooth", v: .05, slide: 880 });    // energia subindo
  tone(ctx, { f: 70, t: 1.25, d: 1.2, type: "sine", v: .35, slide: 38 });        // impacto grave
  noise(ctx, 1.25, .9, .35);                                                      // estalo do losango quebrando
  [261.63, 329.63, 392, 523.25, 659.25].forEach(f => tone(ctx, { f, t: 1.5, d: 2.2, v: .07 })); // acorde
  [1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(ctx, { f, t: 1.7 + i * .12, d: .7, type: "sine", v: .05 })); // brilho
}

// ---- animações ---------------------------------------------------------------------
export function overlay(cls, html, ms) {
  return new Promise(resolve => {
    const o = document.createElement("div");
    o.className = `fx ${cls}`; o.setAttribute("role", "status"); o.innerHTML = html;
    let done = false;
    const end = () => { if (done) return; done = true; o.classList.add("out"); setTimeout(() => { o.remove(); resolve(); }, 250); };
    o.addEventListener("click", end);
    document.body.append(o);
    setTimeout(end, reduced() ? 1400 : ms);
  });
}
export const particles = (n, color) => Array.from({ length: n }, () => {
  const x = Math.random() * 100, dl = Math.random() * .8, dur = 1 + Math.random() * 1.2, s = 2 + Math.random() * 4;
  return `<i class="pt" style="left:${x}%;width:${s}px;height:${s}px;background:${color};animation-delay:${dl}s;animation-duration:${dur}s"></i>`;
}).join("");

export function levelUpFx(from, to) {
  navigator.vibrate?.([60, 40, 90]);
  playLevel();
  const nums = Array.from({ length: to - from + 1 }, (_, i) => `<span>${from + i}</span>`).join("");
  return overlay("fx-level", `${particles(28, "var(--glow)")}
    <div class="fx-flash"></div>
    <div class="fx-box"><div class="fx-title">LEVEL UP</div>
      <div class="fx-roll"><div class="fx-roll-in" style="--n:${to - from}">${nums}</div></div>
      <div class="fx-sub">NÍVEL</div></div>`, 2100);
}

// Texto "digitando": letra por letra, mas quebrando a linha entre palavras
export function typing(msg) {
  let i = 0;
  return msg.split(" ").map(w => `<span class="w">${[...w].map(ch => `<span style="animation-delay:${(i++ * 0.022).toFixed(3)}s">${ch}</span>`).join("")}</span>`).join(" ");
}

export function rankUpFx(from, to, level) {
  navigator.vibrate?.([80, 60, 80, 60, 120, 200, 400]);
  playRank();
  const c1 = RANK_COLORS[from] || "#9aa7b8", c2 = RANK_COLORS[to] || "#3fb8ff";
  const msg = "[ AVISO DO SISTEMA ] Reavaliação de rank concluída.";
  return overlay("fx-rank", `<div class="fx-dark"></div>
    <div class="fx-type">${typing(msg)}</div>
    <div class="fx-stage">
      <div class="fx-old" style="--c:${c1}"><div class="half l"><span>${from}</span></div><div class="half r"><span>${from}</span></div></div>
      <div class="fx-wave" style="--c:${c2}"></div><div class="fx-wave w2" style="--c:${c2}"></div>
      <div class="fx-new" style="--c:${c2}"><span>${to}</span></div>
    </div>
    <div class="fx-burst">${particles(40, c2)}</div>
    <div class="fx-name" style="--c:${c2}">RANK ${to}</div>
    <div class="fx-lvl">Nível ${level} · toque para continuar</div>`, 5200);
}

// Decide a comemoração a partir dos eventos do jogo: o sorteio da Dungeon de Campo (se houver), depois a chuva do que
// foi ganho e, se subiu, a animação de nível ou rank (rank tem prioridade). Quando sobe de nível, a chuva é só do
// Ouro: o XP aparece na própria animação do nível. Perdas não têm chuva.
export async function celebrate(events) {
  const sorteio = events.find(e => e.sorteio)?.sorteio;
  if (sorteio) await sorteioFx(sorteio);
  const xp = events.reduce((n, e) => n + Math.max(0, e.xp || 0), 0), ouro = events.reduce((n, e) => n + Math.max(0, e.gold || 0), 0);
  const rUp = events.filter(e => e.rankUp).pop(), ups = events.filter(e => e.levelUp);
  if (rUp || ups.length) {
    if (ouro > 0) await ganhoFx({ ouro });
    return rUp ? rankUpFx(rUp.rankFrom, rUp.rankUp, rUp.levelTo) : levelUpFx(ups[0].levelFrom, ups[ups.length - 1].levelUp);
  }
  return ganhoFx({ xp, ouro });
}

// ---- ganho de Ouro e XP -----------------------------------------------------------------------
// Ouro cai (moedas girando, tilintando); XP sobe (aura e faíscas azuis subindo, como poder absorvido). Ganhos a
// partir de 50 têm a animação inteira (toque para pular); os pequenos, a mini: umas faíscas voando até o contador
// do topo, sem cobrir a tela e sem esperar.
export const GANHO_GRANDE = 50;
function playMoedas(n) {
  const ctx = soundOn() && audio(); if (!ctx) return;
  for (let i = 0; i < n; i++) tone(ctx, { f: 1900 + Math.random() * 900, t: .05 + i * .07 + Math.random() * .04, d: .09, type: "triangle", v: .07 });
}
function playAura(curto = false) {
  const ctx = soundOn() && audio(); if (!ctx) return;
  tone(ctx, { f: 220, t: 0, d: curto ? .4 : 1.4, type: "sine", v: .06, slide: curto ? 660 : 880 });
  if (!curto) [587.33, 739.99, 880, 1174.66].forEach((f, i) => tone(ctx, { f, t: .5 + i * .12, d: .5, type: "sine", v: .05 }));
}
const contar = (el, alvo, ms) => {
  const t0 = performance.now(), passo = now => { const p = Math.min(1, (now - t0) / ms); el.textContent = Math.round(alvo * (1 - Math.pow(1 - p, 3))); if (p < 1 && el.isConnected) requestAnimationFrame(passo); };
  requestAnimationFrame(passo);
};
const pulsaTopo = (xp, ouro) => setTimeout(() => {
  for (const [sel, ok] of [[".topbar .gold", ouro], [".topbar .xpbar", xp]]) { const el = ok && document.querySelector(sel); if (!el) continue;
    el.classList.remove("pulsa"); void el.offsetWidth; el.classList.add("pulsa"); setTimeout(() => el.classList.remove("pulsa"), 900); }
}, 50);
export function ganhoFx({ xp = 0, ouro = 0 } = {}) {
  xp = Math.max(0, Math.round(xp)); ouro = Math.max(0, Math.round(ouro));
  if (!xp && !ouro) return Promise.resolve();
  if (xp < GANHO_GRANDE && ouro < GANHO_GRANDE) { ganhoMini(xp, ouro); return Promise.resolve(); }
  navigator.vibrate?.(ouro ? [30, 40, 30, 40, 30] : [40, 60, 120]);
  if (ouro) playMoedas(Math.min(14, 5 + Math.round(ouro / 25)));
  if (xp) playAura();
  const moedas = ouro ? Array.from({ length: Math.min(34, 12 + Math.round(ouro / 10)) }, () => {
    const s = 14 + Math.random() * 12;
    return `<i class="moeda" style="left:${(Math.random() * 96).toFixed(1)}%;width:${s.toFixed(0)}px;height:${s.toFixed(0)}px;animation-delay:${(Math.random() * .9).toFixed(2)}s;animation-duration:${(1.3 + Math.random() * .8).toFixed(2)}s"></i>`;
  }).join("") : "";
  const faiscas = xp ? Array.from({ length: Math.min(40, 16 + Math.round(xp / 8)) }, () => {
    const s = 3 + Math.random() * 5;
    return `<i class="faisca" style="left:${(Math.random() * 100).toFixed(1)}%;width:${s.toFixed(1)}px;height:${(s * 3).toFixed(1)}px;animation-delay:${(Math.random() * 1.1).toFixed(2)}s;animation-duration:${(1.2 + Math.random() * 1).toFixed(2)}s"></i>`;
  }).join("") : "";
  const p = overlay("fx-ganho", `<div class="fx-ganho-fundo"></div>${xp ? `<div class="fx-aura"></div>` : ""}${faiscas}${moedas}
    <div class="fx-ganho-num">${xp ? `<div class="g-xp"><b class="num">0</b> XP</div>` : ""}${ouro ? `<div class="g-ouro"><b class="num">0</b> Ouro</div>` : ""}</div>`, 2400);
  const o = [...document.querySelectorAll(".fx-ganho")].pop();
  if (o) { const bx = o.querySelector(".g-xp b"), bo = o.querySelector(".g-ouro b"); if (bx) contar(bx, xp, 1200); if (bo) contar(bo, ouro, 1200); }
  return p.then(() => pulsaTopo(xp, ouro));
}
// Mini: faíscas (douradas para o Ouro, azuis para o XP) saindo do meio da tela até o contador do topo
function ganhoMini(xp, ouro) {
  if (ouro) playMoedas(2); if (xp) playAura(true);
  const camada = document.createElement("div"); camada.className = "fx-mini"; camada.setAttribute("aria-hidden", "true");
  document.body.append(camada);
  const alvo = sel => { const r = document.querySelector(sel)?.getBoundingClientRect(); return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: innerWidth / 2, y: 30 }; };
  const voar = (tipo, n, destino, label) => {
    const fim = alvo(destino), x0 = innerWidth / 2, y0 = innerHeight * .55;
    for (let i = 0; i < n; i++) {
      const el = document.createElement("i"); el.className = tipo; camada.append(el);
      const dx = (Math.random() - .5) * 120, dy = (Math.random() - .5) * 60;
      el.animate([{ transform: `translate(${x0 + dx}px, ${y0 + dy}px) scale(.4)`, opacity: 0 }, { transform: `translate(${x0 + dx * .6}px, ${y0 + dy - 40}px) scale(1)`, opacity: 1, offset: .25 },
        { transform: `translate(${fim.x}px, ${fim.y}px) scale(.5)`, opacity: .2 }], { duration: reduced() ? 300 : 800 + i * 40, easing: "cubic-bezier(.5,0,.6,1)", fill: "forwards" });
    }
    const t = document.createElement("span"); t.className = `mini-txt ${tipo}`; t.textContent = label; camada.append(t);
    t.style.left = `${Math.min(innerWidth - 90, Math.max(8, fim.x - 40))}px`; t.style.top = `${fim.y + 18}px`;
  };
  if (ouro) voar("m-ouro", Math.min(8, 3 + Math.round(ouro / 8)), ".topbar .gold", `+${ouro} Ouro`);
  if (xp) voar("m-xp", Math.min(10, 4 + Math.round(xp / 5)), ".topbar .xpbar", `+${xp} XP`);
  setTimeout(() => pulsaTopo(xp, ouro), reduced() ? 300 : 850);
  setTimeout(() => camada.remove(), 1800);
}

// Sorteio do prêmio da Dungeon de Campo: um medalhão gira no ar (uma face de moeda de ouro, a outra com o símbolo azul
// do Sistema) e cai numa das faces
export function sorteioFx(lado) {
  navigator.vibrate?.([20, 60, 20, 60, 20, 60, 80]);
  const ctx = soundOn() && audio();
  if (ctx) { for (let i = 0; i < 9; i++) tone(ctx, { f: 900 + i * 40, t: i * .17 * (1 + i * .05), d: .05, type: "square", v: .03 });
    tone(ctx, { f: lado === "xp" ? 880 : 1318.5, t: 1.95, d: .7, type: "sine", v: .09 }); }
  return overlay("fx-sorteio", `<div class="fx-dark"></div>
    <div class="fx-type">${typing("[ SISTEMA ] Sorteando a recompensa da Dungeon de Campo.")}</div>
    <div class="medalha-palco"><div class="medalha" style="--fim:${lado === "xp" ? 1980 : 1800}deg">
      <div class="face ouro"><span>◆</span></div><div class="face xp"><span>XP</span></div></div></div>
    <div class="fx-name medalha-res ${lado}">${lado === "xp" ? "XP" : "OURO"}</div>`, 3200);
}

// ---- recompensas: baú, recorde, título, extração de sombra, invocação, portão ---------------------
function playBau(rar) {
  const ctx = soundOn() && audio(); if (!ctx) return;
  [0, .18, .36, .54].forEach(t => tone(ctx, { f: 140, t, d: .09, type: "square", v: .05 })); // chacoalhar
  const acorde = { comum: [523.25, 659.25], raro: [523.25, 659.25, 783.99], epico: [392, 523.25, 659.25, 783.99, 1046.5],
    lendario: [261.63, 392, 523.25, 659.25, 783.99, 1046.5, 1318.5] }[rar] || [523.25];
  acorde.forEach((f, i) => tone(ctx, { f, t: 1.45 + i * .07, d: 1.2, v: .07 }));
  if (rar === "lendario" || rar === "epico") tone(ctx, { f: 2093, t: 1.9, d: 1, type: "sine", v: .05 });
}
function playArise() {
  const ctx = soundOn() && audio(); if (!ctx) return;
  tone(ctx, { f: 55, t: 0, d: 2.2, type: "sawtooth", v: .06, slide: 110 });
  noise(ctx, .2, 1.6, .18);
  tone(ctx, { f: 110, t: 1.6, d: 1.4, type: "sine", v: .3, slide: 55 });
  [196, 233.08, 293.66].forEach(f => tone(ctx, { f, t: 1.8, d: 1.8, v: .05 }));
}
function playPortao() {
  const ctx = soundOn() && audio(); if (!ctx) return;
  tone(ctx, { f: 80, t: 0, d: 2, type: "sawtooth", v: .05, slide: 320 });
  noise(ctx, 0, 2, .12);
  tone(ctx, { f: 659.25, t: 1.6, d: 1, type: "sine", v: .06 });
}
const premiosHtml = l => `<ul class="fx-premios">${l.map((p, i) => `<li style="animation-delay:${(2 + i * .25).toFixed(2)}s">${p}</li>`).join("")}</ul>`;

export function bauFx(rar, nomeRar, cor, premios) {
  navigator.vibrate?.(rar === "lendario" ? [40, 40, 40, 40, 200, 80, 300] : [30, 30, 30, 30, 120]);
  playBau(rar);
  return overlay(`fx-bau r-${rar}`, `<div class="fx-dark"></div>
    <div class="fx-bau-stage" style="--c:${cor}">
      <div class="bau-luz"></div>
      <svg class="bau" viewBox="0 0 120 100" aria-hidden="true">
        <g class="bau-tampa"><path d="M12 46 Q12 16 60 16 Q108 16 108 46 Z" fill="#0b1426" stroke="${cor}" stroke-width="3"/>
          <path d="M30 46 Q30 22 60 22 Q90 22 90 46" fill="none" stroke="${cor}" stroke-opacity=".5" stroke-width="2"/></g>
        <rect x="12" y="46" width="96" height="46" fill="#0b1426" stroke="${cor}" stroke-width="3"/>
        <rect x="12" y="58" width="96" height="5" fill="${cor}" fill-opacity=".35"/>
        <rect x="52" y="48" width="16" height="20" rx="2" fill="${cor}"/><circle cx="60" cy="58" r="3" fill="#04070f"/>
      </svg>
    </div>
    <div class="fx-bau-rar" style="--c:${cor}">${nomeRar.toUpperCase()}</div>
    <div class="fx-burst">${particles(rar === "comum" ? 12 : rar === "raro" ? 24 : 44, cor)}</div>
    ${premiosHtml(premios)}
    <div class="fx-lvl fx-continua">toque para continuar</div>`, 60000);
}

export function recordeFx(nome, de, para) {
  navigator.vibrate?.([50, 40, 120]);
  playLevel();
  return overlay("fx-rec", `${particles(26, "var(--gold)")}<div class="fx-flash" style="background:rgba(255,209,102,.4)"></div>
    <div class="fx-box"><div class="fx-title" style="text-shadow:0 0 14px var(--gold),0 0 40px var(--gold)">NOVO RECORDE</div>
      <div class="fx-rec-nome">${nome}</div>
      <div class="fx-rec-num"><span class="de">${de}</span><span class="seta">→</span><span class="para">${para}</span></div></div>`, 2800);
}

export function tituloFx(nome, nomeRar, cor, rar) {
  const grande = rar === "lendario" || rar === "mitico";
  navigator.vibrate?.(grande ? [80, 50, 80, 50, 300] : [60, 40, 90]);
  grande ? playRank() : playLevel();
  return overlay(`fx-tit${grande ? " grande" : ""}`, `<div class="fx-dark"></div>
    <div class="fx-type">${typing("[ AVISO DO SISTEMA ] Título conquistado.")}</div>
    <div class="fx-tit-nome" style="--c:${cor}">${nome}</div>
    <div class="fx-tit-rar" style="--c:${cor}">${nomeRar.toUpperCase()}</div>
    ${grande ? `<div class="fx-burst">${particles(40, cor)}</div>` : ""}
    <div class="fx-lvl">toque para continuar</div>`, grande ? 5200 : 3600);
}

export function falhaFx(texto, sub = "") {
  navigator.vibrate?.([200]);
  const ctx = soundOn() && audio(); if (ctx) tone(ctx, { f: 180, t: 0, d: .6, type: "sawtooth", v: .08, slide: 70 });
  return overlay("fx-falha", `<div class="fx-dark"></div><div class="fx-falha-txt">${texto}</div><div class="fx-lvl" style="top:calc(50% + 40px);opacity:1">${sub}</div>`, 2400);
}

export function portaoFx(nome, cor, linha, aviso = "[ AVISO DO SISTEMA ] Uma Dungeon se abriu.") {
  navigator.vibrate?.([60, 60, 60, 60, 300]);
  playPortao();
  return overlay("fx-portao", `<div class="fx-dark"></div>
    <div class="fx-type">${typing(aviso)}</div>
    <div class="fx-portal" style="--c:${cor}"></div>
    <div class="fx-name" style="--c:${cor};top:calc(50% + 110px);letter-spacing:.1em;font-size:1.4rem">${nome.toUpperCase()}</div>
    <div class="fx-lvl" style="top:calc(50% + 190px)">${linha}</div>`, 5000);
}

// Mensagem do "Meu porquê" ao abrir o jogo: só o texto, sem foto. ~2 s (um pouco mais se for longa); um toque pula.
export function porqueFx(texto) {
  const ms = Math.min(6000, 2000 + Math.max(0, texto.length - 60) * 40);
  return overlay("fx-porque", `<div class="fx-porque-fundo"></div><div class="fx-porque-caixa">
    <div class="fx-porque-sis">[ O SISTEMA ]</div><div class="fx-porque-txt">${esc(texto)}</div>
    <div class="fx-porque-pular">toque para pular</div></div>`, ms);
}

// Grande Prêmio liberado (3.0): o cadeado do rank treme, racha e estoura, e o prêmio aparece numa moldura de luz.
// Sempre a última animação da subida de rank. url = foto do prêmio (sem foto: o losango do rank).
export function grandePremioFx(rank, nome, url) {
  const cor = RANK_COLORS[rank];
  navigator.vibrate?.([40, 460, 60, 380, 90, 300, 260]);
  const ctx = soundOn() && audio();
  if (ctx) {
    [.95, 1.45, 1.9].forEach((t, i) => { noise(ctx, t, .16, .12 + i * .06); tone(ctx, { f: 170 + i * 30, t, d: .16, type: "square", v: .05 }); }); // o cadeado resiste
    tone(ctx, { f: 160, t: .9, d: 1.5, type: "sawtooth", v: .03, slide: 640 });
    tone(ctx, { f: 80, t: 2.4, d: 1.3, type: "sine", v: .34, slide: 36 }); noise(ctx, 2.4, .8, .34);
    [392, 493.88, 587.33, 783.99, 987.77].forEach((f, i) => tone(ctx, { f, t: 2.7 + i * .1, d: 2.6, v: .06 }));
    [1567.98, 1975.53, 2349.32].forEach((f, i) => tone(ctx, { f, t: 3.3 + i * .14, d: 1, type: "sine", v: .045 }));
  }
  const cacos = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 360 + Math.random() * 14; return `<i style="--a:${a}deg;--d:${120 + Math.random() * 130}px;--s:${6 + Math.random() * 12}px"></i>`; }).join("");
  return overlay("fx-grande", `<div style="display:contents;--c:${cor}"><div class="fx-dark"></div><div class="gpx-raios"></div>
    <div class="fx-type">${typing("[ O SISTEMA ] Um Grande Prêmio foi liberado.")}</div>
    <div class="gpx-cad"><svg viewBox="0 0 120 150" aria-hidden="true"><path class="arco" d="M32 68V44a28 28 0 0 1 56 0v24" fill="none" stroke="currentColor" stroke-width="11"/><path d="M14 66h92v74H14z" fill="#0a0e18" stroke="currentColor" stroke-width="5"/>
      <path class="racha" d="M60 66l-8 20 14 12-12 16 9 26M14 92l20 8 8-8M106 110l-18-6-10 9" fill="none" stroke="#fff" stroke-width="2.5"/><text x="60" y="118" text-anchor="middle" font-size="42" font-weight="800" fill="currentColor">${rank}</text></svg></div>
    <div class="gpx-cacos">${cacos}</div><div class="gpx-clarao"></div>
    <div class="gpx-moldura">${url ? `<img src="${url}" alt="">` : `<span class="gpx-los"><b>${rank}</b></span>`}</div>
    <div class="gpx-nome">${esc(nome)}</div><div class="gpx-sub">Grande Prêmio do rank&nbsp;${rank}<br>É seu, vá buscar</div></div>`, 9000);
}

// Dungeon que se fechou pelo prazo (ou foi perdida): o portal gira, encolhe até um ponto e some num clarão
export function dungeonFechouFx(nome, cor, linha) {
  navigator.vibrate?.([300, 80, 120]);
  const ctx = soundOn() && audio();
  if (ctx) { tone(ctx, { f: 320, t: .2, d: 2, type: "sawtooth", v: .05, slide: 50 }); noise(ctx, .2, 1.8, .08);
    tone(ctx, { f: 90, t: 2.3, d: .8, type: "sine", v: .14, slide: 40 }); }
  return overlay("fx-portao fx-fechou", `<div class="fx-dark"></div>
    <div class="fx-type">${typing("[ AVISO DO SISTEMA ] A Dungeon se fechou.")}</div>
    <div class="fx-portal" style="--c:${cor}"></div><div class="fx-fechou-onda" style="--c:${cor}"></div>
    <div class="fx-name" style="--c:#8b95a8;top:calc(50% + 110px);letter-spacing:.1em;font-size:1.4rem">${nome.toUpperCase()}</div>
    <div class="fx-lvl" style="top:calc(50% + 190px)">${linha}</div>`, 5200);
}

// ---- extração de sombra por grau (quanto mais alto o grau, mais camadas e mais tempo) ----
const EX = {
  soldado: { dur: 3.4, v: { dp: .1, dc: .2, df: .3, dsd: .6, ds: 1, do: 1.6, dn: 2, dfim: 2.6 } },
  elite: { dur: 4.4, v: { dp: .1, dc: .2, dr: .3, df: .6, dsd: 1, ds: 1.2, do: 2.2, dn: 2.6, dfim: 3.4 }, part: [2.2, 22] },
  cavaleiro: { dur: 5.4, metal: 1, v: { dp: .1, dc: .2, dk: .3, dpi: .8, df: .8, dsd: 1.2, ds: 1.4, do: 2.6, dg: 2.9, dw: 2.8, dn: 3.2, dfim: 4 }, part: [2.8, 26] },
  comandante: { dur: 6.8, treme: 1, v: { dp: .1, dc: .2, dr: .4, dl: .9, dt: 1.5, df: 1.4, dsd: 1.6, ds: 1.9, do: 3.4, dw: 3.4, dn: 4, dfim: 4.8 }, part: [3.4, 40] },
  marechal: { dur: 9, treme: 1, ouro: 1, msg: true,
    v: { dp: 2, dc: 2, dr: 2, dpi: 2.6, dt: 3, df: 3, dsd: 3.2, ds: 2, da: 5.2, do: 5.6, dco: 6, dcl: 6, dw: 6, dn: 6.4, dfim: 7.4 }, part: [1.8, 70] },
};
const runaSvg = c => `<svg viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="${c}" stroke-width="2"><circle cx="100" cy="100" r="94" stroke-opacity=".9"/><circle cx="100" cy="100" r="80" stroke-dasharray="6 6" stroke-opacity=".7"/><circle cx="100" cy="100" r="50" stroke-opacity=".6"/>
  <polygon points="100,22 168,140 32,140" stroke-opacity=".7"/><polygon points="100,178 32,60 168,60" stroke-opacity=".7"/></g>
  ${Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, x = 100 + 87 * Math.cos(a), y = 100 + 87 * Math.sin(a);
    return `<rect x="${(x - 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" width="4" height="10" fill="${c}" transform="rotate(${i * 22.5} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }).join("")}</svg>`;
// No lugar do círculo mágico do Necromante: pegadas em roda (Ranger), mira (Assassino), escudos (Tanque), giz e letras (Mago)
const roda = (n, r, f) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${i * 360 / n} 100 100) translate(100 ${100 - r})">${f(i)}</g>`).join("");
const RUNA_CLASSE = {
  ranger: c => `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="66" fill="none" stroke="${c}" stroke-opacity=".5" stroke-dasharray="2 7" stroke-width="2"/>${roda(12, 84, i => `<g fill="${c}" fill-opacity=".85" transform="rotate(90) translate(0 ${i % 2 ? 5 : -5}) scale(.7)"><ellipse cx="0" cy="4" rx="7" ry="6"/><circle cx="-7" cy="-5" r="2.600"/><circle cx="-2.600" cy="-9" r="2.600"/><circle cx="2.600" cy="-9" r="2.600"/><circle cx="7" cy="-5" r="2.600"/></g>`)}</svg>`,
  assassino: c => `<svg viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="${c}" stroke-width="2"><circle cx="100" cy="100" r="92"/><circle cx="100" cy="100" r="62" stroke-opacity=".6"/><path d="M100 2V52M100 148V198M2 100H52M148 100H198" stroke-width="3"/><path d="M30 100C60 60 140 60 170 100C140 140 60 140 30 100Z" stroke-opacity=".7"/></g>${roda(36, 86, i => `<path d="M0 0V${i % 3 ? 5 : 10}" stroke="${c}" stroke-width="1.500"/>`)}</svg>`,
  tanque: c => `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="58" fill="none" stroke="${c}" stroke-width="2" stroke-opacity=".6"/><path d="M92 30H108V92H170V108H108V170H92V108H30V92H92Z" fill="none" stroke="${c}" stroke-width="2" stroke-opacity=".7"/>${roda(12, 82, () => `<path d="M-13 -9C-6 -9 -3 -11 0 -13C3 -11 6 -9 13 -9C13 4 8 11 0 15C-8 11 -13 4 -13 -9Z" fill="${c}" fill-opacity=".22" stroke="${c}" stroke-width="2"/>`)}</svg>`,
  mago: c => `<svg viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="${c}" stroke-width="2.600" stroke-linecap="round" stroke-dasharray="26 2 40 3"><circle cx="100" cy="100" r="94"/><circle cx="100" cy="100" r="72"/><path d="M100 28L162 136H38ZM100 172L38 64H162Z" stroke-opacity=".8"/></g>${roda(12, 78, i => `<text text-anchor="middle" font-size="13" font-family="serif" fill="${c}">${"אמתבגדהוזחטי"[i]}</text>`)}</svg>`,
};
const circulo = c => (RUNA_CLASSE[K().id] || runaSvg)(c);
const rachSvg = c => `<svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="${c}" stroke-width="1.6" style="filter:drop-shadow(0 0 3px ${c})">
  <polyline points="100,40 70,44 52,38 20,46"/><polyline points="100,40 128,46 150,38 186,48"/><polyline points="100,40 88,54 80,60"/><polyline points="100,40 114,55 122,60"/><polyline points="100,40 60,30 40,32"/><polyline points="100,40 140,30 166,33"/></g></svg>`;
const raioSvg = c => `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="${c}" stroke-width=".9">
  <polyline points="18,0 24,18 17,26 26,44 20,58"/><polyline points="84,0 76,16 84,24 74,42 80,54"/><polyline points="50,0 54,10 47,17 53,28"/></g></svg>`;
function somExtracao(k, v) {
  const c = soundOn() && audio(); if (!c) return;
  noise(c, v.df, 1.6, .12); tone(c, { f: 60, t: v.dsd, d: 1.4, type: "sawtooth", v: .05, slide: 120 });
  tone(c, { f: 880, t: v.do, d: .5, type: "sine", v: .06 });
  if (k !== "soldado") [392, 466.16, 587.33].forEach((f, i) => tone(c, { f, t: v.dn + i * .08, d: 1.4, v: .05 }));
  if (v.dg || v.dw) tone(c, { f: 2637, t: v.dg || v.dw, d: .6, type: "sine", v: .05 });
  if (v.dt) { tone(c, { f: 70, t: v.dt, d: 1.3, type: "sine", v: .35, slide: 36 }); noise(c, v.dt, 1, .3); }
  if (k === "marechal") {
    [261.63, 329.63, 392, 523.25, 659.25, 783.99].forEach((f, i) => tone(c, { f, t: v.dcl + i * .1, d: 2.4, v: .06 }));
    [1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(c, { f, t: v.dco + i * .12, d: .8, type: "sine", v: .04 }));
  }
}
// grau: soldado | elite | cavaleiro | comandante | marechal. arte: SVG da peça (arte-colecao.arteCol).
export function extracaoFx({ grau, arte, nome, sub, cor, faixa = "", palavra = K().palavra.toUpperCase() }) {
  const T = EX[grau] || EX.soldado, v = T.v;
  navigator.vibrate?.(grau === "marechal" ? [80, 60, 80, 60, 400] : grau === "comandante" ? [80, 60, 300] : [60]);
  somExtracao(grau, v);
  const vars = Object.entries(v).map(([a, x]) => `--${a}:${x}s`).join(";");
  const camadas = [];
  if (grau === "marechal") camadas.push(`<div class="ex-raios"></div>`);
  if (v.dpi) camadas.push(`<div class="ex-pilar"></div>`);
  if (v.dr) camadas.push(`<div class="ex-runa">${circulo(cor)}</div>`);
  if (grau === "comandante" || grau === "marechal") camadas.push(`<div class="ex-runa r2">${circulo(cor)}</div>`);
  if (v.dk) camadas.push(`<div class="ex-rach">${rachSvg(cor)}</div>`);
  if (v.dl) camadas.push(`<div class="ex-raio">${raioSvg(cor)}</div>`);
  camadas.push(`<div class="ex-chao"></div><div class="ex-fum f1"></div><div class="ex-fum f2"></div><div class="ex-fum f3"></div><div class="ex-fig">${arte}</div>`);
  if (v.dg) camadas.push(`<div class="ex-glint"></div>`);
  if (v.dw) camadas.push(`<div class="ex-onda"></div><div class="ex-onda o2"></div>`);
  const [p0, pn] = T.part || [0, 0];
  const part = Array.from({ length: pn }, () => { const sz = 2 + Math.random() * 4, d = 1.6 + Math.random() * 2.4;
    return `<i style="left:${(Math.random() * 100).toFixed(1)}%;width:${sz.toFixed(1)}px;height:${sz.toFixed(1)}px;animation-duration:${d.toFixed(2)}s;animation-delay:${(p0 + Math.random() * (grau === "marechal" ? 6 : 1.4)).toFixed(2)}s"></i>`; }).join("");
  let i = 0;
  const txtMsg = `[ O SISTEMA ] ${K().t.final}: presença confirmada.`;
  const msg = T.msg ? `<div class="ex-msg">${[...txtMsg].map(ch => `<span style="animation-delay:${(i++ * .035).toFixed(3)}s">${ch === " " ? "&nbsp;" : ch}</span>`).join("")}</div>` : "";
  return overlay(`fx-ex ex-${K().id}${T.treme ? " treme" : ""}${T.metal ? " metal" : ""}${T.ouro ? " ouro" : ""}`, `<div class="ex-cfg" style="--c:${cor};${vars}">
    <div class="ex-fundo"></div>${msg}<div class="ex-palavra">${palavra}</div><div class="ex-cena">${camadas.join("")}</div>
    <div class="ex-part">${part}</div>${v.dcl ? `<div class="ex-clarao"></div>` : ""}
    <div class="ex-placa">${faixa ? `<div class="ex-faixa">${faixa}</div>` : ""}<div class="ex-nome">${nome}</div><div class="ex-sub">${sub}</div></div>
    <div class="ex-toque">toque para continuar</div></div>`, (T.dur + 3) * 1000);
}

// ---- Salão dos Artefatos -----------------------------------------------------------------------------
// Som de cada item (sintetizado): o tipo dá o timbre e a posição no catálogo dá a nota, então cada um soa diferente.
// arma = corte metálico; livro = acorde baixo com brilho; anel = sino; manto = sopro grave; Lendário = impacto + acorde.
export function playItem(it, i = 0) {
  const ctx = soundOn() && audio(); if (!ctx) return;
  const base = 196 * 2 ** ((i % 12) / 12); // uma nota diferente por item
  if (it.slot === "arma") { noise(ctx, 0, .25, .25); tone(ctx, { f: base * 4, t: .08, d: .5, type: "sine", v: .1, slide: base * 4.2 }); tone(ctx, { f: base * 6, t: .1, d: .35, type: "sine", v: .05 }); }
  if (it.slot === "livro") { [1, 1.25, 1.5].forEach((m, k) => tone(ctx, { f: base * m, t: k * .06, d: 1, v: .07 })); [4, 5, 6].forEach((m, k) => tone(ctx, { f: base * m, t: .35 + k * .1, d: .5, type: "sine", v: .03 })); }
  if (it.slot === "anel") { tone(ctx, { f: base * 4, d: 1.4, type: "sine", v: .12 }); tone(ctx, { f: base * 4 * 2.76, d: .9, type: "sine", v: .04 }); tone(ctx, { f: base * 6, t: .2, d: 1, type: "sine", v: .05 }); }
  if (it.slot === "manto") { noise(ctx, 0, .8, .18); tone(ctx, { f: base / 2, d: 1, type: "sine", v: .15, slide: base / 3 }); }
  if (it.rar === "lendario") { tone(ctx, { f: 65, t: .05, d: 1.2, type: "sine", v: .3, slide: 40 }); [1, 1.26, 1.5, 2].forEach(m => tone(ctx, { f: base * m, t: .3, d: 1.8, v: .05 })); }
}

// Item do Salão dos Artefatos obtido (Portão, mudança de classe)
export function itemFx({ arte, nome, sub, cor, lendario = false, item = null }) {
  navigator.vibrate?.(lendario ? [80, 50, 80, 50, 400] : [60, 40, 120]);
  lendario ? playRank() : item ? playItem(item) : playLevel();
  return overlay(`fx-item${lendario ? " lendario" : ""}`, `<div class="fx-dark"></div>
    <div class="fx-type">${typing("[ AVISO DO SISTEMA ] Item obtido para o Salão dos Artefatos.")}</div>
    <div class="fx-item-arte" style="--c:${cor}">${arte}</div>
    <div class="fx-item-nome" style="--c:${cor}">${nome}</div>
    <div class="fx-item-sub" style="--c:${cor}">${sub.toUpperCase()}</div>
    ${lendario ? `<div class="fx-burst">${particles(40, cor)}</div>` : ""}
    <div class="fx-lvl">toque para continuar</div>`, lendario ? 5600 : 4200);
}

// ---- evolução de uma sombra ---------------------------------------------------------------
// Bipes cada vez mais rápidos enquanto a silhueta pisca; impacto e acorde na revelação (aos 4,4 s).
export function playEvolucao() {
  const ctx = soundOn() && audio(); if (!ctx) return;
  const notas = [392, 440, 494, 523.25];
  let t = 1.2, gap = .55;
  for (let i = 0; t < 4.35; i++) { tone(ctx, { f: notas[i % 4] * (1 + Math.floor(i / 4) * .25), t, d: .12, v: .06, type: "square" }); t += gap; gap = Math.max(.06, gap * .82); }
  tone(ctx, { f: 70, t: 4.4, d: 1.1, type: "sine", v: .3, slide: 40 }); noise(ctx, 4.4, .6, .25);
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(ctx, { f, t: 4.5 + i * .08, d: 1.3, v: .07 }));
}
export function evolucaoFx({ arteDe, artePara, nome, para, cor }) {
  navigator.vibrate?.([50, 80, 50, 80, 50, 60, 50, 40, 400]);
  playEvolucao();
  return overlay("fx-evo", `<div class="fx-dark"></div>
    <div class="fx-type">${typing(`[ AVISO DO SISTEMA ] ${nome} está evoluindo…`)}</div>
    <div class="fx-evo-palco" style="--c:${cor}"><div class="fx-evo-a">${arteDe}</div><div class="fx-evo-b">${artePara}</div><div class="fx-evo-flash"></div></div>
    <div class="fx-evo-txt" style="--c:${cor}">${nome} evoluiu para ${para}!</div>
    <div class="fx-lvl">toque para continuar</div>`, 8200);
}

// ---- trilha escolhida: animação e som próprios de cada trilha ------------------------------
// Calistenia: a barra se desenha e a silhueta sobe numa barra, com impacto metálico.
// Corrida: contagem 3, 2, 1, pegadas acendendo e a largada com rastro de luz.
export function playTrilha(id) {
  const ctx = soundOn() && audio(); if (!ctx) return;
  if (id === "corrida") {
    [0.6, 1.2, 1.8].forEach(t => tone(ctx, { f: 440, t, d: .16, type: "square", v: .07 }));
    tone(ctx, { f: 880, t: 2.4, d: .5, type: "square", v: .08 }); noise(ctx, 2.4, .7, .3);
    [392, 523.25, 659.25, 783.99].forEach((f, i) => tone(ctx, { f, t: 2.6 + i * .07, d: 1.2, v: .06 }));
    return;
  }
  noise(ctx, .3, .5, .12);
  tone(ctx, { f: 160, t: 1.2, d: .7, type: "sawtooth", v: .05, slide: 520 });
  noise(ctx, 1.9, .35, .35); tone(ctx, { f: 1250, t: 1.9, d: .9, type: "sine", v: .08 }); tone(ctx, { f: 1870, t: 1.92, d: .6, type: "sine", v: .04 });
  [261.63, 329.63, 392, 523.25].forEach((f, i) => tone(ctx, { f, t: 2.3 + i * .07, d: 1.4, v: .06 }));
}
// Nas combinadas (id "cal-21", "aca-42"…), a cena é a da força e as pegadas da corrida acendem no chão.
export function trilhaFx({ id: trilha, nome, icone = "", fase = "", rank = "", cor = "var(--glow)" }) {
  const id = /^cal/.test(trilha) ? "calistenia" : /^aca/.test(trilha) ? "academia" : /^corrida/.test(trilha) ? "corrida" : trilha, combo = /^(cal|aca)-\d/.test(trilha);
  navigator.vibrate?.(id === "corrida" ? [40, 560, 40, 560, 40, 560, 300] : [60, 1800, 200]);
  playTrilha(id);
  const cena = id === "calistenia" ? `<svg class="tr-svg" viewBox="0 0 240 220" aria-hidden="true">
      <path class="tr-barra" d="M30 205 V40 H210 V205" fill="none" stroke="${cor}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      <path class="tr-braco tr-be" d="M106 40 L110 96" stroke="${cor}" stroke-width="5" stroke-linecap="round" fill="none"/>
      <path class="tr-braco tr-bd" d="M134 40 L130 96" stroke="${cor}" stroke-width="5" stroke-linecap="round" fill="none"/>
      <g class="tr-corpo"><circle cx="120" cy="78" r="13" fill="#04060c" stroke="${cor}" stroke-width="2"/>
        <path d="M106 96 H134 L131 150 H109 Z" fill="#04060c" stroke="${cor}" stroke-width="2"/>
        <path d="M113 150 L111 198 M127 150 L129 198" stroke="${cor}" stroke-width="6" stroke-linecap="round" fill="none"/></g>
      <circle class="tr-impacto" cx="120" cy="40" r="10" fill="none" stroke="#fff" stroke-width="3"/></svg>`
    : id === "corrida" ? `<svg class="tr-svg" viewBox="0 0 240 220" aria-hidden="true">
      <path class="tr-chao" d="M10 182 H230" stroke="${cor}" stroke-width="3" fill="none"/>
      <path d="M40 150 V200" stroke="#fff" stroke-width="4" stroke-dasharray="6 6" fill="none"/>
      ${[0, 1, 2, 3, 4, 5].map(i => `<ellipse class="tr-pe" cx="${66 + i * 28}" cy="${i % 2 ? 176 : 166}" rx="9" ry="4.5" fill="${cor}" style="animation-delay:${0.7 + i * .25}s"/>`).join("")}
      <path class="tr-rastro" d="M40 140 H232" stroke="${cor}" stroke-width="5" stroke-linecap="round" fill="none"/></svg>
      <div class="tr-conta">${["3", "2", "1", "LARGADA!"].map((n, i) => `<span style="animation-delay:${0.6 + i * .6}s">${n}</span>`).join("")}</div>`
    : id === "academia" ? `<svg class="tr-svg" viewBox="0 0 240 220" aria-hidden="true">
      <path class="tr-chao" d="M20 205 H220" stroke="${cor}" stroke-width="3" fill="none"/>
      <g class="tr-atleta"><circle cx="120" cy="88" r="13" fill="#04060c" stroke="${cor}" stroke-width="2"/>
        <path d="M107 104 H133 L130 158 H110 Z" fill="#04060c" stroke="${cor}" stroke-width="2"/>
        <path d="M114 158 L106 203 M126 158 L134 203" stroke="${cor}" stroke-width="6" stroke-linecap="round" fill="none"/></g>
      <path class="tr-braco tr-ae" d="M108 108 L90 112" stroke="${cor}" stroke-width="5" stroke-linecap="round" fill="none"/>
      <path class="tr-braco tr-ad" d="M132 108 L150 112" stroke="${cor}" stroke-width="5" stroke-linecap="round" fill="none"/>
      <g class="tr-peso"><path d="M50 112 H190" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
        ${[[56, 30], [68, 22], [172, 22], [182, 30]].map(([x, h]) => `<rect x="${x - 4}" y="${112 - h}" width="9" height="${h * 2}" rx="2" fill="#04060c" stroke="${cor}" stroke-width="2.5"/>`).join("")}</g>
      <circle class="tr-impacto" cx="120" cy="52" r="10" fill="none" stroke="#fff" stroke-width="3"/></svg>`
    : `<div class="tr-icone">${icone}</div>`;
  return overlay(`fx-trilha tr-${id}`, `<div class="fx-dark"></div>
    <div class="fx-type">${typing("[ AVISO DO SISTEMA ] Trilha escolhida.")}</div>
    <div class="tr-cena" style="--c:${cor}">${cena}${combo ? `<svg class="tr-passos" viewBox="0 0 240 30" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<ellipse class="tr-pe" cx="${22 + i * 28}" cy="${i % 2 ? 20 : 10}" rx="9" ry="4.5" fill="${cor}" style="animation-delay:${1.6 + i * .2}s"/>`).join("")}</svg>` : ""}</div>
    <div class="tr-nome" style="--c:${cor}">${nome.toUpperCase()}</div>
    ${fase ? `<div class="tr-sub">Fase ${fase}${rank ? ` · rumo ao rank ${rank}` : ""}</div>` : ""}
    <div class="fx-lvl">toque para continuar</div>`, 5400);
}

// ---- séries da missão: som e efeito a cada quadradinho ---------------------------------------
// no alvo = "ding" brilhante e faísca verde; abaixo do alvo = "tok" grave e faísca âmbar; desmarcar = clique seco.
// Fechou todas as séries de um exercício = pequeno acorde; fechou o treino inteiro = fanfarra curta.
export function playSerie(estado, extra = null) {
  const ctx = soundOn() && audio(); if (!ctx) return;
  if (estado === "on") { tone(ctx, { f: 1046.5, d: .18, type: "sine", v: .12 }); tone(ctx, { f: 1568, t: .03, d: .14, type: "sine", v: .05 }); }
  else if (estado === "low") tone(ctx, { f: 330, d: .13, type: "triangle", v: .13, slide: 250 });
  else noise(ctx, 0, .04, .12);
  if (extra === "exercicio") [784, 987.8, 1174.7].forEach((f, i) => tone(ctx, { f, t: .12 + i * .06, d: .3, type: "sine", v: .07 }));
  if (extra === "treino") {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(ctx, { f, t: .15 + i * .09, d: .35, v: .09 }));
    [523.25, 659.25, 783.99].forEach(f => tone(ctx, { f, t: .55, d: 1.1, v: .06 }));
  }
}
export function serieFx(el, estado, extra = null) {
  navigator.vibrate?.(extra === "treino" ? [50, 40, 140] : extra === "exercicio" ? 40 : estado === "low" ? [10, 30, 10] : estado === "on" ? 15 : 0);
  playSerie(estado, extra);
  if (reduced() || estado === "off") return;
  const fx = document.createElement("span");
  fx.className = `set-fx ${estado}`;
  fx.innerHTML = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * Math.PI * 2 + Math.random() * .5;
    return `<i style="--dx:${Math.round(Math.cos(a) * 26)}px;--dy:${Math.round(Math.sin(a) * 22)}px"></i>`; }).join("");
  el.append(fx); setTimeout(() => fx.remove(), 700);
  if (extra) {
    const li = el.closest("li"); li?.classList.remove("ex-ok"); void li?.offsetWidth; li?.classList.add("ex-ok");
    if (extra === "treino") el.closest(".list")?.classList.add("treino-ok");
  }
}

// ---- missão concluída (ao bater o ponto de saída), antes de nível e rank -----------------------
// Perfeita = todas as séries no alvo (verde, faíscas e arpejo). Concluída = com séries abaixo do alvo ou sem marcar
// (âmbar, só o selo e duas notas). Curta (~2 s) e pulável.
export function playMissao(perfeita) {
  const ctx = soundOn() && audio(); if (!ctx) return;
  if (perfeita) {
    [659.25, 783.99, 987.77, 1318.5].forEach((f, i) => tone(ctx, { f, t: .35 + i * .08, d: .4, type: "sine", v: .1 }));
    [1975.5, 2637].forEach((f, i) => tone(ctx, { f, t: .75 + i * .1, d: .5, type: "sine", v: .04 }));
  } else {
    tone(ctx, { f: 392, t: .35, d: .35, v: .1 }); tone(ctx, { f: 523.25, t: .5, d: .6, v: .1 });
  }
}
export function missaoFx(w) {
  const s = w.series || {}, especial = !!w.plano?.modo, perfeita = !!w.hit;
  const sub = especial ? `${w.plano.titulo} concluído`
    : perfeita ? `Todas as ${s.total} séries no alvo · a carga sobe`
    : s.feitas >= s.total ? `${s.baixas} série${s.baixas > 1 ? "s" : ""} abaixo do alvo · ${w.etapa ? `${w.exAlvo.verdes} de ${w.exAlvo.total} exercícios no alvo: conta para a etapa` : "a carga se mantém"}`
    : `${s.feitas || 0} de ${s.total} séries marcadas`;
  const cor = perfeita ? "var(--ok)" : especial ? "var(--glow)" : "var(--warn)";
  navigator.vibrate?.(perfeita ? [40, 60, 40, 60, 160] : [40, 80, 120]);
  playMissao(perfeita);
  return overlay(`fx-missao${perfeita ? " perfeita" : ""}`, `<div class="fx-dark"></div>
    <div class="ms-selo" style="--c:${cor}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="ms-anel" cx="50" cy="50" r="42"/><path class="ms-check" d="M30 52 L45 66 L71 37"/></svg></div>
    <div class="ms-tit" style="--c:${cor}">${perfeita ? "MISSÃO PERFEITA" : "MISSÃO CONCLUÍDA"}</div>
    <div class="ms-sub">${sub}</div>
    ${perfeita ? `<div class="fx-burst">${particles(26, "var(--ok)")}</div>` : ""}`, perfeita ? 2600 : 2100);
}

// ---- abertura da aba Missão: o personagem da classe ---------------------------------------------
// A imagem é a que o jogador escolheu no Perfil (só no aparelho, ver abertura.js); sem ela, icons/classes/<classe>.png;
// sem essa, uma silhueta desenhada aqui. Completa na primeira vez do dia
// (com som); depois, uma versão curta e silenciosa. Pulável com um toque.
const silhuetaPadrao = `<svg class="ma-svg" viewBox="0 0 100 120" aria-hidden="true">
  <path d="M50 14 C58 14 63 20 63 28 C63 35 59 40 55 42 C65 44 74 50 77 58 L81 84 C82 96 76 106 72 120 L28 120 C24 106 18 96 19 84 L23 58 C26 50 35 44 45 42 C41 40 37 35 37 28 C37 20 42 14 50 14 Z"
    fill="#04060c" stroke="var(--glow)" stroke-width="1.2"/>
  <ellipse cx="45.5" cy="29" rx="2.4" ry="1.2" fill="var(--glow)"/><ellipse cx="54.5" cy="29" rx="2.4" ry="1.2" fill="var(--glow)"/></svg>`;
export function missaoAberturaFx({ classe = "sem-classe", texto = "", completa = true, img = null, centro = .5 }) {
  if (completa) {
    const ctx = soundOn() && audio();
    if (ctx) { noise(ctx, 0, .5, .1); tone(ctx, { f: 523.25, t: .55, d: .3, type: "sine", v: .07 }); tone(ctx, { f: 783.99, t: .7, d: .5, type: "sine", v: .07 }); }
    navigator.vibrate?.(30);
  }
  return overlay(`fx-mab${completa ? "" : " curta"}`, `<div class="fx-dark"></div>
    <div class="ma-luz"></div>
    <div class="ma-char${img ? " foto" : ""}">${silhuetaPadrao}<img class="ma-img" src="${img || `icons/classes/${classe}.png`}" alt="" onerror="this.remove()"${img ? ` style="--dx:${Math.max(-20, Math.min(20, (.5 - centro) * 100)).toFixed(1)}%"` : ""}></div>
    <div class="ma-sys">[ O SISTEMA ]</div>
    <div class="ma-tit">MISSÃO DIÁRIA</div>
    ${texto ? `<div class="ma-sub">${texto.replace(/[<>&]/g, "")}</div>` : ""}`, completa ? 2600 : 900);
}
