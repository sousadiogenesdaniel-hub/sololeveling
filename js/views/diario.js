// Diário: escrita livre, por data. Fica só no celular, protegido por um PIN e criptografado: o texto é guardado
// cifrado (AES-GCM, com a chave tirada do PIN por PBKDF2), então nem o backup nem quem abrir os dados do app lê o que
// está escrito sem o PIN. Sem o PIN, não há como recuperar: nem o app, nem ninguém. Não dá XP: é um lugar fora do jogo.
// O toque de recolher (app Android 2.3) oferece "Escrever em vez de abrir", que abre direto aqui.
import { views, actions, refresh } from "../core.js";
import { S, save } from "../store.js";
import { today, esc, fmtDate, fmtTime, uid, $ } from "../util.js";
import { header, panel, toast, modal, closeModal, confirmBox } from "../ui.js";
import { isRestDay } from "../game.js";

const ITER = 250000, CHECK = "o-sistema-diario", TRANCA_MS = 3 * 60 * 1000;
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = buf => { const u = new Uint8Array(buf); let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const deB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function derivar(pin, salt) {
  const base = await crypto.subtle.importKey("raw", enc.encode(pin), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt: deB64(salt), iterations: ITER, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
async function cifrar(chave, texto) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return { iv: b64(iv), ct: b64(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, chave, enc.encode(texto))) };
}
const decifrar = async (chave, { iv, ct }) => dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: deB64(iv) }, chave, deB64(ct)));

// Em memória, só enquanto aberto: a chave, os textos já decifrados e o rascunho (nada disso vai para o disco)
let chave = null, textos = new Map(), rascunho = "", ultimoUso = 0, busca = "";
const diario = () => S.diario || null;
const trancar = () => { chave = null; textos = new Map(); busca = ""; };
const aberto = () => { if (chave && Date.now() - ultimoUso > TRANCA_MS) trancar(); return !!chave; };
const pinOk = p => /^\d{4,8}$/.test(p || "");

// O dia em volta da entrada: missão, impulsos vencidos e sono (da Condição)
function contexto(d) {
  const r = S.days[d] || {}, falta = (S.debts || []).some(x => x.date === d) || !!S.recomeco?.faltas.includes(d), imp = S.impulso?.dias?.[d] || 0, sono = r.cond?.sono;
  const tags = [r.workout?.done ? `<span class="ok">✔ missão</span>` : falta ? `<span class="bad">✗ falta</span>` : isRestDay(d) ? "descanso" : "",
    imp ? `⚡ ${imp} impulso${imp > 1 ? "s" : ""} vencido${imp > 1 ? "s" : ""}` : "", sono != null ? `😴 ${String(sono).replace(".", ",")} h` : ""].filter(Boolean);
  return tags.length ? `<div class="small muted">${tags.join(" · ")}</div>` : "";
}

