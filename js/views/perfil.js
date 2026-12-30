// Perfil: despertar (cadastro), status, ajustes, casa, trilha e backup
import { nativo, saveFile, copyText } from "../native.js";
import { views, actions, refresh, go } from "../core.js";
import { S, save, resetAll, replaceState, photos } from "../store.js";
import { today, addDays, esc, fmt, num, fmtDate, WEEKDAYS, weekday, getPreciseFix, $ } from "../util.js";
import { header, panel, toast, sysMessage, confirmBox, modal, closeModal } from "../ui.js";
import { levelInfo, nextRank, tmb, weightOn, applyAutoKcal, KCAL_AUTO, emViagemDia, opcoesTroca, trocarDescanso, desfazerTroca, podeDesfazerTroca, pendingDebts, revalidateDebts, grant, MULTA_MIN, rankDe } from "../game.js";
import { janelaStatus } from "./titulos.js";
import { trilhaFx, missaoAberturaFx } from "../fx.js";
import { imagemAbertura, centroAbertura, salvarAbertura, removerAbertura } from "../abertura.js";
import { ritual } from "../ritual.js";
import { currentTrack, TRACKS, trackById, ativas, multi, setFoco, progress, nomeDungeonRank, confirmacaoStatus } from "../tracks.js";
import { principalId, rotuloRank, precisaEscolherPrincipal, MINIMO, minimoSemanal } from "../principal.js";
import "./principal-ui.js"; // ações tornarPrincipal e escolherPrincipal

function profileForm(p = {}, first = false) {
  const f = (name, label, attrs = "", val = p[name]) => `<div class="field"><label for="pf-${name}">${label}</label>
    <input id="pf-${name}" name="${name}" value="${esc(val ?? "")}" ${attrs}></div>`;
  return `<form data-act="saveProfile">
    ${f("nome", "Nome do jogador", "required maxlength=40")}
    <div class="grid2">
      ${f("nasc", "Nascimento", 'type="date" required')}
      <div class="field"><label for="pf-sexo">Sexo</label><select id="pf-sexo" name="sexo">
        ${["masculino", "feminino"].map(s => `<option ${p.sexo === s ? "selected" : ""}>${s}</option>`).join("")}</select></div>
      ${f("altura", "Altura (cm)", 'inputmode="decimal" required')}
      ${f("pesoInicial", "Peso inicial (kg)", 'inputmode="decimal" required')}
      ${f("metaPeso", "Meta de peso (kg)", 'inputmode="decimal"')}
      ${f("metaMargem", "Margem da meta (± kg)", 'inputmode="decimal"', p.metaMargem ?? "")}
      ${f("metaAbdomen", "Meta de abdômen (cm)", 'inputmode="decimal"')}
      ${f("metaKcal", "Meta de calorias por dia", `inputmode="numeric" ${p.kcalAuto ? "readonly" : ""}`)}
      <div class="field"><label for="pf-rest">Dia de descanso</label><select id="pf-rest" name="restDay">
        ${WEEKDAYS.map((d, i) => `<option value="${i}" ${(p.restDay ?? 0) === i ? "selected" : ""}>${d}</option>`).join("")}</select>
        ${first ? "" : `<span class="small muted">Só por uma semana? Use "Trocar o descanso de uma semana", acima.</span>`}</div>
      ${f("multa", `Multa por falta (R$ por pessoa, mín. ${MULTA_MIN})`, 'inputmode="numeric"', Math.max(MULTA_MIN, p.multa ?? 10))}
      ${first ? "" : f("minDist", "Distância mínima de casa (m, mín. 1000)", 'inputmode="numeric"', Math.max(1000, p.minDist ?? 1000))}
      ${first ? "" : f("minMin", "Tempo mínimo de treino (min, mín. 30)", 'inputmode="numeric"', Math.max(30, p.minMin ?? 30))}
    </div>
    ${first ? "" : `<div class="tile" style="margin-bottom:12px">
      <label class="row" style="text-transform:none;letter-spacing:0;font-size:1rem;color:var(--text);margin:0">
        <input type="checkbox" name="kcalAuto" ${p.kcalAuto ? "checked" : ""}> Ajustar a meta de calorias automaticamente</label>
      <div class="grid2" style="margin-top:10px">
        ${f("kcalDeficit", "Déficit diário (kcal)", 'inputmode="numeric"', p.kcalDeficit ?? KCAL_AUTO.deficit)}
        ${f("kcalPiso", "Nunca abaixo de (kcal)", 'inputmode="numeric"', p.kcalPiso ?? KCAL_AUTO.piso)}</div>
      <p class="small muted" style="margin:0">Recalcula toda semana pelo seu peso e, depois de ~5 semanas, também pelo quanto você realmente emagreceu comendo o que registrou.</p></div>`}
    ${first ? "" : `<label class="row" style="text-transform:none;letter-spacing:0;font-size:1rem;color:var(--text);margin:0 0 12px">
      <input type="checkbox" name="som" ${p.som !== false ? "checked" : ""}> Sons nas comemorações de nível e rank</label>`}
    <button class="btn primary block">${first ? "Despertar" : "Salvar perfil"}</button></form>`;
}

