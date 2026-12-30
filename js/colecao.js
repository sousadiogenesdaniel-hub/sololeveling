// A coleção da classe (o exército): graus, Registro das 100 peças, obtenção, nível, evolução, chefes e o poder da semana.
// Igual para as cinco classes: os nomes e os textos vêm de js/classes/ (ver classes.js) e a arte de arte-colecao.js.
// Cada feito real deixa uma pista (feitos.js, S.corpos); o gesto da classe transforma a pista numa peça (S.sombras).
// No código, os graus são sempre soldado, elite, cavaleiro, comandante e marechal, e a pista é "corpo", como no Necromante.
import { S } from "./store.js";
import { today, uid, addDays, daysBetween } from "./util.js";
import { GRAUS, novoCorpo } from "./feitos.js";
import { weekStart, levelInfo, RANK_ORDER } from "./game.js";
import { rankJogador } from "./rank.js";
import { bonus, darItem, arsenalFinal } from "./premios.js";
import { CLASSES, K, classeDe, classeAtual, desperto, chefeDe, grauDe, itemClasse, poderEquipado, usoLivre, marcarUso, temFormas, formaAtual, itensDe, RANKS_REG } from "./classes.js";

export { GRAUS, RANKS_REG };

// ---- a classe do jogador ------------------------------------------------------------------
// Rank E: o jogador escolhe a classe e é Aprendiz. Rank D: a mudança de classe (despertarClasse) abre tudo.
export const precisaEscolherClasse = () => !classeAtual();
export const precisaDespertar = () => !!classeAtual() && !S.classeEm && levelInfo().rank !== "E";
export function escolherClasse(id) {
  if (!classeDe(id) || S.classeEm) return false;
  S.classe = id; // o Aprendiz ainda pode mudar de ideia até o rank D
  return true;
}
export function despertarClasse() {
  if (!precisaDespertar()) return false;
  S.classeEm = today();
  if (temFormas()) S.forma = { r: "D", desde: today() };
  darItem(itemClasse().id, "Mudança de classe (rank D)");
  return true;
}
// 3.0: o jogador que importa o jogo da versão 2 escolhe a classe de novo, e nada se perde. A coleção e o Salão dos Artefatos das cinco
// classes têm a mesma estrutura: a peça nº 12 de uma vira a nº 12 da outra (mesmo rank e grau, com o nível, a data e a
// origem dela); cada item vira o do mesmo espaço e rank. As pistas (S.corpos) já são iguais em todas. O item da classe
// começa na primeira forma e avança uma por semana, como em quem entra num rank alto.
export function converterClasse(id) {
  const de = classeAtual(), para = classeDe(id);
  if (!para || !de || de === para) return null;
  const A = catalogo(de), B = catalogo(para), iA = itensDe(de), iB = itensDe(para), mapa = {};
  for (const s of S.sombras || []) {
    const c = B[A.findIndex(x => x.id === s.cat)];
    if (c) Object.assign(s, { cat: c.id, nome: c.nome });
  }
  for (const b of iA) { // o par de cada item: classe com classe, Inferno com Inferno, e o resto por espaço, rank e ordem
    const igual = x => x.dado === b.dado && x.portao === b.portao && x.slot === b.slot && x.rank === b.rank;
    mapa[b.id] = iB.filter(igual)[iA.filter(igual).indexOf(b)]?.id;
  }
  for (const i of S.itens || []) i.base = mapa[i.base] || i.base;
  for (const k of Object.keys(S.equip || {})) S.equip[k] = mapa[S.equip[k]] || S.equip[k];
  S.classe = id;
  for (const k of ["forma", "invocacao", "poderGuardado", "recado", "usos"]) delete S[k];
  for (const c of S.corpos || []) delete c.alvos; // o nome previsto era de uma peça da classe antiga
  if (S.classeEm && temFormas()) S.forma = { r: "D", desde: today() };
  return { pecas: (S.sombras || []).length, itens: (S.itens || []).length, pistas: (S.corpos || []).length };
}
// Jogos de antes da 3.0: quem já tinha a classe continua com ela
export function migrarClasse() {
  if (S.v30) return false;
  S.v30 = 1;
  if (S.classe && !S.classeEm && (S.sombras?.length || S.itens?.length)) S.classeEm = today();
  return true;
}

