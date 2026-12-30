// Salão de Personagens: quem está logado, a troca para o dia seguinte e a criação de outro. Regras em js/personagens.js.
import { views, actions, refresh } from "../core.js";
import { S, save } from "../store.js";
import { today, addDays, esc, fmt, fmtDate } from "../util.js";
import { header, panel, toast, modal, closeModal, confirmBox, aviso, ouroIco } from "../ui.js";
import { RANK_COLORS } from "../fx.js";
import { cenario } from "../arte/cenarios.js";
import { figClasse } from "./recompensas-ui.js";
import { personagens, ficha, motivoSemTroca, emAberto, pedirTroca, trocaPedida, apagarNovo } from "../personagens.js";

const dm = d => fmtDate(d, { day: "2-digit", month: "2-digit" });
const nomeDe = f => `${f.desperto ? "" : "Aprendiz de "}${f.classe?.nome || "Sem classe"}`;
function cartao(f, botao = "") {
  const tr = trocaPedida(), vem = tr?.para === f.id, c = f.classe;
  return `<article class="classe pg ${f.eu ? "pg-eu" : ""} cc-${c?.id || "necromante"}" style="--c:${c?.graus.elite.cor || "var(--glow)"}">
    <div class="cc-palco pg-palco">${c ? cenario(c.id, "D") : ""}<div class="cc-figs">${c ? figClasse(c, 104) : ""}</div>
      <span class="pg-rk" style="--rk:${RANK_COLORS[f.rank]}"><b>${f.rank}</b></span></div>
    <div class="cc-txt"><div class="row between" style="align-items:flex-start"><b class="mid">${nomeDe(f)}</b>${f.eu ? `<span class="chip ok">Logado</span>` : vem ? `<span class="chip warn">Entra ${dm(tr.vale)}</span>` : f.novo ? `<span class="chip">Novo</span>` : ""}</div>
      <div>${f.trilha ? `${f.trilha.icone} ${esc(f.trilha.nome)}` : "Sem trilha"}</div>
      <div class="small muted num">Nível ${f.nivel} · ${ouroIco()} ${fmt(Math.round(f.ouro))} · ${f.missoes} miss${f.missoes === 1 ? "ão" : "ões"}</div>
      ${f.novo && !f.eu ? `<div class="small muted">Começa pela Medição de Rank</div>` : f.visto ? `<div class="small muted">Jogou pela última vez em ${dm(f.visto)}</div>` : ""}${botao}</div></article>`;
}

