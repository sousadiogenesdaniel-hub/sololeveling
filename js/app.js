// O Sistema — inicialização, rotas e delegação de eventos
import { migrarCondicao } from "./condicao.js";
import { momento } from "./momentos.js";
import { $, $$, today } from "./util.js";
import { S, load, save } from "./store.js";
import { actions, views, setRender } from "./core.js";
import { inPenalty, applyAutoKcal, migrarCurva, migrarKcal, migrarEtapa80, levelInfo, isRestDay } from "./game.js";
import { acertarPasses } from "./passe.js";
import { fecharDias, trocaDevida } from "./personagens.js";
import { showEvents, toast, aviso } from "./ui.js";
import { celebrate, porqueFx } from "./fx.js";
import "./views/home.js";
import { fecharVolta, acertarCorrida } from "./views/treino.js";
import "./views/comida.js";
import "./views/outros.js";
import "./views/evolucao.js";
import "./views/penalidade.js";
import "./views/condicao.js";
import "./views/bloqueio.js";
import "./views/avaliacao.js";
import "./views/exercito.js";
import "./views/titulos.js";
import "./views/portao.js";
import "./views/arsenal.js";
import "./views/porque.js";
import "./views/dungeons.js";
import "./views/doenca.js";
import "./views/diario.js";
import "./views/grandes.js";
import { conferirAnki } from "./views/saber.js";
import { missaoAberturaFx } from "./fx.js";
import { carregarAbertura, imagemAbertura, centroAbertura } from "./abertura.js";
import { workoutFor } from "./tracks.js";
import { ritualDoDia, aberturaLigada, mensagemAbertura } from "./ritual.js";
import "./cartao.js";
import { avisosDoSistema } from "./views/recompensas-ui.js";
import { desperto } from "./classes.js";
import { syncNative, keepScreenOn } from "./native.js";
import { startWatch } from "./views/extras.js";
import "./views/perfil.js";
import { passoAbertura, telaAbertura } from "./views/despertar.js";
import { salaoDeEntrada, contarTroca } from "./views/personagens.js";

const TAB_OF = { inicio: "inicio", treino: "treino", comida: "comida", evolucao: "evolucao", relatorio: "evolucao" }; // o resto fica em "Mais"

function render() {
  const app = $("#app"), nav = $("#nav");
  document.body.classList.toggle("penalty", !!S.profile && inPenalty());
  aplicarTema();
  const passo = passoAbertura(); // abertura do jogo: dados, classe, trilha e prêmios (também na chegada da versão 2)
  if (passo) { nav.classList.add("hidden"); app.innerHTML = telaAbertura(passo); app.dataset.rota = ""; syncNative(); return; }
  nav.classList.remove("hidden");
  if (migrarKcal()) save(); // gasto dos treinos pelo conteúdo (2.5.1)
  if (migrarCondicao()) save(); // o Foco vira um campo do jogador (3.0)
  if (migrarEtapa80()) save(); // regra dos 80% na etapa (2.6.8)
  if (acertarPasses()) save(); // passe de viagem: confere o modo viagem ou cobra (2.6.9)
  const [rota = "inicio", arg] = location.hash.replace(/^#\/?/, "").split("/");
  const view = views[rota] || views.inicio;
  const y = window.scrollY, same = app.dataset.rota === rota + "/" + (arg || "");
  const entrouNaMissao = rota === "treino" && !(app.dataset.rota || "").startsWith("treino/") && !!app.dataset.rota;
  app.innerHTML = view(arg);
  restoreDrafts();
  app.dataset.rota = rota + "/" + (arg || "");
  window.scrollTo(0, same ? y : 0);
  const tab = views[rota] ? (TAB_OF[rota] || "mais") : "inicio";
  $$("a", nav).forEach(a => {
    const on = a.dataset.tab === tab;
    a.classList.toggle("on", on);
    if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  view.after?.(same); // same: redesenho da mesma tela (não rolar de novo)
  syncNative(); // app Android: informa o estado da Zona de Penalidade
  if (entrouNaMissao) abrirMissao();
}

// Ao entrar na aba Missão: a animação da classe, com a imagem escolhida no Perfil, se houver.
// Completa na primeira vez do dia; depois, curta.
// Nunca por cima de outra janela ou animação.
function abrirMissao() {
  if (!S.track || document.querySelector(".overlay, .fx, .ritual")) return;
  const t = today(), w = S.days[t]?.workout, completa = S.missaoFxDia !== t;
  if (completa) { S.missaoFxDia = t; save(); }
  const txt = w?.done ? "Missão de hoje cumprida" : isRestDay(t) && !inPenalty() ? "Hoje é dia de descanso" : (workoutFor(t)?.titulo || "");
  missaoAberturaFx({ classe: S.classe || "sem-classe", texto: txt, completa, img: imagemAbertura(), centro: centroAbertura() });
}
setRender(render);

// Tema: a classe dá o clima do app e o rank, o tom do destaque. O Aprendiz tem só um toque da cor. Ver o styles.css.
function aplicarTema() {
  const b = document.body;
  [...b.classList].filter(c => /^(cl|rk|ap)-/.test(c)).forEach(c => b.classList.remove(c));
  if (S.profile) { b.classList.add("rk-" + levelInfo().rank); if (desperto()) b.classList.add("cl-" + S.classe); else if (S.classe) b.classList.add("ap-" + S.classe); }
  const cor = getComputedStyle(b).getPropertyValue("--bg").trim() || "#04070f";
  document.querySelector('meta[name="theme-color"]').content = cor;
}

document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]");
  if (!el || el.tagName === "FORM" || el.disabled) return;
  e.preventDefault();
  actions[el.dataset.act]?.({ ...el.dataset }, el, e);
});
document.addEventListener("submit", e => {
  const form = e.target.closest("form[data-act]");
  if (!form) return;
  e.preventDefault();
  actions[form.dataset.act]?.(Object.fromEntries(new FormData(form)), form, e);
});
document.addEventListener("change", e => {
  const el = e.target.closest("[data-chg]");
  if (el) actions[el.dataset.chg]?.({ ...el.dataset }, el, e);
});
window.addEventListener("hashchange", render);
document.addEventListener("desperto", () => aoAbrir(true)); // fim da abertura (views/despertar.js)

