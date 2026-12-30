// Os títulos da 3.0 que não são de classe: 24 para todos e 24 de trilha (os de classe ficam em js/classes/).
// rar: comum → mítico, pelo ponto da jornada em que o título cai no melhor ritmo (6 missões por semana, sem falta):
// comum = primeiras semanas · raro = 1 a 4 meses · épico = 4 a 8 · lendário = 9 a 16 · mítico = 17 ou mais.
// secreto: o nome e a regra só aparecem quando conquista. prog: [atual, meta], também usado na barra de progresso.
// c = contexto() de js/conquistas.js. Trilha: `trilha` são as modalidades que a trilha precisa ter (tagsTrilha).
const n = v => v || 0;

export const GERAIS = [
  { id: "mais-fraco", nome: "O Mais Fraco", rar: "comum", desc: "Todo caçador começa de algum lugar.", cond: () => true },
  { id: "primeiro-passo", nome: "Primeiro Passo", rar: "comum", desc: "Concluir a primeira missão.", prog: c => [c.t.missoes, 1] },
  { id: "promessa", nome: "Promessa do Sistema", rar: "comum", desc: "1 semana perfeita: todas as missões, sem falta.", prog: c => [c.semanas, 1] },

  { id: "despertou", nome: "Aquele que Despertou", rar: "raro", desc: "4 semanas perfeitas seguidas.", prog: c => [c.semanasSeg, 4] },
  { id: "desbravador", nome: "Desbravador de Dungeons", rar: "raro", desc: "Vencer 5 Dungeons da semana.", prog: c => [c.portoes, 5] },
  { id: "voltou", nome: "Aquele que Voltou", rar: "raro", secreto: true, desc: "Sair da Zona de Penalidade e emendar 30 missões sem falta.", prog: c => [c.voltou, 30] },
  { id: "vontade", nome: "Vontade Inquebrável", rar: "raro", desc: "Vencer impulsos em 30 dias diferentes.", prog: c => [c.diasImpulso, 30] },
  { id: "recordista", nome: "Além do Limite", rar: "raro", desc: "Bater recorde pessoal em 6 dias diferentes.", prog: c => [c.diasRecorde, 6] },

  { id: "lamina-incansavel", nome: "Lâmina que Não Descansa", rar: "epico", desc: "100 missões seguidas sem falta.", prog: c => [c.streak, 100] },
  { id: "fome-domada", nome: "Fome Domada", rar: "epico", desc: "100 dias com a comida registrada e entre 80% e 100% da meta de calorias.", prog: c => [c.diasDieta, 100] },
  { id: "senhor-noite", nome: "Senhor da Noite", rar: "epico", desc: "90 noites com 7 h de sono ou mais e sem celular na cama.", prog: c => [c.noites, 90] },
  { id: "quebra-portoes", nome: "Quebrador de Dungeons", rar: "epico", desc: "Vencer 20 Dungeons da semana.", prog: c => [c.portoes, 20] },
  { id: "matador-chefes", nome: "Matador de Chefes", rar: "epico", desc: "Derrotar 3 chefes: das Dungeons de Rank, do Inferno ou do Trono.", prog: c => [c.chefes, 3] },
  { id: "antes-sol", nome: "Antes do Sol", rar: "epico", secreto: true, desc: "50 treinos começados antes das 6h.", prog: c => [c.antes6, 50] },
  { id: "tempestade", nome: "Caçador da Tempestade", rar: "epico", secreto: true, desc: "10 treinos em dia de chuva forte.", prog: c => [c.chuva, 10] },

  { id: "monstro-disciplina", nome: "Monstro da Disciplina", rar: "lendario", desc: "250 missões seguidas sem falta.", prog: c => [c.streak, 250] },
  { id: "forja-corpo", nome: "Forja do Corpo", rar: "lendario", desc: "Chegar à sua meta de peso e ficar nela por 26 semanas seguidas.", prog: c => [c.semanasPeso, 26] },
  { id: "senhor-portoes", nome: "Senhor das Dungeons", rar: "lendario", desc: "Vencer 50 Dungeons da semana.", prog: c => [c.portoes, 50] },
  { id: "portao-vermelho", nome: "Sobrevivente da Red Dungeon", rar: "lendario", desc: "Vencer 8 Red Dungeons.", prog: c => [c.vermelhos, 8] },
  { id: "sem-limites", nome: "Quebrador de Limites", rar: "lendario", desc: "Bater recorde pessoal em 20 dias diferentes.", prog: c => [c.diasRecorde, 20] },
  { id: "saiu-inferno", nome: "Aquele que Saiu do Inferno", rar: "lendario", desc: "Vencer a Dungeon do Inferno, que abre no rank A.", cond: c => c.inferno },

  { id: "lenda-viva", nome: "Lenda Viva", rar: "mitico", desc: "500 missões concluídas, no total.", prog: c => [c.t.missoes, 500] },
  { id: "transcendeu", nome: "Aquele que Transcendeu", rar: "mitico", desc: "Chegar ao nível 100.", prog: c => [c.nivel, 100] },
  { id: "tomou-trono", nome: "Aquele que Tomou o Trono", rar: "mitico", desc: "Vencer a Dungeon do Trono, que abre no rank S.", cond: c => c.trono },
];

