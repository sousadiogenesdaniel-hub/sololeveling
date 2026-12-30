// Portões (dungeons): um por semana do jogo, num dia sorteado e sem aviso, com o desafio montado pelo motor
// (motor-dungeon.js): exercícios da trilha, volume pelos seus máximos e tempo pelo volume. Normal (opcional), Vermelho
// (caça o ponto fraco; depois de entrar, tem que terminar) e, mais raro, Emergência (obrigatório, curto e intenso:
// ignorar ou falhar custa como uma falta, mas sem Zona de Penalidade nem multa).
import { S } from "./store.js";
import { today, addDays, uid } from "./util.js";
import { possui } from "./premios.js";
import { weekStart, isRestDay, inPenalty, levelInfo, grant, RANK_ORDER, campoDe, kcalForca, somarGasto, weightOn, emViagemDia } from "./game.js";
import { pr, currentPhase, testKey, temTag, ehCarga, ehTempo } from "./tracks.js";
import { gerarDungeon, pedeEquip, ajustar, estrada, forcaCorredor, maximo, lerJogador, MOTOR } from "./motor-dungeon.js";
import { premioAtrasado } from "./atrasados.js";
import { novoCorpo } from "./feitos.js";
import { abrirBau, bonus, bonusEquip, darItem, sortearItemPortao, candidatoItem, itemNomeado, eventoHp, HP, RAR, itemBase } from "./premios.js";
import { K, poderEquipado } from "./classes.js";

export const TIPOS = {
  normal: { nome: "Dungeon", cor: "#3fb8ff", xp: 100, chance: .73 },
  vermelho: { nome: "Red Dungeon", cor: "#ff2e4d", xp: 200, chance: .15 },
  emergencia: { nome: "Dungeon de Emergência", cor: "#ff7a1a", xp: 100, chance: .12 },
};
export const PENA = { vermelho: { xp: -50, ouro: 0 }, emergencia: { xp: -150, ouro: -50 } };
// Dificuldade: sorteada quando a dungeon abre e revelada na entrada, com o desafio. Muda o volume e a folga de tempo (ver
// VOLUME e DENSIDADE no motor). Comum 50% / Difícil 35% / Brutal 15%; a Red nunca é Comum (60% / 40%). Difícil e Brutal
// pagam mais XP e dão mais sorte no baú.
export const DIF = {
  comum: { nome: "Comum", xp: 1, sorte: 0, cor: "#9aa7b8" },
  dificil: { nome: "Difícil", xp: 1.25, sorte: 15, cor: "#ffb020" },
  brutal: { nome: "Brutal", xp: 1.5, sorte: 30, cor: "#ff2e4d" },
};
export function sortearDif(tipo) {
  const r = Math.random();
  if (tipo === "vermelho") return r < .6 ? "dificil" : "brutal";
  return r < .5 ? "comum" : r < .85 ? "dificil" : "brutal";
}
const difDe = p => DIF[p?.dif] || DIF.comum;
const fimDaSemana = ws => addDays(ws, 6);
const sorteio = a => a[Math.floor(Math.random() * a.length)];

// Portão da semana (sorteado na primeira vez que o app abre na semana; o dia e o tipo ficam em segredo)
export function portaoSemana(ws = weekStart()) {
  S.portoes ||= {};
  if (!S.portoes[ws]) {
    const dias = [...Array(7)].map((_, i) => addDays(ws, i)).filter(d => d >= today() && !isRestDay(d));
    const r = Math.random();
    const tipo = r < TIPOS.emergencia.chance ? "emergencia" : r < TIPOS.emergencia.chance + TIPOS.vermelho.chance ? "vermelho" : "normal";
    S.portoes[ws] = dias.length && S.track ? { ws, dia: sorteio(dias), tipo, status: "oculto" } : { ws, status: "nenhum" };
  }
  return S.portoes[ws];
}
export const portaoAberto = () => Object.values(S.portoes || {}).find(p => p.status === "aberto" || p.status === "ativo") || null;
// Santo Graal: qual item a Dungeon aberta guarda (cair ou não continua sendo sorte)
export function itemGuardado(p) {
  if (!poderEquipado("revelar") || !["normal", "vermelho", "emergencia"].includes(p?.tipo)) return null;
  if (!p.guarda || possui(p.guarda)) p.guarda = candidatoItem(p.tipo)?.id || null;
  return p.guarda ? itemBase(p.guarda) : null;
}
// Glamdring: amanhã abre uma Dungeon de Emergência?
export function emergenciaAmanha() {
  if (!poderEquipado("alarme")) return false;
  const am = addDays(today(), 1), p = portaoSemana(weekStart(am));
  return p.status === "oculto" && p.tipo === "emergencia" && p.dia === am;
}
export const minutos = p => p.inicio ? (Date.now() - p.inicio) / 60000 : 0;