// ---- formas do item da classe ----------------------------------------------------------------
// Vencer a Dungeon de Rank muda a forma na hora, se for a seguinte. Quem entra num rank alto (Medição de Rank) começa na
// primeira forma e avança uma por semana, até alcançar o rank. Devolve o rank da forma nova, para a cena, ou null.
export const FORMA_DIAS = 7;
export function avancarForma({ venceu = false } = {}) {
  if (!desperto() || !temFormas()) return null;
  const f = (S.forma ||= { r: "D", desde: S.classeEm }), i = RANKS_REG.indexOf(f.r), alvo = RANKS_REG.indexOf(levelInfo().rank);
  if (alvo <= i || (!(venceu && alvo === i + 1) && daysBetween(f.desde, today()) < FORMA_DIAS)) return null;
  f.r = RANKS_REG[i + 1]; f.desde = today();
  return f.r;
}

// ---- graus --------------------------------------------------------------------------------
// chance = de dar certo em cada tentativa (são 3); base = poder no nível 1
export const GRAU = { soldado: { base: 10, chance: .8 }, elite: { base: 40, chance: .5 }, cavaleiro: { base: 120, chance: .35 }, comandante: { base: 500, chance: 1 }, marechal: { base: 2000, chance: 1 } };
export const corDe = s => s.cmd ? chefeDe(s.cmd).cor : grauDe(s.grau).cor;

// ---- o Registro: 100 peças com nome e número, liberadas por rank ----------------------------------
// 65 Soldados, 20 Elites, 10 Cavaleiros, 4 Comandantes e o Marechal. O grau do catálogo é o de nascimento: Soldado pode
// evoluir para Elite e depois Cavaleiro; Elite, para Cavaleiro (o nome fica). Uma peça de rank X só vem com rank X ou
// maior: a coleção só fecha no S.
const PREFIXO = { necromante: "s", ranger: "r", assassino: "a", tanque: "t", mago: "g" }, CAT = {};
export function catalogo(c = K()) {
  if (CAT[c.id]) return CAT[c.id];
  const l = [];
  for (const r of RANKS_REG) {
    for (const g of ["soldado", "elite", "cavaleiro"]) for (const x of c.lista[r][g]) {
      const [nome, detalhe] = Array.isArray(x) ? x : [x];
      l.push({ nome, grau: g, rank: r, ...(detalhe ? { detalhe } : {}) });
    }
    l.push({ nome: c.chefes[r].nome, grau: c.chefes[r].grau || "comandante", rank: r, cmd: r });
  }
  l.forEach((x, i) => { x.n = i + 1; x.id = PREFIXO[c.id] + String(i + 1).padStart(3, "0"); });
  return (CAT[c.id] = l);
}
export const catBase = id => catalogo().find(c => c.id === id);
const ri = r => RANK_ORDER.indexOf(r);
export const sombras = () => (S.sombras ||= []);
export const corpos = () => (S.corpos ||= []);
// Vagas livres de um grau de nascimento, no seu rank ou abaixo
export const vagasLivres = grau => {
  const tem = new Set(sombras().map(s => s.cat)), r = ri(levelInfo().rank);
  return catalogo().filter(c => !c.cmd && c.grau === grau && ri(c.rank) <= r && !tem.has(c.id));
};

