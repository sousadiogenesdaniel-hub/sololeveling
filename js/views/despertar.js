// A abertura do jogo (3.0): bem-vindo → dados → classe → trilha → conferir → Grandes Prêmios.
// O mesmo caminho serve para o jogador novo, para quem vem da versão 2 (as duas perguntas aparecem sempre, e nada se
// perde) e para criar outro personagem. S.abre = { tipo: "novo" | "v2" | "personagem", passo, classe, trilha }.
import { actions, refresh, go } from "../core.js";
import { S, save } from "../store.js";
import { today, esc, fmt, fmtDate, addDays } from "../util.js";
import { panel, toast, aviso, confirmBox } from "../ui.js";
import { levelInfo, sessaoAtiva, isObligated } from "../game.js";
import { trackById } from "../tracks.js";
import { classeDe, CLASSES } from "../classes.js";
import { RANK_COLORS } from "../fx.js";
import { cenario } from "../arte/cenarios.js";
import { daVersao2, previaVersao2, previaRecomeco, converterVersao2, criarPersonagem, trocarHoje, pedirTroca, motivoSemTroca, personagens } from "../personagens.js";
import { listaTrilhas, iniciarTrilha, trilhaIniciada } from "./treino.js";
import { cartaClasse, figClasse } from "./recompensas-ui.js";
import { profileForm, backupPanel, copiasPanel } from "./perfil.js";
import { passoGrandes } from "./grandes.js";
import * as G from "../grandes.js";

// Em que passo da abertura o jogador está, ou null (jogo normal)
export function passoAbertura() {
  if (!S.profile) return S.abre?.passo === "dados" ? "dados" : "inicio";
  if (S.abre) return S.abre.passo;
  if (daVersao2() && !sessaoAtiva()) { S.abre = { tipo: "v2", passo: "v2" }; save(); return "v2"; } // treino em andamento: termina antes
  return null;
}
const ir = passo => { S.abre = { ...(S.abre || { tipo: "novo" }), passo }; save(); window.scrollTo(0, 0); refresh(); };

const PASSOS = [["classe", "Classe"], ["trilha", "Trilha"], ["conferir", "Conferir"]];
const topo = (titulo, sub = "") => { const i = PASSOS.findIndex(x => x[0] === S.abre.passo);
  return `<header class="ab-topo">${i < 0 ? "" : `<ol class="ab-passos" aria-label="Passo ${i + 1} de ${PASSOS.length}">${PASSOS.map(([, n], k) => `<li class="${k < i ? "ok" : k === i ? "on" : ""}">${n}</li>`).join("")}</ol>`}
    <h1 class="glow">${titulo}</h1>${sub ? `<p class="muted">${sub}</p>` : ""}</header>`; };
const losango = (r, cor = RANK_COLORS[r]) => `<div class="rank" style="margin:0 auto;--rank:${cor}"><span>${r}</span></div>`;
const cancelar = () => S.abre.tipo === "personagem" ? `<button class="btn ghost block" data-act="abreCancelar">Cancelar</button>` : "";

