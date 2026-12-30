// Telas do Portão (dungeon da semana) e do Impulso.
import { views, actions, refresh } from "../core.js";
import { S, save } from "../store.js";
import { esc, fmt, fmtDate, today, addDays, $ } from "../util.js";
import { header, panel, toast, confirmBox, aviso } from "../ui.js";
import { bauFx, falhaFx, celebrate } from "../fx.js";
import { keepScreenOn } from "../native.js";
import { arteItem } from "../arte-itens.js";
import { RAR, itemBase, slotNome } from "../premios.js";
import { K, poderEquipado, noExercito } from "../classes.js";
import { TIPOS, PENA, portaoAberto, entrarPortao, desistirPortao, concluirPortao, minutos, NOMEADOS, NOM, nomeados, marcarNomeado, entrarNomeado, concluirNomeado, kmGps, kmGpsDesde, gpsCumprido, temEscolha, desafioVersao, DIF, itemGuardado } from "../portoes.js";
import { agrupar, pedeEquip, EQUIP_NOME } from "../motor-dungeon.js";
import { emViagemDia } from "../game.js";
import { tempoTxt } from "../tempos.js";
import { audio, tone, soundOn } from "../fx.js";
import { gpsDungeonLigar, gpsDungeonLer, gpsDungeonPausar, gpsDungeonFim } from "./extras.js";
import { impulso, novoImpulso, vencerImpulso, IMPULSO } from "../recompensas.js";
import { checarConquistas } from "../conquistas.js";
import { linhaEv, mostrarTitulos, mostrarItem } from "./recompensas-ui.js";
import { botaoCompartilhar } from "../cartao.js";
import { registroSecao } from "./dungeons.js";

const relogio = s => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function historicoLista() {
  const lista = Object.values(S.portoes || {}).filter(p => ["vencido", "falhou", "expirou", "ignorado"].includes(p.status)).sort((a, b) => b.ws.localeCompare(a.ws)).slice(0, 8);
  if (!lista.length) return "";
  const st = { vencido: ["ok", "Vencido"], falhou: ["bad", "Falhou"], expirou: ["muted", "Fechou sem você"], ignorado: ["bad", "Ignorado"] };
  return panel("Dungeons anteriores", `<ul class="list small">${lista.map(p => `<li><span class="num muted">${fmtDate(p.abertoEm || p.ws, { day: "2-digit", month: "2-digit" })}</span>
    <span class="grow">${TIPOS[p.tipo].nome}${p.rank ? ` · rank ${p.rank}` : ""}</span><b class="${st[p.status][0]}">${st[p.status][1]}</b></li>`).join("")}</ul>`);
}

