// Início: resumo rápido do dia
import { exigidos } from "../condicao.js";
import { nativeStatus, atualizacao } from "../native.js";
import { modoDoDia, MODOS } from "./treino.js";
import { views, actions, refresh } from "../core.js";
import { S, photos } from "../store.js";
import { today, fmt, signed, addDays, daysBetween, WEEKDAYS, esc, fmtDate, fmtShort } from "../util.js";
import { header, panel, modal, xpIco, ouroIco } from "../ui.js";
import { trocaDoDia, mealsOf, totals, spent, gastoPartes, kcalFaixas, emViagemDia, isRestDay, isObligated, inPenalty, pendingDebts, daysToShop, monthDebt, weightOn, weightGoal, cotaKcal, R, condicaoPendente, semanalDaXp, diaDeMedirHoje, medicaoAtrasada, levelInfo, minDepois } from "../game.js";
import { workoutFor, currentPhase, progress, testStatus, trackFinished, earlyFrom, medicaoStatus, SESSIONS_PER_STAGE, dungeonRankAberta } from "../tracks.js";
import { portaoAberto, TIPOS, PENA, NOMEADOS, nomeados, emergenciaAmanha } from "../portoes.js";
import { podeFolga, HP } from "../premios.js";
import { K, poderEquipado, desperto } from "../classes.js";
import { RANK_COLORS } from "../fx.js";
import { tituloAtual, corRar } from "../conquistas.js";
import { recadoDoDia, nomeSombra, catBase, sombras } from "../colecao.js";
import { arteCol } from "../arte-colecao.js";
import { ATIV, corridaIncompleta } from "./extras.js";
import { bauPendente } from "../recompensas.js";
import { faltaEscolher, quantos } from "../grandes.js";
import { ontemPendente } from "../saber.js";
import { abrirBauAnimado } from "./recompensas-ui.js";
import { janelaStatus } from "./titulos.js";
import { lembreteSaber, premioSaber } from "./saber.js";

