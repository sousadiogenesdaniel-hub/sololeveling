// Proporções do corpo (o "V"): ombro ÷ cintura, cintura ÷ altura, cintura ÷ tórax e % de gordura.
// A cintura é o abdômen diário (fita na linha do umbigo); ombros, tórax, pescoço e quadril vêm das medidas
// semanais; a altura, do perfil. Gordura pelo método da Marinha dos EUA (pescoço, cintura e altura; quadril
// também, para mulheres): é uma estimativa, com erro de uns 3 pontos, mas acompanha bem a tendência.
import { S } from "./store.js";
import { addDays } from "./util.js";

const fem = () => S.profile?.sexo === "feminino";

// Faixas: [de, até) com o rótulo e o tipo (cor). "alvo" é a faixa a buscar; o alvo exato é a linha tracejada.
export const METRICAS = {
  ombroCintura: {
    nome: "Ombro ÷ cintura", curto: "Ombro/cintura", casas: 2, melhor: "maior",
    alvo: () => 1.618, explica: "Volta dos ombros dividida pela cintura. O alvo clássico do V é 1,618 (a proporção áurea).",
    faixas: () => [[0, 1.4, "Sem V", "bad"], [1.4, 1.55, "Em construção", "warn"], [1.55, 1.7, "Faixa alvo", "alvo"], [1.7, 9, "Excepcional", "ok"]],
  },
  cinturaAltura: {
    nome: "Cintura ÷ altura", curto: "Cintura/altura", casas: 2, melhor: "menor",
    alvo: () => .45, explica: "A cintura deve ser menos da metade da altura (0,50 é o limite de saúde). Corpo atlético e seco: 0,42 a 0,46.",
    faixas: () => [[0, .4, "Abaixo", "meio"], [.4, .47, "Faixa alvo", "alvo"], [.47, .5, "Saudável", "ok"], [.5, .6, "Risco aumentado", "warn"], [.6, 9, "Risco alto", "bad"]],
  },
  cinturaTorax: {
    nome: "Cintura ÷ tórax", curto: "Cintura/tórax", casas: 2, melhor: "menor",
    alvo: () => .72, explica: "Cintura dividida pelo tórax. No V, o tórax é uns 40% maior que a cintura: 0,72.",
    faixas: () => [[0, .68, "Excepcional", "ok"], [.68, .76, "Faixa alvo", "alvo"], [.76, .84, "Bom", "meio"], [.84, .92, "Em construção", "warn"], [.92, 9, "Sem V", "bad"]],
  },
  gordura: {
    nome: "Gordura corporal", curto: "Gordura", casas: 1, unidade: "%", melhor: "menor",
    alvo: () => fem() ? 20 : 12,
    explica: "Estimativa pela fita (método da Marinha dos EUA). Erra uns 3 pontos para mais ou para menos, mas mostra bem a tendência.",
    faixas: () => fem()
      ? [[0, 14, "Abaixo do saudável", "bad"], [14, 18, "Bem seca", "ok"], [18, 22, "Faixa alvo", "alvo"], [22, 25, "Fitness", "meio"], [25, 32, "Média", "warn"], [32, 99, "Alta", "bad"]]
      : [[0, 6, "Abaixo do saudável", "bad"], [6, 10, "Bem seco", "ok"], [10, 13, "Faixa alvo", "alvo"], [13, 18, "Fitness", "meio"], [18, 25, "Média", "warn"], [25, 99, "Alta", "bad"]],
  },
};
export const ORDEM = ["ombroCintura", "cinturaAltura", "cinturaTorax", "gordura"];

export const faixaDe = (k, v) => v == null ? null : METRICAS[k].faixas().find(([de, ate]) => v >= de && v < ate) || null;

// Medida semanal mais recente até a data (ou, se ainda não havia, a primeira que existir: pescoço e
// quadril mudam devagar)
function semanal(campo, d) {
  const ks = Object.keys(S.weekly || {}).filter(k => S.weekly[k][campo]).sort();
  if (!ks.length) return null;
  const antes = ks.filter(k => k <= d).pop();
  return S.weekly[antes || ks[0]][campo];
}
// Cintura para uma medida semanal: o abdômen do mesmo dia; senão, o mais perto em até 3 dias (antes primeiro)
function cinturaPerto(d) {
  for (const i of [0, -1, 1, -2, 2, -3, 3]) { const v = S.days[addDays(d, i)]?.abdomen; if (v) return v; }
  return null;
}