// ---- Portões nomeados (Inferno no rank A, Trono no S) ------------------------------------------
const unTxt = (v, un) => un === "s" ? `${fmt(v)} s` : `${fmt(v)}`;
function nomeadoPanel(k) {
  const N = NOMEADOS[k], g = nomeados()[k], it = itemBase(N.item), t = today();
  if (!g) return "";
  const chance = `Chance ${Math.min(g.usadas + 1, NOM.chances)} de ${NOM.chances} no rank ${g.fase}`;
  const desafio = d => `<p class="small" style="margin-bottom:4px"><b>Força e Fôlego</b> (cada prova em até 2 séries somadas; burpees e afundos em quantas quiser):</p>
    <ul class="list small">${d.itens.map((x, i) => `<li>${g.status === "ativo" ? `<input type="checkbox" data-chg="marcaNomeado" data-k="${k}" data-i="${i}" ${g.feitos?.[i] ? "checked" : ""} aria-label="${esc(x.nome)}">` : ""}
      <span class="grow">${esc(x.nome)}</span><b class="num">${unTxt(x.alvo, x.un)}</b></li>`).join("")}</ul>
    <p class="small" style="margin-bottom:4px"><b>Estrada</b> (rastreada pelo GPS do app, no mesmo dia):</p>
    <ul class="list small">${d.gps.map(x => { const feito = g.dia ? kmGps(g.dia, x.tipo) : 0;
      return `<li><span class="grow">${x.nome}</span><b class="num ${feito >= x.km ? "ok" : ""}">${g.status === "ativo" ? `${fmt(feito, 1)} / ` : ""}${x.km} km</b></li>`; }).join("")}</ul>`;
  const topo = `<p style="margin-top:0">Guarda <b style="color:${RAR[it.rar].cor}">${esc(it.nome)}</b> (Lendário). O resto é surpresa.</p>`;
  let corpo;
  if (g.status === "vencido") corpo = `<p class="ok" style="margin:0">Vencido em ${fmtDate(g.vencidoEm)}. ${esc(it.nome)} está no seu Salão dos Artefatos.</p>`;
  else if (g.status === "espera") corpo = `${topo}<p class="small muted" style="margin-bottom:0">${chance}. Ele abre sem aviso; quando abrir, você terá ${NOM.escolher} dias para escolher o dia.</p>`;
  else if (g.status === "esgotado") corpo = `<p class="small muted" style="margin:0">As ${NOM.chances} chances do rank ${g.fase} acabaram. ${g.fase === "S" ? `Ele volta em ${fmtDate(g.abreEm)}.` : "Ele volta no próximo rank."}</p>`;
  else if (g.status === "aberto" || g.status === "marcado") {
    const dias = []; for (let d = t; d <= g.prazo; d = addDays(d, 1)) dias.push(d);
    corpo = `${topo}<p class="small">${chance}. ${g.status === "marcado" ? `Marcado para <b>${fmtDate(g.dia)}</b>.` : `Escolha o dia até <b>${fmtDate(g.prazo)}</b>.`} São umas 4 horas ou mais: no dia, quem entra não deve a missão diária.</p>
      ${desafio(g.desafio)}
      <div class="field" style="margin-top:10px"><label for="nm-dia-${k}">Dia da Dungeon</label><select id="nm-dia-${k}" data-chg="marcarNomeado" data-k="${k}">
        ${g.status === "aberto" ? `<option value="">Escolher…</option>` : ""}${dias.map(d => `<option value="${d}" ${g.dia === d ? "selected" : ""}>${fmtDate(d)}</option>`).join("")}</select></div>
      ${g.status === "marcado" && g.dia === t ? `<button class="btn primary block" data-act="entrarNomeado" data-k="${k}">Entrar na ${N.nome}</button>` : ""}
      <p class="small muted" style="margin-bottom:0">Faça com água e comida por perto. Sentiu dor ou tontura, pare: a chance volta em algumas semanas.</p>`;
  } else corpo = `<p style="margin-top:0">Em andamento. Marque cada prova ao terminar e rastreie a corrida e a bike em <a href="#/extras">Atividades</a>, com o GPS do app.</p>
      ${desafio(g.desafio)}<button class="btn primary block" style="margin-top:10px" data-act="concluirNomeado" data-k="${k}">Concluir a ${N.nome}</button>
      <p class="small muted" style="margin-bottom:0">Vale até a meia-noite de hoje. Concluir sem tudo feito gasta a chance.</p>`;
  return panel(N.nome, corpo, "portao").replace('class="panel portao"', `class="panel portao" style="--pc:${N.cor}"`);
}
const nomeadosHtml = () => Object.keys(NOMEADOS).map(nomeadoPanel).join("");

