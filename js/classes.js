// As cinco classes. Cada arquivo em js/classes/ tem só dados: nomes, textos, coleção, chefes, itens, títulos e cenas.
// O motor (colecao.js, premios.js, portoes.js, recompensas.js) é igual para todas: quantidades, chances, porcentagens e
// prazos não mudam de uma classe para outra. Aqui ficam o registro das classes e as perguntas sobre a classe do jogador.
//
// Campos principais de uma classe:
// - palavra / gesto: o que o jogador diz e faz para obter uma peça (tipo: toque, segurar, bater, erguer ou runa)
// - energia: o nome do HP (Vínculo, Sigilo…) e do dia de folga · barra: o nome da vida dos chefes
// - item: o item que define a classe; formas = uma por rank (D a S), ou null (Necromante)
// - slots: nome dos espaços do Salão dos Artefatos. As chaves são sempre arma (Ouro), livro (chance), anel (XP) e manto (classe)
// - graus: nome e cor. As chaves são sempre soldado, elite, cavaleiro, comandante e marechal
// - chefes[rank].ef: o efeito do poder. bauMin (raridade mínima), bauPct (% de Ouro no baú), xpPct e ouroPct (% da missão),
//   rolagens (sorteia o baú N vezes e vale o melhor), sorte, segundoBau (true ou a raridade mínima), critico {alvo, chance,
//   mult}, tentativa (+N), vantagem (a próxima tentativa rola duas vezes), falhaGratis (a 1ª falha não gasta tentativa).
//   dias = quantos dias o poder dura; opcoes = o jogador escolhe um dos efeitos
// - itens[].extra: poder extra do item, enquanto equipado: devolver (1 por semana), escudo (1 por mês), todos, guardar,
//   vidente, trocar, revelar, alarme e reescolher. O texto de cada um está em poderes.
// - lista: a coleção por rank e grau (nome, ou [nome, detalhe]) · t: textos da coleção · recados: a frase do dia
// - cenaClasse, cenas (evolução do item por rank) e cenaFinal: passos de cenaFx
import { S } from "./store.js";
import necromante from "./classes/necromante.js";
import ranger from "./classes/ranger.js";
import assassino from "./classes/assassino.js";
import tanque from "./classes/tanque.js";
import mago from "./classes/mago.js";

export const CLASSES = [necromante, ranger, assassino, tanque, mago];
export const RANKS_REG = ["D", "C", "B", "A", "S"];
export const classeDe = id => CLASSES.find(c => c.id === id) || null;
export const classeAtual = () => classeDe(S.classe);
// A classe para textos e nomes. Sem classe escolhida, usa o Necromante (os nomes das Dungeons de Rank de sempre).
export const K = () => classeAtual() || necromante;
// No rank E o jogador é Aprendiz: a classe já está escolhida, mas a coleção, os poderes e o Salão dos Artefatos só abrem quando ele
// vence a Dungeon de Rank D (S.classeEm = o dia em que virou de verdade).
export const desperto = () => !!classeAtual() && !!S.classeEm;
export const rotuloClasse = () => { const c = classeAtual(); return !c ? "Sem classe" : S.classeEm ? c.nome : `Aprendiz de ${c.nome}`; };

// O nome do exército da classe: no menu ("Ordem do Templo") e nas frases ("na Ordem do Templo", "para os Fedayeen").
export const nomeExercito = () => classeAtual()?.exercito || "Exército";
const artExercito = () => classeAtual()?.exercitoArt || "o";
export const noExercito = () => `${{ o: "no", a: "na", os: "nos", as: "nas" }[artExercito()]} ${nomeExercito()}`;
export const oExercito = () => `${artExercito()} ${nomeExercito()}`;

export const chefeDe = rank => K().chefes[rank];
export const grauDe = g => K().graus[g];
export const nomeDungeonRank = rank => K().chefes[rank]?.dungeon || `Dungeon de Rank ${rank}`;

// ---- itens ----
const IT = {};
export function itensDe(c = K()) {
  if (IT[c.id]) return IT[c.id];
  const it = c.item, l = c.itens.map(i => ({ classe: c.id, ...i }));
  if (it.id) l.unshift({ classe: c.id, id: it.id, nome: it.nome, slot: "manto", rank: "D", rar: "raro", cor: it.cor, dado: "classe", hist: it.hist });
  return (IT[c.id] = l);
}
export const itemClasse = (c = K()) => itensDe(c).find(i => i.dado === "classe");
// O item com este poder extra está equipado?
export const poderEquipado = extra => desperto() && itensDe().find(i => i.extra === extra && S.equip?.[i.slot] === i.id) || null;
// Poder extra com limite: chave do uso e o período (a semana ou o mês em que foi usado)
export const usoLivre = (chave, periodo) => S.usos?.[chave] !== periodo;
export const marcarUso = (chave, periodo) => { (S.usos ||= {})[chave] = periodo; };
// Falta com o escudo equipado: 1 vez por mês, a energia não cai (game.js, no fechamento do dia)
export function escudoDaFalta(d) {
  const it = poderEquipado("escudo"), mes = d.slice(0, 7);
  if (!it || !usoLivre("escudo", mes)) return null;
  marcarUso("escudo", mes);
  return it;
}

// ---- formas do item da classe (uma por rank) ----
export const temFormas = (c = K()) => !!c.item.formas;
export const formaAtual = () => desperto() && temFormas() ? S.forma?.r || "D" : null;
export const nomeForma = (r = formaAtual()) => r ? K().item.formas[r].nome : K().item.nome;

// ---- frases ----
export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
export const pistas = n => K().t.guardado(n);
export const energia = () => K().energia.nome;
