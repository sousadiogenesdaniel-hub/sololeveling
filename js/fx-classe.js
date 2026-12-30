// Efeitos das classes: o gesto que conquista cada peça, as cenas (mudança de classe, formas do item, peça final),
// o crítico do Assassino e a chegada do chefe no poder da semana.
import { esc } from "./util.js";
import { overlay, audio, soundOn, tone, noise, typing, particles, reduced } from "./fx.js";
import { K } from "./classes.js";
import { arteCol } from "./arte-colecao.js";
import { arteItem } from "./arte-itens.js";
import { cenario } from "./arte/cenarios.js";
import { ezerCorpo } from "./arte/ezer.js";
import { RUNAS } from "./arte/mago.js";

const som = f => { const c = soundOn() && audio(); if (c) f(c); };
const vibra = p => navigator.vibrate?.(p);

// ---- os gestos -----------------------------------------------------------------------------------
// Cada classe pede um gesto antes da tentativa: segurar (Ranger), bater três vezes (Assassino), erguer o escudo
// (Tanque) e desenhar a runa (Mago). O do Necromante é o próprio toque no botão. Gesto errado não gasta tentativa:
// é só repetir. "Fazer por mim" existe para quem não consegue fazer o gesto.
const DICA = {
  segurar: ["Segure o dedo na pegada por 2 segundos, sem pressa.", "Calma. Você se mexeu cedo demais: chegue perto de novo."],
  bater: ["Bata três vezes na porta, no mesmo ritmo.", "Não era esse o ritmo. Bata de novo, sem correr."],
  erguer: ["Arraste o escudo para cima, até a altura dos olhos.", "O escudo desceu. Erga de novo, até o fim."],
  runa: ["Desenhe a runa na testa, seguindo o risco apagado.", "O traço fugiu. Pode desenhar de novo."],
};
const palco = {
  segurar: () => `<div class="gs-alvo gs-segurar"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88" class="gs-trilho"/><circle cx="100" cy="100" r="88" class="gs-anel" pathLength="100"/><g class="gs-pata"><ellipse cx="100" cy="122" rx="34" ry="28"/><ellipse cx="62" cy="84" rx="12" ry="17"/><ellipse cx="86" cy="64" rx="12" ry="18"/><ellipse cx="114" cy="64" rx="12" ry="18"/><ellipse cx="138" cy="84" rx="12" ry="17"/></g></svg></div>`,
  bater: () => `<div class="gs-alvo gs-bater"><svg viewBox="0 0 200 240" aria-hidden="true"><path d="M40 236V70C40 10 160 10 160 70V236Z" class="gs-porta"/><path d="M58 226V76C58 34 142 34 142 76V226Z" class="gs-porta2"/><path d="M100 36V226M58 120H142" class="gs-risco"/><circle cx="100" cy="98" r="13" class="gs-argola"/><circle cx="130" cy="150" r="4" class="gs-luz"/></svg><div class="gs-toques"><i></i><i></i><i></i></div></div>`,
  erguer: () => `<div class="gs-alvo gs-erguer"><div class="gs-linha-alvo"></div><div class="gs-escudo">${arteItem({ ...K().item, slot: "manto", rar: "raro", forma: K().item.formas ? "S" : null }, { tam: 190 })}</div></div>`,
  runa: rank => `<div class="gs-alvo gs-runa"><svg viewBox="-10 -10 120 120" aria-hidden="true"><path d="M12 -4C30 -12 70 -12 88 -4C104 30 104 70 88 104C70 112 30 112 12 104C-4 70 -4 30 12 -4Z" class="gs-testa"/><path class="gs-olho" d="M20 97Q30 90 42 98Q30 104 20 97ZM80 97Q70 90 58 98Q70 104 80 97Z"/><path d="${RUNAS[rank].d}" class="gs-guia"/><path class="gs-traco" d=""/><circle class="gs-inicio" cx="${RUNAS[rank].pontos[0][0]}" cy="${RUNAS[rank].pontos[0][1]}" r="5"/></svg></div>`,
};
export function gestoFx({ rank = "D", cor = "var(--glow)", titulo = "", sub = "", arte = "", chance = "" } = {}) {
  const c = K(), tipo = c.gesto.tipo;
  if (tipo === "toque") return Promise.resolve(true);
  return new Promise(resolve => {
    const o = document.createElement("div");
    o.className = `fx fx-gesto g-${tipo} ex-${c.id}`; o.style.setProperty("--c", cor); o.setAttribute("role", "dialog"); o.setAttribute("aria-label", c.t.acao);
    o.innerHTML = `<div class="gs-fundo">${cenario(c.id, rank)}</div><button type="button" class="gs-fechar" aria-label="Cancelar">×</button>
      <div class="gs-topo"><div class="gs-tit">${titulo}</div><div class="gs-sub">${sub}</div></div>
      ${arte ? `<div class="gs-vulto">${arte}</div>` : ""}${palco[tipo](rank)}
      <div class="gs-base"><div class="gs-dica" aria-live="polite">${DICA[tipo][0]}</div>${chance ? `<div class="gs-chance">${chance}</div>` : ""}<button type="button" class="gs-auto">Fazer por mim</button></div>`;
    document.body.append(o);
    const alvo = o.querySelector(".gs-alvo"), dica = o.querySelector(".gs-dica");
    let fim = false;
    const sair = ok => { if (fim) return; fim = true; removeEventListener("popstate", volta); o.classList.add(ok ? "ok" : "out"); if (ok) vibra([30, 30, 80]); setTimeout(() => { o.remove(); resolve(ok); }, ok ? 420 : 200); };
    const volta = () => sair(false);
    const errou = () => { dica.textContent = DICA[tipo][1]; o.classList.remove("errou"); void o.offsetWidth; o.classList.add("errou"); vibra(40); };
    addEventListener("popstate", volta);
    o.querySelector(".gs-fechar").onclick = () => sair(false);
    o.querySelector(".gs-auto").onclick = () => sair(true);
    alvo.addEventListener("contextmenu", e => e.preventDefault());
    if (tipo === "segurar") {
      const ms = c.gesto.ms || 2000, anel = o.querySelector(".gs-anel"); let t0 = 0, raf = 0, x0 = 0, y0 = 0;
      const solta = () => { if (!t0) return; t0 = 0; cancelAnimationFrame(raf); anel.style.strokeDashoffset = 100; o.classList.remove("segurando"); errou(); };
      const passo = now => { if (!t0) return; const p = Math.min(1, (now - t0) / ms); anel.style.strokeDashoffset = 100 - p * 100; if (p >= 1) { t0 = 0; return sair(true); } raf = requestAnimationFrame(passo); };
      alvo.onpointerdown = e => { t0 = performance.now(); x0 = e.clientX; y0 = e.clientY; alvo.setPointerCapture?.(e.pointerId); o.classList.add("segurando"); som(k => tone(k, { f: 98, d: ms / 1000, type: "sine", v: .08, slide: 196 })); raf = requestAnimationFrame(passo); };
      alvo.onpointermove = e => { if (t0 && Math.hypot(e.clientX - x0, e.clientY - y0) > 60) solta(); };
      alvo.onpointerup = alvo.onpointercancel = solta;
    } else if (tipo === "bater") {
      const n = c.gesto.toques || 3, luzes = [...o.querySelectorAll(".gs-toques i")]; let batidas = [], timer = 0;
      alvo.onpointerdown = () => {
        batidas.push(performance.now()); luzes[batidas.length - 1]?.classList.add("on"); vibra(25);
        o.classList.remove("toc"); void o.offsetWidth; o.classList.add("toc");
        som(k => { tone(k, { f: 150, d: .12, type: "square", v: .12, slide: 90 }); noise(k, 0, .06, .2); });
        clearTimeout(timer);
        const zera = () => { batidas = []; luzes.forEach(l => l.classList.remove("on")); errou(); };
        if (batidas.length < n) { timer = setTimeout(zera, 1600); return; }
        const gaps = batidas.slice(1).map((t, i) => t - batidas[i]);
        Math.max(...gaps) <= Math.min(...gaps) * 2.2 && Math.min(...gaps) >= 120 ? sair(true) : zera();
      };
    } else if (tipo === "erguer") {
      const esc2 = o.querySelector(".gs-escudo"); let y0 = null, max = 0;
      const alcance = () => Math.min(230, innerHeight * .3);
      alvo.onpointerdown = e => { y0 = e.clientY; max = 0; alvo.setPointerCapture?.(e.pointerId); };
      alvo.onpointermove = e => { if (y0 == null) return; max = Math.max(0, Math.min(alcance(), y0 - e.clientY)); esc2.style.transform = `translateY(${-max}px)`; o.style.setProperty("--p", max / alcance());
        if (max >= alcance()) { y0 = null; som(k => { tone(k, { f: 70, d: .8, type: "sine", v: .35, slide: 40 }); noise(k, 0, .3, .3); }); sair(true); } };
      alvo.onpointerup = alvo.onpointercancel = () => { if (y0 == null) return; y0 = null; esc2.style.transform = ""; o.style.setProperty("--p", 0); errou(); };
    } else if (tipo === "runa") {
      const svg = alvo.querySelector("svg"), traco = o.querySelector(".gs-traco"), alvos = RUNAS[rank].pontos; let pts = null;
      const p = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 120 - 10, (e.clientY - r.top) / r.height * 120 - 10]; };
      alvo.onpointerdown = e => { pts = [p(e)]; alvo.setPointerCapture?.(e.pointerId); som(k => noise(k, 0, .5, .06)); };
      alvo.onpointermove = e => { if (!pts) return; pts.push(p(e)); traco.setAttribute("d", "M" + pts.map(q => q.map(v => v.toFixed(1)).join(" ")).join("L")); };
      alvo.onpointerup = alvo.onpointercancel = () => { if (!pts) return; const l = pts; pts = null; if (runaCerta(l, alvos)) { o.classList.add("acesa"); som(k => [523.25, 783.99, 1046.5].forEach((f, i) => tone(k, { f, t: i * .07, d: .7, type: "sine", v: .08 }))); return sair(true); } traco.setAttribute("d", ""); errou(); };
    }
  });
}
// Compara o traço com a runa: precisa passar perto dos pontos dela em ordem (ou na ordem contrária), sem rabiscar demais.
export function runaCerta(pts, alvos, tol = 24) {
  if (pts.length < 4) return false;
  const passa = l => { let i = 0; for (const [x, y] of pts) if (i < l.length && Math.hypot(x - l[i][0], y - l[i][1]) <= tol) i++; return i >= l.length; };
  const tam = l => l.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - l[i][0], q[1] - l[i][1]), 0);
  return (passa(alvos) || passa([...alvos].reverse())) && tam(pts) < tam(alvos) * 2.6;
}