actions.marcarNomeado = ({ k }, el) => { if (!el.value) return; if (marcarNomeado(k, el.value)) { save(); refresh(); toast(`Marcado para ${fmtDate(el.value)}.`); } };
actions.entrarNomeado = async ({ k }) => {
  if (!await confirmBox(`Entrar na ${NOMEADOS[k].nome}`, "Hoje você não deve a missão diária. A Dungeon vale até a meia-noite; deixar passar gasta a chance.", "Entrar")) return;
  if (entrarNomeado(k)) { save(); refresh(); }
};
actions.marcaNomeado = ({ k, i }, el) => { const g = nomeados()[k]; if (!g) return; (g.feitos ||= [])[i] = el.checked; save(); };
actions.concluirNomeado = async ({ k }) => {
  const N = NOMEADOS[k], g = nomeados()[k]; if (!g) return;
  const tudo = g.desafio.itens.every((_, i) => g.feitos?.[i]) && g.desafio.gps.every(x => kmGps(g.dia, x.tipo) >= x.km);
  if (!tudo && !await confirmBox("Concluir sem tudo feito?", "Falta prova ou quilômetro no GPS. Concluir assim gasta esta chance.", "Concluir assim mesmo")) return;
  const r = concluirNomeado(k); save(); refresh();
  if (!r) return;
  if (!r.venceu) return falhaFx(`A ${N.nome.toUpperCase()} VENCEU`, "A chance volta em algumas semanas");
  const it = itemBase(r.item);
  await celebrate(r.eventos);
  await mostrarItem(it);
  await aviso(`${N.nome} vencida`, `<ul class="list">${r.eventos.map(linhaEv).join("")}</ul><p>${esc(it.nome)} agora está no seu Salão dos Artefatos, e ${K().t.bando(5)} esperam ${noExercito()}.</p>
    ${botaoCompartilhar("portao", { nome: N.nome, cor: N.cor, rank: g.fase })}`);
  await mostrarTitulos(checarConquistas()); save(); refresh();
};