// Nível: +10 XP por missão, 1 nível a cada 100 XP (10 missões), até o 30
export const NIVEL = { xpMissao: 10, porNivel: 100, max: 30, absorver: 20 };
export const nivelSombra = s => Math.min(NIVEL.max, 1 + Math.floor((s.xp || 0) / NIVEL.porNivel));
export const poderSombra = s => Math.round(GRAU[s.grau].base * (1 + (nivelSombra(s) - 1) / 10));
export const poderTotal = () => sombras().reduce((n, s) => n + poderSombra(s), 0);
// Necromante: "Soldado Brasa", "Cavaleiro Brasa". Nas outras, o nome sozinho, com a marca de quem evoluiu até o 3º grau.
export function nomeSombra(s) {
  if (s.cmd) return s.nome;
  const c = K();
  if (c.nomeComGrau) return `${grauDe(s.grau).nome} ${s.nome}`;
  return s.grau === "cavaleiro" && catBase(s.cat)?.grau !== "cavaleiro" ? s.nome + (c.evoNome.depois || "") : s.nome;
}
export const temComandante = cmd => sombras().some(s => s.cmd === cmd) || corpos().some(c => c.cmd === cmd);

// O chefe da Dungeon de Rank vencido deixa a pista de Comandante (o do S é o Marechal).
// Se o comandante daquele rank já é seu (ex.: veio com a troca de principal), vira uma de Cavaleiro.
// Só a trilha principal chama isto (2.5): numa secundária o chefe cai, mas não deixa nada.
export function derrotarChefe(rank) {
  const corpo = temComandante(rank)
    ? novoCorpo({ grau: "cavaleiro", origem: `Chefe do rank ${rank} (de novo)` })
    : novoCorpo({ grau: chefeDe(rank)?.grau || "comandante", cmd: rank, origem: `Chefe do rank ${rank}` });
  return { corpo };
}

