// Salão do Saber (3.0): livros, cursos e materiais com meta de leitura por dia, o Anki de todo dia e a prova final.
// O dia de estudo fecha com os DOIS feitos (a leitura até a meta e o Anki): +5 XP e +10 Ouro. Dia de estudo sem os dois:
// −10 XP e −20 Ouro, na virada do dia (processDays, game.js). Descanso, viagem e doença comprovada não cobram.
//
// S.saber = { desde, dias: [0..6], anki: { on, desde, baralho: { id, nome } | null }, materiais: [...] }
// material = { id, tipo, nome, autor, un, total, atual, exTotal, exFeitos, inicio, fim, metaBase, estado, prova, provas }
// S.days[d].saber = { cobra, ankiPede, mats: { id: { nome, de, meta, livre } }, ate: { id: pag }, leitura, anki, ankiPor,
//                     pago, cobrado, falta, tirou }. As metas do dia ficam congeladas na primeira vez que o dia é visto:
// o que muda no Salão (dias, pausa, material novo) passa a cobrar no dia seguinte.
import { S, save, day } from "./store.js";
import { today, addDays, daysBetween, weekday, uid, fmtDate } from "./util.js";
import { grant, R, isRestDay, emViagemDia, doenteEm } from "./game.js";

export const TIPOS_MAT = {
  livro: { nome: "Livro", icone: "📖", un: "página" }, texto: { nome: "Livro-texto", icone: "📚", un: "página" },
  curso: { nome: "Curso", icone: "🎓", un: "aula" }, material: { nome: "Material de estudo", icone: "📄", un: "página" },
};
export const UNIDADES = { página: "páginas", aula: "aulas", capítulo: "capítulos" };
export const JANELA = 30;             // dias que contam para a INT
const TETO = 2;                       // a meta que se recalcula nunca passa do dobro da combinada no começo
const curta = d => fmtDate(d, { day: "2-digit", month: "2-digit" });

export const saber = () => (S.saber ||= { desde: null, dias: [0, 1, 2, 3, 4, 5, 6].filter(d => d !== (S.profile?.restDay ?? 0)), anki: { on: false, desde: null, baralho: null }, materiais: [] });
export const materiais = () => (S.saber?.materiais || []).filter(m => !m.sai || m.sai > today());
export const materialDe = id => materiais().find(m => m.id === id) || null;
export const temSaber = () => !!S.saber && (materiais().some(m => m.estado === "ativo") || !!S.saber.anki?.on);
export const restante = m => Math.max(0, m.total - m.atual);
const un = (m, n) => n === 1 ? m.un : UNIDADES[m.un] || m.un;
export const quant = (m, n) => `${n} ${un(m, n)}`;
export const ateOnde = (m, n) => m.un === "página" ? `a página ${n}` : m.un === "aula" ? `a aula ${n}` : `o ${m.un} ${n}`;

// ---- dias de estudo e metas ---------------------------------------------------------------------
const diaDeEstudo = (d, dias = saber().dias) => dias.includes(weekday(d)) && !isRestDay(d);
export function diasDeEstudo(de, ate, dias = saber().dias) {
  let n = 0; for (let d = de; d <= ate; d = addDays(d, 1)) if (diaDeEstudo(d, dias)) n++;
  return n;
}
export const porSemana = (dias = saber().dias) => dias.filter(d => d !== (S.profile?.restDay ?? 0)).length;
// O dia em que `n` dias de estudo se completam, a partir de `de`
export function fimEm(n, de = addDays(today(), 1)) {
  if (!porSemana()) return de;
  let d = de; for (let k = 0, i = 0; i < 3650; i++, d = addDays(d, 1)) if (diaDeEstudo(d) && ++k >= n) break;
  return d;
}
// Meta de um dia: o que falta dividido pelos dias de estudo até o prazo. Atrasou, sobe (até o dobro); adiantou, desce.
export function metaDoDia(m, d = today()) {
  const falta = restante(m); if (!falta) return 0;
  const n = d <= m.fim ? diasDeEstudo(d, m.fim) : 0, base = Math.max(1, m.metaBase || 1);
  return Math.min(falta, Math.max(1, n ? Math.min(Math.ceil(falta / n), base * TETO) : base));
}
// Quando termina no ritmo da meta de hoje
export const previsao = m => restante(m) ? fimEm(Math.ceil(restante(m) / Math.max(1, metaDoDia(m))), today()) : m.concluidoEm || today();

