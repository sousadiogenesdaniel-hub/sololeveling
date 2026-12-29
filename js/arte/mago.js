// Arte do Mago: 100 golens. Barro, Bronze e Cristal têm corpo próprio; a runa acende na testa e o objeto do nome fica
// nas mãos. Os Colossos e o Golem de Praga têm desenho próprio.
import { pincel, quadro, esp, mix, semente } from "./base.js";
import { coisa } from "./coisas.js";

// Runas: uma por rank (as mesmas que o jogador traça na conjuração). Caixa de 0 a 100
export const RUNAS = {
  D: { nome: "Barro", pontos: [[50, 12], [50, 88]], d: "M50 12V88" },
  C: { nome: "Página", pontos: [[24, 20], [76, 20], [24, 84], [76, 84]], d: "M24 20H76L24 84H76" },
  B: { nome: "Faísca", pontos: [[66, 10], [30, 54], [70, 54], [34, 92]], d: "M66 10L30 54H70L34 92" },
  A: { nome: "Astro", pontos: [[14, 82], [50, 14], [86, 82], [14, 82]], d: "M14 82L50 14L86 82Z" },
  S: { nome: "Emet", pontos: [[16, 84], [16, 18], [50, 56], [84, 18], [84, 84]], d: "M16 84V18L50 56L84 18V84" },
};
const runa = (p, rank, x, y, e) => { const d = RUNAS[rank].d; return `<g transform="translate(${x - 50 * e} ${y - 50 * e}) scale(${e})"><path d="${d}" fill="none" stroke="${p.cor}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" filter="url(#${p.id}g)"/><path d="${d}" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>`; };
const PEDRA = { Turmalina: "#e05a8a", Ametista: "#a06ae8", Obsidiana: "#3a3a4c", Safira: "#3c6af0", Berilo: "#4ad0a0", Opala: "#e8c8e0", Diamante: "#e8f6ff" };
const TOM = { soldado: "#a8623c", elite: "#a87a2c", cavaleiro: "#6ab4e0" };