// Santo Graal equipado: mostra a peça que a Dungeon guarda (ela cair continua sendo sorte)
function graal(p) {
  const it = itemGuardado(p); if (!it) return "";
  save();
  return `<div class="row" style="gap:12px;margin:0 0 12px">${arteItem(it, { tam: 64 })}<div class="grow small"><span class="muted">${esc(poderEquipado("revelar").nome)}: aqui dentro existe</span><br><b style="color:${RAR[it.rar].cor}">${esc(it.nome)}</b> · ${slotNome(it.slot)}<br><span class="muted">Se ela vai cair, só vencendo.</span></div></div>`;
}
views.portao = () => {
  const p = portaoAberto();
  if (!p) return `${header()}<div class="stack">${nomeadosHtml()}${panel("Dungeons", `<p style="margin-top:0">Nenhuma Dungeon aberta agora.</p>
    <p class="small muted" style="margin-bottom:0">Uma Dungeon se abre em algum dia de cada semana, sem aviso, com exercícios da sua trilha, volume pelos seus máximos e tempo na medida.
    A maioria é opcional (só prêmio). A <b style="color:${TIPOS.vermelho.cor}">Red Dungeon</b> caça o seu ponto fraco e, depois de entrar, não tem volta.
    A <b style="color:${TIPOS.emergencia.cor}">Dungeon de Emergência</b> é rara, curta e obrigatória: ignorar ou falhar custa ${-PENA.emergencia.xp} XP e ${-PENA.emergencia.ouro} Ouro (sem Zona de Penalidade).</p>`)}${historicoLista()}${registroSecao()}</div>`;
  const T = TIPOS[p.tipo], estilo = `style="--pc:${T.cor}"`;
  if (p.status === "aberto") {
    const viagem = emViagemDia(), escolha = temEscolha(p), com = desafioVersao(p, "com"), sem = escolha ? p.desafioSem : null;
    const pede = d => d.equip.length ? d.equip.map(e => EQUIP_NOME[e] || e).join(", ") : "nada, só o seu corpo";
    const botao = (v, d, rot, prim) => `<button class="btn ${prim ? "primary" : ""} block" style="margin-top:8px" data-act="entrarPortao" data-v="${v}"><span class="pt-entra">${rot}<span>${pede(d)} · ${d.limite} min</span></span></button>`;
    return `${header()}<div class="stack">${nomeadosHtml()}${panel(`${T.nome} · rank ${p.rank}`, `<p style="margin-top:0">Aberta até <b>${fmtDate(p.fecha)}, à meia-noite</b>. O desafio só aparece quando você entra.</p>
      ${escolha ? "" : `<p class="small">Você vai precisar de: <b>${pede(com)}</b>. Tempo limite: <b>${com.limite} min</b> a partir da entrada.</p>`}
      <p class="small">Prêmios: <b>surpresa</b>. O Sistema só revela o que esta dungeon guarda quando você vencer.</p>${graal(p)}
      ${p.tipo === "vermelho" ? `<p class="small bad">Ela caça o seu ponto fraco. Depois de entrar, não tem volta: sair ou estourar o tempo conta como falha (${PENA.vermelho.xp} XP).</p>` : ""}
      ${p.tipo === "emergencia" ? `<p class="small warn">Obrigatória: ignorar até fechar, ou falhar, custa ${-PENA.emergencia.xp} XP e ${-PENA.emergencia.ouro} Ouro.${viagem ? " Você está no modo viagem: ela vem sem equipamento." : ""}</p>` : `<p class="small muted">Opcional: se não entrar, ela só fecha.</p>`}
      <p class="small muted">Entre já aquecido, com água por perto. Não conta como a missão do dia.</p>
      ${escolha ? (viagem ? botao("sem", sem, "Entrar sem equipamento", true) + botao("com", com, "Entrar com equipamento") : botao("com", com, "Entrar com equipamento", true) + botao("sem", sem, "Entrar sem equipamento"))
        : `<button class="btn primary block" data-act="entrarPortao" data-v="com">Entrar na Dungeon</button>`}`, "portao")}${registroSecao()}</div>`.replace('class="panel portao"', `class="panel portao" ${estilo}`);
  }
  const d = p.desafio;
  return `${header()}<div class="stack">${nomeadosHtml()}${panel(`${T.nome} · ${esc(d.titulo)}`, `<div class="timer num" id="pt-timer" style="color:${T.cor}">00:00</div>
    <p class="center small muted">Limite: ${d.limite} min${p.dif ? ` · dificuldade <b style="color:${DIF[p.dif].cor}">${DIF[p.dif].nome}</b>` : ""}${d.fraco ? ` · ponto fraco: <b class="bad">${esc(d.fraco)}</b>` : ""}</p>
    <p>${esc(d.desc)}</p>
    ${d.minuto ? `<div class="pt-min" id="pt-min" aria-live="off"><span class="lbl" id="pt-min-n">Prepare-se</span><b class="num" id="pt-min-s">1:00</b><span id="pt-min-t">${esc(d.minuto.tarefas[0])}</span></div>` : ""}
    ${d.descanso ? `<div class="pt-desc hidden" id="pt-desc">Descanso <b class="num" id="pt-desc-s"></b></div>` : ""}
    <ul class="list pt-lista">${agrupar(d.itens).map(g => grupoHtml(p, d, g)).join("")}
      ${(d.gps || []).map(g => { const feito = kmGpsDesde(g.tipo, p.inicio); return `<li><span class="grow"><b class="num">${fmt(g.km, 1)} km</b> de ${g.nome.toLowerCase()} pelo GPS <span class="small muted">(salva depois de entrar)</span></span>
        <b class="num ${feito >= g.km ? "ok" : ""}">${fmt(feito, 1)} / ${fmt(g.km, 1)}</b></li>`; }).join("")}</ul>
    ${d.gps?.length ? `<a class="btn block" href="#/extras" style="margin-top:8px">📍 Rastrear a corrida em Atividades</a>` : ""}
    <button class="btn primary block" data-act="concluirPortao" style="margin-top:10px">Concluir a Dungeon</button>
    <button class="btn ghost sm block" data-act="sairPortao" style="margin-top:8px">${p.tipo === "normal" ? "Sair (volta depois, do zero)" : "Desistir (conta como falha)"}</button>`, "portao")}</div>`
    .replace('class="panel portao"', `class="panel portao" ${estilo}`);
};

