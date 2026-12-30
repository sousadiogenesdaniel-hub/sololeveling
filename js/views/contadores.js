// Contadores (em Evolução): quantas repetições, segundos ou km você já fez de cada exercício. Soma a missão (séries
// marcadas × alvo), a Dungeon de Rank e a Avaliação (o resultado de cada prova) e as dungeons (os itens feitos).
// Primeiro as famílias dos marcos (com a barra até o próximo marco), com todos os exercícios da família: os das
// provas da Dungeon de Rank vêm antes. Depois os exercícios sem família.
import { esc, fmt, fmtDate } from "../util.js";
import { panel } from "../ui.js";
import { EX_KEY } from "../tracks.js";
import { CONTADORES, totais, MARCOS, feitosExercicios, familia, feitosCorrida, tipoCorrida, TIPOS_CORRIDA } from "../conquistas.js";
import { today } from "../util.js";
import { K, oExercito } from "../classes.js";

function porExercicio() {
  const m = new Map(), t = today();
  for (const f of feitosExercicios()) {
    if (f.d > t) continue;
    const x = m.get(f.nome) || { nome: f.nome, un: f.un, total: 0, series: 0, teste: new Set(), avaliacao: new Set(), anterior: new Set(), dungeon: new Set(), ultima: "" };
    x.total += f.qtd;
    if (f.carga) x.kg = (x.kg || 0) + f.kg;
    if (f.fonte === "missao") x.series += f.series; else x[f.fonte]?.add(f.ref);
    if (f.d > x.ultima) x.ultima = f.d;
    m.set(f.nome, x);
  }
  return [...m.values()].sort((a, b) => b.total - a.total);
}
const tempoTxt = s => s >= 3600 ? `${fmt(s / 3600, 1)} h` : s >= 120 ? `${fmt(s / 60)} min` : `${fmt(s)} s`;
const valor = x => x.un === "s" ? tempoTxt(x.total) : x.un === "km" ? `${fmt(x.total, 1)} km` : x.un === "m" ? `${fmt(x.total)} m` : fmt(x.total);
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
// de onde veio: séries da missão, tentativas da Dungeon de Rank, avaliações, resultados antigos e dungeons
const origem = x => [x.series && plural(x.series, "série", "séries"), x.teste.size && plural(x.teste.size, "Dungeon de Rank", "Dungeons de Rank"),
  x.avaliacao.size && plural(x.avaliacao.size, "avaliação", "avaliações"), x.anterior.size && plural(x.anterior.size, "prova anterior", "provas anteriores"),
  x.dungeon.size && plural(x.dungeon.size, "dungeon", "dungeons")].filter(Boolean).join(" · ");
const linha = x => `<li><span class="grow" style="text-align:left">${esc(x.nome)}${EX_KEY[x.nome] ? ` <span class="small" style="color:var(--glow)">⚔</span>` : ""}<br>
  <span class="muted">${origem(x)} · última em ${fmtDate(x.ultima, { day: "2-digit", month: "2-digit" })}</span></span>
  <b class="num">${x.valorTxt || valor(x)}</b></li>`;

// Corrida: uma família com todos os tipos (longão, leve, ritmo, tiros…), somando a missão e as atividades. Os treinos por
// tempo mostram minutos: sem GPS, não dá para saber os quilômetros deles.
function familiaCorrida(t) {
  const m = new Map(), hoje = today();
  for (const f of feitosCorrida()) {
    if (f.d > hoje) continue;
    const x = m.get(f.tipo) || { km: 0, min: 0, series: 0, vezes: 0, ultima: "" };
    x.km += f.km; x.min += f.min; x.series += f.series || 0; x.vezes += f.vezes || 0; if (f.d > x.ultima) x.ultima = f.d;
    m.set(f.tipo, x);
  }
  if (!m.size) return "";
  const prox = MARCOS.km.find(v => v > t.km), min = v => v >= 120 ? `${fmt(v / 60, 1)} h` : `${fmt(v)} min`;
  const linhas = Object.keys(TIPOS_CORRIDA).filter(k => m.has(k)).map(k => { const x = m.get(k);
    return `<li><span class="grow" style="text-align:left">${TIPOS_CORRIDA[k]}<br><span class="muted">${[x.series && plural(x.series, "série", "séries"), x.vezes && plural(x.vezes, "atividade", "atividades")].filter(Boolean).join(" · ")} · última em ${fmtDate(x.ultima, { day: "2-digit", month: "2-digit" })}</span></span>
      <b class="num">${[x.km && `${fmt(x.km, 1)} km`, x.min && min(x.min)].filter(Boolean).join(" · ")}</b></li>`; }).join("");
  return `<div class="ct-fam"><div class="row between"><b>Corrida</b><span class="small muted">família: <b class="num">${fmt(t.corrida, 1)} km</b></span></div>
      ${prox ? `<div class="bar" style="margin-top:4px;height:6px"><i style="width:${Math.min(100, t.km / prox * 100)}%"></i></div><div class="small muted">Próximo marco de distância: ${fmt(prox)} km (${fmt(t.km, 1)} com caminhada e bike)</div>` : `<div class="small ok">Todos os marcos batidos</div>`}
      <ul class="list small">${linhas}</ul></div>`;
}

