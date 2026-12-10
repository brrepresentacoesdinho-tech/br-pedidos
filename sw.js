// BR Pedidos — guarda o app no celular para abrir sem internet.
// Mude o número a cada atualização do app: o celular percebe e se atualiza sozinho.
const VERSAO = 'brpedidos-v3';
const APP = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const CDN = ['https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSAO);
    await c.addAll(APP.map(u => new Request(u, { cache: 'reload' })));
    for (const u of CDN) { try { await c.add(new Request(u, { mode: 'no-cors' })); } catch (_) {} }
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSAO) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;                       // gravações vão direto para a planilha
  const url = new URL(req.url);
  if (url.hostname.endsWith('google.com') || url.hostname.endsWith('googleusercontent.com')) return;
  const ehApp = url.origin === location.origin;
  const ehFonte = /cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com/.test(url.hostname);
  if (!ehApp && !ehFonte) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSAO);
    const chave = req.mode === 'navigate' ? './index.html' : req;
    const salvo = await c.match(chave, { ignoreSearch: req.mode === 'navigate' });
    const rede = fetch(req).then(r => {
      if (r && (r.ok || r.type === 'opaque')) c.put(chave, r.clone());
      return r;
    }).catch(() => null);
    if (salvo) { e.waitUntil(rede); return salvo; }      // abre na hora com o que está salvo e atualiza por trás
    return (await rede) || new Response('Sem internet', { status: 503 });
  })());
});
