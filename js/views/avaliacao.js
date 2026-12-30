// Teste de Avaliação: o jogador mede o próprio máximo em cada prova da Dungeon de Rank da fase.
// Esses números viram o "Status" (progresso até a meta do rank) e calibram os treinos.
import { views, actions, go, refresh } from "../core.js";
import { S, save } from "../store.js";
import { today, addDays, daysBetween, fmt, fmtDate, num, esc } from "../util.js";
import { header, panel, sysMessage, toast, aviso } from "../ui.js";
import { mostrarRecordes } from "./recompensas-ui.js";
import { currentPhase, currentTrack, testKey, pr, setPR, unitLabel, propV, V_DIAS, ehCarga, ehTempo, temTag } from "../tracks.js";
import { camposProva, lerProva, metaEmKg } from "../carga.js";

export const AVALIACAO_DIAS = 7;
// Data da última avaliação, por trilha (cada trilha tem as suas provas)
export function prEm(id = S.track?.id) {
  if (S.prEm) { (S.prEmT ||= {})[S.track?.id || "calistenia"] ??= S.prEm; delete S.prEm; } // antes era uma data só
  return S.prEmT?.[id] || null;
}
const marcaAvaliacao = () => { (S.prEmT ||= {})[S.track.id] = today(); };
export const avaliouHoje = () => prEm() === today();
export const proximaAvaliacao = () => prEm() ? addDays(prEm(), AVALIACAO_DIAS) : null;
// Uma avaliação por semana; no dia em que ela começou dá para salvar e corrigir as provas à vontade
const liberada = () => !prEm() || prEm() === today() || daysBetween(prEm(), today()) >= AVALIACAO_DIAS;
export const avaliacaoLiberada = liberada;

// Valor de uma prova para mostrar: na academia ("x"), a razão e o máximo estimado em kg
export function valorProva(m, un) {
  if (m == null) return "—";
  if (ehTempo(un)) return unitLabel(m.v ?? m, un);
  if (!ehCarga(un)) return fmt(m.v ?? m, un === "km" ? 1 : 0);
  const v = m.v ?? m;
  return `${fmt(v, 2)}×${m.kg ? ` (${fmt(Math.round(m.kg), 0)} kg)` : ""}`;
}
// Lista "Status": cada prova da fase com o seu máximo e a barra até a meta
export function statusList(ph) {
  return `<ul class="list small">${ph.tests.map(([n, alvo, un]) => {
    const m = pr(testKey(n)), pct = m ? Math.min(100, m / alvo * 100) : 0;
    return `<li style="display:block"><div class="row between"><span>${esc(n)}</span>
      <b class="num nowrap ${m >= alvo ? "ok" : ""}">${m != null ? valorProva(S.pr[testKey(n)], un) : "—"} / ${unitLabel(alvo, un)}</b></div>
      <div class="bar" style="margin-top:4px"><i style="width:${pct}%"></i></div></li>`;
  }).join("")}${ph.vMin ? (p => `<li style="display:block"><div class="row between"><span>Ombro ÷ cintura${p.v != null && !p.fresca ? ` <span class="muted">(medida de mais de ${V_DIAS} dias)</span>` : ""}</span>
      <b class="num ${p.fresca && p.v >= ph.vMin ? "ok" : ""}">${p.v != null ? fmt(p.v, 2) : "—"} / ${fmt(ph.vMin, 2)}</b></div>
      <div class="bar" style="margin-top:4px"><i style="width:${p.v ? Math.min(100, Math.max(0, (p.v - 1) / (ph.vMin - 1) * 100)) : 0}%"></i></div></li>`)(propV()) : ""}</ul>`;
}