// O desafio das duas versões: com equipamento e, se ele pedir algum, a sem equipamento (mesmo formato e dificuldade).
// Dungeon aberta por uma versão antiga do motor é refeita, com a mesma dificuldade.
function montar(p) {
  p.dif ||= sortearDif(p.tipo);
  const J = lerJogador();
  p.desafio = gerarDungeon(p.tipo, p.dif, { J });
  if (pedeEquip(p.desafio)) p.desafioSem = gerarDungeon(p.tipo, p.dif, { J, sem: true, modo: p.desafio.modo }); else delete p.desafioSem;
  for (const k of ["desafioBase", "desafioAcad", "desafioCom", "versao", "feitos"]) delete p[k];
}
// A versão de cada entrada: "com" ou "sem" equipamento. Na Emergência não há escolha: com equipamento, a não ser no modo viagem
export const temEscolha = p => p?.tipo !== "emergencia" && !!p?.desafioSem;
export const desafioVersao = (p, v) => ((p.tipo === "emergencia" ? emViagemDia(today()) : v === "sem") && p.desafioSem) || p.desafioCom || p.desafio;

// Km rastreados pelo GPS de um tipo, salvos depois da entrada na dungeon (hoje e ontem, se virou a meia-noite).
// O percurso da Dungeon de Campo não conta aqui: cada esforço vale numa dungeon só.
const gpsDesde = (tipo, desde) => [today(), addDays(today(), -1)].flatMap(d => S.days[d]?.extras || [])
  .filter(e => e.gps?.tipo === tipo && !e.campo && !e.missao && (e.salvo || 0) >= desde);
export const kmGpsDesde = (tipo, desde) => gpsDesde(tipo, desde).reduce((n, e) => n + (e.gps.km || 0), 0);
// Calorias da parte de força de uma dungeon: os itens marcados como feitos (kcalForca), no tempo lá dentro menos o das
// corridas pelo GPS (essas já entram no gasto como atividade). Vencida ou não, o esforço foi feito.
function gastoDungeon(inicio, minutosTotal, gps = [], itens = [], feitos = []) {
  if (!inicio) return;
  const tGps = gps.flatMap(x => gpsDesde(x.tipo, inicio)).reduce((n, e) => n + (e.dados?.tempo || 0), 0);
  somarGasto(today(), "dungeon", kcalForca(today(), itens, feitos, minutosTotal - tGps));
}
export const gpsCumprido = p => !p.desafio?.gps?.length || p.desafio.gps.every(x => kmGpsDesde(x.tipo, p.inicio || 0) >= x.km);

// Uma dungeon fica aberta por 2 dias de jogo: o dia em que abre e o seguinte. O descanso (e a folga) no meio não conta:
// aberta na quinta com descanso na sexta, vai até o sábado à meia-noite. Entrar no dia de descanso pode (é escolha
// do jogador abrir mão do descanso).
export function fechaDe(abertoEm) {
  let d = abertoEm, n = isRestDay(d) ? 0 : 1;
  for (let i = 0; n < 2 && i < 7; i++) { d = addDays(d, 1); if (!isRestDay(d)) n++; }
  return d;
}