// Só corrida conta como corrida (c.t.corrida): caminhada e bike não somam.
const G = { cal: "Calistenia", v: "V shape", aca: "Academia", cor: "Corrida", mix: "Combinada" };
export const DE_TRILHA = [
  { id: "proprio-peso", nome: "Dono do Próprio Peso", rar: "raro", grupo: G.cal, trilha: ["calistenia"], desc: "5 barras fixas seguidas.", prog: c => [n(c.pr("barra")), 5] },
  { id: "punho-ferro", nome: "Punho de Ferro", rar: "epico", grupo: G.cal, trilha: ["calistenia"], desc: "5.000 flexões no total.", prog: c => [c.t.flexoes, 5000] },
  { id: "acima-barra", nome: "Acima da Barra", rar: "epico", grupo: G.cal, trilha: ["calistenia"], desc: "O primeiro muscle up, sem balanço.", prog: c => [n(c.pr("muscleUp")), 1] },
  { id: "pernas-aco", nome: "Pernas de Aço", rar: "epico", grupo: G.cal, trilha: ["calistenia"], desc: "8.000 agachamentos no total.", prog: c => [c.t.agachamentos, 8000] },
  { id: "dez-mil", nome: "Dez Mil Golpes", rar: "lendario", grupo: G.cal, trilha: ["calistenia"], desc: "10.000 flexões, 10.000 agachamentos e 10.000 abdominais.",
    prog: c => [["flexoes", "agachamentos", "abdominais"].reduce((s, k) => s + Math.min(10000, c.t[k]), 0), 30000] },
  { id: "contra-gravidade", nome: "Contra a Gravidade", rar: "lendario", grupo: G.cal, trilha: ["calistenia"], desc: "5.000 barras fixas no total.", prog: c => [c.t.barras, 5000] },
  { id: "bandeira", nome: "Bandeira Humana", rar: "lendario", grupo: G.cal, trilha: ["calistenia"], desc: "Human flag completa, 5 s de cada lado.", prog: c => [n(c.pr("bandeira")), 5] },
  { id: "mundo-invertido", nome: "Mundo Invertido", rar: "mitico", grupo: G.cal, trilha: ["calistenia"], desc: "3 handstand push ups seguidos, sem parede.", prog: c => [n(c.pr("hspuLivre")), 3] },

  { id: "ombros-gigante", nome: "Ombros de Gigante", rar: "lendario", grupo: G.v, trilha: ["v"], desc: "Ombro ÷ cintura de 1,45, em 2 medições com 14 dias entre elas.", cond: c => c.vFirme >= 1.45 },
  { id: "proporcao-aurea", nome: "Proporção Áurea", rar: "mitico", grupo: G.v, trilha: ["v"], desc: "Ombro ÷ cintura de 1,62, em 2 medições com 14 dias entre elas.", cond: c => c.vFirme >= 1.62 },

  { id: "igual-por-igual", nome: "Igual por Igual", rar: "raro", grupo: G.aca, trilha: ["academia"], desc: "Supino reto com o seu próprio peso.", cond: c => n(c.pr("supino")) >= 1 },
  { id: "mil-toneladas", nome: "Mil Toneladas", rar: "epico", grupo: G.aca, trilha: ["academia"], desc: "1.000 toneladas levantadas no total.", prog: c => [c.t.ton / 1000, 1000] },
  { id: "prensa-humana", nome: "Prensa Humana", rar: "lendario", grupo: G.aca, trilha: ["academia"], desc: "Supino reto com 1,3 vez o seu peso.", cond: c => n(c.pr("supino")) >= 1.3 },
  { id: "atlas", nome: "Atlas", rar: "lendario", grupo: G.aca, trilha: ["academia"], desc: "3.000 toneladas levantadas no total.", prog: c => [c.t.ton / 1000, 3000] },
  { id: "duas-vezes-eu", nome: "Duas Vezes Eu", rar: "mitico", grupo: G.aca, trilha: ["academia"], desc: "Agachamento livre com 2 vezes o seu peso.", cond: c => n(c.pr("agachamentoBarra")) >= 2 },
  { id: "arranca-montanhas", nome: "Arranca-Montanhas", rar: "mitico", grupo: G.aca, trilha: ["academia", "heavy"], desc: "Levantamento terra com 2,5 vezes o seu peso.", cond: c => n(c.pr("terra")) >= 2.5 },

  { id: "folego-lobo", nome: "Fôlego de Lobo", rar: "raro", grupo: G.cor, trilha: ["corrida"], desc: "Correr 5 km sem parar.", prog: c => [c.kmMax, 5] },
  { id: "incansavel", nome: "O Incansável", rar: "epico", grupo: G.cor, trilha: ["corrida"], desc: "295 km correndo, o mesmo que 7 maratonas.", prog: c => [c.t.corrida, 295] },
  { id: "devorador", nome: "Devorador de Estradas", rar: "lendario", grupo: G.cor, trilha: ["corrida"], desc: "1.000 km correndo.", prog: c => [c.t.corrida, 1000] },
  { id: "pes-vento", nome: "Pés de Vento", rar: "lendario", grupo: G.cor, trilha: ["corrida"], desc: "10 km em menos de 45 min.", cond: c => c.min10k > 0 && c.min10k < 45 },
  { id: "mensageiro", nome: "Mensageiro de Maratona", rar: "mitico", grupo: G.cor, trilha: ["corrida", "maratona"], desc: "Correr 42,2 km sem parar.", prog: c => [c.kmMax, 42.2] },
  { id: "oiapoque-chui", nome: "Do Oiapoque ao Chuí", rar: "mitico", grupo: G.cor, trilha: ["corrida", "longa"], desc: "4.200 km correndo, a distância em linha reta entre as duas pontas do Brasil.", prog: c => [c.t.corrida, 4200] },

  { id: "forca-folego", nome: "Força e Fôlego", rar: "epico", grupo: G.mix, trilha: ["combo"], desc: "50 missões com todos os exercícios no alvo, os de força e os de corrida.", prog: c => [c.comboCheio, 50] },
  { id: "centauro", nome: "Centauro", rar: "lendario", grupo: G.mix, trilha: ["combo", "longa"], desc: "No mesmo dia, correr 18 km e fechar a força toda no alvo.", prog: c => [c.centauro, 18] },
  { id: "centauro", nome: "Centauro", rar: "lendario", grupo: G.mix, trilha: ["combo", "curta"], desc: "No mesmo dia, correr 10 km e fechar a força toda no alvo.", prog: c => [c.centauro, 10] },
];
