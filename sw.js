/* Rete se c'è (chiedendo sempre a GitHub se il file è cambiato, così gli aggiornamenti arrivano subito), altrimenti copia salvata: l'app funziona anche senza internet. */
const CASSETTO = 'pianoforte-7';
const FILE = ['./', 'index.html', 'stile.css', 'manifest.webmanifest', 'icone/icona-192.png', 'icone/icona-512.png',
  ...['brani', 'midi', 'liszt', 'suono', 'altezza', 'ingresso', 'disegni', 'esercizi', 'app'].map(n => `js/${n}.js`)];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CASSETTO).then(c => c.addAll(FILE.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('pianoforte-') && x !== CASSETTO).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(CASSETTO).then(k => k.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
