// Bloqueio de apps (só no app Android) e página de download do app Android (no navegador)
import { views, actions, refresh } from "../core.js";
import { S, save } from "../store.js";
import { esc, fmtTime, fmtDate, fmtShort, iso, today, addDays, parseDay, WEEKDAYS } from "../util.js";
import { header, panel, toast, confirmBox, sysMessage } from "../ui.js";
import { inPenalty, grant, emViagemDia } from "../game.js";
import { nativo, nativeStatus, syncNative, ultimoSync, atualizacao } from "../native.js";
import { PASSE, HORAS, agendarPasse, cancelarPasse, noitesDisponiveis, passesVisiveis, primeiroInicio } from "../passe.js";

export const EMERG = { xp: 100, ouro: 100, min: 15, espera: 10 };
// Versão do app Android com a emergência nova (espera de 10 min, 1 por dia) e a lista ampliada de apps
const appNovo = () => typeof nativo?.emergencyRequest === "function";
const versaoAtual = st => parseFloat(st.version) >= 1.2; // lista fixa + Spotify
const APK = "download/o-sistema.apk";

const quando = t => `${fmtDate(iso(new Date(t)), { day: "2-digit", month: "2-digit" })} ${fmtTime(t)}`;

function instalar() {
  return `${header()}<div class="stack">
    ${panel("App Android", `<p style="margin-top:0">O app Android é o mesmo Sistema, com quatro coisas a mais:</p>
      <ul><li><b>Zona de Penalidade fora do app:</b> WhatsApp e Gmail ficam bloqueados enquanto houver penalidade. Bancos e telefone continuam liberados.</li>
      <li><b>Caminhada, corrida e bike com a tela bloqueada:</b> o rastreamento por GPS continua com o celular no bolso.</li>
      <li><b>Lembrete</b> à noite quando a missão do dia ainda não foi feita.</li>
      <li>Seus dados ficam a salvo de "limpar dados do navegador".</li></ul>
      <a class="btn primary block" href="${APK}" download>Baixar o app Android</a>
      <p class="small muted">Tamanho: menos de 1 MB. Não é da Play Store: o Android vai pedir para permitir instalar apps desta fonte. Permita só para o navegador, instale e depois pode desligar de novo.</p>`)}
    ${panel("Antes de instalar: leve seus dados", `<ol class="small" style="padding-left:18px;margin:0">
      <li>Aqui no navegador: <b>Perfil → Baixar backup</b>.</li>
      <li>No app Android: <b>Perfil → Restaurar</b> e escolha o arquivo baixado.</li></ol>
      <p class="small muted" style="margin-bottom:0">O app Android guarda os dados separado do navegador. As fotos não vão no backup: use <b>Perfil → Baixar fotos</b> e, no app, <b>Restaurar fotos</b>.</p>`)}
    ${panel("O que o app pode e não pode fazer", `<ul class="small" style="padding-left:18px;margin:0">
      <li><b>Acesso ao uso:</b> sabe <i>qual</i> app está aberto, para cobrir WhatsApp e Gmail. Não vê o conteúdo de nenhum app.</li>
      <li><b>Sobrepor a outros apps:</b> desenha a tela da Zona de Penalidade por cima dos apps bloqueados. Nunca por cima de banco.</li>
      <li><b>Localização:</b> só no ponto e enquanto você rastreia uma atividade (com a notificação "Rastreando" aberta). Não guarda o trajeto, só a distância.</li>
      <li><b>Não pede:</b> Acessibilidade (ler a tela), acesso a notificações, SMS, contatos ou microfone.</li>
      <li>Nada é enviado para servidor nenhum: não existe servidor.</li></ul>`)}</div>`;
}

const perm = (ok, nome, desc, which, obrigatoria) => `<li>
  <span style="font-size:1.2rem">${ok ? "✅" : obrigatoria ? "⛔" : "⚠️"}</span>
  <span class="grow"><b>${nome}</b><br><span class="small muted">${desc}</span></span>
  ${ok ? "" : `<button class="btn sm ${obrigatoria ? "primary" : ""}" data-act="nativeSettings" data-which="${which}">Permitir</button>`}</li>`;

