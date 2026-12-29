// Arte do Assassino: 100 pessoas comuns. Metade do rosto na sombra, o chapéu do círculo em que vivem e, no peito, o
// objeto do disfarce. Os quatro Grão-Mestres e o Ancião têm desenho próprio.
import { pincel, quadro, esp, mix, semente } from "./base.js";
import { coisa } from "./coisas.js";

// O que cobre a cabeça, por tipo. Devolve [atrás, frente]
const CHAPEU = {
  boina: p => ["", p.d("M31 34C26 22 38 14 52 15C68 15 78 24 70 33C60 30 42 30 31 34Z", p.claro) + p.l("M34 31C46 27 58 27 69 31", .5)],
  coco: p => ["", p.d("M34 32C33 14 67 14 66 32Z", p.claro) + p.d("M24 33C36 28 64 28 76 33C70 38 30 38 24 33Z", p.claro)],
  aba: p => ["", p.d("M36 30C38 12 62 12 64 30Z", p.claro) + p.d("M14 36C28 26 72 26 86 36C70 40 30 40 14 36Z", p.claro) + p.l("M36 28C46 31 54 31 64 28", .8, 1.6)],
  lenco: p => [p.d("M30 40C24 56 26 66 32 74L40 60Z", p.claro) + p.d("M70 40C76 56 74 66 68 74L60 60Z", p.claro), p.d("M30 46C24 26 34 14 50 14C66 14 76 26 70 46C66 32 58 26 50 26C42 26 34 32 30 46Z", p.claro) + [[38, 22], [50, 19], [62, 22], [33, 31], [67, 31]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="${p.cor}" fill-opacity=".6"/>`).join("")],
  capuz: p => [p.d("M50 8C72 8 82 30 82 54L88 84H12L18 54C18 30 28 8 50 8Z", p.claro), p.d("M50 10C66 12 72 28 70 46C70 58 64 66 60 70C66 54 66 26 50 22C34 26 34 54 40 70C36 66 30 58 30 46C28 28 34 12 50 10Z", p.base)],
  turbante: p => ["", p.d("M29 36C22 20 34 8 50 8C66 8 78 20 71 36C60 28 40 28 29 36Z", p.claro) + p.l("M30 30C40 16 58 12 70 20M29 24C42 12 60 18 71 30M44 9C52 14 60 22 64 31", .6, 1.1) + `<circle cx="50" cy="25" r="2.6" fill="${p.cor}"/>`],
  veu: p => [p.d("M50 8C72 8 80 26 80 48L90 96H10L20 48C20 26 28 8 50 8Z", p.claro), p.d("M31 47C31 24 38 18 50 18C62 18 69 24 69 47C66 34 62 28 50 28C38 28 34 34 31 47Z", p.base) + p.d("M32 49C40 53 60 53 68 49C68 64 60 74 50 76C40 74 32 64 32 49Z", mix(p.claro, "#ffffff", .06), `fill-opacity=".9"`) + p.l("M36 26C44 22 56 22 64 26", .7, 1)],
  fez: p => ["", p.d("M37 31L40 10H60L63 31C56 28 44 28 37 31Z", p.claro) + p.l("M50 10L64 14L66 26", .9, 1.2) + `<circle cx="66" cy="28" r="1.8" fill="${p.cor}"/>`],
  coque: p => [p.c(50, 12, 8, p.claro), p.d("M30 46C24 26 36 17 50 17C64 17 76 26 70 46C66 34 60 30 50 27C40 30 34 34 30 46Z", p.claro) + p.l("M40 21C44 25 47 26 50 27M60 21C56 25 53 26 50 27M44 9L56 14", .5)],
  tranca: p => [p.d("M66 40C76 50 74 66 80 76C82 86 74 92 72 100C68 92 66 82 68 72C64 62 62 52 62 44Z", p.claro) + p.l("M68 54L74 58M69 64L76 68M70 76L78 80", .6), p.d("M30 46C24 26 36 16 50 16C64 16 76 26 70 46C64 36 54 32 44 26C38 32 34 38 30 46Z", p.claro)],
  peruca: p => [esp(p.d("M32 28C20 30 18 44 22 52C16 56 18 68 24 70C22 78 30 82 35 76L38 46Z", p.claro)), p.d("M29 42C24 18 38 10 50 10C62 10 76 18 71 42C64 28 58 26 50 26C42 26 36 28 29 42Z", p.claro) + p.l("M38 14C40 20 42 24 44 26M50 11V26M62 14C60 20 58 24 56 26", .5)],
  cabelo: p => ["", p.d("M31 42C25 24 36 13 50 14C66 13 75 24 69 42C68 32 62 30 58 24C50 32 38 28 31 42Z", p.claro)],
  capacete: p => [p.d("M30 38C28 52 26 58 24 64L36 66ZM70 38C72 52 74 58 76 64L64 66Z", p.claro), p.d("M31 38C28 18 40 10 50 9C60 10 72 18 69 38C60 32 40 32 31 38Z", p.claro) + p.l("M50 9V33M33 33C44 28 56 28 67 33", .6) + p.d("M48 32H52V46L50 48L48 46Z", p.claro)],
  quepe: p => ["", p.d("M30 28C28 16 40 11 50 11C60 11 72 16 70 28L66 33H34Z", p.claro) + p.d("M33 32C42 29 58 29 67 32C64 38 36 38 33 32Z", p.base) + `<circle cx="50" cy="22" r="2.6" fill="${p.cor}"/>`],
  gola: p => [esp(p.d("M44 66C36 60 26 60 20 66C24 74 34 80 44 80Z", p.claro)), p.d("M31 40C26 22 38 13 50 13C62 13 74 22 69 40C64 30 60 27 50 27C40 27 36 30 31 40Z", p.claro)],
};
const CIRCULO = { D: ["boina", "lenco", "coco", "aba", "cabelo", "capuz", "tranca"], C: ["turbante", "veu", "fez", "aba", "lenco", "turbante"], B: ["peruca", "coque", "gola", "cabelo", "peruca", "tranca"], A: ["capacete", "quepe", "capuz", "coque", "cabelo", "capacete"], S: ["capuz", "veu", "cabelo", "tranca"] };
const FIXO = { barbeiro: "cabelo", copeira: "coque", "general": "quepe", "prima do rei": "coque", "ilusionista": "fez", "cavalariço": "boina", "jardineiro": "aba", "arqueira": "capuz", "contadora de histórias": "lenco", "profissão desconhecida": "capuz", "governanta do prefeito": "coque", "porteiro": "quepe" };
const TOM = { D: "#8a94a8", C: "#c08858", B: "#8c86c8", A: "#5a86a0", S: "#c8e0e4" };

function pessoa(p, { rank, detalhe, nome, grau }) {
  const n = semente(nome), op = CIRCULO[rank] || CIRCULO.D, [atras, chapeu] = CHAPEU[FIXO[detalhe] || op[n % op.length]](p);
  const barba = (n >> 4) % 4, homem = !/(eira|ora|ã|triz|dona|prima|dama|mestra|isa|oira|iã|tista da|tora)\b|^(costureira|boticária|secretária|governanta|médica|engenheira|arqueira)/.test(detalhe || "") && /o$|or$|ista$|eiro$|ate$|xate$|eu$|ário$/.test(detalhe || "");
  const rosto = "M50 22C62 22 69 31 69 43C69 57 60 69 50 72C40 69 31 57 31 43C31 31 38 22 50 22Z";
  return atras + p.d("M50 66C58 74 76 74 86 84C92 92 94 106 95 118H5C6 106 8 92 14 84C24 74 42 74 50 66Z", p.sumir)
    + p.d(rosto, p.claro) + `<path d="M50 22C62 22 69 31 69 43C69 57 60 69 50 72Z" fill="#000" fill-opacity=".55"/>`
    + (homem && barba === 1 ? p.d("M33 50C36 66 44 74 50 78C56 74 64 66 67 50C62 60 58 58 50 58C42 58 38 60 33 50Z", p.base) : homem && barba === 2 ? p.l("M42 58C46 55 49 57 50 58C51 57 54 55 58 58", .8, 1.8) : p.l("M45 62C48 64 52 64 55 62", .5, 1))
    + p.l("M50 44V54L47 55.500", .35, .9) + esp(p.l("M37 40C40 38 43 38 46 40", .5, 1.1)) + chapeu
    + esp(p.l("M44 74L36 84L42 100", .4)) + (grau === "elite" ? p.l("M22 82L74 118", .75, 2.4) : grau === "cavaleiro" ? esp(p.l("M30 86C24 94 24 106 32 114M27 90L22 89M25 97L20 98M26 105L21 108", .85, 1.4)) : "")
    + coisa([detalhe, nome], 50, 98, grau === "soldado" ? .92 : 1, p.cor, { op: .28, w: 1.4 })
    + p.olhos([[42, 45, 3, 1.7, 4], [58, 45, 3, 1.7, -4]]);
}

const CHEFE = {
  D: p => p.luz(`<circle cx="80" cy="22" r="13" fill="${p.cor}" fill-opacity=".75"/>`, .9) + p.d("M50 6C68 8 74 26 72 44L88 118H12L28 44C26 26 32 8 50 6Z", p.claro) + p.d("M50 22C61 22 66 31 66 41C66 54 58 60 50 62C42 60 34 54 34 41C34 31 39 22 50 22Z", "#0a0c12")
    + p.d("M35 48C38 66 40 86 50 98C60 86 62 66 65 48C60 58 56 55 50 55C44 55 40 58 35 48Z", mix(p.claro, "#ffffff", .35)) + p.l("M44 62C45 74 47 84 50 92M56 62C55 74 53 84 50 92", .4) + p.l("M80 34V116", .9, 2.6) + p.d("M73 14H87L85 31H75Z", mix(p.cor, "#000000", .55)) + p.d("M71 14L80 6L89 14Z", p.claro)
    + `<path d="M80 17C84 22 83 26 80 28C77 26 76 22 80 17Z" fill="#fff3cf"/>` + [[10, 60], [18, 34], [6, 88]].map(([x, y]) => p.luz(`<circle cx="${x}" cy="${y}" r="3.4" fill="${p.cor}"/>`, .7) + p.l(`M${x} ${y + 4}V${y + 24}`, .3)).join("") + p.d("M70 62C76 58 84 60 84 66C82 72 74 72 70 70Z", p.claro) + p.olhos([[43, 42], [57, 42]]),
  C: p => p.d("M50 6C76 6 84 28 84 50L96 118H4L16 50C16 28 24 6 50 6Z", p.claro) + p.d("M50 22C62 22 68 31 68 42C68 56 60 66 50 70C40 66 32 56 32 42C32 31 38 22 50 22Z", "#0a0c12") + p.d("M30 48C40 54 60 54 70 48C74 66 66 84 50 88C34 84 26 66 30 48Z", mix(p.claro, p.cor, .18), `fill-opacity=".92"`)
    + p.l("M30 30C40 16 60 16 70 30", .95, 1.6) + [[34, 25], [42, 20.500], [50, 19], [58, 20.500], [66, 25]].map(([x, y]) => `<circle cx="${x}" cy="${y + 3}" r="1.900" fill="#ffe3a8"/>`).join("")
    + [[14, 62, -8], [24, 84, 6], [38, 96, -4], [62, 96, 5], [76, 84, -6], [86, 62, 9], [50, 106, 0]].map(([x, y, a], i) => `<g transform="rotate(${a} ${x} ${y})"><path d="M${x} ${y - 12}V${y - 7}" stroke="${p.cor}" stroke-opacity=".6" stroke-width=".8"/><rect x="${x - 7}" y="${y - 7}" width="14" height="9" rx="1.5" fill="#f1e2c4" fill-opacity=".9"/><path d="M${x - 5} ${y - 4}h${6 + i % 3 * 2}M${x - 5} ${y - 1}h${9 - i % 2 * 3}" stroke="#4a2a3a" stroke-width="1"/></g>`).join("") + p.olhos([[42, 43, 3.4, 1.9, 8], [58, 43, 3.4, 1.9, -8]]),
  B: p => p.luz(p.l("M14 6L22 24L15 26L26 46M88 10L78 26L86 29L76 48", .95, 1.6, "#cfe0ff")) + p.d("M50 8C66 8 74 22 72 40L70 60C84 66 92 84 94 118H6C8 84 16 66 30 60L28 40C26 22 34 8 50 8Z", p.sumir) + esp(p.d("M44 66C30 48 20 50 14 44C16 66 26 82 42 88Z", p.claro))
    + p.d("M50 18C62 18 67 28 66 40C65 54 58 64 50 68C42 64 35 54 34 40C33 28 38 18 50 18Z", "#04050a") + p.d("M36 34C44 30 56 30 64 34C64 44 58 48 54 46L50 42L46 46C42 48 36 44 36 34Z", p.cor, `fill-opacity=".9"`) + `<path d="M39 39C42 36 46 37 47 40C44 42 41 42 39 39ZM61 39C58 36 54 37 53 40C56 42 59 42 61 39Z" fill="#04050a"/>`
    + Array.from({ length: 4 }, (_, l) => Array.from({ length: 6 }, (_, k) => (l + k) % 2 ? "" : `<path d="M${20 + k * 10 - l * 1.500} ${96 + l * 6}h10v6h-10z" fill="${p.cor}" fill-opacity=".45"/>`).join("")).join("") + coisa("cavalo", 30, 86, .75, p.cor, { op: .7 }) + coisa("tiara", 70, 88, .6, p.cor, { op: .7 }) + p.olhos([[43, 39.500, 1.6, 1.1], [57, 39.500, 1.6, 1.1]], "#cfe0ff"),
  A: p => p.d("M50 2C56 14 62 24 64 32L92 40C72 48 28 48 8 40L36 32C38 24 44 14 50 2Z", p.claro) + p.d("M34 46C24 64 14 88 6 118H94C86 88 76 64 66 46Z", p.sumir) + p.d("M50 38C60 38 65 46 64 54C62 64 56 72 50 74C44 72 38 64 36 54C35 46 40 38 50 38Z", "#0a0b14")
    + [[22, 80, 5], [36, 88, 4], [50, 84, 5.500], [66, 90, 4], [78, 80, 5], [16, 98, 5], [30, 106, 5], [46, 102, 4], [60, 108, 5.500], [74, 102, 4.500], [86, 100, 4.500], [40, 22, 2.6], [54, 28, 2.400], [48, 12, 2], [22, 41, 2.600], [78, 41, 2.600]].map(([x, y, r], i) => `<g opacity="${i % 4 === 3 ? .5 : .95}"><path d="M${x - r * 1.500} ${y}Q${x} ${y - r * 1.500} ${x + r * 1.500} ${y}Q${x} ${y + r * 1.500} ${x - r * 1.500} ${y}Z" fill="#04050a" stroke="${p.cor}" stroke-width=".9"/><circle cx="${x + (i % 3 - 1) * r * .4}" cy="${y}" r="${r * .5}" fill="${p.cor}"/></g>`).join("") + p.olhos([[44, 55, 3.200, 2, 10], [56, 55, 3.200, 2, -10]]),
  S: p => p.d("M0 84L22 44L34 60L52 16L70 56L80 42L100 84V118H0Z", mix(p.claro, "#0a1a20", .5)) + `<path d="M52 16L60 34L54 31L50 38L45 33Z" fill="#fff" fill-opacity=".55"/>` + p.d("M50 26C70 26 78 46 78 64L88 118H12L22 64C22 46 30 26 50 26Z", mix(p.claro, "#ffffff", .22)) + p.l("M24 66C34 34 66 34 76 66", .9, 1.6, "#ffe08a") + p.d("M50 40C62 40 67 50 66 60C65 72 58 78 50 80C42 78 35 72 34 60C33 50 38 40 50 40Z", "#05080d")
    + p.d("M36 66C38 84 42 100 50 110C58 100 62 84 64 66C59 74 56 71 50 71C44 71 41 74 36 66Z", "#dfe9ee", `fill-opacity=".9"`) + p.l("M45 78C46 88 48 96 50 102M55 78C54 88 52 96 50 102", .5, .9, "#5a7480") + coisa("chave", 80, 98, .7, "#ffe08a", { op: .5 }) + p.olhos([[43, 59, 3.400, 1.900, 6], [57, 59, 3.400, 1.900, -6]]),
};

export function arteAssassino({ grau, cmd, detalhe, nome, rank }, { tam, bloq, cor }) {
  if (cmd) {
    const p = pincel(cor, cor, bloq);
    return quadro(p, { tam, nome, aura: .6, classe: "chefe", dentro: bloq ? `${p.d("M50 6C72 8 78 26 76 48L92 118H8L24 48C22 26 28 8 50 6Z", p.claro)}${p.d("M50 24C62 24 67 34 66 46C64 60 58 68 50 72C42 68 36 60 34 46C33 34 38 24 50 24Z", "#04050a")}` : CHEFE[cmd](p) });
  }
  if (bloq || !detalhe) { // ainda não recrutado: só o vulto de capuz
    const p = pincel(cor, null, true);
    return quadro(p, { tam, nome, dentro: p.d("M50 18C66 20 72 34 71 50C71 60 76 66 84 74C92 84 94 100 95 118H5C6 100 8 84 16 74C24 66 29 60 29 50C28 34 34 20 50 18Z", p.base) + p.l("M42 46C42 38 58 38 58 46C58 52 50 52 50 60M50 66V67", .6, 2.200) + (grau === "cavaleiro" ? p.l("M36 90L50 102L64 90", .5, 1.6) : grau === "elite" ? p.l("M40 92H60", .5, 1.6) : "") });
  }
  const p = pincel(cor, TOM[rank] || TOM.D);
  return quadro(p, { tam, nome, dentro: pessoa(p, { rank, detalhe, nome, grau }) });
}
