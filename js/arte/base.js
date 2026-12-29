// Base da arte da coleção: silhueta escura com contorno e olhos acesos, na cor do grau. viewBox 100 × 120.
// Cada classe tem o seu arquivo (js/arte/<classe>.js), que devolve as camadas: atras, corpo, frente e olhos.
import { uid } from "../util.js";

export const ESCURO = "#04060c";
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const x = hex(a), y = hex(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
export const esp = s => `${s}<g transform="matrix(-1 0 0 1 100 0)">${s}</g>`; // desenha um lado e espelha o outro
const semMarca = s => String(s).replace(/[&<>"']/g, "");

// Contexto de desenho: d(caminho) = peça escura com contorno; l(caminho) = linha acesa; o(...) = olho
export function pincel(cor, tom = null, bloq = false) {
  const id = "ac" + uid(), base = bloq || !tom ? ESCURO : mix(ESCURO, tom, .26), claro = bloq || !tom ? "#0a0e18" : mix(ESCURO, tom, .5);
  const tr = `stroke="${cor}" stroke-opacity="${bloq ? .5 : .55}" stroke-width=".9" stroke-linejoin="round"`;
  return {
    id, cor, base, claro, tr, bloq, tom: tom || cor,
    d: (p, fill = base, extra = "") => `<path d="${p}" fill="${fill}" ${tr} ${extra}/>`,
    f: (p, fill, op = 1) => `<path d="${p}" fill="${fill}" fill-opacity="${op}"/>`,
    l: (p, op = .6, w = 1, c = cor) => `<path d="${p}" fill="none" stroke="${c}" stroke-opacity="${op}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`,
    c: (x, y, r, fill = base) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${tr}/>`,
    e: (x, y, rx, ry, fill = base, extra = "") => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${tr} ${extra}/>`,
    sumir: `url(#${id}f)`,
    olhos: (l, c = cor) => bloq ? "" : `<g class="olhos"><g filter="url(#${id}g)">${l.map(([x, y, rx = 3, ry = 1.7, a = 0]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" transform="rotate(${a} ${x} ${y})"/>`).join("")}</g>
      ${l.map(([x, y, rx = 3, ry = 1.7, a = 0]) => `<ellipse cx="${x}" cy="${y}" rx="${(rx * .55).toFixed(2)}" ry="${(ry * .5).toFixed(2)}" fill="#fff" fill-opacity=".92" transform="rotate(${a} ${x} ${y})"/>`).join("")}</g>`,
    luz: (s, op = .8) => bloq ? "" : `<g filter="url(#${id}g)" opacity="${op}">${s}</g>`,
  };
}
export function quadro(p, { tam, nome, dentro, aura = .5, classe = "" }) {
  return `<svg class="sombra-arte ${classe}" viewBox="0 0 100 120" width="${tam}" height="${Math.round(tam * 1.2)}" role="img" aria-label="${semMarca(nome)}">
    <defs><radialGradient id="${p.id}a" cx="50%" cy="54%" r="58%"><stop offset="0" stop-color="${p.cor}" stop-opacity="${p.bloq ? .13 : aura}"/><stop offset="1" stop-color="${p.cor}" stop-opacity="0"/></radialGradient>
      <linearGradient id="${p.id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.base}"/><stop offset=".62" stop-color="${ESCURO}"/><stop offset="1" stop-color="${ESCURO}" stop-opacity="0"/></linearGradient>
      <filter id="${p.id}g" x="-100%" y="-200%" width="300%" height="500%"><feGaussianBlur stdDeviation="1.8"/></filter></defs>
    <rect width="100" height="120" fill="url(#${p.id}a)"/>${dentro}</svg>`;
}
// número estável tirado do nome: escolhe as variações de cada peça
export const semente = s => [...String(s)].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) & 0x7fffffff, 7);
