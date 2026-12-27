// Erst Netz, ohne Netz aus dem Speicher
const C = 'playpanzer-26';
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(["./", "index.html", "style.css", "manifest.json", "icon-192.png", "icon-512.png", "js/daten.js", "js/grafik.js", "js/spiel.js", "js/bosse.js", "js/automat.js", "js/konsole.js", "js/gegner.js", "js/zeichnen.js", "js/online.js", "js/menue.js", "js/fortschritt.js", "js/level.js", "js/modus.js", "online.html", "js/anpassung.js", "js/schritte.js", "js/ton.js", "js/hauptmenue.js", "js/sprachen.js", "js/konto.js", "js/handy.js", "js/story.js"]))));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request)));
});
