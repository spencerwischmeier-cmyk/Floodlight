// Written by tools/pwa.mjs. The whole game is saved as one matching set, so an update is all or nothing.
const NAME = 'floodlight-ec9c6e947c';
const FILES = ["./","art-horde.js","art-world.js","art.js","art/fx.webp","art/ground.webp","art/horde.webp","art/world.webp","audio.js","audio/day.mp3","audio/night.mp3","audio/sfx.mp3","audio/siege.mp3","audio/voice.mp3","fonts/saira-500.woff2","fonts/saira-600.woff2","fonts/saira-700.woff2","fonts/saira-800.woff2","fx.js","game.js","horde.js","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","index.html","manifest.webmanifest","models.js","pwa.js","render.js","sim.js","sound.js","world.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('floodlight-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(NAME).then(c => c.match(e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request).catch(() => e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});