// ---- obtenção (o gesto da classe) --------------------------------------------------------------
// Comandante nunca falha. Soldado 80%, Elite 50%, Cavaleiro 35% por tentativa (+ os pontos do item de chance), até 95%.
// 3 tentativas. A peça é uma vaga livre do Registro (do mesmo grau, no seu rank ou abaixo). Sem vaga livre, a pista é
// absorvida: +20 XP para todas. Grupo (qtd > 1): só de Soldados, cada um tenta sozinho.
// O Marechal tem regra própria (statusMarechal): só com os 6 itens de chance e o item da classe pronto; pode falhar e
// nunca se perde.
export const MARECHAL = { base: .4, porFalha: .2, espera: 14 };
export function statusMarechal(c) {
  const a = arsenalFinal();
  if (!a.ok) return { bloqueado: true, ...a };
  if (c.esperaAte && today() < c.esperaAte) return { espera: c.esperaAte };
  return { ok: true, chance: Math.min(1, MARECHAL.base + bonus().extracao / 100 + MARECHAL.porFalha * (c.falhas || 0)) };
}
// Com a vantagem (poder do Ranger), a próxima tentativa rola duas vezes: a chance real é 1 − (1 − p)²
export function chanceExtracao(c) {
  if (c.grau === "marechal") return statusMarechal(c).chance ?? 0;
  const p = Math.min(.95, GRAU[c.grau].chance + bonus().extracao / 100);
  return c.vantagem ? 1 - (1 - p) ** 2 : p;
}
const novaSombra = (cat, c) => {
  const s = { id: uid(), cat: cat.id, nome: cat.nome, grau: cat.grau, cmd: cat.cmd || null, origem: c.origem, d: today(), xp: 0, rk: c.rk || rankJogador() };
  sombras().push(s);
  return s;
};
const sorteio = l => l[Math.floor(Math.random() * l.length)];
// A pista vai virar peça, ou não há vaga e ela vai ser absorvida?
export const destinoCorpo = c => c.cmd ? "sombra" : vagasLivres(c.grau).length ? "sombra" : "absorver";
// Palantír: quem está atrás da porta, antes de gastar a tentativa. O nome fica guardado na pista.
export function preverAlvos(c) {
  if (c.cmd || !poderEquipado("vidente")) return [];
  const livres = vagasLivres(c.grau), ok = (c.alvos || []).map(id => livres.find(x => x.id === id)).filter(Boolean).slice(0, c.qtd || 1);
  while (ok.length < (c.qtd || 1)) { const resto = livres.filter(x => !ok.includes(x)); if (!resto.length) break; ok.push(sorteio(resto)); }
  c.alvos = ok.map(x => x.id);
  return ok;
}
export function levantar(id) {
  const c = corpos().find(x => x.id === id);
  if (!c || !desperto()) return null;
  const sai = () => { S.corpos = corpos().filter(x => x !== c); };
  if (c.grau === "marechal") {
    const st = statusMarechal(c);
    if (!st.ok) return { ok: false, marechal: true, ...st, corpo: c };
    if (Math.random() >= st.chance) {
      c.falhas = (c.falhas || 0) + 1; c.esperaAte = addDays(today(), MARECHAL.espera);
      return { ok: false, marechal: true, volta: c.esperaAte, corpo: c };
    }
  }
  if (c.cmd) { sai(); return { ok: true, sombra: novaSombra(catalogo().find(x => x.cmd === c.cmd), c) }; }
  const qtd = c.qtd || 1;
  if (!vagasLivres(c.grau).length) { sai(); return { ok: false, absorvido: true, corpo: c, ...crescerSombras(NIVEL.absorver * qtd) }; }
  const novas = [], chance = chanceExtracao(c), alvos = preverAlvos(c);
  let restam = 0;
  for (let i = 0; i < qtd; i++) {
    const livres = vagasLivres(c.grau);
    if (!livres.length) break;
    if (Math.random() < chance) novas.push(novaSombra(alvos.find(a => livres.includes(a)) || sorteio(livres), c));
    else restam++;
  }
  const grupo = qtd > 1, sobra = qtd - novas.length - restam; // sem vaga para o resto do grupo
  const extra = sobra > 0 ? crescerSombras(NIVEL.absorver * sobra) : null;
  const base = { ok: novas.length > 0, sombra: novas[0], novas, esquadrao: grupo, corpo: c };
  delete c.vantagem;
  if (!restam) { sai(); return { ...base, absorvidos: sobra, ...(extra || {}) }; }
  if (grupo) c.qtd = restam;
  const gratis = !!c.falhaGratis; delete c.falhaGratis; // Contraespionagem: a primeira falha não gasta a tentativa
  if (!gratis) c.tentativas--;
  if (c.tentativas <= 0) {
    sai(); S.cinzas = (S.cinzas || 0) + restam;
    S.ultimaCinza = { grau: c.grau, origem: c.origem, qtd: restam, rk: c.rk, d: today() };
    return { ...base, cinzas: true, perdidos: restam };
  }
  return { ...base, restantes: c.tentativas, falharam: restam, gratis };
}

// Poder extra "devolver": 1 vez por semana, a última pista perdida volta com 1 tentativa
export const podeDevolver = () => !!S.ultimaCinza && !!poderEquipado("devolver") && usoLivre("devolver", weekStart());
export function devolverCinza() {
  if (!podeDevolver()) return null;
  const u = S.ultimaCinza, c = novoCorpo({ grau: u.grau, origem: u.origem, qtd: u.qtd });
  c.tentativas = 1; c.rk = u.rk || c.rk; c.voltou = true;
  S.cinzas = Math.max(0, (S.cinzas || 0) - u.qtd);
  delete S.ultimaCinza;
  marcarUso("devolver", weekStart());
  return c;
}