export function onboarding() {
  return `<div class="stack" style="margin-top:24px">
    <div class="center"><div class="rank" style="margin:10px auto 22px"><span>E</span></div>
      <h1 class="glow">O Sistema</h1><p class="muted">Você foi escolhido como Jogador. Preencha seus dados para despertar.</p></div>
    ${panel("Despertar", profileForm({}, true))}
    ${panel("Já tenho um backup", `<p class="small muted" style="margin-top:0">Vindo do navegador ou de outro celular? Continue de onde parou:</p>
      <p class="small" style="margin:0 0 6px"><b>Pela área de transferência</b> (mais fácil): no app antigo, Perfil → <b>Copiar backup</b>; aqui, toque em Colar backup.</p>
      <button class="btn primary block" data-act="pasteBackup">Colar backup</button>
      <p class="small" style="margin:12px 0 6px"><b>Pelo arquivo</b>: no app antigo, Perfil → Baixar backup; aqui, escolha o arquivo.</p>
      <label class="btn block">Restaurar do arquivo<input type="file" accept="application/json,.json,text/plain,*/*" class="hidden" data-chg="importData"></label>`)}</div>`;
}

actions.saveProfile = d => {
  const first = !S.profile, p = { ...(S.profile || {}) };
  p.nome = d.nome.trim(); p.nasc = d.nasc; p.sexo = d.sexo;
  for (const k of ["altura", "pesoInicial", "metaPeso", "metaMargem", "metaAbdomen", "metaKcal", "pessoas", "multa", "minDist", "minMin"]) {
    if (k in d) p[k] = num(d[k]);
  }
  if (!(p.altura > 100 && p.altura < 250)) return toast("Altura inválida (em cm).");
  if (!(p.pesoInicial > 20 && p.pesoInicial < 400)) return toast("Peso inválido.");
  p.restDay = +d.restDay;
  const autoAntes = !!p.kcalAuto, ajusteAntes = `${p.kcalDeficit}|${p.kcalPiso}`;
  if (!first) {
    p.kcalAuto = d.kcalAuto === "on";
    p.som = d.som === "on";
    p.kcalDeficit = Math.min(1000, Math.max(0, Math.round(num(d.kcalDeficit) ?? KCAL_AUTO.deficit)));
    p.kcalPiso = Math.max(1200, Math.round(num(d.kcalPiso) ?? KCAL_AUTO.piso));
  }
  p.pessoas = Math.max(1, Math.round(p.pessoas ?? 3)); const multaDigitada = Math.round(p.multa ?? 10); p.multa = Math.max(MULTA_MIN, multaDigitada);
  p.minDist = Math.max(1000, Math.round(p.minDist ?? 1000)); p.minMin = Math.max(30, Math.round(p.minMin ?? 30));
  // multa mudou com penalidade pendente: vale para as pendentes, e fica registrado
  const multaAntes = S.profile?.multa ?? 10;
  if (!first && p.multa !== multaAntes && pendingDebts().length) grant(0, 0, `Multa alterada de R$ ${multaAntes} para R$ ${p.multa} com penalidade pendente`);
  // mudou o descanso fixo: as trocas de semana que ainda não começaram caem (eram sobre o descanso antigo)
  if (!first && S.profile.restDay !== p.restDay && S.trocasDescanso?.length) S.trocasDescanso = S.trocasDescanso.filter(x => x.para <= today());
  S.profile = p;
  revalidateDebts();
  // ligou o automático ou mudou déficit/piso: aplica na hora, sem limite de passo
  const auto = p.kcalAuto && (!autoAntes || ajusteAntes !== `${p.kcalDeficit}|${p.kcalPiso}`) ? applyAutoKcal(true) : null;
  if (first) { S.game.lastProcessed = addDays(today(), -1); S.profile.criado = today(); }
  save();
  if (first) {
    go("treino");
    sysMessage("Você despertou", `<p class="mid glow">Bem-vindo, ${esc(p.nome)}.</p>
      <p>Rank <b>E</b> · Nível 1. Escolha uma trilha, cumpra as missões diárias e evolua.</p>
      <p class="small">Você escolhe a classe agora e começa como <b>Aprendiz</b>. No rank <b>D</b>, vencendo o chefe, ela abre de verdade.</p>
      <p class="small muted">Próximos passos: escolher a trilha, montar a Dieta padrão em Comida e cadastrar sua casa no Perfil.</p>`);
  } else {
    toast(multaDigitada < MULTA_MIN ? `Perfil salvo. A multa mínima é R$ ${MULTA_MIN}.` : auto ? `Perfil salvo. Meta de calorias: ${auto.nova} kcal.` : "Perfil salvo.", 4000);
    refresh();
  }
};