// Fecha os dias pendentes e mostra o relatório do Sistema
function closeDays() {
  const { report, chegou, caiu } = fecharDias(); // com a troca de personagem no meio, se foi pedida
  if (chegou || caiu) return Promise.resolve(mostrarDias(report)).then(() => contarTroca({ chegou, caiu })).then(() => true);
  return mostrarDias(report);
}
function mostrarDias(report) {
  const kcal = applyAutoKcal();
  if (kcal) setTimeout(() => toast(`Meta de calorias ajustada: ${kcal.antes} → ${kcal.nova} kcal`, 5000), report.length ? 800 : 0);
  if (!report.length) return !!kcal;
  const falhou = report.some(r => r.falta);
  return showEvents(falhou ? "Missão diária falhou" : "Relatório do Sistema", report,
    falhou ? `${momento("falta")}<p class="bad">Você entrou na <b>Zona de Penalidade</b>.</p><a class="btn primary block" href="#/penalidade" data-close>Resolver agora</a>` : ""); // Promise
}

// Ao abrir ou voltar para o app: fecha os dias e mostra, em sequência, o relatório do dia e os avisos do Sistema
// (Portão, relatório semanal, mudança de classe). Só redesenha se algo mudou (ou se pedido).
let avisando = false;
// Mensagem do Meu porquê ao abrir: na abertura do jogo e ao voltar depois de 1 minuto fora (não ao voltar do seletor de
// arquivos nem numa troca rápida de app). No dia em que o ritual aparece, ele já traz a mensagem.
let saiuEm = 0;
const voltouAgora = () => { const v = !!saiuEm && Date.now() - saiuEm > 60000; saiuEm = 0; return v; };
async function aoAbrir(sempre = false, abrindo = false) {
  if (passoAbertura()) { if (sempre) render(); return; } // abertura do jogo
  if (avisando) return;
  avisando = true;
  try {
    const volta = fecharVolta(); // voltou correndo ontem e não fechou a missão: fecha antes de cobrar o dia
    if (trocaDevida()) { conferirAnki(); const r = closeDays(); render(); await r; } // o ritual já é do personagem que chegou
    if (abrindo && await salaoDeEntrada()) render();
    if (await ritualDoDia()) render(); // primeira abertura do dia: o ritual vem antes de tudo
    else if (abrindo && aberturaLigada() && !document.querySelector(".overlay, .fx")) { const txt = mensagemAbertura(); if (txt) await porqueFx(txt); }
    conferirAnki(); // antes de fechar os dias: o Anki que o app Android já viu zerado não vira falta
    const r = closeDays();
    if (r || sempre) render();
    if (r instanceof Promise) await r;
    if (volta) { await volta.mostrar(); render(); }
    const corrida = acertarCorrida(); if (corrida) { render(); await corrida.mostrar(); }
    if (await avisosDoSistema()) render();
  } finally { avisando = false; }
}

// Faixa atrás da barra de status (criada aqui também, caso o index.html em cache seja de uma versão antiga)
if (!document.getElementById("statusbar")) {
  const sb = document.createElement("div"); sb.id = "statusbar"; document.body.prepend(sb);
}

