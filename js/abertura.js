// Imagem da abertura da aba Missão. Quem escolhe é o jogador, no Perfil; ela fica SÓ neste aparelho (IndexedDB,
// store "photos", id fixo) e não vai para o repositório nem para o backup. Ao escolher, o fundo claro (o xadrez
// "falso" de PNG baixado da internet, ou branco) sai sozinho, e a imagem é recortada no contorno do personagem.
import { photos } from "./store.js";
import { today } from "./util.js";

const ID = "abertura-missao";
const MAX = 1100; // lado maior, em px: nítida no celular sem pesar
let url = null, centro = .5;

export const imagemAbertura = () => url;
// Onde fica o "peso" do personagem na largura (0 a 1): a abertura centraliza por aí, não pelo meio da imagem
export const centroAbertura = () => centro;

export async function carregarAbertura() {
  let p = null;
  try { p = await photos.get(ID); } catch { /* sem a imagem: fica a silhueta */ }
  if (url) URL.revokeObjectURL(url);
  url = p?.blob ? URL.createObjectURL(p.blob) : null;
  centro = typeof p?.centro === "number" ? p.centro : .5;
  return url;
}

export async function salvarAbertura(file, tirar = true) {
  const { blob, tirou, centro } = await preparar(file, tirar);
  await photos.add({ id: ID, tipo: ID, angulo: "abertura", date: today(), blob, centro });
  await carregarAbertura();
  return tirou;
}

export async function removerAbertura() {
  await photos.del(ID);
  await carregarAbertura();
}

async function preparar(file, tirar) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, MAX / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(bmp, 0, 0, w, h); bmp.close?.();
  const img = g.getImageData(0, 0, w, h);
  const tirou = tirar && tirarFundo(img);
  if (tirou) g.putImageData(img, 0, 0);
  let out = c;
  const b = contorno(img) || { x: 0, y: 0, w, h };
  const centro = centroX(img, b);
  if (b.w < w || b.h < h) {
    out = document.createElement("canvas"); out.width = b.w; out.height = b.h;
    out.getContext("2d").drawImage(c, b.x, b.y, b.w, b.h, 0, 0, b.w, b.h);
  }
  const em = tipo => new Promise(res => out.toBlob(res, tipo, .9));
  const webp = await em("image/webp"); // guarda a transparência e é leve
  return { blob: webp?.type === "image/webp" ? webp : await em("image/png"), tirou, centro };
}

// Média do x dos pixels visíveis, dentro da caixa (0 = borda esquerda, 1 = direita)
function centroX({ data, width: w }, b) {
  let soma = 0, qtos = 0;
  for (let y = b.y; y < b.y + b.h; y += 2) for (let x = b.x; x < b.x + b.w; x += 2) {
    if (data[(y * w + x) * 4 + 3] > 128) { soma += x - b.x; qtos++; }
  }
  return qtos ? Math.round(soma / qtos / b.w * 1000) / 1000 : .5;
}

// Caixa do que não é transparente (com 4 px de folga)
function contorno({ data, width: w, height: h }) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (data[(y * w + x) * 4 + 3] <= 16) continue;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (x1 < 0) return null;
  x0 = Math.max(0, x0 - 4); y0 = Math.max(0, y0 - 4); x1 = Math.min(w - 1, x1 + 4); y1 = Math.min(h - 1, y1 + 4);
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

// Tira o fundo claro e neutro que encosta na borda da imagem (e os "buracos" de xadrez presos entre braço e
// corpo). Mexe em img.data (alfa). Devolve false, sem mexer, quando a borda não é de fundo claro: uma foto
// comum, ou uma imagem que já tem transparência de verdade.
export function tirarFundo(img) {
  const { data, width: w, height: h } = img, n = w * h;
  const claro = new Uint8Array(n);
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    const r = data[j], g = data[j + 1], b = data[j + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    claro[i] = data[j + 3] > 200 && mn >= 188 && mx - mn <= 18 ? 1 : 0;
  }
  const borda = fn => {
    for (let x = 0; x < w; x++) { fn(x); if (h > 1) fn((h - 1) * w + x); }
    for (let y = 1; y < h - 1; y++) { fn(y * w); if (w > 1) fn(y * w + w - 1); }
  };
  let total = 0, claros = 0;
  borda(i => { total++; claros += claro[i]; });
  if (claros < total * .6) return false;

  const fora = new Uint8Array(n), fila = new Int32Array(n);
  // inunda a partir da borda, só por pixels claros e neutros
  let a = 0, z = 0;
  const entra = i => { if (claro[i] && !fora[i]) { fora[i] = 1; fila[z++] = i; } };
  borda(entra);
  while (a < z) {
    const i = fila[a++], x = i % w;
    if (x > 0) entra(i - 1); if (x < w - 1) entra(i + 1);
    if (i >= w) entra(i - w); if (i < n - w) entra(i + w);
  }

  // buracos fechados: áreas claras soltas que têm as duas cores do xadrez (branco e cinza), em blocos
  // chapados (pouco tom intermediário). Um curativo branco com sombra degradê não passa nisso.
  const visto = new Uint8Array(n), minimo = Math.max(60, n * .0003);
  for (let s = 0; s < n; s++) {
    if (!claro[s] || fora[s] || visto[s]) continue;
    a = 0; z = 0; visto[s] = 1; fila[z++] = s;
    let brancos = 0, cinzas = 0;
    while (a < z) {
      const i = fila[a++], x = i % w, j = i * 4;
      const mx = Math.max(data[j], data[j + 1], data[j + 2]), mn = Math.min(data[j], data[j + 1], data[j + 2]);
      if (mn >= 245) brancos++; else if (mx <= 228) cinzas++;
      const viz = v => { if (claro[v] && !fora[v] && !visto[v]) { visto[v] = 1; fila[z++] = v; } };
      if (x > 0) viz(i - 1); if (x < w - 1) viz(i + 1);
      if (i >= w) viz(i - w); if (i < n - w) viz(i + w);
    }
    if (z >= minimo && brancos >= z * .2 && cinzas >= z * .2 && brancos + cinzas >= z * .8)
      for (let k = 0; k < z; k++) fora[fila[k]] = 1;
  }

  const encosta = i => { const x = i % w;
    return (x > 0 && fora[i - 1]) || (x < w - 1 && fora[i + 1]) || (i >= w && fora[i - w]) || (i < n - w && fora[i + w]); };
  // a franja clara do recorte (mistura do traço com o fundo) também sai
  for (let volta = 0; volta < 2; volta++) {
    const sai = [];
    for (let i = 0; i < n; i++) {
      if (fora[i] || !encosta(i)) continue;
      const j = i * 4, mx = Math.max(data[j], data[j + 1], data[j + 2]), mn = Math.min(data[j], data[j + 1], data[j + 2]);
      if (mn >= 150 && mx - mn <= 30) sai.push(i);
    }
    for (const i of sai) fora[i] = 1;
  }

  let tirados = 0;
  for (let i = 0; i < n; i++) if (fora[i]) { data[i * 4 + 3] = 0; tirados++; }
  // borda suave: o pixel que encosta no fundo fica mais transparente quanto mais claro for
  for (let i = 0; i < n; i++) {
    if (fora[i] || !encosta(i)) continue;
    const j = i * 4, lum = data[j] * .3 + data[j + 1] * .59 + data[j + 2] * .11;
    data[j + 3] = Math.min(data[j + 3], Math.max(60, Math.round((255 - lum) * 2.2)));
  }
  return tirados > n * .02;
}
