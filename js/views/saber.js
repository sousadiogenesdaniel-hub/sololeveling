// Salão do Saber: o estudo do dia (leitura e Anki), os materiais e a prova final. As regras ficam em js/saber.js.
import { views, actions, refresh, go } from "../core.js";
import { S, save } from "../store.js";
import { today, addDays, esc, fmt, num, fmtDate, fmtShort, weekday, WEEKDAYS, $, $$ } from "../util.js";
import { header, panel, modal, closeModal, toast, confirmBox, sysMessage, aviso, showEvents, xpIco, ouroIco } from "../ui.js";
import { bauFx, ganhoFx } from "../fx.js";
import { RAR } from "../premios.js";
import { premiarMateriais } from "../recompensas.js";
import { R, isRestDay, emViagemDia } from "../game.js";
import { copyText, nativo, temAnki, ankiStatus, ankiPedir, syncNative } from "../native.js";
import * as B from "../saber.js";

const dm = d => fmtDate(d, { day: "2-digit", month: "2-digit" });
const barra = (v, max, cls = "") => `<div class="bar ${cls}"><i style="width:${max ? Math.min(100, v / max * 100) : 0}%"></i></div>`;
export const premioSaber = () => `<span class="ok num">+${R.saberXp} ${xpIco()}</span> <span class="gold num">+${R.saberOuro} ${ouroIco()}</span>`;
const premioFim = () => `<span class="ok num">+${R.treinoXp} ${xpIco()}</span> <span class="gold num">+${R.treinoOuro} ${ouroIco()}</span> e um baú`;
const lista = l => l.length > 1 ? `${l.slice(0, -1).join(", ")} e ${l.at(-1)}` : l[0] || "";

// O que falta hoje, para os Lembretes do Início: { txt, det } ou null
export function lembreteSaber() {
  if (!B.temSaber()) return null;
  const t = today(), r = B.diaSaber(t); if (r.pago) return null;
  const faltam = Object.entries(r.mats).filter(([id, x]) => !B.cumpriu(r, id) && (!x.livre || Object.values(r.mats).every(y => y.livre)))
    .map(([id, x]) => { const m = B.materialDe(id); return m ? `${esc(m.nome)} até ${B.ateOnde(m, x.de + x.meta)}` : null; }).filter(Boolean);
  const anki = (r.ankiPede || r.ankiLivre) && !r.anki;
  if (!faltam.length && !anki) return null;
  const cobra = B.cobrado(t, r);
  return { txt: `Estudo de hoje: ${lista([...faltam.map(x => `ler ${x}`), anki && "fazer o Anki"].filter(Boolean))}`,
    det: cobra ? `sem isso até o fim do dia: ${R.saberFaltaXp} XP e ${R.saberFaltaOuro} Ouro` : "hoje não cobra; feito, rende o prêmio" };
}

