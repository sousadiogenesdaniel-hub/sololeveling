// Sequências de telas das recompensas (cada passo espera o anterior fechar).
import { momento, momentoFx, voltando } from "../momentos.js";
import { go, refresh } from "../core.js";
import { S, save } from "../store.js";
import { today, esc, fmt, iso, weekday, WEEKDAYS } from "../util.js";
import { aviso, modal, closeModal, toast } from "../ui.js";
import { celebrate, bauFx, recordeFx, tituloFx, portaoFx, itemFx, evolucaoFx, missaoFx, ganhoFx, dungeonFechouFx } from "../fx.js";
import { cenaFx, critFx, reliquiaFx } from "../fx-classe.js";
import { arteItem } from "../arte-itens.js";
import { levelInfo, grant, R, diaDeMedirHoje, semanalDaXp } from "../game.js";
import { RAR, slotNome, migrarArsenal, possui, HP } from "../premios.js";
import { CLASSES, K, classeDe, chefeDe, grauDe, desperto, itemClasse, formaAtual, nomeForma, poderEquipado, noExercito, oExercito } from "../classes.js";
import { escolherClasse, despertarClasse, precisaEscolherClasse, precisaDespertar, migrarClasse, avancarForma, virarSemanaPoder, corpos, sombras, migrarRegistro, catBase, nomeSombra } from "../colecao.js";
import { arteCol } from "../arte-colecao.js";
import { cenario } from "../arte/cenarios.js";
import { checarConquistas, relatorioPendente } from "../conquistas.js";
import { recordesNaoVistos } from "../feitos.js";
import { bauPendente, marcarBauAberto, iniciarRecompensas, escolhasAbertas } from "../recompensas.js";
import { atualizarPortoes, TIPOS, atualizarNomeados, NOMEADOS, NOM, migrarRegistroDungeons } from "../portoes.js";
import { mostrarGrandes, convidarGrandes } from "./grandes.js";
import { dungeonRankAberta, trackById } from "../tracks.js";
import { migrarPrincipal, principalId } from "../principal.js";
import { avisoPrincipal } from "./principal-ui.js";
import { RANK_COLORS } from "../fx.js";
import { botaoCompartilhar } from "../cartao.js";
import { nativo, temToque, toqueStatus, toqueCobrancas, syncNative, conferirAtualizacao, atualizacao } from "../native.js";

// Toque de recolher (20h às 8h, app Android 1.8+): lança no jogo o que foi pago no vigia, apresenta o recurso uma
// vez e, entre 5h e 8h, pergunta se já quer liberar os apps. Devolve true se mostrou algo.
async function toqueDeRecolher() {
  if (!temToque()) return false;
  let mostrou = false;
  const cob = toqueCobrancas();
  if (cob.length) {
    const evs = cob.map(c => grant(-c.xp, -c.ouro, `Toque de recolher: ${c.app}, ${c.min} min`, iso(new Date(c.t))));
    save(); nativo.toqueConfirmar(JSON.stringify(cob.map(c => c.id))); syncNative();
    await celebrate(evs);
    await aviso("Toque de recolher", `<p>Você pagou para usar apps durante o toque de recolher:</p><ul class="list">${evs.map(linhaEv).join("")}</ul>`);
    mostrou = true;
  }
  const st = toqueStatus(); if (!st) return mostrou;
  if (!S.toqueApresentado) {
    S.toqueApresentado = true; save();
    await aviso("Toque de recolher", `<p>Todo dia, das <b>20h às 8h</b>, os apps de vício (os da Zona de Penalidade e o Chrome) custam Ouro e XP para usar.</p>
      <ul class="list small"><li><span class="grow" style="text-align:left">${15} min por vez: 20 Ouro + 20 XP, e o preço dobra a cada vez na mesma noite (40, 80…). Sem saldo, não libera.</span></li>
      <li><span class="grow" style="text-align:left">Na tela do bloqueio dá para <b>vencer o impulso</b> (+XP) em vez de pagar.</span></li>
      <li><span class="grow" style="text-align:left">Depois das <b>5h</b>, ao abrir O Sistema, você pode liberar a manhã.</span></li>
      <li><span class="grow" style="text-align:left">Desligar leva 24 horas (na tela Bloqueio de apps).</span></li></ul>`);
    mostrou = true;
  }
  if (st.ativo && st.manha && !st.manhaLiberada && S.toqueManha !== today()) {
    S.toqueManha = today(); save();
    const liberar = await new Promise(res => {
      const o = modal(`<div class="ptitle"><span class="bang">!</span><h2>Bom dia, caçador</h2></div>
        <p class="center">O toque de recolher vai até as <b>8h</b>. Quer liberar os apps agora?</p>
        <div class="row"><button class="btn ghost grow" data-close>Esperar até as 8h</button><button class="btn primary grow" id="tq-lib">Liberar agora</button></div>`,
        { sys: true, onEnd: () => res(false) });
      o.querySelector("#tq-lib").onclick = () => { o._fim = null; o.remove(); res(true); };
    });
    if (liberar) toast(nativo.toqueLiberarManha() ? "Apps liberados até as 20h." : "Não deu para liberar agora.", 3500);
    mostrou = true;
  }
  return mostrou;
}

