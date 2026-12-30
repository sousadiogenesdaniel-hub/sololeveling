// Orquestra as recompensas: o que acontece ao concluir a missão, o botão Impulso e a primeira inicialização.
import { S, save } from "./store.js";
import { today } from "./util.js";
import { grant, R, kcalEsforco, somarGasto } from "./game.js";
import { pr } from "./tracks.js";
import { abrirBau, bonus, bonusEquip, eventoHp, HP } from "./premios.js";
import { crescerSombras, invocacaoHoje, poderesHoje } from "./colecao.js";
import { K, desperto, chefeDe, poderEquipado } from "./classes.js";
import { checarMarcos, checarConquistas } from "./conquistas.js";
import { finalizarCampo } from "./portoes.js";
import { aPremiar } from "./saber.js";

// Os efeitos dos poderes chamados (ver os tipos em classes.js) somados num só, para a missão e o baú
const MINIMOS = ["comum", "raro", "epico", "lendario"];
const maior = (a, b) => MINIMOS.indexOf(b) > MINIMOS.indexOf(a) ? b : a;
export function somarEfeitos(poderes, sorteio = Math.random) {
  const e = { xpPct: 0, ouroPct: 0, bauPct: 0, bauMin: "comum", rolagens: 1, sorte: 0, segundoBau: null, criticos: [] };
  for (const { ef, nome, poder } of poderes) {
    e.xpPct += ef.xpPct || 0; e.ouroPct += ef.ouroPct || 0; e.bauPct += ef.bauPct || 0; e.sorte += ef.sorte || 0;
    if (ef.bauMin) e.bauMin = maior(e.bauMin, ef.bauMin);
    if (ef.rolagens) e.rolagens = Math.max(e.rolagens, ef.rolagens);
    if (ef.segundoBau) e.segundoBau = maior(e.segundoBau || "comum", ef.segundoBau === true ? "comum" : ef.segundoBau);
    if (ef.critico) {
      const c = { ...ef.critico, nome, poder, acertou: sorteio() < ef.critico.chance };
      if (c.acertou) e[c.alvo === "xp" ? "xpPct" : "bauPct"] += (c.mult - 1) * 100;
      e.criticos.push(c);
    }
  }
  return e;
}

// Depois de completeWorkout: bênçãos, o poder chamado, Ouro da coleção, bônus do Salão dos Artefatos (arma e anel), a energia da
// classe, crescimento da coleção, marcos, títulos e o Baú do Sistema (sorteado agora; a animação só revela).
export function posMissao(w, date = today()) {
  const ev = [], linhas = [], t = K().t;
  if (S.buffs?.xpDobro) { ev.push(grant(R.treinoXp, 0, "Bênção do baú: XP em dobro")); delete S.buffs.xpDobro; }
  const inv = invocacaoHoje(date), poderes = poderesHoje(date), ef = somarEfeitos(poderes);
  const quem = f => poderes.filter(f).map(p => p.nome).join(", ");
  const xpDe = quem(p => p.ef.xpPct || (p.ef.critico?.alvo === "xp" && ef.criticos.some(c => c.nome === p.nome && c.acertou)));
  if (ef.xpPct || ef.ouroPct) ev.push(grant(Math.round(R.treinoXp * ef.xpPct / 100), Math.round(R.treinoOuro * ef.ouroPct / 100),
    `${K().ativo.nome} · ${xpDe}${ef.criticos.some(c => c.acertou && c.alvo === "xp") ? ": golpe crítico" : ""}`, date));
  const b = bonus();
  if (b.ouroSombras) ev.push(grant(0, b.ouroSombras, t.ouro, date));
  ev.push(...bonusEquip(R.treinoXp + (w.full ? R.completoXp : 0), R.treinoOuro, "na missão", date));
  const hp = eventoHp(HP.missao, `${K().item.nome}: missão cumprida`); if (hp) ev.push(hp);
  if (desperto() && S.sombras?.length) linhas.push(t.cresceu(S.sombras.length));
  const cres = crescerSombras();
  const sorte = b.sorteTotal + (w.hit ? 5 : 0) + ef.sorte, ouroX = 1 + ef.bauPct / 100;
  const bau = abrirBau({ sorte, minimo: ef.bauMin, ouroX, rolagens: ef.rolagens });
  const bau2 = ef.segundoBau ? abrirBau({ sorte, minimo: ef.segundoBau, motivo: "Segundo baú" }) : null;
  const guarda = x => x && { raridade: x.raridade, premios: x.premios, ouro: x.ouro };
  for (const c of ef.criticos) if (!c.acertou) linhas.push(`${c.poder}: hoje o crítico não veio`);
  S.days[date].bau = { ...guarda(bau), aberto: false, ...(bau2 ? { segundo: guarda(bau2) } : {}), ...(inv ? { invocacao: inv.cmd } : {}),
    ...(ef.criticos.length ? { criticos: ef.criticos.map(({ alvo, mult, acertou, nome, poder }) => ({ alvo, mult, acertou, nome, poder })) } : {}) };
  // Tábua de Esmeralda: guarda o que foi pago para poder trocar a escolha depois
  const comEscolha = poderes.filter(p => p.escolha != null && chefeDe(p.cmd).opcoes.every(o => !o.ef.bauMin));
  if (comEscolha.length && poderEquipado("reescolher")) S.days[date].escolhas = comEscolha.map(p => ({ cmd: p.cmd, i: p.escolha, bruto: bau.bruto }));
  const campo = finalizarCampo(date); // atividade longa feita antes da missão: a Dungeon de Campo fecha agora
  if (campo) { ev.push(...campo.eventos); linhas.push("Dungeon de Campo vencida"); }
  const marcos = checarMarcos();
  const titulos = checarConquistas();
  save();
  return { ev, linhas, bau, bau2, criticos: ef.criticos, marcos, titulos, niveis: cres.niveis, evolucoes: cres.evolucoes, campo };
}