function emergenciaPanel(st) {
  const now = Date.now();
  if (!appNovo()) return panel("Emergência", `<p style="margin-top:0" class="warn">A emergência mudou: agora tem espera de ${EMERG.espera} min antes de liberar e vale 1 vez por dia. Para usar, instale a versão 1.1 do app Android.</p>
    <a class="btn block" href="download/o-sistema.apk">Baixar a versão 1.1</a>`);
  if (st.unlockFrom > now) return panel("Emergência", `<p style="margin-top:0">Os apps serão liberados em</p>
    <div class="timer num warn" id="emerg-timer" data-ate="${st.unlockFrom}">--:--</div>
    <p class="small muted center">às ${fmtTime(st.unlockFrom)}, por ${EMERG.min} minutos. Mudou de ideia? Desistindo agora, o XP e o Ouro voltam.</p>
    <button class="btn block" data-act="nativeEmergencyCancel">Desistir</button>`, "alert");
  if (st.unlockUntil > now) return panel("Emergência", `<p class="mid warn" style="margin-top:0">Apps liberados até ${fmtTime(st.unlockUntil)}</p>
    <p class="small muted" style="margin-bottom:0">Depois disso o bloqueio volta sozinho.</p>`);
  return panel("Emergência", `<p style="margin-top:0">Para uma emergência de verdade. Depois de pedir, há uma <b>espera de ${EMERG.espera} minutos</b> e então os apps ficam liberados por <b>${EMERG.min} minutos</b>.
    Custa <b class="bad">−${EMERG.xp} XP e −${EMERG.ouro} Ouro</b> (devolvidos se você desistir durante a espera). <b>${st.emergencyLeft ? "1 por dia" : "Já usada hoje"}</b>.</p>
    <button class="btn danger block" data-act="nativeEmergency" ${st.emergencyLeft && st.blockingNow ? "" : "disabled"}>Pedir liberação</button>`);
}