// ---- troca do descanso de uma semana -------------------------------------------------------------
const diaNome = d => WEEKDAYS[weekday(d)].toLowerCase();
const noDia = d => `${weekday(d) % 6 ? "na" : "no"} ${diaNome(d)} ${fmtDate(d, { day: "2-digit", month: "2-digit" })}`;
const mesNome = d => fmtDate(d, { month: "long" });
function trocaPanel() {
  const t = today(), op = opcoesTroca(t);
  const marcadas = (S.trocasDescanso || []).filter(x => x.de >= t).map(x => `<div class="tile" style="margin-bottom:8px">
    <div>Descanso <b>${noDia(x.para)}</b>; ${noDia(x.de)} é dia de missão.</div>
    ${podeDesfazerTroca(x, t) ? `<button class="btn sm ghost" style="margin-top:6px" data-act="desfazerTroca" data-de="${x.de}">Desfazer a troca</button>` : ""}</div>`).join("");
  const semanas = (op.semanas || []).filter(s => !s.feita).map(s => `<div class="lbl" style="margin-top:8px">Semana de ${fmtDate(s.ws, { day: "2-digit", month: "2-digit" })} a ${fmtDate(s.de, { day: "2-digit", month: "2-digit" })}: descansar em vez ${s.de && weekday(s.de) % 6 ? "da" : "do"} ${diaNome(s.de)}</div>
    ${s.dias.length ? `<div class="row" style="flex-wrap:wrap;gap:6px;margin-top:4px">${s.dias.map(d => `<button class="btn sm" data-act="trocarDescanso" data-para="${d}">${WEEKDAYS[weekday(d)].slice(0, 3)} ${fmtDate(d, { day: "2-digit", month: "2-digit" })}</button>`).join("")}</div>`
      : `<p class="small muted" style="margin:4px 0 0">Nenhum dia livre: ${[...new Set([0, 1, 2, 3, 4, 5].map(i => addDays(s.ws, i)).filter(d => d >= t).map(d => d.slice(0, 7)))].some(m => (S.trocasDescanso || []).some(x => x.para.slice(0, 7) === m)) ? "a troca do mês já foi usada" : "a semana já está no fim"}.</p>`}`).join("");
  return panel("Trocar o descanso de uma semana", `<p class="small muted" style="margin-top:0">O descanso de uma semana vai para outro dia da mesma semana, e o descanso de sempre daquela semana vira dia de missão. <b>Uma troca por mês</b>, só de hoje em diante; dá para desfazer até a véspera do novo descanso. A semana do jogo, a dungeon semanal, os bônus e as métricas não mudam.</p>
    ${marcadas}${op.motivo ? `<p class="small warn">${op.motivo}</p>` : semanas}`);
}
actions.trocarDescanso = async ({ para }) => {
  const s = opcoesTroca().semanas?.find(s => s.dias.includes(para));
  if (!s) { toast("Esse dia não pode mais virar descanso."); return refresh(); }
  if (!await confirmBox("Trocar o descanso", `Descanso ${noDia(para)}, e ${noDia(s.de)} vira dia de missão. É a troca de ${mesNome(para)} (uma por mês). Dá para desfazer até a véspera.`, "Trocar")) return;
  if (trocarDescanso(para)) toast(`Descanso trocado: ${noDia(para)}.`, 4000);
  refresh();
};
actions.desfazerTroca = async ({ de }) => {
  if (!await confirmBox("Desfazer a troca", `O descanso volta para ${noDia(de)}, e a troca do mês fica livre de novo.`, "Desfazer")) return;
  toast(desfazerTroca(de) ? "Troca desfeita." : "Não dá mais para desfazer: o novo descanso já chegou.", 4000);
  refresh();
};