// Material do Salão do Saber concluído: o prêmio de uma missão (XP, Ouro e um baú com a sorte de sempre). Não conta como
// missão na etapa, na sequência nem nos títulos. Devolve [{ m, eventos, bau }].
export function premiarMateriais() {
  const l = aPremiar().map(m => {
    m.premiadoEm = today();
    const ev = grant(R.treinoXp, R.treinoOuro, `Material concluído: ${m.nome}`), bau = abrirBau({ sorte: bonus().sorteTotal, motivo: "Baú do Salão do Saber" });
    return { m, eventos: [ev], bau };
  });
  if (l.length) save();
  return l;
}

// ---- Tábua de Esmeralda: trocar a escolha do poder 1 vez, mesmo depois de ver o prêmio ----------------------
// Vale no mesmo dia. A diferença entre as duas opções entra (ou sai) na hora.
export const escolhasAbertas = (date = today()) => poderEquipado("reescolher") ? (S.days[date]?.escolhas || []).filter(e => !e.trocou) : [];
export function trocarEscolha(cmd, i, date = today()) {
  const e = escolhasAbertas(date).find(x => x.cmd === cmd), k = chefeDe(cmd);
  if (!e || e.i === i || !k.opcoes[i]) return null;
  const vale = ({ ef }) => ({ xp: R.treinoXp * (ef.xpPct || 0) / 100, ouro: R.treinoOuro * (ef.ouroPct || 0) / 100 + e.bruto * (ef.bauPct || 0) / 100 });
  const de = vale(k.opcoes[e.i]), para = vale(k.opcoes[i]);
  e.i = i; e.trocou = true;
  if (S.invocacao?.escolhas) S.invocacao.escolhas[cmd] = i;
  const ev = grant(Math.round(para.xp - de.xp), Math.round(para.ouro - de.ouro), `${poderEquipado("reescolher").nome}: ${k.opcoes[i].nome}`, date);
  save();
  return ev;
}

// Baú da missão de hoje ainda não aberto (o app foi fechado antes da animação)
export const bauPendente = (date = today()) => { const b = S.days[date]?.bau; return b && !b.aberto ? b : null; };
export function marcarBauAberto(date = today()) { if (S.days[date]?.bau) { S.days[date].bau.aberto = true; save(); } }

// ---- Impulso ----------------------------------------------------------------------------------
// Bateu a vontade de um vício: o Sistema dá na hora um desafio curto, ajustado aos seus máximos.
// Os 3 primeiros do dia dão XP; todos contam no contador "Impulsos vencidos".
export const IMPULSO = { xp: 15, xpPorDia: 3 };
const desafios = () => {
  const q = (k, d, min) => Math.max(min, Math.round((pr(k) || d) * .8));
  return [
    { txt: `${q("flexoes", 12, 10)} flexões`, seg: 45 },
    { txt: `${q("agachamentos", 30, 20)} agachamentos`, seg: 45 },
    { txt: `${q("abdominais", 25, 20)} abdominais`, seg: 45 },
    { txt: `${q("prancha", 40, 30)} segundos de prancha`, seg: q("prancha", 40, 30) },
    { txt: "50 polichinelos", seg: 45 },
    { txt: "20 afundos (10 em cada perna)", seg: 45 },
    { txt: "Caminhada rápida de 10 minutos, com o celular no bolso", seg: 600 },
  ];
};
export const impulso = () => (S.impulso ||= { total: 0, dias: {} });
export function novoImpulso(trocar = false) {
  const im = impulso(), lista = desafios();
  const atual = trocar && im.atual ? lista.filter(d => d.txt !== im.atual.txt) : lista;
  im.atual = { ...atual[Math.floor(Math.random() * atual.length)], inicio: Date.now(), trocou: trocar || false };
  save();
  return im.atual;
}
export function vencerImpulso() {
  const im = impulso(), a = im.atual;
  if (!a || (Date.now() - a.inicio) / 1000 < a.seg) return null;
  delete im.atual;
  im.total++; im.dias[today()] = (im.dias[today()] || 0) + 1;
  somarGasto(today(), "impulso", kcalEsforco(today(), a.seg / 60, a.seg >= 600 ? 4.3 : 8)); // caminhada rápida: MET 4,3
  const ev = im.dias[today()] <= IMPULSO.xpPorDia ? [grant(IMPULSO.xp, 0, "Impulso vencido")] : [];
  const titulos = checarConquistas();
  save();
  return { ev, total: im.total, titulos };
}

// Primeira vez com as recompensas: marcos e títulos já conquistados entram sem festa (os corpos dos marcos ficam
// esperando a classe).
export function iniciarRecompensas() {
  if (S.recompensasV) return false;
  S.recompensasV = 1;
  checarMarcos();
  checarConquistas();
  (S.recordes || []).forEach(r => { r.visto = true; });
  save();
  return true;
}
