// Os "momentos" do item da classe (tabela "Animações próprias" de cada classe): missão cumprida, recorde pessoal, falta,
// volta depois da falta e dia de folga. São palcos pequenos que entram nas janelas que já existem (sem passo a mais);
// só o recorde tem tela própria. O Necromante segue com as animações dele.
import { S } from "./store.js";
import { fmt, addDays, today } from "./util.js";
import { K, desperto, formaAtual, itemClasse } from "./classes.js";
import { sombras } from "./colecao.js";
import { isObligated, levelInfo } from "./game.js";
import { numeroVivo } from "./conquistas.js";
import { arteCol } from "./arte-colecao.js";
import { arteItem } from "./arte-itens.js";
import { cenaEzer } from "./arte/ezer.js";
import { cenario } from "./arte/cenarios.js";
import { rosto } from "./arte/rostos.js";
import { RUNAS } from "./arte/mago.js";
import { overlay, soundOn, audio, tone, noise } from "./fx.js";

export const faltouEm = d => isObligated(d) && !!S.days[d]?.closed && !S.days[d]?.workout?.done;
// A missão de hoje é a volta depois de uma falta?
export const voltando = (d = today()) => { for (let i = 1; i <= 7; i++) { const x = addDays(d, -i); if (S.days[x]?.workout?.done) return false; if (faltouEm(x)) return true; } return false; };

const TXT = {
  ranger: { missao: "Ezer correu uma volta inteira para comemorar.", recorde: "Ezer uivou, e a mata inteira ouviu.", falta: "Ele senta na beira da mata e espera por você.", volta: "Ele viu você de longe e disparou.", folga: "Durma. Ele conhece o caminho." },
  assassino: { missao: "Mais um ponto ciano na barra do Manto.", recorde: "Todos os rostos olharam para você ao mesmo tempo.", falta: "O capuz caiu. Por um segundo, todos viram o seu rosto.", volta: "Você põe o capuz de novo. Ninguém perguntou nada.", folga: "Vocês dois se cumprimentam. Um deles vai trabalhar." },
  tanque: { missao: "O número gravado no escudo subiu.", recorde: "O chão rachou, e a Linha inteira gritou junto.", falta: "Dois irmãos fecharam o espaço. O seu lugar está guardado.", volta: "A Linha abriu espaço, e você retomou o lugar.", folga: "Durma encostado no escudo. A Ordem está de guarda." },
  mago: { missao: "Uma runa nova brilhou no cajado por um instante.", recorde: "Por dois segundos, nada na Torre teve peso.", falta: "As velas se apagaram, menos uma. Um golem espera ao lado dela.", volta: "O golem saiu correndo para acender as outras.", folga: "Durma na poltrona. Os golens arrumam tudo, quase tudo no lugar certo." },
};

const N = n => Array.from({ length: n }, (_, i) => i);
const item = tam => arteItem({ ...itemClasse(), forma: formaAtual() }, { tam });
// peças do jogador para figurar na cena; no começo, usa as primeiras do rank D
const elenco = n => { const c = K(), l = sombras().filter(s => !s.cmd).slice(-n).map(s => ({ grau: s.grau, nome: s.nome, cat: s.cat }));
  for (let i = 0; l.length < n; i++) { const [nome, detalhe] = [].concat(c.lista.D.soldado[i % c.lista.D.soldado.length]); l.push({ grau: "soldado", nome, detalhe, rank: "D" }); } return l; };
const fig = (p, tam) => arteCol(p, { tam });
const OBJ = ["M2 4H16V20H2ZM16 4H30V20H16Z", "M6 4H22V18C22 24 6 24 6 18ZM22 8H28V15H22", "M4 4H24V12H17V28H11V12H4Z", "M15 2L28 24H2Z", "M15 3A11 11 0 1 0 15.1 3ZM15 9V15H20"];
const vela = (x, i, acesa) => `<g class="mo-vela${acesa ? " acesa" : ""}" style="--i:${i}" transform="translate(${x} 128)"><rect x="-4" y="0" width="8" height="24" fill="#e8dcc0"/><path class="mo-chama" d="M0 -14C5 -7 6 -3 0 0C-6 -3 -5 -7 0 -14Z" fill="#ffd27a"/></g>`;