function kcalPanel(c, em) {
  const fase = { emagrecer: "Emagrecendo", faixa: "Na faixa da meta: déficit pela metade", manter: "No alvo: manutenção" }[c.fase];
  return panel("Meta de calorias automática", `<p class="mid glow num" style="margin:0">${fmt(S.profile.metaKcal)} kcal/dia</p>
    <p class="small muted" style="margin-top:2px">${fase} · ${emViagemDia() ? "revisões pausadas no modo viagem: voltam quando você encerrar"
      : `próxima revisão em ${fmtDate(addDays(em, KCAL_AUTO.intervalo))}`}${c.ate && c.ate < em ? ` · conta feita com os dados até ${fmtDate(c.ate)}, véspera da viagem` : ""}</p>
    <table class="t">
      <tr><td>Peso de tendência</td><td class="num">${fmt(c.peso, 1)} kg</td></tr>
      <tr><td>Gasto pela fórmula</td><td class="num">${fmt(c.formula)} kcal</td></tr>
      <tr><td>Gasto pelos seus dados</td><td class="num">${c.real ? fmt(c.real) + " kcal" : "<span class='muted'>ainda sem dados</span>"}</td></tr>
      <tr><td>Gasto usado</td><td class="num">${fmt(c.gasto)} kcal</td></tr>
      <tr><td>Déficit</td><td class="num">−${fmt(c.deficit)} kcal</td></tr></table>
    <p class="small muted">${c.real ? `Últimos ${c.base.dias} dias: comeu em média ${fmt(c.base.media)} kcal e o peso variou ${fmt(c.base.porSemana, 2)} kg/semana.`
      : "Os dados reais entram depois de umas 5 semanas de pesagens e alimentação registradas (as 2 primeiras são ignoradas por causa da perda de água)."}
      Cada ajuste muda no máximo ${KCAL_AUTO.passoMax} kcal, e a meta nunca fica abaixo de ${fmt(c.piso)} kcal.</p>`);
}

views.perfil = () => {
  const p = S.profile, li = levelInfo(), nr = nextRank(li), t = currentTrack();
  const done = Object.values(S.days).filter(d => d.workout?.done);
  const stat = (n, v) => `<div class="tile"><div class="lbl">${n}</div><div class="val num">${v}</div></div>`;
  return `${header()}<div class="stack">
    ${panel("Janela de Status", `${janelaStatus()}<div class="grid3" style="margin-top:10px">
      ${stat("Rank", li.rank)}${stat("Nível", li.level)}${stat("XP total", fmt(S.game.xp))}</div>
      ${multi() ? `<div class="tile" style="margin-top:8px"><div class="lbl">Rank por trilha</div>
        <div class="small">${ativas().map(id => `${trackById(id).icone} ${trackById(id).nome}${id === principalId() ? " ★" : ""}: <b class="glow">${rotuloRank(id)}</b>`).join(" · ")}</div></div>` : ""}
      ${nr ? `<div class="tile" style="margin-top:8px"><div class="lbl">Para o rank ${nr.rank}</div>
        <div class="small">○ ${confirmacaoStatus(principalId()) ? `Vencer a Dungeon de Rank ${nr.rank} de confirmação (um degrau a cada 14 dias)` : `Vencer a Dungeon de Rank ${nr.rank} (${nomeDungeonRank(nr.rank)})${multi() ? " na trilha principal" : ""}`}</div></div>` : `<p class="glow">Rank máximo alcançado.</p>`}
      <p class="small muted">O rank vem da Dungeon de Rank: venceu, sobe na hora, em qualquer nível${multi() ? " (o seu rank é o da trilha principal ★)" : ""}. O nível mede a sua constância.
      <br>Metabolismo de repouso estimado: ${fmt(tmb())} kcal/dia (peso ${fmt(weightOn(), 1)} kg).</p>`)}
    ${panel("Meu porquê", `${ritual().porque ? `<blockquote class="rt-msg" style="margin:0 0 12px">${esc(ritual().porque)}</blockquote>` : `<p style="margin-top:0">A frase e as fotos que o Sistema mostra na primeira abertura de cada dia. Ainda sem frase.</p>`}
      <a class="btn block" href="#/porque">Editar a frase e as fotos</a>`)}
    ${panel("Casa (para o ponto)", `<p>${p.home?.acc ? `Casa cadastrada <span class="ok">✔</span> <span class="small muted num">(precisão ±${p.home.acc} m)</span>`
      : p.home ? `<span class="warn">Recadastre a casa: o cadastro antigo não tinha checagem de precisão do GPS.</span>` : `<span class="warn">Casa ainda não cadastrada.</span>`}</p>
      <p class="small muted">Esteja dentro de casa ao tocar no botão. O ponto de treino só vale a mais de ${fmt(Math.max(1000, p.minDist ?? 1000) / 1000, 1)} km daqui. O GPS precisa estar preciso (Android: Chrome com "Usar local preciso" ligado). A localização fica guardada só neste aparelho.</p>
      <button class="btn block" data-act="setHome">${p.home?.acc ? "Atualizar: estou em casa agora" : "Definir: estou em casa agora"}</button>`)}
    ${trilhaPanel(t)}
    ${p.kcalAuto && p.kcalAutoCalc ? kcalPanel(p.kcalAutoCalc, p.kcalAutoEm) : ""}
    ${trocaPanel()}
    ${aberturaPanel()}
    ${panel("Dados do jogador", profileForm(p))}
    ${panel("Backup", `<p class="small muted" style="margin-top:0">Seus dados ficam só neste aparelho. Baixe um backup de vez em quando. As fotos vão num arquivo separado: <b>Baixar fotos</b>.</p>
      <div class="row"><button class="btn grow" data-act="exportData">Baixar backup</button>
      <button class="btn grow" data-act="copyBackup">Copiar backup</button></div>
      <div class="row" style="margin-top:8px"><label class="btn ghost grow">Restaurar do arquivo<input type="file" accept="application/json,.json,text/plain,*/*" class="hidden" data-chg="importData"></label>
      <button class="btn ghost grow" data-act="pasteBackup">Colar backup</button></div>
      <div class="row" style="margin-top:8px"><button class="btn grow" data-act="exportarFotos">Baixar fotos</button>
      <label class="btn ghost grow">Restaurar fotos<input type="file" accept="application/json,.json,text/plain,*/*" multiple class="hidden" data-chg="importarFotos"></label></div>
      <button class="btn danger block sm" style="margin-top:10px" data-act="wipe">Apagar tudo e recomeçar</button>`)}</div>`;
};

