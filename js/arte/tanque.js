// Arte do Tanque: 100 portadores de escudo. O escudo preto e branco da Ordem na frente, com o emblema do antigo
// ofício. Campeões e Primeiro Templário têm desenho próprio.
import { pincel, quadro, esp, mix, semente } from "./base.js";
import { coisa } from "./coisas.js";

const FORMA = [ // contorno do escudo (centro em 50, 84)
  "M24 56C34 56 44 54 50 50C56 54 66 56 76 56C78 84 70 104 50 116C30 104 22 84 24 56Z",
  "M26 54H74V92C74 104 62 112 50 116C38 112 26 104 26 92Z",
  "M50 50C70 50 80 66 80 84C80 102 68 116 50 116C32 116 20 102 20 84C20 66 30 50 50 50Z",
  "M27 54C42 60 58 60 73 54C80 74 74 100 50 116C26 100 20 74 27 54Z",
];
const metade = (id, forma) => `<clipPath id="${id}e"><path d="${forma}"/></clipPath>`;
const CABECA = {
  soldado: (p, n) => p.d("M50 12C62 12 68 22 67 34C66 46 58 52 50 54C42 52 34 46 33 34C32 22 38 12 50 12Z", p.claro) + [
    p.d("M31 40C24 20 36 8 50 8C64 8 76 20 69 40C66 26 60 20 50 20C40 20 34 26 31 40Z", p.base),
    p.d("M32 28C28 10 44 6 54 8C68 8 72 18 68 28C60 20 44 22 32 28Z", p.base) + p.d("M36 40C38 52 44 58 50 60C56 58 62 52 64 40C58 48 42 48 36 40Z", p.base),
    p.d("M33 26C33 10 67 10 67 26Z", p.base) + p.d("M28 26H72V30H28Z", p.base),
    p.d("M30 44C24 22 36 9 50 9C64 9 76 22 70 44L74 60C68 52 66 36 62 26C54 20 46 20 38 26C34 36 32 52 26 60Z", p.base)][n % 4],
  elite: (p, n) => p.d("M50 14C62 14 67 24 66 35C65 47 58 53 50 55C42 53 35 47 34 35C33 24 38 14 50 14Z", p.claro) + p.d("M36 24C36 6 64 6 64 24Z", mix(p.claro, "#ffffff", .1)) + p.d("M22 26C34 20 66 20 78 26C68 31 32 31 22 26Z", mix(p.claro, "#ffffff", .1)) + p.l("M50 8V22", .6) + (n % 2 ? p.d("M37 42C40 54 46 60 50 62C54 60 60 54 63 42C58 49 42 49 37 42Z", p.base) : esp(p.d("M34 30C28 40 30 50 34 56L38 46Z", p.base))),
  cavaleiro: p => p.d("M33 20C36 10 64 10 67 20V46C64 54 56 58 50 59C44 58 36 54 33 46Z", mix(p.claro, "#ffffff", .14)) + `<path d="M36 31H64V35H36Z" fill="#000"/>` + p.l("M50 12V58M36 24H64", .75, 1.500) + [[40, 44], [44, 48], [40, 50], [56, 44], [60, 48], [60, 42]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1" fill="${p.cor}" fill-opacity=".7"/>`).join(""),
};
const TOM = { D: "#a8845a", C: "#8a8c98", B: "#9a7a58", A: "#7c8898", S: "#d8c890" };

function portador(p, { detalhe, nome, grau }) {
  const n = semente(nome), f = grau === "cavaleiro" ? FORMA[0] : grau === "elite" ? FORMA[n % 2 ? 1 : 3] : FORMA[[2, 3, 1, 2][(n >> 3) % 4]];
  const cruz = grau === "cavaleiro";
  return (cruz ? p.d("M30 46C14 60 8 90 4 118H96C92 90 86 60 70 46Z", mix(p.claro, "#ffffff", .1)) : "") + p.d("M50 48C70 50 84 58 88 74L94 118H6L12 74C16 58 30 50 50 48Z", p.sumir) + esp(p.d("M24 54C14 54 10 64 12 74C20 74 28 68 30 60Z", p.claro))
    + CABECA[grau](p, n >> 5) + metade(p.id, f) + `<g clip-path="url(#${p.id}e)"><rect x="10" y="44" width="40" height="80" fill="#0b0c10"/><rect x="50" y="44" width="40" height="80" fill="${mix("#efe8da", p.tom, .22)}"/>${n % 3 === 0 ? `<path d="M30 60L38 76M66 100L74 88" stroke="#6b5a44" stroke-width="1.200"/>` : `<path d="M34 104L42 96M60 62L70 58" stroke="#6b5a44" stroke-width="1.200"/>`}</g>`
    + `<path d="${f}" fill="none" stroke="${p.cor}" stroke-width="${cruz ? 2.600 : 2}"/>` + `<circle cx="50" cy="84" r="17.500" fill="${mix("#0b0c10", p.tom, .22)}" stroke="${p.cor}" stroke-width="1.300"/>` + coisa([detalhe, nome], 50, 84, .95, mix(p.cor, "#ffffff", .25), { op: .3, w: 1.500 })
    + p.olhos(cruz ? [[43, 33, 3, 1.300], [57, 33, 3, 1.300]] : [[43.500, 35, 2.800, 1.600], [56.500, 35, 2.800, 1.600]]);
}

const CHEFE = {
  D: p => p.d("M50 44C82 42 98 70 100 118H0C2 70 18 42 50 44Z", p.sumir) + esp(p.d("M36 26C18 22 6 32 8 46C12 58 26 56 26 46C24 40 18 42 18 46C14 42 18 34 34 40Z", mix("#cbb890", p.claro, .3)) + p.l("M30 27C27 32 27 36 30 38M22 27C19 32 19 36 22 40M14 32C14 36 15 40 18 43", .5)) + p.d("M50 18C66 18 74 28 74 42C74 60 64 74 50 76C36 74 26 60 26 42C26 28 34 18 50 18Z", p.claro)
    + p.d("M32 26C42 20 58 20 68 26L66 36C56 32 44 32 34 36Z", mix(p.claro, "#9aa0ac", .4)) + [[38, 29], [50, 27], [62, 29]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.500" fill="${p.cor}"/>`).join("") + p.l("M42 64C46 60 54 60 58 64M46 54L50 57L54 54", .6, 1.200)
    + [[10, 78], [22, 88], [35, 94], [50, 96], [65, 94], [78, 88], [90, 78]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="7.500" ry="4.500" fill="none" stroke="#aab2c0" stroke-width="2.600" transform="rotate(${[50, 30, 12, 0, -12, -30, -50][i]} ${x} ${y})"/>`).join("") + p.olhos([[40, 45, 3, 2, 12], [60, 45, 3, 2, -12]]),
  C: p => [[8, "#c65a4a"], [22, "#4a8a5c"], [36, "#c8a040"], [64, "#8a5ac0"], [78, "#3c78b8"]].map(([x, c], i) => p.l(`M${x} ${118 - i % 2 * 6}V${4 + i % 3 * 5}`, .8, 1.400) + `<path d="M${x} ${6 + i % 3 * 5}h13l-4 6 4 6h-13z" fill="${c}" fill-opacity=".75" stroke="${p.cor}" stroke-opacity=".5" stroke-width=".7"/>`).join("") + p.l("M94 118V4", .95, 2) + `<circle cx="94" cy="4" r="2" fill="${p.cor}"/>`
    + p.d("M50 52C68 54 80 64 84 82L90 118H10L16 82C20 64 32 54 50 52Z", p.sumir) + p.d("M30 38C24 58 28 76 34 84L42 60ZM70 38C76 58 72 76 66 84L58 60Z", p.claro) + p.d("M50 20C62 20 68 29 67 40C66 53 58 60 50 63C42 60 34 53 33 40C32 29 38 20 50 20Z", p.claro) + p.d("M30 28L32 12L41 20L50 8L59 20L68 12L70 28C58 23 42 23 30 28Z", "#e3c778", `fill-opacity=".85"`) + p.l("M44 53C48 55 52 55 56 53", .6) + p.l("M34 74L50 92L66 74M50 92V114", .6, 1.300) + p.olhos([[43, 40, 3.200, 1.700, 8], [57, 40, 3.200, 1.700, -8]]),
  B: p => p.d("M50 34C78 32 96 54 98 118H2C4 54 22 32 50 34Z", p.sumir) + esp(`<path d="M8 58C8 44 30 44 30 58V104H8Z" fill="#4a3624" stroke="${p.cor}" stroke-opacity=".6"/><path d="M8 68H30M8 92H30M15 50V104M23 50V104" stroke="#8a8f98" stroke-width="1.500" stroke-opacity=".8"/>`) + `<path d="M33 74C33 58 67 58 67 74V118H33Z" fill="#54402b" stroke="${p.cor}" stroke-opacity=".7"/><path d="M33 84H67M33 104H67M42 64V118M50 62V118M58 64V118" stroke="#9aa0a8" stroke-width="1.500" stroke-opacity=".8"/>`
    + esp(p.d("M32 34C22 26 14 26 10 32C16 40 26 42 34 40Z", p.claro)) + p.d("M50 12C64 12 71 22 70 36C68 50 60 58 50 60C40 58 32 50 30 36C29 22 36 12 50 12Z", p.claro) + p.l("M34 26C42 30 58 30 66 26M46 36C44 42 47 45 50 45C53 45 56 42 54 36", .6, 1.300) + `<path d="M40 52L41.500 43L44 51ZM60 52L58.500 43L56 51Z" fill="#f1e8d2"/>` + p.l("M38 52H62", .7, 1.200) + p.olhos([[41, 33, 2.700, 1.900, 10], [59, 33, 2.700, 1.900, -10]]),
  A: p => esp(p.d("M38 40C28 14 12 4 0 6C8 18 4 28 2 40C10 38 12 46 12 56C20 50 26 56 28 66Z", p.claro) + p.l("M34 40C24 24 12 12 2 7M30 48C22 38 12 34 4 38M29 58C24 50 18 48 12 54", .5)) + p.d("M50 40C70 44 84 74 88 118H12C16 74 30 44 50 40Z", p.sumir) + p.l("M38 80C46 84 54 84 62 80M34 92C44 97 56 97 66 92M30 104C42 110 58 110 70 104", .5, 1.300)
    + esp(p.d("M42 22C36 12 28 6 20 6C24 14 30 24 36 32Z", mix(p.claro, "#ffffff", .2))) + p.d("M50 20C62 20 68 30 66 42L60 58L56 74C53 78 47 78 44 74L40 58L34 42C32 30 38 20 50 20Z", p.claro) + `<circle cx="46.500" cy="68" r="1.600" fill="${p.cor}"/><circle cx="53.500" cy="68" r="1.600" fill="${p.cor}"/>` + p.l("M50 24V48M44 30L46 46M56 30L54 46", .45)
    + p.luz(`<path d="M50 78C62 84 66 98 60 118H40C34 98 38 84 50 78Z" fill="#ff8a3a" fill-opacity=".85"/>`, 1) + `<path d="M50 82C56 90 58 100 55 118H45C42 100 44 90 50 82Z" fill="#ffe2a0"/>` + p.olhos([[41, 41, 3.400, 1.900, 24], [59, 41, 3.400, 1.900, -24]], "#ffd27a"),
  S: p => p.luz(`<path d="M22 118V40C22 6 78 6 78 40V118Z" fill="${p.cor}" fill-opacity=".45"/>`, .9) + p.d("M10 118V38C10 -2 90 -2 90 38V118H78V42C78 14 22 14 22 42V118Z", "#15120c") + p.l("M10 60H22M10 84H22M78 60H90M78 84H90M30 16L36 26M70 16L64 26M50 7V19", .6, 1.200) + p.d("M34 50C22 66 20 92 18 118H82C80 92 78 66 66 50Z", "#efe9dc", `fill-opacity=".88"`)
    + p.d("M37 28C39 19 61 19 63 28V48C60 55 54 58 50 59C46 58 40 55 37 48Z", "#dcd6c6") + `<path d="M39 37H61V41H39Z" fill="#000"/>` + p.l("M50 21V58M39 31H61", .9, 1.600) + `<clipPath id="${p.id}e"><path d="M30 64C38 64 46 62 50 58C54 62 62 64 70 64C72 88 66 104 50 114C34 104 28 88 30 64Z"/></clipPath><g clip-path="url(#${p.id}e)"><rect x="20" y="54" width="30" height="64" fill="#0b0c10"/><rect x="50" y="54" width="30" height="64" fill="#f6f0e2"/><path d="M58 58L50 74L56 84L46 98L50 112" fill="none" stroke="#ffc94d" stroke-width="2.200"/></g><path d="M30 64C38 64 46 62 50 58C54 62 62 64 70 64C72 88 66 104 50 114C34 104 28 88 30 64Z" fill="none" stroke="${p.cor}" stroke-width="2.200"/>` + p.olhos([[44.500, 39, 3, 1.300], [55.500, 39, 3, 1.300]]),
};

export function arteTanque({ grau, cmd, detalhe, nome, rank }, { tam, bloq, cor }) {
  if (cmd) {
    const p = pincel(cor, cor, bloq);
    return quadro(p, { tam, nome, aura: .6, classe: "chefe", dentro: bloq ? p.d("M6 118V40C6 0 94 0 94 40V118Z", p.base) + p.d("M22 118V44C22 14 78 14 78 44V118Z", "#030408") + p.l("M42 60C42 50 58 50 58 60C58 67 50 67 50 76M50 83V84", .6, 2.400) : CHEFE[cmd](p) });
  }
  if (bloq || !nome) { // um buraco na linha: o lugar vazio do escudo
    const p = pincel(cor, null, true);
    return quadro(p, { tam, nome, dentro: `<path d="${FORMA[grau === "cavaleiro" ? 0 : grau === "elite" ? 1 : 2]}" transform="translate(0 -22)" fill="${p.base}" stroke="${cor}" stroke-opacity=".6" stroke-width="1.400" stroke-dasharray="4 3"/>` + p.l("M43 56C43 47 57 47 57 56C57 62 50 62 50 70M50 77V78", .6, 2.200) });
  }
  const p = pincel(cor, TOM[rank] || TOM.D);
  return quadro(p, { tam, nome, dentro: portador(p, { detalhe, nome, grau }) });
}