// Toda missão cumprida dá XP à coleção (1 nível a cada 10 missões). Evolução: Soldado vira Elite no nível 10 (com o
// jogador no rank C ou acima); Elite vira Cavaleiro no 20 (com o jogador no B ou acima). Devolve quem subiu de nível
// e quem evoluiu, para os avisos.
export const EVOLUI = { elite: { nivel: 10, rank: "C" }, cavaleiro: { nivel: 20, rank: "B" } };
export function crescerSombras(xp = NIVEL.xpMissao) {
  const niveis = [], evolucoes = [];
  if (!desperto()) return { niveis, evolucoes };
  const r = ri(levelInfo().rank);
  for (const s of sombras()) {
    const antes = nivelSombra(s);
    s.xp = (s.xp || 0) + xp;
    const n = nivelSombra(s);
    if (n > antes) niveis.push({ id: s.id, nome: nomeSombra(s), de: antes, para: n });
    const prox = s.grau === "soldado" ? "elite" : s.grau === "elite" ? "cavaleiro" : null;
    if (prox && n >= EVOLUI[prox].nivel && r >= ri(EVOLUI[prox].rank)) {
      const de = s.grau; s.grau = prox;
      evolucoes.push({ id: s.id, nome: s.nome, de, para: prox });
    }
  }
  return { niveis, evolucoes };
}

// Sombras de antes do Registro (só Necromante): ganham o número pelo nome (ou uma vaga livre do mesmo grau); sem vaga, o
// exército absorve. Os Comandantes ficam com os nomes novos.
export function migrarRegistro() {
  if (S.registroV) return null;
  S.registroV = 1;
  const usados = new Set(), sem = [], cat = catalogo();
  for (const s of sombras()) if (s.cmd) { const c = cat.find(x => x.cmd === s.cmd); s.cat = c.id; s.nome = c.nome; usados.add(c.id); }
  for (const s of sombras()) if (!s.cmd) {
    const nome = s.nome === "Sem Nome" ? "Fantasma" : s.nome;
    const c = cat.find(x => !x.cmd && x.nome === nome && !usados.has(x.id));
    if (c) { s.cat = c.id; s.nome = c.nome; usados.add(c.id); } else sem.push(s);
  }
  let absorvidos = 0;
  for (const s of sem) {
    const c = vagasLivres(s.grau === "cavaleiro" ? "cavaleiro" : s.grau).find(x => !usados.has(x.id))
      || vagasLivres("soldado").find(x => !usados.has(x.id));
    if (c) { s.cat = c.id; s.nome = c.nome; usados.add(c.id); } else { S.sombras = sombras().filter(x => x !== s); absorvidos++; }
  }
  if (absorvidos) crescerSombras(NIVEL.absorver * absorvidos);
  return { total: sombras().length, absorvidos };
}

// ---- o poder da semana (Invocação, Cavalgada, Operação, Formação ou Conjuração) ------------------------
// 1 por semana do jogo: um chefe empresta o poder dele por 1 dia (alguns do Tanque, por 2). S.invocacao = { d, semana,
// cmd (rank ou "todos"), ate, escolhas: { rank: índice da opção }, trocou }.
export const comandantesSeus = () => sombras().filter(s => s.cmd);
export const invocacaoHoje = (d = today()) => { const i = S.invocacao; return desperto() && i && d >= i.d && d <= (i.ate || i.d) ? i : null; };
// Os poderes que valem no dia: [{ cmd, nome, poder, ef, escolha }]
export function poderesHoje(d = today()) {
  const inv = invocacaoHoje(d); if (!inv) return [];
  const cmds = inv.cmd === "todos" ? comandantesSeus().map(s => s.cmd) : sombras().some(s => s.cmd === inv.cmd) ? [inv.cmd] : [];
  return cmds.map(cmd => ({ cmd, k: chefeDe(cmd) })).filter(({ k }) => daysBetween(inv.d, d) < (k.dias || 1)).map(({ cmd, k }) => {
    const escolha = k.opcoes ? inv.escolhas?.[cmd] ?? 0 : null;
    return { cmd, nome: k.curto || k.nome, poder: k.poder, ef: k.opcoes ? k.opcoes[escolha].ef : k.ef, escolha };
  });
}
export const missaoFeita = (d = today()) => !!S.days[d]?.workout?.done;
export const invocouNaSemana = () => S.invocacao?.semana === weekStart();
// Kairos: a Operação de uma semana que passou sem uso fica guardada (1 no máximo, mais a da semana: 2 acumuladas)
export function virarSemanaPoder() {
  const ws = weekStart();
  if (S.poderSemana === ws) return;
  const antes = S.poderSemana; S.poderSemana = ws;
  if (antes && poderEquipado("guardar") && comandantesSeus().length && S.invocacao?.semana !== antes) S.poderGuardado = 1;
}
export const usosPoder = () => (invocouNaSemana() ? 0 : 1) + (poderEquipado("guardar") ? S.poderGuardado || 0 : 0);
const livreHoje = () => desperto() && usosPoder() > 0 && !invocacaoHoje();
export function podeInvocar(cmd) {
  if (!livreHoje() || !sombras().some(s => s.cmd === cmd)) return false;
  return !(chefeDe(cmd).missao && missaoFeita()); // poder da missão do dia: só antes de concluir
}
export const podeInvocarTodos = () => livreHoje() && !!poderEquipado("todos") && comandantesSeus().length > 1
  && !(comandantesSeus().some(s => chefeDe(s.cmd).missao) && missaoFeita());