// O registro do dia, com as metas congeladas
export function diaSaber(d = today()) {
  const rec = day(d); if (rec.saber) return rec.saber;
  const s = saber(), mats = {};
  for (const m of s.materiais) if (m.estado === "ativo" && m.inicio <= d && !(m.sai && m.sai <= d) && restante(m)) mats[m.id] = { nome: m.nome, de: m.atual, meta: metaDoDia(m, d) };
  s.materiais = s.materiais.filter(m => !m.sai || m.sai > d);
  return rec.saber = { cobra: s.dias.includes(weekday(d)), ankiPede: !!s.anki.on && s.anki.desde <= d, mats, ate: {}, leitura: false, anki: false };
}
// O que vale no dia: as metas cobradas; se só houver material novo (de hoje), ele vale para o prêmio, sem cobrança
const exigidos = r => { const l = Object.entries(r.mats); const c = l.filter(([, x]) => !x.livre); return c.length ? c : l; };
export const cumpriu = (r, id) => (r.ate[id] ?? r.mats[id]?.de ?? 0) >= (r.mats[id]?.de ?? 0) + (r.mats[id]?.meta ?? 0);
const temLeitura = r => Object.keys(r.mats).length > 0, temAnki = r => r.ankiPede || !!r.ankiLivre;
export const completo = r => (temLeitura(r) || temAnki(r)) && (!temLeitura(r) || r.leitura) && (!temAnki(r) || r.anki);
// Descanso, viagem e doença não cobram, nem o dia em que só há coisa recém-cadastrada
export const cobrado = (d, r) => r.cobra && !isRestDay(d) && !emViagemDia(d) && !doenteEm(d) && (r.ankiPede || Object.values(r.mats).some(x => !x.livre));

function conferir(d, r, motivo) {
  r.leitura = temLeitura(r) && exigidos(r).every(([id]) => cumpriu(r, id));
  const ok = completo(r);
  if (ok && !r.pago) { r.pago = true; return grant(R.saberXp, R.saberOuro, motivo || "Estudo do dia cumprido", d); }
  if (!ok && r.pago) { r.pago = false; return grant(-R.saberXp, -R.saberOuro, "Estudo do dia corrigido", d); }
  return null;
}

// A página em que o material está, e o estado que ela traz. Devolve true se terminou agora.
function andar(m, pagina, d) {
  const antes = m.estado; m.atual = Math.max(0, Math.min(m.total, Math.round(pagina)));
  const terminou = m.atual >= m.total && antes === "ativo";
  if (terminou) { m.estado = m.prova ? "prova" : "concluido"; m.lidoEm = d; if (!m.prova) m.concluidoEm = d; }
  else if (m.atual < m.total && (antes === "prova" || antes === "concluido")) { m.estado = "ativo"; delete m.concluidoEm; delete m.lidoEm; }
  return terminou;
}
// Registra onde parou (hoje). Devolve { ev, cumpriu, terminou }
export function registrarLeitura(id, pagina, d = today()) {
  const m = materialDe(id); if (!m) return null;
  const r = diaSaber(d), terminou = andar(m, pagina, d);
  if (r.mats[id]) r.ate[id] = m.atual;
  const ev = conferir(d, r); save();
  return { ev, cumpriu: r.mats[id] ? cumpriu(r, id) : null, terminou };
}
export function marcarAnki(sim, por = "eu", d = today()) {
  const r = diaSaber(d); if (r.anki === !!sim) return null;
  r.anki = !!sim; if (sim) r.ankiPor = por; else delete r.ankiPor;
  const ev = conferir(d, r); save(); return ev;
}
export function registrarExercicios(id, n) {
  const m = materialDe(id); if (!m?.exTotal) return;
  m.exFeitos = Math.max(0, Math.min(m.exTotal, Math.round(n))); save();
}

