// Academia: máximo estimado, provas em "× o peso do corpo" e a carga de cada exercício.
// - Provas ("x"): o jogador informa uma série (carga × reps, de 3 a 10 reps, até perto da falha com boa forma). O máximo estimado sai pela
//   fórmula de Epley (carga × (1 + reps ÷ 30)) e a prova vale esse máximo dividido pelo peso do corpo no dia.
// - Carga dos exercícios (progressão dupla): S.cargas[nome] = { kg, d, ok, baixo }. Bateu todas as séries no alvo, a
//   próxima sugestão sobe um incremento; mais da metade abaixo do alvo, desce 10%; senão, repete. Sem histórico, a
//   sugestão sai do máximo estimado da prova do movimento (para o alvo de reps, com ~2 reps de folga).
import { S } from "./store.js";
import { today, fmt, num, esc } from "./util.js";
import { weightOn } from "./game.js";

export const e1rm = (kg, reps) => reps <= 1 ? kg : kg * (1 + Math.min(reps, 12) / 30); // Epley (até 12 reps)
const round2 = v => Math.round(v * 100) / 100;
const fmtKg = v => fmt(v, v % 1 ? 1 : 0);

// Campos de uma prova num formulário: "x" pede a carga e as reps; as outras, um número
export function camposProva(id, name, un, { required = true, placeholder = "" } = {}) {
  const req = required ? " required" : "";
  if (un !== "x") return `<input id="${id}" name="${name}" inputmode="decimal"${placeholder ? ` placeholder="${esc(placeholder)}"` : ""}${req}>`;
  return `<div class="row" style="gap:6px;align-items:center"><input id="${id}" name="${name}_kg" inputmode="decimal" placeholder="carga (kg)"${req}>
    <span class="muted">×</span><input name="${name}_r" inputmode="numeric" placeholder="reps (3 a 10)"${req}></div>`;
}
// Valor de uma prova lida do formulário: { v } ou, na "x", { v: razão, kg: máximo estimado, serie }; null se vazio
export function lerProva(data, name, un, date = today()) {
  if (un !== "x") { const v = num(data[name]); return v != null && v >= 0 ? { v } : null; }
  const kg = num(data[name + "_kg"]), r = num(data[name + "_r"]);
  if (!(kg > 0) || !(r >= 1)) return null;
  const rm = e1rm(kg, Math.round(r));
  return { v: round2(rm / weightOn(date)), kg: Math.round(rm * 10) / 10, serie: `${fmtKg(kg)} kg × ${Math.round(r)}` };
}
// Meta "x" em kg, pelo peso de hoje: o máximo e uma série de 5 que bate a meta
export function metaEmKg(meta, date = today()) {
  const rm = meta * weightOn(date), x5 = Math.ceil(rm / (1 + 5 / 30) / 2.5) * 2.5;
  return `≈ ${fmtKg(Math.round(rm))} kg de máximo (ex.: ${fmtKg(x5)} kg × 5)`;
}

// ---- carga dos exercícios ------------------------------------------------------------------------
const desce = (kg, inc) => Math.max(0, Math.floor(kg / inc) * inc);
export function cargaSugerida(it) {
  if (!it?.carga) return null;
  const c = S.cargas?.[it.nome], inc = it.inc || 2.5;
  if (c?.kg > 0) {
    if (c.ok) return { kg: Math.round((c.kg + inc) * 100) / 100, motivo: `+${fmtKg(inc)} kg: da última vez, todas as séries no alvo com ${fmtKg(c.kg)} kg` };
    if (c.baixo) return { kg: desce(c.kg * 0.9, inc), motivo: `−10%: da última vez, mais da metade das séries ficou abaixo do alvo com ${fmtKg(c.kg)} kg` };
    return { kg: c.kg, motivo: `a mesma da última vez (${fmtKg(c.kg)} kg): bata todas as séries no alvo para subir` };
  }
  const rmKg = it.prova && S.pr?.[it.prova]?.kg;
  if (rmKg) return { kg: desce(rmKg / (1 + (it.alvo + 2) / 30), inc), motivo: `pelo seu máximo estimado de ${fmtKg(Math.round(rmKg))} kg, com ~2 reps de folga` };
  return null;
}
// Ao concluir um treino: guarda a carga de cada exercício e como foram as séries (só os que tiveram série marcada)
export function registrarCargas(w, date = today()) {
  (w.plano?.itens || []).forEach((it, e) => {
    if (!it.carga) return;
    const kg = w.cargas?.[e] ?? cargaSugerida(it)?.kg, marcas = Array.from({ length: it.series }, (_, i) => w.sets?.[e]?.[i]);
    if (!(kg > 0) || !marcas.some(Boolean)) return;
    (w.cargas ||= {})[e] = kg;
    const abaixo = marcas.filter(m => m !== true).length;
    (S.cargas ||= {})[it.nome] = { kg, d: date, ok: abaixo === 0, baixo: abaixo > it.series / 2 };
  });
}
// Toneladas levantadas num treino: carga × reps das séries marcadas (2 halteres contam 2×; "cada lado" conta os dois)
export function tonelagem(w) {
  return (w.plano?.itens || []).reduce((n, it, e) => {
    const kg = w.cargas?.[e]; if (!it.carga || !(kg > 0)) return n;
    const series = (w.sets?.[e] || []).filter(Boolean).length;
    return n + kg * it.alvo * series * (it.halter ? 2 : 1) * (/cada (perna|lado)/i.test(it.nome) ? 2 : 1);
  }, 0);
}