export const linhaEv = e => {
  const parts = [];
  if (e.xp) parts.push(`<b class="${e.xp > 0 ? "ok" : "bad"}">${e.xp > 0 ? "+" : ""}${e.xp} XP</b>`);
  if (e.gold) parts.push(`<b class="${e.gold > 0 ? "gold" : "bad"}">${e.gold > 0 ? "+" : ""}${e.gold} Ouro</b>`);
  if (e.hp) parts.push(`<b class="hpv">${e.hp > 0 ? "+" : ""}${e.hp} ${K().energia.nome}</b>`);
  return `<li><span class="grow" style="text-align:left">${esc(e.motivo)}</span><span class="num">${parts.join(" ")}</span></li>`;
};
const linhaTxt = t => `<li><span class="grow" style="text-align:left">${esc(t)}</span></li>`;

// Missão concluída: animação da missão → comemoração de nível/rank → janela da missão → Baú → títulos → classe
export async function telaMissaoConcluida(events, pos, w = null) {
  const todos = [...events, ...pos.ev];
  if (w) await missaoFx(w);
  await celebrate(todos);
  const li = levelInfo();
  const corposNovos = pos.marcos.filter(m => !m.corpo?.retido).length, retidos = pos.marcos.filter(m => m.corpo?.retido);
  await aviso("Missão diária concluída", `${momento(voltando() ? "volta" : "missao")}<p class="small muted" style="margin:0">[ O Sistema reconhece o seu esforço ]</p>
    <ul class="list">${todos.filter(e => e.xp || e.gold || e.hp || e.motivo).map(linhaEv).join("")}
      ${pos.linhas.map(linhaTxt).join("")}${pos.marcos.map(m => linhaTxt(`Marco: ${m.texto}`)).join("")}</ul>
    <p class="small muted">Nível ${li.level} · ${fmt(li.into)} / ${fmt(li.need)} XP${corposNovos ? ` · ${K().t.guardado(corposNovos)} esperando ${noExercito()}` : ""}
      ${retidos.length ? `<br>${K().t.guardado(retidos.length)} fica na ${trackById(retidos[0].corpo.retido)?.nome || "trilha secundária"}: só vai para ${oExercito()} se ela virar a principal.` : ""}</p>`,
    { botao: "Abrir o Baú do Sistema" });
  await abrirBauAnimado();
  await anunciarDungeonRank(); // a missão de hoje pode ter aberto a Dungeon de Rank (metade ou fim da fase)
  if (pos.campo?.bau) await bauFx(pos.campo.bau.raridade, RAR[pos.campo.bau.raridade].nome, RAR[pos.campo.bau.raridade].cor, pos.campo.bau.premios);
  await mostrarCrescimento(pos.niveis, pos.evolucoes);
  await mostrarTitulos(pos.titulos);
  if (escolhasAbertas().length) await aviso(poderEquipado("reescolher").nome, `<p>Viu o prêmio e pensou melhor? A escolha de hoje pode mudar <b>uma vez</b>, ${noExercito()}.</p>
    <a class="btn block" href="#/exercito" data-close>Rever a escolha</a>`, { botao: "Deixar como está" });
  await mostrarClasseSePreciso();
  refresh();
}

