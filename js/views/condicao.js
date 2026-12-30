// Condição: o que o jogador acompanha de si, sem obrigação e sem penalidade. Registrar o dia inteiro (até o dia seguinte)
// vale +5 XP, seja qual for a resposta. Sono, celular na cama e energia vêm prontos; os outros campos ele cria aqui.
// O modelo dos campos fica em ../condicao.js e os cruzamentos com missão, dieta, peso e fita em ../analises.js.
import { views, actions, refresh } from "../core.js";
import { S, day, save } from "../store.js";
import { today, addDays, fmt, fmtDate, num, esc, uid, $ } from "../util.js";
import { header, panel, toast, showEvents, modal, closeModal, confirmBox } from "../ui.js";
import { premiarCondicao, R } from "../game.js";
import { yearBoard } from "./assiduidade.js";
import { ganhoFx } from "../fx.js";
import { TIPOS, EMBUTIDOS, campos, criados, campoPor, valor, nivel, nivelValor, rotulo, rotuloNivel, idealTxt, numTxt, frequentes, historicoDe, apagarCampo, exigidos, minutosDe, meioHora, relHora, horaDe } from "../condicao.js";
import { analises, MIN_DIAS } from "../analises.js";

let viewDate = null, boardMetric = "sono", abertas = false;
const curDate = () => viewDate || today();
const cond = d => S.days[d]?.cond;
const MAX_CAMPOS = 12;

// ---- registro ----------------------------------------------------------------------------
const escolha = (c, opcoes, atual) => `<div class="row wrap" style="gap:6px">${opcoes.map(([v, nome, cor]) =>
  `<button class="btn sm cd-${cor} ${atual === v ? "on" : "ghost"}" data-act="setCond" data-campo="${c.id}" data-v="${v}" aria-pressed="${atual === v}">${esc(nome)}</button>`).join("")}</div>`;
function entrada(c, rec) {
  const v = valor(c, rec), nv = nivel(c, rec), id = "cd-" + c.id;
  if (c.tipo === "nivel") return `<div class="field"><label>${esc(c.nome)}</label>${escolha(c, [["ok", c.rot[0], "ok"], ["warn", c.rot[1], "warn"], ["bad", c.rot[2], "bad"]], v)}</div>`;
  if (c.tipo === "sn") return `<div class="field"><label>${esc(c.nome)}</label>${escolha(c, [["sim", "Sim", c.bom === "sim" ? "ok" : "bad"], ["nao", "Não", c.bom === "nao" ? "ok" : "bad"]], v)}</div>`;
  const chip = `<span class="chip cd-${nv || "none"}">${nv ? rotuloNivel(c, nv) : "sem registro"}</span>`;
  if (c.tipo === "hora") return `<div class="field"><label for="${id}">${esc(c.nome)} <span class="muted">(ideal: ${esc(idealTxt(c))})</span></label>
    <div class="row"><input id="${id}" type="time" value="${v || ""}" data-chg="setCondHora" data-campo="${c.id}" style="max-width:140px">${chip}</div></div>`;
  return `<div class="field"><label for="${id}">${esc(c.nome)}${c.un ? ` (${esc(c.id === "sono" ? "horas" : c.un)})` : ""}</label>
    <div class="row"><input id="${id}" inputmode="decimal" placeholder="${c.id === "sono" ? "ex.: 7,5" : esc(idealTxt(c))}" value="${v != null ? String(v).replace(".", ",") : ""}" data-chg="setCondNum" data-campo="${c.id}" style="max-width:130px">${chip}</div>
    <div class="row wrap" style="gap:6px;margin-top:6px">${frequentes(c).map(h => `<button class="btn sm ghost" data-act="condRapido" data-campo="${c.id}" data-v="${h}">${esc(numTxt(c, h))}</button>`).join("")}</div></div>`;
}
function registro() {
  const d = curDate(), c = cond(d) || {}, isToday = d === today(), cs = campos(), noite = cs.filter(x => x.noite), dia = cs.filter(x => !x.noite);
  const falta = exigidos(d).filter(x => valor(x, c) == null).length;
  const premio = S.days[d]?.condXp ? "XP recebido" : d < addDays(today(), -1) ? "Registrando um dia passado, sem XP" : falta ? `Falta${falta > 1 ? "m" : ""} ${falta} para +${R.condicaoXp} XP` : `+${R.condicaoXp} XP`;
  return panel(isToday ? "Hoje" : fmtDate(d), `
    <div class="row between" style="margin-bottom:10px">
      <button class="btn sm ghost" data-act="condDay" data-n="-1" aria-label="Dia anterior">◀</button>
      <span class="small muted center">${premio}</span>
      <button class="btn sm ghost" data-act="condDay" data-n="1" ${isToday ? "disabled" : ""} aria-label="Próximo dia">▶</button></div>
    ${noite.length ? `<h3 class="cd-h">A noite passada</h3>${noite.map(x => entrada(x, c)).join("")}` : ""}
    ${dia.length ? `<h3 class="cd-h">${isToday ? "Hoje" : "O dia"}</h3>${dia.map(x => entrada(x, c)).join("")}` : ""}
    <p class="small muted" style="margin:0">Toque de novo numa resposta para desmarcar. Quer acompanhar outra coisa? <a href="#/condicao" data-act="novoCampo">Criar um campo</a>.</p>`);
}

