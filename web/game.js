// The page around the Blood module: rules, input, camera and the frame loop. hud.js and menus.js share its names; start.js sets it going.
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const DT = 1 / 30, NAMES = ['Command post','Tents','Cabins','Depot','Scrapyard','Repair bay','Generator','Fuel plant','Container wall','Steel wall','Gun nest','Floodlight','Flamethrower','Mortar pit','Tesla coil','Rail cannon','Mine','Razor wire','Cryo sprayer','Rocket battery','Marksman tower','Vulcan cannon','Thumper','Laser lance','Ammo dump','Drone nest','Shield pylon'];
const BLURB = ['Lose this and it is over.','Room for 6 crew.','Room for 18 crew.','Brings in supplies.','Brings in scrap.','Mends everything within 26 m, even at night.','Makes 8 power. Burns when it falls.','Makes 32 power. Explodes when it falls.','Drag to lay a line.','Drag to lay a line, or over container walls to upgrade them.','Fast, cheap, reliable.','Anything in its light takes 30% more damage.','Short cone of fire. Keep it on the wall.','Long range splash. Cannot hit close up.','Chains through packed crowds and stuns them.','Punches a line through everything.','Goes off when three stand close, or one brute. Drag to lay a row.','Halves their speed, cuts them and holds climbers. Wears out. Drag to lay a line.','A cone of cold. Kills little, but a frozen crowd only creeps.','Long range salvos into the thickest crowd. Each salvo burns 2 scrap.','One shot at a time at the toughest body in a very long reach.','Needs a moment to spin up, then shreds whole crowds.','Slams the ground: throws everyone near it back and stuns them. Two close together take turns.','A beam that burns hotter the longer it stays on one body.','Guns within 16 m fire 25% faster. Explodes when it falls.','Three drones hunt anything inside the reach, walls or no walls.','Everything within 14 m takes 40% less damage while it has power.'];
const TABS = [['Homes',[1,2]],['Works',[3,4,5]],['Power',[6,7]],['Walls',[8,9,11,16,17]],['Guns',[10,12,13,14,15]]];
const STRIKES = [['Mortar',6.5+4.5,'<path d="M12 3c3 3 4 6 4 9v4H8v-4c0-3 1-6 4-9zM8 16l-3 4h14l-3-4"/>'],['Cluster',16,'<circle cx="7" cy="8" r="2.6"/><circle cx="16" cy="7" r="2.6"/><circle cx="12" cy="13" r="2.6"/><circle cx="6" cy="18" r="2.6"/><circle cx="18" cy="17" r="2.6"/>'],['Airstrike',9,'<path d="M12 2l2 8 8 5v2l-8-2-1 5 3 2H8l3-2-1-5-8 2v-2l8-5z"/>'],['Hellfire',25,'<path d="M20 4c-6 0-11 4-13 9l4 4c5-2 9-7 9-13zM7 13l-4 1 3-5 4-1M11 17l-1 4 5-3 1-4M5 19l-2 2"/>'],['Napalm run',6.500,'<path d="M2.500 20.500h19M6 17c-2-1-2.500-3-1-5 .5 1 1 1.300 1.500 1.300C6 10 7.500 8 9 7c0 2.500 1.500 3 1.800 4.500C11.500 9 11 6 13.500 3c.3 4 4.500 6 4.500 10 0 2-1 3.300-2.500 4"/>'],['Decoy flare',11,'<path d="M12 11v10M9 21h6M12 8V2.500M8 9L4.500 5M16 9l3.500-4M7 13l-4.500 1M17 13l4.500 1"/><circle cx="12" cy="10.500" r="1.800"/>'],['Gunship',26,'<path d="M2 11l9-1.500V5a1 1 0 012 0v4.500l9 1.500v2l-9-.5v5l2.500 2v1.500L12 20l-3.500 1V19.500l2.500-2v-5l-9 .5zM5.500 8.500v2M8.500 8v2M15.500 8v2M18.500 8.500v2"/>']];
// Strikes 4 and 5 keep their numbers in another part of the stats. A strike that has not been earned is not shown.
const sCool = k => S[k > 5 ? 128 : k < 4 ? 21 + k : 65 + k] || 0, sCost = k => S[k > 5 ? 129 : k < 4 ? 29 + k : 69 + k] || 0, openBits = () => (S[87] || 0) | (S[127] || 0) << 16, sOpen = k => !(S[136] & 32) && (k < 4 || !!(openBits() >> (k > 5 ? 28 : k - 2) & 1)), sLine = k => k === 2 || k === 4, SKEYS = 'jkl;iop', BKEYS = 'zxcvbghftm,.';
const UPS = [['Heavy rounds','Turrets hit 20% harder'],['Faster feeds','Turrets fire 12% faster'],['Long sights','Turrets reach 10% farther'],['Armour plate','Walls get 40% tougher'],['Supply lines','30% more supplies and scrap'],['Direct line','Strikes hit harder, ready sooner']];
const SIDES = ['East','South-east','South','South-west','West','North-west','North','North-east'];
const WHY = { 1:'Not enough supplies', 2:'Something is in the way', 3:'Too far from the command post', 4:'The horde is standing there', 5:'Not ready yet', 6:'Not enough scrap', 7:'Not enough crew. Build homes.', 8:'Not enough power. Build a generator.', 9:'All 400 traps are laid' };
const fmt = n => Math.floor(n).toLocaleString('en-US'), clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const store = { get(k) { try { return JSON.parse(localStorage.getItem('floodlight-' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('floodlight-' + k, JSON.stringify(v)); } catch {} } };

// ── The Blood module ────────────────────────────────────────────────────────
const CAP = matchMedia('(pointer:coarse)').matches ? 26000 : 40000, SIZE = [CAP * 6, 30000, 42000, 4000, 600, 11200, 3600, 176, 1024, 6000, 14000, 2800, 200, 4096, 1600, 1400, 600, 540, 480, 16384];
let X, H, ptr, view;
const fail = t => { if ($('#fail').hidden) { $('#fail').hidden = false; $('#fail p').textContent = t; } throw new Error(t); };
let mod; try { mod = new WebAssembly.Module(Uint8Array.from(atob(SIM_WASM), c => c.charCodeAt(0))); } catch (e) { fail('This browser blocked WebAssembly, which runs the simulation. Try a current Safari or Chrome.'); }
function boot() { X = new WebAssembly.Instance(mod, {}).exports; X.__wasm_call_ctors?.(); H = X.fl_open(CAP); view = X.blood_alloc(68, 16) >>> 0; ptr = SIZE.map(n => X.blood_alloc(n * 4, 16) >>> 0); }
const mem = (p, n) => new Float32Array(X.memory.buffer, p, n);
let views = [], viewsOf = null; // One view of each draw buffer, made again only when the module's memory has moved.
// Hooks for the parts in their own files (boss.js, perks.js, unlocks.js, arms.js): begin() for a new or loaded game, event(t,x,z,v) in play, hud() ten times a second in play, over(F) for rings and ghosts each frame.
const MORE = { begin: [], event: [], hud: [], over: [], step: [] }, tell = (w, ...a) => { for (const f of MORE[w]) f(...a); };
const pack = w => { const n = X.fl_pack(H, w, view, 17, ptr[w], SIZE[w]); if (viewsOf !== X.memory.buffer) { viewsOf = X.memory.buffer; views = ptr.map((p, i) => mem(p, SIZE[i])); } return [n, views[w]]; }, stats = () => { const d = pack(7)[1]; for (let i = 0; i < 176; i++) S[i] = d[i]; };
const cmd = (op, k = 0, x = 0, z = 0, dx = 0, dz = 0) => X.fl_cmd(H, op, k, x, z, dx, dz);
boot();
mem(view, 17).fill(0);
const KIND = (() => { const [, d] = pack(12); return NAMES.map((n, k) => { const [size, hp, sup, scrap, crew, power, range] = d.slice(k * 7, k * 7 + 7); return { size, hp, sup, scrap, crew, power, range }; }); })();

// ── Renderer ────────────────────────────────────────────────────────────────
// Graphics setting: auto picks by device, high forces the full shaders, low the phone shaders at a lower resolution.
const GFX = ['auto', 'high', 'low']; let gfx = store.get('graphics'); if (!GFX.includes(gfx)) gfx = 'auto';
const plain = () => gfx === 'auto' ? undefined : gfx === 'low', dpr = () => devicePixelRatio || 1, most = () => gfx === 'low' ? Math.min(dpr(), 1) : Math.min(dpr(), 2), least = () => gfx === 'low' ? .7 : Math.min(dpr(), 1.15);
let swap = false; // A chosen change of graphics goes through the same rebuild as a lost context.
function graphics(to) { gfx = GFX.includes(to) ? to : GFX[(GFX.indexOf(gfx) + 1) % 3]; store.set('graphics', gfx); scale = most(); slow = 0; const x = R.gl.getExtension('WEBGL_lose_context'), was = R.lite, want = plain() ?? (matchMedia('(pointer:coarse)').matches || /[?&]lite\b/.test(location.search)); if (was === want || !x || gone) return; swap = true; x.loseContext(); setTimeout(() => x.restoreContext(), 60); }
const canvas = $('#view'); let R, gone = false, goneT;
// The browser may take the graphics context away (memory, a driver reset). Wait for it, then build everything again; if it stays away, reload from the dawn save.
const again = () => { let n = 9; try { n = +sessionStorage.getItem('fl-gl') || 0; sessionStorage.setItem('fl-gl', n + 1); } catch {} if (n < 2) location.reload(); else { $('#fail').hidden = false; $('#fail p').textContent = 'The graphics stopped and did not come back. Close other tabs or restart the browser. Your last dawn save is safe.'; } };
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); gone = true; clearTimeout(goneT); goneT = setTimeout(again, 6000); if (window.__game && !swap) { Sound.hush(); toast('Restarting graphics', false, 8); } });
let build1 = 0; canvas.addEventListener('webglcontextrestored', async () => { clearTimeout(goneT); const my = ++build1; try { await Art.load(); if (my !== build1 || R.gl.isContextLost()) return; R = Renderer(canvas, plain()); icons = R.icons(); bver = pver = -1; prev = performance.now(); gone = false; drawItems(); if (!swap) toast('Graphics are back', false, 1.5); swap = false; } catch (e) { console.error(e); again(); } });
try { R = Art.made?.R || Renderer(canvas, plain()); } catch (e) { console.error(e); const g = canvas.getContext('webgl2'); if (g && g.isContextLost()) { setTimeout(again, 800); throw e; } }
if (!R) fail('This browser could not start WebGL 2, which the game needs. Try a current Safari or Chrome.');
let icons = Art.made?.icons || R.icons();

