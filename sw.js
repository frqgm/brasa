// Alastra — leitura sem internet. Guarda neste aparelho as páginas já abertas (não guarda PDFs, EPUBs nem o pacote).
const CACHE = 'alastra-v1';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  if (/\.(pdf|epub|zip)$/i.test(u.pathname)) return;           // arquivos grandes: sempre direto da rede
  if (r.mode === 'navigate') {
    // páginas: tenta a rede (versão mais nova); sem internet, usa a cópia guardada
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const c = res.clone(); caches.open(CACHE).then(k => k.put(r, c)) }
      return res;
    }).catch(() => caches.match(r, {ignoreSearch: true}).then(m => m || caches.match('./index.html', {ignoreSearch: true}))));
    return;
  }
  // fontes, capas, scripts: usa a cópia guardada e atualiza por trás
  e.respondWith(caches.open(CACHE).then(k => k.match(r).then(m => {
    const rede = fetch(r).then(res => { if (res.ok) k.put(r, res.clone()); return res }).catch(() => m);
    return m || rede;
  })));
});