// Abre o portão no dia sorteado, fecha os vencidos e aplica a pena da Emergência ignorada.
// Devolve { eventos, abriu, fechou } (abriu = portão que acabou de abrir; fechou = os que fecharam pelo prazo e ainda
// não tiveram a animação de fechamento, dos últimos 7 dias). Cada um aparece uma vez.
export function atualizarPortoes() {
  const t = today(), eventos = [];
  let abriu = null;
  for (const p of Object.values(S.portoes || {})) {
    if (p.status === "aberto" && S.track && p.desafio?.motor !== MOTOR) montar(p);
    if (p.status === "aberto" && p.abertoEm) { const f = fechaDe(p.abertoEm); if (f > p.fecha) p.fecha = f; } // só estende
    if (p.status === "aberto" && t > p.fecha) {
      if (p.tipo === "emergencia") { p.status = "ignorado"; eventos.push(grant(PENA.emergencia.xp, PENA.emergencia.ouro, "Dungeon de Emergência ignorada")); }
      else p.status = "expirou";
    }
    if (p.status === "ativo" && minutos(p) > p.desafio.limite + 120) { // entrou e não voltou para concluir
      p.status = "falhou"; const pe = PENA[p.tipo];
      if (pe) eventos.push(grant(pe.xp, pe.ouro, `${TIPOS[p.tipo].nome} não concluída`));
    }
    if (p.status === "oculto" && p.ws < weekStart()) p.status = "perdido";
  }
  const fechou = Object.values(S.portoes || {}).filter(x => (x.status === "expirou" || x.status === "ignorado") && !x.avisoFechou && x.fecha >= addDays(t, -7));
  fechou.forEach(x => { x.avisoFechou = true; });
  const p = portaoSemana();
  if (p.status === "oculto" && t >= p.dia) {
    const testeColado = S.days[t]?.testeFeito || S.days[addDays(t, -1)]?.testeFeito;
    const outra = portaoAberto(); // a da semana anterior ainda aberta (passou do descanso): uma de cada vez
    if (inPenalty() || testeColado || (outra && outra !== p)) { // adia: nunca na Zona de Penalidade nem colado num Dungeon de Rank
      let prox = addDays(t, 1);
      while (prox <= fimDaSemana(p.ws) && isRestDay(prox)) prox = addDays(prox, 1);
      if (prox <= fimDaSemana(p.ws)) p.dia = prox; else p.status = "perdido";
    } else {
      Object.assign(p, { status: "aberto", abertoEm: t, fecha: fechaDe(t), rank: levelInfo().rank, dif: sortearDif(p.tipo) });
      montar(p);
      abriu = p;
    }
  }
  return { eventos, abriu, fechou };
}

export function entrarPortao(v = "com") {
  const p = portaoAberto();
  if (!p || p.status !== "aberto") return null;
  const d = desafioVersao(p, v);
  if (d !== p.desafio) { p.desafioCom ||= p.desafio; p.desafio = d; }
  p.versao = d === p.desafioSem ? "sem" : "com"; p.feitos = [];
  p.status = "ativo"; p.inicio = Date.now();
  return p;
}
// Sair sem concluir: só o Portão normal permite (Vermelho e Emergência contam como falha)
export function desistirPortao() {
  const p = portaoAberto();
  if (!p || p.status !== "ativo") return null;
  if (p.tipo === "normal") { // volta do zero, com as duas versões de novo
    p.status = "aberto"; if (p.desafioCom) p.desafio = p.desafioCom;
    for (const k of ["inicio", "feitos", "trecho", "tempos", "descansoAte", "desafioCom", "versao"]) delete p[k];
    return { voltou: true };
  }
  return concluirPortao(false);
}