// Provas que não caem na fase, mas valem registrar: a maior corrida sem parar (ajusta a corrida do treino), quando a prova
// da fase é contra o tempo, e as habilidades da calistenia que ainda não caem (contam para os títulos). Sem meta.
export function provasLivres(ph) {
  const l = [];
  if (temTag("corrida")) l.push(["Correr sem parar", null, "km"]);
  if (temTag("calistenia")) l.push(["Muscle ups seguidos", null, "reps"], ["Handstand push ups na parede seguidos", null, "reps"], ["Handstand push ups livres seguidos", null, "reps"], ["Human flag completa (cada lado)", null, "s"]);
  return l.filter(([n]) => !ph.tests.some(t => t[0] === n));
}

// Formulário da avaliação (usado aqui e no card da Missão, no Dia de Avaliação).
// data-rascunho: o que for digitado fica salvo na hora e volta se você trocar de aba ou fechar o app.
export function avaliacaoForm(ph) {
  const t = today();
  const livres = provasLivres(ph), campo = ([n, alvo, un], i) => {
    const k = testKey(n), m = S.pr?.[k], hoje = m?.d === t;
    const atual = m ? `atual: ${ehCarga(un) || ehTempo(un) ? valorProva(m, un) + (m.serie ? `, ${m.serie}` : "") : m.v} (${fmtDate(m.d, { day: "2-digit", month: "2-digit" })})` : "seu máximo";
    return `<div class="field"><label for="av${i}">${esc(n)} <span class="muted">${alvo != null ? `(meta do rank ${ph.rank}: ${unitLabel(alvo, un)})` : `(${un})`}</span>
        ${hoje ? `<span class="ok" style="text-transform:none;letter-spacing:0"> ✔ salvo hoje: ${valorProva(m, un)}</span>` : ""}
        ${ehCarga(un) || ehTempo(un) ? `<br><span class="muted" style="text-transform:none;letter-spacing:0">${[ehCarga(un) && metaEmKg(alvo, undefined, un), m && atual].filter(Boolean).join(" · ")}</span>` : ""}</label>
      <div class="row">${camposProva("av" + i, k, un, { required: false, placeholder: atual })}
        <button type="button" class="btn sm ${hoje ? "ghost" : ""}" data-act="savePR" data-key="${k}" data-un="${un}" data-nome="${esc(n)}">${hoje ? "Corrigir" : "Salvar"}</button></div></div>`;
  };
  return `<form data-act="saveAvaliacao" data-rascunho="avaliacao">${ph.tests.map(campo).join("")}
    ${livres.length ? `<details class="field"><summary class="btn ghost sm block" style="list-style:none">Outras marcas (opcional)</summary>
      <p class="small muted">Fora das provas desta fase. A maior corrida sem parar ajusta a corrida dos treinos; as habilidades contam para os títulos.</p>
      ${livres.map((x, i) => campo(x, ph.tests.length + i)).join("")}</details>` : ""}
    <p class="small muted" style="margin-top:0">Salve cada prova assim que fizer. O que você digita também fica guardado como rascunho.</p>
    <button class="btn ghost block">Salvar todas as preenchidas</button></form>`;
}

export const provasHoje = ph => ph.tests.filter(([n]) => S.pr?.[testKey(n)]?.d === today()).length;

// Salva uma prova só
actions.savePR = ({ key, nome, un }, el) => {
  if (!liberada()) return toast(`A avaliação desta semana já foi feita. Próxima em ${fmtDate(proximaAvaliacao())}.`, 4000);
  const data = Object.fromEntries([...el.closest(".field").querySelectorAll("input[name]")].map(i => [i.name, i.value]));
  const lido = lerProva(data, key, un);
  if (!lido || !(lido.v > 0)) return toast(ehTempo(un) ? "Digite o tempo antes de salvar." : ehCarga(un) ? "Digite a carga e as reps antes de salvar." : "Digite o número antes de salvar.");
  setPR(key, lido.v, today(), "avaliacao", lido);
  marcaAvaliacao();
  if (S.rascunhos?.avaliacao?.v) for (const n of [key, ...["_kg", "_r", "_h", "_m", "_s"].map(x => key + x)]) delete S.rascunhos.avaliacao.v[n];
  save();
  refresh();
  toast(`${nome}: ${ehCarga(un) || ehTempo(un) ? valorProva(S.pr[key], un) : fmt(lido.v, lido.v % 1 ? 1 : 0)} salvo.`);
  mostrarRecordes();
};

