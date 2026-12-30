// Provas de corrida contra o tempo (3.0): 10 km, meia e maratona nos ranks A e S.
// O valor guardado de uma prova dessas é a VELOCIDADE (km/h): assim, como nas outras provas, mais é melhor, e as contas
// de média, meta e dano no chefe são as mesmas. Só a tela mostra e lê o tempo.
// Os tempos são de um homem de 20 a 35 anos; mulheres e outras idades têm o tempo ajustado para a mesma dificuldade.
import { S } from "./store.js";
import { today, daysBetween } from "./util.js";

export const DIST = { t10: 10, t21: 21.1, t42: 42.2 };
export const NOME_PROVA = { t10: "10 km", t21: "Meia maratona (21 km)", t42: "Maratona (42 km)" };
export const ehTempo = un => un in DIST;

// Minutos por prova no rank A e no S. Quem treina força junto tem tempos próprios: o corpo carrega as duas coisas.
// cat: "combinada" ou "corrida"; dist: a corrida da trilha (10, 21 ou 42). No A da maratona, a prova é a meia.
export const TEMPOS = {
  combinada: { 10: { A: ["t10", 47], S: ["t10", 41] }, 21: { A: ["t21", 105], S: ["t21", 90] }, 42: { A: ["t21", 105], S: ["t42", 190] } },
  corrida: { 10: { A: ["t10", 44], S: ["t10", 38] }, 21: { A: ["t21", 95], S: ["t21", 82] }, 42: { A: ["t21", 95], S: ["t42", 170] } },
};
export const FEM = 1.12; // diferença média entre os tempos de elite de homens e mulheres

// Quanto do desempenho do auge fica em cada idade (aproximação da tabela de age grade de corrida de rua, WMA/USATF)
const IDADE = {
  m: [[15, .95], [18, .985], [20, 1], [35, 1], [40, .975], [50, .894], [60, .812], [70, .73], [80, .62], [90, .45]],
  f: [[15, .96], [18, .99], [20, 1], [35, 1], [40, .972], [50, .885], [60, .795], [70, .7], [80, .585], [90, .42]],
};
export function fatorIdade(anos, fem = false) {
  const t = IDADE[fem ? "f" : "m"];
  if (anos <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (anos <= t[i][0]) { const [a, x] = t[i - 1], [b, y] = t[i]; return x + (y - x) * (anos - a) / (b - a); }
  return t.at(-1)[1];
}
const anos = () => S.profile?.nasc ? Math.floor(daysBetween(S.profile.nasc, today()) / 365.25) : 30;
// Tempo (min) ajustado ao sexo e à idade do jogador, arredondado para cima de 15 em 15 s
export function ajustado(min) {
  const fem = S.profile?.sexo === "feminino";
  return Math.ceil(min * (fem ? FEM : 1) / fatorIdade(anos(), fem) * 4 - 1e-6) / 4;
}
export const semAjuste = () => ajustado(100) === 100;

export const velDe = (min, un) => DIST[un] / (min / 60);       // minutos → km/h
export const minDe = (v, un) => DIST[un] / v * 60;             // km/h → minutos
export function tempoTxt(min) {                                // 105 → "1h45" · 41,5 → "41:30"
  const s = Math.round(min * 60), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = s % 60, dd = n => String(n).padStart(2, "0");
  return h ? `${h}h${dd(m)}${r ? `:${dd(r)}` : ""}` : `${m}:${dd(r)}`;
}
export const ritmoTxt = minKm => { const s = Math.round(minKm * 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}/km`; };