// % de gordura pela Marinha (fórmula métrica)
export function gorduraMarinha(cintura, pescoco, altura, quadril) {
  if (!cintura || !pescoco || !altura) return null;
  if (fem()) {
    if (!quadril || cintura + quadril - pescoco <= 0) return null;
    return 495 / (1.29579 - .35004 * Math.log10(cintura + quadril - pescoco) + .221 * Math.log10(altura)) - 450;
  }
  if (cintura - pescoco <= 0) return null;
  return 495 / (1.0324 - .19077 * Math.log10(cintura - pescoco) + .15456 * Math.log10(altura)) - 450;
}

// Valor de cada métrica num dia (null quando falta medida). As de cintura ÷ altura e gordura saem todo dia que
// tem abdômen; as que usam ombros e tórax, só nos dias de medida semanal.
export function valorEm(k, d) {
  const alt = S.profile?.altura;
  if (k === "cinturaAltura") { const c = S.days[d]?.abdomen; return c && alt ? c / alt : null; }
  if (k === "gordura") {
    const c = S.days[d]?.abdomen; if (!c) return null;
    const g = gorduraMarinha(c, semanal("pescoco", d), alt, semanal("quadril", d));
    return g != null && g > 2 && g < 70 ? g : null;
  }
  const w = S.weekly?.[d]; if (!w) return null;
  const c = cinturaPerto(d); if (!c) return null;
  if (k === "ombroCintura") return w.ombros ? w.ombros / c : null;
  if (k === "cinturaTorax") return w.torax ? c / w.torax : null;
  return null;
}

// O último valor de cada métrica e o que falta para chegar ao alvo, em centímetros ou quilos
export function situacao(k) {
  const dias = k === "ombroCintura" || k === "cinturaTorax" ? Object.keys(S.weekly || {}) : Object.keys(S.days).filter(d => S.days[d].abdomen);
  const d = dias.sort().reverse().find(x => valorEm(k, x) != null);
  if (!d) return { k, falta: oQueFalta(k) };
  const v = valorEm(k, d), alvo = METRICAS[k].alvo();
  return { k, d, v, faixa: faixaDe(k, v), alvo, dica: dica(k, d, v, alvo) };
}

function oQueFalta(k) {
  const alt = S.profile?.altura, temAbd = Object.values(S.days).some(x => x.abdomen);
  const tem = c => Object.values(S.weekly || {}).some(w => w[c]);
  const f = [];
  if (!temAbd) f.push("abdômen (diário)");
  if (k === "cinturaAltura" && !alt) f.push("altura (Perfil)");
  if (k === "ombroCintura" && !tem("ombros")) f.push("ombros (semanal)");
  if (k === "cinturaTorax" && !tem("torax")) f.push("tórax (semanal)");
  if (k === "gordura") { if (!tem("pescoco")) f.push("pescoço (semanal)"); if (fem() && !tem("quadril")) f.push("quadril (semanal)"); if (!alt) f.push("altura (Perfil)"); }
  return f.length ? `Falta medir: ${f.join(", ")}` : "Meça a cintura no mesmo dia das medidas semanais (ou até 3 dias antes ou depois).";
}

const cm = v => `${(Math.round(v * 2) / 2).toLocaleString("pt-BR")} cm`;
function dica(k, d, v, alvo) {
  const w = S.weekly?.[d] || {}, alt = S.profile?.altura;
  if (k === "ombroCintura") {
    const c = w.ombros / v; // a cintura usada
    return v >= alvo ? "No alvo." : `Com ombros de ${cm(w.ombros)}, o alvo pede cintura de ${cm(w.ombros / alvo)}; com essa cintura (${cm(c)}), ombros de ${cm(c * alvo)}.`;
  }
  if (k === "cinturaTorax") return v <= alvo ? "No alvo." : `Com tórax de ${cm(w.torax)}, o alvo pede cintura de ${cm(w.torax * alvo)}.`;
  if (k === "cinturaAltura") return v <= alvo ? "No alvo." : `Para a sua altura, o alvo é cintura de ${cm(alt * alvo)}.`;
  if (k === "gordura") {
    const pesos = Object.keys(S.days).filter(x => S.days[x].peso && x <= d).sort();
    const peso = pesos.length ? S.days[pesos[pesos.length - 1]].peso : S.profile?.pesoInicial;
    if (v <= alvo || !peso) return v <= alvo ? "No alvo." : "";
    const magra = peso * (1 - v / 100), noAlvo = magra / (1 - alvo / 100);
    return `Mantendo a massa magra de hoje (~${Math.round(magra)} kg), o alvo dá uns ${Math.round(noAlvo)} kg na balança (${Math.round(peso - noAlvo)} kg de gordura a menos).`;
  }
  return "";
}

export const fmtMetrica = (k, v) => v == null ? "—"
  : v.toLocaleString("pt-BR", { minimumFractionDigits: METRICAS[k].casas, maximumFractionDigits: METRICAS[k].casas }) + (METRICAS[k].unidade || "");