// ---- cenas ------------------------------------------------------------------------------------------
// Passos de js/classes/<classe>.js. Na primeira vez, o toque só avança um passo; nas repetições (Salão dos Artefatos), um toque
// fecha a cena inteira.
const EFEITO = {
  impacto: k => { tone(k, { f: 70, d: 1.2, type: "sine", v: .38, slide: 34 }); noise(k, 0, .7, .32); },
  acorde: k => [261.63, 329.63, 392, 523.25, 659.25, 783.99].forEach((f, i) => tone(k, { f, t: i * .09, d: 2.4, v: .06 })),
  cancao: k => [[392, 0], [440, .8], [523.25, 1.6], [587.33, 2.4], [659.25, 3.2], [783.99, 4]].forEach(([f, t], i) => tone(k, { f, t, d: 1.6, type: i % 2 ? "triangle" : "sine", v: .1 })),
  trompa: k => { tone(k, { f: 146.83, d: 2.4, type: "sawtooth", v: .07, slide: 149 }); tone(k, { f: 220, t: .5, d: 2, type: "sawtooth", v: .05 }); },
};
const olhosNoEscuro = (n, cor) => `<svg class="cf-olhos" viewBox="0 0 340 190" aria-hidden="true">${Array.from({ length: n }, (_, i) => { const x = n === 1 ? 170 : 24 + (i * 97) % 300, y = n === 1 ? 110 : 40 + (i * 53) % 110, k = n === 1 ? 1.6 : .7 + i % 3 * .25; return `<g transform="translate(${x} ${y}) scale(${k})" style="animation-delay:${(i * .12).toFixed(2)}s"><ellipse cx="-8" cy="0" rx="4.500" ry="2.600" fill="${cor}"/><ellipse cx="8" cy="0" rx="4.500" ry="2.600" fill="${cor}"/><circle cx="-8" cy="0" r="1.200" fill="#04060c"/><circle cx="8" cy="0" r="1.200" fill="#04060c"/></g>`; }).join("")}</svg>`;
const figura = {
  estranho: `<svg viewBox="0 0 100 120"><path d="M50 40C70 42 80 56 84 84L90 120H10L16 84C20 56 30 42 50 40Z" fill="#e9e4d8"/><path d="M50 46L42 120H58Z" fill="#c9b98a"/><path d="M50 10C62 10 68 20 67 32C66 44 58 52 50 54C42 52 34 44 33 32C32 20 38 10 50 10Z" fill="#f6efe2"/><path d="M33 34C28 14 40 4 50 4C60 4 72 14 67 34C64 22 58 16 50 16C42 16 36 22 33 34Z" fill="#e0b850"/><path d="M41 31C43 29.500 46 29.500 47 31M53 31C54 29.500 57 29.500 59 31M45 43C48 45 52 45 55 43" stroke="#6a5a40" stroke-width="1.400" fill="none" stroke-linecap="round"/><path d="M34 82H66V94H34Z" fill="#3c4048" stroke="#8a90a0"/></svg>`,
  velho: `<svg viewBox="0 0 100 120"><path d="M54 2C48 12 44 24 38 36H66C64 24 64 14 60 8Z" fill="#6a6c74"/><path d="M14 42C30 30 70 30 86 42C70 50 30 50 14 42Z" fill="#7a7c84"/><path d="M50 40C60 40 63 46 62 52C60 60 56 62 50 64C44 62 40 60 38 52C37 46 40 40 50 40Z" fill="#c9a888"/><path d="M38 54C40 72 44 88 50 98C56 88 60 72 62 54C58 60 42 60 38 54Z" fill="#dfe2e8"/><path d="M34 62C20 74 16 96 12 120H88C84 96 80 74 66 62L56 90L50 98L44 90Z" fill="#5a5c66"/><circle cx="45" cy="50" r="1.500" fill="#1a1c24"/><circle cx="55" cy="50" r="1.500" fill="#1a1c24"/><path d="M82 120L90 52C90 46 94 44 96 40M90 56L84 48" stroke="#8a7a68" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
  primeiro: `<svg viewBox="0 0 100 120"><path d="M50 78C64 78 70 88 68 100C67 110 60 114 50 114C40 114 33 110 32 100C30 88 36 78 50 78Z" fill="#8a5434" stroke="#c98f6b" stroke-width="1.500"/><path d="M50 56C62 56 67 64 66 71C65 79 58 83 50 83C42 83 35 79 34 71C33 64 38 56 50 56Z" fill="#a8683f" stroke="#c98f6b" stroke-width="1.500"/><path d="M32 92C26 92 24 100 28 104M68 92C74 92 76 100 72 104" stroke="#a8683f" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="44" cy="71" r="3" fill="#dce6ff"/><circle cx="56" cy="71" r="3" fill="#dce6ff"/><path d="M50 59V66" stroke="#dce6ff" stroke-width="2.400" stroke-linecap="round"/></svg>`,
  fuga: `<svg viewBox="0 0 200 120">${[14, 36, 60, 78, 100].map((x, i) => `<g transform="translate(${x} ${70 + i % 2 * 6}) scale(.62)"><circle cx="10" cy="-22" r="7" fill="#0c0906" stroke="#d1903f" stroke-width="1"/><path d="M6 -14L16 -12L10 8L22 24M10 8L-2 24M8 -8L-6 -2M14 -8L24 -4" stroke="#0c0906" stroke-width="7" stroke-linecap="round" fill="none"/></g>`).join("")}<g transform="translate(164 70) scale(.9)"><circle cx="0" cy="-24" r="7" fill="#0c0906" stroke="#ffe08a" stroke-width="1.400"/><path d="M-8 -15H8L6 10H-6Z" fill="#0c0906" stroke="#ffe08a" stroke-width="1.400"/><path d="M-3 10L-7 30M3 10L8 30" stroke="#ffe08a" stroke-width="3" stroke-linecap="round"/></g></svg>`,
  flechas: `<svg viewBox="0 0 200 120">${Array.from({ length: 22 }, (_, i) => { const x = (i * 37) % 200; return x > 66 && x < 134 ? "" : `<g transform="translate(${x} ${66 + i % 4 * 11}) rotate(${64 + i % 3 * 6})"><path d="M-26 0H0" stroke="#c9b08a" stroke-width="1.600"/><path d="M-30 -3L-22 0L-30 3Z" fill="#d1903f"/></g>`; }).join("")}<path d="M70 40C70 20 130 20 130 40V96H70Z" fill="#14100c" stroke="#ffe08a" stroke-width="2"/><ellipse cx="100" cy="106" rx="36" ry="8" fill="#ffe08a" fill-opacity=".25"/></svg>`,
  palantir: `<svg viewBox="0 0 100 120"><defs><radialGradient id="cfpal" cx=".4" cy=".35"><stop offset="0" stop-color="#7a4ac0"/><stop offset="1" stop-color="#0a0414"/></radialGradient></defs><circle cx="50" cy="62" r="40" fill="url(#cfpal)" stroke="#b48cff"/><path d="M30 62C40 48 60 48 70 62C60 76 40 76 30 62Z" fill="#ff9a4d"/><ellipse cx="50" cy="62" rx="3" ry="10" fill="#12060a"/>${[[14, 14], [40, 6], [70, 12], [88, 24], [56, 18]].map(([x, y]) => `<path d="M${x - 8} ${y - 3}Q${x - 3} ${y - 5} ${x} ${y}Q${x + 3} ${y - 5} ${x + 8} ${y - 3}Q${x + 3} ${y - 1} ${x} ${y + 4}Q${x - 3} ${y - 1} ${x - 8} ${y - 3}Z" fill="#b48cff" class="cf-corvo"/>`).join("")}</svg>`,
};
const amostra = grau => { const c = K(), l = []; for (const r of "DCBAS") for (const [nome, detalhe] of c.lista[r][grau]) l.push({ nome, detalhe, rank: r, grau }); return l; };
const arteCena = {
  olhos: () => olhosNoEscuro(1, "#7dff9a"), muitosOlhos: () => olhosNoEscuro(16, "#ffd27a"),
  forro: () => `<div class="cf-forro"><svg viewBox="0 0 100 120"><path d="M50 8C80 14 94 60 96 118H4C6 60 20 14 50 8Z" fill="#0c1a20" stroke="#3cc3c4"/></svg><div class="cf-rosto">${figura.estranho}</div></div>`,
  golens: () => `<div class="cf-fila">${["soldado", "soldado", "elite", "soldado", "cavaleiro", "elite", "soldado"].map((g, i) => `<span style="animation-delay:${i * .5}s">${arteCol(amostra(g)[i * 3 % amostra(g).length], { tam: 74 })}</span>`).join("")}</div>`,
  linha: () => `<div class="cf-fila">${["soldado", "soldado", "soldado", "cavaleiro", "soldado", "elite", "soldado"].map((g, i) => `<span style="animation-delay:${i * .45}s">${arteCol(amostra(g)[i * 4 % amostra(g).length], { tam: 78 })}</span>`).join("")}</div>`,
  notas: () => `<div class="cf-notas">${K().itens.filter(i => i.slot === "livro").map((it, i) => `<span style="animation-delay:${i * .8}s">${arteItem(it, { tam: 84 })}</span>`).join("")}</div>`,
};
export function artePorToken(tok) {
  if (!tok) return "";
  const [t, r] = tok.split(":");
  if (t === "forma") return K().id === "ranger" ? `<svg class="cf-ezer" viewBox="-110 -130 220 140" aria-hidden="true">${ezerCorpo(r, "pe", { ombro: { D: 34, C: 62, B: 70, A: 84, S: 96 }[r] })}</svg>` : arteItem({ ...K().item, slot: "manto", rar: "raro", forma: r }, { tam: 230 });
  if (t === "peca") return arteCol({ cmd: r }, { tam: 230 });
  return arteCena[t]?.() || figura[t] || "";
}
export async function cenaFx(passos, { repetida = false } = {}) {
  if (!passos?.length) return;
  const c = K(), o = document.createElement("div");
  o.className = `fx fx-cena cn-${c.id}`; o.setAttribute("role", "status"); document.body.append(o);
  let pular = null, fechar = false;
  o.onclick = () => { if (repetida) fechar = true; pular?.(); };
  for (const p of passos) {
    if (fechar) break;
    const passo = document.createElement("div");
    passo.className = `cf-passo${p.escuro ? " escuro" : ""}${p.branco ? " branco" : ""}`;
    passo.innerHTML = `${p.fundo ? cenario(c.id, p.fundo) : ""}<div class="cf-veu"></div>
      ${p.arte ? `<div class="cf-arte ${p.mov ? "mv-" + p.mov : ""} ar-${p.arte.split(":")[0]}">${artePorToken(p.arte)}</div>` : ""}
      ${p.sis ? `<div class="cf-sis">${typing("[ SISTEMA ] " + p.sis)}</div>` : ""}${p.fala ? `<div class="cf-fala">“${p.fala}”</div>` : ""}
      ${p.palavra ? `<div class="cf-palavra">${p.palavra}</div>` : ""}${p.nome ? `<div class="cf-nome">${[...p.nome].map((ch, i) => `<span style="animation-delay:${(.4 + i * .22).toFixed(2)}s">${ch === " " ? "&nbsp;" : ch}</span>`).join("")}</div>` : ""}
      ${p.txt ? `<div class="cf-txt">${p.txt}</div>` : ""}`;
    o.append(passo);
    if (p.som) som(EFEITO[p.som]);
    if (p.nome) som(k => [...p.nome].forEach((_, i) => tone(k, { f: 659.25 + i * 40, t: .4 + i * .22, d: .3, type: "sine", v: .07 })));
    if (p.som === "impacto") vibra([60, 30, 200]);
    const t0 = performance.now(), dura = reduced() ? Math.max(1600, p.ms * .8) : Math.max(p.ms, 1200 + (p.txt || p.sis || "").length * 42);
    await new Promise(res => { const t = setTimeout(res, dura); pular = () => { if (!repetida && performance.now() - t0 < 500) return; clearTimeout(t); res(); }; });
    const velho = passo; velho.classList.add("sai"); setTimeout(() => velho.remove(), 420);
  }
  o.classList.add("out"); await new Promise(r => setTimeout(r, 260)); o.remove();
}

// ---- crítico (Assassino) ------------------------------------------------------------------------------
// A tela escurece, um corte de luz atravessa e o número multiplica.
export function critFx({ de, para, unidade, mult = 3, linha = "" }) {
  vibra([20, 200, 30, 60, 220]);
  som(k => { noise(k, .9, .3, .3); tone(k, { f: 1900, t: .9, d: .5, type: "sine", v: .12, slide: 2600 }); tone(k, { f: 60, t: 1.05, d: .9, type: "sine", v: .3, slide: 36 }); });
  return overlay("fx-crit", `<div class="fx-dark"></div><div class="cr-corte"></div><div class="cr-tit">CRÍTICO ×${mult}</div>
    <div class="cr-num"><span class="de">${de}</span><span class="para">${para}</span> <small>${unidade}</small></div>${linha ? `<div class="cr-sub">${linha}</div>` : ""}`, 3000);
}

// ---- o poder da semana -----------------------------------------------------------------------------------
// Cavalgada, Operação, Formação e Conjuração: cenário do rank do chefe, o motivo da classe e o chefe chegando.
const MOTIVO = {
  ranger: () => `<div class="pd-pegadas">${Array.from({ length: 9 }, (_, i) => `<i style="left:${8 + i * 10}%;bottom:${10 + i % 2 * 4}%;animation-delay:${i * .12}s"></i>`).join("")}</div>`,
  assassino: ({ luzes }) => `<div class="pd-luzes">${Array.from({ length: Math.min(100, luzes || 12) }, (_, i) => `<i style="left:${(i * 37 + 5) % 96}%;top:${30 + (i * 53) % 44}%;animation-delay:${(i * .025).toFixed(2)}s"></i>`).join("")}</div><div class="pd-carimbo">AUTORIZADO</div>`,
  tanque: () => `<div class="pd-escudos">${Array.from({ length: 7 }, (_, i) => `<i style="animation-delay:${Math.abs(i - 3) * .16}s">${arteItem({ ...K().item, slot: "manto", rar: "raro", forma: "S" }, { tam: 74 })}</i>`).join("")}</div>`,
  mago: ({ cor }) => `<svg class="pd-giz" viewBox="0 0 240 90" aria-hidden="true"><g fill="none" stroke="${cor}" stroke-width="2.400" stroke-linecap="round"><ellipse cx="120" cy="50" rx="112" ry="34" pathLength="100"/><ellipse cx="120" cy="50" rx="86" ry="25" pathLength="100"/><path d="M120 16L204 66H36ZM120 84L36 34H204Z" pathLength="100"/></g></svg><svg class="pd-mao" viewBox="0 0 100 60" aria-hidden="true"><path d="M8 60C6 44 14 30 22 30L24 14C24 8 32 8 33 14L35 26L36 8C37 2 45 2 46 8L47 25L50 6C51 0 59 1 59 7L59 26L64 12C66 6 74 9 72 15L68 36C80 28 90 32 84 38L70 60Z" fill="#141a30" stroke="${cor}" stroke-width="1.500"/></svg>`,
  necromante: () => `<div class="ex-fum f1"></div><div class="ex-fum f2"></div>`,
};
export function poderFx({ cmds, palavra, nome, efeito, cor, frase = "", luzes = 0 }) {
  const c = K(), rank = cmds[cmds.length - 1];
  vibra([60, 60, 60, 60, 260]);
  som(k => { tone(k, { f: 90, d: 1.6, type: "sawtooth", v: .05, slide: 240 }); EFEITO.impacto(k); [392, 523.25, 659.25, 783.99].forEach((f, i) => tone(k, { f, t: 1.8 + i * .08, d: 1.6, v: .06 })); });
  return overlay(`fx-poder ex-${c.id}`, `<div class="pd-fundo">${cenario(c.id, rank)}</div><div class="cf-veu"></div><div class="pd-cfg" style="--c:${cor}">
    <div class="ex-palavra">${palavra}</div>${MOTIVO[c.id]({ cor, luzes })}
    <div class="pd-chefes n${cmds.length}">${cmds.map((r, i) => `<span style="animation-delay:${(1 + i * .25).toFixed(2)}s">${arteCol({ cmd: r }, { tam: cmds.length > 1 ? 130 : 230 })}</span>`).join("")}</div>
    <div class="pd-placa"><div class="ex-nome">${esc(nome)}</div><div class="pd-ef">${esc(efeito)}</div>${frase ? `<div class="pd-frase">${esc(frase)}</div>` : ""}</div>
    <div class="ex-toque">toque para continuar</div></div>`, frase ? 8600 : 6800);
}

// ---- relíquia (e Lendário): tela cheia com o desenho da peça -------------------------------------------------
export function reliquiaFx({ arte, nome, cor, sub, hist = "", lendario = false }) {
  vibra([80, 50, 80, 50, 400]);
  som(k => { EFEITO.impacto(k); EFEITO.acorde(k); if (lendario) tone(k, { f: 1046.5, t: 1.2, d: 1.6, type: "sine", v: .08 }); });
  return overlay(`fx-reliquia${lendario ? " lendario" : ""}`, `<div class="rl-fundo" style="--c:${cor}"></div><div class="rl-raios" style="--c:${cor}"></div>
    <div class="fx-type">${typing(`[ AVISO DO SISTEMA ] ${lendario ? "Item lendário" : "Relíquia"} encontrad${lendario ? "o" : "a"}.`)}</div>
    <div class="rl-arte" style="--c:${cor}">${arte}</div><div class="rl-nome" style="--c:${cor}">${nome}</div><div class="rl-sub" style="--c:${cor}">${sub.toUpperCase()}</div>
    ${hist ? `<div class="rl-hist">${hist}</div>` : ""}<div class="fx-burst">${particles(lendario ? 60 : 34, cor)}</div><div class="fx-lvl">toque para continuar</div>`, lendario ? 9000 : 7600);
}