// ---- a lista do desafio: exercício, rodadas iguais juntas (um quadradinho por rodada ou série) e trechos de corrida --------
function grupoHtml(p, d, g) {
  const f = p.feitos || [], it = g.it, i = g.idx[0];
  if (it.corre) return trechoHtml(p, it, i);
  if (g.idx.length > 1) return `<li class="pt-grupo"><div>${it.serie ? `<b class="num">${it.alvo}</b> ` : g.rot === "Degrau" ? "" : `<span class="small muted">${g.idx.length} ${g.rot === "Volta" ? "voltas" : g.rot === "Escada" ? "escadas" : "rodadas"} de</span> `}${esc(g.txt)}</div>
    <div class="pt-chips">${g.idx.map((n, k) => `<label class="pt-chip ${f[n] ? "on" : ""}"><input type="checkbox" data-chg="marcaPortao" data-i="${n}" ${f[n] ? "checked" : ""} aria-label="${g.rot} ${k + 1}"><span>${g.rot === "Degrau" ? ["sobe", "desce"][k] : k + 1}</span></label>`).join("")}</div></li>`;
  return `<li><label class="row grow" style="margin:0;text-transform:none;letter-spacing:0;font-size:1rem;color:var(--text)">
      <input type="checkbox" data-chg="marcaPortao" data-i="${i}" ${f[i] ? "checked" : ""}>
      <span class="grow">${it.un === "rodada" ? esc(it.nome) : `<b class="num">${fmt(it.alvo)}${it.un === "s" ? " s" : ""}</b> ${esc(it.nome)}`}</span></label></li>`;
}
const seg = s => tempoTxt(s / 60);
function trechoHtml(p, it, i) {
  const f = p.feitos?.[i], t = p.tempos?.[i], agora = p.trecho?.i === i;
  const prox = !p.trecho && p.desafio.itens.findIndex((x, k) => x.corre && !p.feitos?.[k]) === i;
  return `<li class="pt-trecho ${agora ? "agora" : ""}"><div class="row between" style="gap:8px"><span class="grow">🏃 ${esc(it.nome)}${it.ate ? ` <span class="small muted">em até ${seg(it.ate)}</span>` : ""}</span>
      ${f ? `<b class="num ok">${t ? seg(t) : "feito"} ✔</b>` : t ? `<b class="num bad">${seg(t)} ✗</b>` : ""}</div>
    ${agora ? `<div class="bar" style="height:8px;margin:8px 0 4px"><i id="pt-tr-bar" style="width:0"></i></div>
      <div class="row between"><b class="num glow" id="pt-tr-m">0 m</b><b class="num" id="pt-tr-t">0:00</b></div>
      <p class="small muted" style="margin:2px 0 0" id="pt-tr-gps">aguardando GPS…</p>
      <div class="row" style="gap:8px;margin-top:8px"><button class="btn ghost sm grow" data-act="pararTrecho">Parar</button><button class="btn sm grow" data-act="trechoMao">Marcar à mão</button></div>`
    : prox ? `<button class="btn ${it.tiro ? "" : "primary"} sm block" style="margin-top:8px" data-act="correrTrecho" data-i="${i}">▶ ${t && !f ? "Refazer" : "Correr agora"}</button>` : ""}</li>`;
}
// Aviso de som e vibração: 1 = começa, 2 = troca, 3 = terminou
function sinal(n) {
  navigator.vibrate?.(n === 3 ? [120, 60, 120, 60, 300] : n === 2 ? [150, 60, 150] : [250]);
  const c = soundOn() && audio(); if (!c) return;
  (n === 3 ? [660, 880, 1175] : n === 2 ? [880, 880] : [990]).forEach((f, k) => tone(c, { f, t: k * .16, d: .22, v: .25 }));
}

// O endereço antigo do Registro (#/dungeons) abre Dungeons já nessa parte
views.dungeons = () => views.portao();
views.dungeons.after = mesma => { views.portao.after(); if (!mesma) document.getElementById("sec-registro")?.scrollIntoView(); };