// Portão aberto (ou em andamento) e baú da missão ainda fechado
function portaoCard() {
  const p = portaoAberto(); if (!p) return "";
  const T = TIPOS[p.tipo];
  return panel(p.status === "ativo" ? "Dungeon em andamento" : "Uma Dungeon se abriu", `<p class="mid" style="color:${T.cor};margin-top:0">${T.nome} · rank ${p.rank}</p>
    <p class="small muted">${p.status === "ativo" ? "Você está dentro. Volte e conclua antes do tempo acabar."
      : `Fecha em ${fmtDate(p.fecha, { day: "2-digit", month: "2-digit" })} à meia-noite. ${p.tipo === "emergencia" ? "Obrigatória." : "Opcional: só prêmio."}`}</p>
    <a class="btn primary block" href="#/portao">${p.status === "ativo" ? "Voltar à Dungeon" : "Ver a Dungeon"}</a>`, "portao").replace('class="panel portao"', `class="panel portao" style="--pc:${T.cor}"`);
}
// Portão do Inferno / do Trono esperando a escolha do dia, ou marcado para hoje
function nomeadoCard() {
  const t = today();
  return Object.entries(NOMEADOS).map(([k, N]) => {
    const g = nomeados()[k];
    if (!g || !(g.status === "aberto" || g.status === "ativo" || (g.status === "marcado" && g.dia === t))) return "";
    const txt = g.status === "aberto" ? `Escolha o dia até ${fmtDate(g.prazo, { day: "2-digit", month: "2-digit" })}.` : g.status === "ativo" ? "Você está dentro: conclua até a meia-noite." : "É hoje. Hoje você não deve a missão diária se entrar.";
    return panel(N.nome, `<p class="small" style="margin-top:0">${txt}</p><a class="btn primary block" href="#/portao">${g.status === "aberto" ? "Escolher o dia" : "Ir à Dungeon"}</a>`, "portao")
      .replace('class="panel portao"', `class="panel portao" style="--pc:${N.cor}"`);
  }).join("");
}
// 100 de energia da classe: dá para trocar por um dia de folga hoje
function folgaCard() {
  if (!podeFolga().ok) return "";
  const e = K().energia;
  return panel(e.folga, `<p class="small" style="margin-top:0">${e.f ? "A" : "O"} ${e.nome} chegou a <b class="hpv">${HP.folga}</b>. Dá para usar hoje um dia sem missão e sem penalidade, ou guardar para quando precisar.</p>
    <a class="btn block" href="#/arsenal">Ver no Salão dos Artefatos</a>`);
}
// Itens que avisam do futuro: Glamdring (Emergência amanhã) e Palantír (a missão de amanhã)
function avisoItens() {
  const l = [], am = addDays(today(), 1);
  if (emergenciaAmanha()) l.push(`<li><span class="grow"><b class="glow">${esc(poderEquipado("alarme").nome)} está brilhando em azul.</b><br><span class="small muted">Amanhã abre uma Dungeon de Emergência. Durma bem.</span></span></li>`);
  const v = poderEquipado("vidente"), m = v && S.track && !isRestDay(am) && !emViagemDia(am) ? workoutFor(am) : null;
  if (m) l.push(`<li><span class="grow"><b class="glow">${esc(v.nome)}</b><br><span class="small muted">A missão de amanhã: ${esc(m.titulo)}, ${m.itens.length} exercícios.</span></span></li>`);
  return l.length ? panel("Aviso do Salão dos Artefatos", `<ul class="list">${l.join("")}</ul>`) : "";
}
// Relatório do dia (Assassino) e Bilhete do dia (Mago)
function recadoCard() {
  const r = recadoDoDia(); if (!r) return "";
  return `<a href="#/exercito" class="panel recado rc-${K().id}"><div class="row" style="align-items:flex-start">${arteCol({ ...catBase(r.sombra.cat), ...r.sombra }, { tam: 56 })}<div class="grow"><div class="rc-tit">${r.titulo}</div><p>${esc(r.txt[0].toUpperCase() + r.txt.slice(1))}</p><div class="small muted">${esc(nomeSombra(r.sombra))}</div></div></div></a>`;
}
function atualizacaoCard() {
  const a = atualizacao; if (!a) return "";
  // da 2.x para a 3.0 a assinatura mudou: o Android não instala por cima, e desinstalar apaga os dados do aparelho
  if (parseFloat(a.instalada) < 3 && parseFloat(a.nova) >= 3) return panel(`App Android ${esc(a.nova)}`, `<p style="margin-top:0">O app novo tem outra assinatura: o Android não instala por cima do ${esc(a.instalada)}. O jogo já é a 3.0 aqui também, então <b>dá para trocar com calma</b>.</p>
    <ol class="small ab-lista"><li>Salve as duas cópias <b>hoje</b>. Elas ficam na pasta Downloads.
        <div class="row" style="gap:8px;margin:8px 0"><button class="btn sm grow" data-act="exportData">Baixar backup</button><button class="btn sm grow" data-act="exportarFotos">Baixar fotos</button></div></li>
      <li>Baixe o app novo, sem abrir ainda: <a href="${a.url}">o-sistema.apk</a>.</li>
      <li><b class="bad">Só depois das cópias</b>, desinstale o O Sistema. Desinstalar apaga tudo o que está dentro dele.</li>
      <li>Abra o arquivo baixado e instale. Na primeira tela, <b>Restaurar do arquivo</b> com o backup do passo 1 e “Sim, continuar de onde parei”.</li>
      <li>Em Perfil, <b>Restaurar fotos</b>. Em Mais → Bloqueio de apps, dê de novo as permissões (acesso ao uso e sobrepor a outros apps).</li></ol>`, "alert");
  return panel("App Android desatualizado", `<p style="margin-top:0">Instalado: <b>${esc(a.instalada)}</b> · disponível: <b class="glow">${esc(a.nova)}</b></p>
    <a class="btn primary block" href="${a.url}">Baixar a ${esc(a.nova)}</a>
    <p class="small muted" style="margin-bottom:0">Na lista de downloads, abra o arquivo <b>mais recente</b> (se puder, apague os o-sistema*.apk antigos antes). Ao instalar a versão nova, o Android costuma checar a segurança de novo. Se não checar, provavelmente é o arquivo antigo.</p>`, "alert");
}
function bauCard() {
  if (!bauPendente()) return "";
  return panel("Baú do Sistema", `<p style="margin-top:0">O baú da missão de hoje ainda está fechado.</p><button class="btn primary block" data-act="abrirBauHoje">Abrir o baú</button>`);
}
actions.abrirBauHoje = () => abrirBauAnimado().then(refresh);