let vw = innerWidth, vh = innerHeight; let sized = true; const measure = () => { sized = false; vw = canvas.clientWidth || innerWidth; vh = canvas.clientHeight || innerHeight; }; // Asking the page for its size makes it lay itself out, so only after a change.
try { new ResizeObserver(() => { sized = true; }).observe(canvas); } catch {} for (const e of ['resize', 'orientationchange', 'pageshow']) addEventListener(e, () => { sized = true; });
let S = [], playing = false, paused = false, speed = 1, acc = 0, time = 0, day = 0, shake = 0, red = 0, bver = -1, pver = -1, lost = false, ended = false;
let tab = 4, build = -1, strike = -1, picked = null, ghost = null, aim = null, jet = null, pad = false, bd = [0, new Float32Array(0)], best = store.get('best') || {}, saved = store.get('save');
const cam = { x: 128, z: 128, d: 74, yaw: .5, vx: 0, vz: 0 };
// At nightfall and at dawn the view lifts for a moment and settles again. It only adds to the player's own camera, and any input ends it.
let cine = null, fly = null; const still = matchMedia('(prefers-reduced-motion:reduce)').matches, glance = up => { if (playing && !S[16] && !still && !pts.size && build < 0 && strike < 0) cine = { t: 0, k: 1, up }; }, cut = (all = true) => { if (cine) cine.out = true; if (all) fly = null; };
const lift = () => { if (!cine) return 0; const u = cine.t / 3.4; return Math.sin(Math.PI * clamp(u < .4 ? u / .8 : .5 + (u - .4) / 1.2, 0, 1)) ** 2 * cine.k; };
const pitch = () => playing && Man.go > 0 ? mn.pitch : (playing ? .74 + clamp((cam.d - 24) / 140, 0, 1) * .34 : vw < vh ? .60 : .47) - lift() * .20;

function begin(mode, data) {
  // What the player chose and has unlocked goes in before the game is made; the title's siege is always the plain one.
  const g = playing || starting ? game : {}; X.fl_setup(H, g.diff ?? 1, mode ? 0 : g.post ?? 0, g.open ?? 0); X.fl_place(H, mode ? 0 : g.map ?? 0, mode ? 0 : g.rules ?? 0); if (!data) tellOpen(g.open ?? 0);
  try { if (data) { const p = X.blood_alloc(data.length * 4, 16) >>> 0; mem(p, data.length).set(data); const r = X.fl_load(H, p, data.length); X.blood_free(p, data.length * 4); if (r) { if (dayGo) { dayBroken(); title('That run could not be read, so it was cleared.'); return 1; } store.set('save', null); saved = null; title('That save could not be read, so it was cleared.'); return 1; } } else X.fl_new(H, mode, mode ? (Math.random() * 2 ** 31) | 0 : g.seed ?? (Math.random() * 2 ** 31) | 0); } catch (e) { return crash(e); }
  Land.take(pack(19)[1], mode ? 0 : X.fl_place && pack(7)[1][135] | 0); R.splats(null, 0, -1); R.reset(); bver = pver = -1; stats(); day = S[9] || S[16] ? 0 : 1; cine = null; trails.length = 0; acc = 0; ended = false; jet = null; red = 0; choose(-1); aimAt(-1); info(null); layHud();
}
function title(msg) {
  playing = false; paused = false; Sound.hush(); Sound.dim(false); Sound.scene('title'); $('#hud').hidden = true; $('#title').hidden = false; $('#pause').hidden = $('#lab').hidden = true; $('#marks').replaceChildren(); Weather.visit(); begin(1); cam.d = 74; cam.x = cam.z = 128;
  drawTitle(msg);
  window.dispatchEvent(new Event('floodlight:title')); focusFirst('#menu'); if (msg) toast(msg, true);
}
// The next run's settings: difficulty 0-3, starting post, unlock bits. menus.js fills them in.
let starting = false; const game = { diff: 1, post: 0, open: 0, map: 0, rules: 0, seed: null }, tellOpen = bits => { TABS[4][1] = [10,12,13,14,15, ...(bits & 1 ? [18] : []), ...(bits & 2 ? [19] : []), ...[20,21,22,23,25].filter(k => bits >> (k + 1) & 1)]; TABS[1][1] = [3,4,5, ...[24,26].filter(k => bits >> (k + 1) & 1)]; const w = TABS[3][1].filter(k => k !== 11); if (!(starting || playing) || S[68] !== 1) w.splice(2, 0, 11); TABS[3][1] = w; };
function play(mode, data) { Sound.start(); starting = true; if (begin(mode, data) === 1) { starting = false; return; } tellOpen(openBits()); starting = false; playing = true; drawItems(); paused = false; setSpeed(1); $('#title').hidden = true; $('#hud').hidden = false; $('#pause').hidden = true; cam.x = 128; cam.z = 128; cam.d = mode === 1 ? 96 : 66; cam.yaw = 0; if (mode === 1) { const a = S[52]; cam.d = 84; cam.x = 128 + Math.cos(a) * 60; cam.z = 128 + Math.sin(a) * 60; cam.yaw = Math.atan2(-Math.cos(a), -Math.sin(a)); }
  newRun(mode, !!data); tell('begin', mode, !!data); Sound.dim(false); Sound.scene(mode === 1 ? 'siege' : data ? 'resume' : 'intro');
  if (mode === 0 && !data) { const a = S[52]; toast(`First attack from the ${SIDES[side(a)].toLowerCase()}. Put guns on that side.`, false, 6); } }
const side = a => Math.floor((((a / 6.28318 + 1.0625) % 1) + 1) % 1 * 8) % 8;
function crash(e) { console.error(e); boot(); title('The simulation stopped unexpectedly. Your last dawn save is safe.'); }