let tick = null, ultimo = null, avisou = null;
const poe = (id, txt) => { const e = document.getElementById(id); if (e && e.textContent !== txt) e.textContent = txt; };
views.portao.after = () => {
  clearInterval(tick);
  const el = $("#pt-timer"), p = portaoAberto(); if (!el || !p?.inicio) return;
  if (p.desafio.minuto || p.trecho) keepScreenOn(true);
  const upd = () => {
    if (!el.isConnected || p.status !== "ativo") return clearInterval(tick);
    const s = minutos(p) * 60; el.textContent = relogio(s);
    el.classList.toggle("bad", s > p.desafio.limite * 60);
    if (p.desafio.minuto) minutoAgora(p.desafio.minuto, s);
    if (p.trecho && trechoAgora(p)) return;
    const caixa = $("#pt-desc"); if (!caixa) return;
    const resta = p.descansoAte ? Math.ceil((p.descansoAte - Date.now()) / 1000) : 0;
    caixa.classList.toggle("hidden", resta <= 0 || !!p.trecho);
    if (resta > 0) { poe("pt-desc-s", seg(resta)); avisou = p.descansoAte; } else if (p.descansoAte && avisou === p.descansoAte) { avisou = null; if (!p.trecho) sinal(1); }
  };
  upd(); tick = setInterval(upd, 500);
};
// A cada minuto: qual minuto é, o que fazer nele e quanto falta para o próximo
function minutoAgora(m, s) {
  const t = s - m.prep, k = Math.floor(t / m.seg), n = m.seg === 60 ? "Minuto" : "Rodada";
  if (t < 0) { poe("pt-min-n", "Prepare-se"); poe("pt-min-s", seg(Math.ceil(-t))); }
  else if (k >= m.n) { poe("pt-min-n", "Fim dos minutos"); poe("pt-min-s", "0:00"); poe("pt-min-t", "Marque o que fez e conclua a Dungeon."); }
  else { poe("pt-min-n", `${n} ${k + 1} de ${m.n}`); poe("pt-min-s", seg(Math.ceil(m.seg - t % m.seg))); poe("pt-min-t", m.tarefas[k % m.tarefas.length]); }
  const fase = t < 0 ? -1 : Math.min(k, m.n); if (ultimo !== null && fase !== ultimo && fase >= 0) sinal(fase === m.n ? 3 : 2); ultimo = fase;
}
// Trecho em andamento: o relógio só começa quando o GPS tem posição. Chegou à distância, marca o tempo sozinho.
function trechoAgora(p) {
  const g = gpsDungeonLer(), tr = p.trecho, it = p.desafio.itens[tr.i];
  if (!g) { poe("pt-tr-gps", "sem GPS: marque à mão"); return false; }
  if (!tr.ini) { if (!g.pronto) { poe("pt-tr-gps", g.txt); return false; } tr.ini = Date.now(); tr.base = g.dist; save(); sinal(1); }
  const m = Math.max(0, g.dist - tr.base), s = (Date.now() - tr.ini) / 1000, bar = $("#pt-tr-bar"); if (bar) bar.style.width = `${Math.min(100, m / it.alvo * 100)}%`;
  poe("pt-tr-m", `${fmt(m)} de ${fmt(it.alvo)} m`); poe("pt-tr-gps", g.txt); poe("pt-tr-t", it.ate ? `${seg(s)} de ${seg(it.ate)}` : seg(s));
  $("#pt-tr-t")?.classList.toggle("bad", !!it.ate && s > it.ate);
  if (m < it.alvo) return false;
  fimTrecho(p, s * it.alvo / m); // passou da distância com a tela apagada: o tempo é proporcional
  return true;
}
function fimTrecho(p, s, mao = false) {
  const i = p.trecho.i, it = p.desafio.itens[i], ok = !it.ate || s <= it.ate + .5;
  (p.tempos ||= {})[i] = Math.round(s * 10) / 10; (p.feitos ||= [])[i] = ok; if (mao) p.mao = (p.mao || 0) + 1;
  delete p.trecho; gpsDungeonPausar(); if (p.desafio.descanso) p.descansoAte = Date.now() + p.desafio.descanso * 1000;
  sinal(3); save(); refresh();
  if (!ok) toast(`${seg(s)}: passou do tempo de ${seg(it.ate)} e não contou. Descanse e refaça.`, 4500);
}
actions.correrTrecho = ({ i }) => {
  const p = portaoAberto(); if (!p || p.trecho || !p.desafio.itens[i]?.corre) return;
  if (!gpsDungeonLigar(p.ws)) { save(); return refresh(); }
  p.trecho = { i: +i }; delete p.descansoAte; save(); refresh();
};
actions.pararTrecho = () => { const p = portaoAberto(); if (!p?.trecho) return; delete p.trecho; gpsDungeonPausar(); save(); refresh(); };
actions.trechoMao = async () => {
  const p = portaoAberto(); if (!p?.trecho) return;
  const it = p.desafio.itens[p.trecho.i], s = p.trecho.ini ? (Date.now() - p.trecho.ini) / 1000 : 0;
  if (!await confirmBox("Marcar à mão", `Use só se o GPS falhou, ou em pista e esteira. ${it.nome}: você completou a distância${it.ate ? ` em até ${seg(it.ate)}` : ""}?`, "Completei")) return;
  if (p.trecho) fimTrecho(p, it.ate ? Math.min(it.ate, s || it.ate) : s, true);
};