// Peças que subiram de nível (uma janela só) e que evoluíram (uma animação para cada)
export async function mostrarCrescimento(niveis = [], evolucoes = []) {
  for (const e of evolucoes) {
    const s = sombras().find(x => x.id === e.id); if (!s) continue;
    const c = catBase(s.cat) || {}, g = grauDe(e.para);
    await evolucaoFx({ arteDe: arteCol({ ...c, nome: s.nome, grau: e.de }, { tam: 220 }), artePara: arteCol({ ...c, ...s }, { tam: 220 }), nome: esc(nomeSombra(s)), para: g.nome, cor: g.cor });
  }
  const sobe = niveis.filter(n => !evolucoes.some(e => e.id === n.id));
  if (sobe.length) await aviso("Subiram de nível", `<ul class="list small">${sobe.map(n => `<li><span class="grow" style="text-align:left">${esc(n.nome)}</span><b class="num">Nv ${n.de} → ${n.para}</b></li>`).join("")}</ul>`);
}

// O baú da missão. O crítico do Assassino vem antes (XP) ou depois (Ouro do baú); o segundo baú, no fim
export async function abrirBauAnimado(date = today()) {
  const b = bauPendente(date); if (!b) return;
  marcarBauAberto(date);
  const crit = alvo => (b.criticos || []).find(c => c.acertou && c.alvo === alvo), x = crit("xp"), o = crit("bau");
  if (x) await critFx({ de: R.treinoXp, para: R.treinoXp * x.mult, unidade: "XP", mult: x.mult, linha: `${esc(x.nome)} · ${esc(x.poder)}` });
  await mostrarBau(b);
  if (o && b.ouro) await critFx({ de: Math.round(b.ouro / o.mult), para: b.ouro, unidade: "Ouro", mult: o.mult, linha: `${esc(o.nome)} · ${esc(o.poder)}` });
  if (b.segundo) await mostrarBau(b.segundo);
}
async function mostrarBau(b) {
  await bauFx(b.raridade, RAR[b.raridade].nome, RAR[b.raridade].cor, b.premios);
  // o Ouro do baú entra na hora em que ele foi sorteado; a chuva vem quando ele é revelado
  await ganhoFx({ ouro: b.premios.reduce((n, p) => n + (+(/^\+(\d+) Ouro/.exec(p)?.[1]) || 0), 0) });
}

// Item novo no Salão dos Artefatos. Lendários e relíquias têm a tela cheia
export const arteDoItem = (it, tam = 260) => arteItem(it.dado === "classe" && formaAtual() ? { ...it, forma: formaAtual() } : it, { tam });
export async function mostrarItem(it) {
  const rar = RAR[it.rar], sub = `${slotNome(it.slot)} · ${rar.nome}`, lend = it.rar === "lendario";
  if (lend || it.reliquia) return reliquiaFx({ arte: arteDoItem(it, 300), nome: esc(it.nome), cor: lend ? rar.cor : it.cor || rar.cor, sub: lend ? sub : `Relíquia · ${sub}`, hist: esc(it.hist || ""), lendario: lend });
  return itemFx({ arte: arteDoItem(it), nome: esc(it.nome), cor: rar.cor, sub, item: it });
}

// Recordes ainda não comemorados (depois de salvar Avaliação ou Dungeon de Rank)
export async function mostrarRecordes() {
  const lista = recordesNaoVistos(); save();
  for (const r of lista.slice(0, 4)) await recordeFx(esc(r.nome), fmt(r.de), fmt(r.para));
  if (lista.length) await momentoFx("recorde");
  if (lista.length) {
    const novos = lista.length, ret = lista.filter(r => typeof r.corpo === "string");
    const lbl = `${novos} recorde${novos > 1 ? "s" : ""}`, t = K().t;
    toast(ret.length === novos ? `${lbl} na ${trackById(ret[0].corpo)?.nome || "secundária"}: ${t.guardado(novos)} fica por lá até ela virar a principal.`
      : desperto() ? `${lbl}: ${t.guardado(novos)} esperando ${noExercito()}.` : `${lbl}! ${t.guardado(novos)} fica à sua espera até o rank D.`, 4500);
  }
  await mostrarTitulos(checarConquistas());
  save();
}