function keep() { const [n, d] = pack(10), s = [...d.subarray(0, n)].map(v => Math.round(v * 1000) / 1000); if (dayRun) return dayKeep(s); saved = s; store.set('save', saved); }
self.claude?.hot?.snapshot?.(() => ({ save: saved }));
// ── Orders ──────────────────────────────────────────────────────────────────
const at = e => R.ground(e.clientX / vw * 2 - 1, 1 - e.clientY / vh * 2);
const snap = (k, x, z) => { const s = KIND[k].size, f = v => (Math.floor(v / 2 - s / 2 + .5) + s / 2) * 2; return [f(x), f(z)]; };
const isWall = k => k === 8 || k === 9, isTrap = k => k === 16 || k === 17, isLine = k => isWall(k) || isTrap(k), whyNot = (r, k) => r === 3 && isTrap(k) ? 'Traps reach 96 m from the command post' : WHY[r];
function put(x, z, quiet) { const r = cmd(0, build, x, z); if (r) { if (quiet) { if (r !== 2) lineWhy = r; } else { toast(whyNot(r, build) || 'Not there', true); Sound.play('no'); rumble(0, .45, 90); } return false; } laid(); return true; }
let lastMine = null; function putLine(a, b) { if (build === 16) { if (!lastMine || Math.hypot(b[0]-lastMine[0], b[1]-lastMine[1]) >= 4) { if (put(b[0], b[1], true)) lastMine = b; } return; } const n = Math.max(1, Math.ceil(Math.hypot(b[0]-a[0], b[1]-a[1]) / 1.4)); for (let i = 1; i <= n; i++) put(a[0] + (b[0]-a[0]) * i / n, a[1] + (b[1]-a[1]) * i / n, true); }
function fire(x, z, dx = 0, dz = 0) { const k = strike, r = cmd(2, k, x, z, dx, dz); if (r) { toast(WHY[r], true); Sound.play('no'); } stats(); strike = -1; aim = null; info(null); $$('#strikes .on').forEach(b => b.classList.remove('on')); }
const right = () => [Math.cos(cam.yaw), -Math.sin(cam.yaw)];

// ── Touch and mouse ─────────────────────────────────────────────────────────
const pts = new Map(); let drag = null, pinch = null;
for (const n of ['pointerdown', 'keydown', 'wheel']) addEventListener(n, e => cut(!e.repeat), { capture: true, passive: true });
canvas.addEventListener('pointerdown', e => {
  Sound.start(); if (!playing || paused) return; usePad(false); canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, e); cam.vx = cam.vz = 0; zoomTo = 0; stroke = null; lineWhy = 0; slideN = 0;
  if (pts.size === 2) { drag = null; aim = null; ghost = null; pinch = gauge(); return; } if (pts.size > 2) return;
  const g = at(e); if (!g) return; const pan = e.button > 0; drag = { g, x: e.clientX, y: e.clientY, moved: false, pan, t: time, at: e.timeStamp, slop: e.pointerType === 'mouse' ? 9 : 12 };
  if (pan) return; if (strike >= 0) aim = { x: g[0], z: g[1], sx: g[0], sz: g[1] }; else if (isLine(build)) { drag.paint = g; lastMine = null; } else if (build >= 0) ghost = g;
});
function gauge() { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.clientX-b.clientX, a.clientY-b.clientY), a: Math.atan2(b.clientY-a.clientY, b.clientX-a.clientX), g: at({ clientX: (a.clientX+b.clientX)/2, clientY: (a.clientY+b.clientY)/2 }) }; }
canvas.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) { if (e.pointerType === 'mouse' && playing && !paused) { usePad(false); const g = at(e); if (g && build >= 0) ghost = g; if (g && strike >= 0 && !drag) aim = { x: g[0], z: g[1], sx: g[0], sz: g[1], hover: 1 }; } return; }
  pts.set(e.pointerId, e);
  if (pts.size === 2 && pinch) { const n = gauge(); cam.d = clamp(cam.d * pinch.d / Math.max(20, n.d), 22, 175); let t = n.a - pinch.a; t = Math.atan2(Math.sin(t), Math.cos(t)); cam.yaw += t; look(); const m = gauge(); if (m.g && pinch.g) { cam.x += pinch.g[0] - m.g[0]; cam.z += pinch.g[1] - m.g[1]; look(); } pinch = { ...gauge(), g: pinch.g }; bound(); return; }
  if (!drag) return; const g = at(e); if (!g) return; const gone2 = Math.hypot(e.clientX-drag.x, e.clientY-drag.y);
  // A finger that rests on the spot first carries the thing to be built; the ghost rises clear of the finger. One that moves at once pans, as ever. The ground is taken hold of anew where the pan begins, so nothing jumps.
  if (!drag.moved && gone2 > drag.slop) { drag.moved = true; if (!drag.pan && build >= 0 && !drag.paint && e.pointerType === 'touch' && e.timeStamp - drag.at > 260) drag.carry = true; else if (!drag.paint && !aim) { drag.g = g; return; } }
  if (drag.carry) { const q = at({ clientX: e.clientX, clientY: e.clientY - Math.min(60, (gone2 - drag.slop) * 1.6) }); if (q) { ghost = q; spotTag(e, q); } return; }
  if (aim && !drag.pan) { aim.x = g[0]; aim.z = g[1]; return; } if (drag.paint) { if (drag.moved) { putLine(drag.paint, g); drag.paint = g; drag.painted = true; lineTag(e); } ghost = g; return; }
  if (drag.moved) { const dx = drag.g[0] - g[0], dz = drag.g[1] - g[1]; cam.x += dx; cam.z += dz; drag.t = time; bound(); look(); slid(e.timeStamp); if (build >= 0 && e.pointerType !== 'mouse') ghost = null; }
});
function release(e) {
  const had = pts.delete(e.pointerId);
  // When one of two fingers leaves, the other goes on panning.
  if (pts.size) { drag = pinch = null; if (pts.size === 2) pinch = gauge(); else if (pts.size === 1) { const p = [...pts.values()][0], g = at(p); slideN = 0; if (g && playing && !paused) drag = { g, x: p.clientX, y: p.clientY, moved: false, pan: true, t: time, at: e.timeStamp, slop: 12 }; } return; } pinch = null; if (!drag || !had) return; const g = at(e), d = drag; drag = null; if (!g || e.type === 'pointercancel') { aim = null; return; } if (d.moved && !d.carry && !d.paint && !aim) fling(e.timeStamp);
  if (strike >= 0 && aim && !d.pan) { const dx = aim.x - aim.sx, dz = aim.z - aim.sz; if (sLine(strike)) { const l = Math.hypot(dx, dz), r = right(); l > 5 ? fire((aim.x+aim.sx)/2, (aim.z+aim.sz)/2, dx, dz) : fire(aim.x, aim.z, ...r); } else fire(aim.x, aim.z); return; }
  if (d.carry) { tagT = 0; if (ghost) put(...ghost); return; } if (d.painted) lineEnd(); if (d.moved || d.pan) return; if (build >= 0) { ghost = g; put(...g); } else { pickNear(e, g); twice(e, g); }
}
canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release); canvas.oncontextmenu = e => e.preventDefault();
canvas.addEventListener('wheel', e => { e.preventDefault(); if (playing && !paused) zoomBy(Math.exp(clamp(e.deltaY * (e.deltaMode ? 16 : 1), -240, 240) * .0012), e); }, { passive: false });
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());
function bound() { const r = Math.hypot(cam.x - 128, cam.z - 128); if (r > 112) { cam.x = 128 + (cam.x - 128) / r * 112; cam.z = 128 + (cam.z - 128) / r * 112; } }

// ── Keyboard ────────────────────────────────────────────────────────────────
const held = new Set();
addEventListener('keydown', e => {
  Sound.start(); if (e.repeat || e.metaKey || e.ctrlKey) return; const k = e.key.toLowerCase(); held.add(k); if (!playing) return;
  if (k === 'escape') { if (!$('#lab').hidden) lab(false); else if (build >= 0 || strike >= 0 || picked || (dockOpen && !roomy())) done(); else menu(); } else if (k === ' ' || (k === 'p' && !sOpen(6))) { e.preventDefault(); if ($('#lab').hidden) menu(); } else if (paused) return;
  else if ('12345'.includes(k)) { tab = +k - 1; drawItems(); dock(true); } else if (k === 'r') raiseTap(e.shiftKey); else if (BKEYS.includes(k)) { const b = TABS[tab][1][BKEYS.indexOf(k)]; if (b) choose(b === build ? -1 : b); } else if (SKEYS.includes(k)) { const s = SKEYS.indexOf(k); if (sOpen(s)) aimAt(s === strike ? -1 : s); } else if (k === 'n') cmd(4); else if (k === 'u') lab(true); else if (k === 'y') jump();
});
addEventListener('keyup', e => held.delete(e.key.toLowerCase())); addEventListener('blur', () => held.clear());
function jump() { if (S[79] && Math.hypot(cam.x - S[81], cam.z - S[82]) > 9 && bossGo()) return; const m = Object.values(marks)[0]; if (m) flyTo(m.at[0], m.at[1]); }