actions.entrarPortao = async ({ v = "com" }) => {
  const p = portaoAberto(); if (!p) return;
  const d = desafioVersao(p, v), lim = d.limite, onde = p.desafioSem ? (pedeEquip(d) ? " Versão com equipamento." : " Versão sem equipamento.") : "";
  if (p.tipo !== "normal" && !await confirmBox(`Entrar: ${TIPOS[p.tipo].nome}`, (p.tipo === "vermelho"
    ? `Depois de entrar não tem volta. Você terá ${lim} min. Falhar custa ${-PENA.vermelho.xp} XP.`
    : `Você terá ${lim} min. Falhar custa ${-PENA.emergencia.xp} XP e ${-PENA.emergencia.ouro} Ouro.`) + onde, "Entrar")) { save(); return; }
  ultimo = null; entrarPortao(v); save(); refresh(); scrollTo(0, 0);
};
actions.marcaPortao = ({ i }, el) => {
  const p = portaoAberto(); if (!p) return;
  (p.feitos ||= [])[i] = el.checked; el.closest(".pt-chip")?.classList.toggle("on", el.checked);
  if (p.desafio.descanso && el.checked && p.desafio.itens[i].serie) p.descansoAte = Date.now() + p.desafio.descanso * 1000;
  save();
};
actions.sairPortao = async () => {
  const p = portaoAberto(); if (!p) return;
  if (p.tipo !== "normal" ? !await confirmBox("Desistir da Dungeon", "Conta como falha.", "Desistir")
    : (p.feitos || []).some(Boolean) && !await confirmBox("Sair da Dungeon", "O que você marcou se perde: da próxima vez ela recomeça do zero.", "Sair")) return;
  gpsDungeonFim(); keepScreenOn(false);
  const r = desistirPortao(); save(); refresh();
  if (r && !r.voltou) await resultado(r, p);
};
actions.concluirPortao = async () => {
  const p = portaoAberto(); if (!p) return;
  const todos = p.desafio.itens.every((_, i) => p.feitos?.[i]), gps = gpsCumprido(p);
  if ((!todos || !gps) && !await confirmBox("Concluir sem tudo feito?", gps ? "A Dungeon só é vencida com todos os itens feitos dentro do tempo." : "Ainda faltam quilômetros da corrida pelo GPS. Concluir assim conta como falha.", "Concluir assim mesmo")) return;
  const ev = gpsDungeonFim(); keepScreenOn(false); // a corrida vira atividade antes, para não contar duas vezes nas calorias
  const r = concluirPortao(todos); save(); refresh();
  if (r) { r.eventos.push(...ev); await resultado(r, p); }
};

async function resultado(r, p) {
  const T = TIPOS[p.tipo];
  if (!r.venceu) {
    await falhaFx(r.porTempo ? "O TEMPO ACABOU" : "A DUNGEON VENCEU", r.faltouGps ? "Faltaram quilômetros da corrida pelo GPS" : `${T.nome} · ${p.minutos ?? "—"} min`);
    if (r.eventos.length) await aviso("A Dungeon falhou", `<ul class="list">${r.eventos.map(linhaEv).join("")}</ul>`);
    return refresh();
  }
  await celebrate(r.eventos);
  if (r.item) await mostrarItem(r.item);
  for (const it of r.atraso?.itens || []) await mostrarItem(it);
  if (r.bau) await bauFx(r.bau.raridade, RAR[r.bau.raridade].nome, RAR[r.bau.raridade].cor, r.bau.premios);
  await aviso(`${T.nome} vencida`, `<p>Em <b>${p.minutos} min</b> (limite ${p.desafio.limite}).</p>
    <ul class="list">${r.eventos.filter(e => e.xp || e.hp).map(linhaEv).join("")}
      <li><span class="grow" style="text-align:left">${noExercito().replace("n", "N")}: ${r.corpo.qtd ? K().t.bando(r.corpo.qtd) : K().t.pistaGrau[r.corpo.grau]}${r.esquadrao ? ` e ${K().t.bando(r.esquadrao.qtd)}` : ""}</span></li>
      ${r.item ? `<li><span class="grow" style="text-align:left">Artefato: <b style="color:${RAR[r.item.rar].cor}">${esc(r.item.nome)}</b>${r.bau ? "" : " (só a joia desta vez)"}</span></li>` : ""}
      ${(r.atraso?.itens || []).map(i => `<li><span class="grow" style="text-align:left">Prêmio atrasado do rank ${i.rank}: <b style="color:${RAR[i.rar].cor}">${esc(i.nome)}</b></span></li>`).join("")}
      ${r.atraso?.corpos.length ? `<li><span class="grow" style="text-align:left">Prêmios atrasados dos ranks pulados: ${r.atraso.corpos.map(c => c.qtd ? K().t.bando(c.qtd) : K().t.pistaGrau[c.grau]).join(", ")}</span></li>` : ""}</ul>
    ${botaoCompartilhar("portao", { nome: T.nome, cor: T.cor, rank: p.rank, tempo: p.minutos })}`);
  await mostrarTitulos(checarConquistas()); save();
  refresh();
}

