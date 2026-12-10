const CACHE_PREFIX = 'apexstudy-shell-';
const CACHE_ATUAL = `${CACHE_PREFIX}v2`;
const URLS_BASE = [
  '/',
  '/manifest.webmanifest',
  '/images/favicon.svg',
  '/images/LogoOficial.png',
  '/images/apexstudy-192.png',
  '/images/apexstudy-512.png',
  '/images/apexstudy-maskable-512.png'
];

self.addEventListener('install', (evento) => {
  evento.waitUntil((async () => {
    const cache = await caches.open(CACHE_ATUAL);
    await Promise.allSettled(URLS_BASE.map((url) => cache.add(url)));

    try {
      const resposta = await fetch('/', { cache: 'no-store' });
      if (!resposta.ok) return;
      const html = await resposta.clone().text();
      await cache.put('/', resposta);

      const assets = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css)(?:\?[^\"]*)?)"/g)]
        .map(([, caminho]) => new URL(caminho, self.location.origin))
        .filter((url) => url.origin === self.location.origin)
        .map((url) => url.href);

      await Promise.allSettled(assets.map((url) => cache.add(url)));
      const assetsAtuais = new Set(assets);
      const chavesCache = await cache.keys();
      await Promise.all(chavesCache
        .filter((requisicao) => {
          const url = new URL(requisicao.url);
          return url.pathname.startsWith('/assets/') && !assetsAtuais.has(url.href);
        })
        .map((requisicao) => cache.delete(requisicao)));
    } catch (erro) {
      console.warn('ApexStudy: não foi possível pré-carregar os arquivos offline.', erro);
    }

    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil((async () => {
    const chaves = await caches.keys();
    await Promise.all(chaves
      .filter((chave) => chave.startsWith(CACHE_PREFIX) && chave !== CACHE_ATUAL)
      .map((chave) => caches.delete(chave)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (evento) => {
  const requisicao = evento.request;
  const url = new URL(requisicao.url);
  if (requisicao.method !== 'GET' || url.origin !== self.location.origin) return;

  if (requisicao.mode === 'navigate') {
    evento.respondWith((async () => {
      try {
        const resposta = await fetch(requisicao);
        if (resposta.ok) {
          const cache = await caches.open(CACHE_ATUAL);
          await cache.put('/', resposta.clone());
        }
        return resposta;
      } catch {
        return (await caches.match(requisicao)) || (await caches.match('/')) || Response.error();
      }
    })());
    return;
  }

  evento.respondWith((async () => {
    const salvo = await caches.match(requisicao);
    if (salvo) return salvo;

    try {
      const resposta = await fetch(requisicao);
      if (resposta.ok && url.pathname.startsWith('/assets/')) {
        const cache = await caches.open(CACHE_ATUAL);
        await cache.put(requisicao, resposta.clone());
      }
      return resposta;
    } catch {
      return Response.error();
    }
  })());
});