// Rascunhos: formulários com data-rascunho guardam o que foi digitado (no dia) e preenchem de volta ao redesenhar
let rascunhoT = null;
document.addEventListener("input", e => {
  const f = e.target.closest?.("form[data-rascunho]"); if (!f) return;
  const v = {};
  for (const el of f.elements) if (el.name && el.type !== "hidden" && el.value !== "") v[el.name] = el.value;
  (S.rascunhos ||= {})[f.dataset.rascunho] = { d: today(), v };
  clearTimeout(rascunhoT); rascunhoT = setTimeout(save, 400);
});
function restoreDrafts() {
  for (const f of document.querySelectorAll("form[data-rascunho]")) {
    const r = S.rascunhos?.[f.dataset.rascunho];
    if (!r || r.d !== today()) continue;
    for (const [n, val] of Object.entries(r.v)) { const el = f.elements[n]; if (el && !el.value) el.value = val; }
    if (Object.keys(r.v).length) f.closest("details")?.setAttribute("open", "");
  }
}

// Marca quando o usuário abre o seletor de arquivos (no app Android ele sai do app e volta)
let escolhendoArquivo = false, arquivoEm = 0;
document.addEventListener("click", e => {
  const t = e.target;
  if (t.matches?.("input[type=file]") || t.closest?.("label")?.querySelector("input[type=file]")) { escolhendoArquivo = true; arquivoEm = Date.now(); }
}, true);

// Versão nova do jogo: o navegador só procura sozinho quando a página abre do zero, e o app Android fica dias
// aberto em segundo plano sem recarregar. Então, ao voltar para o app, procura (no máximo a cada 10 min).
// Nunca na volta do seletor de arquivos (recarregar ali perderia o arquivo escolhido).
let ultimaBusca = 0, recarregarAoVoltar = false;
function procurarAtualizacao() {
  if (Date.now() - arquivoEm < 2 * 60000 || Date.now() - ultimaBusca < 10 * 60000) return;
  ultimaBusca = Date.now();
  navigator.serviceWorker?.getRegistration?.().then(r => r?.update()).catch(() => {});
}

async function boot() {
  await load();
  await carregarAbertura(); // a imagem da abertura da Missão (fica só no aparelho)
  const mig = S.profile ? migrarCurva() : null; // curva de 100 níveis: avisa uma vez, antes do relatório do dia
  if (mig) save();
  render();
  if (mig && !passoAbertura()) {
    await celebrate([mig]);
    await aviso("O Sistema evoluiu", `<p>Agora são <b>100 níveis</b>, e eles sobem mais rápido no começo.
      Seu XP continua o mesmo (${S.game.xp.toLocaleString("pt-BR")} XP); o nível foi recalculado: <b>${mig.levelFrom} → <span class="glow">${mig.levelTo}</span></b>.</p>
      <p><b>Rank e nível agora são separados.</b> O rank vem só da Dungeon de Rank: venceu, sobe na hora, em qualquer nível. O nível mede a sua constância.</p>
      <p class="small muted">A entrada antecipada na Dungeon de Rank (a partir da metade da fase) passa a valer pela média de 2 entradas em dias diferentes. No fim da fase, uma entrada basta.</p>`);
  }
  aoAbrir(false, true);
  if (S.tracking && !S.tracking.nativo) { startWatch(); keepScreenOn(true); } // no app Android 1.5+, quem rastreia é o Android
  // app Android: ao voltar dos Ajustes (permissões), fecha dias e atualiza a tela
  window.__nativeResume = () => {
    // voltou do seletor de arquivos: NÃO redesenhar, senão o campo que está recebendo o arquivo é trocado
    // e o arquivo escolhido se perde (backup, foto, comprovante PIX)
    if (escolhendoArquivo) { escolhendoArquivo = false; return; }
    if (recarregarAoVoltar) return location.reload(); // versão nova chegou enquanto você estava no meio de algo
    procurarAtualizacao();
    aoAbrir(true, voltouAgora());
  };
  // virou o dia com o app aberto (ou voltou para o app): fecha o dia e atualiza
  document.addEventListener("visibilitychange", () => { if (document.hidden) { saiuEm ||= Date.now(); return; } procurarAtualizacao(); aoAbrir(false, voltouAgora()); });
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    // Versão nova instalada: recarrega UMA vez para já abrir atualizado (sem precisar abrir o app duas vezes).
    // Se você está no meio de algo (janela aberta, digitando), espera o app ir para o fundo e recarrega lá.
    const eraAtualizacao = !!navigator.serviceWorker.controller;
    let recarregou = false;
    const ocupado = () => !!document.querySelector(".overlay") || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "");
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!eraAtualizacao || recarregou) return;
      recarregou = true;
      if (!ocupado()) return location.reload();
      recarregarAoVoltar = true; // o app Android nem sempre avisa que foi para o fundo: recarrega também na volta
      document.addEventListener("visibilitychange", () => { if (document.hidden) location.reload(); });
    });
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  navigator.storage?.persist?.();
}
boot();