// ---- hoje ----
function leituraHoje(r) {
  return Object.entries(r.mats).map(([id, x]) => {
    const m = B.materialDe(id); if (!m) return "";
    const ate = r.ate[id], ok = ate !== undefined && B.cumpriu(r, id), alvo = x.de + x.meta, lido = Math.max(0, (ate ?? x.de) - x.de);
    return `<div class="sb-item ${ok ? "ok" : ""}">
      <div class="row between"><b>${B.TIPOS_MAT[m.tipo].icone} ${esc(m.nome)}</b>${ok ? `<span class="chip ok">Feito</span>` : x.livre ? `<span class="chip">Começa amanhã</span>` : ""}</div>
      <p class="sb-meta">Ler até ${B.ateOnde(m, `<b class="glow num">${alvo}</b>`)} <span class="small muted">(${lido ? `${B.quant(m, lido)} de ${x.meta}` : `${B.quant(m, x.meta)}, você está ${m.un === "página" ? "na" : m.un === "aula" ? "na" : "no"} ${x.de}`})</span></p>
      ${barra(lido, x.meta, ok ? "ok" : "")}
      <form class="row sb-reg" data-act="sbLeitura" data-id="${id}"><label class="small muted" for="sb-${id}">Parei ${m.un === "capítulo" ? "no" : "na"} ${m.un}</label>
        <input id="sb-${id}" name="pag" inputmode="numeric" value="${ate ?? ""}" placeholder="${alvo}" autocomplete="off"><button class="btn sm primary">Salvar</button></form></div>`;
  }).join("");
}
function ankiHoje(r) {
  if (!r.ankiPede && !r.ankiLivre) return "";
  const b = S.saber.anki.baralho, st = b && temAnki() ? ankiStatus() : null, k = st?.baralhos?.find(x => String(x.id) === String(b.id));
  const auto = !!(st?.permissao && k);
  return `<div class="sb-item ${r.anki ? "ok" : ""}"><div class="row between"><b>🃏 Anki</b>${r.anki ? `<span class="chip ok">${r.ankiPor === "app" ? "Conferido" : "Feito"}</span>` : r.ankiLivre ? `<span class="chip">Começa amanhã</span>` : ""}</div>
    ${auto ? `<p class="sb-meta">${esc(k.nome)}: ${r.anki ? "baralho zerado hoje" : k.faltam ? `faltam <b class="glow num">${k.faltam}</b> cards` : "baralho zerado"}</p>
        ${r.anki ? "" : `<button class="btn block" data-act="sbConferirAnki">Conferir no AnkiDroid</button>`}`
      : `<p class="sb-meta">${r.anki ? "Baralho do dia zerado" : "Zere o baralho do dia"}${b && temAnki() ? ` <span class="small warn">· sem acesso ao AnkiDroid agora</span>` : ""}</p>
        <button class="btn block ${r.anki ? "ghost" : ""}" data-act="sbAnki" data-sim="${r.anki ? "" : 1}">${r.anki ? "Desmarcar" : "✔ Fiz o Anki de hoje"}</button>`}</div>`;
}
function hojePanel() {
  const t = today(), r = B.diaSaber(t), itens = leituraHoje(r) + ankiHoje(r), cobra = B.cobrado(t, r);
  const seq = [["Leitura", "leitura"], ["Anki", "anki"]].map(([n, k]) => [n, B.sequencia(k)]).filter(([, v]) => v > 0);
  const estado = r.pago ? `<span class="chip ok">Cumprido</span>` : cobra ? `<span class="chip warn">Pendente</span>` : `<span class="chip">Livre</span>`;
  return panel("Estudo de hoje", `${itens || `<p class="muted" style="margin:0">Nada para hoje.</p>`}
    ${itens ? `<p class="center sb-premio">${r.pago ? `<span class="ok">Prêmio recebido:</span> ` : ""}${premioSaber()}${r.pago ? "" : ` <span class="small muted">com tudo feito</span>`}</p>` : ""}
    ${itens && !r.pago ? `<p class="small muted center" style="margin:0">${cobra ? `Sem isso até o fim do dia: ${R.saberFaltaXp} XP e ${R.saberFaltaOuro} Ouro.`
      : isRestDay(t) ? "Dia de descanso: não cobra." : emViagemDia(t) ? "Modo viagem: não cobra." : !r.cobra ? "Hoje não é dia de estudo: não cobra." : "A cobrança começa amanhã."}</p>` : ""}
    ${seq.length ? `<p class="small center" style="margin:8px 0 0">${seq.map(([n, v]) => `${n}: <b class="glow num">${v}</b> ${v === 1 ? "dia" : "dias"} seguidos`.replace("1</b> dia seguidos", "1</b> dia")).join(" · ")}</p>` : ""}`,
    r.pago ? "good" : "", itens ? estado : "");
}
function ontemPanel() {
  const o = B.ontemPendente(); if (!o) return "";
  const { d, r } = o;
  return panel("Estudo de ontem", `<p style="margin-top:0">O dia ${dm(d)} fechou sem o estudo. Se você fez e esqueceu de registrar, corrija hoje: a cobrança volta e o prêmio entra.</p>
    <form data-act="sbOntem">${Object.entries(r.mats).filter(([id, x]) => !x.livre && !B.cumpriu(r, id) && B.materialDe(id)).map(([id, x]) => { const m = B.materialDe(id);
      return `<div class="field"><label for="so-${id}">${esc(m.nome)}: parei ${m.un === "capítulo" ? "no" : "na"} ${m.un} (meta ${x.de + x.meta})</label><input id="so-${id}" name="p-${id}" inputmode="numeric" autocomplete="off"></div>`; }).join("")}
      ${r.ankiPede && !r.anki ? `<label class="row sb-chk"><input type="checkbox" name="anki"><span>Fiz o Anki ontem</span></label>` : ""}
      <button class="btn block">Registrar o estudo de ontem</button></form>`, "alert");
}

// ---- materiais ----
const ESTADO = { ativo: "", pausado: "Pausado", prova: "Falta a prova", concluido: "Concluído" };
function materiaisPanel() {
  const l = [...B.materiais()].sort((a, b) => Object.keys(ESTADO).indexOf(a.estado) - Object.keys(ESTADO).indexOf(b.estado));
  return panel("Materiais", `${l.length ? `<ul class="list">${l.map(m => `<li><span style="font-size:1.5rem">${B.TIPOS_MAT[m.tipo].icone}</span>
      <a class="grow" href="#/material/${m.id}" style="text-decoration:none;color:inherit"><b>${esc(m.nome)}</b>
        ${barra(m.atual, m.total, m.estado === "concluido" ? "ok" : "")}
        <span class="small muted num">${m.atual} de ${B.quant(m, m.total)}${m.estado === "ativo" ? ` · termina em ${dm(B.previsao(m))}` : m.sai ? " · sai amanhã" : ""}</span></a>
      ${ESTADO[m.estado] ? `<span class="chip ${m.estado === "concluido" ? "ok" : m.estado === "prova" ? "warn" : ""}">${ESTADO[m.estado]}</span>` : `<span class="muted">›</span>`}</li>`).join("")}</ul>` : `<p class="muted" style="margin-top:0">Nenhum ainda.</p>`}
    <a class="btn ${l.length ? "ghost" : "primary"} block" href="#/material/novo">+ Novo material</a>`);
}

// ---- os últimos 30 dias: metade de cima, a leitura; metade de baixo, o Anki ----
function mapaPanel() {
  if (!S.saber?.desde) return "";
  const t = today(), cel = d => {
    const r = d === t || S.days[d]?.saber ? S.days[d]?.saber : null, livre = !r || (d < t ? !r.cobrado : !B.cobrado(d, r));
    const c = (tem, ok) => !r || !tem ? "" : ok ? "ok" : livre || d === t ? "" : "bad";
    const le = c(r && Object.keys(r.mats).length, r?.leitura), an = c(r && (r.ankiPede || r.ankiLivre), r?.anki);
    return `<span class="${d === t ? "hj" : ""}" title="${dm(d)}"><i class="${le}"></i><i class="${an}"></i></span>`;
  };
  const x = B.inteligencia();
  return panel("Últimos 30 dias", `<div class="sb-mapa" role="img" aria-label="${x.partes.map(p => `${p.tipo === "anki" ? "Anki" : "Leitura"}: ${Math.round(p.reg * 100)}% dos dias de estudo`).join("; ")}">${[...Array(30)].map((_, i) => cel(addDays(t, i - 29))).join("")}</div>
    <p class="small muted" style="margin:8px 0 0">Em cima, a leitura; embaixo, o Anki. ${x.partes.map(p => `${p.tipo === "anki" ? "Anki" : "Leitura"}: <b class="glow num">${Math.round(p.reg * 100)}%</b>`).join(" · ")}. É daqui que sai a <b>INT</b> da Janela de Status.</p>`);
}

