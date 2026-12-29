// Arte do Necromante: silhuetas escuras com aura e olhos acesos, uma por grau, e os cinco chefes.
import { pincel, quadro, esp } from "./base.js";

export function arteNecromante({ grau, cmd, nome }, { tam, bloq, cor }) {
  const p = pincel(cor, null, bloq), g = grau || "soldado", atras = [], frente = [], chefe = ["cavaleiro", "comandante", "marechal"].includes(g);
  if (chefe) atras.push(cmd === "D" && !bloq ? `<path d="M27 50C14 70 12 95 9 118H91C88 95 86 70 73 50Z" fill="${cor}" fill-opacity=".55" ${p.tr}/>` : p.d("M27 50C14 70 12 95 9 118H91C88 95 86 70 73 50Z"));
  if (g === "marechal") atras.push(`<g class="asas">${esp(p.d("M25 54C6 42 1 22 5 6C11 26 21 38 32 46Z"))}</g>`);
  if (g === "soldado") frente.push(p.d("M47 16L50 6L53 16Z"), p.d("M82.5 12H85.500V116H82.500Z"), p.d("M84 2L88.500 14H79.500Z"));
  if (g === "elite") frente.push(p.d("M37.500 22C36 13 47 8.500 58 10.500C66 12 67.500 17.500 62.500 20.500C54 23.500 45 23.500 37.500 22Z"), `<circle cx="43.500" cy="17" r="2.200" fill="${cor}" fill-opacity=".85"/>`, esp(p.d("M25 70L17 94L20.500 95L28.500 71Z")));
  if (g === "cavaleiro") frente.push(`<path d="M50 11.500C52 4 58.500 .5 66 1.500C60 4.500 55.500 8.500 53.500 12.500Z" fill="${cor}" fill-opacity=".7"/>`, p.d("M38 33.500C37.500 18 43 11 50 11C57 11 62.500 18 62 33.500L58 36.500H42Z"), `<path d="M40.500 26.600H59.500V29.400H40.500Z" fill="#000"/>`, p.l("M50 30V36", .4, .8));
  if (chefe) frente.push(esp(p.e(27, 52, 9.500, 6.500)), p.d("M48 62H52V114H48Z"), p.d("M39 59H61V62.500H39Z"), p.c(50, 56, 2.500));
  if (g === "comandante") frente.push(p.d("M37 19.500C36 11 43 7 51 7C60 7 66 10.500 65 16L62 20.500H38.500Z"), `<path d="M38.500 17.600H62V20.600H38.500Z" fill="${cor}" fill-opacity=".85"/>`, p.d("M36 20.500H64C61 24.500 41 24.500 36 20.500Z"), `<path d="M50.500 9.600L51.600 12.400L54.600 12.500L52.200 14.300L53.100 17.200L50.500 15.500L47.900 17.200L48.800 14.300L46.400 12.500L49.400 12.400Z" fill="${cor}"/>`);
  if (g === "marechal") frente.push(`<path class="coroa" d="M40 15L42 6L46 11L50 2L54 11L58 6L60 15Z" fill="${cor}" fill-opacity=".8"/>`);
  return quadro(p, { tam, nome, dentro: atras.join("") + p.d("M50 15C57 15 61 20 61 27C61 33 58 37 55 39C64 41 72 46 75 53L79 76C80 88 74 100 70 118H30C26 100 20 88 21 76L25 53C28 46 36 41 45 39C42 37 39 33 39 27C39 20 43 15 50 15Z", p.sumir) + frente.join("") + p.olhos([[45.300, 28, 3, 1.600], [54.700, 28, 3, 1.600]]) });
}
