/* Rete se c'è (così gli aggiornamenti arrivano), altrimenti copia salvata: l'app funziona anche senza internet. */
const CASSETTO = 'pianoforte-5';
const FILE = ['./', 'index.html', 'stile.css', 'manifest.webmanifest', 'icone/icona-192.png', 'icone/icona-512.png',
  ...['brani', 'midi', 'suono', 'altezza', 'ingresso', 'disegni', 'esercizi', 'app'].map(n => `js/${n}.js`)];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CASSETTO).then(c => c.addAll(FILE))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('pianoforte-') && x !== CASSETTO).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CASSETTO).then(k => k.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