function gravar(id, v) {
  const c = campoPor(id); if (!c) return;
  const d = day(curDate()), r = (d.cond ||= {}), guarda = v != null && id === "cama" ? (v === "nao" ? "ok" : "bad") : v;
  if (guarda == null || r[id] === guarda) delete r[id]; else r[id] = guarda;
  if (!Object.keys(r).length) delete d.cond;
  const ev = premiarCondicao(curDate());
  save(); refresh();
  if (ev) ev.levelUp ? showEvents("Condição registrada", [ev]) : (ganhoFx({ xp: ev.xp }), toast(`Condição registrada: +${ev.xp} XP`));
}
actions.setCond = ({ campo, v }) => gravar(campo, v);
actions.condRapido = ({ campo, v }) => gravar(campo, +v);
actions.setCondNum = ({ campo }, el) => {
  const c = campoPor(campo), h = num(el.value); if (!c) return;
  if (el.value.trim() === "") return gravar(campo, null);
  if (h === null || h < 0 || h > (campo === "sono" ? 16 : 99999)) return toast(campo === "sono" ? "Informe as horas de sono (0 a 16)." : "Informe um número.");
  const v = campo === "sono" ? Math.round(h * 4) / 4 : Math.round(h * 100) / 100;
  if (cond(curDate())?.[campo] !== v) gravar(campo, v);
};
actions.setCondHora = ({ campo }, el) => { const v = minutosDe(el.value) == null ? null : el.value; if ((cond(curDate())?.[campo] ?? null) !== v) gravar(campo, v); };
actions.condDay = ({ n }) => { viewDate = addDays(curDate(), +n); if (viewDate >= today()) viewDate = null; refresh(); };

// ---- quadro --------------------------------------------------------------------------------
function quadro() {
  const cs = campos(), m = cs.find(c => c.id === boardMetric) || cs[0];
  const b = yearBoard({ key: "cond-" + m.id, statusOf: d => nivel(m, cond(d)) || "none", titleOf: d => rotulo(m, cond(d)) });
  const leg = m.id === "sono" ? ["Recuperado (7–9 h)", "Fadiga leve", "Exausto (< 6 h)"] : m.tipo === "nivel" ? m.rot : m.tipo === "sn" ? [rotuloNivel(m, "ok"), null, rotuloNivel(m, "bad")] : [`No ideal (${idealTxt(m)})`, "Perto", "Fora"];
  const { ok, warn, bad } = b.counts, n = ok + warn + bad;
  return panel("Quadro", `
    <div class="tabs cd-abas">${cs.map(c => `<button class="btn sm ${c === m ? "on" : ""}" data-act="condBoard" data-m="${c.id}">${esc(c.id === "cama" ? "Celular" : c.nome)}</button>`).join("")}</div>
    ${b.html}
    <div class="as-legend small muted">${["ok", "warn", "bad"].map((c, i) => leg[i] ? `<span><i class="as-c as-${c}"></i> ${esc(leg[i])}</span>` : "").join("")}
      <span><i class="as-c as-none"></i> sem registro</span></div>
    ${n ? `<p class="small muted" style="margin-bottom:0">No verde em <b class="ok">${ok}</b> de ${n} dia${n > 1 ? "s" : ""} registrado${n > 1 ? "s" : ""}${n > 9 ? ` (${Math.round(ok / n * 100)}%)` : ""}${b.multiAno ? ", neste ano" : ""}.</p>` : ""}`, "", b.nav);
}
actions.condBoard = ({ m }) => { boardMetric = m; refresh(); };

