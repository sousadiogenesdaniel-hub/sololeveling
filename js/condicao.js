// Condição (3.0): os campos que o jogador acompanha. Sono, celular na cama e energia vêm prontos; os outros o jogador
// cria (S.condCampos): número, escala de 3 níveis, sim/não ou horário. As respostas de um dia ficam em S.days[d].cond,
// pela chave do campo. Cada campo diz o que é bom, para colorir o quadro, e se vale para o dia ou para a noite anterior.
import { S } from "./store.js";
import { fmt } from "./util.js";

export const TIPOS = { num: "Número", nivel: "Escala de 3 níveis", sn: "Sim ou não", hora: "Horário" };
export const EMBUTIDOS = [
  { id: "sono", emb: true, nome: "Sono", tipo: "num", un: "h", bom: "faixa", de: 7, ate: 9, noite: true },
  { id: "cama", emb: true, nome: "Celular na cama", tipo: "sn", bom: "nao", noite: true },
  { id: "energia", emb: true, nome: "Energia", tipo: "nivel", rot: ["Alta", "Média", "Baixa"] },
];
export const FOCO = { id: "foco", nome: "Foco", tipo: "nivel", rot: ["Mente blindada", "Por um fio", "Brecha"] };
export const criados = () => (S.condCampos ||= []);
export const todosCampos = () => [...EMBUTIDOS, ...criados()];
export const campos = () => todosCampos().filter(c => !c.pausado);
export const campoPor = id => todosCampos().find(c => c.id === id);

// 3.0: o Foco deixou de ser embutido. Quem já registrava ganha um campo Foco com o histórico inteiro (a chave é a mesma).
export function migrarCondicao() {
  if (S.condV === 3) return false;
  const ds = Object.keys(S.days || {}).filter(d => S.days[d].cond?.foco).sort();
  if (ds.length && !criados().some(c => c.id === "foco")) criados().unshift({ ...FOCO, desde: ds[0] });
  S.condV = 3;
  return true;
}

// ---- valores: cada resposta vira um nível (ok, warn, bad) e um texto ----
export const minutosDe = h => { const m = /^(\d{1,2}):(\d{2})$/.exec(h || ""); return m ? +m[1] * 60 + +m[2] : null; };
export const horaDe = m => { const x = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; };
// distância em minutos até um horário de referência, passando pela meia-noite (01:00 está 2 h depois de 23:00)
export const relHora = (h, ref) => ((minutosDe(h) - ref + 720) % 1440 + 1440) % 1440 - 720;
export const meioHora = c => c.bom === "faixa" ? minutosDe(c.de) + (((minutosDe(c.ate) - minutosDe(c.de)) % 1440 + 1440) % 1440) / 2 : minutosDe(c.alvo);
const TOL_HORA = 30;

// o celular na cama guarda ok (não) e bad (sim), do tempo em que era fixo
export const valor = (c, rec) => { const v = rec?.[c.id]; return v == null ? null : c.id === "cama" ? (v === "ok" ? "nao" : "sim") : v; };
export function nivelValor(c, v) {
  if (v == null) return null;
  if (c.tipo === "nivel") return v;
  if (c.tipo === "sn") return v === c.bom ? "ok" : "bad";
  if (c.tipo === "hora") {
    const r = relHora(v, meioHora(c));
    if (c.bom === "faixa") { const m = (((minutosDe(c.ate) - minutosDe(c.de)) % 1440 + 1440) % 1440) / 2, d = Math.abs(r) - m; return d <= 0 ? "ok" : d <= TOL_HORA ? "warn" : "bad"; }
    const d = c.bom === "tarde" ? -r : r;
    return d <= 0 ? "ok" : d <= TOL_HORA ? "warn" : "bad";
  }
  if (c.id === "sono") return v < 6 ? "bad" : v < 7 || v > 9 ? "warn" : "ok";
  if (c.bom === "maior") return v >= c.alvo ? "ok" : v >= c.alvo * .75 ? "warn" : "bad";
  if (c.bom === "menor") return v <= c.alvo ? "ok" : c.alvo > 0 && v <= Math.max(c.alvo * 1.25, c.alvo + 1) ? "warn" : "bad";
  const m = Math.max((c.ate - c.de) / 2, c.de * .1);
  return v >= c.de && v <= c.ate ? "ok" : v >= c.de - m && v <= c.ate + m ? "warn" : "bad";
}
export const nivel = (c, rec) => nivelValor(c, valor(c, rec));