// Conclui: vence se tudo foi feito dentro do tempo. Prêmios: XP (+ anel), corpo, +1 HP e, às vezes, um item do
// Salão dos Artefatos; com item, metade das vezes vem só ele (sem baú), na outra metade item e baú. Sem item, baú.
export function concluirPortao(tudoFeito) {
  const p = portaoAberto(); if (!p || p.status !== "ativo") return null;
  const tempo = minutos(p), gpsOk = gpsCumprido(p), venceu = tudoFeito && gpsOk && tempo <= p.desafio.limite, T = TIPOS[p.tipo];
  p.fim = Date.now(); p.minutos = Math.round(tempo * 10) / 10;
  const corre = p.desafio.itens.some(x => x.corre); // a corrida já entrou no gasto como atividade do GPS
  gastoDungeon(p.inicio, Math.min(tempo, p.desafio.limite + 10), corre ? [{ tipo: "corrida" }] : p.desafio.gps || [], p.desafio.itens, p.feitos || []);
  delete p.trecho; delete p.descansoAte;
  ajustar(venceu, p.desafio, tempo);
  if (!venceu) {
    p.status = "falhou";
    const pe = PENA[p.tipo];
    return { venceu: false, porTempo: tudoFeito && gpsOk, faltouGps: !gpsOk, eventos: pe ? [grant(pe.xp, pe.ouro, `${T.nome} falhou`)] : [] };
  }
  p.status = "vencido";
  const D = difDe(p), xp = Math.round(T.xp * D.xp);
  const eventos = [grant(xp, 0, `${T.nome}${D.xp > 1 ? ` ${D.nome.toLowerCase()}` : ""} vencida`), ...bonusEquip(xp, 0, "na Dungeon")];
  const hp = eventoHp(HP.portao, `${K().item.nome}: ${T.nome} vencida`); if (hp) eventos.push(hp);
  const it = sortearItemPortao(p.tipo, p.guarda);
  const item = it && darItem(it.id, `${T.nome} (rank ${p.rank})`) ? it : null;
  let bau = null;
  if (!item || Math.random() < .5) {
    const b = bonus();
    bau = abrirBau({ sorte: b.sorteTotal + (p.tipo === "vermelho" ? 30 : 0) + D.sorte, minimo: p.tipo === "emergencia" ? "raro" : "epico", motivo: `Baú da ${T.nome}` });
    eventos.push(...bau.eventos);
  }
  // corpos: comum = Elite (20% Cavaleiro); Vermelho = Cavaleiro + esquadrão de 3 Soldados; Emergência = esquadrão de 2
  const grau = p.tipo === "vermelho" ? "cavaleiro" : p.tipo === "emergencia" ? "soldado" : Math.random() < .2 ? "cavaleiro" : "elite";
  const corpo = novoCorpo({ grau, origem: `${T.nome} rank ${p.rank}`, qtd: p.tipo === "emergencia" ? 2 : 1 });
  const esquadrao = p.tipo === "vermelho" ? novoCorpo({ grau: "soldado", qtd: 3, origem: `${T.nome} rank ${p.rank}` }) : null;
  if (item) p.item = item.id;
  const atraso = premioAtrasado(`${T.nome} (rank ${p.rank})`);
  const T_ = K().t, corpos = [corpo.qtd ? T_.bando(corpo.qtd) : T_.pistaGrau[grau], esquadrao && T_.bando(esquadrao.qtd)];
  p.reg = registrarDungeon({ tipo: p.tipo, rank: p.rank, dif: p.dif, desafio: p.desafio, minutos: p.minutos,
    premios: premiosTxt(eventos, [bau && `Baú ${RAR[bau.raridade].nome}`, item && `Artefato: ${item.nome}`, ...corpos, ...atraso.itens.map(i => `Artefato atrasado: ${i.nome}`), ...atraso.corpos.map(c => `Atrasado: ${c.qtd ? T_.bando(c.qtd) : T_.pistaGrau[c.grau]}`)]) }).id;
  return { venceu: true, eventos, bau, corpo, esquadrao, item, atraso };
}

// ---- Registro de Dungeons: cada dungeon vencida vira um card numerado por tipo (coleção) -----------
// Só as vencidas aparecem. Guarda o desafio, as metas, o tempo e o que foi recebido.
export const DUNGEON = {
  normal: { nome: "Dungeon", cor: "#3fb8ff" }, vermelho: { nome: "Red Dungeon", cor: "#ff2e4d" }, emergencia: { nome: "Dungeon de Emergência", cor: "#ff7a1a" },
  campo: { nome: "Dungeon de Campo", cor: "#3ddc84" },
  inferno: { nome: "Dungeon do Inferno", cor: "#ff5a2e", nomeada: true }, trono: { nome: "Dungeon do Trono", cor: "#ffc94d", nomeada: true },
};
export const MODO_NOME = { relogio: "Contra o relógio", circuito: "Circuito", resistencia: "Resistência", escada: "Escada", minuto: "A cada minuto", pesadas: "Séries pesadas",
  tiros: "Tiros", contra: "Contra-relógio de corrida", hibrida: "Híbrida", corredor: "Força de corredor" };