function penaltyBanner() {
  if (!inPenalty()) return "";
  const debts = pendingDebts().length;
  const steps = [];
  if (debts) steps.push(`Pagar a multa por PIX e enviar os comprovantes (${debts} falta${debts > 1 ? "s" : ""})`);
  if (S.game.needsWorkout) steps.push("Concluir um treino para se redimir");
  return panel("Zona de Penalidade", `
    <p>Você falhou na missão diária. O Sistema permanecerá em alerta até você cumprir:</p>
    <ul>${steps.map(s => `<li>${s}</li>`).join("")}</ul>
    <p class="small muted">Enquanto houver multa pendente, você perde ${-R.corrosaoXp} XP por dia e a Loja fica trancada.</p>
    ${(() => { const st = nativeStatus(); if (!st) return "";
      if (!st.blockingEnabled) return `<p class="small warn">⚠ O bloqueio de apps está desligado.</p>`;
      if (!st.usageAccess || !st.overlay) return `<p class="small warn">⚠ O bloqueio de apps está sem permissão. <a href="#/bloqueio">Resolver</a></p>`;
      return (st.unlockFrom || 0) <= Date.now() && st.unlockUntil > Date.now() ? `<p class="small warn">Emergência: apps liberados até ${new Date(st.unlockUntil).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}.</p>` : `<p class="small bad">🔒 Apps bloqueados até você resolver.</p>`; })()}
    <a class="btn primary block" href="#/penalidade">Resolver penalidade</a>`, "alert");
}

// Caminho até poder tentar o próximo rank (a Dungeon de Rank abre): os treinos que já contaram, o de hoje e o que falta.
// null = sem caminho (Medição de Rank por fazer ou trilha terminada).
function caminhoRank() {
  const ph = currentPhase(); if (!S.track || !ph || trackFinished() || medicaoStatus()?.padrao) return null;
  const p = progress(), st = testStatus(), etapas = earlyFrom(ph) - 1, total = etapas * SESSIONS_PER_STAGE;
  return { rank: ph.rank, etapas, total, feito: st ? total : Math.min(total, (p.week - 1) * SESSIONS_PER_STAGE + p.sessions), st };
}
function barraRank(hoje) {
  const c = caminhoRank(); if (!c) return "";
  const w = S.days[today()]?.workout, contou = w?.done && w.etapa && w.trackId === S.track.id && !c.st ? 1 : 0; // hoje já entrou na conta
  const base = c.feito - contou, h = c.st ? 0 : contou || (hoje ? Math.min(1, c.total - base) : 0), pct = n => n / c.total * 100;
  const txt = c.st ? `Dungeon de Rank ${c.rank} aberta` : `${c.feito} de ${c.total} treinos até a Dungeon de Rank ${c.rank}${hoje && h ? "; a missão de hoje soma mais 1" : ""}`;
  return `<div class="cam ${c.st ? "cheia" : ""}" role="img" aria-label="${txt}" title="${txt}" style="--rk:${RANK_COLORS[c.rank]};--n:${c.etapas}">
      <div class="cam-b"><i class="cam-ja" style="width:${pct(base)}%"></i>${h ? `<i class="cam-hj ${contou ? "ok" : ""}" style="width:${pct(h)}%"></i>` : ""}</div>
      <span class="cam-rk"><b>${c.rank}</b></span></div>
    ${c.st ? `<p class="small center" style="margin:6px 0 0;color:${RANK_COLORS[c.rank]}">${c.st.nextTry ? `Dungeon de Rank ${c.rank}: reabre em ${fmtDate(c.st.nextTry, { day: "2-digit", month: "2-digit" })}` : `Dungeon de Rank ${c.rank} aberta`}</p>` : ""}`;
}
const premio = (xp, ouro) => `<div class="premio num"><span class="glow">+${xp} ${xpIco()}</span><span class="gold">+${ouro} ${ouroIco()}</span></div>`;