// ---- virada do dia (chamado por processDays) -------------------------------------------------------
export function fecharSaber(d) {
  if (!S.saber?.desde || d < S.saber.desde) return null;
  const r = diaSaber(d); r.cobrado = cobrado(d, r);
  if (!r.cobrado || completo(r)) return null;
  const faltou = [temLeitura(r) && !r.leitura && "leitura", temAnki(r) && !r.anki && "Anki"].filter(Boolean).join(" e ");
  const x = S.game.xp, g = S.game.gold, ev = grant(R.saberFaltaXp, R.saberFaltaOuro, `Estudo não cumprido em ${curta(d)}: faltou ${faltou}`, d);
  r.falta = true; r.tirou = { xp: x - S.game.xp, gold: g - S.game.gold };
  return ev;
}
// Esqueceu de registrar: o estudo de ontem ainda pode ser corrigido hoje. A cobrança volta e o prêmio entra.
export function ontemPendente(t = today()) {
  const d = addDays(t, -1), r = S.days[d]?.saber; return r?.falta ? { d, r } : null;
}
export function corrigirOntem({ paginas = {}, anki = false }, t = today()) {
  const o = ontemPendente(t); if (!o) return null;
  const { d, r } = o;
  for (const [id, p] of Object.entries(paginas)) {
    const m = materialDe(id); if (!m || !r.mats[id] || !(p >= 0)) continue;
    r.ate[id] = Math.min(m.total, Math.round(p));
    const h = diaSaber(t); // a leitura de ontem muda o ponto de partida de hoje, se hoje ainda não foi registrado
    if (h.ate[id] !== undefined || r.ate[id] <= m.atual) continue;
    andar(m, r.ate[id], d);
    if (h.mats[id]) { if (restante(m)) Object.assign(h.mats[id], { de: m.atual, meta: metaDoDia(m, t) }); else delete h.mats[id]; }
  }
  if (anki) { r.anki = true; r.ankiPor = "eu"; }
  r.leitura = temLeitura(r) && exigidos(r).every(([id]) => cumpriu(r, id));
  if (!completo(r)) { save(); return { ok: false }; }
  r.falta = false; r.pago = true;
  const ev = grant((r.tirou?.xp || 0) + R.saberXp, (r.tirou?.gold || 0) + R.saberOuro, `Estudo de ${curta(d)} registrado depois: a cobrança voltou`, t);
  delete r.tirou; save();
  return { ok: true, ev };
}