// ---- Impulso ---------------------------------------------------------------------------------
views.impulso = () => {
  const im = impulso(), a = im.atual, hoje = im.dias?.[today()] || 0;
  const xp = IMPULSO.xp;
  return `${header()}<div class="stack">${panel("Impulso", a ? `<p class="small muted" style="margin-top:0">[ MISSÃO DE EMERGÊNCIA DO SISTEMA ]</p>
      <p class="mid glow center">${esc(a.txt)}</p>
      <div class="timer num" id="im-timer">00:00</div>
      <p class="center small muted">Faça agora. O botão libera em ${a.seg >= 60 ? Math.round(a.seg / 60) + " min" : a.seg + " s"}.</p>
      <button class="btn primary block" id="im-ok" data-act="vencerImpulso" disabled>Venci o impulso</button>
      ${a.trocou ? "" : `<button class="btn ghost sm block" style="margin-top:8px" data-act="trocarImpulso">Trocar o desafio (1 vez)</button>`}`
    : `<p style="margin-top:0">Bateu a vontade de algo que você quer largar? Aperte o botão: o Sistema te dá na hora um desafio curto. A vontade vira treino.</p>
      <button class="btn primary block" data-act="gerarImpulso">⚡ Vencer um impulso agora</button>
      <a class="btn ghost block" style="margin-top:8px" href="#/diario">📓 Ou escreva no diário o que está sentindo</a>`)}
    ${panel("Impulsos vencidos", `<div class="grid2"><div class="tile"><div class="lbl">Total</div><div class="val num glow">${fmt(im.total || 0)}</div></div>
      <div class="tile"><div class="lbl">Hoje</div><div class="val num">${hoje}</div></div></div>
      <p class="small muted" style="margin-bottom:0">Os ${IMPULSO.xpPorDia} primeiros do dia valem +${xp} XP; todos contam no total e para os títulos.</p>`)}</div>`;
};
let tickIm = null;
views.impulso.after = () => {
  clearInterval(tickIm);
  const el = $("#im-timer"), a = impulso().atual; if (!el || !a) return;
  const upd = () => {
    if (!el.isConnected) return clearInterval(tickIm);
    const s = (Date.now() - a.inicio) / 1000; el.textContent = relogio(s);
    const b = $("#im-ok"); if (b) b.disabled = s < a.seg;
  };
  upd(); tickIm = setInterval(upd, 1000);
};
actions.gerarImpulso = () => { novoImpulso(); refresh(); };
actions.trocarImpulso = () => { novoImpulso(true); refresh(); };
actions.vencerImpulso = async () => {
  const r = vencerImpulso(); if (!r) return toast("Termine o desafio primeiro.");
  refresh();
  await celebrate(r.ev);
  toast(r.ev.length ? `Impulso vencido! +${r.ev[0].xp} XP · total ${r.total}` : `Impulso vencido! Total: ${r.total}`, 3500);
  await mostrarTitulos(r.titulos); save();
};