views.personagens = () => {
  const l = personagens().map(ficha).sort((a, b) => b.eu - a.eu), tr = trocaPedida(), motivo = motivoSemTroca();
  const botao = f => f.eu ? "" : tr?.para === f.id ? `<button class="btn block" data-act="desistirTroca">Desistir da troca</button>`
    : `<button class="btn primary block" data-act="trocarPersonagem" data-id="${f.id}" ${motivo || tr ? "disabled" : ""}>Entrar com ele amanhã</button>
      ${f.novo ? `<button class="btn ghost sm block" style="margin-top:6px" data-act="apagarPersonagem" data-id="${f.id}">Apagar (ainda não jogou)</button>` : ""}`;
  return `${header()}<div class="stack">
    ${tr ? panel("Troca pedida", `<p style="margin:0">Amanhã, <b>${fmtDate(tr.vale)}</b>, o dia começa com <b>${nomeDe(ficha(personagens().find(p => p.id === tr.para)))}</b>. Dá para desistir até as 23:59 de hoje.</p>`, "good") : ""}
    ${panel("Salão de Personagens", `${l.map(f => cartao(f, botao(f))).join("")}
      ${l.length > 1 && motivo && !tr ? `<p class="small warn">${motivo}</p>` : ""}
      <button class="btn block" data-act="novoPersonagem">+ Criar outro personagem</button>`)}
    ${panel("Como funciona", `<ul class="small ab-lista" style="margin-top:0"><li>Um personagem é <b>uma classe e uma trilha</b>. Cada um tem o próprio rank, nível, XP, Ouro, sequência, títulos, coleção, Artefatos e dungeons.</li>
      <li>Peso, medidas, fotos, dieta, Condição, Salão do Saber, diário, viagem, descanso, multas e Grandes Prêmios são seus, em todos eles.</li>
      <li>A troca abre <b>depois da missão do dia</b> (ou num dia sem missão, ou em viagem), vai até as 23:59 e vale no dia seguinte.</li>
      <li>Quem está fora não tem missão nem penalidade e não perde nada.</li>
      <li>Na Zona de Penalidade não dá para trocar: quem falhou é quem paga.</li></ul>`)}</div>`;
};
actions.trocarPersonagem = async ({ id }) => {
  const p = personagens().find(x => x.id === id), motivo = motivoSemTroca(); if (!p) return;
  if (motivo) return aviso("Troca fechada", `<p>${motivo}</p>`);
  const corre = emAberto(), f = ficha(p);
  if (!await confirmBox("Trocar de personagem", `Amanhã, ${fmtDate(addDays(today(), 1))}, o dia começa com ${nomeDe(f)} (${f.trilha.nome}). O de agora fica guardado, sem missão e sem perder nada.${corre.length ? ` Só uma coisa não espera: ${corre.join(" e ")}.` : ""}`, "Pedir a troca")) return;
  if (!pedirTroca(id)) return toast("A troca não está aberta agora.");
  save(); refresh(); toast("Troca pedida para amanhã.");
};
actions.desistirTroca = () => { delete S.troca; save(); refresh(); toast("Troca cancelada."); };
actions.apagarPersonagem = async ({ id }) => {
  if (!await confirmBox("Apagar personagem", "Ele ainda não jogou nenhum dia: some do Salão.", "Apagar")) return;
  apagarNovo(id); save(); refresh();
};
actions.novoPersonagem = () => { S.abre = { tipo: "personagem", passo: "classe" }; save(); window.scrollTo(0, 0); refresh(); };

// O salão na entrada: na primeira abertura do dia, com mais de um personagem
export function salaoDeEntrada() {
  if (personagens().length < 2 || S.salaoDia === today() || document.querySelector(".overlay, .fx, .ritual")) return Promise.resolve(false);
  S.salaoDia = today(); save();
  const l = personagens().map(ficha).sort((a, b) => b.eu - a.eu);
  return new Promise(res => {
    const o = modal(`<div class="ptitle"><h2>Salão de Personagens</h2></div>
      ${l.map(f => cartao(f, f.eu ? `<button class="btn primary block" data-close style="margin-top:8px">Entrar</button>` : "")).join("")}
      <a class="btn ghost block" href="#/personagens" data-salao>Trocar de personagem</a>`, { onEnd: () => res(true) });
    o.querySelector("[data-salao]").onclick = () => closeModal();
  });
}
// Depois da virada do dia: a troca aconteceu, ou caiu porque o dia acabou em penalidade
export async function contarTroca({ chegou, caiu }) {
  if (caiu) await aviso("A troca não aconteceu", `<p>O dia do pedido terminou com falta, e a <b>Zona de Penalidade</b> prende você a este personagem até sair dela.</p>`);
  if (chegou) await aviso("Troca de personagem", `<div style="display:grid;place-items:center">${figClasse(chegou.classe, 150)}</div>
    <p class="mid glow">${nomeDe(chegou)}</p><p>${esc(chegou.trilha?.nome || "")} · rank <b style="color:${RANK_COLORS[chegou.rank]}">${chegou.rank}</b> · nível ${chegou.nivel}</p>
    <p class="small muted">${chegou.medir ? "A primeira missão dele é a <b>Medição de Rank</b>." : "A missão de hoje é a dele, de onde ele parou."}</p>`, { botao: "Entrar" });
}