views.avaliacao = () => {
  const ph = currentPhase(), t = currentTrack();
  if (!ph) return `${header()}<div class="stack">${panel("Teste de Avaliação", `<p>Escolha uma trilha primeiro.</p><a class="btn block" href="#/treino">Ir para a Missão</a>`)}</div>`;
  const pode = liberada();
  const form = avaliacaoForm(ph);
  return `${header()}<div class="stack">
    ${panel("Teste de Avaliação", `${ph.tests.some(([, , un]) => ehCarga(un))
      ? `<p style="margin-top:0">Em cada levantamento, aqueça e faça <b>uma série só</b> com uma carga que dê de <b>3 a 10 reps</b>: todas as que conseguir com boa forma, parando quando a próxima sairia feia. Informe a carga e as reps: o Sistema estima o seu máximo e divide pelo seu peso de hoje.</p>
      <p class="small muted">Esses números viram o seu Status e dão a <b>carga inicial</b> dos exercícios que ainda não têm histórico. Pode deixar em branco o que não medir hoje.</p>`
      : `<p style="margin-top:0">Meça o seu <b>máximo de hoje</b> em cada prova: uma série só, sem parar, com boa forma. Faça descansado, de preferência no começo de um treino.</p>
      <p class="small muted">Esses números viram o seu Status e <b>ajustam os treinos</b>: as séries pedem de ~70% a ~85% do seu máximo, e a série longa vai de ~90% até além dele. Pode deixar em branco o que não medir hoje.</p>`}
      <p class="small muted">Dica: na Missão, escolha <b>"Hoje é dia de Avaliação"</b> para a avaliação contar como a missão do dia. O ideal é reavaliar a cada 2 a 4 semanas${prEm() ? ` (a última foi há ${daysBetween(prEm(), today())} dia${daysBetween(prEm(), today()) === 1 ? "" : "s"})` : ""}.</p>
      ${pode ? form : `<p class="warn">Próxima avaliação em <b>${fmtDate(proximaAvaliacao())}</b>.</p>
        <p class="small muted" style="margin-bottom:0">Uma avaliação por semana. As entradas na Dungeon de Rank também atualizam seus máximos.</p>`}`)}
    ${panel(`Status · rumo ao rank ${ph.rank}`, statusList(ph) + `<p class="small muted" style="margin-bottom:0">${t.nome} · fase ${esc(ph.nome)}</p>`)}</div>`;
};

actions.saveAvaliacao = d => {
  if (!liberada()) return toast("A avaliação desta semana já foi feita.");
  const ph = currentPhase();
  const vals = [...ph.tests, ...provasLivres(ph)].map(([n, , un]) => [testKey(n), lerProva(d, testKey(n), un)]).filter(([, x]) => x?.v > 0);
  if (!vals.length) return toast("Preencha pelo menos uma prova.");
  for (const [k, x] of vals) setPR(k, x.v, today(), "avaliacao", x);
  marcaAvaliacao();
  if (S.rascunhos) delete S.rascunhos.avaliacao;
  save();
  const missao = S.days[today()]?.workout?.plano?.modo === "avaliacao" && !S.days[today()].workout.done;
  go(missao ? "treino" : "avaliacao");
  aviso("Status atualizado", `<p>${vals.length} prova${vals.length > 1 ? "s" : ""} registrada${vals.length > 1 ? "s" : ""}.</p>
    <p class="small muted">Os treinos já estão ajustados aos seus máximos. Próxima avaliação em ${fmtDate(proximaAvaliacao())}.</p>
    ${missao ? `<p class="glow">Agora bata o ponto de saída para concluir a missão de hoje.</p>` : ""}`).then(mostrarRecordes);
};