// ---- análises ------------------------------------------------------------------------------
const linha = a => `<li><span class="grow">${a.html}</span>${a.forte ? `<span class="chip ok">pista forte</span>` : ""}</li>`;
let memo = null; // o cálculo olha 180 dias: guarda até os dados mudarem
function calc() { const k = `${today()}|${S.game.xp}|${JSON.stringify(S.days[today()]?.cond || 0)}|${campos().map(c => c.id + c.nome + idealTxt(c)).join()}|${Object.keys(S.days).length}|${viewDate || ""}|${JSON.stringify(cond(curDate()) || 0)}`; if (memo?.k !== k) memo = { k, r: analises() }; return memo.r; }
function analisesPanel() {
  const { achados, semDif, juntando } = calc(), mostra = abertas ? achados : achados.slice(0, 6);
  const faltam = juntando.length ? `<p class="small muted" style="margin:10px 0 0">Ainda juntando dados: ${juntando.map(j => `${esc(j.nome)} (${j.n} de ${MIN_DIAS} dias)`).join(", ")}.</p>` : "";
  return panel("Análises", `${achados.length ? `<ul class="list small">${mostra.map(linha).join("")}</ul>
      ${achados.length > mostra.length ? `<button class="btn sm ghost block" data-act="condTodas">Ver todas (${achados.length})</button>` : ""}`
    : `<p class="small" style="margin:0">${juntando.length === campos().length ? "O Sistema cruza a sua Condição com a missão, a dieta, o peso e a fita. Cada cruzamento aparece quando houver pelo menos 14 dias com os dois dados." : "Nenhuma diferença clara por enquanto."}</p>`}
    ${semDif.length ? `<details class="small muted" style="margin-top:10px"><summary>Sem diferença clara (${semDif.length})</summary><p style="margin:6px 0 0">${semDif.map(esc).join(" · ")}</p></details>` : ""}${faltam}
    <p class="small muted" style="margin:10px 0 0">Últimos 6 meses. São pistas, não provas: duas coisas podem andar juntas sem uma causar a outra.</p>`);
}
actions.condTodas = () => { abertas = true; refresh(); };
// Em Evolução: as três mais fortes
export function analisesResumo() {
  const { achados } = calc(); if (!achados.length) return "";
  return panel("Análises", `<ul class="list small">${achados.slice(0, 3).map(linha).join("")}</ul><a class="btn sm ghost block" href="#/condicao">Ver todas em Condição</a>`);
}

// ---- resumo dos últimos 30 dias ---------------------------------------------------------
function resumo() {
  const t = today(), ds = Array.from({ length: 30 }, (_, i) => addDays(t, -i)).filter(d => cond(d));
  if (!ds.length) return panel("Últimos 30 dias", `<p class="muted small" style="margin:0">Nada registrado ainda. Registre quando lembrar: pular um dia não tem problema.</p>`);
  const lin = c => {
    const vs = ds.map(d => valor(c, cond(d))).filter(v => v != null); if (!vs.length) return `<li><span class="grow">${esc(c.nome)}</span><span class="muted">—</span></li>`;
    const r = { ok: 0, warn: 0, bad: 0 }; vs.forEach(v => r[nivelValor(c, v)]++);
    const dots = `<span class="ok">${r.ok}●</span> ${r.warn ? `<span class="warn">${r.warn}●</span> ` : ""}<span class="bad">${r.bad}●</span>`;
    const med = c.tipo === "num" ? `média ${esc(numTxt(c, vs.reduce((a, b) => a + b, 0) / vs.length, 1))} · ` : c.tipo === "hora" ? `média ${horaDe(meioHora(c) + vs.reduce((a, v) => a + relHora(v, meioHora(c)), 0) / vs.length)} · ` : "";
    return `<li><span class="grow">${esc(c.nome)}</span><span class="num">${c.tipo === "sn" ? `sim em ${vs.filter(v => v === "sim").length} de ${vs.length} ${c.noite ? "noites" : "dias"}` : med + dots}</span></li>`;
  };
  return panel("Últimos 30 dias", `<ul class="list small">${campos().map(lin).join("")}</ul>
    <p class="small muted" style="margin-bottom:0">${ds.length} dia${ds.length > 1 ? "s" : ""} com registro. Sem penalidade, e o XP não depende das respostas: é para você se entender.</p>`);
}