// ── Controller ──────────────────────────────────────────────────────────────
let was = [], sel = null, padPaint = null, padDrew = false, stickT = 0;
function usePad(v) { if (pad === v) return; pad = v; document.body.classList.toggle('pad', v); $('#reticle').hidden = !(v && playing); $('#keys').hidden = !v; if (!v && sel) { sel.classList.remove('sel'); sel = null; } if (!v) { ghost = null; } }
function select(e) { if (sel) sel.classList.remove('sel'); sel = e; if (e && pad) { e.classList.add('sel'); e.scrollIntoView({ block: 'nearest' }); } }
function focusFirst(q) { setTimeout(() => select($(q + ' button')), 0); }
function gamepad(dt) {
  let g = null; try { g = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected && p.buttons.length > 11); } catch {} if (!g) { if (pad) usePad(false); return; }
  const b = g.buttons.map(q => q.pressed || q.value > .4), hit = i => b[i] && !was[i], ax = i => { const v = g.axes[i] || 0; return Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84; }, lx = ax(0), ly = ax(1), rx = ax(2), ry = ax(3); padNow = g;
  if (b.some(Boolean) || lx || ly || rx || ry) cut(!!(lx || ly || rx || ry));
  if (!pad && (b.some(Boolean) || lx || ly || rx || ry)) { usePad(true); Sound.start(); select($(!playing ? '#menu button' : !$('#lab').hidden ? '#ups button' : '#pRow button')); }
  if (menuPad(b, hit, lx, ly, dt)) { $('#reticle').hidden = true; was = b; return; } // Every open menu, in menus.js.
  const open = !$('#pause').hidden ? '#pRow' : !$('#lab').hidden ? '#lab' : !playing ? '#menu' : null;
  if (open) { $('#reticle').hidden = true; const list = $$(open + ' button'); let i = Math.max(0, list.indexOf(sel)); stickT -= dt; const st = stickT <= 0 && (Math.abs(lx) > .6 || Math.abs(ly) > .6), step = (hit(13) || (st && ly > .6)) ? (open === '#lab' ? 2 : 1) : (hit(12) || (st && ly < -.6)) ? (open === '#lab' ? -2 : -1) : (hit(15) || (st && lx > .6)) ? 1 : (hit(14) || (st && lx < -.6)) ? -1 : 0; if (st) stickT = .22; if (step || !list.includes(sel)) select(list[clamp(i + step, 0, list.length - 1)]); if (hit(0) && sel) sel.click(); else if (hit(1) || hit(9)) { if (open === '#pRow' && !playing) { $('#pause').hidden = true; focusFirst('#menu'); } else if (open === '#lab') lab(false); else if (open === '#pRow' && !ended) menu(); } hints([['dpad', 'Move'], ['x', 'Choose'], ['o', 'Back']]); was = b; return; }
  if (!pad) { was = b; return; } // Connected but not in use: touch and mouse keep the sight and the ghost to themselves.
  if (manPad(g, b, hit, dt) || manKey(hit)) { was = b; return; }
  if (lx || ly) cardsTill = 0; $('#reticle').hidden = false; sightStep(g.axes[0] || 0, g.axes[1] || 0, g.axes[2] || 0, g.axes[3] || 0, dt); const o = R.ground(0, 0) || [128, 128];
  if (hit(4)) { tab = (tab + 4) % 5; drawItems(); choose(TABS[tab][1][0]); } if (hit(5)) { tab = (tab + 1) % 5; drawItems(); choose(TABS[tab][1][0]); }
  for (const [i, d] of [[14, -1], [15, 1]]) if (again2(i, b[i], hit(i), dt)) { Sound.play('select', .5); const l = TABS[tab][1], n = l.indexOf(build); choose(n < 0 ? l[0] : l[(n + d + l.length) % l.length]); $('#items .on')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
  for (const [i, d] of [[6, -1], [7, 1], [12, -1], [13, 1]]) if (hit(i)) { let n = strike < 0 ? (d > 0 ? -1 : 7) : strike; for (let q = 0; q < 7; q++) { n = (n + d + 7) % 7; if (sOpen(n) && sCool(n) <= 0) { aimAt(n); break; } } if (strike < 0) toast('No strikes ready', true); break; }
  if (build >= 0) ghost = o; if (strike >= 0) { const r = right(); aim = sLine(strike) ? { x: o[0] + r[0] * 34, z: o[1] + r[1] * 34, sx: o[0] - r[0] * 34, sz: o[1] - r[1] * 34 } : { x: o[0], z: o[1], sx: o[0], sz: o[1] }; }
  if (hit(0)) { if (strike >= 0) fire(o[0], o[1], ...right()); else if (build >= 0) { lastMine = null; stroke = null; lineWhy = 0; padDrew = false; if (put(...o)) lastMine = o; padPaint = o; } else if (!raisePad(o)) pick(...o); } else if (b[0] && padPaint && isLine(build)) { if (Math.hypot(o[0]-padPaint[0], o[1]-padPaint[1]) > 1) { putLine(padPaint, o); padPaint = o; padDrew = true; if (stroke?.n > 1) lineTag({ clientX: vw / 2, clientY: vh / 2 }); } } if (!b[0]) { if (padPaint && padDrew && lineWhy) lineEnd(); padPaint = null; } armsHeld(b[0], b[2], dt);
  if (hit(1)) { if (build >= 0 || strike >= 0 || picked || !bossInfo()) done(); } if (hit(2) && build >= 0 && undoHere(o)) undoLast(); else if (hit(2)) { const r = cmd(1, 0, ...(picked && picked.k ? [picked.x, picked.z] : o)); if (r) Sound.play('no'); else { toast('Sold'); soldTrap = picked && picked.trap ? picked : null; picked = null; if (build < 0 && strike < 0) info(null); } } if (hit(3)) S[9] || S[16] ? jump() : cmd(4); if (hit(9)) menu(); if (hit(8) || hit(17)) lab(true); if (hit(10)) setSpeed(speed % 3 + 1); if (hit(11)) mapBig();
  const fight = S[9] || S[16], hit4 = Object.keys(marks).some(k => k[0] === 'a');
  hints(strike >= 0 ? [['x', 'Fire'], ['o', 'Cancel'], ...(sLine(strike) ? [['rs', 'Turn the line']] : []), ['L2 R2', 'Other strike', sLine(strike)]] : build >= 0 ? [['x', isLine(build) ? 'Hold and drag' : 'Place'], ...(undoHere(o) ? [['s', 'Undo']] : []), ['o', 'Done'], ['dpad', 'Item'], ['L1 R1', 'Tab']] : picked ? [...manKeyTip(), ...raiseHint(), ...(picked.k ? [['s', 'Sell']] : []), ['o', 'Close'], ['L1 R1', 'Build', 1]] : fight ? [['L2 R2', tidy() ? `Strikes ${readyN()}` : 'Strikes'], ...(S[79] ? [['t', 'Go to boss']] : hit4 ? [['t', 'Go to attack']] : []), ['L1 R1', 'Build'], S[78] ? ['pad', 'Pick an upgrade'] : ['pad', 'Upgrades', 1], ['L3', 'Speed', 1], ['R3', 'Map', 1]] : [['L1 R1', 'Build'], ['t', 'Start night'], ...(S[83] ? [['o', 'The boss']] : []), ['s', 'Sell', 1], S[78] ? ['pad', 'Pick an upgrade'] : ['pad', 'Upgrades', 1], ['L3', 'Speed', 1], ['R3', 'Map', 1]]);
  was = b;
}