function painel(st) {
  const cfg = S.nativeCfg || {}, pen = inPenalty();
  const faltando = !st.usageAccess || !st.overlay;
  const situacao = !st.blockingEnabled ? `<p class="mid warn">Bloqueio desligado</p>`
    : faltando ? `<p class="mid bad">Bloqueio sem permissão</p><p class="small">Sem as permissões obrigatórias, o bloqueio não funciona.</p>`
    : (st.unlockFrom || 0) <= Date.now() && st.unlockUntil > Date.now() ? `<p class="mid warn">Desbloqueio de emergência até ${fmtTime(st.unlockUntil)}</p>`
    : st.blockingNow ? `<p class="mid bad">Apps bloqueados agora</p><p class="small muted">Zona de Penalidade ativa.</p>`
    : `<p class="mid ok">Armado</p><p class="small muted">Se você faltar à missão, os apps são bloqueados na hora em que você abrir O Sistema ou, sem abrir, às <b>07:05 do dia seguinte</b> (logo depois do modo dormir). Fora da penalidade, nada fica rodando.</p>`;
  // mostra os apps instalados; os outros da lista aparecem num resumo (são bloqueados se você instalar)
  const apps = (st.apps || []).filter(a => a.instalado);
  const outros = [...new Set((st.apps || []).filter(a => !a.instalado && a.bloqueado).map(a => a.nome))];
  const desligar = !st.blockingEnabled
    ? `<button class="btn block" data-act="nativeEnable">Ligar o bloqueio de novo</button>`
    : st.disableAt ? `<p class="small warn">O bloqueio desliga em <b>${fmtDate(iso(new Date(st.disableAt)))} às ${fmtTime(st.disableAt)}</b>.</p>
        <button class="btn block" data-act="nativeCancelDisable">Cancelar o pedido</button>`
    : `<button class="btn ghost block" data-act="nativeRequestDisable">Pedir para desligar o bloqueio</button>
       <p class="small muted" style="margin-bottom:0">Desligar só vale 24 horas depois do pedido e fica no Registro do Sistema. É de propósito: protege você do você sem motivação.</p>`;
  return `${header()}<div class="stack">
    ${panel("Bloqueio de apps", situacao, st.blockingNow ? "alert" : "")}
    ${panel("Permissões", `<ul class="list">
      ${perm(st.usageAccess, "Acesso ao uso", "Saber qual app está aberto (nunca o conteúdo). Procure “O Sistema” na lista e ative.", "usage", true)}
      ${perm(st.overlay, "Sobrepor a outros apps", "Mostrar a tela da Zona de Penalidade por cima dos apps bloqueados.", "overlay", true)}
      ${perm(st.notifications, "Notificações", "Lembrete da missão e aviso da Zona de Penalidade.", "notifications", false)}
      ${perm(st.battery, "Sem restrição de bateria", "Recomendado: evita que o Android desligue o bloqueio e o toque de recolher de madrugada para economizar bateria.", "battery", false)}</ul>`)}
    ${panel("Apps bloqueados na Zona de Penalidade", `<ul class="list">${[...new Set(apps.map(a => a.nome))].map(n => `<li><span class="grow">${esc(n)}</span><span class="chip bad">🔒 Bloqueado</span></li>`).join("")}</ul>
      ${outros.length ? `<p class="small muted">Também bloqueados se você instalar: ${esc(outros.join(", "))}.</p>` : ""}
      ${versaoAtual(st) ? "" : `<p class="small warn">Spotify e a lista fixa precisam da versão 1.2 do app Android. <a href="download/o-sistema.apk">Baixar</a></p>`}
      <p class="small muted" style="margin-bottom:0">A lista é fixa de propósito: nenhum app pode ser tirado dela pelo O Sistema. Bancos, telefone e Ajustes nunca entram.</p>`)}
    ${st.blockingNow || st.unlockUntil > Date.now() ? emergenciaPanel(st) : ""}
    ${toquePanel(st)}
    ${passePanel(st)}
    ${panel("Lembrete da missão", `<p class="small muted" style="margin-top:0">Notificação se a missão do dia ainda não foi feita.</p>
      <select data-chg="nativeReminder" aria-label="Horário do lembrete">${[-1, 17, 18, 19, 20, 21, 22].map(h => `<option value="${h}" ${(cfg.lembreteHora ?? st.reminderHour) === h ? "selected" : ""}>${h < 0 ? "Desligado" : h + ":00"}</option>`).join("")}</select>`)}
    ${panel("Desligar", desligar)}
    ${panel("Diagnóstico", `<table class="t small">
      <tr><td>App Android</td><td>${esc(st.version || "?")}${atualizacao ? ` · disponível: <a href="${atualizacao.url}">${esc(atualizacao.nova)}</a>` : " (atualizado)"}</td></tr>
      <tr><td>Sistema</td><td>${esc((navigator.userAgent.match(/Android [\d.]+/) || ["?"])[0])}</td></tr>
      <tr><td>Penalidade enviada ao Android</td><td>${ultimoSync ? `${ultimoSync.penalty ? "sim" : "não"} (${ultimoSync.em}${ultimoSync.ok ? "" : ", ERRO: " + esc(ultimoSync.erro)})` : "ainda não enviada"}</td></tr>
      <tr><td>Android quer bloquear agora</td><td>${st.blockingNow ? "sim" : "não"}</td></tr>
      ${st.evalAt !== undefined ? `<tr><td>Última conferência</td><td>${st.evalAt ? `${fmtDate(iso(new Date(st.evalAt)), { day: "2-digit", month: "2-digit" })} ${fmtTime(st.evalAt)} · ${esc(st.evalResult)}` : "—"}</td></tr>
      ${st.errMsg ? `<tr><td>Último erro</td><td class="bad">${fmtTime(st.errAt)} · ${esc(st.errMsg)}</td></tr>` : ""}` : ""}
      <tr><td>Acesso ao uso / Sobrepor</td><td>${st.usageAccess ? "✔" : "✖"} / ${st.overlay ? "✔" : "✖"}</td></tr>
      <tr><td>Notificações / Bateria livre</td><td>${st.notifications ? "✔" : "✖"} / ${st.battery ? "✔" : "✖"}</td></tr>
      ${st.vigiaVivo !== undefined ? `<tr><td>Vigia (tela de bloqueio)</td><td>${st.vigiaVivo ? `<span class="ok">ligado</span> desde ${quando(st.vigiaDesde)}`
        : `desligado${st.vigiaFim ? ` desde ${quando(st.vigiaFim)}` : ""}${st.vigiaParou ? ` · ${esc(st.vigiaParou)}` : ""}`}</td></tr>` : ""}
      <tr><td>Bloqueio ligado</td><td>${st.blockingEnabled ? "sim" : "não"}${st.disableAt ? " (pedido de desligar)" : ""}</td></tr>
      <tr><td>Apps marcados</td><td>${esc((st.apps || []).filter(a => a.bloqueado).map(a => a.nome).join(", ") || "nenhum")}</td></tr></table>`)}
    <p class="small muted center">App Android ${esc(st.version || "")}</p></div>`;
}