function questCard() {
  const t = today(), w = S.days[t]?.workout;
  if (!S.track) return panel("O Sistema está esperando", `<p style="margin-top:0">Escolha uma trilha para o jogo começar. Até lá, nenhuma missão é cobrada.</p>
    <a class="btn primary block" href="#/treino">Escolher a trilha</a>`, "portao");
  if (w?.done) return panel("Missão diária", `<p class="mid ok">✔ Concluída</p>
    <p class="muted small">${esc(w.plano.titulo)} · ${w.durMin + minDepois(t, w)} min · ~${w.kcal} kcal</p>${S.tracking?.missao || corridaIncompleta(t) ? `<a class="btn block" style="margin-bottom:10px" href="#/treino">🏃 ${S.tracking?.missao ? "Abrir a corrida" : "Completar a corrida de hoje"}</a>` : ""}${barraRank(false)}`, "good");
  if (isRestDay(t) && !S.game.needsWorkout) return panel("Missão diária", `<p class="mid">Dia de descanso</p>
    <p class="muted small">Recupere-se. Amanhã o Sistema cobra de novo.${trocaDoDia(t)?.para === t ? ` Descanso trocado: ${fmtShort(trocaDoDia(t).de)} vira dia de missão.` : ""}</p>${barraRank(false)}`);
  const dividido = !!w?.partes && !w.in; // 1ª parte feita, falta a 2ª
  const correndo = w?.rota?.voltando ? "Voltando" : S.tracking?.missao === "ida" ? "Correndo" : ""; // da casa ao local, ou de volta
  const plan = w?.in || dividido ? w.plano : modoDoDia() ? { titulo: MODOS[modoDoDia()].titulo, modo: true } : workoutFor(t);
  const estado = correndo ? `<span class="chip warn">${correndo}</span>` : dividido ? `<span class="chip warn">Falta a 2ª parte</span>` : w?.in ? `<span class="chip warn">Em andamento</span>` : `<span class="chip">Pendente</span>`;
  return panel("Missão diária", `
    <p class="mid">${esc(plan.titulo)}</p>
    ${plan.barraAlta && !plan.semBarraAlta && !plan.semAparelhos ? `<p class="small center" style="margin:0 0 6px;color:var(--glow)">📍 Dia do local com barra alta</p>` : ""}
    ${barraRank(!plan.modo)}
    ${premio(R.treinoXp, R.treinoOuro)}
    ${!isObligated(t) ? `<p class="small muted center">Hoje ainda não vale penalidade: a cobrança começa amanhã.</p>` : ""}
    ${trocaDoDia(t)?.de === t ? `<p class="small muted center">O descanso desta semana foi trocado para ${fmtShort(trocaDoDia(t).para)}: hoje é dia de missão.</p>` : ""}
    <a class="btn primary block" href="#/treino">${correndo ? (w?.rota?.voltando ? "Cheguei em casa" : "Abrir a corrida") : dividido ? "Bater o ponto da 2ª parte" : w?.in ? "Continuar treino" : "Ir para a missão"}</a>`, "", estado);
}