// ── Events from the simulation ──────────────────────────────────────────────
function events() {
  const [n, d] = pack(8), [rx, rz] = right(), kSize = clamp(70 / cam.d, .4, 1);
  for (let i = 0; i < n; i++) {
    const o = i * 4, t = d[o], x = d[o+1], z = d[o+2], v = d[o+3], dx = x - cam.x, dz = z - cam.z, far = Math.hypot(dx, dz), vol = playing ? clamp(1.25 - far / (cam.d * 1.6 + 30), .04, 1) * kSize : 0, pan = (dx * rx + dz * rz) / (cam.d * .55 + 12); if (t === 16) stats(); Sound.on(t, v, { vol, pan, S, playing, fast: speed }); R.event(t, x, z, v);
    if (playing) { story(t, v, x, z); tell('event', t, x, z, v); }
    if (t === 5) { if (playing && opts.shake) shock(v, dx, dz, far); }
    else if (!playing) { if (t === 9) setTimeout(() => !playing && begin(1), 4000); }
    else if (t === 3) { if (!S[16] && !(time - attackAt[v] < 25) && $('#card').hidden) toast(`${SIDES[v]} ${wallAt(x, z) ? 'wall' : 'side'} under attack`, true); attackAt[v] = time; }
    else if (t === 4) { if (v !== 8 && v !== 9) toast(`${NAMES[v]} destroyed`, true); } else if (t === 9) setTimeout(() => playing && !ended && finish(false), 2200);
    else if (t === 11) { if (sLine(v)) jet = { x, z, t: 0, dx: aimDir[0], dz: aimDir[1] }; }
    else if (t === 15) { hushToasts(); nightCard(v); glance(1); }
    else if (t === 16) { Sound.hush(); glance(-1); stats(); keep(); hushToasts(); dawnCard(v); if (v >= 1) floatUp('#rSup', `+${fmt(v)}`); } else if (t === 17) finish(true);
  }
}
// Which machine guns are firing now, for their sound: a dozen times a second. A gun counts for a moment after its last round, so a slow one does not stutter. The command post is one when it has the gun on its roof.
let gunT = 0; const firedAt = new Map();
function gunfire() {
  if (time - gunT < .08) return; gunT = time; const [n, d] = bd, [rx, rz] = right(), kSize = clamp(70 / cam.d, .4, 1), l = [];
  for (let i = 0; i < n; i++) { const o = i * 8, k = d[o+2]; if (k !== 10 && k !== 0) continue; const id = d[o+7]; if (d[o+5] > 0) firedAt.set(id, time); else if (!(time - firedAt.get(id) < .25)) continue; const dx = d[o] - cam.x, dz = d[o+1] - cam.z; if (ManLook.on && id === Man.id) { l.push([id, 1, 0, true]); continue; } l.push([id, clamp(1.25 - Math.hypot(dx, dz) / (cam.d * 1.6 + 30), .04, 1) * kSize, (dx * rx + dz * rz) / (cam.d * .55 + 12)]); }
  Sound.guns(l);
}
// Acid and climbers reach past the wall, so the warning says which it is.
const wallAt = (x, z) => { const [n, d] = bd; for (let i = 0; i < n; i++) if (d[i*8] === x && d[i*8+1] === z) return isWall(d[i*8+2]); return true; };
let aimDir = [1, 0];

// ── Frame ───────────────────────────────────────────────────────────────────
let scale = most(), slow = 0, trial = null, holdOff = 0, misses = 0, lights = new Float32Array(1800 * 8), frames = 0, lastSplat = 0;
function look(sx = 0, sz = 0) { const l = lift(); R.camera(cam.x, cam.z, cam.d * (1 + l * .16), cam.yaw + (cine ? cine.up * l * .10 : 0), pitch(), vw / vh, sx, sz); }
let levels = new Float32Array(0), tracers = [0, null]; const trails = [];
const TINT = [[1.95,.78,.20],[1.9,1.25,.62],[.55,1.15,2.5],[.14,.22,.05]], WARM = { 0:[13,.95], 1:[6,.5], 2:[8,.7], 3:[6,.4], 5:[7,.4], 7:[7,.55], 12:[5,.4], 18:[5,.35], 19:[6,.4], 20:[6,.35], 21:[5,.35], 22:[5,.3], 24:[7,.55], 25:[6,.35] };
// A flood tower's beam: a wide faint cone with a brighter middle, both dying away along their length.
const TR0 = [.5,.25,.06,0], TR1 = [6.4,4.9,2.3,0], zA = [0,0,0,0], zB = [0,0,0,0], sA = [0,0,0], sB = [0,0,0], qA = [0,0,0,0], qB = [0,0,0,0]; // Reused, because beams are drawn by the hundred.
const inView = (x, z, r) => { const p = R.cam.pl; for (let c = 0; c < 16; c += 4) if (p[c]*x + p[c+1]*3 + p[c+2]*z + p[c+3] < -r) return false; return true; };
function shaft(x, z, a, k, foggy = 0) { // foggy: in thick fog the beam is a solid cone that reaches farther.
  if (k < .03) return; const c = Math.cos(a), s = Math.sin(a), n = R.lite ? 4 : 6, far = 25 + 9 * foggy, e = 2 - .75 * foggy; if (!inView(x + c * far * .5, z + s * far * .5, far * .5 + 4)) return;
  for (let w = 1, g = R.lite ? .105 : .075; w > .4; w -= R.lite ? 1 : .55, g = .06) for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, p = g * k * (1 - u) ** e * (1.25 - .25 * u) / (.55 + u * 1.1), q = g * k * (1 - v) ** e * (1.25 - .25 * v) / (.55 + v * 1.1);
    sA[0] = x + c * (.5 + u * far); sA[1] = 7 - 6.6 * u; sA[2] = z + s * (.5 + u * far); sB[0] = x + c * (.5 + v * far); sB[1] = 7 - 6.6 * v; sB[2] = z + s * (.5 + v * far); qA[0] = p; qA[1] = p * .93; qA[2] = p * .80; qB[0] = q; qB[1] = q * .93; qB[2] = q * .80; R.ribbon(sA, sB, (.45 + 7.6 * u * (1 + .2 * foggy)) * w, (.45 + 7.6 * v * (1 + .2 * foggy)) * w, qA, qB, 1); }
}
const fjA = [0,0,0], fjB = [0,0,0], fjEnds = [[0,0,0],[0,0,0]], fjAt = (p, x, z, c, s, l, u) => { p[0] = x + c * (1.9 + l * u); p[1] = 2.6 + 2.5 * Math.sin(Math.min(u / .4, 1) * Math.PI / 2) - 1.6 * u * u; p[2] = z + s * (1.9 + l * u); };
function flameJet(x, z, a, len, k, id) { const c = Math.cos(a), s = Math.sin(a), n = 8, l = len - 1.9; zA[0] = zB[0] = id * .37 % 1; zA[1] = zB[1] = k; zA[2] = zB[2] = 0; fjAt(fjEnds[0], x, z, c, s, l, 0); fjAt(fjEnds[1], x, z, c, s, l, 1);
  for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n; fjAt(fjA, x, z, c, s, l, u); fjAt(fjB, x, z, c, s, l, v); zA[3] = u; zB[3] = v; R.ribbon(fjA, fjB, .16 + 2.7 * u ** .8, .16 + 2.7 * v ** .8, zA, zB, 3, fjEnds); } zA[3] = zB[3] = 0; }