export function contadoresPanel() {
  const lista = porExercicio(), corrida = feitosCorrida().length > 0;
  if (!lista.length && !corrida) return panel("Contadores", `<p class="muted small" style="margin:0">Nada ainda. Cada série que você marca na missão, cada prova de teste ou avaliação e cada item feito numa dungeon soma aqui.</p>`);
  const t = totais(), naFamilia = new Set();
  const grupos = CONTADORES.map(c => {
    const xs = lista.filter(x => familia(x.nome, x.un) === c).sort((a, b) => (!!EX_KEY[b.nome] - !!EX_KEY[a.nome]) || b.total - a.total);
    if (!xs.length) return "";
    xs.forEach(x => naFamilia.add(x.nome));
    const v = t[c.id] || 0, prox = (MARCOS[c.id] || []).find(m => m > v);
    return `<div class="ct-fam"><div class="row between"><b>${c.nome}</b><span class="small muted">família: <b class="num">${c.un === "s" ? tempoTxt(v) : fmt(v)}</b></span></div>
      ${prox ? `<div class="bar" style="margin-top:4px;height:6px"><i style="width:${Math.min(100, v / prox * 100)}%"></i></div><div class="small muted">Próximo marco: ${c.un === "s" ? tempoTxt(prox) : fmt(prox)}</div>` : `<div class="small ok">Todos os marcos batidos</div>`}
      <ul class="list small">${xs.map(linha).join("")}</ul></div>`;
  }).join("");
  // Academia: os exercícios com carga, pela carga levantada (carga × reps), rumo ao próximo marco em toneladas
  const comCarga = lista.filter(x => x.kg != null).sort((a, b) => b.kg - a.kg);
  comCarga.forEach(x => naFamilia.add(x.nome));
  const prt = MARCOS.ton.find(m => m > t.ton), ton = v => v >= 1000 ? `${fmt(v / 1000, 1)} t` : `${fmt(v)} kg`;
  const carga = comCarga.length ? `<div class="ct-fam"><div class="row between"><b>Carga levantada</b><span class="small muted">total: <b class="num">${ton(t.ton)}</b></span></div>
      ${prt ? `<div class="bar" style="margin-top:4px;height:6px"><i style="width:${Math.min(100, t.ton / prt * 100)}%"></i></div><div class="small muted">Próximo marco: ${ton(prt)}</div>` : `<div class="small ok">Todos os marcos batidos</div>`}
      <ul class="list small">${comCarga.map(x => linha({ ...x, valorTxt: `${x.kg ? ton(x.kg) + " · " : ""}${fmt(x.total)} reps` })).join("")}</ul></div>` : "";
  const outros = lista.filter(x => !naFamilia.has(x.nome) && !tipoCorrida(x.nome, x.un));
  return panel("Contadores", `<p class="small muted" style="margin-top:0">Tudo o que você já fez: as séries da missão, as provas da Dungeon de Rank e da Avaliação e os exercícios das dungeons. Primeiro as famílias dos marcos, com todos os exercícios delas (⚔ = prova da Dungeon de Rank); a barra é o próximo marco da família (cada marco deixa ${K().t.pf ? "uma" : "um"} ${K().t.pista} para ${oExercito()}).</p>
    ${familiaCorrida(t)}${grupos}${carga}${outros.length ? `<h3 style="margin:14px 0 4px">Outros exercícios</h3><ul class="list small">${outros.map(linha).join("")}</ul>` : ""}`,
    "", `<span class="chip">${lista.length + new Set(feitosCorrida().filter(f => f.tipo === "livre").map(f => f.tipo)).size}</span>`);
}