// ---- resumo do jogador: abre no losango do rank ----
// Cabe na tela sem rolar: a foto meta (a mesma de Meu porquê) ocupa o espaço que sobra.
actions.resumoPlayer = async () => {
  const li = levelInfo(), tit = tituloAtual(), k = K(), n = sombras().length, pistas = (S.corpos || []).reduce((s, c) => s + (c.qtd || 1), 0), itens = (S.itens || []).length;
  const foto = (await photos.all()).find(p => p.tipo === "ritual-meta"), url = foto?.blob ? URL.createObjectURL(foto.blob) : null;
  const caixa = (rot, val, sub = "") => `<div class="tile"><div class="lbl">${rot}</div><div class="val num">${val}</div>${sub ? `<div class="small muted">${sub}</div>` : ""}</div>`;
  const M = s => s[0].toUpperCase() + s.slice(1);
  const o = modal(`<button type="button" class="rs-x" data-close aria-label="Fechar">✕</button>
    <div class="rs-topo"><h2>${esc(S.profile?.nome || "Jogador")}</h2>${tit ? `<div class="tb-tit" style="--tc:${corRar(tit.rar)}">${esc(tit.nome)}</div>` : ""}</div>
    ${url ? `<figure class="rs-foto"><img src="${url}" alt="Sua foto meta"></figure>`
      : `<a class="rs-foto rs-sem" href="#/porque" data-close><span>Sua foto meta aparece aqui.<br><b>Escolher em Meu porquê</b></span></a>`}
    <div class="rs-num">${caixa("Rank", `<span style="color:${RANK_COLORS[li.rank]}">${li.rank}</span>`)}${caixa("Nível", li.level)}${caixa("Artefatos", itens)}
      ${desperto() ? caixa(M(k.t.pecas), n) : caixa(M(k.t.pistas), pistas)}</div>
    <div class="rs-st">${janelaStatus(true)}</div>
    <a class="btn primary block" href="#/perfil" data-close>Ir para Perfil</a>`, { onEnd: () => { if (url) URL.revokeObjectURL(url); } });
  o.classList.add("rs"); o.querySelector(".panel").setAttribute("aria-label", "Resumo do jogador");
  o.querySelector(".rs-x").focus();
};

function kcalCard() {
  const t = today(), tot = totals(mealsOf(t)), meta = S.profile.metaKcal, gasto = spent(t);
  const macros = `<div class="grid3" style="margin-top:12px">
    <div class="tile"><div class="lbl">Proteína</div><div class="val num">${fmt(tot.p)} g</div></div>
    <div class="tile"><div class="lbl">Carbo</div><div class="val num">${fmt(tot.c)} g</div></div>
    <div class="tile"><div class="lbl">Gordura</div><div class="val num">${fmt(tot.gord)} g</div></div></div>`;
  const saldo = tot.kcal - gasto;
  // o gasto é a soma de tudo: repouso, missão, atividades extras, Dungeon de Campo, as outras dungeons e os impulsos
  const g = gastoPartes(t), partes = [["repouso", g.repouso], ["missão", g.missao], ["extras", g.extras], ["Dungeon de Campo", g.campo],
    ["dungeons", g.dungeons], ["impulsos", g.impulsos]].filter(([, v]) => v > 0).map(([n, v]) => `${n} ~${fmt(v)}`).join(" + ");
  const saldoTxt = `<p class="small muted">Gasto estimado hoje: <b class="num">${fmt(gasto)} kcal</b> · saldo
    <b class="num ${saldo <= 0 ? "ok" : "warn"}">${signed(saldo, 0)} kcal</b>
    · <a href="#/extras">${S.tracking ? (S.tracking.campo ? "na Dungeon de Campo…" : S.tracking.missao ? "na corrida da missão…" : "rastreando atividade…") : S.guardado ? (S.guardado.campo ? "Dungeon de Campo guardada" : "atividade guardada") : "fez algo a mais?"}</a></p>
    <p class="small muted" style="margin-top:-6px">${partes}</p>`;
  if (!meta) return panel("Calorias", `<p>Consumido hoje: <b class="num">${fmt(tot.kcal)} kcal</b></p>${saldoTxt}
    <p class="small muted">Defina uma meta de calorias no Perfil para ver quanto ainda pode comer.</p>${macros}`);
  const cota = cotaKcal(t), limite = meta + cota;
  const rest = limite - tot.kcal, pct = Math.min(100, tot.kcal / limite * 100);
  return panel("Calorias", `<div class="row">
    <div class="ring ${rest < 0 ? "over" : ""}" style="--p:${pct}"><div><div>
      <div class="mid num ${rest < 0 ? "bad" : "glow"}">${fmt(Math.abs(rest))}</div>
      <div class="small muted">${rest < 0 ? "kcal acima" : "kcal restantes"}</div></div></div></div>
    <div class="grow">
      <p style="margin:0 0 6px">${rest >= 0 ? `Você ainda pode consumir <b class="glow num">${fmt(rest)} kcal</b> hoje.` : `Você passou <b class="bad num">${fmt(-rest)} kcal</b> da meta.`}</p>
      <p class="small muted" style="margin:0">Consumido <b class="num">${fmt(tot.kcal)}</b> de <b class="num">${fmt(limite)}</b> kcal${cota ? ` <span class="gold">(inclui ${fmt(cota)} da Loja)</span>` : ""}</p>
      ${saldoTxt}
    </div></div>${macros}
    <p class="small muted" style="margin-bottom:0">${emViagemDia(t) ? `✈️ Modo viagem: o dia começa vazio. <a href="#/comida">Anote tudo o que comer em Comida</a>.` : `Conta a dieta padrão inteira do dia. Comeu diferente? <a href="#/comida">Ajuste em Comida</a>.`}
      O Sistema confere no dia seguinte: dentro da meta +${R.kcalXp} XP; mais de ${R.dietaTolerancia} kcal acima, −${R.dietaPor100} XP e −${R.dietaPor100} Ouro a cada 100 kcal.</p>`);
}

