// Service worker: deixa o app funcionar offline.
// Estratégia: responde do cache e atualiza em segundo plano. A versão nova chega ao abrir o app ou ao voltar
// para ele (app.js pede a busca), e a página recarrega uma vez sozinha.
const CACHE = "sistema-v115";
const SHELL = [
  "./", "index.html", "manifest.webmanifest", "css/styles.css", "css/classes.css", "vendor/chart.umd.js", "data/taco.json",
  "icons/icon.svg", "icons/icon-192.png",
  "js/app.js", "js/core.js", "js/util.js", "js/store.js", "js/game.js", "js/tracks.js", "js/blocos.js", "js/tempos.js", "js/carga.js", "js/ui.js", "js/ocr.js", "js/fx.js", "js/native.js", "js/passe.js",
  "js/feitos.js", "js/rank.js", "js/medicao.js", "js/personagens.js", "js/premios.js", "js/arte-itens.js", "js/ritual.js", "js/abertura.js", "js/proporcoes.js", "js/colecao.js", "js/classes.js", "js/arte-colecao.js", "js/fx-classe.js", "js/classes/necromante.js", "js/classes/necromante-itens.js", "js/classes/ranger.js", "js/classes/assassino.js", "js/classes/tanque.js", "js/classes/mago.js", "js/arte/base.js", "js/arte/coisas.js", "js/arte/cenarios.js", "js/arte/rostos.js", "js/momentos.js", "js/arte/ezer.js", "js/arte/itens-classes.js", "js/arte/necromante.js", "js/arte/ranger.js", "js/arte/assassino.js", "js/arte/tanque.js", "js/arte/mago.js", "js/conquistas.js", "js/portoes.js", "js/motor-dungeon.js", "js/atrasados.js", "js/recompensas.js", "js/cartao.js",
  "js/lista-titulos.js", "js/frases-classe.js", "js/saber.js", "js/grandes.js", "js/views/grandes.js", "js/views/saber.js", "js/views/home.js", "js/views/treino.js", "js/views/comida.js", "js/views/outros.js",
  "js/views/evolucao.js", "js/views/assiduidade.js", "js/views/condicao.js", "js/condicao.js", "js/analises.js", "js/views/bloqueio.js", "js/views/avaliacao.js", "js/views/extras.js", "js/views/penalidade.js", "js/views/perfil.js",
  "js/views/recompensas-ui.js", "js/views/exercito.js", "js/views/registros.js", "js/views/titulos.js", "js/views/portao.js", "js/views/arsenal.js", "js/views/porque.js", "js/views/dungeons.js", "js/views/contadores.js", "js/views/doenca.js", "js/views/diario.js", "js/views/despertar.js", "js/views/personagens.js",
];

self.addEventListener("install", e => {
  // cache: "reload" = baixa da rede, sem pegar cópia antiga do cache HTTP do navegador
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // clima etc. vão direto para a rede
  if (url.pathname.includes("/download/")) return; // instalador e versão do app Android: sempre da rede
  e.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request).then(res => { if (res.ok) cache.put(e.request, res.clone()); return res; }).catch(() => cached);
    return cached || fresh;
  }));
});
