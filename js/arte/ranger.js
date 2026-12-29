// Arte do Ranger: 100 feras vivas. Cada espécie usa um molde (rosto de frente ou corpo de lado) com orelhas, chifres,
// bico, marcas e cor próprios. Nenhuma é lobo: o único lobo do jogo é Ezer (ezer.js).
import { pincel, quadro, esp, mix } from "./base.js";

const BUSTO = "M50 56C66 56 78 70 82 92L88 118H12L18 92C22 70 34 56 50 56Z";
const olhosF = (p, y = 46, x = 9, a = 8, r = 3) => p.olhos([[50 - x, y, r, 1.9, a], [50 + x, y, r, 1.9, -a]]);
const nariz = (p, y, w = 3.4) => `<path d="M${50 - w} ${y}H${50 + w}L50 ${y + w}Z" fill="${p.cor}" fill-opacity=".75"/>`;
const bigodes = p => esp(p.l("M40 60L24 57M40 62L25 64", .4, .6));

const FACE = {
  felino: (p, o) => ({
    atras: [o.juba ? p.d("M50 12C64 8 80 18 84 32C92 44 90 62 80 72C72 86 60 88 50 88C40 88 28 86 20 72C10 62 8 44 16 32C20 18 36 8 50 12Z", p.claro) + esp(p.l("M30 26L22 18M24 44L12 42M28 64L16 70M38 78L32 88", .45)) : ""],
    corpo: p.d(BUSTO, p.sumir) + esp(p.d("M29 40L26 17C34 19 41 24 45 30Z") + p.f("M31 34L29.5 22C34 24 38 27 41 30Z", p.cor, .22) + (o.tufo ? p.l("M26 17L24 8", .8, 1.2) : ""))
      + p.d("M50 26C63 26 73 34 74 46C74 58 64 69 50 71C36 69 26 58 26 46C27 34 37 26 50 26Z"),
    frente: p.f("M41 57C43 52.5 57 52.5 59 57C59 63.5 55 66.5 50 66.5C45 66.5 41 63.5 41 57Z", p.claro) + nariz(p, 55) + p.l("M50 58.5V62M50 62C48 64.5 45.5 64.5 44 63M50 62C52 64.5 54.5 64.5 56 63", .6, .8) + bigodes(p)
      + (o.marca === "listras" ? p.l("M50 28V36M45 29L46 35M55 29L54 35", .7, 1.6) + esp(p.l("M28 46L36 48M29 53L37 53M32 60L39 58M22 84L34 88M20 94L32 98", .65, 1.7)) : "")
      + (o.marca === "pintas" ? esp([[33, 40], [38, 34], [32, 50], [36, 58], [28, 84], [36, 92], [24, 96], [40, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="none" stroke="${p.cor}" stroke-opacity=".6" stroke-width=".9"/>`).join("")) : ""),
    olhos: olhosF(p, 45, 10.5, 12, 3.6),
  }),
  raposa: (p, o) => ({
    atras: [p.d("M72 112C98 108 100 76 86 60C90 78 82 92 66 98Z", p.claro) + p.f("M86 60C93 68 95 78 93 86C89 82 87 72 86 60Z", "#ffffff", .35)],
    corpo: p.d(BUSTO, p.sumir) + esp(p.d("M29 42L23 12C33 16 42 23 46 32Z") + p.f("M30 34L27 18C33 21 38 25 41 31Z", p.cor, .25))
      + p.d("M50 28C62 28 73 35 75 44C70 56 58 64 50 75C42 64 30 56 25 44C27 35 38 28 50 28Z"),
    frente: esp(p.f("M25 44C35 46 44 56 50 75C42 64 30 56 25 44Z", "#ffffff", .22)) + `<ellipse cx="50" cy="71.5" rx="3.2" ry="2.4" fill="${p.cor}"/>` + (o.estrelas ? [[34, 86], [62, 92], [48, 100], [70, 82], [40, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.2" fill="#fff" fill-opacity=".8"/>`).join("") : ""),
    olhos: olhosF(p, 48, 10, 18),
  }),
  urso: (p, o) => ({
    corpo: p.d("M50 52C72 52 88 68 92 92L96 118H4L8 92C12 68 28 52 50 52Z", p.sumir) + esp(p.c(29, 27, 9) + `<circle cx="29.5" cy="28" r="4.6" fill="${p.cor}" fill-opacity=".2"/>`)
      + p.d("M50 22C67 22 78 33 78 48C78 63 65 74 50 74C35 74 22 63 22 48C22 33 33 22 50 22Z"),
    frente: p.e(50, 60, 13, 10.5, p.claro) + `<ellipse cx="50" cy="55" rx="4.4" ry="3" fill="${p.cor}" fill-opacity=".85"/>` + p.l("M50 58V63M50 63C47 66 44 65 43 63.5M50 63C53 66 56 65 57 63.5", .6, .9)
      + (o.lua ? p.f("M36 88C42 96 58 96 64 88C60 102 40 102 36 88Z", p.cor, .5) : ""),
    olhos: olhosF(p, 45, 11, 6, 2.8),
  }),
  lebre: (p, o) => ({
    corpo: p.d("M50 62C62 62 72 74 75 92L78 118H22L25 92C28 74 38 62 50 62Z", p.sumir) + esp(p.d(o.curta ? "M44 36C35 24 33 10 38 6C45 8 48 22 48 34Z" : "M44 36C32 20 30 4 36 0C44 2 48 20 48 34Z") + p.f("M43 31C37 20 35 10 37.5 6C42 10 45 22 45 31Z", p.cor, .25))
      + p.d("M50 32C62 32 69 41 69 52C69 63 61 71 50 71C39 71 31 63 31 52C31 41 38 32 50 32Z"),
    frente: p.e(50, 62, 8, 6, p.claro) + nariz(p, 58, 2.4) + p.l("M50 60.5V64", .6, .8) + `<path d="M48 64.5H52V68H48Z" fill="#fff" fill-opacity=".75"/>` + bigodes(p),
    olhos: olhosF(p, 50, 10.5, 4, 2.8),
  }),
  roedor: (p, o) => ({
    atras: [o.cauda ? p.d("M66 112C96 108 98 64 80 46C94 40 104 60 100 80C98 100 86 116 66 118Z", p.claro) + p.d("M62 104C86 96 88 64 72 44C62 34 78 26 86 36C98 52 96 92 70 112Z", p.claro) : ""],
    corpo: p.d("M50 60C64 60 74 74 77 94L80 118H20L23 94C26 74 36 60 50 60Z", p.sumir) + esp(p.c(o.larga ? 33 : 32, o.larga ? 32 : 33, o.larga ? 5 : 7) + `<circle cx="32.5" cy="33.5" r="3" fill="${p.cor}" fill-opacity=".22"/>`)
      + p.d(o.larga ? "M50 28C64 28 70 36 70 48C70 62 62 74 50 74C38 74 30 62 30 48C30 36 36 28 50 28Z" : "M50 30C63 30 71 40 71 51C71 63 61 71 50 71C39 71 29 63 29 51C29 40 37 30 50 30Z"),
    frente: p.e(50, 61, o.larga ? 11 : 9, o.larga ? 9 : 6.5, p.claro) + `<ellipse cx="50" cy="57" rx="3" ry="2" fill="${p.cor}"/>` + `<path d="M47 65H53V70.5H47Z" fill="#fff" fill-opacity=".8"/>` + bigodes(p) + (o.listra ? p.l("M50 30V44", .6, 2.4) : ""),
    olhos: olhosF(p, o.larga ? 44 : 48, 10, 0, 2.6),
  }),
  mustela: (p, o) => ({
    corpo: p.d("M50 54C62 56 66 68 67 84L74 118H26L33 84C34 68 38 56 50 54Z", p.sumir) + esp(p.c(31, 34, 5.4))
      + p.d("M50 27C64 27 73 36 73 47C73 58 62 67 50 68C38 67 27 58 27 47C27 36 36 27 50 27Z"),
    frente: (o.mascara ? esp(p.f("M29 42C35 38 43 40 48 47C43 54 34 54 29 50Z", "#000", .65) + p.l("M29 42C35 38 43 40 48 47", .5)) : "") + (o.faixa ? esp(p.f("M44 28C45 40 44 52 46 60H50V27Z", "#ffffff", .25)) : "")
      + p.e(50, 59, o.focinho ? 7 : 9, o.focinho ? 9 : 6.4, p.claro) + `<ellipse cx="50" cy="${o.focinho ? 61 : 56}" rx="3.4" ry="2.4" fill="${p.cor}"/>` + bigodes(p)
      + (o.peito ? p.f("M42 72C46 90 54 90 58 72C56 104 44 104 42 72Z", "#ffffff", .25) : ""),
    olhos: olhosF(p, 46, 10.5, 6, 2.6),
  }),
  cervo: (p, o) => {
    const G = {
      ramo: "M43 29C38 18 38 10 33 2M40 22C34 20 29 15 28 9M37 13C34 12 31 9 31 5",
      galhada: "M43 29C36 20 35 8 27 0M39 21C30 19 22 13 20 4M34 11C28 9 24 5 24 0M41 25C32 26 24 24 18 18",
      curto: "M44 29C42 22 42 17 40 12", cabra: null, palma: null,
    }[o.chifre];
    return {
      corpo: p.d("M50 60C60 60 70 72 75 92L80 118H20L25 92C30 72 40 60 50 60Z", p.sumir) + esp(p.d("M38 38C30 28 18 27 13 33C20 43 30 45 39 43Z") + p.f("M34 39C28 33 22 31 18 34C23 40 29 42 35 41Z", p.cor, .22))
        + p.d("M50 27C60 27 65 34 64 45C62 58 58 71 50 76C42 71 38 58 36 45C35 34 40 27 50 27Z"),
      frente: (G ? esp(p.l(G, .9, 2.2)) : "") + (o.chifre === "cabra" ? esp(p.d("M44 29C41 14 31 5 18 8C29 11 35 20 38 31Z", p.claro) + p.l("M40 20L35 23M36 14L31 18M30 10L27 14", .5)) : "")
        + (o.chifre === "gancho" ? esp(p.d("M45 29C44 18 44 10 36 6C39 12 40 20 41 30Z", p.claro)) : "") + (o.chifre === "caracol" ? esp(`<path d="M42 28C28 18 12 26 12 40C12 52 26 55 30 45C32 38 25 34 21 39" fill="none" stroke="${p.claro}" stroke-width="7" stroke-linecap="round"/>` + p.l("M42 25C28 14 9 23 8 40C8 56 28 60 33 46", .55, .9)) : "")
        + (o.chifre === "palma" ? esp(p.d("M43 30C36 26 32 24 27 24C14 24 6 16 4 4L12 11L14 1L21 11L26 2L29 13L36 8C36 16 40 22 45 27Z", p.claro)) : "")
        + (o.chifre === "unico" ? p.luz(p.f("M46.5 30L50 -2L53.5 30Z", p.cor, .9)) + p.f("M47 30L50 0L53 30Z", "#fff", .85) + p.l("M47.6 24L52.6 21M48.2 17L52 14.6M48.8 10L51.4 8", .8, .8, p.cor) : "")
        + `<ellipse cx="50" cy="71" rx="4.6" ry="3" fill="${p.cor}" fill-opacity=".8"/>` + (o.pinta ? esp([[30, 86], [36, 94], [26, 98], [40, 82]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="#fff" fill-opacity=".45"/>`).join("")) : "")
        + (o.crina ? esp(p.d("M46 26C40 30 36 40 36 52C30 46 30 32 40 24Z", p.claro)) : ""),
      olhos: olhosF(p, 45, 9.6, -10, 2.8),
    };
  },
  bovino: (p, o) => ({
    corpo: p.d("M50 46C76 44 92 62 95 90L98 118H2L5 90C8 62 24 44 50 46Z", p.sumir) + (o.corcova ? p.d("M18 66C22 38 38 26 50 26C62 26 78 38 82 66Z", p.claro) : "")
      + esp(p.d("M33 42C24 38 16 40 13 45C20 51 28 51 35 48Z")) + p.d("M50 28C64 28 70 35 69 46C67 60 62 74 50 76C38 74 33 60 31 46C30 35 36 28 50 28Z"),
    frente: esp(p.d({ longo: "M35 32C20 34 8 28 4 12C14 22 26 22 38 26Z", curto: "M34 34C22 34 16 26 17 15C22 24 30 25 38 28Z", caido: "M46 29C32 26 20 32 18 48C16 56 22 60 26 54C25 44 32 36 44 36Z" }[o.chifre || "curto"], p.claro))
      + p.e(50, 67, 11, 7.6, p.claro) + `<ellipse cx="45.5" cy="67" rx="1.7" ry="1.2" fill="${p.cor}"/><ellipse cx="54.5" cy="67" rx="1.7" ry="1.2" fill="${p.cor}"/>`
      + (o.pelo ? p.d("M38 28C44 22 56 22 62 28C60 38 56 40 54 34C52 42 48 42 46 34C44 40 40 38 38 28Z", p.claro) + esp(p.l("M20 84L24 96M28 80L32 94M36 84L38 98", .4)) : ""),
    olhos: olhosF(p, 48, 12, 10, 2.8),
  }),
  equino: (p, o) => ({
    atras: [p.d("M52 18C70 22 82 40 80 66C76 60 74 54 70 50C72 66 68 78 62 84L48 40Z", p.claro)],
    corpo: p.d("M50 54C64 56 74 70 78 92L82 118H18L22 92C26 70 36 56 50 54Z", p.sumir) + esp(p.d(o.longa ? "M42 30C34 20 32 6 36 2C43 6 47 18 47 28Z" : "M42 30C37 24 36 15 39 11C44 15 47 22 47 28Z"))
      + (o.la ? p.d("M50 22C64 20 70 30 66 40C72 48 66 58 60 58H40C34 58 28 48 34 40C30 30 36 20 50 22Z", p.claro) : "") + p.d("M50 25C60 25 64 33 63 44C62 58 59 74 50 79C41 74 38 58 37 44C36 33 40 25 50 25Z"),
    frente: p.d("M44 25C48 20 54 20 57 24C56 34 54 40 50 44C50 36 46 32 44 25Z", p.claro) + `<ellipse cx="46.5" cy="70" rx="1.6" ry="1.2" fill="${p.cor}"/><ellipse cx="53.5" cy="70" rx="1.6" ry="1.2" fill="${p.cor}"/>`,
    olhos: olhosF(p, 46, 9.4, -12, 2.7),
  }),
  javali: p => ({
    corpo: p.d("M50 44C76 42 90 62 94 90L98 118H2L6 90C10 62 24 42 50 44Z", p.sumir) + p.l("M34 34L30 22M41 30L39 17M50 29V15M59 30L61 17M66 34L70 22", .6, 2) + esp(p.d("M32 38L20 24C32 24 40 28 44 34Z"))
      + p.d("M50 28C66 28 74 38 72 50C70 62 62 74 50 76C38 74 30 62 28 50C26 38 34 28 50 28Z"),
    frente: p.e(50, 65, 11, 8, p.claro) + `<ellipse cx="46" cy="65" rx="2" ry="2.6" fill="${p.cor}"/><ellipse cx="54" cy="65" rx="2" ry="2.6" fill="${p.cor}"/>` + esp(`<path d="M38 72C32 70 29 62 31 55C33 62 37 66 42 67Z" fill="#f2ead6"/>`),
    olhos: olhosF(p, 47, 12, 14, 2.6),
  }),
  paquiderme: (p, o) => ({
    corpo: p.d("M50 44C78 44 94 62 97 90L100 118H0L3 90C6 62 22 44 50 44Z", p.sumir) + esp(p.d("M32 32C24 26 22 18 26 15C34 17 38 24 38 30Z"))
      + p.d(o.boca ? "M50 26C62 26 68 32 68 42C82 50 84 74 66 80H34C16 74 18 50 32 42C32 32 38 26 50 26Z" : o.tromba ? "M50 26C64 26 70 36 68 48C66 58 60 62 58 70C58 82 54 88 50 88C46 88 42 82 42 70C40 62 34 58 32 48C30 36 36 26 50 26Z" : "M50 28C66 28 72 38 70 50C70 66 62 78 50 80C38 78 30 66 30 50C28 38 34 28 50 28Z"),
    frente: (o.corno ? p.d("M44 66C45 50 48 34 50 24C52 34 55 50 56 66Z", mix(p.claro, "#ffffff", .3)) + p.d("M46 46C47 40 49 34 50 30C51 34 53 40 54 46Z", mix(p.claro, "#ffffff", .2)) : "")
      + (o.boca ? `<ellipse cx="40" cy="62" rx="3" ry="2.2" fill="${p.cor}"/><ellipse cx="60" cy="62" rx="3" ry="2.2" fill="${p.cor}"/>` + p.l("M26 72C38 78 62 78 74 72", .6) + esp(`<path d="M35 74L36.5 80L38.5 75.4Z" fill="#fff" fill-opacity=".8"/>`) : "") + (o.tromba ? `<ellipse cx="47.6" cy="83" rx="1.2" ry="1.6" fill="${p.cor}"/><ellipse cx="52.4" cy="83" rx="1.2" ry="1.6" fill="${p.cor}"/>` : "")
      + (o.pelo ? esp(p.l("M20 76L22 92M28 72L30 90M36 84L37 100M12 88L13 104M30 34L26 42", .45, 1.2)) : ""),
    olhos: olhosF(p, o.boca ? 40 : 47, 11, 8, 2.4),
  }),
  macaco: p => ({
    atras: [p.l("M72 100C96 100 98 70 84 66C76 64 74 74 81 75", .8, 3.2)],
    corpo: p.d(BUSTO, p.sumir) + esp(p.c(27, 47, 6)) + p.d("M50 22C66 22 74 34 73 47C72 62 62 72 50 72C38 72 28 62 27 47C26 34 34 22 50 22Z"),
    frente: p.d("M50 40C54 34 66 35 67 46C67 60 60 68 50 68C40 68 33 60 33 46C34 35 46 34 50 40Z", p.claro) + `<path d="M48 55H52" stroke="${p.cor}" stroke-width="1.6"/>` + p.l("M43 61C47 64.5 53 64.5 57 61", .7) + p.f("M36 26C44 18 56 18 64 26C58 32 42 32 36 26Z", "#000", .5),
    olhos: olhosF(p, 47, 8.6, 0, 2.7),
  }),
  espinho: p => ({
    atras: [Array.from({ length: 21 }, (_, i) => { const a = Math.PI * (1.04 + i * .046), r = 44 + (i % 2) * 7; return `<path d="M50 70L${(50 + Math.cos(a) * r).toFixed(1)} ${(66 + Math.sin(a) * r * 1.18).toFixed(1)}" stroke="${p.cor}" stroke-opacity=".7" stroke-width="1.5"/>`; }).join("")],
    corpo: p.d("M50 38C74 38 86 62 86 88L90 118H10L14 88C14 62 26 38 50 38Z", p.sumir) + p.d("M50 44C62 44 68 52 67 61C66 70 58 77 50 79C42 77 34 70 33 61C32 52 38 44 50 44Z"),
    frente: `<ellipse cx="50" cy="73" rx="3.4" ry="2.6" fill="${p.cor}"/>`, olhos: olhosF(p, 60, 8, 0, 2.6),
  }),
  tatu: p => ({
    atras: [p.d("M50 24C80 24 92 58 92 96L88 118H12L8 96C8 58 20 24 50 24Z", p.claro) + [40, 54, 68, 82, 96].map((y, i) => p.l(`M${26 - i * 4} ${y}C36 ${y - 8} 64 ${y - 8} ${74 + i * 4} ${y}`, .55, 1.4)).join("")],
    corpo: esp(p.d("M44 50C36 42 34 30 38 27C45 30 48 40 48 48Z")) + p.d("M50 46C60 46 64 54 62 62C60 74 55 86 50 90C45 86 40 74 38 62C36 54 40 46 50 46Z"),
    frente: `<ellipse cx="50" cy="86" rx="2.6" ry="2" fill="${p.cor}"/>`, olhos: olhosF(p, 60, 7, 0, 2.3),
  }),
  foca: (p, o) => ({
    corpo: p.d("M50 58C68 58 80 74 84 96L90 118H10L16 96C20 74 32 58 50 58Z", p.sumir) + p.d("M50 26C66 26 75 38 74 52C73 65 62 74 50 74C38 74 27 65 26 52C25 38 34 26 50 26Z"),
    frente: esp(p.e(44.5, 61, 7, 6, p.claro)) + `<ellipse cx="50" cy="56" rx="3.8" ry="2.6" fill="${p.cor}"/>` + bigodes(p) + (o.presas ? esp(`<path d="M41 66C40 78 41 88 44 94C46 86 46.6 76 46 66Z" fill="#f2ead6"/>`) : ""),
    olhos: olhosF(p, 47, 11, 0, 3.4),
  }),
  tartaruga: p => ({
    atras: [p.d("M50 30C78 30 94 58 94 86C94 104 84 112 50 112C16 112 6 104 6 86C6 58 22 30 50 30Z", p.claro) + p.l("M50 32V54M30 40L38 58M70 40L62 58M14 70L32 72M86 70L68 72M10 92L30 92M90 92L70 92", .55, 1.3)],
    corpo: p.d("M50 52C62 52 68 60 67 70C66 82 58 90 50 90C42 90 34 82 33 70C32 60 38 52 50 52Z"),
    frente: p.l("M40 81C46 85 54 85 60 81", .7) + `<ellipse cx="47.6" cy="74" rx="1" ry=".8" fill="${p.cor}"/><ellipse cx="52.4" cy="74" rx="1" ry=".8" fill="${p.cor}"/>`, olhos: olhosF(p, 66, 9, 0, 2.8),
  }),
  anfibio: (p, o) => ({
    corpo: p.d("M50 56C76 56 88 76 90 96L94 118H6L10 96C12 76 24 56 50 56Z", p.sumir) + esp(p.c(31, 34, 9.5, p.claro)) + p.d("M50 34C72 34 82 46 80 57C76 70 62 74 50 74C38 74 24 70 20 57C18 46 28 34 50 34Z"),
    frente: p.l("M24 58C36 67 64 67 76 58", .8, 1.2) + esp(p.f("M34 66C38 74 44 74 48 69Z", p.cor, .14)) + (o.verruga ? esp([[36, 46], [42, 52], [30, 52], [24, 90], [34, 96]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5" fill="${p.cor}" fill-opacity=".45"/>`).join("")) : ""),
    olhos: p.olhos([[31, 33, 4, 3.2], [69, 33, 4, 3.2]]),
  }),
  reptil: (p, o) => ({
    corpo: p.d("M50 58C70 60 82 78 86 98L90 118H10L14 98C18 78 30 60 50 58Z", p.sumir) + esp(p.c(35, 33, 7, p.claro)) + p.d(o.dentes ? "M50 32C64 32 72 38 72 46C76 58 72 80 62 88H38C28 80 24 58 28 46C28 38 36 32 50 32Z" : "M50 30C66 30 76 40 75 52C74 64 62 76 50 78C38 76 26 64 25 52C24 40 34 30 50 30Z"),
    frente: (o.dentes ? p.l("M30 70C38 76 62 76 70 70", .7, 1.2) + Array.from({ length: 7 }, (_, i) => `<path d="M${33 + i * 5} ${72 + (i % 6 ? 1.4 : 0)}L${35 + i * 5} 78L${37 + i * 5} ${72 + (i % 5 ? 1.4 : 0)}Z" fill="#fff" fill-opacity=".85"/>`).join("") + `<ellipse cx="44" cy="62" rx="2" ry="1.4" fill="${p.cor}"/><ellipse cx="56" cy="62" rx="2" ry="1.4" fill="${p.cor}"/>`
      : p.l("M30 60C40 68 60 68 70 60", .7, 1.1) + p.l("M50 66V80M50 80L46 86M50 80L54 86", .9, 1.3, "#ff7a8a")) + esp(p.l("M42 40L38 48M46 46L43 54", .35)) + (o.pintas ? esp([[36, 48], [40, 58], [26, 92], [36, 100], [32, 86]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3" ry="2" fill="${p.cor}" fill-opacity=".45"/>`).join("")) : ""),
    olhos: p.olhos([[35, 33, 3.4, 2.2], [65, 33, 3.4, 2.2]]),
  }),
  cobra: p => ({
    atras: [p.e(50, 104, 42, 13, p.claro) + p.e(50, 92, 34, 12, p.base) + p.e(50, 81, 26, 10, p.claro) + p.l("M16 104H26M34 109H44M56 109H66M74 104H84M24 92H32M44 97H56M68 92H76", .5, 1.6)],
    corpo: p.d("M42 82C38 66 38 58 34 48C30 34 38 22 50 22C62 22 70 34 66 48C62 58 62 66 58 82Z"),
    frente: p.l("M50 58V70M50 70L46 77M50 70L54 77", .95, 1.4, "#ff7a8a") + esp(p.l("M40 30L45 36M36 40L42 44", .45)) + p.l("M40 56C46 60 54 60 60 56", .6), olhos: olhosF(p, 42, 9, 18, 3),
  }),
  coruja: (p, o) => ({
    corpo: p.d("M50 20C74 20 82 40 82 66C82 92 74 112 50 116C26 112 18 92 18 66C18 40 26 20 50 20Z", p.sumir) + (o.orelha === false ? "" : esp(p.d("M27 34L20 14C31 17 40 21 44 26Z"))),
    frente: esp(p.c(37, 46, 13.5, p.claro) + `<circle cx="37" cy="46" r="9" fill="none" stroke="${p.cor}" stroke-opacity=".5" stroke-width=".9"/>`) + `<path d="M46.5 51L53.5 51L50 61Z" fill="${p.cor}" fill-opacity=".9"/>` + [74, 84, 94].map(y => p.l(`M34 ${y}Q38 ${y + 5} 42 ${y}Q46 ${y + 5} 50 ${y}Q54 ${y + 5} 58 ${y}Q62 ${y + 5} 66 ${y}`, .4)).join(""),
    olhos: p.olhos([[37, 46, 5, 5], [63, 46, 5, 5]]),
  }),
  rapina: (p, o) => ({
    atras: [esp(p.d("M44 56C30 44 16 34 2 10C2 34 6 52 16 64L4 60C10 74 20 82 34 84L24 86C32 94 40 96 46 94Z", p.claro) + p.l("M10 26C16 44 26 56 40 64M12 48C20 60 28 68 40 74", .45))],
    corpo: p.d("M50 26C61 26 66 36 65 46C70 62 70 84 60 100L50 116L40 100C30 84 30 62 35 46C34 36 39 26 50 26Z", p.sumir) + (o.colar ? p.d("M36 52C40 58 60 58 64 52C66 60 60 66 50 66C40 66 34 60 36 52Z", "#e9e2cc") : "") + (o.crista ? esp(p.d("M44 30C38 22 32 20 28 22C32 28 38 34 42 36Z")) : ""),
    frente: `<path d="M45 44C47 41 53 41 55 44C56 50 53 57 49.4 60C50 55 46 51 45 44Z" fill="${mix(p.cor, "#ffffff", .2)}"/>` + [74, 83, 92].map(y => p.l(`M42 ${y}Q46 ${y + 4} 50 ${y}Q54 ${y + 4} 58 ${y}`, .4)).join(""),
    olhos: olhosF(p, 40, 8, 20, 2.8),
  }),
  ave: (p, o) => {
    const bico = { curto: "M82 41L95 45L82 49Z", longo: "M82 42L104 47L82 48Z", fino: "M82 43L110 40L82 46Z", chato: "M81 42C92 42 100 46 99 50C92 51 84 50 81 49Z", curvo: "M82 41C92 40 97 46 95 53C91 49 86 49 82 49Z", bola: "M82 40L92 45L82 50Z" }[o.bico || "curto"];
    const cauda = { reta: "M30 88L6 106L12 112L40 98Z", garfo: "M30 86L2 96L18 100L6 114L40 98Z", leque: "M30 82L2 84L4 98L10 110L22 114L42 98Z", alta: "M30 84C10 80 4 56 12 38C20 58 28 66 42 70Z" }[o.cauda || "reta"];
    return {
      atras: [p.d(cauda, p.claro) + p.l("M52 92L50 112M60 90L60 112M46 112H54M56 112H64", .8, 1.6)],
      corpo: p.d("M28 84C28 62 42 50 56 47C57 35 66 28 75 30C82 32 85 39 84 46C84 66 76 84 58 92C44 97 32 94 28 84Z", p.base) + `<path d="${bico}" fill="${mix(p.cor, "#ffffff", .15)}"/>`,
      frente: p.d("M30 82C36 66 48 58 62 60C64 74 54 88 36 90Z", p.claro) + p.l("M38 82C44 74 52 68 60 66M40 87C48 82 54 76 60 72", .5) + (o.peito ? p.f("M66 58C76 58 80 62 78 70C74 80 66 86 60 88C66 78 68 68 66 58Z", o.peito, .55) : "")
        + (o.crista ? p.d("M66 31C64 20 58 14 52 14C56 22 58 28 62 34ZM72 29C72 18 68 10 62 8C64 18 66 24 68 30Z", mix(p.cor, "#ffffff", .1)) : "") + (o.galo ? `<path d="M64 31C62 24 66 22 68 26C69 18 74 19 74 25C77 20 81 23 79 31Z" fill="#ff7a5a"/><path d="M83 50C88 54 86 60 83 60C81 57 82 53 83 50Z" fill="#ff7a5a"/>` : ""),
      olhos: p.olhos([[76, 40, 2.6, 2.4]]),
    };
  },
  pernalta: (p, o) => ({
    atras: [p.l(o.curta ? "M44 96L42 116M54 96L55 116" : "M44 88L41 116M54 88L55 116M36 116H46M50 116H60", .8, 1.7)],
    corpo: p.d("M18 80C22 66 38 60 52 64C62 60 60 48 54 40C48 30 52 16 64 15C72 15 76 21 74 27C68 26 63 28 64 34C72 46 76 62 66 78C58 92 36 96 18 96C14 92 15 86 18 80Z", p.base) + `<path d="${o.chato ? "M73 20C84 20 92 24 91 28C84 30 78 29 73 27Z" : "M73 20L102 27L73 26Z"}" fill="${mix(p.cor, "#ffffff", .15)}"/>`,
    frente: p.d("M22 82C32 70 46 68 58 72C54 84 38 92 22 92Z", p.claro) + p.l("M30 84C38 78 46 76 54 76", .5) + (o.pluma ? p.l("M62 16C54 8 46 8 40 12M62 18C52 14 46 16 42 20", .8, 1.2) : ""),
    olhos: p.olhos([[67, 21, 2.2, 2]]),
  }),
  pinguim: p => ({
    corpo: p.d("M50 14C64 14 70 26 70 38C80 52 82 78 74 100C66 114 34 114 26 100C18 78 20 52 30 38C30 26 36 14 50 14Z", p.sumir) + esp(p.d("M28 48C16 60 12 78 16 92C24 86 28 74 30 62Z", p.claro)),
    frente: p.f("M50 44C62 44 68 60 66 80C64 98 58 106 50 106C42 106 36 98 34 80C32 60 38 44 50 44Z", "#ffffff", .3) + esp(p.f("M36 30C32 38 36 46 42 46C42 38 40 32 36 30Z", p.cor, .55)) + `<path d="M45 34H55L50 43Z" fill="${mix(p.cor, "#ffffff", .2)}"/>`, olhos: olhosF(p, 29, 7.4, 0, 2.4),
  }),
  inseto: (p, o) => ({
    atras: [o.libelula ? esp(p.d("M48 40C30 22 10 20 0 28C10 42 30 48 48 46ZM48 50C32 50 14 58 6 70C20 74 38 66 48 56Z", p.claro) + p.l("M44 42C28 32 14 28 6 30M44 53C32 58 20 64 12 69", .5))
      : esp(p.d("M48 44C40 18 16 8 2 18C0 40 18 60 48 58ZM48 58C30 60 14 76 18 96C34 100 48 82 49 66Z", p.claro) + `<circle cx="22" cy="34" r="6" fill="none" stroke="${p.cor}" stroke-opacity=".8" stroke-width="1.4"/><circle cx="29" cy="82" r="4" fill="${p.cor}" fill-opacity=".4"/>` + p.l("M46 46C36 34 26 28 12 24", .4))],
    corpo: p.d(o.libelula ? "M46 36C46 30 54 30 54 36L53 112L50 118L47 112Z" : "M44 46C44 38 56 38 56 46L54 92L50 100L46 92Z", p.base) + p.c(50, 32, 8),
    frente: p.l("M46 26C42 16 38 12 32 10M54 26C58 16 62 12 68 10", .8, 1.2) + [52, 62, 72, 82].map(y => p.l(`M46 ${y}H54`, .5)).join(""), olhos: olhosF(p, 32, 4.6, 0, 2.6),
  }),
  morcego: p => ({
    atras: [esp(p.d("M46 52C36 40 22 34 2 34C8 44 8 54 4 66C14 60 20 64 22 74C28 66 36 68 40 78C42 70 46 66 48 64Z", p.claro) + p.l("M44 54C34 46 20 40 6 37M40 58C30 58 18 60 8 62M42 62C34 64 26 68 23 72", .5))],
    corpo: p.d("M50 48C60 50 62 64 60 80L50 100L40 80C38 64 40 50 50 48Z", p.sumir) + esp(p.d("M40 36C32 24 30 12 34 8C43 13 48 24 48 32Z") + p.f("M40 31C36 23 34 16 36 13C41 18 44 25 45 30Z", p.cor, .25)) + p.d("M50 28C60 28 65 36 64 44C63 52 57 58 50 58C43 58 37 52 36 44C35 36 40 28 50 28Z"),
    frente: esp(`<path d="M46 52L47 57L48.6 52.4Z" fill="#fff"/>`), olhos: olhosF(p, 42, 7, 14, 2.6),
  }),
  caranguejo: p => ({
    atras: [esp(p.d("M26 66C12 58 6 44 12 30C16 22 26 20 30 26C26 28 24 32 26 36C30 32 36 34 36 40C32 48 28 52 30 62Z", p.claro) + p.l("M24 84L6 92M26 92L10 106M32 98L22 114", .8, 2.4))],
    corpo: p.d("M50 54C74 54 88 66 86 80C84 96 68 104 50 104C32 104 16 96 14 80C12 66 26 54 50 54Z", p.base),
    frente: esp(p.l("M42 56L40 44", .8, 1.8)) + p.l("M34 88C42 94 58 94 66 88", .6) + esp(p.l("M28 72C34 68 40 68 44 70", .4)), olhos: p.olhos([[40, 42, 3.2, 3.2], [60, 42, 3.2, 3.2]]),
  }),
  grifo: p => {
    const r = FACE.rapina(p, { crista: true });
    return { ...r, frente: p.d("M34 50C38 60 62 60 66 50C72 62 66 78 50 82C34 78 28 62 34 50Z", p.claro) + esp(p.l("M38 58L34 70M44 62L42 76", .5)) + r.frente };
  },
};

// Espécie → molde, cor do pelo (ou da pena) e detalhes
const E = {
  andorinha: ["ave", "#5a78c8", { cauda: "garfo", peito: "#e8a070" }], esquilo: ["roedor", "#c07a40", { cauda: true }], lebre: ["lebre", "#a08a68"], "macaco-prego": ["macaco", "#8a6a48"], "sabiá": ["ave", "#9a7a50", { peito: "#e08a40" }],
  "porco-espinho": ["espinho", "#8a7a6a"], raposa: ["raposa", "#d8702c"], coelho: ["lebre", "#c8b8a0", { curta: true }], doninha: ["mustela", "#a87848", { peito: true }], quati: ["mustela", "#9a6a40", { focinho: true, mascara: true }],
  tatu: ["tatu", "#a08868"], "corça": ["cervo", "#b87a48", { pinta: true }], gralha: ["ave", "#3a4a78", { crista: true, bico: "longo" }], texugo: ["mustela", "#7a7a80", { faixa: true }], jaguatirica: ["felino", "#c89048", { marca: "pintas" }],
  "gavião": ["rapina", "#8a6a48"], "coruja-da-mata": ["coruja", "#9a7048"], javali: ["javali", "#6a5648"], "urso-pardo": ["urso", "#8a5a34"],
  "garça": ["pernalta", "#c8d8e0", { pluma: true }], lontra: ["mustela", "#7a5a40"], "maçarico": ["pernalta", "#a89070", { curta: true }], "cágado": ["tartaruga", "#6a7a48"], capivara: ["roedor", "#9a7448", { larga: true }], sapo: ["anfibio", "#7a8a3c", { verruga: true }],
  "rã": ["anfibio", "#3cb060"], "ratão-do-banhado": ["roedor", "#7a5a3c"], "veado-campeiro": ["cervo", "#b08050", { chifre: "ramo" }], "martim-pescador": ["ave", "#2c8ac0", { bico: "longo", crista: true, peito: "#e88a4a" }], "libélula": ["inseto", "#3cc0c8", { libelula: true }],
  gaivota: ["ave", "#c0ccd8", { bico: "curvo" }], cutia: ["roedor", "#b0703c"], anta: ["paquiderme", "#6a5a50", { tromba: true }], salamandra: ["reptil", "#e0a030", { pintas: true }], caranguejo: ["caranguejo", "#e0603c"], "pato-selvagem": ["ave", "#3c8a5a", { bico: "chato", cauda: "leque" }],
  ariranha: ["mustela", "#6a4630", { peito: true }], "jacaré": ["reptil", "#5a7a48", { dentes: true }], sucuri: ["cobra", "#6a8a40"], "águia-pescadora": ["rapina", "#7a8290", { colar: true }], "búfalo-d’água": ["bovino", "#4a4a54", { chifre: "longo" }], "hipopótamo": ["paquiderme", "#8a7480", { boca: true }], "onça-pintada": ["felino", "#d8942c", { marca: "pintas" }],
  "cabrito-montês": ["cervo", "#a89880", { chifre: "cabra" }], "andorinhão": ["ave", "#5a6478", { cauda: "garfo", bico: "bola" }], marmota: ["roedor", "#a0845c", { larga: true }], morcego: ["morcego", "#6a5a78"], "mula-brava": ["equino", "#8a7058", { longa: true }], camurça: ["cervo", "#9a7a54", { chifre: "gancho" }], perdiz: ["ave", "#a08060", { cauda: "leque", bico: "bola" }],
  lagarto: ["reptil", "#6aa048"], pintassilgo: ["ave", "#e0c03c", { bico: "bola", peito: "#fff0a0" }], "carneiro-selvagem": ["cervo", "#b09a7c", { chifre: "caracol" }], "pombo-das-rochas": ["ave", "#7a8a9c", { bico: "bola", cauda: "leque", peito: "#8ac0a0" }], "furão": ["mustela", "#c8b088", { mascara: true }], "gato-do-mato": ["felino", "#8a8068", { marca: "listras" }], iaque: ["bovino", "#4c4038", { chifre: "longo", pelo: true }],
  "raposa-cinzenta": ["raposa", "#8a92a0"], lhama: ["equino", "#d8c0a0", { longa: true, la: true }], puma: ["felino", "#c09060"], "falcão-peregrino": ["rapina", "#6a7a92"], "bisão": ["bovino", "#6a4a34", { corcova: true, pelo: true }], condor: ["rapina", "#3c3c48", { colar: true }], "glutão": ["mustela", "#5a4434", { faixa: true }],
  "urso-negro": ["urso", "#3c3c46", { lua: true }], "águia-real": ["rapina", "#a8783c", { crista: true }], tigre: ["felino", "#e8802c", { marca: "listras" }],
  "lebre-ártica": ["lebre", "#d8e4f0"], "coruja-das-neves": ["coruja", "#d8e0ec", { orelha: false }], "andorinha-do-ártico": ["ave", "#d0dcec", { cauda: "garfo", bico: "longo" }], arminho: ["mustela", "#e0e8f0", { peito: true }], "raposa-do-ártico": ["raposa", "#d8e4f0"], foca: ["foca", "#9aaabc"], rena: ["cervo", "#a8988c", { chifre: "galhada" }],
  "perdiz-das-neves": ["ave", "#e0e8f0", { cauda: "leque", bico: "bola" }], pinguim: ["pinguim", "#3c4a60"], morsa: ["foca", "#a87860", { presas: true }], cisne: ["pernalta", "#e8f0f8", { chato: true, curta: true }], "boi-almiscarado": ["bovino", "#5c4a3c", { chifre: "caido", pelo: true, corcova: true }],
  "lince-do-norte": ["felino", "#a8a49c", { tufo: true, marca: "pintas" }], "leopardo-das-neves": ["felino", "#c0ccd8", { marca: "pintas" }], gerifalte: ["rapina", "#d0dae6"], "cavalo-selvagem": ["equino", "#a87848"], "urso-polar": ["urso", "#dce8f4"], "alce-negro": ["cervo", "#3c3834", { chifre: "palma" }], "rinoceronte-lanudo": ["paquiderme", "#7a6a5c", { corno: true, pelo: true }],
  "corça-branca": ["cervo", "#f0f4ff", { pinta: true, chifre: "curto" }], "beija-flor-de-fogo": ["ave", "#ff6a3c", { bico: "fino", cauda: "garfo", peito: "#ffd05a" }], "galo-do-sol": ["ave", "#e89a2c", { cauda: "alta", galo: true, bico: "curvo" }], "mariposa-lunar": ["inseto", "#a0c8f0"], "raposa-das-estrelas": ["raposa", "#6a5ac0", { estrelas: true }], "andorinha-de-prata": ["ave", "#d0dcf0", { cauda: "garfo", peito: "#ffffff" }],
  grifo: ["grifo", "#d8b060"], "leão-branco": ["felino", "#e8ecf4", { juba: true }], "unicórnio": ["cervo", "#e8f0ff", { chifre: "unico", crina: true }],
};

// Os Titãs e o Ancestral
const CHEFE = {
  D: p => ({ // A Galhada: cervo colossal, chifres de árvore com ninhos e folhas
    atras: [esp(p.l("M44 52C38 40 40 30 30 22C24 16 22 8 24 0M36 30C26 32 14 26 8 14M30 22C20 20 14 12 14 2M40 40C28 44 14 42 4 34M20 28C16 34 8 36 2 34", .95, 3.2, mix(p.cor, "#3a2414", .45))
      + [[24, 2], [8, 14], [14, 3], [4, 34], [17, 24], [30, 14], [22, 40], [36, 24], [2, 24], [10, 42]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="${4.4 - i % 3 * .8}" ry="3" fill="${i % 2 ? p.cor : "#ffc06a"}" fill-opacity=".85" transform="rotate(${i * 37} ${x} ${y})"/>`).join(""))
      + `<path d="M22 23Q28 28 34 23L32 27H24Z" fill="#7a5a34"/><circle cx="26" cy="22" r="1.7" fill="#e8f0ff"/><circle cx="29.6" cy="22" r="1.7" fill="#e8f0ff"/>`],
    corpo: p.d("M50 78C64 78 78 88 84 104L88 118H12L16 104C22 88 36 78 50 78Z", p.sumir) + esp(p.d("M39 58C30 50 20 50 15 55C22 63 31 64 40 62Z")) + p.d("M50 48C60 48 65 55 64 65C62 78 57 92 50 96C43 92 38 78 36 65C35 55 40 48 50 48Z"),
    frente: `<ellipse cx="50" cy="91" rx="4.6" ry="3" fill="${p.cor}"/>` + p.l("M50 52V70", .4, 1.4), olhos: p.olhos([[41, 66, 3, 2, -10], [59, 66, 3, 2, 10]]),
  }),
  C: p => ({ // A Ilha Viva: tartaruga com mata no casco
    atras: [p.d("M50 44C82 44 98 68 98 90C98 100 84 104 50 104C16 104 2 100 2 90C2 68 18 44 50 44Z", p.claro) + p.l("M50 48V70M26 54L34 76M74 54L66 76M8 82L28 84M92 82L72 84", .5, 1.4)
      + [[22, 48, 14], [34, 42, 20], [50, 38, 26], [66, 42, 19], [79, 49, 13]].map(([x, y, h]) => `<path d="M${x} ${y}V${y - 6}" stroke="#5a4430" stroke-width="2"/><path d="M${x} ${y - h - 6}L${x + 8} ${y - 4}H${x - 8}Z" fill="${mix(p.cor, "#0a2a20", .45)}" ${p.tr}/><path d="M${x} ${y - h - 12}L${x + 6} ${y - 12}H${x - 6}Z" fill="${mix(p.cor, "#0a2a20", .3)}" ${p.tr}/>`).join("")],
    corpo: p.d("M50 74C62 74 69 82 68 92C67 104 58 112 50 112C42 112 33 104 32 92C31 82 38 74 50 74Z") + esp(p.d("M14 94C4 98 0 108 4 114C14 114 24 108 26 100Z")),
    frente: p.l("M40 103C46 107 54 107 60 103M34 116C44 113 56 113 66 116M4 118C16 114 26 118 34 116", .6), olhos: p.olhos([[41, 89, 3.2, 2.2], [59, 89, 3.2, 2.2]]),
  }),
  B: p => ({ // O Ronco da Serra: urso de pedra, a montanha é o corpo dele
    atras: [p.d("M2 118L20 60L30 70L50 26L68 62L78 50L98 118Z", p.claro) + p.f("M50 26L58 42L52 40L48 46L43 40Z", "#fff", .35) + p.l("M30 70L36 92M68 62L64 90M20 60L16 88", .4)],
    corpo: esp(p.d("M22 54L20 42L30 38L36 48Z")) + p.d("M50 42L66 46L76 60L72 78L58 92H42L28 78L24 60L34 46Z"),
    frente: p.d("M42 72L50 68L58 72L60 84L50 90L40 84Z", p.claro) + `<path d="M46 73H54L50 78Z" fill="${p.cor}"/>` + p.l("M34 46L40 58L30 66M66 46L60 58L70 66M50 42V54", .45) + p.luz(p.l("M12 30L20 42L15 44L24 58M88 26L80 38L85 40L77 52", .95, 1.4, "#dfe8ff")), olhos: p.olhos([[39, 63, 3.4, 2, 14], [61, 63, 3.4, 2, -14]]),
  }),
  A: p => ({ // A Nevasca: mamute matriarca
    atras: [p.d("M50 10C80 8 98 36 98 74L100 118H0L2 74C2 36 20 8 50 10Z", p.claro) + esp(p.l("M10 60L8 88M18 48L15 84M8 96L7 114M24 88L22 112", .4, 1.4))],
    corpo: esp(p.d("M30 40C16 34 6 44 8 62C16 72 28 66 34 56Z")) + p.d("M50 16C66 14 74 28 72 46C70 58 62 62 59 74C58 92 60 104 54 112H46C40 104 42 92 41 74C38 62 30 58 28 46C26 28 34 14 50 16Z"),
    frente: [70, 80, 90, 100].map(y => p.l(`M43 ${y}H57`, .45)).join("") + esp(`<path d="M38 64C26 74 14 84 14 100C14 110 24 112 28 106C24 104 22 98 26 90C31 80 38 74 43 70Z" fill="#f4ecd8" stroke="${p.cor}" stroke-opacity=".6" stroke-width=".7"/>`)
      + p.d("M36 20C42 8 58 8 64 20C58 26 42 26 36 20Z", p.claro) + [[14, 20], [84, 14], [30, 4], [70, 6], [92, 40], [6, 38], [60, 30], [24, 26]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="#fff" fill-opacity=".85"/>`).join(""), olhos: p.olhos([[38, 46, 3, 2, 8], [62, 46, 3, 2, -8]]),
  }),
  S: p => ({ // O Primeiro Rastro: nunca aparece inteiro; asas, galhada e juba de aurora
    atras: [`<linearGradient id="${p.id}au" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7dffc8"/><stop offset=".5" stop-color="#ffe9a8"/><stop offset="1" stop-color="#b69cff"/></linearGradient>` + p.luz(esp(`<path d="M44 62C26 50 8 30 4 4C16 24 30 34 46 44ZM42 72C24 68 8 56 2 40C14 52 28 58 44 60Z" fill="url(#${p.id}au)" fill-opacity=".55"/>`), .9)
      + esp(p.l("M45 34C40 24 38 14 32 4M41 24C34 22 28 14 26 6M37 14C33 13 30 8 30 2", .95, 1.8, "#fff6dc"))],
    corpo: p.luz(`<path d="M50 30C70 30 82 50 80 72C78 90 66 104 50 112C34 104 22 90 20 72C18 50 30 30 50 30Z" fill="url(#${p.id}au)" fill-opacity=".4"/>`, .9) + p.d("M50 34C60 34 65 41 64 52C62 64 57 76 50 80C43 76 38 64 36 52C35 41 40 34 50 34Z", "#0a0b12"),
    frente: esp(p.l("M36 60C28 66 26 78 30 90M34 70C24 78 24 92 28 102M42 80C38 90 40 102 44 110", .5, 1.4, "#ffe9a8")) + `<path d="M50 38V58" stroke="#ffe08a" stroke-opacity=".7" stroke-width="1.2"/>`, olhos: p.olhos([[42, 53, 3.4, 2, -10], [58, 53, 3.4, 2, 10]], "#ffe08a"),
  }),
};

const pegada = (p, grau) => { // ainda não encontrada: só a pegada no chão
  const n = { soldado: 1, elite: 1.25, cavaleiro: 1.5 }[grau] || 1.8;
  return `<g transform="translate(50 66) scale(${n})"><ellipse cx="0" cy="8" rx="10" ry="8" fill="${p.base}" ${p.tr}/>${[[-11, -5], [-4.4, -12], [4.4, -12], [11, -5]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3.6" ry="5" fill="${p.base}" ${p.tr}/>`).join("")}</g>`;
};
export function arteRanger({ grau, cmd, detalhe, nome }, { tam, bloq, cor }) {
  if (cmd) {
    const p = pincel(cor, cor, bloq), c = CHEFE[cmd](p);
    return quadro(p, { tam, nome, aura: .6, classe: "chefe", dentro: (bloq ? "" : c.atras.join("")) + (bloq ? c.atras.join("").replace(/fill="#(?!04|0a)[0-9a-f]{6}"/gi, `fill="#0a0e18"`).replace(/stroke="#[0-9a-f]{6}"/gi, `stroke="${cor}"`) : "") + c.corpo + (bloq ? "" : c.frente + c.olhos) });
  }
  if (bloq || !E[detalhe]) { const p = pincel(cor, null, true); return quadro(p, { tam, nome, dentro: pegada(p, grau) }); }
  const [molde, tom, o = {}] = E[detalhe], p = pincel(cor, tom), c = FACE[molde](p, o);
  const lado = ["ave", "pernalta"].includes(molde), y0 = lado ? 70 : 82;
  const marca = grau === "elite" ? p.luz(lado ? p.l("M40 72L50 66M42 78L53 71", 1, 1.8) : esp(p.l("M31 52L37 57M30 57L35 61", 1, 1.8)), .95)
    : grau === "cavaleiro" ? `${p.l(`M${lado ? 30 : 24} ${y0 + 12}C40 ${y0 + 22} 60 ${y0 + 22} ${lado ? 70 : 76} ${y0 + 12}`, .9, 1.6)}${[28, 36, 44, 50, 56, 64, 72].map((x, i) => `<path d="M${x} ${y0 + 13 + Math.sin(i / 6 * Math.PI) * 7}q-3 5 0 9q3 -4 0 -9Z" fill="${cor}" fill-opacity=".85"/>`).join("")}` : "";
  const coroa = grau === "cavaleiro" && !lado ? `<g class="coroa">${esp(`<path d="M50 ${molde === "coruja" ? 14 : 20}C44 ${molde === "coruja" ? 8 : 13} 38 ${molde === "coruja" ? 8 : 13} 33 ${molde === "coruja" ? 13 : 19}C39 ${molde === "coruja" ? 14 : 19} 45 ${molde === "coruja" ? 16 : 21} 50 ${molde === "coruja" ? 14 : 20}Z" fill="${cor}" fill-opacity=".55"/>`)}</g>` : "";
  return quadro(p, { tam, nome, dentro: (c.atras || []).join("") + c.corpo + c.frente + marca + coroa + c.olhos });
}
