// Porta única da arte da coleção: escolhe o desenho pela classe. `o` pode ser um registro do catálogo, uma sombra
// já conquistada ou só { grau, cmd } para as silhuetas.
import { K, CLASSES } from "./classes.js";
import { arteNecromante } from "./arte/necromante.js";
import { arteRanger } from "./arte/ranger.js";
import { arteAssassino } from "./arte/assassino.js";
import { arteTanque } from "./arte/tanque.js";
import { arteMago } from "./arte/mago.js";

const ARTE = { necromante: arteNecromante, ranger: arteRanger, assassino: arteAssassino, tanque: arteTanque, mago: arteMago };
export function arteCol(o = {}, { tam = 96, bloqueado = false, classe = null } = {}) {
  const c = classe ? CLASSES[classe] : K(), chefe = o.cmd ? c.chefes[o.cmd] : null;
  const grau = chefe ? (o.cmd === "S" ? "marechal" : "comandante") : o.grau || "soldado";
  const cor = bloqueado ? "#5a6475" : chefe?.cor || c.graus[grau]?.cor || "#9fb6d8";
  const nome = bloqueado ? "Ainda não encontrado" : chefe?.nome || o.nome || c.graus[grau].nome;
  return ARTE[c.id]({ grau, cmd: o.cmd || null, rank: o.rank, detalhe: o.detalhe, nome: chefe ? chefe.nome : bloqueado ? null : o.nome || c.graus[grau].nome }, { tam, bloq: bloqueado, cor })
    .replace(/aria-label="[^"]*"/, `aria-label="${String(nome).replace(/[&<>"']/g, "")}"`);
}