const TELAS = {
  inicio: () => `<div class="stack ab"><div class="ab-heroi"><div class="ab-anel">${losango("E")}</div>
      <p class="ab-sis">[ O SISTEMA ]</p><h1 class="glow">Você foi escolhido como Jogador</h1>
      <p class="muted">Missões todos os dias, um rank por conquistar e uma classe para despertar. O corpo é o seu.</p></div>
      <button class="btn primary block ab-ir" data-act="abreDados">Despertar</button>
      ${backupPanel()}</div>`,

  dados: () => `<div class="stack ab"><header class="ab-topo"><h1 class="glow">Seus dados</h1><p class="muted">O Sistema usa isto para calcular treinos, calorias e provas. Dá para mudar depois, no Perfil.</p></header>
      ${panel("Jogador", profileForm({}, true))}<button class="btn ghost block" data-act="abreInicio">Voltar</button></div>`,

  v2: () => { const g = S.game, li = levelInfo(), n = Object.values(S.days).filter(r => r.workout?.done).length, col = (S.sombras || []).length, it = (S.itens || []).length, rc = previaRecomeco();
    const tile = (l, v) => `<div class="tile"><div class="lbl">${l}</div><div class="val num">${v}</div></div>`;
    return `<div class="stack ab"><div class="ab-heroi"><div class="ab-anel">${losango(li.rank)}</div><p class="ab-sis">[ O SISTEMA EVOLUIU ]</p>
      <h1 class="glow">Versão 3.0</h1><p class="muted">${esc(S.profile.nome)}, tudo o que você conquistou veio junto.</p></div>
      ${panel("O que continua seu", `<div class="grid3">${tile("Nível", li.level)}${tile("XP", fmt(g.xp))}${tile("Ouro", fmt(Math.round(g.gold)))}${tile("Missões", n)}${tile("Coleção", col)}${tile("Artefatos", it)}</div>
        <p class="small muted" style="margin-bottom:0">Também ficam o histórico, os recordes, as medidas, as fotos, a dieta e os títulos que ainda valem.</p>`)}
      ${panel("O que muda", `<p style="margin-top:0">Agora um personagem tem <b>uma classe e uma trilha</b>. Você responde às duas perguntas como um jogador novo:</p>
        <ul class="small ab-lista"><li>Outra classe? A sua coleção <b>vira a da classe nova</b>, peça por peça, no mesmo grau e nível.</li>
        <li>A trilha nova <b>segue da etapa em que você está</b> na modalidade dela.</li></ul>`)}
      ${rc ? panel("Recomeço limpo", `<ul class="small ab-lista" style="margin:0">${rc.zona ? `<li>${rc.multas ? `${rc.multas} multa${rc.multas > 1 ? "s" : ""} pendente${rc.multas > 1 ? "s" : ""} e a` : "A"} Zona de Penalidade <b>saem</b>.</li>` : ""}
        ${rc.livres ? `<li>${rc.livres} dia${rc.livres > 1 ? "s" : ""} sem missão até ontem <b>não ${rc.livres > 1 ? "são cobrados" : "é cobrado"}</b>.</li>` : ""}<li>XP, nível e Ouro ficam como estão. A sequência recomeça do zero.</li>
        ${isObligated(today()) && !S.days[today()]?.workout?.done ? `<li class="warn"><b>Hoje já conta:</b> entrando agora, a missão de hoje fecha à meia-noite. Se não vai treinar hoje, entre só amanhã.</li>` : ""}</ul>`) : ""}
      <button class="btn primary block ab-ir" data-act="abreClasse">Escolher a classe</button>
      ${copiasPanel()}</div>`; },

  classe: () => `<div class="stack ab">${topo("Qual classe você será?", "Todo caçador tem um jeito de ficar forte. A classe muda a coleção, os poderes e as cores; os treinos, o XP e o Ouro são iguais em todas.")}
      <div>${CLASSES.map(c => cartaClasse(c, `<button class="btn sm ${S.abre.classe === c.id ? "" : "primary"}" data-act="abreEscolheClasse" data-id="${c.id}" aria-label="Escolher ${c.nome}">${S.abre.classe === c.id ? "✔ Escolhida" : "Escolher"}</button>`, S.abre.classe === c.id)).join("")}</div>
      ${S.classeEm && S.abre.tipo === "v2" ? "" : `<p class="small muted center">Você começa como <b>Aprendiz</b>. Ao chegar ao rank D, a classe abre de verdade.</p>`}
      ${cancelar()}</div>`,

  trilha: () => `<div class="stack ab">${topo("Qual trilha você vai percorrer?", "É o seu plano de treino, do zero ao rank S. Uma trilha por personagem; para outra, você cria outro personagem.")}
      ${panel("As 12 trilhas", `<p class="small muted" style="margin-top:0">Nas combinadas, todo treino tem força e corrida juntas, com um rank só: o treino é mais longo.</p>
        ${listaTrilhas(t => `<button class="btn sm ${S.abre.trilha === t.id ? "" : "primary"}" data-act="abreEscolheTrilha" data-id="${t.id}" aria-label="Escolher ${esc(t.nome)}">${S.abre.trilha === t.id ? "✔" : "Escolher"}</button>`)}`)}
      <button class="btn ghost block" data-act="abreClasse">Voltar à classe</button></div>`,

  conferir: () => { const c = classeDe(S.abre.classe), t = trackById(S.abre.trilha), v2 = S.abre.tipo === "v2", v = v2 ? previaVersao2(t.id) : null, aberta = v2 && !!S.classeEm;
    return `<div class="stack ab">${topo("Este é o seu personagem")}
      <div class="classe cc-${c.id}" style="--c:${c.graus.elite.cor}"><div class="cc-palco ab-palco">${cenario(c.id, "D")}<div class="cc-figs">${figClasse(c, 150)}</div></div>
        <div class="cc-txt"><b class="mid">${aberta ? "" : "Aprendiz de "}${c.nome}</b><div class="cc-lema">“${c.palavra}.”</div>
          <p style="margin:6px 0 0">${t.icone} <b>${esc(t.nome)}</b></p><p class="small muted" style="margin:2px 0 0">${esc(t.resumo)}</p></div></div>
      ${panel("De onde você parte", v && !v.medir ? `<p style="margin-top:0">Rank <b style="color:${RANK_COLORS[v.rank]}">${v.rank}</b>, fase <b>${esc(v.fase)}</b>, etapa <b>${v.etapa}</b> de ${v.etapas}: o mesmo ponto da sua ${esc(v.de)}.</p>
          ${t.tags.includes("corrida") && !t.id.startsWith("corrida") ? `<p class="small muted" style="margin-bottom:0">A corrida entra calibrada pelo que você tem corrido.</p>` : ""}`
        : `<p style="margin-top:0">A primeira missão é a <b>Medição de Rank</b>: as provas de todos os ranks da trilha, em dois dias. O rank medido vale na hora.</p>
          <p class="small muted" style="margin-bottom:0">${S.abre.tipo === "personagem" ? "Nível, Ouro, títulos e coleção começam do zero. Peso, medidas, dieta e o resto da pessoa são os mesmos." : "Se preferir, dá para começar do rank E sem medir."}</p>`)}
      <button class="btn primary block ab-ir" data-act="abreConfirmar">${v2 ? "Entrar na 3.0" : S.abre.tipo === "personagem" ? "Criar personagem" : "Despertar"}</button>
      <div class="row"><button class="btn ghost grow" data-act="abreClasse">Mudar a classe</button><button class="btn ghost grow" data-act="abreTrilha">Mudar a trilha</button></div>${cancelar()}</div>`; },

  grandes: () => `<div class="stack ab"><header class="ab-topo"><h1 class="glow">Os seus Grandes Prêmios</h1><p class="muted">O que você vai buscar no mundo real quando vencer cada rank.</p></header>
      ${passoGrandes()}<button class="btn primary block ab-ir" data-act="abreFim">${G.quantos() ? "Começar o jogo" : "Escolher depois"}</button></div>`,
};
export const telaAbertura = passo => (TELAS[passo] || TELAS.classe)();