// ---- ajustes ----
function ajustesPanel() {
  const s = B.saber(), rest = S.profile?.restDay ?? 0, a = s.anki;
  const ligado = a.on, pode = temAnki();
  return panel("Dias de estudo e Anki", `<div class="lbl">Dias de estudo da semana</div>
    <div class="sb-dias">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button type="button" class="btn sm ${s.dias.includes(d) && d !== rest ? "on" : "ghost"}" data-act="sbDia" data-d="${d}" ${d === rest ? "disabled" : ""} aria-pressed="${s.dias.includes(d) && d !== rest}">${WEEKDAYS[d].slice(0, 3)}</button>`).join("")}</div>
    <p class="small muted">Só eles cobram. Descanso, viagem e doença comprovada nunca cobram. O que você muda aqui vale a partir de amanhã.</p>
    <label class="row sb-chk"><input type="checkbox" data-chg="sbLigarAnki" ${ligado ? "checked" : ""}><span><b>Anki todo dia de estudo</b><br><span class="small muted">Com ele ligado, o prêmio do dia pede a leitura e o Anki.</span></span></label>
    ${!ligado ? "" : !pode ? `<p class="small muted" style="margin-bottom:0">Aqui vale a sua palavra. No app Android 3.0, O Sistema confere sozinho no AnkiDroid se o baralho foi zerado.</p>`
      : `<div class="tile" style="margin-top:10px"><div class="lbl">Baralho conferido pelo Sistema</div>
        <div>${a.baralho ? `<b>${esc(a.baralho.nome)}</b>` : "Nenhum: vale a sua palavra"}</div>
        <button class="btn sm block" style="margin-top:8px" data-act="sbBaralho">${a.baralho ? "Trocar o baralho" : "Conferir pelo AnkiDroid"}</button></div>`}`);
}

views.saber = () => {
  const usa = B.temSaber() || B.materiais().length;
  return `${header()}<div class="stack">
    ${usa ? "" : panel("Salão do Saber", `<p style="margin-top:0">Cadastre o que você quer ler ou estudar. O Sistema divide em metas por dia, cobra a leitura e o Anki, e no fim aplica uma prova.</p>
      <p class="center sb-premio">${premioSaber()} <span class="small muted">por dia de estudo cumprido</span></p>
      <p class="small muted" style="margin-bottom:0">Dia de estudo em branco custa ${-R.saberFaltaXp} XP e ${-R.saberFaltaOuro} Ouro. A sua regularidade vira a <b>INT</b> da Janela de Status.</p>`)}
    ${ontemPanel()}${usa ? hojePanel() : ""}${materiaisPanel()}${mapaPanel()}${ajustesPanel()}</div>`;
};
views.saber.after = () => { if (conferirAnki()) refresh(); };

// Pergunta ao app Android em que dias o baralho foi zerado (sem ele, não faz nada). Devolve true se algo mudou.
export function conferirAnki() {
  if (!S.saber?.anki?.on || !S.saber.anki.baralho || !temAnki()) return false;
  const st = ankiStatus(); if (!st?.permissao) return false;
  const evs = B.ankiDoAndroid(st.feitos || []);
  if (evs.mudou) toast(`Anki conferido: baralho zerado.${evs.some(e => e.xp > 0) ? " Estudo cumprido! ✔" : " ✔"}`);
  return !!evs.mudou;
}

const comemorar = async ev => { if (ev?.xp > 0) await showEvents("Estudo cumprido", [ev]); };
// Material concluído: o prêmio de uma missão, com o baú. Chamado depois de tudo o que pode concluir um material.
async function festejarConclusao() {
  for (const { m, eventos, bau } of premiarMateriais()) {
    refresh();
    await showEvents("Material concluído", eventos, `<p class="mid glow">${esc(m.nome)}</p>`);
    await bauFx(bau.raridade, RAR[bau.raridade].nome, RAR[bau.raridade].cor, bau.premios);
    await ganhoFx({ ouro: bau.ouro });
  }
}
actions.sbLeitura = async (d, form) => {
  const m = B.materialDe(form.dataset.id), p = num(d.pag); if (!m) return;
  if (p === null || p < 0) return toast(`Escreva em que ${m.un} você parou.`);
  if (p > m.total) return toast(`Este material vai até ${B.ateOnde(m, m.total)}.`);
  if (p === m.total && m.estado === "ativo" && !await confirmBox("Terminou o material?", `${m.nome}: você chegou ao fim, ${B.ateOnde(m, m.total)}?`, "Terminei")) return;
  const r = B.registrarLeitura(m.id, p); refresh();
  if (r.terminou) {
    await comemorar(r.ev);
    if (m.prova) return aviso("Material terminado", `<p class="mid glow">${esc(m.nome)}</p><p>Falta a prova final para concluir${B.curto(m) ? "" : ` e receber o prêmio: ${premioFim()}`}.</p>
      <a class="btn primary block" href="#/material/${m.id}" data-close>Ir para a prova final</a>`, { botao: "Depois" });
    if (B.curto(m)) return aviso("Material concluído", `<p class="mid glow">${esc(m.nome)}</p><p>Você leu tudo.</p>`);
    await festejarConclusao();
  } else if (r.ev) comemorar(r.ev); else toast(r.cumpriu ? "Leitura do dia feita. ✔" : r.cumpriu === false ? "Registrado. Ainda falta para a meta de hoje." : "Registrado.");
};
actions.sbAnki = ({ sim }) => { const ev = B.marcarAnki(!!sim); refresh(); if (ev) comemorar(ev); else if (sim) toast("Anki de hoje feito. ✔"); };
actions.sbConferirAnki = () => { const ok = conferirAnki(); refresh(); if (!ok) { const r = B.diaSaber(); toast(r.anki ? "Anki conferido. ✔" : "Ainda há cards para hoje nesse baralho."); } };
actions.sbOntem = async d => {
  const paginas = {}; for (const [k, v] of Object.entries(d)) if (k.startsWith("p-") && num(v) !== null) paginas[k.slice(2)] = num(v);
  const r = B.corrigirOntem({ paginas, anki: d.anki === "on" }); refresh();
  if (r?.ok) await showEvents("Estudo de ontem", [r.ev]); else toast("Ainda falta para fechar o estudo de ontem.", 4000);
  await festejarConclusao();
};
actions.sbDia = ({ d }) => { const s = B.saber(), n = +d; B.mudarDias(s.dias.includes(n) ? s.dias.filter(x => x !== n) : [...s.dias, n]); refresh(); };
actions.sbLigarAnki = (_, el) => { B.ligarAnki(el.checked); syncNative(); refresh(); };
actions.sbBaralho = () => {
  const st = ankiStatus();
  if (!st?.instalado) return sysMessage("AnkiDroid não encontrado", "<p>O Sistema só consegue conferir o AnkiDroid instalado neste celular.</p>");
  if (!st.permissao) { ankiPedir(); return toast("Permita o acesso ao AnkiDroid e toque de novo.", 5000); }
  if (!st.baralhos?.length) return toast("O AnkiDroid não informou nenhum baralho.");
  modal(`<div class="ptitle"><h2>Baralho do dia</h2><button class="btn sm ghost" data-close aria-label="Fechar">✕</button></div>
    <p class="small muted" style="margin-top:0">O dia do Anki fica feito quando este baralho (com os que estão dentro dele) não tiver mais cards. O Sistema só lê quantos faltam.</p>
    <ul class="list">${st.baralhos.map(b => `<li><span class="grow">${esc(b.nome)}<br><span class="small muted">${b.faltam} para hoje</span></span><button class="btn sm primary" data-act="sbEscolher" data-id="${b.id}" data-nome="${esc(b.nome)}">Usar</button></li>`).join("")}</ul>
    ${S.saber.anki.baralho ? `<button class="btn ghost block" data-act="sbEscolher" data-id="">Parar de conferir</button>` : ""}`);
};
actions.sbEscolher = ({ id, nome }) => { B.escolherBaralho(id ? { id, nome } : null); syncNative(); closeModal(); conferirAnki(); refresh(); };

// ---- cadastro e detalhe de um material ------------------------------------------------------------------
function formMaterial(m) {
  const v = (k, x = "") => esc(m?.[k] ?? x), prazo = m ? Math.max(1, B.diasDeEstudo(addDays(today(), 1), m.fim)) : "";
  const op = (o, sel) => Object.entries(o).map(([k, n]) => `<option value="${k}" ${k === sel ? "selected" : ""}>${n}</option>`).join("");
  return `<form data-act="sbSalvar" data-id="${m?.id || ""}" id="sb-form">
    <div class="grid2"><div class="field"><label for="sm-tipo">Tipo</label><select id="sm-tipo" name="tipo">${op(Object.fromEntries(Object.entries(B.TIPOS_MAT).map(([k, x]) => [k, x.nome])), m?.tipo || "livro")}</select></div>
      <div class="field"><label for="sm-un">Contar por</label><select id="sm-un" name="un">${op(B.UNIDADES, m?.un || "página")}</select></div></div>
    <div class="field"><label for="sm-nome">Nome</label><input id="sm-nome" name="nome" required maxlength="80" value="${v("nome")}"></div>
    <div class="field"><label for="sm-autor">Autor ou escola (opcional)</label><input id="sm-autor" name="autor" maxlength="60" value="${v("autor")}"></div>
    <div class="grid2"><div class="field"><label for="sm-total" id="sm-ltot">Total de ${B.UNIDADES[m?.un || "página"]}</label><input id="sm-total" name="total" inputmode="numeric" required value="${v("total")}"></div>
      <div class="field"><label for="sm-atual">Já estou em</label><input id="sm-atual" name="atual" inputmode="numeric" value="${v("atual", 0)}"></div>
      <div class="field"><label for="sm-ex">Exercícios (se houver)</label><input id="sm-ex" name="exTotal" inputmode="numeric" value="${m?.exTotal || ""}"></div></div>
    <div class="tile"><div class="lbl">Meta: escreva uma, o resto se calcula</div>
      <div class="grid3" style="margin-top:8px"><div class="field"><label for="sm-dia">Por dia</label><input id="sm-dia" name="metaDia" inputmode="numeric" value=""></div>
        <div class="field"><label for="sm-sem">Por semana</label><input id="sm-sem" name="metaSem" inputmode="numeric" value=""></div>
        <div class="field"><label for="sm-prazo">Dias até o fim</label><input id="sm-prazo" name="prazo" inputmode="numeric" value=""></div></div>
      <p class="small muted" id="sm-conta" style="margin:0" data-prazo="${prazo}"></p></div>
    <p class="small muted" style="margin:0">Concluir dá o prêmio de uma missão: ${premioFim()}. Vale para material que leve pelo menos ${B.MIN_DIAS} dias.</p>
    <label class="row sb-chk"><input type="checkbox" name="comProva" id="sm-cp" ${m?.prova ? "checked" : ""}><span><b>Prova final</b><br><span class="small muted">No fim, o Sistema monta o pedido e aplica a prova.</span></span></label>
    <div id="sm-prova" ${m?.prova ? "" : "hidden"}><div class="grid3"><div class="field"><label for="sm-fe">Fechadas</label><input id="sm-fe" name="fechadas" inputmode="numeric" value="${m?.prova?.fechadas ?? 20}"></div>
      <div class="field"><label for="sm-ab">Abertas</label><input id="sm-ab" name="abertas" inputmode="numeric" value="${m?.prova?.abertas ?? 5}"></div>
      <div class="field"><label for="sm-min">Nota mínima</label><input id="sm-min" name="minima" inputmode="decimal" value="${m?.prova?.minima ?? 7}"></div></div>
      <div class="field"><label for="sm-as">Assuntos (opcional)</label><textarea id="sm-as" name="assuntos" rows="2" placeholder="Os capítulos ou temas que a prova deve cobrir">${esc(m?.prova?.assuntos || "")}</textarea></div></div>
    <button class="btn primary block">${m ? "Salvar" : "Cadastrar"}</button></form>`;
}
// Por dia, por semana e prazo andam juntos: o último que você escreveu manda nos outros dois
let meta = null; // { metaDia, fim, dias }
function ligarForm(m) {
  const f = $("#sb-form"); if (!f) return;
  const sem = B.porSemana(), q = k => num(f[k].value), conta = $("#sm-conta");
  let dono = "prazo";
  const calc = k => {
    dono = k || dono; meta = null;
    const falta = Math.max(0, (q("total") || 0) - (q("atual") || 0)); if (!falta || !sem) { conta.textContent = sem ? "" : "Escolha antes os dias de estudo, no Salão."; return; }
    const ini = addDays(today(), 1);
    let dia, dias, fim;
    if (dono === "prazo") { const n = Math.round(q("prazo") || 0); if (n < 1) { conta.textContent = ""; return; } fim = addDays(ini, n - 1); dias = Math.max(1, B.diasDeEstudo(ini, fim)); dia = Math.ceil(falta / dias); }
    else { dia = dono === "dia" ? Math.round(q("metaDia") || 0) : Math.ceil((q("metaSem") || 0) / sem); if (dia < 1) { conta.textContent = ""; return; } dias = Math.ceil(falta / dia); fim = B.fimEm(dias, ini); }
    if (dono !== "dia") f.metaDia.value = dia;
    if (dono !== "sem") f.metaSem.value = dia * sem;
    if (dono !== "prazo") f.prazo.value = Math.round((Date.parse(fim) - Date.parse(today())) / 864e5);
    meta = { metaDia: dia, fim };
    const un = f.un.value;
    conta.innerHTML = `<b class="glow num">${dia}</b> ${dia === 1 ? un : B.UNIDADES[un]} por dia, ${sem} ${sem === 1 ? "dia" : "dias"} por semana, até <b>${fmtDate(fim)}</b>.`;
  };
  f.metaDia.oninput = () => calc("dia"); f.metaSem.oninput = () => calc("sem"); f.prazo.oninput = () => calc("prazo");
  f.total.oninput = f.atual.oninput = () => calc();
  f.un.onchange = () => { $("#sm-ltot").textContent = `Total de ${B.UNIDADES[f.un.value]}`; calc(); };
  f.tipo.onchange = () => { f.un.value = B.TIPOS_MAT[f.tipo.value].un; f.un.onchange(); if (!m) { f.comProva.checked = f.tipo.value !== "livro"; f.comProva.onchange(); } };
  f.comProva.onchange = () => { $("#sm-prova").hidden = !f.comProva.checked; };
  if (m) { f.metaDia.value = m.metaBase; f.prazo.value = Math.max(1, Math.round((Date.parse(m.fim) - Date.parse(today())) / 864e5)); calc("prazo"); if (!meta) meta = { metaDia: m.metaBase, fim: m.fim }; }
}
actions.sbSalvar = async (d, form) => {
  const total = Math.round(num(d.total) || 0), atual = Math.round(num(d.atual) || 0), nome = String(d.nome || "").trim();
  if (!nome) return toast("Dê um nome ao material.");
  if (total < 1 || total > 20000) return toast("Escreva o total do material.");
  if (atual < 0 || atual > total) return toast("“Já estou em” não pode passar do total.");
  if (atual < total && !meta) return toast("Defina a meta: por dia, por semana ou em quantos dias terminar.");
  let prova = null;
  if (d.comProva === "on") {
    prova = { fechadas: Math.round(num(d.fechadas) || 0), abertas: Math.round(num(d.abertas) || 0), minima: num(d.minima) ?? 7, assuntos: String(d.assuntos || "").trim().slice(0, 600) };
    if (prova.fechadas < 0 || prova.abertas < 0 || prova.fechadas + prova.abertas < 1 || prova.fechadas + prova.abertas > 100) return toast("A prova precisa ter de 1 a 100 questões.");
    if (!(prova.minima > 0 && prova.minima <= 10)) return toast("A nota mínima vai de 0 a 10.");
  }
  const novo = !form.dataset.id;
  const m = B.salvarMaterial({ id: form.dataset.id, tipo: d.tipo, nome, autor: String(d.autor || "").trim(), un: d.un, total, atual, exTotal: Math.max(0, Math.round(num(d.exTotal) || 0)), metaDia: meta?.metaDia || 1, fim: meta?.fim || today(), prova });
  meta = null; go(novo ? "saber" : `material/${m.id}`); if (!novo) { closeModal(); refresh(); }
  toast(novo ? "Material cadastrado. A cobrança começa amanhã." : "Material salvo.");
};

function provaPanel(m) {
  if (!m.prova) return "";
  const p = B.provaEmCurso(m), feitas = (m.provas || []).filter(x => x.estado === "feita"), pronto = B.restante(m) === 0, aprovado = feitas.some(x => x.ok);
  const resumo = `<p class="small muted" style="margin-top:0">${m.prova.fechadas} fechadas e ${m.prova.abertas} abertas · nota mínima ${fmt(m.prova.minima, 1)}</p>`;
  const hist = feitas.length ? `<ul class="list small">${feitas.map(x => `<li><span class="muted num">${fmtShort(x.d)}</span><span class="grow ${x.ok ? "ok" : "bad"}">${x.ok ? "Aprovado" : "Reprovado"}</span><a class="num" href="#/prova/${m.id}:${x.id}">nota ${fmt(x.nota, 1)} ›</a></li>`).join("")}</ul>` : "";
  if (!pronto && !p) return panel("Prova final", `${resumo}<p class="muted" style="margin:0">🔒 Abre quando você terminar o material.</p>${hist}`);
  const corpo = p ? `<p>${p.estado === "corrigir" ? "Falta corrigir as questões abertas pelo gabarito." : `A prova está pronta: ${p.questoes.length} questões.`}</p><a class="btn primary block" href="#/prova/${m.id}">${p.estado === "corrigir" ? "Corrigir as abertas" : "Fazer a prova"}</a>
      ${p.estado === "aberta" ? `<button class="btn ghost sm block" style="margin-top:8px" data-act="sbDescartarProva" data-id="${m.id}">Descartar e importar outra</button>` : ""}`
    : aprovado ? "" : `<ol class="sb-passos"><li><b>Peça a prova.</b> O Sistema monta o pedido; cole numa conversa com o Claude e, se puder, anexe o material ou o sumário.
        <button class="btn block" data-act="sbPedido" data-id="${m.id}">Copiar o pedido</button></li>
      <li><b>Importe o arquivo.</b> Baixe o prova.json sem abrir, para não ver o gabarito.
        <label class="btn block">Escolher o prova.json<input type="file" accept="application/json,.json,text/plain,*/*" class="hidden" data-chg="sbArquivo" data-id="${m.id}"></label>
        <button class="btn ghost sm block" style="margin-top:6px" data-act="sbColar" data-id="${m.id}">Colar o texto da prova</button></li></ol>`;
  return panel("Prova final", `${resumo}${feitas.length && !aprovado && !p ? `<p class="warn small">Não foi desta vez. Revise e peça uma prova nova.</p>` : ""}${corpo}${hist}`, p || !aprovado ? "portao" : "good");
}
views.material = id => {
  if (id === "novo") return `${header()}<div class="stack">${panel("Novo material", formMaterial(null))}<a class="btn ghost block" href="#/saber">Voltar ao Salão do Saber</a></div>`;
  const m = B.materialDe(id); if (!m) return `${header()}<div class="stack">${panel("Material", `<p>Este material não está mais aqui.</p><a class="btn block" href="#/saber">Voltar ao Salão do Saber</a>`)}</div>`;
  const tile = (n, v, s = "") => `<div class="tile"><div class="lbl">${n}</div><div class="val num">${v}</div>${s ? `<div class="small muted">${s}</div>` : ""}</div>`;
  const prev = B.previsao(m), hoje = B.metaDoDia(m), atrasado = m.estado === "ativo" && prev > m.fim;
  return `${header()}<div class="stack">
    ${panel(B.TIPOS_MAT[m.tipo].nome, `<p class="mid glow" style="margin-top:0">${esc(m.nome)}</p>${m.autor ? `<p class="small muted" style="margin-top:-6px">${esc(m.autor)}</p>` : ""}
      ${barra(m.atual, m.total, m.estado === "concluido" ? "ok" : "")}<p class="small muted num" style="margin:4px 0 10px">${m.atual} de ${B.quant(m, m.total)} (${Math.floor(m.atual / m.total * 100)}%)</p>
      ${m.estado === "ativo" ? `<div class="grid3">${tile("Por dia", hoje, B.UNIDADES[m.un])}${tile("Na semana", hoje * B.porSemana(), B.UNIDADES[m.un])}${tile("Fim", dm(prev), `prazo ${dm(m.fim)}`)}</div>
        ${atrasado ? `<p class="small warn">Nesse ritmo passa do prazo. A meta sobe até o dobro da combinada (${m.metaBase}); acima disso, ajuste o prazo.</p>` : ""}` : m.concluidoEm ? `<p class="ok">Concluído em ${fmtDate(m.concluidoEm)}.</p>` : ""}
      ${m.estado === "concluido" || (m.lidoEm && B.curto(m)) ? "" : `<p class="small center sb-premio">${premioFim()} <span class="muted">${m.prova ? "ao passar na prova final" : "ao terminar"}</span></p>`}
      ${m.exTotal ? `<div class="sb-item"><div class="row between"><b>✏️ Exercícios</b><span class="num">${m.exFeitos} de ${m.exTotal}</span></div>${barra(m.exFeitos, m.exTotal, m.exFeitos >= m.exTotal ? "ok" : "")}
        <form class="row sb-reg" data-act="sbEx" data-id="${m.id}"><label class="small muted" for="sb-ex">Feitos até agora</label><input id="sb-ex" name="n" inputmode="numeric" value="${m.exFeitos || ""}" autocomplete="off"><button class="btn sm">Salvar</button></form></div>` : ""}
      <div class="row" style="margin-top:12px"><button class="btn grow" data-act="sbEditar" data-id="${m.id}">Editar</button>
        ${m.estado === "ativo" ? `<button class="btn ghost grow" data-act="sbPausar" data-id="${m.id}">Pausar</button>` : m.estado === "pausado" ? `<button class="btn primary grow" data-act="sbVoltar" data-id="${m.id}">Retomar</button>` : ""}
        <button class="btn danger" data-act="sbApagar" data-id="${m.id}">Apagar</button></div>`, m.estado === "concluido" ? "good" : "", ESTADO[m.estado] ? `<span class="chip ${m.estado === "concluido" ? "ok" : "warn"}">${ESTADO[m.estado]}</span>` : "")}
    ${provaPanel(m)}<a class="btn ghost block" href="#/saber">Voltar ao Salão do Saber</a></div>`;
};
views.material.after = () => { if (location.hash.endsWith("/novo")) ligarForm(null); };
actions.sbEditar = ({ id }) => { const m = B.materialDe(id); modal(`<div class="ptitle"><h2>Editar material</h2><button class="btn sm ghost" data-close aria-label="Fechar">✕</button></div>${formMaterial(m)}`); ligarForm(m); };
actions.sbEx = (d, form) => { if (num(d.n) === null) return toast("Escreva quantos exercícios você já fez."); B.registrarExercicios(form.dataset.id, num(d.n)); refresh(); toast("Exercícios registrados."); };
actions.sbPausar = async ({ id }) => { if (!await confirmBox("Pausar o material", "A meta de hoje continua valendo; a partir de amanhã ele não cobra. Ao retomar, o prazo anda o tempo que ficou parado.", "Pausar")) return; B.pausar(id, true); refresh(); };
actions.sbVoltar = ({ id }) => { B.pausar(id, false); refresh(); toast("De volta. A cobrança recomeça amanhã."); };
actions.sbApagar = async ({ id }) => {
  if (!await confirmBox("Apagar o material", "O progresso e as provas dele somem. O que você já ganhou fica.", "Apagar")) return;
  const m = B.apagarMaterial(id); go("saber"); toast(m?.sai ? "Ele sai amanhã: a meta de hoje ainda vale." : "Material apagado.");
};
actions.sbPedido = async ({ id }) => {
  const ok = await copyText(B.pedidoDaProva(B.materialDe(id)));
  ok ? sysMessage("Pedido copiado", `<p>Cole numa conversa com o Claude. Ele devolve um arquivo <b>prova.json</b>: baixe e importe aqui, sem abrir.</p>`) : toast("Não consegui copiar.");
};
const importar = (id, txt) => {
  try { const av = B.importarProva(id, txt); refresh(); sysMessage("Prova importada", `<p>Quando estiver pronto, comece. Sem consulta.</p>${av ? `<p class="small warn">${esc(av)}</p>` : ""}`); return true; }
  catch (e) { sysMessage("Não consegui ler a prova", `<p>${esc(e.message)}</p>`); return false; }
};
actions.sbArquivo = async ({ id }, el) => {
  const f = el.files?.[0]; el.value = ""; if (!f) return toast("Nenhum arquivo chegou do seletor.");
  let txt; try { txt = await f.text(); } catch { return toast("Não consegui abrir o arquivo."); } importar(id, txt);
};
actions.sbColar = ({ id }) => {
  const o = modal(`<div class="ptitle"><h2>Colar a prova</h2><button class="btn sm ghost" data-close aria-label="Fechar">✕</button></div>
    <textarea id="sb-txt" rows="6" placeholder='{"tipo":"sistema-prova",…' style="font-size:.8rem"></textarea><button class="btn primary block" style="margin-top:10px" id="sb-ok">Importar</button>`);
  $("#sb-ok", o).onclick = () => { const v = $("#sb-txt", o).value; if (!v.trim()) return toast("Cole a prova no campo."); closeModal(); importar(id, v); };
};
actions.sbDescartarProva = async ({ id }) => { if (!await confirmBox("Descartar a prova", "As questões desta prova somem, e você importa outra.", "Descartar")) return; const m = B.materialDe(id); m.provas = m.provas.filter(p => p.estado === "feita"); save(); refresh(); };

// ---- fazer, corrigir e rever a prova ----
views.prova = arg => {
  const [id, pid] = String(arg || "").split(":"), m = B.materialDe(id), p = m && (pid ? m.provas.find(x => x.id === pid) : B.provaEmCurso(m));
  if (!p) return `${header()}<div class="stack">${panel("Prova final", `<p>Não há prova aberta aqui.</p><a class="btn block" href="#/${m ? `material/${id}` : "saber"}">Voltar</a>`)}</div>`;
  const cab = (q, i) => `<p style="margin-top:0"><b class="glow num">${i + 1}.</b> ${esc(q.enunciado)}</p>`;
  if (p.estado === "aberta") return `${header()}<div class="stack">${panel("Prova final", `<p class="mid glow" style="margin:0">${esc(m.nome)}</p><p class="small muted" style="margin-bottom:0">${p.questoes.length} questões · nota mínima ${fmt(m.prova.minima, 1)} · as respostas ficam salvas enquanto você faz</p>`)}
    <form data-act="sbEntregar" data-id="${id}" id="sb-prova" class="stack">${p.questoes.map((q, i) => panel(`Questão ${i + 1}`, q.tipo === "fechada"
      ? `${cab(q, i)}<div class="sb-alt">${q.alternativas.map((a, k) => `<label><input type="radio" name="q${i}" value="${k}" ${String(p.resp[i]) === String(k) ? "checked" : ""}><span><b>${"ABCDEFGHIJ"[k]}</b> ${esc(a)}</span></label>`).join("")}</div>`
      : `${cab(q, i)}<textarea name="q${i}" rows="5" aria-label="Sua resposta" placeholder="Sua resposta">${esc(p.resp[i] || "")}</textarea>`)).join("")}
      <button class="btn primary block">Entregar a prova</button></form></div>`;
  const corrige = p.estado === "corrigir";
  const abertas = p.questoes.map((q, i) => [q, i]).filter(([q]) => q.tipo === "aberta");
  const blocoAberta = ([q, i]) => panel(`Questão ${i + 1}`, `${cab(q, i)}<div class="tile"><div class="lbl">Sua resposta</div><div style="white-space:pre-wrap">${esc(p.resp[i] || "(em branco)")}</div></div>
    <div class="tile" style="margin-top:8px"><div class="lbl">Gabarito</div><div style="white-space:pre-wrap">${esc(q.gabarito)}</div>${q.pontos.length ? `<ul class="small" style="margin:6px 0 0;padding-left:18px">${q.pontos.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}</div>
    ${corrige ? `<div class="sb-nota" role="radiogroup" aria-label="Nota da questão ${i + 1}">${[["0", "Errei"], ["0.5", "Metade"], ["1", "Acertei"]].map(([v, n]) => `<label><input type="radio" name="n${i}" value="${v}" required><span>${n}</span></label>`).join("")}</div>`
      : `<p class="${p.pontos[i] === 1 ? "ok" : p.pontos[i] ? "warn" : "bad"}" style="margin-bottom:0">${p.pontos[i] === 1 ? "Acertei" : p.pontos[i] ? "Metade" : "Errei"}</p>`}`);
  if (corrige) return `${header()}<div class="stack">${panel("Corrigir as abertas", `<p style="margin:0">Compare a sua resposta com o gabarito e seja justo: aqui o juiz é você.</p>`)}
    <form data-act="sbCorrigir" data-id="${id}" class="stack">${abertas.map(blocoAberta).join("")}<button class="btn primary block">Fechar a nota</button></form></div>`;
  return `${header()}<div class="stack">${panel("Resultado", `<p class="big glow num center" style="margin:0">${fmt(p.nota, 1)}</p><p class="center ${p.ok ? "ok" : "bad"}" style="margin-bottom:0">${p.ok ? "Aprovado" : "Reprovado"} · mínima ${fmt(p.minima, 1)} · ${fmtDate(p.d)}</p>`, p.ok ? "good" : "alert")}
    ${p.questoes.map((q, i) => q.tipo === "aberta" ? blocoAberta([q, i]) : panel(`Questão ${i + 1}`, `${cab(q, i)}<ul class="list small">${q.alternativas.map((a, k) => `<li class="${k === q.correta ? "ok" : String(p.resp[i]) === String(k) ? "bad" : "muted"}"><span>${k === q.correta ? "✔" : String(p.resp[i]) === String(k) ? "✕" : "·"}</span><span class="grow">${esc(a)}</span></li>`).join("")}</ul>
      ${q.explicacao ? `<p class="small muted" style="margin-bottom:0">${esc(q.explicacao)}</p>` : ""}`)).join("")}
    <a class="btn block" href="#/material/${id}">Voltar ao material</a></div>`;
};
views.prova.after = () => {
  const f = $("#sb-prova"); if (!f) return;
  const p = B.provaEmCurso(B.materialDe(f.dataset.id)); let t = null;
  f.addEventListener("input", () => { const d = Object.fromEntries(new FormData(f)); p.resp = Object.fromEntries(p.questoes.map((_, i) => [i, d[`q${i}`]]).filter(([, v]) => v !== undefined && v !== "")); clearTimeout(t); t = setTimeout(save, 400); });
};
actions.sbEntregar = async (d, form) => {
  const m = B.materialDe(form.dataset.id), p = B.provaEmCurso(m), resp = Object.fromEntries(p.questoes.map((_, i) => [i, d[`q${i}`]]).filter(([, v]) => v !== undefined && String(v).trim() !== ""));
  const vazias = p.questoes.length - Object.keys(resp).length;
  if (!await confirmBox("Entregar a prova", vazias ? `${vazias === 1 ? "1 questão está" : `${vazias} questões estão`} em branco. Depois de entregar, não dá para mudar.` : "Depois de entregar, não dá para mudar as respostas.", "Entregar")) return;
  const r = B.entregarProva(m, resp); refresh(); scrollTo(0, 0); if (r) resultado(m, r);
};
actions.sbCorrigir = (d, form) => {
  const m = B.materialDe(form.dataset.id), pts = {}; for (const [k, v] of Object.entries(d)) if (/^n\d+$/.test(k)) pts[k.slice(1)] = Number(v);
  resultado(m, B.fecharProva(m, pts));
};
async function resultado(m, p) {
  go(`prova/${m.id}:${p.id}`); refresh(); scrollTo(0, 0);
  await aviso(p.ok ? "Aprovado" : "Reprovado", `<p class="big glow num" style="margin:0">${fmt(p.nota, 1)}</p><p>${p.ok ? `<b>${esc(m.nome)}</b> está concluído.` : `A nota mínima é ${fmt(p.minima, 1)}. Revise e peça uma prova nova.`}</p>`);
  await festejarConclusao();
}
