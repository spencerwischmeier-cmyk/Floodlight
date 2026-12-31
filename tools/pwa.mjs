// Writes web/sw.js: the offline copy, versioned by the content of every file it saves. Runs on each deploy.
import { createHash } from 'node:crypto'; import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const web = new URL('../web/', import.meta.url), files = readdirSync(web, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => (f.parentPath ?? f.path).replaceAll('\\', '/').split('/web')[1].replace(/^\//, '') + '/' + f.name).map(f => f.replace(/^\//, '')).filter(f => !/^sw\.js$|\.wasm$|shot-|share\.|OFL|^\./.test(f)).sort();
const h = createHash('sha256'); for (const f of files) h.update(f).update(readFileSync(new URL(f, web))); const v = h.digest('hex').slice(0, 10);
writeFileSync(new URL('sw.js', web), `// Written by tools/pwa.mjs. The whole game is saved as one matching set, so an update is all or nothing.
const NAME = 'floodlight-${v}';
const FILES = ${JSON.stringify(['./', ...files])};
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('floodlight-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(NAME).then(c => c.match(e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request).catch(() => e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});
`); console.log('sw.js', v, files.length, 'files');