function barro(p, n) {
  const cab = ["M34 16C40 10 60 10 66 16C70 26 70 38 66 46C58 52 42 52 34 46C30 38 30 26 34 16Z", "M50 10C64 10 70 20 69 32C68 44 60 50 50 50C40 50 32 44 31 32C30 20 36 10 50 10Z", "M32 18L40 11H62L69 20L67 44L58 50H40L32 44Z", "M36 12H64C68 24 72 36 70 48H30C28 36 32 24 36 12Z"][n % 4];
  return p.d("M50 48C72 48 82 58 82 74C82 96 76 110 70 118H30C24 110 18 96 18 74C18 58 28 48 50 48Z", p.sumir) + esp(p.d("M24 56C10 58 4 74 6 92C8 102 20 102 22 92C22 82 26 74 32 68Z", p.claro)) + p.d(cab, p.claro) + p.l("M34 40L40 44L38 49M64 58L70 66L66 74M30 60L26 68", .45, 1) + esp(p.l("M9 94C12 98 18 98 21 94", .5));
}
function bronze(p, n) {
  const cab = ["M34 14H66V46L58 52H42L34 46Z", "M36 20C36 8 64 8 64 20V48H36Z", "M32 24L50 8L68 24V46H32Z"][n % 3];
  return p.d("M26 54H74L82 72L76 118H24L18 72Z", p.sumir) + esp(p.c(20, 60, 10, p.claro) + p.d("M12 68H26L24 96H12Z", p.claro) + p.c(18, 100, 7, p.claro) + `<circle cx="20" cy="60" r="3" fill="${p.cor}" fill-opacity=".6"/>`) + p.d(cab, p.claro) + p.d("M40 50H60V56H40Z", p.base) + p.l("M36 42H64M24 66H76", .5, 1.100)
    + [[30, 60], [70, 60], [28, 74], [72, 74], [38, 18], [62, 18], [38, 45], [62, 45]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.400" fill="${p.cor}" fill-opacity=".85"/>`).join("") + (n % 2 ? esp(p.d("M34 26L24 20V34L34 34Z", p.claro)) : p.d("M47 10V2H53V10Z", p.claro) + `<circle cx="50" cy="2" r="2.200" fill="${p.cor}"/>`);
}
function cristal(p, n) {
  return p.luz(`<path d="M50 6L74 30L84 70L64 116H36L16 70L26 30Z" fill="${p.cor}" fill-opacity=".28"/>`, .9) + p.d("M50 48L80 60L74 118H26L20 60Z", p.sumir) + esp(p.d("M22 54L6 68L12 98L24 90L30 66Z", p.claro) + p.l("M22 54L16 78L12 98M6 68L30 66", .5)) + p.d(n % 2 ? "M50 6L68 20L66 42L50 54L34 42L32 20Z" : "M50 4L64 14L70 32L58 50H42L30 32L36 14Z", p.claro) + p.l("M50 6L42 26L50 54L58 26ZM32 20L42 26H58L68 20M20 60L50 72L80 60M50 72V118", .5)
    + esp(p.f("M32 20L42 26L50 54L34 42Z", "#ffffff", .1)) + esp(p.d("M34 14L28 2L40 10Z", p.claro));
}

const CHEFE = {
  D: p => p.d("M50 44C78 44 92 62 96 118H4C8 62 22 44 50 44Z", p.sumir) + p.l("M26 62L74 62M22 82L78 82M30 50L22 118M70 50L78 118", .5, 1.300) + esp(p.c(22, 54, 11, p.claro) + `<circle cx="22" cy="54" r="3.400" fill="${p.cor}" fill-opacity=".7"/>`) + p.d("M34 20C36 6 64 6 66 20V44C62 54 56 58 50 58C44 58 38 54 34 44Z", p.claro) + p.d("M50 2C58 0 64 6 64 14C58 10 42 10 36 14C36 6 42 0 50 2Z", mix(p.cor, "#000000", .45)) + p.l("M34 28H66M50 12V28M42 48H58", .6, 1.300)
    + p.luz(p.l("M50 60C52 72 46 82 52 96C56 106 50 112 52 118", 1, 2.400, "#7ff0c8")) + p.d("M74 26C80 20 92 22 94 32C96 42 84 48 76 42C70 38 70 30 74 26Z", "#3a3f4c") + p.l("M0 112C12 108 20 116 32 112", .7, 1.600, "#8ac8e8") + `<path d="M6 106H26L22 112H10ZM16 106V94L24 103Z" fill="#c8d4e0" fill-opacity=".8"/>` + runa(p, "D", 50, 20, .11) + p.olhos([[42, 34, 3.200, 2], [58, 34, 3.200, 2]]),
  C: p => esp(p.d("M36 58C22 40 10 34 0 34C2 48 6 62 14 74L4 74C10 88 22 94 34 92Z", p.claro) + p.l("M6 40C14 50 24 60 36 68M8 78C18 84 26 84 34 82", .5)) + p.d("M50 54C68 56 76 74 78 96V118H22V96C24 74 32 56 50 54Z", p.sumir) + p.d("M50 6C72 6 78 22 78 38L82 66H62L60 48H40L38 66H18L22 38C22 22 28 6 50 6Z", mix(p.cor, "#1a1408", .6)) + p.l("M24 34H36M22 44H36M21 54H37M76 34H64M78 44H64M79 54H63", .7, 1.800)
    + p.d("M50 16C61 16 66 25 65 36C64 49 57 56 50 59C43 56 36 49 35 36C34 25 39 16 50 16Z", p.claro) + p.l("M45 49C48 51 52 51 55 49M50 38V44", .6) + p.f("M47 6L50 -1L53 6C53 11 47 11 47 6Z", p.cor, .9) + p.d("M24 100C32 94 40 98 42 118H22ZM76 100C68 94 60 98 58 118H78Z", p.claro) + coisa("livro", 50, 100, .9, p.cor, { op: .4 }) + coisa("interrogacao", 88, 18, .7, p.cor) + coisa("interrogacao", 12, 18, .5, p.cor, { op2: .6 }) + p.olhos([[43, 36, 3.200, 1.800, 6], [57, 36, 3.200, 1.800, -6]]),
  B: p => p.d("M50 34C84 32 98 62 100 118H0C2 62 16 32 50 34Z", p.sumir) + p.l("M16 60L30 70L22 90M84 60L72 72L80 92M30 70L40 66M72 72L62 66", .45, 1.300) + p.d("M28 26L36 10H64L72 26V38H28Z", mix(p.claro, "#ffffff", .1)) + p.d("M24 28H76V36H24Z", mix(p.claro, "#ffffff", .2)) + p.d("M32 36H68V52L50 58L32 52Z", p.claro)
    + p.d("M28 48L36 58L44 52L50 58L56 52L64 58L72 48L70 82L60 98L50 112L40 98L30 82Z", mix(p.claro, "#ffffff", .16)) + p.l("M40 62L42 90M50 62V104M60 62L58 90M35 66L36 82M65 66L64 82", .5, 1.200) + `<g transform="rotate(38 82 60)">${coisa("picareta", 82, 60, 1.900, "#c8d2e0", { op: .5, w: 1.200 })}</g>` + p.luz(`<circle cx="50" cy="20" r="4" fill="#ffc860"/>`, 1) + `<circle cx="50" cy="20" r="2" fill="#fff6d8"/>` + p.olhos([[42, 44, 3, 1.900, 8], [58, 44, 3, 1.900, -8]], "#ffc860"),
  A: p => { const t = (x, y, w) => `<rect x="${x}" y="${y}" width="${w}" height="7" rx=".800" fill="${mix(p.claro, p.cor, .08 + ((x * 7 + y * 3) % 5) * .055)}" stroke="#05060a" stroke-width=".900"/>`; let s = p.luz(`<path d="M50 0L70 60H30Z" fill="${p.cor}" fill-opacity=".4"/>`, .8);
    for (let l = 0; l < 17; l++) { const y = 2 + l * 7, m = l < 6 ? 9 + l * 1.600 : l === 6 ? 15 : Math.min(46, 26 + (l - 6) * 3); for (let x = 50 - m; x < 50 + m - .5; x += m / (l < 6 ? 2 : l < 9 ? 3 : 4)) s += t(+x.toFixed(1), y, +(m / (l < 6 ? 2 : l < 9 ? 3 : 4)).toFixed(1)); }
    return s + ["א", "Ω", "अ", "Ж", "文", "ß", "ع", "あ"].map((c, i) => `<text x="${[20, 34, 48, 64, 78, 28, 56, 72][i]}" y="${[84, 98, 78, 92, 104, 112, 112, 76][i]}" font-size="8" text-anchor="middle" fill="${p.cor}" fill-opacity=".9">${c}</text>`).join("") + `<path d="M40 40H60V46H40Z" fill="#05060a"/>` + p.l("M42 43H58", .8, 1.400) + p.olhos([[44.500, 30, 3, 2], [55.500, 30, 3, 2]], "#ffc89a"); },
  S: p => p.d("M0 118V96L10 84L20 96V78L32 64L44 78V118ZM100 118V90L88 76L76 90V80L68 72L58 82V118Z", "#141019") + [[8, 104], [32, 86], [86, 98], [68, 92]].map(([x, y]) => `<rect x="${x}" y="${y}" width="4" height="6" fill="#ffd98a" fill-opacity=".8"/>`).join("") + p.d("M50 36C78 36 90 54 90 78C90 100 82 112 76 118H24C18 112 10 100 10 78C10 54 22 36 50 36Z", mix(p.sumir.startsWith("url") ? p.claro : p.claro, "#6a4028", .45)) + esp(p.d("M22 48C6 54 0 76 4 100C8 112 22 110 22 98C22 84 26 72 32 64Z", mix(p.claro, "#8a5434", .45)))
    + p.d("M32 12C38 4 62 4 68 12C74 24 74 40 68 50C58 58 42 58 32 50C26 40 26 24 32 12Z", mix(p.claro, "#8a5434", .55)) + `<rect x="35" y="13" width="30" height="13" rx="2" fill="#0a0806" stroke="#ffd98a" stroke-width=".800"/><text x="50" y="23.500" font-size="11" text-anchor="middle" fill="#ffe9b0" font-family="serif">אמת</text>` + p.l("M43 46H57M30 70L38 78L34 88M70 66L64 76", .5, 1.400) + p.luz(`<circle cx="50" cy="82" r="9" fill="${p.cor}" fill-opacity=".8"/>`, .9) + coisa("estrela", 50, 82, .6, "#fff1c4", { op: .5 }) + p.olhos([[42, 36, 3.600, 2.400], [58, 36, 3.600, 2.400]]),
};

export function arteMago({ grau, cmd, detalhe, nome, rank }, { tam, bloq, cor }) {
  if (cmd) {
    const p = pincel(cor, cor, bloq);
    return quadro(p, { tam, nome, aura: .6, classe: "chefe", dentro: bloq ? p.d("M50 34C80 34 94 58 98 118H2C6 58 20 34 50 34Z", p.base) + p.d("M32 10H68L72 44H28Z", p.base) + `<g opacity=".7"><circle cx="50" cy="26" r="8" fill="none" stroke="${cor}" stroke-width="1.200" stroke-dasharray="3 3"/></g>` : CHEFE[cmd](p) });
  }
  if (bloq || !nome) { // posto vazio: o contorno do golem apagado, sem runa
    const p = pincel(cor, null, true);
    return quadro(p, { tam, nome, dentro: ({ soldado: barro, elite: bronze, cavaleiro: cristal }[grau] || barro)(p, 0) });
  }
  const p = pincel(cor, PEDRA[nome] || TOM[grau]), n = semente(nome), corpo = { soldado: barro, elite: bronze, cavaleiro: cristal }[grau](p, n);
  return quadro(p, { tam, nome, dentro: corpo + runa(p, rank || "D", 50, grau === "cavaleiro" ? 17 : 20, .085) + coisa([nome, detalhe], 50, 86, grau === "soldado" ? 1.050 : 1, mix(p.cor, "#ffffff", .3), { op: .32, w: 1.500 }) + p.olhos([[42.500, 34, 3, 2.200], [57.500, 34, 3, 2.200]]) });
}