function efeitoImediato() {
  for (const p of poderesHoje()) corpos().forEach(c => {
    if (p.ef.tentativa) c.tentativas += p.ef.tentativa;
    if (c.grau === "marechal" || c.cmd) return; // a peça final tem regra própria
    if (p.ef.vantagem) c.vantagem = true;
    if (p.ef.falhaGratis) c.falhaGratis = true;
  });
}
const duracao = cmd => cmd === "todos" ? Math.max(1, ...comandantesSeus().map(s => chefeDe(s.cmd).dias || 1)) : chefeDe(cmd).dias || 1;
// Os poderes ligados à missão de hoje já podem ter dia certo para acabar: d até d + dias − 1
export function invocar(cmd, escolhas = {}) {
  if (cmd === "todos" ? !podeInvocarTodos() : !podeInvocar(cmd)) return null;
  if (invocouNaSemana()) S.poderGuardado = 0; // gasta a guardada
  S.invocacao = { d: today(), semana: weekStart(), cmd, ate: addDays(today(), duracao(cmd) - 1), escolhas };
  efeitoImediato();
  return cmd === "todos" ? { nome: K().ativo.todos } : chefeDe(cmd);
}
// Durendal: troca 1 vez o chefe chamado, no mesmo dia e antes da missão. Quem já deu o efeito na hora (rank A) não sai.
export function podeTrocarChefe() {
  const i = invocacaoHoje();
  return !!i && i.d === today() && i.cmd !== "todos" && !i.trocou && !missaoFeita() && !!chefeDe(i.cmd).missao && !!poderEquipado("trocar") && comandantesSeus().length > 1;
}
export function trocarChefe(cmd) {
  if (!podeTrocarChefe() || cmd === S.invocacao.cmd || !sombras().some(s => s.cmd === cmd)) return null;
  Object.assign(S.invocacao, { cmd, ate: addDays(today(), duracao(cmd) - 1), escolhas: {}, trocou: true });
  efeitoImediato();
  return chefeDe(cmd);
}

// ---- frase do dia (Relatório do dia, Bilhete do dia) -------------------------------------------------
// Uma peça sorteada manda uma frase por dia. Não dá prêmio: só faz a coleção parecer viva.
export function recadoDoDia() {
  const c = classeAtual(); if (!desperto() || !c.recados) return null;
  const t = today(), quem = sombras().filter(s => !s.cmd); if (!quem.length) return null;
  if (S.recado?.d !== t || !sombras().some(s => s.id === S.recado.id)) {
    const s = sorteio(quem), minhas = c.recados.nomes[s.nome];
    S.recado = { d: t, id: s.id, txt: sorteio(minhas && Math.random() < .75 ? minhas : c.recados.gerais) };
  }
  return { titulo: c.t.recado.titulo, sombra: sombras().find(s => s.id === S.recado.id), txt: S.recado.txt };
}
export { CLASSES, classeAtual, desperto, chefeDe, grauDe, formaAtual };
