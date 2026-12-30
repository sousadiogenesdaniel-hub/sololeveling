// Ezer, o único lobo do jogo. Cinco formas (rank), três poses e o arreio equipado desenhado no corpo.
// A cabeça olha sempre para o jogador e a orelha esquerda dele (à direita de quem vê) nunca se levanta.
import { mix } from "./base.js";
import { uid } from "../util.js";

export const PELO = {
  D: { base: "#b9c0ca", escuro: "#7f8896", claro: "#eef1f5", olho: "#7dff9a", ombro: 14, h: 14 },
  C: { base: "#6d7682", escuro: "#3f4650", claro: "#aab3be", olho: "#7dff9a", ombro: 40, h: 40 },
  B: { base: "#474e5a", escuro: "#262b34", claro: "#eceff4", olho: "#8dffb0", ombro: 54, h: 54 },
  A: { base: "#1d2129", escuro: "#0b0d12", claro: "#c9d3e2", olho: "#b8ffcf", ombro: 84, h: 84 },
  S: { base: "#e6edfb", escuro: "#a8b8dc", claro: "#ffffff", olho: "#7dffd0", ombro: 118, h: 118 },
};

// cabeça de frente, centrada em (0, 0), ~44 de largura
export function cabecaEzer(f, { dorme = false, id = "ez" + uid() } = {}) {
  const c = PELO[f], tr = `stroke="${f === "A" ? "#5d6b80" : c.escuro}" stroke-width=".8" stroke-linejoin="round"`, filhote = f === "D";
  const juba = f === "A" || f === "S" ? `<path d="M0 -30L8 -21L18 -25L20 -14L31 -13L27 -2L35 6L26 11L29 23L18 23L14 34L5 28L0 38L-5 28L-14 34L-18 23L-29 23L-26 11L-35 6L-27 -2L-31 -13L-20 -14L-18 -25L-8 -21Z" fill="${f === "A" ? "#c9d3e2" : `url(#${id}au)`}" ${tr}/>${f === "A" ? `<path d="M0 -38L4 -25L12 -33L13 -21L-13 -21L-12 -33L-4 -25Z" fill="#eef3fb" ${tr}/>` : ""}` : "";
  const k = filhote ? 1.08 : 1;
  return `<g transform="scale(${k})">${juba}
    <path d="M-17 -8L-19 -27C-12 -25 -7 -20 -4 -15Z" fill="${c.base}" ${tr}/><path d="M-15 -12L-16 -22C-12 -20 -9 -18 -7 -15Z" fill="${mix(c.escuro, "#d08a8a", .35)}"/>
    <g class="ez-orelha"><path d="M4 -15C8 -20 13 -23 17 -21L18 -8Z" fill="${c.base}" ${tr}/><path d="M7 -18C13 -25 21 -21 25 -11C26 -7 23 -5 21 -8C18 -13 13 -16 7 -18Z" fill="${c.escuro}" ${tr}/></g>
    <path d="M0 -18C9 -18 16 -13 18 -6L25 4L18 5L20 12L12 11C9 17 5 21 0 22C-5 21 -9 17 -12 11L-20 12L-18 5L-25 4L-18 -6C-16 -13 -9 -18 0 -18Z" fill="${c.base}" ${tr}/>
    <path d="M0 -17C3 -10 4 -4 3 2H-3C-4 -4 -3 -10 0 -17Z" fill="${c.escuro}" fill-opacity=".7"/>
    <path d="M0 0C5 -1 9 3 11 8C8 15 4 19 0 20C-4 19 -8 15 -11 8C-9 3 -5 -1 0 0Z" fill="${c.claro}"/><path d="M-15 -8C-12 -11 -8 -10 -6 -7M15 -8C12 -11 8 -10 6 -7" stroke="${c.claro}" stroke-width="1.600" fill="none" stroke-linecap="round"/>
    <path d="M-4.200 7.500H4.200L0 12.500Z" fill="#12141a" stroke="#12141a" stroke-linejoin="round"/><path d="M0 12.500V15M0 15C-2 17 -4 16.500 -5 15.500M0 15C2 17 4 16.500 5 15.500" stroke="#12141a" stroke-width="1" fill="none" stroke-linecap="round"/>
    ${dorme ? `<path d="M-13 -2C-11 0 -8 0 -6 -2M13 -2C11 0 8 0 6 -2" stroke="#12141a" stroke-width="1.500" fill="none" stroke-linecap="round"/>`
      : `<g class="ez-olhos">${[-9, 9].map(x => `<ellipse cx="${x}" cy="-2.500" rx="${filhote ? 3.600 : 3.200}" ry="${filhote ? 3.200 : 2}" fill="#0b0d12" transform="rotate(${x < 0 ? 12 : -12} ${x} -2.500)"/><ellipse cx="${x}" cy="-2.500" rx="${filhote ? 2.600 : 2.300}" ry="${filhote ? 2.400 : 1.500}" fill="${c.olho}" transform="rotate(${x < 0 ? 12 : -12} ${x} -2.500)"/><circle cx="${x}" cy="-2.500" r=".900" fill="#0b0d12"/><circle cx="${x - .8}" cy="-3.300" r=".600" fill="#fff"/>`).join("")}</g>`}</g>`;
}

// Corpo de lado, olhando para a esquerda. Caixa: chão em y = 0; altura do ombro em −60.
const P = {
  pe: { cab: [-34, -78], corpo: "M-34 -62C-30 -76 -12 -70 0 -66C20 -64 36 -68 48 -62C58 -56 58 -42 54 -32C46 -22 34 -26 22 -28C6 -24 -12 -24 -24 -32C-34 -38 -38 -50 -34 -62Z", rabo: "M50 -58C66 -56 74 -40 70 -18C66 -24 60 -26 56 -34C54 -44 52 -50 50 -58Z",
    longe: "M-16 -36L-14 -4H-20C-24 -4 -24 0 -22 0H-6L-4 -34ZM40 -38C46 -28 44 -18 48 -4H42C38 -4 38 0 40 0H54C54 -14 56 -28 54 -42Z", perto: "M-34 -46C-32 -30 -30 -18 -30 -4H-37C-41 -4 -41 0 -39 0H-20L-16 -34ZM24 -40C24 -28 32 -20 30 -4H24C20 -4 20 0 22 0H38C40 -14 42 -24 50 -36Z", peito: "M-38 -58C-40 -44 -34 -32 -24 -28C-26 -40 -28 -52 -30 -64Z" },
  sentado: { cab: [-20, -76], corpo: "M-26 -62C-16 -70 -4 -66 6 -54C20 -40 38 -28 38 -12C38 -4 32 0 22 0H-2C-14 -6 -28 -40 -26 -62Z", rabo: "M34 -14C48 -18 62 -10 66 -2C54 2 42 2 28 0Z", longe: "M-12 -40L-8 -4H-14C-18 -4 -18 0 -16 0H0L4 -34Z", perto: "M-28 -46C-26 -30 -24 -16 -24 -4H-31C-35 -4 -35 0 -33 0H-14L-8 -36ZM8 -26C22 -30 34 -18 30 -4C26 0 14 0 4 0C2 -4 6 -6 12 -6C6 -12 4 -20 8 -26Z", peito: "M-30 -58C-34 -42 -28 -24 -20 -16C-16 -32 -18 -50 -22 -62Z" },
  deitado: { cab: [-46, -30], corpo: "M-42 -26C-34 -40 -14 -38 2 -36C26 -36 48 -34 54 -18C58 -6 52 0 42 0H-30C-42 0 -48 -12 -42 -26Z", rabo: "M50 -16C66 -18 74 -8 60 0H34C44 -2 50 -8 50 -16Z", longe: "", perto: "M-34 -14C-46 -14 -58 -10 -64 -4C-66 0 -62 0 -58 0H-22ZM22 -22C38 -26 48 -12 42 0H14C12 -4 16 -6 22 -6C18 -12 18 -18 22 -22Z", peito: "" },
};
const ARREIO = {
  "coleira-de-corda-trancada": pose => { const [x, y] = P[pose].cab; return `<g transform="translate(${x + 3} ${y + 18})"><path d="M-15 0C-8 9 10 9 17 -1" stroke="#c9a066" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M-13 2L-10 4M-6 6L-3 7M2 7L5 6M9 5L12 2" stroke="#6b4a24" stroke-width="1.200"/><circle cx="1" cy="10" r="2.600" fill="#e8c878"/></g>`; },
  "manta-do-caminhante": pose => sela(pose, `<path d="M-16 -2C-6 -6 14 -6 22 -1L26 24C14 29 -8 29 -20 24Z" fill="#7a3c34" stroke="#e0a878" stroke-width="1"/><path d="M-18 8C-6 12 12 12 24 8M-19 16C-6 20 12 20 25 16" stroke="#e8c890" stroke-width="1.600" fill="none"/>`),
  "sela-de-couro-cru": pose => sela(pose, `<path d="M-14 2C-8 -8 -4 -4 2 -3C10 -2 14 -8 20 -4C24 2 20 8 14 10L10 24H-2L-6 10C-12 9 -16 7 -14 2Z" fill="#6b4426" stroke="#d8a870" stroke-width="1"/><path d="M4 10V30M-2 22H10" stroke="#d8a870" stroke-width="1.200"/><path d="M1 30H7V34H1Z" fill="none" stroke="#c8ccd4" stroke-width="1.300"/>`),
  "peitoral-do-marechal": pose => { const [x, y] = P[pose].cab; return `<g transform="translate(${x + 4} ${y + 22})"><path d="M-18 -2C-10 6 10 8 22 0L24 16C16 30 4 34 -6 32C-16 26 -20 12 -18 -2Z" fill="#39424f" stroke="#c9d3e2" stroke-width="1.200"/><path d="M-12 8C-4 13 10 13 18 8M2 5V31" stroke="#8a97aa" stroke-width="1"/><path d="M2 10L7 17L2 25L-3 17Z" fill="#e8c878"/></g>`; },
  "sela-sem-redeas": pose => sela(pose, `<path d="M-14 1C-8 -9 -4 -5 2 -4C10 -3 14 -9 20 -5C24 1 20 8 14 10L16 22C8 27 -4 27 -9 22L-6 10C-12 9 -16 6 -14 1Z" fill="#f3f7ff" fill-opacity=".9" stroke="#ffd76a" stroke-width="1.500"/><path d="M-4 14C2 17 8 17 13 14" stroke="#ffd76a" stroke-width="1.200" fill="none"/><path d="M3 0L5 4L9 4L6 7L7 11L3 9L-1 11L0 7L-3 4L1 4Z" fill="#ffd76a"/>`),
};
function sela(pose, s) { const [x, y, a] = { pe: [6, -67, 0], sentado: [8, -46, 42], deitado: [6, -37, 0] }[pose]; return `<g transform="translate(${x} ${y}) rotate(${a})">${s}</g>`; }

// escala 1 = ombro com 60 de altura; `ombro` escolhe a altura final
export function ezerCorpo(f, pose = "pe", { arreio = null, ombro = PELO[f].ombro, dorme = false } = {}) {
  const c = PELO[f], g = P[pose], id = "ez" + uid(), k = ombro / 62, filhote = f === "D";
  const fill = f === "S" ? `url(#${id}au)` : c.base, tr = `stroke="${f === "A" ? "#5d6b80" : c.escuro}" stroke-width="1" stroke-linejoin="round"`;
  const [cx, cy] = g.cab, kc = filhote ? 1.42 : 1, cyf = filhote ? cy + 8 : cy;
  return `<g class="ezer ez-${f}" transform="scale(${k.toFixed(3)})"><defs><linearGradient id="${id}au" x1="0" y1="0" x2="1" y2=".6"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#e2ecff"/><stop offset=".6" stop-color="#9ff5d2"/><stop offset=".8" stop-color="#c9b8ff"/><stop offset="1" stop-color="#ffffff"/>${f === "S" ? `<animateTransform attributeName="gradientTransform" type="translate" values="-.4 0;.4 0;-.4 0" dur="7s" repeatCount="indefinite"/>` : ""}</linearGradient></defs>
    <g class="ez-rabo" style="transform-origin:${pose === "pe" ? "50px -58px" : "34px -10px"}"><path d="${g.rabo}" fill="${c.escuro}" ${tr}/><path d="${g.rabo}" fill="${c.claro}" fill-opacity=".25" transform="scale(.94)"/></g>
    ${g.longe ? `<path d="${g.longe}" fill="${c.escuro}" ${tr}/>` : ""}<path d="${g.corpo}" fill="${fill}" ${tr}/><path d="${g.perto}" fill="${fill}" ${tr}/>${filhote ? `<g fill="${c.claro}" ${tr}>${(pose === "pe" ? [-30, 30, -13, 47] : pose === "sentado" ? [-25, -8, 12] : [-58, 18]).map(x => `<ellipse cx="${x}" cy="-3.500" rx="9" ry="5"/>`).join("")}</g>` : ""}
    ${g.peito ? `<path d="${g.peito}" fill="${c.claro}" fill-opacity="${f === "B" ? .95 : .5}"/>` : ""}
    ${f === "A" ? `<path d="M${cx + 8} ${cy + 6}C${cx + 34} ${cy - 2} ${cx + 44} ${cy + 14} ${cx + 38} ${cy + 34}L${cx + 30} ${cy + 26}L${cx + 26} ${cy + 42}L${cx + 16} ${cy + 32}L${cx + 8} ${cy + 46}L${cx} ${cy + 34}Z" fill="#c9d3e2" ${tr}/>` : ""}
    ${arreio && ARREIO[arreio] && !(filhote && arreio !== "coleira-de-corda-trancada") ? ARREIO[arreio](pose) : ""}
    <g class="ez-cabeca" style="transform-origin:${cx}px ${cyf + 16}px"><g transform="translate(${cx} ${cyf}) scale(${kc})">${cabecaEzer(f, { dorme, id })}</g></g></g>`;
}

// o caçador, para dar a escala: 48 de altura
const jogador = (sentado = false) => sentado
  ? `<g fill="#0a120e" stroke="#7aa890" stroke-width=".7"><path d="M0 -26C6 -26 8 -20 7 -15C13 -12 15 -6 14 0H-14C-15 -6 -13 -12 -7 -15C-8 -20 -6 -26 0 -26Z"/><path d="M-9 -20L16 -2" stroke-width="1.200"/></g>`
  : `<g fill="#0a120e" stroke="#7aa890" stroke-width=".7"><path d="M0 -49C6 -49 8 -43 6 -38C11 -36 12 -28 11 -20L8 -18L7 0H1L0 -14L-1 0H-7L-8 -18L-11 -20C-12 -28 -11 -36 -6 -38C-8 -43 -6 -49 0 -49Z"/><path d="M12 -44C20 -34 20 -18 12 -8" fill="none" stroke-width="1.200"/></g>`;
const pinheiro = (x, y, h, c) => `<path d="M${x} ${y - h}L${x + h * .17} ${y - h * .58}H${x + h * .1}L${x + h * .24} ${y - h * .26}H${x + h * .13}L${x + h * .3} ${y}H${x - h * .3}L${x - h * .13} ${y - h * .26}H${x - h * .24}L${x - h * .1} ${y - h * .58}H${x - h * .17}Z" fill="${c}"/>`;
const TERRA = {
  D: { ceu: ["#0c1a12", "#143022"], longe: "#0f2418", perto: "#08130c", chao: "#0a1810" },
  C: { ceu: ["#08181a", "#123438"], longe: "#0e2a2c", perto: "#071416", chao: "#0a2022" },
  B: { ceu: ["#0c121c", "#22304a"], longe: "#1a2438", perto: "#0a101a", chao: "#101828" },
  A: { ceu: ["#121a28", "#3c5068"], longe: "#24344a", perto: "#0e1622", chao: "#b8c8da" },
  S: { ceu: ["#050816", "#101c3c"], longe: "#0a1228", perto: "#050a16", chao: "#0c1834" },
};
export const LUGAR = v => v >= 75 ? "pe" : v >= 50 ? "deitado" : v >= 25 ? "fogueira" : "mata";
export function cenaEzer({ forma = "D", vinculo = 0, arreio = null, humor = null, larg = 340, alt = 190 } = {}) {
  const t = TERRA[forma], id = "ce" + uid(), chao = 166, onde = humor === "falta" ? "mata" : humor === "folga" ? "folga" : LUGAR(vinculo);
  const grande = { D: 1, C: 1, B: 1, A: 1, S: onde === "pe" ? .8 : 1.05 }[forma], ombro = PELO[forma].ombro * grande * (forma === "D" ? 1.45 : 1) * (onde === "mata" ? .72 : 1);
  const pose = { pe: "pe", deitado: "deitado", fogueira: "sentado", mata: "sentado", folga: "deitado" }[onde];
  const ex = { pe: 190, deitado: 196, fogueira: 214, mata: 272, folga: 190 }[onde], ey = onde === "mata" ? chao - 12 : chao + 4;
  const jx = { pe: 74, deitado: 66, fogueira: 70, mata: 70, folga: 0 }[onde];
  const arv = [[14, 76], [44, 92], [92, 66], [128, 84], [236, 70], [286, 96], [322, 82]];
  const extra = forma === "S" ? `<g class="aurora"><path d="M-10 64C60 20 110 76 180 38S300 20 360 56V18C300 -6 240 16 180 8S60 -10 -10 26Z" fill="url(#${id}a)"/></g>${Array.from({ length: 26 }, (_, i) => `<circle cx="${(i * 73) % 340}" cy="${(i * 41) % 90 + 4}" r="${.5 + i % 3 * .35}" fill="#fff" fill-opacity="${.4 + i % 4 * .15}"/>`).join("")}`
    : forma === "A" ? `<g class="neve">${Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 61) % 340}" cy="${(i * 37) % 186}" r="${.8 + i % 3 * .5}" fill="#fff" fill-opacity=".75" style="animation-delay:-${(i * .37) % 6}s"/>`).join("")}</g>`
      : forma === "B" ? `<path d="M0 116L48 52L80 88L124 34L176 100L226 48L282 104L340 62V170H0Z" fill="#131c2e"/><g class="nevoa"><ellipse cx="110" cy="128" rx="140" ry="11" fill="#9ab0d0" fill-opacity=".13"/><ellipse cx="270" cy="142" rx="120" ry="9" fill="#9ab0d0" fill-opacity=".13"/></g>`
        : forma === "C" ? `<g class="agua">${[148, 158, 170, 181].map((y, i) => `<path d="M${i * 30 - 20} ${y}q24 -5 48 0t48 0t48 0t48 0t48 0t48 0t48 0" stroke="#7ae8dc" stroke-opacity=".28" fill="none"/>`).join("")}</g>` : "";
  const vagalumes = "DC".includes(forma) ? `<g class="vagalumes">${Array.from({ length: 12 }, (_, i) => `<circle cx="${(i * 89 + 20) % 330}" cy="${60 + (i * 47) % 100}" r="1.500" fill="#d9ff8a" style="animation-delay:-${(i * .7) % 5}s"/>`).join("")}</g>` : "";
  return `<svg class="cena-ezer ez-em-${onde}${humor ? " ez-h-" + humor : ""}" viewBox="${onde === "mata" || forma === "A" || forma === "S" ? "0 0 340 190" : forma === "D" ? "36 62 226 126" : "24 26 288 161"}" width="${larg}" height="${alt}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.ceu[0]}"/><stop offset="1" stop-color="${t.ceu[1]}"/></linearGradient><linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4dffb0" stop-opacity=".1"/><stop offset=".4" stop-color="#4dffb0" stop-opacity=".55"/><stop offset=".7" stop-color="#8a9cff" stop-opacity=".45"/><stop offset="1" stop-color="#4dffb0" stop-opacity=".1"/></linearGradient>
      <radialGradient id="${id}f" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffb24a" stop-opacity=".6"/><stop offset="1" stop-color="#ffb24a" stop-opacity="0"/></radialGradient></defs>
    <rect width="340" height="190" fill="url(#${id}c)"/>${extra}${arv.map(([x, h]) => pinheiro(x, 150, h, t.longe)).join("")}
    <path d="M0 150C60 142 120 154 180 148S300 142 340 150V190H0Z" fill="${t.chao}"/>
    ${forma === "S" ? `<g class="pegadas">${[60, 92, 124, 156].map((x, i) => `<ellipse cx="${x}" cy="${172 + i % 2 * 6}" rx="6" ry="2.400" fill="#9ff5d2" fill-opacity=".75" style="animation-delay:${i * .4}s"/>`).join("")}</g>` : ""}
    ${onde === "fogueira" ? `<circle cx="132" cy="160" r="60" fill="url(#${id}f)"/><g class="fogo"><path d="M132 142C138 150 142 156 138 164H126C122 156 128 152 132 142Z" fill="#ff9a3a"/><path d="M132 150C135 155 137 160 135 164H129C127 160 130 156 132 150Z" fill="#ffe2a0"/></g><path d="M120 168L144 162M120 162L144 168" stroke="#4a3020" stroke-width="3" stroke-linecap="round"/>` : ""}
    ${onde === "folga" ? "" : `<g class="ez-jogador" transform="translate(${jx} ${chao + 6})">${jogador(onde !== "pe" && onde !== "mata")}</g>`}
    <g class="ez-corpo" transform="translate(${ex} ${ey})"><ellipse cx="4" cy="1" rx="${(ombro * .95).toFixed(1)}" ry="${(ombro * .07 + 1.500).toFixed(1)}" fill="#000" fill-opacity=".45"/><g class="ez-anima">${ezerCorpo(forma, pose, { arreio, ombro, dorme: onde === "folga" && forma !== "D" ? false : onde === "folga" })}${onde === "folga" && forma !== "D" ? `<g transform="translate(${ombro * .12} ${-ombro * .62})"><path d="M-22 0C-14 -9 6 -10 20 -4C26 -2 26 3 20 4H-20Z" fill="#0a120e" stroke="#7aa890" stroke-width=".7"/><circle cx="-24" cy="-3" r="5.500" fill="#0a120e" stroke="#7aa890" stroke-width=".7"/></g>` : ""}</g></g>
    ${onde === "folga" && forma === "D" ? `<g transform="translate(96 ${chao + 4})"><path d="M-40 0C-30 -10 20 -12 44 -5C50 -2 48 2 42 2H-38Z" fill="#0a120e" stroke="#7aa890" stroke-width=".7"/><circle cx="-44" cy="-5" r="6.500" fill="#0a120e" stroke="#7aa890" stroke-width=".7"/></g>` : ""}
    ${onde === "mata" ? pinheiro(318, 178, 120, t.perto) + pinheiro(236, 176, 74, t.perto) : pinheiro(330, 186, 132, t.perto)}${pinheiro(6, 186, 118, t.perto)}<path d="M0 182C80 174 180 186 340 178V190H0Z" fill="${forma === "A" ? "#dce6f0" : t.perto}"/>${vagalumes}</svg>`;
}
// retrato quadrado (Salão dos Artefatos, cartões e cenas)
export function retratoEzer(f, tam = 110) {
  const id = "er" + uid(), c = { D: "#cff2d6", C: "#93dda6", B: "#4fbf7c", A: "#c9d3e2", S: "#ddebff" }[f];
  return `<svg class="ezer-retrato" viewBox="-50 -50 100 100" width="${tam}" height="${tam}" role="img" aria-label="Ezer"><defs><radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity=".45"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><circle r="50" fill="url(#${id})"/>
    ${f === "D" ? "" : `<path d="M-30 50C-30 24 -16 14 0 14C16 14 30 24 30 50Z" fill="${PELO[f].base}" stroke="${PELO[f].escuro}"/><path d="M-12 50C-14 34 -8 22 0 20C8 22 14 34 12 50Z" fill="${PELO[f].claro}" fill-opacity="${f === "B" ? .95 : .4}"/>`}<g transform="translate(0 ${f === "D" ? 4 : -4}) scale(${f === "D" ? 1.500 : f === "A" || f === "S" ? 1.150 : 1.350})"><svg overflow="visible" x="0" y="0" width="1" height="1"><defs><linearGradient id="${id}zau" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#9ff5d2"/><stop offset="1" stop-color="#c9b8ff"/></linearGradient></defs>${cabecaEzer(f, { id: id + "z" })}</svg></g></svg>`;
}
export const pegadaForma = (i, tam, cor = "#5a6475") => { const k = .5 + i * .14; return `<svg class="pegada-forma" viewBox="-20 -22 40 40" width="${Math.round(tam * k)}" height="${Math.round(tam * k)}" aria-hidden="true"><g fill="#0a0e18" stroke="${cor}" stroke-width="1.200"><ellipse cx="0" cy="6" rx="10" ry="8"/>${[[-11, -6], [-4.400, -13], [4.400, -13], [11, -6]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3.400" ry="5"/>`).join("")}</g></svg>`; };