// Abertura da aba Missão: a imagem fica só neste aparelho (abertura.js). O fundo claro sai sozinho, se o jogador quiser.
function aberturaPanel() {
  const img = imagemAbertura();
  return panel("Abertura da Missão", `<p class="small muted" style="margin-top:0">A imagem que aparece ao entrar na aba Missão. Ela fica só neste aparelho: não vai para a internet (só entra no arquivo do <b>Baixar fotos</b>, que fica com você).</p>
    ${img ? `<div class="ab-prev"><img src="${img}" alt="Imagem atual da abertura"></div>` : `<p class="small">Agora: a silhueta padrão.</p>`}
    <form data-act="aberturaImagem">
      <div class="field"><label for="ab-arq">${img ? "Trocar a imagem" : "Escolher imagem"}</label><input id="ab-arq" type="file" name="foto" accept="image/*" required></div>
      <label class="row" style="gap:10px;align-items:flex-start;text-transform:none;letter-spacing:0;font-size:1rem;color:var(--text);margin:0 0 12px">
        <input type="checkbox" name="fundo" checked style="width:auto;margin-top:4px"><span>Tirar o fundo claro <span class="small muted">(o xadrez de "PNG" baixado da internet, ou branco)</span></span></label>
      <button class="btn primary block">Usar esta imagem</button></form>
    <div class="row" style="margin-top:8px"><button class="btn ghost grow" data-act="aberturaVer">Ver a abertura</button>
      ${img ? `<button class="btn ghost grow" data-act="aberturaPadrao">Voltar à silhueta</button>` : ""}</div>`);
}
const verAbertura = () => missaoAberturaFx({ classe: S.classe || "sem-classe", texto: "Prévia da abertura", completa: true, img: imagemAbertura(), centro: centroAbertura() });
actions.aberturaVer = verAbertura;
actions.aberturaImagem = async (d, form) => {
  const file = form.foto.files[0]; if (!file) return;
  const tirar = d.fundo === "on";
  toast("Preparando a imagem…", 20000);
  let tirou;
  try { tirou = await salvarAbertura(file, tirar); } catch { return toast("Não consegui ler essa imagem."); }
  toast(tirou ? "Imagem salva, sem o fundo." : tirar ? "Imagem salva. Não achei fundo claro para tirar." : "Imagem salva.");
  refresh(); verAbertura();
};
actions.aberturaPadrao = async () => {
  if (!await confirmBox("Voltar à silhueta", "A imagem sai da abertura e do aparelho.", "Tirar")) return;
  await removerAbertura(); toast("Abertura com a silhueta padrão."); refresh();
};

actions.setHome = async () => {
  toast("Verificando sua localização pelo GPS…", 30000);
  try {
    const pos = await getPreciseFix({ onUpdate: b => { const t = $("#toast"); if (t) t.textContent = `Verificando sua localização… precisão ±${b.acc} m`; } });
    S.profile.home = { lat: pos.lat, lon: pos.lon, acc: pos.acc, em: today() };
    save(); refresh(); $("#toast")?.remove();
    sysMessage("Casa cadastrada", `<p>Precisão do GPS: <b>±${pos.acc} m</b>.</p><p class="small muted">O ponto de treino só vale a mais de ${fmt(Math.max(1000, S.profile.minDist ?? 1000) / 1000, 1)} km daqui.</p>`);
  } catch (e) { $("#toast")?.remove(); sysMessage("Casa não cadastrada", `<p>${esc(e.message)}</p>`); }
};