const SONO = { ok: "Recuperado", warn: "Fadiga leve", bad: "Exausto" };
const casas = v => Math.abs(v % 1) < .005 ? 0 : Math.abs(v * 10 % 1) < .05 ? 1 : 2;
export const numTxt = (c, v, k = casas(v)) => `${fmt(v, k)}${c.un ? ` ${c.un}` : ""}`;
export const rotuloNivel = (c, n) => c.id === "sono" ? SONO[n] : c.tipo === "nivel" ? c.rot[{ ok: 0, warn: 1, bad: 2 }[n]] : c.tipo === "sn" ? (n === "ok") === (c.bom === "sim") ? "Sim" : "Não" : { ok: "No ideal", warn: "Perto", bad: "Fora" }[n];
export function rotulo(c, rec) {
  const v = valor(c, rec); if (v == null) return "";
  return c.tipo === "num" ? `${numTxt(c, v)}${c.id === "sono" ? ` · ${SONO[nivelValor(c, v)]}` : ""}` : c.tipo === "hora" ? v : c.tipo === "sn" ? (v === "sim" ? "Sim" : "Não") : rotuloNivel(c, v);
}
// O que é bom, em palavras ("de 7 a 9 h", "3 L ou mais", "até 23:00")
export function idealTxt(c) {
  if (c.tipo === "sn") return c.bom === "sim" ? "“sim” é bom" : "“não” é bom";
  if (c.tipo === "nivel") return c.rot.join(" / ");
  if (c.tipo === "hora") return c.bom === "faixa" ? `das ${c.de} às ${c.ate}` : c.bom === "tarde" ? `a partir das ${c.alvo}` : `até as ${c.alvo}`;
  return c.bom === "faixa" ? `de ${fmt(c.de, casas(c.de))} a ${numTxt(c, c.ate)}` : c.bom === "maior" ? `${numTxt(c, c.alvo)} ou mais` : c.alvo > 0 ? `até ${numTxt(c, c.alvo)}` : "zero";
}

// ---- o dia inteiro registrado (+5 XP): todo campo ativo marcado como "todo dia" e que já existia naquele dia ----
export const exigidos = d => campos().filter(c => c.diario !== false && (c.desde || "") <= d);
export const diaCompleto = (rec, d) => !!rec && exigidos(d).every(c => valor(c, rec) != null);
export const historicoDe = id => Object.keys(S.days).filter(d => S.days[d].cond?.[id] != null).sort();

// Valores que você mais usa num campo de número, para tocar em vez de digitar
export function frequentes(c) {
  if (c.id === "sono") return [5, 6, 6.5, 7, 7.5, 8, 9];
  const n = new Map(); historicoDe(c.id).slice(-60).forEach(d => { const v = S.days[d].cond[c.id]; n.set(v, (n.get(v) || 0) + 1); });
  const vs = [...n].filter(([, q]) => q > 1).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([v]) => v);
  return (vs.length ? vs : c.bom === "faixa" ? [c.de, c.ate] : [c.alvo]).sort((a, b) => a - b);
}
export function apagarCampo(id) {
  S.condCampos = criados().filter(c => c.id !== id);
  for (const r of Object.values(S.days)) if (r.cond && id in r.cond) { delete r.cond[id]; if (!Object.keys(r.cond).length) delete r.cond; }
}