export const registroDungeons = () => (S.dungeons ||= []);
function premiosTxt(eventos, extras) {
  const soma = k => eventos.reduce((n, e) => n + (e[k] > 0 ? e[k] : 0), 0);
  const xp = soma("xp"), ouro = soma("gold"), hp = soma("hp");
  return [xp && `+${xp} XP`, ouro && `+${ouro} Ouro`, hp && `+${hp} ${K().energia.nome}`, ...extras].filter(Boolean);
}
function registrarDungeon({ tipo, rank, dif = null, desafio = {}, minutos = null, premios = [], d = today() }) {
  const lista = registroDungeons(), n = lista.filter(x => x.tipo === tipo).length + 1;
  const reg = { id: uid(), tipo, n, d, rank, ...(dif ? { dif } : {}), titulo: desafio.titulo || DUNGEON[tipo].nome, modo: desafio.modo || null, desc: desafio.desc || "",
    limite: desafio.limite || null, itens: desafio.itens || [], gps: desafio.gps || null, minutos, premios };
  lista.push(reg);
  return reg;
}
// Dungeon de Campo vencida no dia (o Ouro já foi pago por checkGpsBonus): entra no Registro e tem uma chance pequena
// de surpresa (um baú). Sem itens do Salão dos Artefatos e sem corpos, para não estragar as coleções.
export const CAMPO_SURPRESA = .12;
export function finalizarCampo(date = today()) {
  const b = (S.bonus || []).find(x => x.date === date && x.tipo === "gps" && !x.reg); if (!b) return null;
  const C = campoDe(b.campo), eventos = [];
  let bau = null;
  if (Math.random() < CAMPO_SURPRESA) { bau = abrirBau({ sorte: bonus().sorteTotal, motivo: "Baú da Dungeon de Campo" }); eventos.push(...bau.eventos); }
  b.reg = registrarDungeon({ tipo: "campo", rank: levelInfo().rank, d: date,
    desafio: { titulo: "Dungeon de Campo", desc: b.campo === "andando" ? `${fmtKm(C.km)} km andando no dia, rastreados pelo GPS.` : `${fmtKm(b.meta || C.km)} km ${C.nome} num percurso só, rastreado pelo GPS (meta do rank ${levelInfo().rank}).`,
      gps: [{ nome: b.campo === "andando" ? "Andando" : C.rotulo, km: b.km || C.km }] },
    premios: [b.xp ? `+${b.xp} XP` : `+${b.ouro} Ouro`, bau && `Surpresa: Baú ${RAR[bau.raridade].nome} (${bau.premios.join(", ")})`].filter(Boolean) }).id;
  return { reg: b.reg, bau, eventos };
}
const fmtKm = n => String(n).replace(".", ",");

// Dungeons vencidas antes do Registro entram com o que ficou guardado (sem a lista completa de prêmios)
export function migrarRegistroDungeons() {
  if (S.dungeonsV) return 0;
  S.dungeonsV = 1;
  const antigas = Object.values(S.portoes || {}).filter(p => p.status === "vencido" && !p.reg).sort((a, b) => (a.fim || 0) - (b.fim || 0));
  for (const p of antigas) p.reg = registrarDungeon({ tipo: p.tipo, rank: p.rank, desafio: p.desafio, minutos: p.minutos, d: p.abertoEm || p.ws,
    premios: [`+${TIPOS[p.tipo].xp} XP`, p.item && itemBase(p.item) && `Artefato: ${itemBase(p.item).nome}`].filter(Boolean) }).id;
  for (const [k, g] of Object.entries(S.nomeados || {})) if (g.status === "vencido" && !g.reg)
    g.reg = registrarDungeon({ tipo: k, rank: g.fase, desafio: { titulo: NOMEADOS[k].nome, itens: g.desafio?.itens, gps: g.desafio?.gps }, d: g.vencidoEm,
      premios: [`+${NOM.xp} XP`, `+${NOM.ouro} Ouro`, `Artefato: ${itemBase(NOMEADOS[k].item).nome}`] }).id;
  return antigas.length;
}

// ---- Portões nomeados ---------------------------------------------------------------------
// Portão do Inferno (abre no rank A) e Portão do Trono (no S): os únicos que dão os Lendários do Salão dos Artefatos. Feitos
// para ser quase impossíveis de primeira. São 3 chances por rank: cada abertura avisa e dá 7 dias para escolher o
// dia; no dia marcado, quem entra não deve a missão diária (o Portão é muito mais pesado). Falhou ou deixou passar,
// a próxima chance abre de 2 a 6 semanas depois. Gastou as 3, volta no rank seguinte; no S, 3 meses depois.
// Nunca some: a coleção sempre pode ser completada.
export const NOMEADOS = {
  inferno: { nome: "Dungeon do Inferno", rank: "A", get item() { return itemNomeado("inferno").id; }, cor: "#ff5a2e" },
  trono: { nome: "Dungeon do Trono", rank: "S", get item() { return itemNomeado("trono").id; }, cor: "#ffc94d" },
};
export const NOM = { chances: 3, escolher: 7, primeira: [7, 21], intervalo: [14, 42], pausaS: 90, xp: 1000, ouro: 500,
  extras: [{ nome: "Burpees", alvo: 100, un: "reps" }, { nome: "Afundos (somando as duas pernas)", alvo: 200, un: "reps" }] };