// Toque de recolher: 20h às 8h, apps de vício custam Ouro e XP (app Android 1.8+)
function toquePanel(st) {
  const t = st.toque;
  if (!t) return panel("Toque de recolher", `<p class="small warn" style="margin:0">Das 20h às 8h, os apps de vício passam a custar Ouro e XP. Precisa do app Android 1.8. <a href="${APK}">Baixar</a></p>`);
  const precos = [0, 1, 2, 3].map(n => 20 * 2 ** n);
  const estado = !t.ligado ? `<p class="mid warn">Desligado</p>`
    : !t.janela ? `<p class="mid">Armado: começa às 20h</p>`
    : t.manhaLiberada ? `<p class="mid ok">Manhã liberada</p><p class="small muted">Volta às 20h.</p>`
    : !t.cobrindo ? `<p class="mid ok">Liberado até ${fmtTime(t.liberadoAte)}</p><p class="small muted">Pago: ${t.usos} vez${t.usos === 1 ? "" : "es"} nesta noite.</p>`
    : `<p class="mid glow">Ativo até as 8h</p><p class="small muted">Próxima liberação: <b>${t.preco} Ouro + ${t.preco} XP</b> por 15 min (${t.usos} já paga${t.usos === 1 ? "" : "s"} nesta noite).</p>`;
  const des = !t.ligado ? `<button class="btn block" data-act="toqueLigar">Ligar o toque de recolher</button>`
    : t.desligarEm ? `<p class="small warn">Desliga em ${fmtDate(iso(new Date(t.desligarEm)), { day: "2-digit", month: "2-digit" })} às ${fmtTime(t.desligarEm)}.</p><button class="btn block" data-act="toqueCancelarDesligar">Cancelar o pedido</button>`
    : `<button class="btn ghost block" data-act="toqueDesligar">Pedir para desligar</button>`;
  // depois das 5h: botão fixo para liberar a manhã (além da pergunta ao abrir o app, que aparece uma vez por dia)
  const manha = t.ligado && t.janela && !t.manhaLiberada && typeof nativo?.toqueLiberarManha === "function"
    ? (t.manha ? `<button class="btn primary block" style="margin-bottom:10px" data-act="toqueLiberarManha">☀ Liberar a manhã</button>`
      : `<p class="small muted">Depois das 5h, aparece aqui o botão para liberar a manhã.</p>`) : "";
  return panel("Toque de recolher", `${estado}${manha}
    <p class="small" style="margin-bottom:4px">Todo dia, das <b>20h às 8h</b>. Vale para os mesmos apps da Zona de Penalidade, Chrome incluído${st.chrome === false ? " (não instalado)" : ""}.</p>
    <p class="small muted">Preço por 15 min na mesma noite: ${precos.join(", ")}… Ouro e o mesmo em XP (até 640). Sem saldo, não libera. Na tela do bloqueio dá para vencer o impulso em vez de pagar. Depois das 5h, abrir O Sistema oferece liberar a manhã.</p>
    ${!st.usageAccess || !st.overlay ? `<p class="small bad">Sem as permissões acima, o toque de recolher não funciona.</p>` : ""}
    ${des}<p class="small muted" style="margin-bottom:0">Desligar só vale 24 horas depois do pedido.</p>`);
}

// Passe de viagem (app Android 2.6): agendado com 2 h de antecedência, libera só os apps de vídeo naquela noite
const nomeNoite = n => (n === today() && new Date().getHours() >= 20) || n === addDays(today(), -1) ? `Esta noite (${fmtShort(n)})`
  : n === today() ? `Hoje à noite (${fmtShort(n)})` : n === addDays(today(), 1) ? `Amanhã à noite (${fmtShort(n)})`
  : `${WEEKDAYS[parseDay(n).getDay()]} à noite (${fmtShort(n)})`;
