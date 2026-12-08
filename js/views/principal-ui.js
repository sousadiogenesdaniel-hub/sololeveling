// Telas da trilha principal (2.5): escolher a principal, promover uma secundária e trocar para uma de rank menor.
// As regras ficam em principal.js.
import { actions, refresh } from "../core.js";
import { S, save } from "../store.js";
import { esc, today, $ } from "../util.js";
import { modal, toast, showEvents } from "../ui.js";
import { RANK_ORDER, reconhecido, rankTrilhaIdx, rankLegadoIdx } from "../rank.js";
import { trackById, ativas, CONF_DIAS } from "../tracks.js";
import { principalId, precisaEscolherPrincipal, tornarPrincipal, perdasAcima, rankAoPromover, rotuloRank, nomeTrilha, MINIMO } from "../principal.js";
import { COMANDANTES } from "../sombras.js";
import { mostrarClasseSePreciso } from "./recompensas-ui.js";

// Janela de sim/não com HTML no corpo
const escolher = (titulo, html, sim, nao = "Cancelar") => new Promise(res => {
  const o = modal(`<div class="ptitle"><h2>${esc(titulo)}</h2></div>${html}
    <div class="row" style="margin-top:12px"><button class="btn ghost grow" data-close>${esc(nao)}</button>
    <button class="btn primary grow" id="pr-sim">${esc(sim)}</button></div>`, { onClose: () => res(false) });
  $("#pr-sim", o).onclick = () => { o.remove(); res(true); };
});

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
export function textoPremios(pr) {
  if (!pr || (!pr.comandantes.length && !pr.corpos)) return "";
  const l = [pr.comandantes.length ? `${pr.comandantes.length > 1 ? "Comandantes" : "Comandante"} ${pr.comandantes.map(k => COMANDANTES[k].nome).join(", ")} no Exército` : "",
    pr.corpos ? `${plural(pr.corpos, "corpo de feito que estava retido", "corpos de feitos que estavam retidos")} na trilha` : ""].filter(Boolean);
  return `<p class="small glow">Prêmios da principal: ${l.join(" · ")}.</p>`;
}
function listaPerdas(l) {
  const it = [];
  if (l.classe) it.push("a classe");
  if (l.sombras.length) it.push(plural(l.sombras.length, "sombra do Exército", "sombras do Exército"));
  if (l.corpos.length) it.push(plural(l.corpos.length, "corpo esperando extração", "corpos esperando extração"));
  if (l.itens.length) it.push(`${plural(l.itens.length, "item", "itens")} do Arsenal${l.itens.some(i => i.base === "manto-necromante") ? " (com o Manto e o HP)" : ""}`);
  return it.length ? `<ul class="small" style="text-align:left">${it.map(x => `<li>${x}</li>`).join("")}</ul>` : `<p class="small muted">Nada do que você tem foi ganho acima desse rank.</p>`;
}
const resumoPerdas = p => [p.classe ? "a classe" : "", p.sombras ? plural(p.sombras, "sombra", "sombras") : "", p.corpos ? plural(p.corpos, "corpo", "corpos") : "",
  p.itens ? plural(p.itens, "item", "itens") : ""].filter(Boolean).join(", ");