// Fixed colours and scratch for the loops below, which run for every building and tracer of every frame.
const L_WARM = [2.55,1.42,.62], L_COIL = [.7,1.5,3], L_TORCH = [1.9,.95,.36], L_LAMP = [1.74,1.62,1.40], L_SHOT = [1.9,1.2,.5], L_RAIL = [.45,1.0,1.9], L_ARC = [.5,1.15,2.6], NIL = [0,0,0,0], MZ0 = [3.0,1.7,.55,0], MZ1 = [1.2,.36,.06,0], SM0 = [.030,.030,.032,.03], GL0 = [.55,.30,.10,0], GL1 = [.10,.04,.01,0], SP0 = [3.4,1.7,.5,0], SP1 = [.8,.25,.03,0], SH1 = [4,2.4,.9,0], CL1 = [1,.3,.05,0], HPB = [.008,.01,.009,.62], HPC = [[.26,.46,.20,.9],[.75,.46,.10,.9],[.85,.12,.06,.9]], rA = [0,0,0], rB = [0,0,0], rC = [0,0,0], rD = [0,0,0], put3 = (p, x, y, z) => { p[0] = x; p[1] = y; p[2] = z; return p; };
function gather(F) {
  let n = 0; const add = (x, z, r, a, c, k, high = 0) => { if (n >= 1800) return; const o = n++ * 8; lights[o] = x; lights[o+1] = z; lights[o+2] = r; lights[o+3] = high; lights[o+4] = c[0]*k; lights[o+5] = c[1]*k; lights[o+6] = c[2]*k; lights[o+7] = a; }, power = S[5] > S[4] ? S[4] / S[5] * .7 : 1, [m, d] = bd, dark = 1 - day * day * (3 - 2 * day);
  // Each lamp comes on at its own moment of dusk, with a stutter, and goes out again at dawn.
  // A blackout takes them one by one; then only the command post keeps a candle's worth, and every shot, arc and fire lights more than it did.
  const wx = Weather.now, blk = wx.black * dark, foggy = wx.omen === 2 ? wx.power * dark : 0, lift = 1 + blk * .35, live = blk || wx.shaky();
  const lampOn = id => { const h = id * .6180339 % 1, q = (dark - .25 - h * .5) / .16; return q <= 0 ? .06 * dark : q >= 1 ? 1 : Math.sin(time * 38 + h * 90) > .2 - q ? .9 : .12; }, lampAt = live ? id => lampOn(id) * wx.current(id * .6180339 % 1) : lampOn;
  for (let i = 0; i < m; i++) { const o = i * 8, k = d[o+2], w = WARM[k]; if (w) add(d[o], d[o+1], w[0] * 1.25, -10, L_WARM, w[1] * .8 * (k ? lampAt(d[o+7]) : lampOn(d[o+7]) * (1 - .55 * blk)) * (.96 + .04 * Math.sin(time * 9 + d[o+7] * 5))); else if (k === 14) add(d[o], d[o+1], 9, -10, L_COIL, ((live ? .35 * wx.current(d[o+7] * .6180339 % 1) : .35) + d[o+5] * 3) * (1 - day * .7)); else if (k === 11) { const q = lampAt(d[o+7]) * power; if (q > .05) { add(d[o], d[o+1], 47, d[o+3], L_LAMP, q, 7.2); shaft(d[o], d[o+1], d[o+3], q * dark * (1 + .55 * (wx.mist + wx.rain * .6) + .35 * foggy) * clamp(cam.d / 45, .55, 1) * manHaze(d[o], d[o+1]), foggy); } } if (k === 12 && d[o+5] > 0 && inView(d[o], d[o+1], 18)) flameJet(d[o], d[o+1], d[o+3], reach(12, levels[i]), Math.min(1, d[o+5] * 9), d[o+7]); else if (k === 18) frostJet(d, o, reach(18, levels[i]), add); else if (k > 19) armsGlow(d, o, k, add, F); }
  if (blk > .2 && wx.torchN) for (let i = 0; i < wx.torchN && i < 30; i++) add(wx.torches[i*2], wx.torches[i*2+1], 10, -10, L_TORCH, blk * (.62 + .07 * Math.sin(time * 13 + i * 4) + .05 * Math.sin(time * 29 + i)));
  airGlow(add); const [p, l] = pack(4); for (let i = 0; i < p; i++) { const o = i * 6; add(l[o], l[o+1], l[o+2], -10, TINT[l[o+5]], l[o+3] * lift * clamp(l[o+4] * 5, 0, 1) ** 1.5, l[o+2] > 17 && l[o+5] === 0 ? 3.4 : 0); }
  // Guns light their own ground; arcs light the crowd they run through.
  const [q, t] = tracers = pack(3); for (let i = 0; i < q; i++) { const o = i * 8, k = t[o+7], life = t[o+6]; if (k === 0 && life > .035) add(t[o], t[o+2], 9 + 3.5 * blk, -10, L_SHOT, .8 - .22 * blk); else if (k === 1) add((t[o] + t[o+3]) / 2, (t[o+2] + t[o+5]) / 2, 24, -10, L_RAIL, life * 5); else if (k === 2) add(t[o+3], t[o+5], 7.5, -10, L_ARC, life * 5.5 * lift * (.7 + .3 * Math.sin(time * 90 + i))); else if (k === 4) rocketAt(t, o, add); else if (k > 4) armsLight(t, o, k, life, add); }
  // The alarm is a red lamp turning on the command post, not a red screen.
  if (F.red > .02) { const a = time * 3.4; for (const s of [0, Math.PI]) add(128, 128, 46, Math.atan2(Math.sin(a + s), Math.cos(a + s)), [2.6,.22,.12], F.red * dark * .62); add(128, 128, 30, -10, [2.4,.20,.10], F.red * (.25 + .75 * dark) * .26); }
  R.glow(add);
  F.lights = lights; F.nLights = n;
}
function ribbons(F) {
  const [n, d] = tracers, z = clamp(cam.d / 60, .6, 2.2);
  for (let i = 0; i < n; i++) { const o = i * 8, a = put3(rA, d[o], d[o+1], d[o+2]), b = put3(rB, d[o+3], d[o+4], d[o+5]), t = d[o+6], k = d[o+7], len = Math.hypot(b[0]-a[0], b[2]-a[2]) || 1, lite = R.lite; if (!inView((a[0]+b[0])/2, (a[2]+b[2])/2, len / 2 + 2)) { continue; } const ux = (b[0]-a[0]) / len, uz = (b[2]-a[2]) / len;
    if (k === 0) { const f = clamp(t / .07, 0, 1), q = 1 - f; for (let j = 0, u = Math.min(1, .42 + q * .7); j < 2 && u > .1; j++, u -= .48) { const v = Math.max(0, u - .42); for (let c = 0; c < 3; c++) { sA[c] = a[c] + (b[c] - a[c]) * v; sB[c] = a[c] + (b[c] - a[c]) * u; } R.ribbon(sA, sB, .008 * z, .098 * z, TR0, TR1, 0); } if (t > .042) { R.burst(a[0] + ux * .1, a[1], a[2] + uz * .1, (1.25 + Math.random() * .6) * (.6 + .4 * z), 14 + ((Math.atan2(uz, ux) / 6.2832 + 1) % 1) * .999); R.burst(a[0] + ux * .3, a[1], a[2] + uz * .3, .55 * (.6 + .4 * z)); } else if (i % 3 === 0) R.burst(b[0], b[1] + .2, b[2], .38 * z); if (t > .045 && !lite) R.ribbon(a, put3(rC, a[0] + ux * 5, a[1] - .4, a[2] + uz * 5), .10 * z, .16 * z, SM0, NIL, 1);
      if (t > .042) { const s = (.45 + Math.random() * .4) * (.6 + .4 * z), q = put3(rC, a[0] + ux * s, a[1], a[2] + uz * s); R.ribbon(a, q, .20 * z, .05 * z, MZ0, MZ1, 0); if (!lite) R.ribbon(put3(rD, a[0] - ux * .15, a[1], a[2] - uz * .15), q, .42 * z, .30 * z, GL0, GL1, 1); if (i % (lite ? 8 : 4) === 0) R.ribbon(b, put3(rC, b[0] + (Math.random() - .5) * 1.6, .5 + Math.random() * 1.8, b[2] + (Math.random() - .5) * 1.6), .05 * z, .01, SP0, SP1, 0); } }
    else if (k === 1) { const f = t / .16; R.ribbon(a, b, .26 * f * z, .34 * f * z, [2.6*f,4*f,5.4*f,0], [.8*f,1.7*f,2.8*f,0], 0); if (t > .12 && !trails.some(q => q.t < .12 && q.a[0] === a[0] && q.a[2] === a[2])) { if (trails.length > 23) trails.shift(); trails.push({ a: [...a], b: [...b], t: 0, s: i }); } R.ribbon(a, [a[0] + ux * 3.4, a[1], a[2] + uz * 3.4], .9 * f * z, .05, [3,5,7,0], [.2,.6,1.2,0], 0); }
    else if (k === 4) rocketTrail(a, b, t, z);
    else if (k > 4) armsTracer(a, b, t, k, z, ux, uz, i);
    // An arc of the coil: a jagged wire with stray strands (drawn by the line shader), side branches that feel for the ground, and a flash where it bites.
    else if (k === 2) { const f = clamp(t / .13, 0, 1) * (.72 + .28 * Math.random()), sd = (Math.floor(time * 24) * 7.13 + i * 3.7) % 61, l3 = Math.hypot(len, b[1] - a[1]), w = (1.1 + Math.min(l3, 14) * .05) * (.5 + .5 * z); zA[0] = zB[0] = sd; zA[1] = zB[1] = f; zA[2] = zB[2] = l3; zA[3] = 0; zB[3] = 1; R.ribbon(a, b, w, w, zA, zB, 4); R.burst(b[0], b[1], b[2], (.7 + .5 * Math.random()) * (.6 + .4 * z) * f, 11.3);
      for (let j = 0, m = lite ? 1 + (i & 1) : 3; j < m; j++) { const h = Weather.hash(sd + j * 5.1), h2 = Weather.hash(sd + j * 9.7 + 2), u = .2 + .75 * h; for (let c = 0; c < 3; c++) sA[c] = a[c] + (b[c] - a[c]) * u; const g = h2 * 6.283, r = 1.6 + 2.6 * h; sB[0] = sA[0] + Math.cos(g) * r; sB[1] = Math.max(.1, sA[1] - 1.2 - h2); sB[2] = sA[2] + Math.sin(g) * r; zA[0] = zB[0] = sd + j * 11 + 5; zA[1] = f * .62; zB[1] = f * .12; zA[2] = zB[2] = r + 1; R.ribbon(sA, sB, w * .55, w * .35, zA, zB, 4); } } }
  // A rail shot leaves a line of torn air: hot at first, soon only shreds of pale vapour that spread and drift.
  for (let i = trails.length - 1; i >= 0; i--) { const q = trails[i], u = q.t / .75, f = (1 - u) ** 2.2; q.t += F.dt; if (u >= 1) { trails.splice(i, 1); continue; } const m = R.lite ? 5 : 11, up = q.t * 1.1; if (u < .3) { const h = 1 - u / .3; R.ribbon(q.a, q.b, .07 * z, .05 * z, [.8*h,1.2*h,1.6*h,0], [.3*h,.5*h,.8*h,0], 0); }
    for (let j = 0; j < m; j++) { const h = Weather.hash(q.s * 7 + j * 3.3), v0 = (j + h * .5) / m, v1 = Math.min(1, v0 + (.35 + .5 * h) / m), g = f * (.35 + .65 * h), e = (h - .5) * u * 1.6; for (let c = 0; c < 3; c++) { const d = q.b[c] - q.a[c]; sA[c] = q.a[c] + d * v0 + (c === 1 ? up : e); sB[c] = q.a[c] + d * v1 + (c === 1 ? up : e * .4); } qA[0] = .085 * g; qA[1] = .115 * g; qA[2] = .15 * g; qA[3] = .07 * g; R.ribbon(sA, sB, (.16 + u * .7 * h) * z, (.12 + u * .5) * z, qA, qA, 1); qA[3] = 0; } }
  // Claws strike sparks from steel walls.
  if (F.dt && cam.d < 120) { const [m, w] = bd; for (let i = 0; i < m; i++) { const o = i * 8; if (w[o+2] !== 9 || !(w[o+6] > 0) || Math.random() > (R.lite ? .07 : .16) || !inView(w[o], w[o+1], 3)) continue; const l = Math.hypot(w[o]-128, w[o+1]-128) || 1, ox = (w[o]-128) / l, oz = (w[o+1]-128) / l, e = Math.random() - .5, x = w[o] + ox * 1.15 - oz * e * 1.8, y = .7 + Math.random() * 1.8, y2 = w[o+1] + oz * 1.15 + ox * e * 1.8; put3(rA, x, y, y2); for (let j = 0; j < 4; j++) R.ribbon(rA, put3(rB, x + (ox + Math.random() - .5) * 1.2, y + Math.random() * 1.1 - .3, y2 + (oz + Math.random() - .5) * 1.2), .045 * z, .01, SH1, CL1, 0); } }
  const [m, h] = pack(11); for (let i = 0; i < m; i++) { const o = i * 7, t = h[o+4], k = h[o+5]; if (k === 1 || k === 2 || k > 3 || t > .75) continue; const y = t * (k === 3 ? 120 : 75), big = k === 3 ? 3.4 : 1; R.ribbon(put3(rA, h[o] + t * 9, y + 5 * big, h[o+1] + t * 6), put3(rB, h[o] + t * 7, y, h[o+1] + t * 5), .02, .22 * big * z, NIL, SH1, 0); }
  const [bn, b] = bd; if (playing && cam.d < 115 && !ManLook.on) for (let i = 0; i < bn; i++) { const o = i * 8, hp = b[o+4]; if (hp > .95 || (b[o+2] > 7 && b[o+2] < 10 && hp > .6)) continue; const k = KIND[b[o+2]], y = b[o+2] === 0 ? 8 : b[o+2] === 11 || b[o+2] === 20 ? 8 : b[o+2] === 26 ? 6.8 : k.size > 1 ? 4.6 : 3.8, w = Math.min(1.3, k.size * .55), r = R.cam.R, c = HPC[hp > .5 ? 0 : hp > .25 ? 1 : 2], e = w * 2 * Math.max(.03, hp); if (!inView(b[o], b[o+1], 12)) continue; put3(rA, b[o] - r[0]*w, y - r[1]*w, b[o+1] - r[2]*w); R.ribbon(rA, put3(rB, rA[0] + r[0]*w*2, rA[1] + r[1]*w*2, rA[2] + r[2]*w*2), .11, .11, HPB, HPB, 2); R.ribbon(rA, put3(rB, rA[0] + r[0]*e, rA[1] + r[1]*e, rA[2] + r[2]*e), .065, .065, c, c, 2); }
}
function overlays(F) {
  F.rings = []; F.ghosts = []; F.grid = build >= 0 && ghost ? ghost : null; if (!playing) return;
  if (build >= 0 && ghost) { const [x, z] = snap(build, ...ghost), r = cmd(5, build, x, z), i = KIND[build], ok = !r && S[0] >= i.sup && S[1] >= i.scrap; if (isTrap(build)) F.rings.push({ x: 128, z: 128, r: 96, c: r === 3 ? [1.5,.3,.2,1] : [.95,.80,.45,.8] }); F.ghosts.push({ k: build, x, z, yaw: build === 17 ? Math.atan2(z - 128, x - 128) + Math.PI / 2 : 0, c: ok ? [.6,1.5,.8,.75] : [1.8,.35,.25,.75] }); if (i.range) F.rings.push({ x, z, r: reach(build), c: [.95,.80,.45,.75] }); }
  if (picked && KIND[picked.k].range) F.rings.push({ x: picked.x, z: picked.z, r: reach(picked.k, picked.lv), c: [.95,.80,.45,.75] });
  if (strike >= 0 && aim) { const c = [1.25,.24,.14,.9]; if (strike === 5) F.rings.push({ x: aim.x, z: aim.z, r: 45, c: [1.3,.75,.25,.6] }); if (sLine(strike)) { let dx = aim.x - aim.sx, dz = aim.z - aim.sz, l = Math.hypot(dx, dz); if (l < 5) { [dx, dz] = right(); l = 1; } aimDir = [dx / l, dz / l]; const mx2 = l > 1 ? (aim.x+aim.sx)/2 : aim.x, mz = l > 1 ? (aim.z+aim.sz)/2 : aim.z; for (let i = 0; i < 7; i++) { const o = (i - 3) * 10.4; F.rings.push({ x: mx2 + dx/l*o, z: mz + dz/l*o, r: 8, c, fill: 1 }); } } else F.rings.push({ x: aim.x, z: aim.z, r: STRIKES[strike][1], c, fill: 1 }); }
  // A crate on the ground: its ring, filled from the middle as it is won.
  if (S[140]) { F.rings.push({ x: S[140], z: S[141], r: 9, c: [1.5, .42, .16, .55 + .2 * Math.sin(time * 4)] }); if (S[143] > .02) F.rings.push({ x: S[140], z: S[141], r: 9 * Math.sqrt(Math.min(1, S[143])), c: [.95, .80, .45, .7], fill: 1 }); }
  const [m, h] = pack(11); for (let i = 0; i < m; i++) { const o = i * 7; if (h[o+5] === 3) F.rings.push({ x: h[o], z: h[o+1], r: h[o+2], c: [1.2,.26,.12,.7], fill: 1 }); }
}
// The title is a battle with its own director: now and then a real strike falls on the crowd that the camera looks at.
let showT = 4, showN = 0;
function showTime() { if (time < showT) return; showT = time + 7; const x = cam.x - 128, z = cam.z - 128, l = Math.hypot(x, z) || 1, r = 84 + 8 * Math.random(), a = Math.atan2(z, x) + (Math.random() - .5) * .3, k = [2, 0, 1, 2, 3][showN++ % 5]; const px = 128 + Math.cos(a) * r, pz = 128 + Math.sin(a) * r; if (!cmd(2, k, px, pz, -z / l, x / l) && k === 2) jet = { x: px, z: pz, t: 0, dx: -z / l, dz: x / l }; }
let prev = performance.now(), screenT = 16.7, askedT = prev, restT = 0, things = new Float32Array(SIZE[5]), ranks = new Float32Array(SIZE[15]);
// Behind an open sheet little of the field shows: it is drawn 15 times a second while the game stands still and 30 times otherwise, so that the phone cools.
const idle = () => playing && !paused && !ended ? 0 : document.querySelector('.sheet:not([hidden])') ? paused ? .064 : .031 : 0;
function loop(now) {
  requestAnimationFrame(loop); const gap = now - prev; screenT += (clamp(now - askedT, 1, 40) - screenT) * .05; askedT = now; if (gap >= 0 && gap < 10.5 && screenT < 12.5) return; // Screens of 120 and more: every second picture, which is a steady 60. A late picture on a slower screen is not skipped.
  const raw = gap / 1000; prev = now; if (document.hidden || gone || R.gl.isContextLost()) return; let dt = Math.max(0, Math.min(.1, raw));
  try {
    gamepad(dt); const wait = idle(); if (wait && !sized) { restT += dt; if (restT < wait) return; dt = Math.min(.1, restT); } restT = 0; time += dt;
    if (sized || frames % 60 === 0) measure(); const w = Math.max(2, Math.round(vw * scale)), h = Math.max(2, Math.round(vh * scale)); const o = scale < least() - .01 ? scale : most(); R.size(w, h, Math.max(2, Math.round(vw * o)), Math.max(2, Math.round(vh * o)));
    if (playing && !paused) { const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), kx = (held.has('d') || held.has('arrowright')) - (held.has('a') || held.has('arrowleft')), kz = (held.has('s') || held.has('arrowdown')) - (held.has('w') || held.has('arrowup')); cam.x += (kx * c + kz * s) * cam.d * dt; cam.z += (-kx * s + kz * c) * cam.d * dt; cam.yaw += (held.has('q') - held.has('e')) * dt * 1.6; if (!drag) { cam.x += cam.vx * dt; cam.z += cam.vz * dt; const f = Math.exp(-dt * 4.4); cam.vx *= f; cam.vz *= f; } bound(); camStep(dt); }
    if (cine) { cine.t += dt; if (cine.out) cine.k -= dt * 4; if (cine.t > 3.4 || cine.k <= 0) cine = null; }
    manStep(paused ? 0 : dt);
    // Title: along the inside of the wall at head height of the towers, looking out at what is coming.
    if (!playing) { showTime(); const a = 2.2 + time * .022, up = vw < vh; cam.d = (up ? 66 : 47) + Math.sin(time * .11) * 5; cam.yaw = Math.atan2(-Math.cos(a), -Math.sin(a)) + (up ? 0 : .42) + Math.sin(time * .07) * .12; const r = up ? 60 : 63, s = up ? 0 : -9; cam.x = 128 + Math.cos(a) * r + Math.cos(cam.yaw) * s; cam.z = 128 + Math.sin(a) * r - Math.sin(cam.yaw) * s; }
    if (!paused) { acc += dt * (playing ? speed : 1); let n = Math.min(speed > 1 ? 5 : 3, Math.floor(acc / DT)); acc = Math.min(acc - n * DT, DT); if (n) X.fl_step(H, n); }
    stats(); events(); { const q = shakeStep(paused ? 0 : dt); look(q[0], q[1]); }
    const v = mem(view, 17); v.set(R.cam.pl); v[16] = paused ? 0 : clamp(acc / DT, 0, 1);
    { const [n, d] = pack(5); for (let i = n * 8; i--;) things[i] = d[i]; bd[0] = n; bd[1] = things; ManLook.veil(n, things, dt); const l = pack(15)[1]; for (let i = n; i--;) ranks[i] = l[i]; levels = ranks; } R.buildings(bd[1], bd[0], levels); let sh = S[18] !== bver; if (S[19] !== pver) { const [n, d] = pack(6); R.props(d, n); pver = S[19]; sh = true; } if (sh) { R.shadows(); bver = S[18]; }
    if (playing && !paused && !ended) gunfire();
    const [ns, sp] = pack(9); if (ns || time - lastSplat > 9) { const f = time - lastSplat > 9; if (f) lastSplat = time; R.splats(sp, ns, f ? 1 : 0); }
    if (!paused) day = clamp(day + (S[9] ? -dt : dt) / 6.5 * (playing ? Math.min(speed, 2) : 1), 0, 1); let hot = 0; for (let i = 0; i < 8; i++) hot = Math.max(hot, S[59+i]); red += ((playing && !ended ? hot && S[20] < .6 ? .35 + clamp((.6 - S[20]) / .45, 0, 1) * .65 : 0 : 0) - red) * Math.min(1, dt * 2);
    const F = { time, day: day * day * (3 - 2 * day), red: red * (.72 + .28 * Math.sin(time * 4)), at: [cam.x, cam.z], S, dt: paused ? 0 : dt * (playing ? speed : 1), playing }; gather(F); ribbons(F); overlays(F);
    if (jet) { jet.t += dt; const u = (jet.t - 1.9) * 95; F.jet = [jet.x + jet.dx * u, 26, jet.z + jet.dz * u, Math.atan2(jet.dz, jet.dx)]; if (jet.t > 4.4) jet = null; }
    [F.nZ, F.horde] = pack(0); [F.nC, F.corpses] = pack(1); [F.nQ, F.puffs] = pack(2); [F.nTraps, F.traps] = pack(14); F.nLevels = bd[0]; F.levels = levels; [F.nZones, F.zones] = pack(16); [F.nSpits, F.spits] = pack(17); [F.nAir, F.air] = pack(18); F.lead = v[16] * DT; if (playing) tell('over', F); ManLook.frame(); R.frame(F);
    // Panels, parts and map each get a frame of their own.
    if (playing) { const beat = frames % 6; if (beat === 0) hud(); else if (beat === 2) tell('hud'); else if (beat === 4 && time - mapT > .15 || mapT > time) { drawMap(); mapT = time; } drawMarks(); if (frames % 10 === 0 && !paused) { let hits = 0, steel = 0; for (let i = 0; i < bd[0]; i++) { const o = i * 8; if (bd[1][o+6] > 0 && Math.hypot(bd[1][o] - cam.x, bd[1][o+1] - cam.z) < cam.d * .7) { hits++; if (bd[1][o+2] === 9) steel++; } } if (!ended) Sound.mood({ steel: hits ? steel / hits : 0, wall: clamp(hits / 9, 0, 1) * clamp(75 / cam.d, .35, 1), crowd: clamp(Math.sqrt(F.nZ / 2600), 0, 1) * clamp(80 / cam.d, .4, 1), near: F.nZ, brutes: S[8] > 3, night: !!S[9], zoom: cam.d, S }); } }
    frames++; if (!wait && raw < .2 && scale >= least() - .01) pace(Math.min(raw, .05));
  } catch (e) { crash(e); }
}
// Trade detail for frame rate when the phone cannot keep up, judged by the mean of the last three quarters of a second, or sooner when it is bad.
// First the horde gets plainer models, then the world fewer pixels, in two steps because a screen that waits for its beat gains nothing from half a cut. A cut that does not speed things up is taken back: then something else holds the
// frame rate, such as a phone's power saving. A step up that had to be undone is not tried again for a while, twice as long each time. The bigger a cut, the more it has to gain.
let sumT = 0, sumN = 0, calm = 0, roof = null, roofTill = 0, roofFor = 20, rose = null, stuck = 0, stuckFor = 20;
function pace(raw) {
  sumT += raw; sumN++; const m = sumT / sumN; if (sumN < (m > 1 / 34 ? 24 : 45)) return; slow = m; sumT = sumN = 0;
  if (trial && trial.up) { if (m > trial.slow * 1.06) { scale = trial.scale; stuckFor = Math.min(300, stuckFor * 2); } else stuckFor = 20; trial = null; return; }
  if (trial) { if (m > trial.slow * [.94, .90, .85][trial.step]) { if (trial.step < 2 && scale > least()) { scale = trial.step++ ? least() : Math.max(least(), scale * .8); return; } scale = trial.scale; R.detail = trial.detail; holdOff = misses = Math.min(240, misses * 2 + 28); } else misses = 0; trial = null; return; }
  if (holdOff > 0) { holdOff--; return; }
  if (m > 1 / 51) {
    calm = 0; if (rose && time - rose.t < 12) { roof = rose; roofTill = time + roofFor; roofFor = Math.min(300, roofFor * 2); scale = rose.scale; R.detail = rose.detail; rose = null; return; } rose = null;
    if (R.detail < 2) { trial = { slow: m, scale, detail: R.detail, step: 0 }; R.detail++; } else if (scale > least()) { trial = { slow: m, scale, detail: R.detail, step: 1 }; scale = Math.max(least(), scale * (m > 1 / 34 ? .78 : .86)); }
    else if (++stuck > stuckFor && most() > scale) { stuck = 0; trial = { slow: m, scale, up: true }; scale = most(); } // Still slow with the fewest pixels: if the full picture is no slower, the pixels were never the trouble.
  } else if (m < 1 / 57 && ++calm > 2) {
    calm = 0; if (roof && time < roofTill) return; roof = null; const was = { scale, detail: R.detail, t: time };
    if (scale < most()) { scale = Math.min(scale * 1.08, most()); rose = was; } else if (R.detail > 0) { R.detail--; rose = was; }
  }
}
let lock = null; const awake = async () => { try { if (playing && !document.hidden && !lock) { lock = await navigator.wakeLock?.request('screen') || null; lock?.addEventListener('release', () => { lock = null; }); } else if (!playing && lock) { await lock.release(); lock = null; } } catch {} }; setInterval(awake, 5000);
addEventListener('visibilitychange', () => { if (document.hidden && playing && !paused && !ended) menu(); Sound.sleep(document.hidden); });
for (const e of ['pointerdown', 'pointerup', 'keydown']) document.addEventListener(e, () => Sound.start(), { capture: true });
setTimeout(() => { try { gone || sessionStorage.removeItem('fl-gl'); } catch {} }, 15000);
