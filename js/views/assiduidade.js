// Quadros anuais: 12 meses a partir do mês em que você começou, um quadrinho por dia.
// yearBoard() é genérico (usado também pela aba Condição); attendanceBoard() é o dos treinos:
// verde = missão cumprida · vermelho = falta (a mesma lista de dívidas da Zona de Penalidade)
// cinza = descanso / sem cobrança · contorno = hoje, ainda pendente.
import { actions, refresh } from "../core.js";
import { S } from "../store.js";
import { today, iso, parseDay, fmt, fmtDate } from "../util.js";
import { panel } from "../ui.js";
import { isObligated, isRestDay, mealsOf, totals, cotaKcal, R } from "../game.js";

const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const chosen = {}; // ano escolhido nas setas, por quadro (ausente = ano atual)

export const startDay = () => S.profile?.criado || Object.keys(S.days).sort()[0] || today();

// statusOf(d) → "ok" | "warn" | "bad" | "rest" | "hoje" | "none"; titleOf(d, st) → texto do quadrinho
export function yearBoard({ key, statusOf, titleOf }) {
  const t = today(), s = parseDay(startDay());
  const mesesDesde = (parseDay(t).getFullYear() - s.getFullYear()) * 12 + parseDay(t).getMonth() - s.getMonth();
  const atual = Math.max(0, Math.floor(mesesDesde / 12)), page = Math.min(chosen[key] ?? atual, atual);
  const counts = { ok: 0, warn: 0, bad: 0 };
  let html = "";
  for (let k = 0; k < 12; k++) {
    const dt = new Date(s.getFullYear(), s.getMonth() + page * 12 + k, 1), y = dt.getFullYear(), m = dt.getMonth();
    const first = new Date(y, m, 1), dias = new Date(y, m + 1, 0).getDate();
    let cells = "";
    for (let i = 0; i < first.getDay(); i++) cells += `<i class="as-e"></i>`;
    for (let dd = 1; dd <= dias; dd++) {
      const d = iso(new Date(y, m, dd));
      const st = d > t ? "fut" : d < startDay() ? "none" : statusOf(d);
      if (st in counts) counts[st]++;
      const tt = titleOf?.(d, st);
      cells += `<i class="as-c as-${st}${d === t ? " as-today" : ""}" title="${fmtDate(d)}${tt ? ": " + tt : ""}"></i>`;
    }
    html += `<div class="as-m"><div class="as-name">${MESES[m]} <span class="muted">${String(y).slice(2)}</span></div>
      <div class="as-g">${"DSTQQSS".split("").map(l => `<b>${l}</b>`).join("")}${cells}</div></div>`;
  }
  const nav = atual > 0 ? `<div class="row" style="gap:6px">
      <button class="btn sm ghost" data-act="boardPage" data-key="${key}" data-atual="${atual}" data-n="-1" ${page === 0 ? "disabled" : ""} aria-label="Ano anterior">◀</button>
      <span class="small muted">Ano ${page + 1}</span>
      <button class="btn sm ghost" data-act="boardPage" data-key="${key}" data-atual="${atual}" data-n="1" ${page >= atual ? "disabled" : ""} aria-label="Próximo ano">▶</button></div>` : "";
  return { html: `<div class="as">${html}</div>`, nav, counts, multiAno: atual > 0 };
}

actions.boardPage = ({ key, atual, n }) => {
  chosen[key] = Math.max(0, Math.min(+atual, (chosen[key] ?? +atual) + +n)); refresh();
};

const LABEL = { ok: "missão cumprida", bad: "falta", rest: "descanso / sem cobrança", hoje: "hoje: missão pendente" };

export function attendanceBoard() {
  const t = today(), debts = new Set([...S.debts.map(d => d.date), ...(S.recomeco?.faltas || [])]);
  const b = yearBoard({
    key: "treino",
    statusOf: d => S.days[d]?.workout?.done ? "ok" : debts.has(d) ? "bad" : d === t && isObligated(t) ? "hoje" : "rest",
    titleOf: (d, st) => {
      const w = S.days[d]?.workout;
      return (LABEL[st] || "") + (st === "ok" && w?.indoor ? " (indoor, chuva)" : st === "ok" && !w?.hit && !w?.full ? " (séries parciais)" : "");
    },
  });
  const { ok, bad } = b.counts, cobrados = ok + bad, pct = cobrados ? Math.round(ok / cobrados * 100) : null;
  return panel("Assiduidade", `
    <div class="grid3" style="margin-bottom:12px">
      <div class="tile"><div class="lbl">Cumpridas</div><div class="val num ok">${ok}</div></div>
      <div class="tile"><div class="lbl">Faltas</div><div class="val num ${bad ? "bad" : ""}">${bad}</div></div>
      <div class="tile"><div class="lbl">Assiduidade</div><div class="val num">${pct === null ? "—" : pct + "%"}</div></div></div>
    ${b.html}
    <div class="as-legend small muted"><span><i class="as-c as-ok"></i> cumprida</span><span><i class="as-c as-bad"></i> falta</span>
      <span><i class="as-c as-rest"></i> descanso</span><span><i class="as-c as-hoje"></i> hoje, pendente</span></div>
    <p class="small muted" style="margin-bottom:0">Sequência atual: <b class="num">${fmt(S.game.streak)}</b> treinos · recorde: <b class="num">${fmt(S.game.bestStreak)}</b>. Assiduidade = cumpridas ÷ dias cobrados${b.multiAno ? " neste ano" : ""}.</p>`,
    "", b.nav);
}