// Confirma e torna a trilha id a principal. Promoção (rank igual ou maior): tudo fica. Rank menor: aviso das perdas.
export async function trocarPrincipal(id, { promocao = false } = {}) {
  const tr = trackById(id), primeira = precisaEscolherPrincipal() || !S.principal;
  const atual = principalId(), r0 = primeira ? rankLegadoIdx() : reconhecido(atual);
  const novo = rankAoPromover(id, r0), sobe = rankTrilhaIdx(id) >= r0, fase = rankTrilhaIdx(id);
  const d = S.days[today()];
  if ([d?.workout, d?.treino2].some(w => w?.in && !w.done)) { toast("Termine ou cancele o treino em andamento primeiro.", 4000); return false; }
  const outra = atual && atual !== id ? atual : null;
  let ok;
  if (sobe) {
    ok = await escolher(promocao ? "Trocar a trilha principal?" : `${tr.nome} como principal`, `
      ${promocao ? `<p>A <b>${tr.nome}</b> chegou ao rank <b>${rotuloRank(id)}</b>, ${fase > r0 ? "acima do" : "o mesmo"} da sua principal${outra ? ` (${nomeTrilha(outra)}, rank ${RANK_ORDER[r0]})` : ""}. Quer que ela seja a principal?</p>` : ""}
      <p>${primeira ? "<b>Tudo o que você tem fica</b>" : "Trocando, <b>tudo o que você tem fica</b>"}${outra ? `, e a ${nomeTrilha(outra)} continua como secundária` : ""}.</p>
      <p class="small">A ${tr.nome} recebe agora o que teria ganho se fosse a principal desde sempre: ${novo >= 1 && !S.classe ? "a escolha de classe, " : ""}o comandante de cada rank que você ainda não tem e os corpos dos feitos dela que estavam retidos.</p>
      ${novo < fase ? `<p class="small warn">O rank ${RANK_ORDER[fase]} dela é provisório: o seu rank entra no <b>${RANK_ORDER[novo]}</b> e sobe um degrau a cada ${CONF_DIAS} dias, pela Dungeon de Rank de confirmação, até o ${RANK_ORDER[fase]}.</p>` : ""}
      ${promocao ? `<p class="small muted">Se continuar como secundária, o Sistema pergunta de novo quando ela passar de rank.</p>` : ""}`,
      "Tornar principal", promocao ? "Continuar como secundária" : "Cancelar");
  } else {
    ok = await escolher(`Trocar para ${tr.nome}?`, `
      <p class="warn">A ${tr.nome} está no rank <b>${RANK_ORDER[novo]}</b>, abaixo do seu rank atual (<b>${RANK_ORDER[r0]}</b>).</p>
      <p>Trocando, você perde tudo o que ganhou acima do rank ${RANK_ORDER[novo]}${novo === 0 ? ", e volta a ser Humano" : ""}:</p>${listaPerdas(perdasAcima(novo))}
      <p class="small">Ficam: XP, nível, Ouro, sequência, títulos e recordes.</p>
      ${outra ? `<p class="small">A <b>${nomeTrilha(outra)}</b> será <b>encerrada</b> e volta à estaca zero. Dá para treiná-la de novo depois, começando pela Medição de Rank; o Sistema só pergunta se você quer trocar de novo quando ela passar de rank.</p>` : ""}
      <p class="small muted">Para não perder nada, siga com a ${tr.nome} como secundária: quando ela alcançar o rank da principal, o Sistema pergunta se você quer trocar.</p>`,
      "Trocar e perder", "Cancelar");
  }
  if (!ok) return false;
  const res = tornarPrincipal(id);
  save(); refresh();
  const min = MINIMO[reconhecido(id)];
  await showEvents("Trilha principal", [res.ev], `<p class="mid glow">${tr.icone} ${tr.nome}</p>
    ${res.perdas ? `<p class="small warn">Perdeu: ${resumoPerdas(res.perdas) || "nada"}.</p>` : ""}
    ${res.encerrada ? `<p class="small">A ${nomeTrilha(res.encerrada)} foi encerrada. Para treiná-la de novo, inicie-a no Perfil: ela começa pela Medição de Rank.</p>` : ""}
    ${textoPremios(res.premios)}
    ${res.degraus ? `<p class="small">Próximo degrau: Dungeon de Rank de confirmação em ${CONF_DIAS} dias.</p>` : ""}
    ${ativas().length > 1 && min ? `<p class="small muted">Mínimo de ${min} treinos da principal por semana.</p>` : ""}`);
  await mostrarClasseSePreciso();
  return true;
}
// A secundária subiu de rank e alcançou (ou passou) a principal
export const perguntarPromocao = id => trocarPrincipal(id, { promocao: true });
actions.tornarPrincipal = ({ id }) => trocarPrincipal(id);

// Primeira escolha (2.5, ou depois de encerrar a principal com 2+ trilhas)
export function escolherPrincipalModal() {
  return new Promise(res => {
    const sug = principalId(), r = RANK_ORDER[rankLegadoIdx()];
    const o = modal(`<div class="ptitle"><h2>Trilha principal</h2></div>
      <p class="small">[ AVISO DO SISTEMA ] Uma trilha é a <b>principal</b>; as outras são secundárias.</p>
      <ul class="small" style="padding-left:18px;margin:0 0 8px">
        <li>Só a principal dá o rank do jogador, a classe, os comandantes, os corpos de feitos (recordes e marcos) e os itens.</li>
        <li>Secundária: vale a missão, dá XP, Ouro, sequência, o rank e os títulos dela. Dungeon de Rank vencida nela: +250 XP e +150 Ouro.</li>
        <li>Treinos da principal por semana: no mínimo 4 abaixo do rank C, 2 no C e nenhum do B em diante.</li></ul>
      <ul class="list">${ativas().map(id => { const tr = trackById(id);
        return `<li><span style="font-size:1.4rem">${tr.icone}</span><span class="grow"><b>${tr.nome}</b> · rank ${RANK_ORDER[rankTrilhaIdx(id)]}${id === sug ? `<br><span class="small glow">sugerida</span>` : ""}</span>
          <button class="btn sm ${id === sug ? "primary" : ""}" data-pri="${id}">Principal</button></li>`; }).join("")}</ul>
      <p class="small muted">Seu rank hoje é ${r}. Escolher uma trilha de rank menor é uma troca com perdas (o Sistema mostra antes).</p>
      <button class="btn ghost block" data-close>Depois (escolho no Perfil)</button>`, { onEnd: res });
    o.querySelectorAll("[data-pri]").forEach(b => b.onclick = async () => { o._fim = null; o.remove(); await trocarPrincipal(b.dataset.pri); res(); });
  });
}
actions.escolherPrincipal = () => escolherPrincipalModal();
export async function avisoPrincipal() {
  if (!precisaEscolherPrincipal() || document.querySelector(".fx")) return false;
  await escolherPrincipalModal();
  return true;
}