// Trilhas (2.5): uma é a principal (★), as outras são secundárias. Para mudar de trilha, inicie a nova como secundária
// e torne-a principal (promoção, ou troca com perdas se o rank dela for menor).
function trilhaPanel(t) {
  const outras = TRACKS.filter(x => !x.building && !ativas().includes(x.id));
  if (!t && !ativas().length) {
    return panel("Trilha", `<p>Nenhuma trilha escolhida.</p><button class="btn ghost block" data-act="changeTrack">Escolher trilha</button>
      <p class="small muted">A missão diária continua sendo cobrada enquanto você escolhe.</p>`);
  }
  const pri = principalId(), escolher = precisaEscolherPrincipal(), min = minimoSemanal();
  return panel(multi() ? "Trilhas" : "Trilha", `${escolher ? `<p class="warn small">Escolha qual trilha é a principal.</p><button class="btn primary block" data-act="escolherPrincipal">Escolher a trilha principal</button>` : ""}
    <ul class="list">${ativas().map(id => {
      const tr = trackById(id), eh = id === pri && !escolher;
      return `<li><span style="font-size:1.4rem">${tr.icone}</span><span class="grow"><b>${tr.nome}</b> · rank ${rotuloRank(id)}<br>
        <span class="small ${eh ? "glow" : "muted"}">${eh ? "★ Principal" : multi() ? "Secundária" : ""}</span></span>
        ${eh || !multi() ? "" : `<span class="row" style="gap:6px"><button class="btn sm" data-act="tornarPrincipal" data-id="${id}">Tornar principal</button>
          <button class="btn sm ghost" data-act="encerrarTrilha" data-id="${id}">Encerrar</button></span>`}</li>`;
    }).join("")}</ul>
    ${outras.length ? `<button class="btn block" data-act="novaTrilha">+ Iniciar outra trilha${ativas().length ? " (secundária)" : ""}</button>` : ""}
    <p class="small muted">Só a principal dá o rank do jogador, a classe, os chefes, os feitos que viram Exército e os itens. A secundária vale a missão, dá XP, Ouro, sequência, o rank e os títulos dela${multi() ? `; a cada dia você escolhe qual treinar` : ""}.
      ${multi() ? `<br>Mínimo de treinos da principal por semana: ${MINIMO[0]} abaixo do rank C, ${MINIMO[2]} no C, nenhum do B em diante${min ? ` (nesta semana: ${min.feitos}/${min.min})` : ""}.` : ""}
      <br>Para mudar de trilha: inicie a nova como secundária. Quando ela alcançar o rank da principal, o Sistema pergunta se você quer trocar, sem perder nada. Tornar principal uma trilha de rank menor faz perder o que foi ganho acima do rank dela, e a principal antiga é encerrada.
      ${multi() ? "<br>Encerrar uma secundária tira ela da lista; o progresso e o rank dela ficam guardados e voltam se você a iniciar de novo." : ""}</p>`);
}

actions.changeTrack = async () => {
  if (S.track && !await confirmBox("Trocar de trilha", "Você voltará para a tela de escolha de trilha. O treino de hoje continua sendo cobrado.", "Trocar")) return;
  S.track = null; S.ativas = []; save(); go("treino");
};

actions.novaTrilha = () => {
  const outras = TRACKS.filter(x => !x.building && !ativas().includes(x.id));
  modal(`<div class="ptitle"><h2>Iniciar outra trilha</h2><button class="btn sm ghost" data-close aria-label="Fechar">✕</button></div>
    <p class="small muted">Ela entra como secundária; a principal continua. A cada dia você escolhe qual treinar, e qualquer uma vale a missão (respeitando o mínimo semanal da principal). A primeira missão dela é a Medição de Rank.</p>
    <ul class="list">${outras.map(x => `<li><span style="font-size:1.6rem">${x.icone}</span>
      <span class="grow"><b>${x.nome}</b><br><span class="small muted">${x.resumo}</span></span>
      <button class="btn sm primary" data-act="iniciarTrilha" data-id="${x.id}">Iniciar</button></li>`).join("")}</ul>`);
};