export async function mostrarTitulos(lista) {
  for (const t of lista) {
    await tituloFx(esc(t.nome), RAR[t.rar].nome, RAR[t.rar].cor, t.rar);
    if (t.rar === "lendario" || t.rar === "mitico" || t.rar === "epico") {
      await aviso("Título conquistado", `<p class="mid" style="color:${RAR[t.rar].cor}">${esc(t.nome)}</p><p class="small muted">${esc(t.desc)}</p>
        ${botaoCompartilhar("titulo", { nome: t.nome, rar: t.rar })}`);
    }
  }
}

// ---- a classe -------------------------------------------------------------------------------------------
// No rank E o jogador escolhe a classe e entra como Aprendiz (dá para trocar até o rank D). Ao vencer o chefe do D, a
// mudança de classe abre a coleção, o Salão dos Artefatos e o poder da semana.
const cartaClasse = (c, botao) => `<div class="classe cc-${c.id}${S.classe === c.id ? " minha" : ""}" style="--c:${c.graus.elite.cor}">
    <div class="cc-palco">${cenario(c.id, "D")}<div class="cc-figs">${["soldado", "cavaleiro", "elite"].map(g => { const [nome, detalhe] = [].concat(c.lista.D[g][0] || c.lista.C[g][0]); return arteCol({ grau: g, nome, detalhe, rank: "D" }, { tam: g === "cavaleiro" ? 104 : 78, classe: c.id }); }).join("")}</div></div>
    <div class="cc-txt"><div class="row between"><b class="mid">${c.nome}</b>${botao}</div><div class="cc-lema">${c.lema} “${c.palavra}.”</div><p class="small muted">${c.desc}</p></div></div>`;
export const listaClasses = () => CLASSES.map(c => cartaClasse(c, S.classe === c.id ? `<span class="chip ok">Sua classe</span>` : "")).join("");
export function escolhaDeClasse() {
  return new Promise(res => {
    const o = modal(`<div class="ptitle"><h2>Escolha a sua classe</h2></div>
      <p class="small">[ AVISO DO SISTEMA ] Todo caçador tem um jeito de ficar forte. Você começa como <b>Aprendiz</b>; ao vencer o chefe do rank D, a classe abre de verdade.</p>
      ${CLASSES.map(c => cartaClasse(c, S.classe === c.id ? `<span class="chip ok">Sua classe</span>` : `<button class="btn sm primary" data-classe="${c.id}">Escolher</button>`)).join("")}
      <p class="small muted">Dá para trocar enquanto você for Aprendiz. O que muda é a coleção, os poderes e as cores: os treinos, o XP e o Ouro são iguais em todas.</p>`, { onEnd: res });
    o.querySelectorAll("[data-classe]").forEach(b => b.onclick = async () => {
      if (!escolherClasse(b.dataset.classe)) return;
      const c = classeDe(S.classe); save(); o._fim = null; closeModal(); refresh();
      if (precisaDespertar()) { await mudancaDeClasse(); return res(); }
      await aviso(`Aprendiz de ${c.nome}`, `<p class="mid glow">“${c.palavra}.”</p><p>${c.lema} Cada recorde, marco e Dungeon vencida já deixa ${c.t.pf ? "uma" : "um"} <b>${c.t.pista}</b> esperando por você.</p>
        <p class="small muted">Vença a Dungeon de Rank D, <b>${esc(c.chefes.D.dungeon)}</b>, para abrir a classe.</p>`, { botao: "Começar" });
      res();
    });
  });
}
export async function mudancaDeClasse() {
  if (!despertarClasse()) return;
  const c = K(), it = itemClasse(), n = corpos().length, folga = c.energia; save(); refresh();
  await aviso("Mudança de classe", `<p>[ AVISO DO SISTEMA ] Você conquistou o rank D.</p><p class="mid glow">O Aprendiz acabou aqui.</p>`, { botao: "Continuar" });
  if (c.cenaClasse) await cenaFx(c.cenaClasse);
  await mostrarTitulos(checarConquistas());
  await mostrarItem(it);
  await aviso(`Você agora é um ${c.nome}`, `<p>${c.t.boasVindas(n)}</p>
    <p class="small muted"><b>${esc(c.item.formas ? `${c.item.nome}: ${nomeForma("D")}` : c.item.nome)}</b> é a primeira peça do seu Salão dos Artefatos. ${folga.f ? "A" : "O"} <b>${folga.nome}</b> sobe 1 por missão, e ${HP.folga} valem um dia de folga (${folga.folga}).
    As outras 20 peças caem das Dungeons.</p>`, { botao: `Ir para ${oExercito()}` });
  save(); go("exercito");
}
export async function mostrarClasseSePreciso() {
  if (precisaEscolherClasse()) await escolhaDeClasse();
  else if (precisaDespertar()) await mudancaDeClasse();
}
// O item da classe muda de forma a cada rank (Ezer cresce, o Manto troca de nome…): a cena e o aviso
export async function mostrarFormaNova(r) {
  if (!r) return false;
  const c = K(), f = c.item.formas[r]; save();
  await cenaFx(c.cenas[r]);
  (S.cenas ||= {})[c.id] = [...new Set([...(S.cenas[c.id] || []), r])]; save();
  await aviso(f.nome, `<div style="display:grid;place-items:center">${arteDoItem(itemClasse(), 170)}</div><p>${f.desc}</p><p class="small muted">Você pode rever a cena na ficha ${c.id === "ranger" ? "de Ezer" : "do item"}, no Salão dos Artefatos.</p>`);
  return true;
}