// Lembretes: tudo o que ainda dá XP hoje (menos a missão, que tem o card próprio), cada um com o botão para o lugar
// certo do app; depois, as pendências sem XP. Cada item: [texto, prêmio, rota, botão, detalhe]
function reminders() {
  const t = today(), d = S.days[t] || {}, items = [];
  if (emViagemDia(t) ? !d.abdomen : !d.peso || !d.abdomen) items.push([emViagemDia(t) ? "Registrar o abdômen de hoje" : "Registrar peso e abdômen de hoje", `+${R.medidasXp} XP`, "medidas", "Registrar", emViagemDia(t) ? "modo viagem: só a fita, sem balança" : ""]);
  if (condicaoPendente(addDays(t, -1))) items.push(["Registrar a Condição de ontem", `+${R.condicaoXp} XP`, "condicao/ontem", "Registrar", "vale só até hoje"]);
  if (condicaoPendente(t)) items.push(["Registrar a Condição de hoje", `+${R.condicaoXp} XP`, "condicao/hoje", "Registrar", `${exigidos(t).map(c => c.nome.toLowerCase()).slice(0, 5).join(", ")}${exigidos(t).length > 5 ? "…" : ""}; vale até amanhã`]);
  if (faltaEscolher() && S.grandes?.avisado) items.push([quantos() ? `Grandes Prêmios: faltam ${5 - quantos()}` : "Escolher os seus Grandes Prêmios", "", "grandes", "Escolher", "cinco na vida inteira, um por rank"]);
  const est = lembreteSaber(); if (est) items.push([est.txt, premioSaber(), "saber", "Estudar", est.det]);
  if (ontemPendente(t)) items.push(["Estudo de ontem sem registro", "", "saber", "Corrigir", "se você fez, ainda dá para registrar hoje"]);
  // medidas semanais: nos dois dias fixos (escolhidos em Medidas → Semanais) e, se um passou em branco, até medir
  const xpW = semanalDaXp(t) ? `+${R.semanalXp} XP` : "", atraso = medicaoAtrasada(t);
  if (diaDeMedirHoje(t)) items.push(["Hoje é dia de medir", xpW, "medidas/semanal", "Medir", "medição da semana: 2 leituras de cada; de manhã, antes de treinar, junto com o abdômen"]);
  else if (atraso) items.push(["Medição da semana pendente", xpW, "medidas/semanal", "Medir",
    atraso.d ? `${WEEKDAYS[new Date(atraso.d + "T12:00").getDay()].toLowerCase()} passou em branco: meça assim que puder` : ""]);
  // dieta: o Sistema confere no dia seguinte; passou da meta, o XP do dia já não vem
  const meta = S.profile.metaKcal, comido = Math.round(totals(mealsOf(t)).kcal);
  if (meta && comido <= meta) items.push(["Fechar o dia dentro da meta de calorias", `+${R.kcalXp} XP`, "comida", "Comida", `restam ${fmt(meta - comido)} kcal; o Sistema confere amanhã`]);
  // atividades extras: a próxima faixa do dia
  const ak = kcalFaixas(t), prox = ATIV.find(f => f.acima ? ak <= f.kcal : ak < f.kcal); // à mão conta metade
  if (prox) items.push([`Atividades extras: ${prox.acima ? "passar de" : "chegar a"} ${prox.kcal} kcal no dia`, `+${prox.xp} XP`, "extras", "Atividades",
    `hoje ~${fmt(ak)} kcal contando; faltam ~${fmt(Math.max(1, (prox.acima ? prox.kcal + 1 : prox.kcal) - ak))} kcal (à mão conta metade)`]);
  // dungeons abertas: o XP é fixo por tipo (mais o anel); o que varia é o baú ou o item
  const p = portaoAberto();
  if (p) { const T = TIPOS[p.tipo], pe = PENA[p.tipo];
    items.push([p.status === "ativo" ? `${T.nome} em andamento` : `${T.nome} aberta (rank ${p.rank})`, "prêmio surpresa", "portao", p.status === "ativo" ? "Voltar" : "Ver",
      [p.status === "aberto" && `fecha ${fmtDate(p.fecha, { day: "2-digit", month: "2-digit" })} à meia-noite`,
        pe && `${p.tipo === "emergencia" ? "ignorar ou falhar" : "falhar"} custa ${-pe.xp} XP${pe.ouro ? ` e ${-pe.ouro} Ouro` : ""}`].filter(Boolean).join("; ")]); }
  for (const [k, N] of Object.entries(NOMEADOS)) { const g = nomeados()[k];
    if (!g || !(g.status === "aberto" || g.status === "ativo" || (g.status === "marcado" && g.dia === t))) continue;
    items.push([g.status === "aberto" ? `${N.nome}: escolher o dia` : `${N.nome} hoje`, "prêmio surpresa", "portao", g.status === "aberto" ? "Escolher" : "Ir",
      g.status === "aberto" ? `escolha o dia até ${fmtDate(g.prazo, { day: "2-digit", month: "2-digit" })}` : "você não deve a missão hoje"]); }
  // Dungeon de Rank aberta (da trilha em foco): o prêmio é o de sempre, à vista
  const dr = dungeonRankAberta();
  if (dr) items.push([`Dungeon de Rank ${dr.rank} aberta: ${dr.nome}`, `+${R.testeXp} XP`, "treino", "Entrar",
    dr.tipo === "segunda" ? `2ª entrada até ${fmtDate(dr.st.ate, { day: "2-digit", month: "2-digit" })}; vale a média das duas`
      : dr.tipo === "atrasado" ? "o chefe do rank que a Medição pulou: uma entrada basta" : dr.tipo === "final" ? "fim da fase: uma entrada basta" : "entrada antecipada, opcional: vale a média de 2 entradas"].map((x, i) => i === 4 && dr.st.partes.length > 1 ? `${x}. São ${dr.st.partes.length} dias; vencidos: ${dr.st.partes.filter(y => y.estado === "ok").length}` : x));
  const lastPhoto = S.lastPhoto;
  if (!lastPhoto || daysBetween(lastPhoto, t) >= 7) items.push(["Fotos da semana pendentes", "", "fotos"]);
  if (!S.profile.home?.acc) items.push(["Cadastrar a localização da sua casa (para o ponto)", "", "perfil"]);
  if (S.track && !medicaoStatus()?.padrao && !(S.pr && Object.keys(S.pr).length)) items.push(["Fazer o Teste de Avaliação: seus máximos ajustam os treinos", "", "avaliacao"]);
  if (!items.length) return "";
  return panel("Lembretes", `<ul class="list">${items.map(([txt, premio, rota, botao = "Registrar", det = ""]) => `<li>
    <span class="grow">${txt} <span class="small ok">${premio}</span>${det ? `<br><span class="small muted">${det}</span>` : ""}</span>
    <a class="btn sm" href="#/${rota}">${botao}</a></li>`).join("")}</ul>`);
}