// ---- sequência e INT -------------------------------------------------------------------------------
const feitoEm = (r, tipo) => tipo === "anki" ? !!r.anki : !!r.leitura;
const pedia = (r, tipo) => r.cobrado && (tipo === "anki" ? r.ankiPede : Object.values(r.mats).some(x => !x.livre));
export function sequencia(tipo, t = today()) {
  if (!S.saber?.desde) return 0;
  let n = S.days[t]?.saber && feitoEm(S.days[t].saber, tipo) ? 1 : 0;
  for (let d = addDays(t, -1); d >= S.saber.desde; d = addDays(d, -1)) {
    const r = S.days[d]?.saber; if (!r) continue;
    if (feitoEm(r, tipo)) n++; else if (pedia(r, tipo)) break;
  }
  return n;
}
// Quanto dos dias de estudo dos últimos 30 foi cumprido (0 a 1; null = o jogador não usa). Os dias de antes do Salão
// contam como não feitos: a INT cresce com o tempo.
export function regularidade(tipo, t = today()) {
  const usa = tipo === "anki" ? !!S.saber?.anki?.on : materiais().some(m => m.estado === "ativo");
  let pede = 0, fez = 0;
  for (let i = 1; i <= JANELA; i++) {
    const d = addDays(t, -i), r = S.days[d]?.saber;
    if (r && feitoEm(r, tipo)) { fez++; pede++; } else if (r ? pedia(r, tipo) : usa && diaDeEstudo(d) && !emViagemDia(d)) pede++;
  }
  const h = S.days[t]?.saber; if (h && feitoEm(h, tipo)) { fez++; pede++; }
  return pede ? Math.min(1, fez / Math.max(pede, 10)) : null;
}
// INT (0 a 1): 80% a regularidade e 20% a sequência (cheia em 30 dias), pela média da leitura e do Anki (de quem usa os dois)
export function inteligencia(t = today()) {
  const partes = S.saber?.desde ? ["leitura", "anki"].map(tipo => ({ tipo, reg: regularidade(tipo, t), seq: sequencia(tipo, t) })).filter(x => x.reg !== null) : [];
  const media = f => partes.length ? partes.reduce((n, x) => n + f(x), 0) / partes.length : 0;
  return { v: .8 * media(x => x.reg) + .2 * media(x => Math.min(1, x.seq / JANELA)), partes };
}

// ---- cadastro e ajustes ------------------------------------------------------------------------------
export function salvarMaterial(d) {
  const s = saber(), t = today(), h = diaSaber(t); // congela o dia de hoje antes de mudar
  s.desde ||= t;
  let m = d.id && s.materiais.find(x => x.id === d.id);
  const novo = !m, pagAntes = m?.atual;
  if (novo) { m = { id: uid(), criado: t, inicio: addDays(t, 1), estado: "ativo", provas: [], exFeitos: 0 }; s.materiais.push(m); }
  Object.assign(m, { tipo: d.tipo, nome: d.nome, autor: d.autor || "", un: d.un, total: d.total, atual: Math.min(d.total, d.atual ?? m.atual ?? 0), exTotal: d.exTotal || 0,
    exFeitos: Math.min(d.exTotal || 0, m.exFeitos || 0), fim: d.fim, metaBase: d.metaDia, prova: d.prova || null });
  if (m.atual < m.total && m.estado !== "pausado") m.estado = "ativo";
  else if (m.atual >= m.total) m.estado = m.prova && !m.provas.some(p => p.ok) ? "prova" : "concluido";
  if (!novo && h.mats[m.id] && h.ate[m.id] === undefined && m.atual !== pagAntes) Object.assign(h.mats[m.id], { de: m.atual, meta: Math.min(restante(m), h.mats[m.id].meta) });
  if (novo && m.estado === "ativo" && !h.pago) h.mats[m.id] = { nome: m.nome, de: m.atual, meta: Math.min(restante(m), m.metaBase), livre: true }; // hoje vale o prêmio, sem cobrança
  conferir(t, h);
  save(); return m;
}
export function pausar(id, sim) {
  const m = materialDe(id); if (!m) return;
  diaSaber(); // a meta de hoje continua valendo; a pausa conta a partir de amanhã
  if (sim) { m.estado = "pausado"; m.pausadoEm = today(); }
  else { // na volta, o prazo anda o tempo que ficou parado
    if (m.pausadoEm) m.fim = addDays(m.fim, Math.max(0, daysBetween(m.pausadoEm, today())));
    m.estado = "ativo"; delete m.pausadoEm;
    const h = diaSaber(); if (!h.mats[id] && restante(m)) h.mats[id] = { nome: m.nome, de: m.atual, meta: metaDoDia(m), livre: true };
  }
  save();
}
export function apagarMaterial(id) {
  const s = saber(), m = materialDe(id), h = diaSaber(); if (!m) return;
  const x = h.mats[id];
  if (x && !x.livre && !cumpriu(h, id) && cobrado(today(), h)) m.sai = addDays(today(), 1); // a meta de hoje ainda vale
  else { if (x?.livre) delete h.mats[id]; s.materiais = s.materiais.filter(k => k.id !== id); conferir(today(), h); }
  save(); return m;
}
export function mudarDias(dias) { diaSaber(); saber().dias = [...new Set(dias)].sort(); saber().desde ||= today(); save(); }
export function ligarAnki(sim) {
  const s = saber(), h = diaSaber(); s.desde ||= today();
  s.anki.on = !!sim;
  if (sim) { if (!h.ankiPede) { s.anki.desde = addDays(today(), 1); if (!h.pago) h.ankiLivre = true; } } else delete h.ankiLivre;
  conferir(today(), h); save();
}
export function escolherBaralho(b) { saber().anki.baralho = b; save(); }
// O AnkiDroid (app Android) informou em que dias o baralho escolhido foi zerado
export function ankiDoAndroid(feitos = [], t = today()) {
  const evs = [];
  for (const d of feitos) {
    if (d > t || !S.saber?.desde || d < S.saber.desde || S.days[d]?.saber?.anki) continue;
    if (S.days[d]?.closed) { if (d === addDays(t, -1) && ontemPendente(t)) { const r = corrigirOntem({ anki: true }, t); if (r?.ev) evs.push(r.ev); if (r?.ok) evs.mudou = true; } continue; }
    const ev = marcarAnki(true, "app", d); if (ev) evs.push(ev);
    evs.mudou = true; // marcou o dia, mesmo sem prêmio ainda (falta a leitura)
  }
  return evs;
}

