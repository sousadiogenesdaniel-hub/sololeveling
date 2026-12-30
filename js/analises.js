// Análises (3.0): cruza o que você registra na Condição com a missão, a dieta, o peso e a fita, em frases.
// Um cruzamento só entra na conta com 14 dias ou mais com os dois dados e pelo menos 4 dias de cada lado. São dezenas de
// comparações de uma vez, e algumas sairiam diferentes só por sorte: o corte é o de Benjamini-Hochberg (no máximo 10% de
// pistas falsas entre as mostradas). O resto fica na lista "sem diferença clara". É pista, não prova.
import { S } from "./store.js";
import { today, addDays, weekday, fmt, esc, WEEKDAYS } from "./util.js";
import { isObligated, totals, mealsOf, weekStart } from "./game.js";
import { campos, valor, nivelValor, idealTxt, numTxt, relHora, meioHora, horaDe, rotuloNivel } from "./condicao.js";
import { statusDieta } from "./views/assiduidade.js";

export const MIN_DIAS = 14, LADO = 4, SEMANAS = 8, JANELA = 180, FALSAS = .1, P_FORTE = .0005;
// p de duas pontas a partir do t (aproximação normal com correção para poucos graus de liberdade)
function pDeT(t, gl) {
  const z = Math.abs(t) * (1 - 1 / (4 * gl)) / Math.sqrt(1 + t * t / (2 * gl)), k = 1 / (1 + .2316419 * z);
  return 2 * Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) * k * (.31938153 + k * (-.356563782 + k * (1.781477937 + k * (-1.821255978 + k * 1.330274429))));
}
const min = s => /^[A-ZÀ-Ý]{2}/.test(s) ? s : s[0].toLowerCase() + s.slice(1);
const media = v => v.reduce((a, b) => a + b, 0) / v.length;
const vari = v => { const m = media(v); return v.length > 1 ? v.reduce((a, x) => a + (x - m) ** 2, 0) / (v.length - 1) : 0; };
const b = x => `<b>${x}</b>`, pct = x => `${Math.round(x * 100)}%`;

// t de duas proporções (0 e 1) ou de duas médias (Welch)
function forca(x, y, prop) {
  const a = media(x), c = media(y);
  if (prop) { const p = (a * x.length + c * y.length) / (x.length + y.length), s = Math.sqrt(p * (1 - p) * (1 / x.length + 1 / y.length)); return s ? (a - c) / s : 0; }
  const s = Math.sqrt(vari(x) / x.length + vari(y) / y.length); return s ? (a - c) / s : 0;
}