actions.iniciarTrilha = async ({ id }) => {
  const p = progress(id);
  p.inicio ??= today();
  if (!p.phase && !p.medicao?.feito) p.medicao = { ...(p.medicao || {}), pendente: true }; // 1ª missão: Medição de Rank
  S.ativas = [...new Set([...ativas(), id])];
  const w = S.days[today()]?.workout;
  if (!w?.in && !w?.done) { S.focoDia = { d: today(), id }; setFoco(id); if (S.days[today()]?.modo) delete S.days[today()].modo; }
  save(); closeModal();
  const tr = trackById(id), ph = tr.phases[Math.min(p.phase, tr.phases.length - 1)];
  await trilhaFx({ id, nome: tr.nome, icone: tr.icone, fase: ph.nome, rank: ph.rank });
  sysMessage("Trilha iniciada", `<p class="mid glow">${tr.icone} ${tr.nome}</p>
    <p>Trilha secundária, na fase <b>${ph.nome}</b>, rumo ao rank ${ph.rank}. A principal continua de onde está.</p>
    ${p.medicao?.pendente ? `<p class="small">A primeira missão dela é a <b>Medição de Rank</b>: as provas de todos os ranks, pela média de 2 medições. Ela vai direto para o rank medido (provisório); se ficar igual ou acima da principal, o Sistema pergunta se você quer trocar.</p>` : ""}
    <p class="small muted">${w?.in || w?.done ? "O treino de hoje já foi de outra trilha; a nova entra na escolha a partir de amanhã." : "Ela já é a trilha de hoje; dá para trocar na Missão."}</p>`, { onClose: () => go("treino") });
};

actions.encerrarTrilha = async ({ id }) => {
  const tr = trackById(id);
  if (id === principalId() && !precisaEscolherPrincipal()) return toast("A principal não se encerra: torne outra trilha a principal antes.", 4500);
  if (!await confirmBox(`Encerrar ${tr.nome}`, "A trilha sai da sua lista. O progresso e o rank dela ficam guardados e voltam se você a iniciar de novo.", "Encerrar")) return;
  S.ativas = ativas().filter(x => x !== id);
  if (S.focoDia?.id === id) delete S.focoDia;
  const w = S.days[today()]?.workout;
  if (S.track?.id === id && !(w?.in && w.trackId === id)) setFoco(principalId() || S.ativas[0]);
  save(); refresh();
};

actions.exportData = () => {
  const ok = saveFile(`sistema-backup-${today()}.json`, JSON.stringify(S));
  if (nativo) toast(ok ? "Backup salvo na pasta Downloads." : "Não consegui salvar o backup.", 4000);
};

// Restaura a partir do texto do backup (arquivo ou área de transferência)
async function restoreFromText(text) {
  let obj;
  try { obj = JSON.parse(String(text).trim()); } catch { return sysMessage("Backup inválido", "<p>O conteúdo não é um backup do Sistema (não consegui ler o JSON). Copie ou baixe o backup de novo.</p>"); }
  if (!obj?.profile || !obj?.game) return sysMessage("Backup inválido", "<p>O conteúdo não tem os dados do jogador. Confira se é o backup do Sistema.</p>");
  if (S.profile && !await confirmBox("Restaurar backup", "Os dados atuais deste aparelho serão substituídos pelos do backup.", "Restaurar")) return;
  toast("Restaurando…");
  await replaceState(obj);
  location.hash = "#/inicio"; location.reload(); // reabre do zero: fecha os dias que passaram desde o backup
}

actions.importData = async (_, el) => {
  const file = el.files?.[0]; el.value = "";
  if (!file) return toast("Nenhum arquivo chegou do seletor. Tente “Colar backup”.", 5000);
  toast(`Lendo ${file.name}…`);
  let text;
  try { text = await file.text(); } catch { return sysMessage("Não consegui abrir o arquivo", `<p>${esc(file.name)} não pôde ser lido. Tente “Colar backup”.</p>`); }
  restoreFromText(text);
};

