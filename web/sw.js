// Written by tools/pwa.mjs. The whole game is saved as one matching set, so an update is all or nothing.
const NAME = 'floodlight-1f6f4154b7';
const FILES = ["./","art-crew.js","art-horde.js","art-scenery.js","art-world.js","art.js","art/crew.webp","art/fx.webp","art/ground.webp","art/horde.webp","art/scenery.webp","art/world.webp","audio-music.js","audio-sfx.js","audio-voice.js","audio.js","audio/battle.mp3","audio/dawn.mp3","audio/day.mp3","audio/defeat.mp3","audio/dusk.mp3","audio/last.mp3","audio/sfx-base.mp3","audio/sfx-crowd.mp3","audio/sfx-dawn.mp3","audio/sfx-day.mp3","audio/sfx-few.mp3","audio/sfx-jet.mp3","audio/sfx-swarm.mp3","audio/sfx-wind.mp3","audio/sfx.mp3","audio/sfx2.mp3","audio/siege.mp3","audio/stalk.mp3","audio/title.mp3","audio/victory.mp3","audio/voice.mp3","audio/voice2.mp3","crew.js","fonts/saira-500.woff2","fonts/saira-600.woff2","fonts/saira-700.woff2","fonts/saira-800.woff2","fx.js","game.js","horde.js","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","index.html","manifest.webmanifest","models.js","music.js","pwa.js","radio.js","render.js","scenery.js","sfx.js","sim.js","sound.js","weather.js","world.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('floodlight-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(NAME).then(c => c.match(e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request).catch(() => e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});
