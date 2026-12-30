// Passe de viagem (2.6.9, app Android 2.6): libera Netflix, Crunchyroll e Prime Video numa janela de até 10 h dentro
// do toque de recolher (20h às 8h). Precisa ser agendado pelo menos 2 h antes de começar (o Android confere com o
// próprio relógio e recusa o que chegar em cima da hora). Até 2 por mês. Na Zona de Penalidade só vale com o
// modo viagem ligado (3.0); sem ele, o bloqueio total vence.
// Prova: modo viagem em algum dia entre a noite do passe e o dia seguinte ao fim. Sem isso, o Sistema cobra.
import { S } from "./store.js";
import { today, addDays, iso, fmtShort } from "./util.js";
import { emViagemDia, grant } from "./game.js";

export const PASSE = { porMes: 2, maxHoras: 10, antecedenciaH: 2, multaXp: 200, multaOuro: 200, apps: "Netflix, Crunchyroll e Prime Video" };
const INICIO_H = 20, FIM_H = 8;

const lista = () => (S.passes ||= []);
const mes = d => d.slice(0, 7);
const hm = s => { const [h, m] = String(s).split(":").map(Number); return { h, m }; };
// "22:30" na noite que começa em `noite` → ms (antes das 8h é o dia seguinte)
function emMs(noite, hora) {
  const { h, m } = hm(hora);
  const manha = h < FIM_H || (h === FIM_H && m === 0); // de madrugada (até 08:00) já é o dia seguinte
  const d = new Date(`${manha ? addDays(noite, 1) : noite}T00:00:00`);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}
export const inicioNoite = noite => new Date(`${noite}T${INICIO_H}:00:00`).getTime();
// a noite em andamento (de madrugada ainda é a noite de ontem)
export const noiteAtual = (agora = Date.now()) => new Date(agora).getHours() < FIM_H ? addDays(today(), -1) : today();
export const HORAS = (() => { const h = []; for (let i = 0; i <= 24; i++) { const m = (INICIO_H * 60 + i * 30) % 1440; h.push(`${String(m / 60 | 0).padStart(2, "0")}:${m % 60 ? "30" : "00"}`); } return h; })();
/** Primeiro início possível nessa noite (de 30 em 30 min, com a antecedência), ou null */
export function primeiroInicio(noite, agora = Date.now()) {
  return HORAS.slice(0, -1).find(h => emMs(noite, h) >= agora + PASSE.antecedenciaH * 3600e3) || null;
}
const fimDia = p => iso(new Date(p.ate));

export const passesNoMes = noite => lista().filter(p => p.status !== "cancelado" && mes(p.noite) === mes(noite)).length;
export const passeDaNoite = noite => lista().find(p => p.noite === noite && p.status !== "cancelado");
/** Passes que o Android precisa conhecer (ainda não acabaram) */
export const passesParaAndroid = (agora = Date.now()) =>
  lista().filter(p => p.status !== "cancelado" && p.ate > agora).map(({ id, noite, de, ate }) => ({ id, noite, de, ate }));
export const passesVisiveis = () => lista().filter(p => p.status !== "cancelado" && p.noite >= addDays(today(), -10))
  .sort((a, b) => a.de - b.de);

/** Noites que ainda dá para agendar (com pelo menos um início possível depois da antecedência) */
export function noitesDisponiveis(agora = Date.now()) {
  const out = [], n0 = noiteAtual(agora);
  for (let i = 0; i < 7; i++) {
    const n = addDays(n0, i);
    if (!primeiroInicio(n, agora) || passeDaNoite(n) || passesNoMes(n) >= PASSE.porMes) continue;
    out.push(n);
  }
  return out;
}

/** Cria o passe. Devolve { passe } ou { erro } */
export function agendarPasse(noite, deH, ateH, agora = Date.now()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(noite) || !/^\d{2}:\d{2}$/.test(deH) || !/^\d{2}:\d{2}$/.test(ateH)) return { erro: "Preencha a noite e os horários." };
  const dentro = s => { const { h } = hm(s); return h >= INICIO_H || h < FIM_H || s === "08:00"; };
  if (!dentro(deH) || deH === "08:00") return { erro: "O início precisa ser entre 20:00 e 07:59." };
  if (!dentro(ateH)) return { erro: "O fim precisa ser entre 20:00 e 08:00." };
  const de = emMs(noite, deH), ate = emMs(noite, ateH);
  if (ate <= de) return { erro: "O fim precisa ser depois do início." };
  if (ate - de > PASSE.maxHoras * 3600e3) return { erro: `O passe vale no máximo ${PASSE.maxHoras} horas.` };
  if (de < agora + PASSE.antecedenciaH * 3600e3) {
    const p = primeiroInicio(noite, agora);
    return { erro: `O passe precisa ser agendado pelo menos ${PASSE.antecedenciaH} h antes de começar${p ? ` (nessa noite, início a partir das ${p})` : ""}.` };
  }
  if (passeDaNoite(noite)) return { erro: "Já existe um passe para essa noite." };
  if (passesNoMes(noite) >= PASSE.porMes) return { erro: `Limite de ${PASSE.porMes} passes por mês.` };
  const passe = { id: "p" + agora, noite, de, ate, criado: agora, status: "agendado" };
  lista().push(passe);
  return { passe };
}

/** Cancela antes de começar (depois de começar, não dá: o passe já foi usado) */
export function cancelarPasse(id, agora = Date.now()) {
  const p = lista().find(x => x.id === id);
  if (!p || p.status !== "agendado" || agora >= p.de) return false;
  p.status = "cancelado";
  return true;
}

// Recomeço limpo: o passe cujo prazo acabou entre o backup e a chegada na 3.0 sai sem conferir a viagem (o backup não sabe dela)
export function passesDoRecomeco() { for (const p of lista()) if (p.status === "agendado" && addDays(fimDia(p), 1) < today()) p.status = "cancelado"; }

/** Confere os passes: modo viagem entre a noite e o dia seguinte ao fim → ok; passou o prazo sem viagem → cobra. */
export function acertarPasses() {
  let mudou = false;
  const hoje = today();
  for (const p of lista()) {
    if (p.status !== "agendado" || hoje < p.noite) continue;
    const prazo = addDays(fimDia(p), 1);
    let viagem = false;
    for (let d = p.noite; d <= prazo && d <= hoje; d = addDays(d, 1)) if (emViagemDia(d)) { viagem = true; break; }
    if (viagem && Date.now() >= p.de) { p.status = "ok"; mudou = true; continue; }
    if (!viagem && hoje > prazo) {
      p.status = "cobrado"; mudou = true;
      grant(-PASSE.multaXp, -PASSE.multaOuro, `Passe de viagem sem viagem (noite de ${fmtShort(p.noite)}): o modo viagem não foi ativado`);
    }
  }
  // guarda só os últimos meses
  const corte = addDays(hoje, -120);
  if (lista().some(p => p.noite < corte)) { S.passes = lista().filter(p => p.noite >= corte); mudou = true; }
  return mudou;
}