// ---- resultados do dia: cada um devolve um número (ou null, sem dado) ----
const RESULTADOS = [
  { id: "missao", nome: "missão", prop: true, val: d => d < today() && isObligated(d) ? (S.days[d]?.workout?.done ? 1 : 0) : null,
    txt: (x, y, o) => `você cumpriu a missão em ${b(pct(x))} dos dias cobrados; ${o}, em ${b(pct(y))}` },
  { id: "series", nome: "séries no alvo", val: d => { const w = S.days[d]?.workout, s = w?.series; return w?.done && !w.plano?.modo && s?.total ? (s.feitas - s.baixas) / s.total : null; },
    txt: (x, y, o) => `você deixou ${b(pct(x))} das séries no alvo; ${o}, ${b(pct(y))}` },
  { id: "dieta", nome: "meta de calorias", grupo: "kcal", prop: true, val: d => { const st = statusDieta(d).st; return st === "ok" ? 1 : st === "warn" || st === "bad" ? 0 : null; },
    txt: (x, y, o) => `a dieta ficou na meta em ${b(pct(x))} dos dias; ${o}, em ${b(pct(y))}` },
  { id: "kcal", nome: "calorias", grupo: "kcal", val: d => { const x = statusDieta(d); return ["ok", "warn", "bad"].includes(x.st) ? x.kcal : null; },
    txt: (x, y, o) => `você comeu em média ${b(fmt(x))} kcal; ${o}, ${b(fmt(y))} kcal` },
  { id: "prot", nome: "proteína", val: d => { const x = statusDieta(d); if (!["ok", "warn", "bad"].includes(x.st)) return null; const p = totals(S.days[d]?.meals || mealsOf(d)).p; return p > 0 ? p : null; },
    txt: (x, y, o) => `você comeu em média ${b(fmt(x))} g de proteína; ${o}, ${b(fmt(y))} g` },
];
// Um campo como resultado de outro
function resultadoDe(c) {
  const v = d => valor(c, S.days[d]?.cond), nome = esc(min(c.nome));
  if (c.tipo === "nivel") return { id: c.id, nome: min(c.nome), prop: true, val: d => { const x = v(d); return x == null ? null : +(x === "ok"); }, txt: (x, y, o) => `${nome} ficou em “${esc(c.rot[0])}” em ${b(pct(x))} dos dias; ${o}, em ${b(pct(y))}` };
  if (c.tipo === "sn") return { id: c.id, nome: min(c.nome), prop: true, val: d => { const x = v(d); return x == null ? null : +(x === "sim"); }, txt: (x, y, o) => `houve ${nome} em ${b(pct(x))} ${c.noite ? "das noites" : "dos dias"}; ${o}, em ${b(pct(y))}` };
  if (c.tipo === "hora") { const ref = meioHora(c); return { id: c.id, nome: min(c.nome), val: d => { const x = v(d); return x == null ? null : relHora(x, ref); }, txt: (x, y, o) => `${nome} ficou em média às ${b(horaDe(ref + x))}; ${o}, às ${b(horaDe(ref + y))}` }; }
  return { id: c.id, nome: min(c.nome), val: v, txt: (x, y, o) => c.id === "sono" ? `você dormiu em média ${b(numTxt(c, x, 1))}; ${o}, ${b(numTxt(c, y, 1))}` : `a média de ${nome} foi ${b(numTxt(c, x, 1))}; ${o}, ${b(numTxt(c, y, 1))}` };
}

// ---- divisão dos dias em dois lados: pelo ideal do campo ou, se faltar gente de um lado, pela mediana ----
function divisoes(c) {
  const nome = esc(min(c.nome)), ok = d => nivelValor(c, valor(c, S.days[d].cond)) === "ok";
  const ab = c.noite ? "Depois de noites" : "Nos dias", outros = c.noite ? "nas outras" : "nos outros";
  if (c.tipo === "sn") return [{ outros, frase: `${ab} ${c.bom === "sim" ? "com" : "sem"} ${b(nome)}`, lado: ok }];
  if (c.tipo === "nivel") return [{ outros, frase: `${ab} com ${nome} em ${b(`“${esc(c.rot[0])}”`)}`, lado: ok }];
  if (c.tipo === "hora") {
    const ref = meioHora(c), rel = d => relHora(valor(c, S.days[d].cond), ref);
    return [{ outros, frase: `${ab} com ${nome} ${b(idealTxt(c))}`, lado: ok },
      { outros, mediana: rel, frase: m => `${ab} com ${nome} ${b(`até as ${horaDe(ref + m)}`)}`, abaixo: true }];
  }
  return [{ outros, frase: `${ab} com ${nome} ${b(c.bom === "maior" ? `de ${idealTxt(c)}` : c.bom === "menor" && c.alvo > 0 ? `de ${idealTxt(c)}` : c.bom === "menor" ? "em zero" : idealTxt(c))}`, lado: ok },
    { outros, mediana: d => valor(c, S.days[d].cond), frase: m => `${ab} com ${nome} ${b(c.bom === "menor" ? `de até ${numTxt(c, m)}` : `acima de ${numTxt(c, m)}`)}`, abaixo: c.bom === "menor" }];
}
function comparar(dias, divs, res, desloca = 0) {
  const com = dias.map(d => [d, res.val(desloca ? addDays(d, desloca) : d)]).filter(([, v]) => v != null);
  if (com.length < MIN_DIAS) return { n: com.length };
  for (const dv of divs) {
    let lado = dv.lado, frase = dv.frase;
    if (dv.mediana) {
      const vs = com.map(([d]) => dv.mediana(d)).sort((x, y) => x - y), m = vs[Math.floor((vs.length - 1) / 2)];
      lado = d => dv.abaixo ? dv.mediana(d) <= m : dv.mediana(d) > m; frase = dv.frase(m);
    }
    const x = [], y = []; com.forEach(([d, v]) => (lado(d) ? x : y).push(v));
    if (x.length < LADO || y.length < LADO) continue;
    const t = forca(x, y, res.prop);
    return { n: com.length, t, html: `${frase}, ${res.txt(media(x), media(y), dv.outros)}.`, p: pDeT(t, com.length - 2) };
  }
  return { n: com.length, umLado: true };
}