// ---- concluir um material ---------------------------------------------------------------------------
// Terminou de ler (ou, com prova final, passou nela): paga como uma missão, uma vez por material (js/recompensas.js).
// Material de menos de uma semana, do cadastro ao fim, conclui sem esse prêmio: senão um texto curto por dia viraria XP.
export const MIN_DIAS = 7;
export const curto = m => addDays(m.criado, MIN_DIAS) > (m.lidoEm || m.concluidoEm || today());
export const aPremiar = () => materiais().filter(m => m.estado === "concluido" && m.concluidoEm && !m.premiadoEm && !curto(m));

// ---- prova final --------------------------------------------------------------------------------------
// O app monta o pedido, o jogador leva ao Claude e importa o arquivo da prova. As fechadas se corrigem sozinhas; as
// abertas, o jogador confere pelo gabarito (0, metade ou inteira).
export function pedidoDaProva(m) {
  const p = m.prova;
  return `Escreva a prova final de um material que eu estudei. Eu vou fazer a prova num aplicativo, então não posso ver as questões nem as respostas antes.

Material: ${m.nome}${m.autor ? `, de ${m.autor}` : ""} (${TIPOS_MAT[m.tipo].nome.toLowerCase()}, ${quant(m, m.total)})
${p.assuntos ? `Assuntos: ${p.assuntos}\n` : ""}Questões fechadas: ${p.fechadas} (5 alternativas, só uma certa)
Questões abertas: ${p.abertas}

Como quero a prova:
- Em português, no nível de quem estudou o material inteiro: um terço fáceis, um terço médias e um terço difíceis.
- Cobrindo os assuntos de forma equilibrada, do começo ao fim do material. Cobre entendimento e aplicação, não detalhe de rodapé.
- Nas fechadas, varie a posição da alternativa certa e faça as erradas parecerem possíveis.
- Nas abertas, escreva o gabarito e os pontos que uma resposta completa precisa ter.
- Se você não conhece bem este material, diga isso antes e peça o sumário ou os arquivos. Não invente conteúdo.

Entregue a prova só como um arquivo para baixar, chamado prova.json. Não mostre as questões nem o gabarito na conversa. O arquivo tem exatamente este formato:
{"tipo":"sistema-prova","material":${JSON.stringify(m.nome)},"questoes":[
{"tipo":"fechada","enunciado":"...","alternativas":["...","...","...","...","..."],"correta":0,"explicacao":"..."},
{"tipo":"aberta","enunciado":"...","gabarito":"...","pontos":["...","..."]}]}
"correta" é a posição da alternativa certa, contando a partir de 0.`;
}
// Lê o texto da prova (o arquivo, ou a resposta colada com o JSON no meio). Lança um erro com o motivo.
export function lerProva(texto, m) {
  const s = String(texto || ""), a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b <= a) throw new Error("Não achei a prova nesse texto.");
  let o; try { o = JSON.parse(s.slice(a, b + 1)); } catch { throw new Error("O arquivo da prova veio incompleto ou com erro. Peça de novo."); }
  if (!Array.isArray(o.questoes) || !o.questoes.length) throw new Error("O arquivo não tem questões.");
  const qs = o.questoes.map((q, i) => {
    const en = String(q.enunciado || "").trim(); if (!en) throw new Error(`A questão ${i + 1} está sem enunciado.`);
    if (q.tipo === "aberta") {
      if (!String(q.gabarito || "").trim()) throw new Error(`A questão ${i + 1} está sem gabarito.`);
      return { tipo: "aberta", enunciado: en, gabarito: String(q.gabarito), pontos: (Array.isArray(q.pontos) ? q.pontos : []).map(String).slice(0, 12) };
    }
    const alt = (Array.isArray(q.alternativas) ? q.alternativas : []).map(String), c = Number(q.correta);
    if (alt.length < 2 || !Number.isInteger(c) || c < 0 || c >= alt.length) throw new Error(`A questão ${i + 1} está com as alternativas ou a resposta erradas.`);
    return { tipo: "fechada", enunciado: en, alternativas: alt, correta: c, explicacao: String(q.explicacao || "") };
  });
  const nf = qs.filter(q => q.tipo === "fechada").length, na = qs.length - nf, p = m.prova;
  return { questoes: qs, aviso: nf !== p.fechadas || na !== p.abertas ? `Veio com ${nf} fechadas e ${na} abertas; o combinado era ${p.fechadas} e ${p.abertas}.` : "" };
}
export const provaEmCurso = m => (m.provas || []).find(p => p.estado !== "feita") || null;
export function importarProva(id, texto) {
  const m = materialDe(id), { questoes, aviso } = lerProva(texto, m);
  m.provas = (m.provas || []).filter(p => p.estado === "feita");
  m.provas.push({ id: uid(), d: today(), estado: "aberta", questoes, resp: {}, pontos: {} }); save();
  return aviso;
}
// Terminou de responder: as fechadas já saem corrigidas; sem abertas, a nota sai na hora
export function entregarProva(m, resp) {
  const p = provaEmCurso(m); if (!p) return null;
  p.resp = resp;
  p.questoes.forEach((q, i) => { if (q.tipo === "fechada") p.pontos[i] = Number(resp[i]) === q.correta && resp[i] !== undefined && resp[i] !== "" ? 1 : 0; });
  p.estado = p.questoes.some(q => q.tipo === "aberta") ? "corrigir" : "aberta";
  save(); return p.estado === "corrigir" ? null : fecharProva(m, {});
}
export function fecharProva(m, pontosAbertas) {
  const p = provaEmCurso(m); if (!p) return null;
  Object.assign(p.pontos, pontosAbertas);
  p.nota = Math.round(p.questoes.reduce((n, _, i) => n + (p.pontos[i] || 0), 0) / p.questoes.length * 100) / 10;
  p.minima = m.prova.minima; p.ok = p.nota >= p.minima; p.estado = "feita"; p.d = today();
  if (p.ok && restante(m) === 0) { m.estado = "concluido"; m.concluidoEm = today(); }
  save(); return p;
}