const entre = ([a, b]) => a + Math.floor(Math.random() * (b - a + 1));
const ri = r => RANK_ORDER.indexOf(r);
export const nomeados = () => (S.nomeados ||= {});

// Desafio em três atos. Força: cada prova da fase atual (a da próxima Dungeon de Rank) a 110–120% do seu último máximo,
// em até 2 séries somadas, sem chegar à meta do teste; nas trilhas só de corrida, força de corredor (agachamento, afundo,
// panturrilha e core). Fôlego: burpees e afundos. Estrada: corrida e bike pelo GPS do app, pela trilha (ver estrada()).
export function desafioNomeado() {
  const ph = currentPhase(), itens = [], mult = () => 1.1 + Math.random() * .1, J = lerJogador();
  if (temTag("corrida") && !temTag("calistenia") && !temTag("academia")) return { itens: [...forcaCorredor(mult), ...NOM.extras], gps: estrada() };
  for (const [n, alvo, un] of ph?.tests || []) {
    if (un === "km" || ehTempo(un)) continue; // a Estrada já cobre
    if (un === "xc") { // com o peso do corpo: 80% das reps que o máximo permite, sem carga
      itens.push({ nome: n.replace(/ com carga extra$/, ""), alvo: Math.max(5, Math.round(((pr(testKey(n)) || alvo * .85) - 1) * 30 * .8)), un: "reps" });
      continue;
    }
    if (ehCarga(un)) { // academia: 75% do máximo estimado, por 110–120% das reps que ele aguenta (~10 pelo Epley)
      const rm = S.pr?.[testKey(n)]?.kg || alvo * .8 * weightOn(today()), kg = Math.max(2.5, Math.round(rm * .75 / 2.5) * 2.5);
      itens.push({ nome: `${n} com ${String(kg).replace(".", ",")} kg`, alvo: 10 + entre([1, 2]), un: "reps" });
      continue;
    }
    const max = pr(testKey(n)) || Math.round(maximo(testKey(n), J)) || Math.round(alvo * .5);
    let v = Math.round(max * mult());
    if (v >= alvo) v = Math.max(1, alvo - 1);
    itens.push({ nome: n.replace(/ seguid[oa]s$/, "").replace(/ seguidos$/, ""), alvo: v, un });
  }
  return { itens: [...itens, ...NOM.extras], gps: estrada() };
}