// ---- peso e fita: semana a semana (a balança de um dia para o outro é quase só água) ----
function semanal(c, dias, campo, nome, un) {
  const sem = {}, medidas = {};
  for (const d of dias) (sem[weekStart(d)] ||= []).push(d);
  const mediaDe = ws => medidas[ws] ??= (() => { const v = Array.from({ length: 7 }, (_, i) => S.days[addDays(ws, i)]?.[campo]).filter(Boolean); return v.length >= 2 ? media(v) : NaN; })();
  const nivelOk = d => +(nivelValor(c, valor(c, S.days[d].cond)) === "ok"), v = d => c.tipo === "num" ? valor(c, S.days[d].cond) : nivelOk(d);
  const pts = Object.entries(sem).filter(([, l]) => l.length >= 4).map(([ws, l]) => ({ x: media(l.map(v)), y: mediaDe(addDays(ws, 7)) - mediaDe(ws) })).filter(p => Number.isFinite(p.y));
  if (pts.length < SEMANAS) return null;
  const ord = pts.map(p => p.x).sort((x, y) => x - y), m = ord[Math.floor((ord.length - 1) / 2)];
  const hi = pts.filter(p => p.x > m), lo = pts.filter(p => p.x <= m); if (hi.length < 3 || lo.length < 3) return null;
  const t = forca(hi.map(p => p.y), lo.map(p => p.y)), mx = l => media(l.map(p => p.x)), my = l => media(l.map(p => p.y));
  const val = x => c.tipo === "num" ? `média de ${numTxt(c, x, 1)}` : `${pct(x)} dos dias no ideal`, var1 = x => b(`${x > 0 ? "+" : x < 0 ? "−" : ""}${fmt(Math.abs(x), 1)} ${un}`);
  return { t, n: pts.length, p: pDeT(t, pts.length - 2), html: `Nas semanas com ${c.tipo === "num" ? "mais" : "melhor"} ${b(esc(min(c.nome)))} (${val(mx(hi))}), ${nome} variou ${var1(my(hi))}; nas outras (${val(mx(lo))}), ${var1(my(lo))}.` };
}

// Dias da semana em que o pior nível se concentra: mostra só se a concentração for rara num sorteio dos mesmos dias
function porDiaDaSemana(c, dias) {
  const ruins = dias.filter(d => nivelValor(c, valor(c, S.days[d].cond)) === "bad"), q = ruins.length;
  if (dias.length < MIN_DIAS * 2 || q < 8 || q > dias.length * .6) return null;
  const conta = l => { const n = Array(7).fill(0); l.forEach(d => n[weekday(d)]++); return n.map((k, i) => [k, i]).sort((x, y) => y[0] - x[0]).slice(0, 2); };
  const top = conta(ruins), parte = (top[0][0] + top[1][0]) / q; if (parte < .5) return null;
  let s = 7, iguais = 0; const r = () => (s = s * 16807 % 2147483647) / 2147483647, SORTEIOS = 1500;
  for (let k = 0; k < SORTEIOS; k++) { // sorteia q dias entre os registrados
    const l = [...dias]; for (let i = 0; i < q; i++) { const j = i + Math.floor(r() * (l.length - i)); [l[i], l[j]] = [l[j], l[i]]; }
    const x = conta(l.slice(0, q)); if ((x[0][0] + x[1][0]) / q >= parte) iguais++;
  }
  const nome = i => WEEKDAYS[i].toLowerCase(), pior = c.id === "sono" ? "de menos de 6 h" : c.tipo === "num" || c.tipo === "hora" ? "bem fora do ideal" : `em “${esc(rotuloNivel(c, "bad"))}”`;
  return { t: 0, p: (iguais + 1) / (SORTEIOS + 1), html: `${b(pct(parte))} dos dias com ${b(esc(min(c.nome)))} ${pior} caíram em ${b(nome(top[0][1]))} e ${b(nome(top[1][1]))}.` };
}