function passePanel(st) {
  const t = st.toque;
  if (!t) return "";
  if (!Array.isArray(t.passes)) return panel("Passe de viagem", `<p class="small warn" style="margin:0">Libera ${PASSE.apps} numa noite de viagem. Precisa do app Android 2.6. <a href="${APK}">Baixar</a></p>`);
  const agora = Date.now(), noAndroid = new Set(t.passes.map(p => p.id));
  const itens = passesVisiveis().map(p => {
    const janela = `${fmtTime(p.de)} → ${fmtTime(p.ate)}`;
    const chip = p.status === "ok" ? `<span class="chip cd-ok">✔ viagem confirmada</span>`
      : p.status === "cobrado" ? `<span class="chip cd-bad">sem viagem: multa cobrada</span>`
      : !noAndroid.has(p.id) && p.ate > agora ? (agora - p.criado > 5000 ? `<span class="chip cd-bad">✖ o Android não aceitou</span>` : `<span class="chip cd-warn">enviando ao Android…</span>`)
      : agora >= p.de && agora < p.ate ? `<span class="chip cd-ok">valendo até ${fmtTime(p.ate)}</span>`
      : agora >= p.ate ? `<span class="chip cd-warn">aguardando o modo viagem</span>`
      : `<span class="chip cd-ok">✔ confirmado no Android</span>`;
    const cancelar = p.status === "agendado" && agora < p.de ? `<button class="btn ghost" data-act="cancelarPasse" data-id="${esc(p.id)}">Cancelar</button>` : "";
    return `<li><span class="grow">Noite de ${fmtShort(p.noite)} · ${janela}<br>${chip}</span>${cancelar}</li>`;
  }).join("");
  const noites = noitesDisponiveis();
  const opt = (lista, sel) => lista.map(h => `<option ${h === sel ? "selected" : ""}>${h}</option>`).join("");
  const p0 = noites.length ? primeiroInicio(noites[0]) : null; // padrão: 22:00, ou o primeiro horário possível
  const deIni = p0 && HORAS.indexOf(p0) > HORAS.indexOf("22:00") ? p0 : "22:00";
  const form = noites.length ? `<form data-act="agendarPasse" class="stack" style="gap:8px">
      <select name="noite" aria-label="Noite do passe">${noites.map(n => `<option value="${n}">${nomeNoite(n)}</option>`).join("")}</select>
      <div class="row" style="gap:8px"><label class="grow small">Das <select name="de" aria-label="Início">${opt(HORAS.slice(0, -1), deIni)}</select></label>
      <label class="grow small">até <select name="ate" aria-label="Fim">${opt(HORAS.slice(1), "08:00")}</select></label></div>
      ${p0 && p0 !== "20:00" ? `<p class="small muted" style="margin:0">${esc(nomeNoite(noites[0]))}: início a partir das ${p0}.</p>` : ""}
      <button class="btn primary block">Agendar passe de viagem</button></form>`
    : `<p class="small muted">Nenhuma noite disponível agora (limite de ${PASSE.porMes} por mês).</p>`;
  return panel("Passe de viagem", `<p class="small" style="margin-top:0">Para viagem de madrugada: libera <b>só ${PASSE.apps}</b> durante a janela que você escolher (até ${PASSE.maxHoras} h, dentro das 20h às 8h). Os outros apps continuam no toque de recolher.</p>
    ${itens ? `<ul class="list">${itens}</ul>` : ""}${form}
    <p class="small muted" style="margin-bottom:0">Agende <b>pelo menos ${PASSE.antecedenciaH} h antes</b> do início: em cima da hora o Android recusa. Até ${PASSE.porMes} por mês. Na Zona de Penalidade ele <b>só vale com o modo viagem ligado</b>${t.passeZona ? "" : " e precisa do app Android 3.0"}. Ative o modo viagem (na Missão) entre a noite do passe e o dia seguinte ao fim; sem isso, o Sistema cobra ${PASSE.multaXp} XP e ${PASSE.multaOuro} Ouro.</p>`);
}
actions.agendarPasse = async ({ noite, de, ate }) => {
  const r = agendarPasse(noite, de, ate);
  if (r.erro) return toast(r.erro, 4000);
  grant(0, 0, `Agendou um passe de viagem (noite de ${fmtShort(noite)}, ${de} às ${ate})`);
  save(); syncNative(); refresh();
  toast(inPenalty() && !emViagemDia() ? "Passe agendado. Na Zona de Penalidade, ele só vale com o modo viagem ligado." : `Passe agendado: ${PASSE.apps} livres das ${de} às ${ate}.`, 5000);
};
actions.cancelarPasse = async ({ id }) => {
  if (!await confirmBox("Cancelar o passe", "O passe deixa de valer e não conta no limite do mês.", "Cancelar o passe")) return;
  if (!cancelarPasse(id)) return toast("O passe já começou: não dá mais para cancelar.");
  grant(0, 0, "Cancelou o passe de viagem");
  save(); syncNative(); refresh(); toast("Passe cancelado.");
};