// ---- Fotos (2.6.10): ficam num armazém separado do backup. "Baixar fotos" salva um ou mais arquivos .json com as
// fotos (em base64) e os dados de cada uma (data, ângulo, tipo, peso…); "Restaurar fotos" lê esses arquivos de volta.
// Cada arquivo tem no máximo ~6 MB de texto, porque o app Android recebe o texto inteiro de uma vez.
const FOTOS_TIPO = "sistema-fotos", PARTE_MAX = 6e6;
const blobB64 = blob => new Promise((ok, erro) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = () => erro(r.error);
  r.readAsDataURL(blob);
});
const b64Blob = (b64, mime) => {
  const bin = atob(b64), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return new Blob([u], { type: mime });
};
export async function arquivosDeFotos() {
  const partes = [[]]; let tam = 0;
  for (const p of await photos.all()) {
    if (!(p.blob instanceof Blob)) continue;
    const { blob, ...meta } = p;
    const item = { ...meta, mime: blob.type || "image/jpeg", data: await blobB64(blob) };
    if (tam + item.data.length > PARTE_MAX && partes.at(-1).length) { partes.push([]); tam = 0; }
    partes.at(-1).push(item); tam += item.data.length;
  }
  const n = partes.reduce((t, x) => t + x.length, 0);
  return { n, arquivos: n ? partes.map((fotos, i) => ({
    nome: `sistema-fotos-${today()}${partes.length > 1 ? `-${i + 1}de${partes.length}` : ""}.json`,
    texto: JSON.stringify({ tipo: FOTOS_TIPO, v: 1, criado: today(), parte: i + 1, partes: partes.length, fotos }),
  })) : [] };
}
actions.exportarFotos = async () => {
  toast("Preparando as fotos…", 2500);
  let r;
  try { r = await arquivosDeFotos(); } catch (e) { return sysMessage("Não consegui ler as fotos", `<p>${esc(String(e?.message || e))}</p>`); }
  if (!r.n) return toast("Não há fotos neste aparelho.");
  let ok = 0;
  for (const a of r.arquivos) {
    if (saveFile(a.nome, a.texto)) ok++;
    if (!nativo) await new Promise(res => setTimeout(res, 500)); // o navegador baixa um de cada vez
  }
  const varios = r.arquivos.length > 1, nomes = r.arquivos.map(a => `<li>${esc(a.nome)}</li>`).join("");
  if (ok < r.arquivos.length) return sysMessage("Fotos não salvas", `<p>Salvei ${ok} de ${r.arquivos.length} arquivo${varios ? "s" : ""}. Tente de novo.</p>`);
  sysMessage("Fotos salvas", `<p><b>${r.n} foto${r.n === 1 ? "" : "s"}</b> em ${r.arquivos.length} arquivo${varios ? "s" : ""}${nativo ? " na pasta <b>Downloads</b>" : ""}:</p><ul class="small">${nomes}</ul>
    <p class="small muted">Guarde ${varios ? "todos" : "o arquivo"} junto com o backup, fora do celular (Drive ou e-mail). Para trazer de volta: <b>Restaurar fotos</b>${varios ? ", um arquivo de cada vez" : ""}.</p>`);
};
actions.importarFotos = async (_, el) => {
  const files = [...(el.files || [])]; el.value = "";
  if (!files.length) return toast("Nenhum arquivo chegou do seletor.", 5000);
  let n = 0, ruins = 0;
  for (const f of files) {
    let o;
    try { o = JSON.parse(await f.text()); } catch { ruins++; continue; }
    if (o?.tipo !== FOTOS_TIPO || !Array.isArray(o.fotos)) { ruins++; continue; }
    toast("Restaurando as fotos…", 2500);
    for (const { data, mime, ...meta } of o.fotos) {
      if (!data) continue;
      await photos.add({ ...meta, blob: b64Blob(data, mime || "image/jpeg") }); // mesmo id: não duplica
      n++;
    }
  }
  if (!n) return sysMessage("Nenhuma foto restaurada", `<p>${ruins ? "Esse arquivo não é um arquivo de fotos do Sistema (sistema-fotos-….json)." : "O arquivo não tinha fotos."}</p>`);
  toast(`${n} foto${n === 1 ? "" : "s"} restaurada${n === 1 ? "" : "s"}.`, 4000);
  setTimeout(() => location.reload(), 1200); // recarrega as fotos da abertura, do ritual e do progresso
};

actions.copyBackup = async () => {
  const ok = await copyText(JSON.stringify(S));
  ok ? sysMessage("Backup copiado", `<p>O backup está na área de transferência.</p><p class="small muted">Agora abra o outro app (ex.: o app Android), toque em <b>Colar backup</b> e cole.</p>`)
    : toast("Não consegui copiar. Use “Baixar backup”.", 5000);
};

actions.pasteBackup = () => {
  const o = modal(`<div class="ptitle"><h2>Colar backup</h2><button class="btn sm ghost" data-close aria-label="Fechar">✕</button></div>
    <p class="small muted" style="margin-top:0">Toque e segure dentro do campo e escolha <b>Colar</b>.</p>
    <textarea id="bk-txt" rows="6" placeholder='{"v":1,"profile":…' style="font-size:.8rem"></textarea>
    <button class="btn primary block" style="margin-top:10px" id="bk-ok">Restaurar</button>`);
  $("#bk-ok", o).onclick = () => { const t = $("#bk-txt", o).value; if (!t.trim()) return toast("Cole o backup no campo."); closeModal(); restoreFromText(t); };
};

actions.wipe = async () => {
  if (!await confirmBox("Apagar tudo", "Todos os dados e fotos deste aparelho serão apagados. Isso não pode ser desfeito.", "Apagar tudo")) return;
  await resetAll(); location.hash = ""; location.reload();
};