// Todos os cruzamentos: { achados: [{ html, t, forte }], semDif: ["sono × proteína"], juntando: [{ nome, n }] }
export function analises(ate = today()) {
  const de = addDays(ate, -JANELA), cs = campos(), testes = [], juntando = [];
  const diasDe = c => Object.keys(S.days).filter(d => d >= de && d <= ate && valor(c, S.days[d].cond) != null).sort();
  const dias = Object.fromEntries(cs.map(c => [c.id, diasDe(c)])), porCampo = Object.fromEntries(cs.map(c => [c.id, resultadoDe(c)]));
  const guarda = (r, rotulo) => { if (r?.p != null) testes.push({ html: r.html, p: r.p, rotulo }); };
  cs.forEach((c, i) => {
    const ds = dias[c.id], divs = divisoes(c), nome = min(c.nome);
    if (ds.length < MIN_DIAS) { juntando.push({ nome: c.nome, n: ds.length }); return; }
    // com a missão e a dieta do dia (calorias e meta de calorias contam a mesma história: fica a mais forte)
    const rs = RESULTADOS.map(r => ({ r, x: comparar(ds, divs, r) })).filter(o => o.x.t != null);
    const kc = rs.filter(o => o.r.grupo === "kcal").sort((x, y) => Math.abs(y.x.t) - Math.abs(x.x.t)).slice(1);
    rs.filter(o => !kc.includes(o)).forEach(o => guarda(o.x, `${nome} × ${o.r.nome}`));
    // com os outros campos: a noite vem antes do dia; o que você faz de dia aparece na noite seguinte
    cs.forEach((o, j) => {
      if (o === c || dias[o.id].length < MIN_DIAS) return;
      const mesma = !!c.noite === !!o.noite;
      if (mesma && j < i && !(c.id === "cama" && o.id === "sono") || c.id === "sono" && o.id === "cama") return;
      guarda(comparar(ds, divs, porCampo[o.id], !c.noite && o.noite ? 1 : 0), `${nome} × ${min(o.nome)}${!c.noite && o.noite ? " da noite seguinte" : ""}`);
    });
    guarda(semanal(c, ds, "peso", "o peso", "kg"), `${nome} × peso da semana`);
    guarda(semanal(c, ds, "abdomen", "o abdômen", "cm"), `${nome} × abdômen da semana`);
    guarda(porDiaDaSemana(c, ds));
    // a missão da véspera e a noite seguinte (nos campos do dia, a relação com a missão já apareceu acima)
    if (c.noite) guarda(comparar(ds, [{ outros: "depois dos outros dias", frase: `Depois de um ${b("dia de missão")}`, lado: d => !!S.days[addDays(d, -1)]?.workout?.done }], porCampo[c.id]), `missão da véspera × ${nome}`);
  });
  testes.sort((x, y) => x.p - y.p);
  let k = 0; testes.forEach((x, i) => { if (x.p <= (i + 1) / testes.length * FALSAS) k = i + 1; });
  return { achados: testes.slice(0, k).map(x => ({ html: x.html, p: x.p, forte: x.p < P_FORTE })), semDif: testes.slice(k).map(x => x.rotulo).filter(Boolean), juntando };
}