// Avisos ao abrir o app (depois do relatório do dia): Portão de Emergência ignorado, relatório semanal,
// Portão que acabou de abrir e a mudança de classe pendente.
export async function avisosDoSistema() {
  if (migrarClasse()) save(); // 3.0: quem já era Necromante continua Necromante
  virarSemanaPoder();
  migrarPrincipal(); save(); // antes de tudo: as vitórias em Dungeon de Rank (título Matador de Chefes) vêm daqui
  iniciarRecompensas();
  const mig = migrarArsenal(); save();
  const reg = migrarRegistro(); save();
  migrarRegistroDungeons(); save();
  const antes = !!atualizacao;
  const atual = nativo ? !!(await conferirAtualizacao()) : false;
  const { eventos, abriu, fechou } = atualizarPortoes();
  const nomeados = atualizarNomeados();
  const perdidos = Object.entries(S.nomeados || {}).filter(([, g]) => g.avisoFalha); // nomeada perdida (prazo ou dia marcado)
  save();
  const rel = relatorioPendente(); save();
  const toque = await toqueDeRecolher();
  const arsenal = mig && (mig.ouro || possui("manto-necromante"));
  const registro = reg?.total && S.classe === "necromante";
  const mostrou = !!(toque || eventos.length || rel || abriu || fechou.length || perdidos.length || nomeados.length || arsenal || registro || precisaEscolherClasse() || precisaDespertar() || atual !== antes);
  if (registro) await aviso("Registro das Sombras", `<p>O exército agora tem <b>100 sombras com nome e número</b>: 65 Soldados, 20 Elites, 10 Cavaleiros, 4 Comandantes e o Marechal.
      As de cada rank só se levantam com você naquele rank ou acima, então o Registro só fecha no S.</p>
    <p>Elas sobem 1 nível a cada 10 missões e evoluem: Soldado → Elite → Cavaleiro.</p>
    ${reg.total ? `<p class="small muted">As suas ${reg.total} sombras já entraram no Registro${reg.absorvidos ? ` (${reg.absorvidos} sem vaga foram absorvidas pelo exército)` : ""}.</p>` : ""}`, { botao: "Ver o Registro" });
  if (!S.ritualApresentado && S.profile) {
    S.ritualApresentado = true; save();
    await aviso("Ritual do dia", `<p>Agora, na primeira abertura de cada dia, o Sistema pode lembrar <b>por que você começou</b>: o seu rank, a sua foto de antes, a de agora, a da meta e a sua frase.</p>
      <p class="small muted">Configure em <b>Perfil → Meu porquê</b>. Enquanto estiver vazio, o ritual não aparece.</p>
      <a class="btn primary block" href="#/porque" data-close>Configurar agora</a>`, { botao: "Depois" });
  }
  if (arsenal) {
    if (mig.ev) await celebrate([mig.ev]);
    await aviso("O Salão dos Artefatos chegou", `${possui("manto-necromante") ? `<p>São <b>21 peças do Necromante</b> para colecionar: 9 armas, 6 livros de invocação, 5 anéis e o seu Manto. Elas caem das Dungeons, nunca repetidas.</p>
      <p>O seu <b>Manto</b> agora guarda <b class="hpv">HP</b>: +1 por missão, por Dungeon vencida e por dia de atividades com 250 kcal. Com ${HP.folga} HP, troque por um dia de folga.</p>
      <p class="small muted">O Marechal só se levanta com os 6 livros e o Manto no Salão dos Artefatos.</p>` : ""}
      ${mig.ouro ? `<p class="small">Os ${mig.velhos} itens provisórios saíram e viraram <b class="gold">+${mig.ouro} Ouro</b>.</p>` : ""}`, { botao: "Abrir o Salão dos Artefatos" });
  }
  for (const k of nomeados) {
    const N = NOMEADOS[k];
    await portaoFx(N.nome, N.cor, `Escolha o dia em até ${NOM.escolher} dias · toque para continuar`);
    await aviso(N.nome, `<p>Abriu. Você tem <b>${NOM.escolher} dias</b> para escolher o dia: são umas 4 horas ou mais, com 21 km de corrida e 40 km de bike pelo GPS.</p>
      <a class="btn primary block" href="#/portao" data-close>Ver o desafio e escolher o dia</a>`, { botao: "Depois" });
  }
  // dungeons que fecharam pelo prazo (antes da cobrança da Emergência ignorada)
  for (const p of fechou) {
    const T = TIPOS[p.tipo];
    await dungeonFechouFx(`${T.nome} · rank ${p.rank}`, T.cor, p.status === "ignorado"
      ? `Obrigatória e ignorada: o prazo acabou em ${fmtD(p.fecha)} · toque para continuar`
      : `O prazo acabou em ${fmtD(p.fecha)}. O que ela guardava se perdeu · toque para continuar`);
  }
  for (const [k, g] of perdidos) {
    const N = NOMEADOS[k];
    await dungeonFechouFx(N.nome, N.cor, `${g.avisoFalha.motivo}. ${g.status === "esgotado" ? "As chances deste rank acabaram" : "Ela volta em algumas semanas"} · toque para continuar`);
    delete g.avisoFalha; save();
  }
  if (eventos.length) await aviso("Dungeon", `<ul class="list">${eventos.map(linhaEv).join("")}</ul>`);
  if (rel) {
    await aviso("Relatório semanal do Sistema", `<p>Semana de ${fmtD(rel.ws)} a ${fmtD(rel.we)}</p>
      <div class="grid3"><div class="tile"><div class="lbl">Missões</div><div class="val num">${rel.missoes}/${rel.cobradas}</div></div>
      <div class="tile"><div class="lbl">XP</div><div class="val num">${rel.xp >= 0 ? "+" : ""}${fmt(rel.xp)}</div></div>
      <div class="tile"><div class="lbl">Nível</div><div class="val num">${rel.nivelIni}→${rel.nivelFim}</div></div></div>
      <a class="btn block" style="margin-top:10px" href="#/relatorio/${rel.ws}" data-close>Ver relatório completo</a>`, { botao: "Fechar" });
  }
  if (abriu) await portaoFx(TIPOS[abriu.tipo].nome + " · rank " + abriu.rank, TIPOS[abriu.tipo].cor,
    abriu.tipo === "emergencia" ? `Obrigatória · fecha ${fmtD(abriu.fecha)} à meia-noite` : `Fecha ${fmtD(abriu.fecha)} à meia-noite · toque para continuar`);
  const pri = await avisoPrincipal(); // 2.5: com 2+ trilhas, escolher a principal (uma vez)
  const dr = await anunciarDungeonRank();
  await mostrarClasseSePreciso();
  const forma = await mostrarFormaNova(avancarForma()); // quem entrou num rank alto avança uma forma por semana
  const gp = await mostrarGrandes() || await convidarGrandes(); // Grandes Prêmios: o que abriu, ou o convite para escolher
  const med = await avisoMedidas();
  return mostrou || pri || dr || forma || gp || med;
}