actions.abreDados = () => { S.abre = { tipo: "novo", passo: "dados" }; save(); window.scrollTo(0, 0); refresh(); };
actions.abreInicio = () => ir("inicio");
actions.abreClasse = () => ir("classe");
actions.abreTrilha = () => ir("trilha");
actions.abreEscolheClasse = ({ id }) => { if (!classeDe(id)) return; S.abre.classe = id; ir(S.abre.trilha ? "conferir" : "trilha"); };
actions.abreEscolheTrilha = ({ id }) => { if (!trackById(id)) return; S.abre.trilha = id; ir(S.abre.classe ? "conferir" : "classe"); };
actions.abreCancelar = async () => {
  if (!await confirmBox("Cancelar", "O personagem novo não é criado, e você volta ao jogo com o de sempre.", "Sair")) return;
  delete S.abre; save(); fim("personagens");
};
// Perfil preenchido (views/perfil.js): segue para a classe
export const depoisDosDados = () => ir("classe");

let indo = false; // evita dois toques no botão enquanto a animação roda
actions.abreConfirmar = async () => {
  const { tipo, classe, trilha } = S.abre; if (indo || !classeDe(classe) || !trackById(trilha)) return;
  if (tipo === "personagem") return criarOutro(classe, trilha);
  indo = true;
  try {
    if (tipo === "v2") converterVersao2(classe, trilha);
    else { S.classe = classe; iniciarTrilha(trilha); personagens(); }
    S.abre = { tipo, passo: "grandes" }; await save();
    await trilhaIniciada(() => {});
  } finally { indo = false; }
  if (!G.faltaEscolher()) return actions.abreFim();
  window.scrollTo(0, 0); refresh();
};
function fim(rota = "inicio") { go(rota); refresh(); document.dispatchEvent(new Event("desperto")); }
actions.abreFim = async () => {
  const novo = S.abre?.tipo === "novo", c = classeDe(S.classe);
  delete S.abre; G.grandes().avisado = today(); save();
  if (novo) await aviso("Você despertou", `<p class="mid glow">Bem-vindo, ${esc(S.profile.nome)}.</p>
    <p>Rank <b>E</b> · Nível 1 · <b>Aprendiz de ${c.nome}</b>.</p>
    <p class="small">A primeira missão é ${S.track.startDate > today() ? `<b>amanhã</b>, ${fmtDate(S.track.startDate)}` : "<b>hoje</b>"}.</p>
    <p class="small muted">Até lá: monte a dieta padrão em Comida e cadastre a sua casa no Perfil (é dela que o ponto do treino mede a distância).</p>`, { botao: "Começar" });
  fim();
};
async function criarOutro(classe, trilha) {
  const importado = S.abre.importado, p = criarPersonagem(classe, trilha), nome = `${classeDe(classe).nome}, ${trackById(trilha).nome}`;
  delete S.abre;
  if (importado && trocarHoje(p.id)) { // backup restaurado com "não": o novo começa já, e o do backup fica guardado
    await save(); await trilhaIniciada(() => {});
    return fim();
  }
  save();
  const motivo = motivoSemTroca();
  if (motivo) { fim("personagens"); return aviso("Personagem criado", `<p><b>${esc(nome)}</b> está no Salão, esperando.</p><p class="small muted">${motivo}</p>`); }
  fim("personagens");
  if (await confirmBox("Personagem criado", `${nome} está no Salão. Quer entrar com ele amanhã? O de agora fica guardado, sem missão e sem perder nada.`, "Entrar amanhã") && pedirTroca(p.id)) {
    save(); refresh(); toast(`Amanhã, ${fmtDate(addDays(today(), 1))}, o dia começa com ele.`, 4000);
  }
}