// ---- os campos: criar, editar, pausar e apagar --------------------------------------------------
const SUGESTOES = [
  { nome: "Água", tipo: "num", un: "L", bom: "maior", alvo: 3 }, { nome: "Café", tipo: "num", un: "xícaras", bom: "menor", alvo: 3 },
  { nome: "Hora de dormir", tipo: "hora", bom: "cedo", alvo: "23:00", noite: true }, { nome: "Estresse", tipo: "nivel", rot: ["Baixo", "Médio", "Alto"] },
  { nome: "Dor muscular", tipo: "nivel", rot: ["Nenhuma", "Leve", "Forte"] }, { nome: "Tempo de tela", tipo: "num", un: "h", bom: "menor", alvo: 3 },
  { nome: "Meditação", tipo: "sn", bom: "sim" }, { nome: "Álcool", tipo: "sn", bom: "nao" }, { nome: "Foco", tipo: "nivel", rot: ["Alto", "Médio", "Baixo"] },
];
function camposPanel() {
  const li = c => `<li><span class="grow" style="text-align:left"><b>${esc(c.nome)}</b>${c.pausado ? ` <span class="chip">pausado</span>` : ""}<br><span class="muted">${TIPOS[c.tipo]} · ${esc(idealTxt(c))} · ${c.noite ? "da noite" : "do dia"}${c.diario === false ? " · só quando acontece" : ""}</span></span>
    ${c.emb ? `<span class="chip">do Sistema</span>` : `<button class="btn sm ghost" data-act="editarCampo" data-id="${c.id}" aria-label="Editar ${esc(c.nome)}">✎</button>`}</li>`;
  return panel("Os seus campos", `<ul class="list small">${[...EMBUTIDOS, ...criados()].map(li).join("")}</ul>
    <button class="btn primary block" data-act="novoCampo" style="margin-top:10px">Criar um campo</button>
    <p class="small muted" style="margin-bottom:0">Cada campo ganha quadro próprio e entra nas análises. O dia registrado inteiro continua valendo +${R.condicaoXp} XP, com 3 ou com 10 campos.</p>`);
}