actions.toqueDesligar = async () => {
  if (!await confirmBox("Desligar o toque de recolher", "O pedido só vale daqui a 24 horas. Até lá, continua valendo.", "Pedir")) return;
  nativo.toqueDesligar(); grant(0, 0, "Pediu para desligar o toque de recolher (vale em 24 h)"); save(); refresh();
};
actions.toqueCancelarDesligar = () => { nativo.toqueCancelarDesligar(); refresh(); toast("Pedido cancelado. O toque de recolher continua."); };
actions.toqueLiberarManha = async () => {
  if (!await confirmBox("Liberar a manhã", "Os apps ficam livres agora, sem custo. O toque de recolher volta às 20h.", "Liberar")) return;
  const ok = nativo.toqueLiberarManha();
  if (ok) { S.toqueManha = today(); save(); }
  refresh();
  toast(ok ? "Apps liberados. O toque de recolher volta às 20h." : "Não deu para liberar: só vale entre 5h e 8h.", 4000);
};
actions.toqueLigar = () => { nativo.toqueLigar(); refresh(); toast("Toque de recolher ligado."); };

views.bloqueio = () => {
  if (!nativo) return instalar();
  const st = nativeStatus();
  return st ? painel(st) : `${header()}<p class="muted">Não consegui ler o estado do bloqueio.</p>`;
};

actions.nativeSettings = ({ which }) => nativo?.openSettings(which);

actions.nativeReminder = (_, el) => {
  S.nativeCfg = { ...(S.nativeCfg || {}), lembreteHora: +el.value };
  save(); syncNative(); toast(+el.value < 0 ? "Lembrete desligado." : `Lembrete às ${el.value}:00.`);
};

actions.nativeEmergency = async () => {
  if (!appNovo()) return;
  if (!await confirmBox("Desbloqueio de emergência", `Os apps serão liberados daqui a ${EMERG.espera} minutos, por ${EMERG.min} minutos. Custa ${EMERG.xp} XP e ${EMERG.ouro} Ouro agora (devolvidos se você desistir na espera). Só 1 por dia, e a penalidade continua valendo.`, "Pedir")) return;
  const r = JSON.parse(nativo.emergencyRequest());
  if (!r.ok) return toast("A emergência de hoje já foi usada.");
  grant(-EMERG.xp, -EMERG.ouro, `Pediu desbloqueio de emergência (libera às ${fmtTime(r.de)})`);
  S.emergenciaCobrada = { de: r.de }; // para devolver se desistir na espera
  save(); refresh();
};

actions.nativeEmergencyCancel = () => {
  if (!nativo.emergencyCancel()) return toast("A espera já acabou: os apps estão liberados.");
  if (S.emergenciaCobrada) grant(EMERG.xp, EMERG.ouro, "Desistiu da emergência: XP e Ouro devolvidos");
  delete S.emergenciaCobrada;
  save(); refresh(); toast("Desistência registrada. Os apps continuam bloqueados.");
};

// contagem da espera da emergência
views.bloqueio.after = () => {
  const el = document.getElementById("emerg-timer"); if (!el) return;
  const ate = +el.dataset.ate;
  const tick = () => {
    if (!el.isConnected) return clearInterval(iv);
    const s = Math.max(0, Math.round((ate - Date.now()) / 1000));
    el.textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
    if (!s) { clearInterval(iv); setTimeout(refresh, 1500); }
  };
  const iv = setInterval(tick, 1000); tick();
};

actions.nativeRequestDisable = async () => {
  if (!await confirmBox("Desligar o bloqueio", "O bloqueio só desliga daqui a 24 horas. Até lá ele continua valendo, e você pode cancelar o pedido.", "Pedir")) return;
  const at = nativo.requestDisable();
  grant(0, 0, `Pediu para desligar o bloqueio de apps (vale em ${fmtDate(iso(new Date(at)))} ${fmtTime(at)})`);
  save(); refresh();
};
actions.nativeCancelDisable = () => { nativo.cancelDisable(); grant(0, 0, "Cancelou o pedido de desligar o bloqueio"); save(); refresh(); };
actions.nativeEnable = () => { nativo.enableBlocking(); grant(0, 0, "Ligou o bloqueio de apps"); save(); refresh(); };