// Quadro da dieta: verde = dentro da meta ou abaixo · vermelho = acima da meta · cinza = dia de Loja (comprou algo)
// ou de descanso · contorno = hoje, ainda em aberto · vazio = sem nada anotado. A meta é a que valia no dia (guardada
// no fechamento do dia); dias antigos, sem ela, usam a meta de hoje.
// Cores da dieta: verde = na meta ou até 100 kcal acima (a margem de erro de registro, a mesma tolerância que
// não tira XP); amarelo = de 101 a 200 kcal acima; vermelho = mais de 200 kcal acima.
const MARGEM = R.dietaTolerancia, AMARELO_ATE = 200;
export function statusDieta(d) {
  const rec = S.days[d], meta = rec?.dietaMeta || S.profile?.metaKcal, kcal = Math.round(totals(rec?.meals || mealsOf(d)).kcal);
  const loja = cotaKcal(d) > 0, descanso = isRestDay(d), acima = meta ? kcal - meta : 0;
  const st = d === today() ? "hoje" : loja || descanso ? "rest" : !meta || kcal <= 0 ? "none"
    : acima <= MARGEM ? "ok" : acima <= AMARELO_ATE ? "warn" : "bad";
  return { st, meta, kcal, acima, loja, descanso };
}
export function dietBoard() {
  if (!S.profile?.metaKcal) return "";
  const b = yearBoard({
    key: "dieta",
    statusOf: d => statusDieta(d).st,
    titleOf: d => { const x = statusDieta(d), k = `${fmt(x.kcal)} de ${fmt(x.meta)} kcal`;
      return x.st === "ok" ? (x.acima > 0 ? `${fmt(x.acima)} kcal acima, na margem de erro (${k})` : `dentro da meta (${k})`)
        : x.st === "warn" || x.st === "bad" ? `${fmt(x.acima)} kcal acima da meta (${k})` : x.st === "hoje" ? "hoje, em aberto"
        : x.loja ? "comprou na Loja" : x.descanso ? "descanso" : "sem registro"; },
  });
  const { ok, warn, bad } = b.counts, total = ok + warn + bad, pct = total ? Math.round(ok / total * 100) : null;
  // sequência: dias seguidos na meta até ontem; dia de Loja e descanso não quebram, falta de registro sim
  let seq = 0;
  for (let i = 1, d = today(); i < 400; i++) {
    d = iso(new Date(parseDay(today()).getTime() - i * 864e5)); if (d < startDay()) break;
    const st = statusDieta(d).st; if (st === "ok") seq++; else if (st !== "rest") break;
  }
  return panel("Dieta", `
    <div class="grid3" style="grid-template-columns:repeat(4,1fr);margin-bottom:12px">
      <div class="tile"><div class="lbl">Na meta</div><div class="val num ok">${ok}</div></div>
      <div class="tile"><div class="lbl">Pouco acima</div><div class="val num ${warn ? "warn" : ""}">${warn}</div></div>
      <div class="tile"><div class="lbl">Acima</div><div class="val num ${bad ? "bad" : ""}">${bad}</div></div>
      <div class="tile"><div class="lbl">Acerto</div><div class="val num">${pct === null ? "—" : pct + "%"}</div></div></div>
    ${b.html}
    <div class="as-legend small muted"><span><i class="as-c as-ok"></i> na meta ou até ${MARGEM} kcal acima (margem de erro)</span>
      <span><i class="as-c as-warn"></i> ${MARGEM + 1} a ${AMARELO_ATE} kcal acima</span><span><i class="as-c as-bad"></i> mais de ${AMARELO_ATE} kcal acima</span>
      <span><i class="as-c as-rest"></i> Loja ou descanso</span><span><i class="as-c as-hoje"></i> hoje, em aberto</span></div>
    <p class="small muted" style="margin-bottom:0">Sequência atual: <b class="num">${fmt(seq)}</b> dia${seq === 1 ? "" : "s"} na meta (Loja e descanso não quebram). Percentual = dias verdes ÷ dias conferidos${b.multiAno ? " neste ano" : ""}; dia sem nada anotado fica de fora.</p>`,
    "", b.nav);
}