// Atualiza os dois Portões (ao abrir o app). Devolve os que acabaram de abrir (para o aviso).
// O personagem ficou `n` dias deslogado: o que estava aberto ou marcado espera por ele
export function adiarPrazos(n) {
  for (const p of Object.values(S.portoes || {})) if (p.status === "aberto") { p.fecha = addDays(p.fecha, n); if (p.abertoEm) p.abertoEm = addDays(p.abertoEm, n); }
  for (const g of Object.values(S.nomeados || {})) for (const k of ["prazo", "dia", "abreEm"]) if (g[k] && g.status !== "vencido") g[k] = addDays(g[k], n);
}
export function atualizarNomeados() {
  const t = today(), rank = levelInfo().rank, abriram = [];
  for (const [k, N] of Object.entries(NOMEADOS)) {
    if (possui(N.item) || ri(rank) < ri(N.rank)) continue;
    const g = nomeados()[k] ||= { fase: rank, usadas: 0, status: "espera", abreEm: addDays(t, entre(NOM.primeira)) };
    if (g.status === "vencido") continue;
    if (ri(rank) > ri(g.fase) && g.status !== "ativo") { // subiu de rank: 3 chances novas
      g.fase = rank; g.usadas = 0;
      if (g.status === "esgotado") Object.assign(g, { status: "espera", abreEm: addDays(t, entre(NOM.primeira)) });
    }
    if (g.status === "aberto" && t > g.prazo) falhaNomeado(k, "O prazo para escolher o dia passou");
    if ((g.status === "marcado" || g.status === "ativo") && t > g.dia) falhaNomeado(k, g.status === "ativo" ? "Não foi concluído no dia" : "Não entrou no dia marcado");
    if (g.status === "esgotado" && g.fase === "S" && t >= g.abreEm) Object.assign(g, { usadas: 0, status: "espera" });
    if (g.status === "espera" && t >= g.abreEm) {
      Object.assign(g, { status: "aberto", abertoEm: t, prazo: addDays(t, NOM.escolher - 1), desafio: desafioNomeado() });
      delete g.dia; abriram.push(k);
    }
  }
  return abriram;
}
function falhaNomeado(k, motivo) {
  const g = nomeados()[k];
  g.avisoFalha = { motivo, d: today() }; // a animação de fechamento aparece na próxima abertura do app
  // os itens feitos ficam no histórico: somam nos Contadores mesmo sem vencer
  const feitos = (g.desafio?.itens || []).filter((_, i) => g.feitos?.[i]);
  (g.historico ||= []).push({ d: g.dia || g.prazo || today(), motivo, fase: g.fase, ...(feitos.length ? { itens: feitos } : {}) });
  g.usadas++;
  delete g.dia; delete g.inicio; delete g.feitos;
  if (g.usadas < NOM.chances) Object.assign(g, { status: "espera", abreEm: addDays(today(), entre(NOM.intervalo)) });
  else Object.assign(g, { status: "esgotado", abreEm: g.fase === "S" ? addDays(today(), NOM.pausaS) : null });
}
export function marcarNomeado(k, dia) {
  const g = nomeados()[k];
  if (!g || !["aberto", "marcado"].includes(g.status) || dia < today() || dia > (g.prazo || today())) return false;
  g.status = "marcado"; g.dia = dia;
  return true;
}
export function entrarNomeado(k) {
  const g = nomeados()[k];
  if (!g || g.status !== "marcado" || g.dia !== today()) return false;
  g.status = "ativo"; g.inicio = Date.now();
  (S.diasNomeados ||= []).includes(today()) || S.diasNomeados.push(today()); // no dia do Portão, sem missão diária
  return true;
}
// Km rastreados pelo GPS do app no dia, por tipo
export const kmGps = (dia, tipo) => (S.days[dia]?.extras || []).filter(e => e.gps?.tipo === tipo && !e.campo && !e.missao).reduce((n, e) => n + (e.gps.km || 0), 0);
export function concluirNomeado(k) {
  const g = nomeados()[k], N = NOMEADOS[k];
  if (!g || g.status !== "ativo") return null;
  const forca = g.desafio.itens.every((_, i) => g.feitos?.[i]);
  const gps = g.desafio.gps.every(x => kmGps(g.dia, x.tipo) >= x.km);
  if (g.inicio) gastoDungeon(g.inicio, (Date.now() - g.inicio) / 60000, g.desafio.gps, g.desafio.itens, g.feitos || []); // a parte de força
  if (!forca || !gps) { const dia = g.dia; falhaNomeado(k, !gps ? "Faltaram quilômetros no GPS" : "Faltaram provas"); return { venceu: false, dia }; }
  g.status = "vencido"; g.vencidoEm = today();
  darItem(N.item, `${N.nome} (rank ${g.fase})`);
  novoCorpo({ grau: "soldado", qtd: 5, origem: N.nome });
  const eventos = [grant(NOM.xp, NOM.ouro, `${N.nome} vencida`), ...bonusEquip(NOM.xp, NOM.ouro, "na Dungeon")];
  const hp = eventoHp(HP.portao, `${K().item.nome}: ${N.nome} vencida`); if (hp) eventos.push(hp);
  g.reg = registrarDungeon({ tipo: k, rank: g.fase, minutos: g.inicio ? Math.round((Date.now() - g.inicio) / 60000) : null,
    desafio: { titulo: N.nome, desc: "Prova de um dia inteiro em três atos: Força (110 a 120% dos máximos, em até 2 séries), Fôlego e Estrada (pelo GPS).", itens: g.desafio.itens, gps: g.desafio.gps },
    premios: premiosTxt(eventos, [`Artefato: ${itemBase(N.item).nome}`, K().t.bando(5)]) }).id;
  return { venceu: true, item: N.item, eventos };
}