const sel = (id, nome, rot, ops, atual) => `<div class="field"><label for="${id}">${rot}</label><select id="${id}" name="${nome}" ${nome === "tipo" ? `data-chg="campoTipo"` : nome.startsWith("bom") ? `data-chg="campoTipo"` : ""}>${ops.map(([v, n]) => `<option value="${v}" ${v === atual ? "selected" : ""}>${n}</option>`).join("")}</select></div>`;
const br = v => v == null ? "" : String(v).replace(".", ",");
function formCampo(c = {}) {
  const novo = !c.id, tem = novo ? 0 : historicoDe(c.id).length, tipo = c.tipo || "num", rot = c.rot || ["Bom", "Ok", "Ruim"];
  const o = modal(`<div class="ptitle"><h2>${novo ? "Criar um campo" : "Editar o campo"}</h2><button class="btn sm ghost" data-close aria-label="Fechar">✕</button></div>
    ${novo ? `<p class="small muted" style="margin:0 0 6px">Toque numa ideia ou monte o seu:</p><div class="row wrap" style="gap:6px;margin-bottom:12px">${SUGESTOES.map((s, i) => criados().some(x => x.nome === s.nome) ? "" : `<button type="button" class="btn sm ghost" data-act="sugestaoCampo" data-i="${i}">${s.nome}</button>`).join("")}</div>` : ""}
    <form data-act="salvarCampo" data-id="${c.id || ""}" id="cp-form">
      <div class="field"><label for="cp-nome">Nome</label><input id="cp-nome" name="nome" maxlength="28" required value="${esc(c.nome || "")}" placeholder="ex.: Água"></div>
      ${tem ? `<input type="hidden" name="tipo" value="${tipo}"><p class="small muted" style="margin:-4px 0 12px">Tipo: ${TIPOS[tipo]}. Ele não muda mais, porque já há ${tem} dia${tem > 1 ? "s" : ""} registrado${tem > 1 ? "s" : ""}.</p>` : sel("cp-tipo", "tipo", "Tipo de resposta", Object.entries(TIPOS), tipo)}
      <div data-para="num"><div class="field"><label for="cp-un">Unidade</label><input id="cp-un" name="un" maxlength="10" value="${esc(c.tipo === "num" ? c.un || "" : "")}" placeholder="ex.: L, copos, mg"></div>
        ${sel("cp-bomn", "bomNum", "O que é bom", [["maior", "Quanto mais, melhor"], ["menor", "Quanto menos, melhor"], ["faixa", "Ficar numa faixa"]], c.tipo === "num" ? c.bom : "maior")}
        <div class="field" data-num="alvo"><label for="cp-alvo">Meta do dia</label><input id="cp-alvo" name="alvo" inputmode="decimal" value="${c.tipo === "num" ? br(c.alvo) : ""}" placeholder="ex.: 3"></div>
        <div class="row" data-num="faixa"><div class="field grow"><label for="cp-de">De</label><input id="cp-de" name="de" inputmode="decimal" value="${c.tipo === "num" ? br(c.de) : ""}"></div><div class="field grow"><label for="cp-ate">Até</label><input id="cp-ate" name="ate" inputmode="decimal" value="${c.tipo === "num" ? br(c.ate) : ""}"></div></div></div>
      <div data-para="hora">${sel("cp-bomh", "bomHora", "O que é bom", [["cedo", "Até um horário"], ["tarde", "A partir de um horário"], ["faixa", "Entre dois horários"]], c.tipo === "hora" ? c.bom : "cedo")}
        <div class="field" data-hora="alvo"><label for="cp-halvo">Horário</label><input id="cp-halvo" type="time" name="halvo" value="${c.tipo === "hora" ? c.alvo || "" : "23:00"}"></div>
        <div class="row" data-hora="faixa"><div class="field grow"><label for="cp-hde">De</label><input id="cp-hde" type="time" name="hde" value="${c.tipo === "hora" ? c.de || "" : ""}"></div><div class="field grow"><label for="cp-hate">Até</label><input id="cp-hate" type="time" name="hate" value="${c.tipo === "hora" ? c.ate || "" : ""}"></div></div></div>
      <div data-para="nivel"><div class="grid3">${[["Bom", "r0"], ["Ok", "r1"], ["Ruim", "r2"]].map(([n, k], i) => `<div class="field"><label for="cp-${k}"><i class="as-c as-${["ok", "warn", "bad"][i]}"></i> ${n}</label><input id="cp-${k}" name="${k}" maxlength="18" value="${esc(rot[i])}"></div>`).join("")}</div></div>
      <div data-para="sn">${sel("cp-boms", "bomSn", "O que é bom", [["sim", "“Sim” é bom"], ["nao", "“Não” é bom"]], c.tipo === "sn" ? c.bom : "sim")}</div>
      ${sel("cp-noite", "quando", "Vale para", [["dia", "O próprio dia"], ["noite", "A noite anterior"]], c.noite ? "noite" : "dia")}
      <label class="row" style="gap:10px;align-items:flex-start;text-transform:none;letter-spacing:0;font-size:1rem;color:var(--text);margin:0 0 14px"><input type="checkbox" name="diario" ${c.diario === false ? "" : "checked"} style="width:auto;margin-top:4px">
        <span>Preencher todo dia<br><span class="small muted">Desligado, ele não entra na conta dos +${R.condicaoXp} XP.</span></span></label>
      <button class="btn primary block">${novo ? "Criar" : "Salvar"}</button></form>
    ${novo ? "" : `<div class="row" style="margin-top:8px"><button class="btn ghost grow" data-act="pausarCampo" data-id="${c.id}">${c.pausado ? "Voltar a usar" : "Pausar"}</button><button class="btn danger grow" data-act="apagarCampo" data-id="${c.id}">Apagar</button></div>`}`);
  mostrarPartes(o);
}
// Mostra só os campos do tipo escolhido
function mostrarPartes(o = document) {
  const f = $("#cp-form", o); if (!f) return; const t = f.tipo.value;
  f.querySelectorAll("[data-para]").forEach(e => { e.hidden = e.dataset.para !== t; });
  f.querySelectorAll("[data-num]").forEach(e => { e.hidden = (e.dataset.num === "faixa") !== (f.bomNum.value === "faixa"); });
  f.querySelectorAll("[data-hora]").forEach(e => { e.hidden = (e.dataset.hora === "faixa") !== (f.bomHora.value === "faixa"); });
}
actions.campoTipo = () => mostrarPartes();
actions.novoCampo = (_, el, e) => { e?.preventDefault?.(); if (criados().length >= MAX_CAMPOS) return toast(`O limite é de ${MAX_CAMPOS} campos seus. Apague um para criar outro.`, 4000); formCampo(); };
actions.editarCampo = ({ id }) => { const c = criados().find(x => x.id === id); if (c) formCampo(c); };
actions.sugestaoCampo = ({ i }) => { closeModal(); formCampo({ ...SUGESTOES[+i] }); };
actions.salvarCampo = (d, form) => {
  const nome = String(d.nome || "").trim().replace(/\s+/g, " "), id = form.dataset.id, velho = criados().find(c => c.id === id);
  if (!nome) return toast("Dê um nome ao campo.");
  if ([...EMBUTIDOS, ...criados()].some(c => c.id !== id && c.nome.toLowerCase() === nome.toLowerCase())) return toast("Já existe um campo com esse nome.");
  const c = { nome, tipo: d.tipo, noite: d.quando === "noite" };
  if (d.tipo === "num") {
    c.un = String(d.un || "").trim(); c.bom = d.bomNum;
    if (c.bom === "faixa") { c.de = num(d.de); c.ate = num(d.ate); if (c.de == null || c.ate == null || !(c.ate > c.de) || c.de < 0) return toast("Preencha a faixa: o segundo número precisa ser maior."); }
    else { c.alvo = num(d.alvo); if (c.alvo == null || c.alvo < 0 || (c.bom === "maior" && !(c.alvo > 0))) return toast("Informe a meta do dia."); }
  } else if (d.tipo === "hora") {
    c.bom = d.bomHora;
    if (c.bom === "faixa") { c.de = d.hde; c.ate = d.hate; if (minutosDe(c.de) == null || minutosDe(c.ate) == null || c.de === c.ate) return toast("Informe os dois horários."); }
    else { c.alvo = d.halvo; if (minutosDe(c.alvo) == null) return toast("Informe o horário."); }
  } else if (d.tipo === "nivel") c.rot = ["r0", "r1", "r2"].map((k, i) => String(d[k] || "").trim() || ["Bom", "Ok", "Ruim"][i]);
  else c.bom = d.bomSn;
  if (d.diario !== "on") c.diario = false;
  if (velho) { const { id: i, desde, pausado } = velho; Object.keys(velho).forEach(k => delete velho[k]); Object.assign(velho, { id: i, ...c, desde }, pausado ? { pausado } : {}); }
  else { const novo = { id: "c" + uid(), ...c, desde: today() }; criados().push(novo); boardMetric = novo.id; }
  save(); closeModal(); refresh(); toast(velho ? "Campo salvo." : `${nome}: já dá para registrar.`);
};
actions.pausarCampo = ({ id }) => {
  const c = criados().find(x => x.id === id); if (!c) return;
  if (c.pausado) { delete c.pausado; c.desde = today(); } else c.pausado = true;
  save(); closeModal(); refresh(); toast(c.pausado ? `${c.nome} pausado: o histórico fica guardado.` : `${c.nome} de volta.`);
};
actions.apagarCampo = async ({ id }) => {
  const c = criados().find(x => x.id === id); if (!c) return; const n = historicoDe(id).length;
  if (!await confirmBox(`Apagar ${esc(c.nome)}`, n ? `O campo e os ${n} dia${n > 1 ? "s" : ""} registrado${n > 1 ? "s" : ""} somem de vez. Para só parar de usar, escolha Pausar.` : "O campo some da Condição.", "Apagar")) return;
  apagarCampo(id); if (boardMetric === id) boardMetric = "sono"; save(); closeModal(); refresh(); toast(`${c.nome} apagado.`);
};

views.condicao = arg => {
  if (arg === "ontem" || arg === "hoje") { viewDate = arg === "ontem" ? addDays(today(), -1) : today(); history.replaceState(null, "", "#/condicao"); }
  return `${header()}<div class="stack">${registro()}${quadro()}${analisesPanel()}${resumo()}${camposPanel()}</div>`;
};