// Dias fixos das medidas semanais (dois por semana): um aviso na primeira abertura do dia (o Início também lembra até medir)
async function avisoMedidas() {
  const t = today();
  if (!S.profile || S.avisoMedidas === t || !diaDeMedirHoje(t) || document.querySelector(".fx")) return false;
  S.avisoMedidas = t; save();
  await aviso("Dia de medir", `<p>Hoje é ${WEEKDAYS[weekday(t)].toLowerCase()}, um dos seus dias de medir.</p>
    <p class="small">De manhã, antes de treinar, junto com o abdômen. Meça cada medida <b>duas vezes</b>, tirando e recolocando a
    fita: o Sistema guarda a média e avisa se as duas ficarem longe uma da outra.</p>
    ${semanalDaXp(t) ? `<p class="small glow">+${R.semanalXp} XP</p>` : ""}
    <a class="btn primary block" href="#/medidas/semanal" data-close>Medir agora</a>`, { botao: "Depois" });
  return true;
}

// Dungeon de Rank: anuncia com a animação de portal (na cor do rank que ela dá) quando abre, quando a 2ª entrada
// abre e quando reabre depois de 7 dias. Uma vez cada (S.avisoRank guarda a última anunciada).
export async function anunciarDungeonRank() {
  const a = dungeonRankAberta();
  if (!a || S.avisoRank === a.chave || document.querySelector(".fx")) return false;
  S.avisoRank = a.chave; save();
  const cor = RANK_COLORS[a.rank], k = chefeDe(a.rank), st = a.st;
  const tipo = { antecipada: "entrada antecipada", confirmacao: "confirmação", final: "fim da fase", segunda: "2ª entrada" }[a.tipo];
  await portaoFx(a.nome, cor, `Dungeon de Rank ${a.rank} · ${tipo} · toque para continuar`,
    a.tipo === "segunda" ? `[ AVISO DO SISTEMA ] A 2ª entrada na Dungeon de Rank ${a.rank} está liberada.`
      : a.reabriu ? `[ AVISO DO SISTEMA ] A Dungeon de Rank ${a.rank} reabriu.` : `[ AVISO DO SISTEMA ] Uma Dungeon de Rank se abriu.`);
  const como = {
    antecipada: `<p>Você completou metade da fase <b>${esc(a.ph.nome)}</b>. Pode entrar agora, se quiser: vale pela <b>média de 2 entradas</b> em dias diferentes (a 2ª de 2 a 7 dias depois da 1ª). Se não vencer, nada perde.</p>`,
    confirmacao: `<p>Degrau de confirmação: vença e o rank <b>${a.rank}</b> passa a ser o seu (a trilha principal foi medida acima do seu rank). <b>Uma entrada basta</b>.</p>`,
    final: `<p>Você concluiu todas as etapas da fase <b>${esc(a.ph.nome)}</b>. Agora é com o chefe: <b>uma entrada basta</b>.</p>`,
    segunda: st.ate ? `<p>A 2ª entrada vai até <b>${fmtD(st.ate)}</b>. Vence se a média das duas bater a meta em cada prova.</p>` : "",
  }[a.tipo];
  await aviso(`Dungeon de Rank ${a.rank}`, `<p class="mid" style="color:${cor};margin-top:0"><b>${esc(a.nome)}</b></p>
    ${a.reabriu ? `<p class="small muted">Passaram os 7 dias desde a última entrada.</p>` : ""}${como}
    ${st.partes.length > 1 ? `<p>Ela é em <b>${st.partes.length} dias</b>, em qualquer ordem: ${st.partes.map(x => `${esc(x.nome.toLowerCase())}${x.estado === "ok" ? " (vencido)" : ""}`).join(", ")}.</p>` : ""}
    <p>Chefe: <b style="color:${k.cor}">${esc(k.nome)}</b>. Cada prova é uma parte da vida dele: bata a meta em todas para derrotá-lo.</p>
    <p class="small glow">${S.track?.id === principalId() ? `Vencendo: rank ${a.rank} na hora, +${R.testeXp} XP, +${R.testeOuro} Ouro e ${a.rank === "D" && !desperto() ? "a mudança de classe" : `o chefe do seu lado, ${noExercito()}`}.`
      : `Trilha secundária (${esc(trackById(S.track.id)?.nome || "")}): vencendo, rank ${a.rank} nela, +${R.testeSecXp} XP, +${R.testeSecOuro} Ouro e o título da trilha. O chefe e a classe vêm só da principal.`}</p>
    <a class="btn primary block" href="#/treino" data-close>Ver a Dungeon de Rank</a>`, { botao: "Depois" });
  return true;
}
const fmtD = d => d.split("-").reverse().slice(0, 2).join("/");