function statusTiles() {
  const t = today(), g = S.game, dias = daysToShop(t);
  const peso = S.days[t]?.peso ?? weightOn(t);
  const antes = weightOn(addDays(t, -7));
  const delta = peso - antes;
  const goal = weightGoal();
  let metaVal = "—", metaSub = "Defina no Perfil";
  if (goal) {
    const faixa = goal.margem ? `${fmt(goal.piso)}–${fmt(goal.teto)} kg` : `${fmt(goal.alvo, 1)} kg`;
    if (peso > goal.teto) { metaVal = fmt(peso - goal.teto, 1) + " kg"; metaSub = goal.margem ? `para entrar na faixa (${faixa}) · ${fmt(peso - goal.alvo, 1)} até ${fmt(goal.alvo)}` : `Meta: ${faixa}`; }
    else if (peso < goal.piso) { metaVal = `<span class="warn">Abaixo</span>`; metaSub = `da faixa ${faixa}`; }
    else { metaVal = `<span class="ok">Na faixa ✔</span>`; metaSub = `${faixa} · alvo ${fmt(goal.alvo)} kg`; }
  }
  const pizza = [...S.shop].sort((a, b) => b.custo - a.custo)[0];
  const md = monthDebt();
  return `<div class="grid2">
    <div class="tile"><div class="lbl">Sequência</div><div class="val num">🔥 ${g.streak} ${g.streak === 1 ? "treino" : "treinos"}</div><div class="small muted">Recorde: ${g.bestStreak}</div></div>
    <div class="tile"><div class="lbl">Loja (sex a dom)</div><div class="val">${dias === 0 ? `<span class="ok">Aberta hoje</span>` : `abre em ${dias} ${dias === 1 ? "dia" : "dias"}`}</div>
      <div class="small muted">${pizza ? `${pizza.icone} ${esc(pizza.nome)}: ${g.gold >= pizza.custo ? "você já pode comprar" : `faltam ${fmt(pizza.custo - g.gold)} de Ouro`}` : ""}</div></div>
    <div class="tile"><div class="lbl">Peso</div><div class="val num">${fmt(peso, 1)} kg</div>
      <div class="small ${delta <= 0 ? "ok" : "warn"}">${signed(delta)} kg em 7 dias</div></div>
    <div class="tile"><div class="lbl">Até a meta</div><div class="val num">${metaVal}</div>
      <div class="small muted">${metaSub}</div></div>
  </div>${md.faltas ? `<p class="small bad center">Multas deste mês: ${md.faltas} falta${md.faltas > 1 ? "s" : ""} = R$ ${fmt(md.total, 2)}${md.pago ? ` · pago R$ ${fmt(md.pago, 2)}` : ""}</p>` : ""}`;
}

// Ordem do Início: o que é urgente primeiro (Zona de Penalidade, dungeons, baú), depois a missão, o impulso, as calorias,
// os lembretes e a Janela de Status.
views.inicio = () => {
  const t = today();
  return `${header({ grande: true })}
    <p class="small muted" style="margin-top:-4px">${WEEKDAYS[new Date(t + "T12:00").getDay()]}, ${fmtDate(t, { day: "numeric", month: "long" })}</p>
    <div class="stack">${atualizacaoCard()}${penaltyBanner()}${nomeadoCard()}${portaoCard()}${bauCard()}${folgaCard()}${questCard()}
      <a class="btn ghost block center" href="#/impulso">⚡ Bateu a vontade? Vença um impulso</a>
      ${avisoItens()}${recadoCard()}${kcalCard()}${reminders()}
      ${panel("Janela de Status", janelaStatus())}${statusTiles()}</div>`;
};