views.diario = () => {
  const D = diario();
  if (!D) return `${header()}<div class="stack">${panel("Diário", `<p style="margin-top:0">Um lugar para escrever o que quiser: desabafo, o seu dia, a sua vida. Fica registrado por data, só no seu celular, e não dá XP: aqui não se joga.</p>
      <p class="small">Ele fica protegido por um PIN e guardado embaralhado (criptografado). O backup leva o diário assim, embaralhado.</p>
      <p class="small warn"><b>Sem o PIN, não há como recuperar o diário</b>: nem o app, nem ninguém. Escolha um que você não vá esquecer.</p>
      <form data-act="diarioCriarPin" class="stack" style="gap:8px">
        <div class="field"><label for="dp1">PIN (4 a 8 números)</label><input id="dp1" name="pin" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8" required></div>
        <div class="field"><label for="dp2">Repita o PIN</label><input id="dp2" name="pin2" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8" required></div>
        <button class="btn primary block">Criar o diário</button></form>`)}</div>`;
  if (!aberto()) return `${header()}<div class="stack">${panel("Diário", `<p style="margin-top:0" class="center">🔒 ${D.entradas.length} entrada${D.entradas.length === 1 ? "" : "s"}</p>
      <form data-act="diarioAbrir" class="stack" style="gap:8px">
        <div class="field"><label for="dpa">PIN</label><input id="dpa" name="pin" type="password" inputmode="numeric" autocomplete="current-password" maxlength="8" required autofocus></div>
        <button class="btn primary block">Abrir</button></form>
      <details class="small muted" style="margin-top:12px"><summary>Esqueci o PIN</summary>
        <p>Sem o PIN, o que está escrito não pode ser lido por ninguém. Dá só para apagar o diário inteiro e começar de novo.</p>
        <button class="btn danger sm" data-act="diarioApagarTudo">Apagar o diário</button></details>`)}</div>`;
  ultimoUso = Date.now();
  const lista = D.entradas.filter(e => !busca || (textos.get(e.id) || "").toLowerCase().includes(busca.toLowerCase()))
    .sort((a, b) => b.d.localeCompare(a.d) || b.t - a.t);
  const dias = [...new Set(lista.map(e => e.d))];
  const html = dias.map(d => `<div class="di-dia"><div class="row between"><b>${fmtDate(d, { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" })}</b></div>${contexto(d)}
    ${lista.filter(e => e.d === d).map(e => `<div class="di-entrada"><div class="row between small muted"><span>${fmtTime(e.t)}${e.editado ? " · editado" : ""}</span>
      <span><button class="btn sm ghost" data-act="diarioEditar" data-id="${e.id}" aria-label="Editar">✎</button> <button class="btn sm ghost" data-act="diarioApagar" data-id="${e.id}" aria-label="Apagar">🗑</button></span></div>
      <p class="di-texto">${esc(textos.get(e.id) || "")}</p></div>`).join("")}</div>`).join("");
  return `${header()}<div class="stack">
    ${panel("Escrever", `<form data-act="diarioSalvar" class="stack" style="gap:8px">
        <textarea id="di-novo" name="texto" rows="7" placeholder="O que está na sua cabeça hoje?">${esc(rascunho)}</textarea>
        <div class="row" style="gap:8px"><input type="date" name="data" value="${today()}" max="${today()}" aria-label="Data" style="max-width:170px">
          <button class="btn primary grow">Guardar</button></div></form>
      <p class="small muted" style="margin-bottom:0">Fica só no celular, embaralhado. Nada daqui vale XP.</p>`, "", `<button class="btn sm ghost" data-act="diarioTrancar">🔒 Trancar</button>`)}
    ${D.entradas.length ? panel("Entradas", `<input id="di-busca" type="search" placeholder="Procurar no diário" value="${esc(busca)}" style="margin-bottom:10px">
      ${html || `<p class="muted small" style="margin:0">Nada com essa palavra.</p>`}`, "", `<span class="chip">${D.entradas.length}</span>`) : ""}
    ${panel("PIN", `<button class="btn ghost sm block" data-act="diarioTrocarPin">Trocar o PIN</button>`)}</div>`;
};
views.diario.after = () => {
  const t = $("#di-novo"); if (t) t.oninput = () => { rascunho = t.value; ultimoUso = Date.now(); };
  const b = $("#di-busca"); if (b) b.oninput = () => { busca = b.value; ultimoUso = Date.now(); clearTimeout(b._t); b._t = setTimeout(() => { refresh(); const n = $("#di-busca"); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 300); };
};

async function abrirCom(pin) {
  const D = diario(), k = await derivar(pin, D.salt);
  try { if (await decifrar(k, D.check) !== CHECK) return false; } catch { return false; }
  chave = k; textos = new Map();
  for (const e of D.entradas) { try { textos.set(e.id, await decifrar(k, e)); } catch { textos.set(e.id, "(não foi possível ler esta entrada)"); } }
  ultimoUso = Date.now();
  return true;
}

actions.diarioCriarPin = async ({ pin, pin2 }) => {
  if (!pinOk(pin)) return toast("O PIN tem que ter de 4 a 8 números.");
  if (pin !== pin2) return toast("Os dois PINs não são iguais.");
  const salt = b64(crypto.getRandomValues(new Uint8Array(16))), k = await derivar(pin, salt);
  S.diario = { v: 1, salt, check: await cifrar(k, CHECK), entradas: [] };
  chave = k; textos = new Map(); ultimoUso = Date.now();
  save(); refresh(); toast("Diário criado. Não esqueça o PIN.", 4000);
};
actions.diarioAbrir = async ({ pin }) => {
  toast("Abrindo…", 1500);
  if (!await abrirCom(pin)) return toast("PIN errado.");
  refresh();
};
actions.diarioTrancar = () => { trancar(); refresh(); };
actions.diarioSalvar = async ({ texto, data }) => {
  if (!aberto()) return refresh();
  const t = (texto || "").trim(); if (!t) return toast("Escreva alguma coisa antes de guardar.");
  const e = { id: uid(), d: data && data <= today() ? data : today(), t: Date.now(), ...await cifrar(chave, t) };
  S.diario.entradas.push(e); textos.set(e.id, t); rascunho = "";
  save(); refresh(); toast("Guardado.");
};
actions.diarioEditar = ({ id }) => {
  if (!aberto()) return refresh();
  const e = S.diario.entradas.find(x => x.id === id); if (!e) return;
  const o = modal(`<div class="ptitle"><h2>Editar</h2><button class="btn sm ghost" data-close aria-label="Fechar">✕</button></div>
    <p class="small muted" style="margin-top:0">${fmtDate(e.d)} · ${fmtTime(e.t)}</p>
    <textarea id="di-ed" rows="10">${esc(textos.get(id) || "")}</textarea>
    <button class="btn primary block" style="margin-top:10px" id="di-ed-ok">Guardar</button>`);
  $("#di-ed-ok", o).onclick = async () => {
    const t = $("#di-ed", o).value.trim(); if (!t) return toast("Para apagar, use a lixeira.");
    Object.assign(e, await cifrar(chave, t), { editado: Date.now() }); textos.set(id, t);
    save(); closeModal(); refresh(); toast("Guardado.");
  };
};
actions.diarioApagar = async ({ id }) => {
  if (!await confirmBox("Apagar a entrada", "Ela some do diário e do próximo backup. Não dá para desfazer.", "Apagar")) return;
  S.diario.entradas = S.diario.entradas.filter(x => x.id !== id); textos.delete(id);
  save(); refresh();
};
actions.diarioApagarTudo = async () => {
  if (!await confirmBox("Apagar o diário inteiro", `As ${diario().entradas.length} entradas somem para sempre. Depois você cria um PIN novo.`, "Apagar tudo")) return;
  delete S.diario; trancar(); rascunho = ""; save(); refresh();
};
actions.diarioTrocarPin = () => {
  if (!aberto()) return refresh();
  const o = modal(`<div class="ptitle"><h2>Trocar o PIN</h2><button class="btn sm ghost" data-close aria-label="Fechar">✕</button></div>
    <div class="field"><label for="tp1">PIN novo (4 a 8 números)</label><input id="tp1" type="password" inputmode="numeric" maxlength="8"></div>
    <div class="field"><label for="tp2">Repita o PIN novo</label><input id="tp2" type="password" inputmode="numeric" maxlength="8"></div>
    <button class="btn primary block" id="tp-ok">Trocar</button>`);
  $("#tp-ok", o).onclick = async () => {
    const p1 = $("#tp1", o).value, p2 = $("#tp2", o).value;
    if (!pinOk(p1)) return toast("O PIN tem que ter de 4 a 8 números.");
    if (p1 !== p2) return toast("Os dois PINs não são iguais.");
    const salt = b64(crypto.getRandomValues(new Uint8Array(16))), k = await derivar(p1, salt);
    const entradas = [];
    for (const e of S.diario.entradas) entradas.push({ ...e, ...await cifrar(k, textos.get(e.id) || "") });
    S.diario = { ...S.diario, salt, check: await cifrar(k, CHECK), entradas };
    chave = k; save(); closeModal(); refresh(); toast("PIN trocado.");
  };
};