const PALCO = {
  ranger: tipo => cenaEzer({ forma: formaAtual(), vinculo: tipo === "falta" ? S.hp || 0 : 90, arreio: S.equip?.anel, humor: tipo === "folga" || tipo === "falta" ? tipo : null })
    + (tipo === "recorde" ? `<div class="mo-uivo">${N(3).map(i => `<i style="--i:${i}"></i>`).join("")}</div>` : ""),
  assassino: tipo => tipo === "missao" ? `<svg class="mo-barra" viewBox="0 0 340 170" aria-hidden="true"><path d="M-10 0H350V92C300 112 260 96 210 108S110 100 60 112S0 100 -10 104Z" fill="#0f1c24" stroke="#2a4a54" stroke-width="2"/><path d="M40 0C44 40 36 70 44 104M130 0C126 40 134 70 128 104M230 0C234 40 226 72 232 104M306 0C302 40 310 66 304 102" stroke="#1c323c" stroke-width="3" fill="none"/>
        ${N(15).map(i => `<path class="${i === 11 ? "mo-ponto" : ""}" d="M${8 + i * 22} ${88 - (i % 2) * 3}l12 ${i % 2 ? 4 : -4}" stroke="${i > 11 ? "#23424a" : "#3cc3c4"}" stroke-width="4" stroke-linecap="round" pathLength="10"/>`).join("")}<g class="mo-agulha"><path d="M0 0L34 -22" stroke="#e8f4f5" stroke-width="3" stroke-linecap="round"/><path d="M34 -22C48 -40 74 -30 96 -52" stroke="#5cfff0" stroke-width="1.6" fill="none"/></g></svg>`
    : tipo === "recorde" ? `<div class="mo-rostos">${elenco(21).map((p, i) => `<span style="--i:${i}">${rosto(p)}</span>`).join("")}</div>`
      : tipo === "folga" ? `<div class="mo-dupla"><div class="a">${item(120)}<b>${rosto({ nome: S.profile?.nome || "Você" }, true)}</b></div><div class="b">${item(120)}<b>${rosto({ nome: S.profile?.nome || "Você" }, true)}</b></div></div>`
        : `<div class="mo-capuz"><b>${rosto({ nome: S.profile?.nome || "Você" }, true)}</b><div class="pano">${item(150)}</div></div>`,
  tanque: tipo => {
    if (tipo === "missao") { const n = numeroVivo(); return `<div class="mo-gravado">${item(130)}<strong class="num">${fmt(n.v, n.dec)}</strong><small>${n.un}</small></div>`; }
    if (tipo === "folga") return `<div class="mo-linha costas">${elenco(5).map((p, i) => `<span style="--i:${i}">${fig(p, 64)}</span>`).join("")}</div><div class="mo-dorme">${item(84)}<svg viewBox="0 0 70 60" width="84" aria-hidden="true"><path d="M20 14A10 10 0 1 0 40 14A10 10 0 1 0 20 14ZM14 58C10 38 18 26 30 26C44 26 52 38 58 58Z" fill="#0d0a07" stroke="#e3b778" stroke-width="1.5"/></svg></div>`;
    return `<div class="mo-linha">${elenco(6).map((p, i) => `${i === 3 && tipo !== "recorde" ? `<span class="vaga">${item(62)}</span>` : ""}<span class="${i === 2 ? "e" : i === 3 ? "d" : ""}" style="--i:${i}">${fig(p, 60)}</span>`).join("")}</div>${tipo === "recorde" ? `<div class="mo-finca">${item(110)}</div><svg class="mo-racha" viewBox="0 0 340 40" aria-hidden="true"><path d="M170 2L150 12L160 20L118 26L124 34L70 38M170 2L186 14L178 22L226 24L220 34L280 38" fill="none" stroke="#ffb45a" stroke-width="3" pathLength="100"/></svg>` : ""}`;
  },
  mago: tipo => {
    if (tipo === "missao") return `<div class="mo-cajado">${item(150)}<svg viewBox="0 0 100 100" width="62" aria-hidden="true"><path d="${RUNAS[formaAtual()].d}" fill="none" stroke="#dfeaff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" pathLength="100"/></svg></div>`;
    if (tipo === "recorde") return `<div class="mo-flutua">${N(9).map(i => `<svg style="--i:${i};left:${4 + i * 10.6}%" viewBox="0 0 32 32" width="30" aria-hidden="true"><path d="${OBJ[i % OBJ.length]}" fill="#1a2450" stroke="#afc4ff" stroke-width="2" stroke-linejoin="round"/></svg>`).join("")}</div><div class="mo-golens">${elenco(3).map((p, i) => `<span style="--i:${i}">${fig(p, 70)}</span>`).join("")}</div>`;
    if (tipo === "folga") return `<div class="mo-golens anda">${elenco(3).map((p, i) => `<span style="--i:${i}">${fig(p, 58)}</span>`).join("")}</div><svg class="mo-poltrona" viewBox="0 0 120 110" aria-hidden="true"><path d="M20 40C20 10 100 10 100 40V60H112V104H8V60H20Z" fill="#2c1c3c" stroke="#7f9eff" stroke-width="2"/><path d="M46 44A12 12 0 1 0 70 44A12 12 0 1 0 46 44ZM34 98C34 70 44 60 60 60C78 60 88 72 88 98Z" fill="#0a0e1e" stroke="#afc4ff" stroke-width="1.5"/><path d="M40 36L60 4L82 34C70 28 52 28 40 36Z" fill="#1a2450" stroke="#afc4ff" stroke-width="1.5"/></svg><span class="mo-zz">z z z</span>`;
    return `<svg class="mo-velas" viewBox="0 0 340 170" aria-hidden="true">${N(7).map(i => vela(40 + i * 43, i, i === 5)).join("")}</svg><div class="mo-golens um">${`<span>${fig(elenco(1)[0], 74)}</span>`}</div>`;
  },
};
const SOM = {
  ranger: { recorde: k => { const g = { D: 640, C: 430, B: 300, A: 190, S: 170 }[formaAtual()] || 400; tone(k, { f: g, d: 1.9, type: "triangle", v: .16, slide: g * 1.45 }); tone(k, { f: g * 1.5, t: .3, d: 1.6, type: "sine", v: .06, slide: g * 2 }); } },
  assassino: { recorde: k => { tone(k, { f: 110, d: 1.2, type: "sine", v: .22, slide: 82 }); noise(k, 0, .25, .1); } },
  tanque: { recorde: k => { tone(k, { f: 68, d: 1, type: "sine", v: .4, slide: 36 }); noise(k, 0, .5, .35); [0, .1, .2].forEach(t => tone(k, { f: 150 + t * 200, t: .5 + t, d: .7, type: "sawtooth", v: .05, slide: 210 })); } },
  mago: { recorde: k => [523.25, 659.25, 783.99, 987.77].forEach((f, i) => tone(k, { f, t: i * .12, d: 1.6, v: .06 })) },
};
// O palco pronto para pôr dentro de uma janela ("" quando a classe não tem ou ainda é Aprendiz)
export function momento(tipo) {
  const id = K().id; if (!desperto() || !TXT[id]) return "";
  return `<figure class="momento mo-${id} mo-${tipo}"><div class="mo-palco">${id === "ranger" ? "" : cenario(id, formaAtual() || levelInfo().rank)}${PALCO[id](tipo)}</div><figcaption>${TXT[id][tipo]}</figcaption></figure>`;
}
export function momentoFx(tipo, ms = 3000) {
  const h = momento(tipo); if (!h) return Promise.resolve();
  const p = overlay("fx-momento", `<div class="fx-dark"></div>${h}`, ms), k = soundOn() && audio();
  if (k) SOM[K().id]?.[tipo]?.(k);
  navigator.vibrate?.(tipo === "recorde" ? [40, 40, 120] : 20);
  return p;
}
