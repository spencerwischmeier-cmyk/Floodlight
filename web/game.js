// The page around the Blood module: input, HUD, camera and the frame loop.
{
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const DT = 1 / 30, NAMES = ['Command post','Tents','Cabins','Depot','Scrapyard','Repair bay','Generator','Fuel plant','Container wall','Steel wall','Gun nest','Floodlight','Flamethrower','Mortar pit','Tesla coil','Rail cannon'];
const BLURB = ['Lose this and it is over.','Room for 6 crew.','Room for 18 crew.','Brings in supplies.','Brings in scrap.','Mends everything within 26 m, even at night.','Makes 8 power. Burns when it falls.','Makes 32 power. Explodes when it falls.','Drag to lay a line.','Drag to lay a line, or over container walls to upgrade them.','Fast, cheap, reliable.','Anything in its light takes 30% more damage.','Short cone of fire. Keep it on the wall.','Long range splash. Cannot hit close up.','Chains through packed crowds and stuns them.','Punches a line through everything.'];
const TABS = [['Homes',[1,2]],['Works',[3,4,5]],['Power',[6,7]],['Walls',[8,9,11]],['Guns',[10,12,13,14,15]]];
const STRIKES = [['Mortar',6.5+4.5,'<path d="M12 3c3 3 4 6 4 9v4H8v-4c0-3 1-6 4-9zM8 16l-3 4h14l-3-4"/>'],['Cluster',16,'<circle cx="7" cy="8" r="2.6"/><circle cx="16" cy="7" r="2.6"/><circle cx="12" cy="13" r="2.6"/><circle cx="6" cy="18" r="2.6"/><circle cx="18" cy="17" r="2.6"/>'],['Airstrike',9,'<path d="M12 2l2 8 8 5v2l-8-2-1 5 3 2H8l3-2-1-5-8 2v-2l8-5z"/>'],['Hellfire',25,'<path d="M20 4c-6 0-11 4-13 9l4 4c5-2 9-7 9-13zM7 13l-4 1 3-5 4-1M11 17l-1 4 5-3 1-4M5 19l-2 2"/>']];
const UPS = [['Heavy rounds','Turrets hit 20% harder'],['Faster feeds','Turrets fire 12% faster'],['Long sights','Turrets reach 10% farther'],['Armour plate','Walls get 40% tougher'],['Supply lines','30% more supplies and scrap'],['Direct line','Strikes hit harder, ready sooner']];
const SIDES = ['East','South-east','South','South-west','West','North-west','North','North-east'];
const WHY = { 1:'Not enough supplies', 2:'Something is in the way', 3:'Too far from the command post', 4:'The horde is standing there', 5:'Not ready yet', 6:'Not enough scrap', 7:'Not enough crew. Build homes.', 8:'Not enough power. Build a generator.' };
const fmt = n => Math.floor(n).toLocaleString('en-US'), clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const store = { get(k) { try { return JSON.parse(localStorage.getItem('floodlight-' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('floodlight-' + k, JSON.stringify(v)); } catch {} } };

// ── The Blood module ────────────────────────────────────────────────────────
const CAP = matchMedia('(pointer:coarse)').matches ? 26000 : 40000, SIZE = [CAP * 6, 30000, 42000, 4000, 600, 11200, 3600, 80, 1024, 6000, 12000, 2800, 112, 4096];
let X, H, ptr, view;
const fail = t => { $('#fail').hidden = false; $('#fail p').textContent = t; throw new Error(t); };
let mod; try { mod = new WebAssembly.Module(Uint8Array.from(atob(SIM_WASM), c => c.charCodeAt(0))); } catch (e) { fail('This browser blocked WebAssembly, which runs the simulation. Try a current Safari or Chrome.'); }
function boot() { X = new WebAssembly.Instance(mod, {}).exports; X.__wasm_call_ctors?.(); H = X.fl_open(CAP); view = X.blood_alloc(68, 16) >>> 0; ptr = SIZE.map(n => X.blood_alloc(n * 4, 16) >>> 0); }
const mem = (p, n) => new Float32Array(X.memory.buffer, p, n);
const pack = w => { const n = X.fl_pack(H, w, view, 17, ptr[w], SIZE[w]); return [n, mem(ptr[w], SIZE[w])]; };
const cmd = (op, k = 0, x = 0, z = 0, dx = 0, dz = 0) => X.fl_cmd(H, op, k, x, z, dx, dz);
boot();
mem(view, 17).fill(0);
const KIND = (() => { const [, d] = pack(12); return NAMES.map((n, k) => { const [size, hp, sup, scrap, crew, power, range] = d.slice(k * 7, k * 7 + 7); return { size, hp, sup, scrap, crew, power, range }; }); })();

// ── Renderer ────────────────────────────────────────────────────────────────
// Graphics setting: auto picks by device, high forces the full shaders, low the phone shaders at a lower resolution.
const GFX = ['auto', 'high', 'low']; let gfx = store.get('graphics'); if (!GFX.includes(gfx)) gfx = 'auto';
const plain = () => gfx === 'auto' ? undefined : gfx === 'low', dpr = () => devicePixelRatio || 1, most = () => gfx === 'low' ? Math.min(dpr(), 1) : Math.min(dpr(), 2), least = () => gfx === 'low' ? .55 : .7;
let swap = false; // A chosen change of graphics goes through the same rebuild as a lost context.
function graphics() { gfx = GFX[(GFX.indexOf(gfx) + 1) % 3]; store.set('graphics', gfx); scale = most(); slow = 0; const x = R.gl.getExtension('WEBGL_lose_context'), was = R.lite, want = plain() ?? (matchMedia('(pointer:coarse)').matches || /[?&]lite\b/.test(location.search)); if (was === want || !x || gone) return; swap = true; x.loseContext(); setTimeout(() => x.restoreContext(), 60); }
const canvas = $('#view'); let R, gone = false, goneT;
// The browser may take the graphics context away (memory, a driver reset). Wait for it, then build everything again; if it stays away, reload from the dawn save.
const again = () => { let n = 9; try { n = +sessionStorage.getItem('fl-gl') || 0; sessionStorage.setItem('fl-gl', n + 1); } catch {} if (n < 2) location.reload(); else { $('#fail').hidden = false; $('#fail p').textContent = 'The graphics stopped and did not come back. Close other tabs or restart the browser. Your last dawn save is safe.'; } };
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); gone = true; clearTimeout(goneT); goneT = setTimeout(again, 6000); if (window.__game && !swap) { Sound.hush(); toast('Restarting graphics', false, 8); } });
canvas.addEventListener('webglcontextrestored', () => { clearTimeout(goneT); try { R = Renderer(canvas, plain()); icons = R.icons(); bver = pver = -1; prev = performance.now(); gone = false; drawItems(); if (!swap) toast('Graphics are back', false, 1.5); swap = false; } catch (e) { console.error(e); again(); } });
try { R = Renderer(canvas, plain()); } catch (e) { console.error(e); const g = canvas.getContext('webgl2'); if (g && g.isContextLost()) { setTimeout(again, 800); throw e; } }
if (!R) fail('This browser could not start WebGL 2, which the game needs. Try a current Safari or Chrome.');
let icons = R.icons();

let vw = innerWidth, vh = innerHeight; const measure = () => { vw = canvas.clientWidth || innerWidth; vh = canvas.clientHeight || innerHeight; };
let S = [], playing = false, paused = false, speed = 1, acc = 0, time = 0, day = 0, shake = 0, red = 0, bver = -1, pver = -1, lost = false, ended = false;
let tab = 4, build = -1, strike = -1, picked = null, ghost = null, aim = null, jet = null, pad = false, bd = [0, new Float32Array(0)], best = store.get('best') || {}, saved = store.get('save');
const cam = { x: 128, z: 128, d: 74, yaw: .5, vx: 0, vz: 0 };
// At nightfall and at dawn the view lifts for a moment and settles again. It only adds to the player's own camera, and any input ends it.
let cine = null; const still = matchMedia('(prefers-reduced-motion:reduce)').matches, glance = up => { if (playing && !S[16] && !still && !pts.size && build < 0 && strike < 0) cine = { t: 0, k: 1, up }; }, cut = () => { if (cine) cine.out = true; };
const lift = () => { if (!cine) return 0; const u = cine.t / 3.4; return Math.sin(Math.PI * clamp(u < .4 ? u / .8 : .5 + (u - .4) / 1.2, 0, 1)) ** 2 * cine.k; };
const pitch = () => (playing ? .74 + clamp((cam.d - 24) / 140, 0, 1) * .34 : vw < vh ? .60 : .47) - lift() * .20;

function begin(mode, data) {
  try { if (data) { const p = X.blood_alloc(data.length * 4, 16) >>> 0; mem(p, data.length).set(data); const r = X.fl_load(H, p, data.length); X.blood_free(p, data.length * 4); if (r) { store.set('save', null); saved = null; return title('That save could not be read, so it was cleared.'); } } else X.fl_new(H, mode, (Math.random() * 2 ** 31) | 0); } catch (e) { return crash(e); }
  R.splats(null, 0, -1); R.reset(); bver = pver = -1; S = [...pack(7)[1]]; day = S[9] || S[16] ? 0 : 1; cine = null; trails.length = 0; acc = 0; ended = false; jet = null; red = 0; choose(-1); aimAt(-1); info(null);
}
function title(msg) {
  playing = false; paused = false; Sound.hush(); Sound.dim(false); Sound.scene('title'); $('#hud').hidden = true; $('#title').hidden = false; $('#pause').hidden = $('#lab').hidden = true; $('#marks').replaceChildren(); begin(1); cam.d = 74; cam.x = cam.z = 128;
  $('#menu').innerHTML = (saved ? `<button class="main" data-g="load">Continue<small>Dawn before night ${saved[1]}</small></button>` : '') + `<button class="${saved ? '' : 'main'}" data-g="0">Ten nights<small>${best.night ? `Best: night ${best.night}` : 'Start with a small post and build it up'}</small></button><button data-g="1">Siege<small>${best.siege ? `Best: ${clock(best.siege)} held, ${fmt(best.kills)} killed` : 'A finished fortress. The horde never stops.'}</small></button>`;
  window.dispatchEvent(new Event('floodlight:title')); focusFirst('#menu'); if (msg) toast(msg, true);
}
function play(mode, data) { Sound.start(); begin(mode, data); playing = true; paused = false; setSpeed(1); $('#title').hidden = true; $('#hud').hidden = false; $('#pause').hidden = true; cam.x = 128; cam.z = 128; cam.d = mode === 1 ? 96 : 66; cam.yaw = 0; if (mode === 1) { const a = S[52]; cam.d = 84; cam.x = 128 + Math.cos(a) * 60; cam.z = 128 + Math.sin(a) * 60; cam.yaw = Math.atan2(-Math.cos(a), -Math.sin(a)); }
  Sound.dim(false); Sound.scene(mode === 1 ? 'siege' : data ? 'resume' : 'intro');
  if (mode === 0 && !data) { const a = S[52]; toast(`First attack comes from the ${SIDES[side(a)].toLowerCase()}. Put guns behind that wall.`, false, 6); } }
const side = a => Math.floor((((a / 6.28318 + 1.0625) % 1) + 1) % 1 * 8) % 8;
function crash(e) { console.error(e); boot(); title('The simulation stopped unexpectedly. Your last dawn save is safe.'); }

// ── HUD ─────────────────────────────────────────────────────────────────────
let toastT;
function toast(t, bad, secs = 2.6) { const e = $('#toast'); e.textContent = t; e.className = 'panel show' + (bad ? ' bad' : '') + (playing ? '' : ' mid'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), secs * 1000); }
$('#tabs').innerHTML = TABS.map((t, i) => `<button data-t="${i}">${t[0]}</button>`).join('');
$('#strikes').innerHTML = STRIKES.map((s, i) => `<button class="panel" data-k="${i}"><svg viewBox="0 0 24 24">${s[2]}</svg><span>${s[0]}</span><i hidden></i></button>`).join('');
function drawItems() {
  $$('#tabs button').forEach((b, i) => b.classList.toggle('on', i === tab));
  const box = $('#items'); box.replaceChildren(...TABS[tab][1].map(k => { const b = document.createElement('button'), i = KIND[k]; b.dataset.b = k; const c = document.createElement('canvas'); c.width = c.height = 288; c.getContext('2d').drawImage(icons[k], 0, 0); b.append(c); b.insertAdjacentHTML('beforeend', `<span>${NAMES[k]}</span><em><i data-c="0" data-v="${i.sup}" style="font-style:normal">${i.sup}</i>${i.scrap ? `<i data-c="1" data-v="${i.scrap}" style="font-style:normal">${i.scrap} scr</i>` : ''}</em>`); b.classList.toggle('on', k === build); return b; }));
}
function choose(k) { build = k; if (k >= 0) { aimAt(-1); picked = null; const i = KIND[k], use = [i.crew < 0 && `${-i.crew} crew`, i.power < 0 && `${-i.power} power`].filter(Boolean).join(', '); info(`<b>${NAMES[k]}</b><small>${BLURB[k]}${use ? ` Needs ${use}.` : ''}</small>`, 'Done'); } else { ghost = null; if (!picked) info(null); } $$('#items button').forEach(b => b.classList.toggle('on', +b.dataset.b === k)); }
function aimAt(k) { if (k >= 0 && S[21 + k] > 0) { toast(`${STRIKES[k][0]} ready in ${Math.ceil(S[21 + k])}s`, true); Sound.play('no'); return; } strike = k; aim = null; if (k >= 0) { build = -1; ghost = null; picked = null; $$('#items .on').forEach(b => b.classList.remove('on')); info(`<b>${STRIKES[k][0]}</b><small>${k === 2 ? 'Drag along the line you want bombed.' : 'Touch the target. Lift to fire.'} Costs ${S[29 + k]}.</small>`, 'Cancel'); } else if (build < 0 && !picked) info(null); $$('#strikes button').forEach((b, i) => b.classList.toggle('on', i === k)); }
function info(html, act) { const e = $('#info'); e.hidden = !html; if (html) { e.querySelector('p').innerHTML = html; $('#act').textContent = act; } }
function pick(x, z) { const [n, d] = bd; let b = null; for (let i = 0; i < n; i++) { const o = i * 8, h = KIND[d[o+2]].size + .1; if (Math.abs(d[o] - x) < h && Math.abs(d[o+1] - z) < h) b = { x: d[o], z: d[o+1], k: d[o+2] }; } picked = b; if (!b) return info(null); showPicked(); }
function showPicked() { const [n, d] = bd, p = picked; for (let i = 0; i < n; i++) { const o = i * 8; if (d[o] === p.x && d[o+1] === p.z && d[o+2] === p.k) { const back = KIND[p.k].sup * d[o+4] * .6; return info(`<b>${NAMES[p.k]}</b> ${Math.ceil(d[o+4] * 100)}%<small>${BLURB[p.k]}</small>`, p.k ? `Sell for ${Math.floor(back)}` : 'Close'); } } picked = null; info(null); }
$('#act').onclick = () => { Sound.play('tap'); if (build >= 0) choose(-1); else if (strike >= 0) aimAt(-1); else if (picked) { if (picked.k) cmd(1, 0, picked.x, picked.z); picked = null; info(null); } };
$('#tabs').onclick = e => { const b = e.target.closest('button'); if (b) { tab = +b.dataset.t; Sound.play('tap'); drawItems(); } };
$('#items').onclick = e => { const b = e.target.closest('button'); if (b) { Sound.play('tap'); choose(+b.dataset.b === build ? -1 : +b.dataset.b); } };
$('#strikes').onclick = e => { const b = e.target.closest('button'); if (b) { Sound.play('tap'); aimAt(+b.dataset.k === strike ? -1 : +b.dataset.k); } };
$('#go').onclick = () => cmd(4);
function setSpeed(s) { speed = s; $$('#speed button').forEach(b => b.classList.toggle('on', +b.dataset.s === s)); }
$('#speed').onclick = e => { const b = e.target.closest('button'); if (b) { setSpeed(+b.dataset.s); Sound.play('tap'); } };
$('#menu').onclick = e => { const b = e.target.closest('button'); if (!b || !b.dataset.g) return; if (b.dataset.g === 'load') play(0, saved); else play(+b.dataset.g); };
$('#bMenu').onclick = () => menu(); $('#bLab').onclick = () => lab(true); $('#labX').onclick = () => lab(false);
function lab(open) { $('#lab').hidden = !open; paused = open; Sound.dim(open); if (open) { drawLab(); focusFirst('#ups'); } }
function drawLab() { $('#ups').innerHTML = UPS.map((u, i) => { const l = S[33 + i], max = l >= 3, poor = max || S[0] < S[39 + i] || S[1] < S[45 + i]; return `<button data-u="${i}" class="${poor ? 'poor' : ''}"><b>${u[0]}</b><small>${u[1]}</small><u>${[0,1,2].map(j => `<i class="${j < l ? 'f' : ''}"></i>`).join('')}</u><small>${max ? 'Complete' : `${S[39 + i]} supplies, ${S[45 + i]} scrap`}</small></button>`; }).join(''); }
$('#ups').onclick = e => { const b = e.target.closest('button'); if (!b) return; const r = cmd(3, +b.dataset.u), at = b.dataset.u; if (r) { toast(S[33 + +at] >= 3 ? 'Already complete' : WHY[r], true); Sound.play('no'); } S = [...pack(7)[1]]; drawLab(); if (pad) select($(`#ups [data-u="${at}"]`)); };
function sheet(h, p, btns) { const e = $('#pause'); e.querySelector('h2').textContent = h; e.querySelector('p').textContent = p; $('#pRow').replaceChildren(...btns.map(([t, f, m]) => { const b = document.createElement('button'); b.className = 'btn' + (m ? ' main' : ''); b.textContent = t; b.onclick = () => { Sound.play('tap'); f(b); }; return b; })); e.hidden = false; focusFirst('#pRow'); }
function menu() { if (!playing || ended) return; if (!$('#pause').hidden) { $('#pause').hidden = true; paused = false; Sound.dim(false); return; } paused = true; Sound.hush(); Sound.dim(true); const lvl = k => `${k[0].toUpperCase()}${k.slice(1)} ${Math.round(Sound.vol[k] * 100)}%`, knob = k => [lvl(k), b => { Sound.level(k); b.textContent = lvl(k); }];
  sheet('Paused', S[16] ? 'Siege runs are not saved.' : 'The game saves itself at every dawn.', [['Resume', () => { $('#pause').hidden = true; paused = false; Sound.dim(false); }, 1], knob('music'), knob('effects'), knob('radio'), [`Graphics ${gfx}`, b => { graphics(); b.textContent = `Graphics ${gfx}`; }], ['Main menu', () => title()]]); }
function finish(won) { ended = true; paused = !won ? false : true; Sound.hush(); Sound.scene(won ? 'won' : 'lost'); const k = fmt(S[14]);
  if (S[16]) { const b = S[17] > (best.siege || 0); if (b) { best.siege = S[17]; best.kills = S[14]; } store.set('best', best); sheet('The fortress fell', `You held for ${clock(S[17])} and put down ${k}.${b ? ' That is your best run.' : ''}`, [['Siege again', () => play(1), 1], ['Main menu', () => title()]]); }
  else if (won) { best.night = 10; store.set('best', best); sheet('Ten nights held', `The horde broke on your walls. ${k} put down. You can keep going for as long as the walls stand.`, [['Keep going', () => { cmd(6); ended = false; paused = false; $('#pause').hidden = true; keep(); }, 1], ['Main menu', () => title()]]); }
  else { best.night = Math.max(best.night || 0, S[8]); store.set('best', best); sheet('The post fell', `Night ${S[8]}, with ${k} put down.`, [...(saved ? [[`Retry from dawn ${saved[1]}`, () => play(0, saved), 1]] : []), ['New game', () => play(0), !saved], ['Main menu', () => title()]]); } }
function keep() { const [n, d] = pack(10); saved = [...d.subarray(0, n)].map(v => Math.round(v * 1000) / 1000); store.set('save', saved); }
self.claude?.hot?.snapshot?.(() => ({ save: saved }));

function hud() {
  const set = (id, a, b, bad) => { const e = $(id); e.children[1].textContent = a; if (b != null) e.children[2].textContent = b; e.classList.toggle('bad', !!bad); };
  const short = v => v >= 10000 && vw < 500 ? `${(v / 1000).toFixed(v < 1e5 ? 1 : 0)}k` : fmt(v); set('#rSup', short(S[0]), `+${S[6].toFixed(1)}/s`); set('#rScr', short(S[1]), `+${S[7].toFixed(1)}/s`); set('#rCrew', `${S[3]}/${S[2]}`, null, S[3] > S[2]); set('#rPow', `${S[5]}/${S[4]}`, null, S[5] > S[4]);
  const p = $('#state p'), night = S[9], n = S[11] + S[12];
  if (S[16]) p.innerHTML = `Siege ${clock(S[17])} <span>${fmt(S[11])} out there, ${fmt(S[14])} down</span>`; else if (night) p.innerHTML = `Night ${S[8]} <span>${fmt(n)} left</span>`; else p.innerHTML = `Day ${S[8]} <span>${fmt(S[13])} due in ${clock(Math.max(0, (S[8] === 1 ? 90 : 60) - S[10]))}</span>`;
  $('#go').hidden = !!night; $('#speed').hidden = !night && !S[16] && vw < 420;
  $$('#strikes button').forEach((b, i) => { const c = S[21 + i], e = b.lastElementChild; e.hidden = c <= 0; if (c > 0) e.textContent = Math.ceil(c); b.classList.toggle('poor', S[0] < S[29 + i]); });
  $$('#items em i').forEach(e => e.classList.toggle('no', S[+e.dataset.c] < +e.dataset.v));
  if (picked) showPicked();
}
// Markers for walls under attack, and for where tonight's horde will come from.
const marks = {}, lastAt = {}; let hudBox = [];
function drawMarks() {
  const want = {};
  if (playing && !ended) { const low = new Array(8).fill(1), [n, d] = bd; for (let i = 0; i < n; i++) { const o = i * 8, b = d[o+2]; if (b > 7 && b < 10 && d[o+6] > 0) { const s = side(Math.atan2(d[o+1]-128, d[o]-128)); low[s] = Math.min(low[s], d[o+4]); } }
    for (let i = 0; i < 8; i++) if (S[59 + i] > 0 && (!S[16] || low[i] < .4)) want['a' + i] = [i / 8 * 6.28318, `${SIDES[i]} wall${low[i] < 1 ? ` ${Math.ceil(low[i] * 100)}%` : ''}`, '!', 0, low[i]]; if (!S[9]) for (let i = 1; i <= S[51]; i++) want['s' + i] = [S[51 + i], `Horde, ${SIDES[side(S[51 + i])].toLowerCase()}`, '<svg viewBox="0 0 24 24"><path d="M20 14A8.5 8.5 0 0110 4a8.500 8.500 0 1010 10z"/></svg>', 1]; }
  // At most three: the worst first, close ones folded into one, all kept clear of the panels.
  const w = vw, h = vh, top = frames % 15 && hudBox.length ? 0 : (hudBox = ['#res', '#bLab', '#bMenu', '#state', '#info', '#map', '#strikes', '#dock', '#toast'].map(q => $(q)).filter(e => !e.hidden && (e.id !== 'toast' || e.classList.contains('show'))).map(e => e.getBoundingClientRect())), shown = [];
  const all = Object.keys(want).map(k => { const [a, , , soon] = want[k]; let r = soon ? 84 : 40, at = null; if (!soon) { const [n, d] = bd; let m = 0, x = 0, z = 0; for (let i = 0; i < n; i++) { const o = i * 8; if (d[o+6] > 0 && side(Math.atan2(d[o+1]-128, d[o]-128)) === +k[1]) { x += d[o]; z += d[o+1]; m++; } } if (m) lastAt[k] = [x / m, z / m]; at = lastAt[k]; }
    at = at || [128 + Math.cos(a) * r, 128 + Math.sin(a) * r]; const [px, py, pw] = R.project(at[0], 3, at[1]); let sx = px, sy = py; if (pw < 0) { sx = -px * 9; sy = -Math.abs(py) * 9 - 1; } sx = clamp((sx * .5 + .5) * w, 46, w - 46); sy = clamp((.5 - sy * .5) * h - 14, 30, h - 44);
    for (let q = 0; q < 2; q++) for (const b of hudBox) if (sx + 42 > b.left && sx - 42 < b.right && sy + 34 > b.top && sy - 16 < b.bottom) sy = b.top + b.bottom < h ? b.bottom + 18 : b.top - 36; return { k, at, sx, sy, soon, n: 1, rank: (want[k][4] ?? 1) - (marks[k] ? .15 : 0) }; }).sort((p, q) => p.rank - q.rank);
  for (const m of all) { const near = shown.find(o => Math.abs(o.sx - m.sx) < 120 && Math.abs(o.sy - m.sy) < 90); if (near) near.n++; else if (shown.length < 3) shown.push(m); }
  for (const k in marks) if (!shown.some(m => m.k === k)) { marks[k].remove(); delete marks[k]; }
  for (const m of shown) { const [, t, g, soon] = want[m.k]; let e = marks[m.k]; if (!e) { e = marks[m.k] = document.createElement('button'); e.className = 'mark' + (soon ? ' soon' : ''); e.innerHTML = `<i>${g}</i><span></span>`; e.onclick = () => { cam.x = e.at[0]; cam.z = e.at[1]; Sound.play('tap'); }; $('#marks').append(e); }
    const l = m.n > 1 ? (soon ? `Horde, ${m.n} sides` : `${m.n} walls hit`) : t; if (e.lastElementChild.textContent !== l) e.lastElementChild.textContent = l; e.at = m.at; e.style.transform = `translate(${m.sx}px,${m.sy}px)`; }
}
const mapC = $('#map'), mx = mapC.getContext('2d'); let mapT = 0;
function drawMap() {
  const k = 224 / 200, P = v => (v - 28) * k; mx.fillStyle = '#0a0f0c'; mx.fillRect(0, 0, 224, 224); mx.fillStyle = '#19211b'; mx.beginPath(); mx.arc(112, 112, 78 * k, 0, 7); mx.fill();
  const [, c] = pack(13); for (let z = 6; z < 58; z++) for (let x = 6; x < 58; x++) { const v = c[z*64+x]; if (v > 0) { mx.fillStyle = `rgba(255,70,50,${Math.min(1, .3 + v / 14)})`; mx.fillRect(P(x * 4), P(z * 4), 4.6, 4.6); } }
  const [n, d] = bd; for (let i = 0; i < n; i++) { const o = i * 8, b = d[o+2], s = KIND[b].size * 2 * k; mx.fillStyle = d[o+6] > 0 ? '#ff7a50' : b === 0 ? '#ffc861' : b === 8 || b === 9 ? '#8b9a94' : b >= 10 ? '#cfe3d2' : '#61735f'; mx.fillRect(P(d[o]) - s / 2, P(d[o+1]) - s / 2, s, s); }
  mx.strokeStyle = '#ffffffcc'; mx.lineWidth = 2; mx.beginPath(); [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a, b], i) => { const g = R.ground(a, b) || [128, 128]; mx[i ? 'lineTo' : 'moveTo'](clamp(P(g[0]), -300, 500), clamp(P(g[1]), -300, 500)); }); mx.closePath(); mx.stroke();
  if (!S[9]) for (let i = 1; i <= S[51]; i++) { const a = S[51+i]; mx.save(); mx.translate(112 + Math.cos(a) * 100, 112 + Math.sin(a) * 100); mx.rotate(a + Math.PI); mx.fillStyle = '#ffc861'; mx.beginPath(); mx.moveTo(10, 0); mx.lineTo(-7, -9); mx.lineTo(-7, 9); mx.fill(); mx.restore(); }
}
const mapGo = e => { const r = mapC.getBoundingClientRect(); cam.x = 28 + (e.clientX - r.left) / r.width * 200; cam.z = 28 + (e.clientY - r.top) / r.height * 200; };
mapC.onpointerdown = e => { mapC.setPointerCapture(e.pointerId); mapGo(e); }; mapC.onpointermove = e => { if (e.buttons || e.pressure > 0) mapGo(e); };

// ── Orders ──────────────────────────────────────────────────────────────────
const at = e => R.ground(e.clientX / vw * 2 - 1, 1 - e.clientY / vh * 2);
const snap = (k, x, z) => { const s = KIND[k].size, f = v => (Math.floor(v / 2 - s / 2 + .5) + s / 2) * 2; return [f(x), f(z)]; };
const isWall = k => k === 8 || k === 9;
let lastWhy = 0;
function put(x, z, quiet) { const r = cmd(0, build, x, z); if (r) { if (!quiet || (r !== 2 && time - lastWhy > 1.2)) { toast(WHY[r] || 'Not there', true); Sound.play('no'); lastWhy = time; } return false; } return true; }
function putLine(a, b) { const n = Math.max(1, Math.ceil(Math.hypot(b[0]-a[0], b[1]-a[1]) / 1.4)); for (let i = 1; i <= n; i++) put(a[0] + (b[0]-a[0]) * i / n, a[1] + (b[1]-a[1]) * i / n, true); }
function fire(x, z, dx = 0, dz = 0) { const k = strike, r = cmd(2, k, x, z, dx, dz); if (r) { toast(WHY[r], true); Sound.play('no'); } S = [...pack(7)[1]]; strike = -1; aim = null; info(null); $$('#strikes .on').forEach(b => b.classList.remove('on')); }
const right = () => [Math.cos(cam.yaw), -Math.sin(cam.yaw)];

// ── Touch and mouse ─────────────────────────────────────────────────────────
const pts = new Map(); let drag = null, pinch = null;
for (const e of ['pointerdown', 'keydown', 'wheel']) addEventListener(e, () => cut(), { capture: true, passive: true });
canvas.addEventListener('pointerdown', e => {
  Sound.start(); if (!playing || paused) return; usePad(false); canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, e); cam.vx = cam.vz = 0;
  if (pts.size === 2) { drag = null; aim = null; ghost = null; pinch = gauge(); return; } if (pts.size > 2) return;
  const g = at(e); if (!g) return; const pan = e.button > 0; drag = { g, x: e.clientX, y: e.clientY, moved: false, pan, t: time };
  if (pan) return; if (strike >= 0) aim = { x: g[0], z: g[1], sx: g[0], sz: g[1] }; else if (isWall(build)) drag.paint = g; else if (build >= 0) ghost = g;
});
function gauge() { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.clientX-b.clientX, a.clientY-b.clientY), a: Math.atan2(b.clientY-a.clientY, b.clientX-a.clientX), g: at({ clientX: (a.clientX+b.clientX)/2, clientY: (a.clientY+b.clientY)/2 }) }; }
canvas.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) { if (e.pointerType === 'mouse' && playing && !paused) { usePad(false); const g = at(e); if (g && build >= 0) ghost = g; if (g && strike >= 0 && !drag) aim = { x: g[0], z: g[1], sx: g[0], sz: g[1], hover: 1 }; } return; }
  pts.set(e.pointerId, e);
  if (pts.size === 2 && pinch) { const n = gauge(); cam.d = clamp(cam.d * pinch.d / Math.max(20, n.d), 22, 175); let t = n.a - pinch.a; t = Math.atan2(Math.sin(t), Math.cos(t)); cam.yaw += t; look(); const m = gauge(); if (m.g && pinch.g) { cam.x += pinch.g[0] - m.g[0]; cam.z += pinch.g[1] - m.g[1]; look(); } pinch = { ...gauge(), g: pinch.g }; bound(); return; }
  if (!drag) return; const g = at(e); if (!g) return; if (!drag.moved && Math.hypot(e.clientX-drag.x, e.clientY-drag.y) > 9) drag.moved = true;
  if (aim && !drag.pan) { aim.x = g[0]; aim.z = g[1]; return; } if (drag.paint) { if (drag.moved) { putLine(drag.paint, g); drag.paint = g; drag.painted = true; } ghost = g; return; }
  if (drag.moved) { const dx = drag.g[0] - g[0], dz = drag.g[1] - g[1]; cam.x += dx; cam.z += dz; const dt = Math.max(.008, time - drag.t); cam.vx = dx / dt * .5; cam.vz = dz / dt * .5; drag.t = time; bound(); look(); if (build >= 0 && e.pointerType !== 'mouse') ghost = null; }
});
function release(e) {
  const had = pts.delete(e.pointerId); if (pts.size) { drag = null; pinch = null; return; } pinch = null; if (!drag || !had) return; const g = at(e), d = drag; drag = null; if (!g || e.type === 'pointercancel') { aim = null; return; } if (time - d.t > .1) cam.vx = cam.vz = 0;
  if (strike >= 0 && aim && !d.pan) { const dx = aim.x - aim.sx, dz = aim.z - aim.sz; if (strike === 2) { const l = Math.hypot(dx, dz), r = right(); l > 5 ? fire((aim.x+aim.sx)/2, (aim.z+aim.sz)/2, dx, dz) : fire(aim.x, aim.z, ...r); } else fire(aim.x, aim.z); return; }
  if (d.moved || d.pan) return; if (build >= 0) { ghost = g; put(...(isWall(build) ? g : g)); } else pick(...g);
}
canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release); canvas.oncontextmenu = e => e.preventDefault();
canvas.addEventListener('wheel', e => { e.preventDefault(); if (playing) cam.d = clamp(cam.d * Math.exp(e.deltaY * .0012), 22, 175); }, { passive: false });
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());
function bound() { const r = Math.hypot(cam.x - 128, cam.z - 128); if (r > 112) { cam.x = 128 + (cam.x - 128) / r * 112; cam.z = 128 + (cam.z - 128) / r * 112; } }

// ── Keyboard ────────────────────────────────────────────────────────────────
const held = new Set();
addEventListener('keydown', e => {
  Sound.start(); if (e.repeat || e.metaKey || e.ctrlKey) return; const k = e.key.toLowerCase(); held.add(k); if (!playing) return;
  if (k === 'escape') { if (!$('#lab').hidden) lab(false); else if (build >= 0 || strike >= 0) { choose(-1); aimAt(-1); } else menu(); } else if (k === ' ' || k === 'p') { e.preventDefault(); if ($('#lab').hidden) menu(); } else if (paused) return;
  else if ('12345'.includes(k)) { tab = +k - 1; drawItems(); } else if ('zxcvb'.includes(k)) { const b = TABS[tab][1]['zxcvb'.indexOf(k)]; if (b) choose(b === build ? -1 : b); } else if ('jkl;'.includes(k)) { const s = 'jkl;'.indexOf(k); aimAt(s === strike ? -1 : s); } else if (k === 'n') cmd(4); else if (k === 'u') lab(true); else if (k === 'y') jump();
});
addEventListener('keyup', e => held.delete(e.key.toLowerCase())); addEventListener('blur', () => held.clear());
function jump() { const m = Object.values(marks)[0]; if (m) { cam.x = m.at[0]; cam.z = m.at[1]; } }

// ── Controller ──────────────────────────────────────────────────────────────
let was = [], sel = null, padPaint = null, stickT = 0;
function usePad(v) { if (pad === v) return; pad = v; document.body.classList.toggle('pad', v); $('#reticle').hidden = !(v && playing); $('#keys').hidden = !v; if (!v && sel) { sel.classList.remove('sel'); sel = null; } if (!v) { ghost = null; } }
function select(e) { if (sel) sel.classList.remove('sel'); sel = e; if (e && pad) { e.classList.add('sel'); e.scrollIntoView({ block: 'nearest' }); } }
function focusFirst(q) { setTimeout(() => select($(q + ' button')), 0); }
function gamepad(dt) {
  let g = null; try { g = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected && p.buttons.length > 11); } catch {} if (!g) { if (pad) usePad(false); return; }
  const b = g.buttons.map(q => q.pressed || q.value > .4), hit = i => b[i] && !was[i], ax = i => { const v = g.axes[i] || 0; return Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84; }, lx = ax(0), ly = ax(1), rx = ax(2), ry = ax(3);
  if (b.some(Boolean) || lx || ly || rx || ry) cut();
  if (!pad && (b.some(Boolean) || lx || ly || rx || ry)) { usePad(true); Sound.start(); select($(!playing ? '#menu button' : !$('#lab').hidden ? '#ups button' : '#pRow button')); }
  const open = !$('#pause').hidden ? '#pRow' : !$('#lab').hidden ? '#lab' : !playing ? '#menu' : null;
  if (open) { $('#reticle').hidden = true; const list = $$(open + ' button'); let i = Math.max(0, list.indexOf(sel)); stickT -= dt; const st = stickT <= 0 && (Math.abs(lx) > .6 || Math.abs(ly) > .6), step = (hit(13) || (st && ly > .6)) ? (open === '#lab' ? 2 : 1) : (hit(12) || (st && ly < -.6)) ? (open === '#lab' ? -2 : -1) : (hit(15) || (st && lx > .6)) ? 1 : (hit(14) || (st && lx < -.6)) ? -1 : 0; if (st) stickT = .22; if (step || !list.includes(sel)) select(list[clamp(i + step, 0, list.length - 1)]); if (hit(0) && sel) sel.click(); else if (hit(1) || hit(9)) { if (open === '#pRow' && !playing) { $('#pause').hidden = true; focusFirst('#menu'); } else if (open === '#lab') lab(false); else if (open === '#pRow' && !ended) menu(); } $('#keys').textContent = '✕ choose   ○ back'; was = b; return; }
  $('#reticle').hidden = false; const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), v = cam.d * 1.05 * dt; cam.x += (lx * c + ly * s) * v; cam.z += (-lx * s + ly * c) * v; cam.yaw -= rx * dt * 1.9; cam.d = clamp(cam.d * Math.exp(ry * dt * 1.4), 22, 175); bound(); look(); const o = R.ground(0, 0) || [128, 128];
  if (hit(4)) { tab = (tab + 4) % 5; drawItems(); choose(TABS[tab][1][0]); } if (hit(5)) { tab = (tab + 1) % 5; drawItems(); choose(TABS[tab][1][0]); }
  for (const [i, d] of [[14, -1], [15, 1]]) if (hit(i)) { const l = TABS[tab][1], n = l.indexOf(build); choose(n < 0 ? l[0] : l[(n + d + l.length) % l.length]); $('#items .on')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
  for (const [i, d] of [[6, -1], [7, 1], [12, -1], [13, 1]]) if (hit(i)) { let n = strike < 0 ? (d > 0 ? -1 : 4) : strike; for (let q = 0; q < 4; q++) { n = (n + d + 4) % 4; if (S[21 + n] <= 0) { aimAt(n); break; } } if (strike < 0) toast('No strikes ready', true); }
  if (build >= 0) ghost = o; if (strike >= 0) { const r = right(); aim = strike === 2 ? { x: o[0] + r[0] * 34, z: o[1] + r[1] * 34, sx: o[0] - r[0] * 34, sz: o[1] - r[1] * 34 } : { x: o[0], z: o[1], sx: o[0], sz: o[1] }; }
  if (hit(0)) { if (strike >= 0) fire(o[0], o[1], ...right()); else if (build >= 0) { put(...o); padPaint = o; } else pick(...o); } else if (b[0] && padPaint && isWall(build)) { if (Math.hypot(o[0]-padPaint[0], o[1]-padPaint[1]) > 1) { putLine(padPaint, o); padPaint = o; } } if (!b[0]) padPaint = null;
  if (hit(1)) { choose(-1); aimAt(-1); picked = null; info(null); } if (hit(2)) { const r = cmd(1, 0, o[0], o[1]); if (r) Sound.play('no'); else toast('Sold'); } if (hit(3)) S[9] ? jump() : cmd(4); if (hit(9)) menu(); if (hit(8) || hit(17)) lab(true); if (hit(10)) setSpeed(speed % 3 + 1);
  $('#keys').textContent = strike >= 0 ? '✕ fire   ○ cancel   right stick turns' : build >= 0 ? '✕ place   ○ done   ◀ ▶ item   L1 R1 tab' : S[9] ? 'L1 R1 build   R2 strikes   △ go to attack   □ sell' : 'L1 R1 build   △ start night   □ sell';
  was = b;
}

// ── Events from the simulation ──────────────────────────────────────────────
function events() {
  const [n, d] = pack(8), [rx, rz] = right(), kSize = clamp(70 / cam.d, .4, 1);
  for (let i = 0; i < n; i++) {
    const [t, x, z, v] = d.slice(i * 4, i * 4 + 4), dx = x - cam.x, dz = z - cam.z, far = Math.hypot(dx, dz), vol = playing ? clamp(1.25 - far / (cam.d * 1.6 + 30), .04, 1) * kSize : 0, pan = (dx * rx + dz * rz) / (cam.d * .55 + 12); if (t === 16) S = [...pack(7)[1]]; Sound.on(t, v, { vol, pan, S, playing }); R.event(t, x, z, v);
    if (t === 5) { if (playing) shake = Math.min(1.6, shake + v * .035 * clamp(1.2 - far / 90, 0, 1)); }
    else if (!playing) { if (t === 9) setTimeout(() => !playing && begin(1), 4000); }
    else if (t === 3) { if (!S[16]) toast(`${SIDES[v]} wall under attack`, true); }
    else if (t === 4) { if (v !== 8 && v !== 9) toast(`${NAMES[v]} destroyed`, true); } else if (t === 9) setTimeout(() => playing && !ended && finish(false), 2200);
    else if (t === 11) { if (v === 2) jet = { x, z, t: 0, dx: aimDir[0], dz: aimDir[1] }; }
    else if (t === 15) { toast(`Night ${v}. ${fmt(S[13])} coming.`, true, 4); glance(1); }
    else if (t === 16) { Sound.hush(); glance(-1); toast(`Dawn. ${fmt(v)} supplies recovered.`, false, 4); S = [...pack(7)[1]]; keep(); } else if (t === 17) finish(true);
  }
}
let aimDir = [1, 0];

// ── Frame ───────────────────────────────────────────────────────────────────
let scale = most(), slow = 0, lights = new Float32Array(1800 * 8), frames = 0, lastSplat = 0;
function look(sx = 0, sz = 0) { const l = lift(); R.camera(cam.x, cam.z, cam.d * (1 + l * .16), cam.yaw + (cine ? cine.up * l * .10 : 0), pitch(), vw / vh, sx, sz); }
let tracers = [0, null]; const trails = [];
const TINT = [[1.95,.78,.20],[1.9,1.25,.62],[.55,1.15,2.5],[.14,.22,.05]], WARM = { 0:[13,.95], 1:[6,.5], 2:[8,.7], 3:[6,.4], 5:[7,.4], 7:[7,.55], 12:[5,.4] };
// A flood tower's beam: a wide faint cone with a brighter middle, both dying away along their length.
const sA = [0,0,0], sB = [0,0,0], qA = [0,0,0,0], qB = [0,0,0,0]; // Reused, because beams are drawn by the hundred.
const inView = (x, z, r) => { const p = R.cam.pl; for (let c = 0; c < 16; c += 4) if (p[c]*x + p[c+1]*3 + p[c+2]*z + p[c+3] < -r) return false; return true; };
function shaft(x, z, a, k) {
  if (k < .03) return; const c = Math.cos(a), s = Math.sin(a), n = R.lite ? 4 : 6; if (!inView(x + c * 13, z + s * 13, 17)) return;
  for (let w = 1, g = R.lite ? .105 : .075; w > .4; w -= R.lite ? 1 : .55, g = .06) for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, p = g * k * (1 - u) * (1 - u) * (1.25 - .25 * u) / (.55 + u * 1.1), q = g * k * (1 - v) * (1 - v) * (1.25 - .25 * v) / (.55 + v * 1.1);
    sA[0] = x + c * (.5 + u * 25); sA[1] = 7 - 6.6 * u; sA[2] = z + s * (.5 + u * 25); sB[0] = x + c * (.5 + v * 25); sB[1] = 7 - 6.6 * v; sB[2] = z + s * (.5 + v * 25); qA[0] = p; qA[1] = p * .93; qA[2] = p * .80; qB[0] = q; qB[1] = q * .93; qB[2] = q * .80; R.ribbon(sA, sB, (.45 + 7.6 * u) * w, (.45 + 7.6 * v) * w, qA, qB, 1); }
}
function flameJet(x, z, a, len, k, id) { const c = Math.cos(a), s = Math.sin(a), n = 8, sd = id * .37 % 1, p = u => [x + c * (1.9 + (len - 1.9) * u), 2.6 + 2.5 * Math.sin(Math.min(u / .4, 1) * Math.PI / 2) - 1.6 * u * u, z + s * (1.9 + (len - 1.9) * u)], w = u => .16 + 2.7 * u ** .8; for (let i = 0; i < n; i++) R.ribbon(p(i / n), p((i + 1) / n), w(i / n), w((i + 1) / n), [sd, k, 0, i / n], [sd, k, 0, (i + 1) / n], 3, [p(0), p(1)]); }
function gather(F) {
  let n = 0; const add = (x, z, r, a, c, k, high = 0) => { if (n >= 1800) return; const o = n++ * 8; lights[o] = x; lights[o+1] = z; lights[o+2] = r; lights[o+3] = high; lights[o+4] = c[0]*k; lights[o+5] = c[1]*k; lights[o+6] = c[2]*k; lights[o+7] = a; }, power = S[5] > S[4] ? S[4] / S[5] * .7 : 1, [m, d] = bd, dark = 1 - day * day * (3 - 2 * day);
  // Each lamp comes on at its own moment of dusk, with a stutter, and goes out again at dawn.
  const lampAt = id => { const h = id * .6180339 % 1, q = (dark - .25 - h * .5) / .16; return q <= 0 ? .06 * dark : q >= 1 ? 1 : Math.sin(time * 38 + h * 90) > .2 - q ? .9 : .12; };
  for (let i = 0; i < m; i++) { const o = i * 8, k = d[o+2], w = WARM[k]; if (w) add(d[o], d[o+1], w[0] * 1.25, -10, [2.55,1.42,.62], w[1] * .8 * lampAt(d[o+7]) * (.96 + .04 * Math.sin(time * 9 + d[o+7] * 5))); else if (k === 14) add(d[o], d[o+1], 9, -10, [.7,1.5,3], (.35 + d[o+5] * 3) * (1 - day * .7)); else if (k === 11) { const q = lampAt(d[o+7]) * power; if (q > .05) { add(d[o], d[o+1], 47, d[o+3], [1.74,1.62,1.40], q, 7.2); shaft(d[o], d[o+1], d[o+3], q * dark * (1 + .55 * (Weather.now.mist + Weather.now.rain * .6)) * clamp(cam.d / 45, .55, 1)); } } if (k === 12 && d[o+5] > 0 && inView(d[o], d[o+1], 18)) flameJet(d[o], d[o+1], d[o+3], KIND[12].range * (1 + S[35] * .1), Math.min(1, d[o+5] * 9), d[o+7]); }
  const [p, l] = pack(4); for (let i = 0; i < p; i++) { const o = i * 6; add(l[o], l[o+1], l[o+2], -10, TINT[l[o+5]], l[o+3] * clamp(l[o+4] * 5, 0, 1) ** 1.5, l[o+2] > 17 && l[o+5] === 0 ? 3.4 : 0); }
  // Guns light their own ground; arcs light the crowd they run through.
  const [q, t] = tracers = pack(3); for (let i = 0; i < q; i++) { const o = i * 8, k = t[o+7], life = t[o+6]; if (k === 0 && life > .035) add(t[o], t[o+2], 9, -10, [1.9,1.2,.5], .8); else if (k === 1) add((t[o] + t[o+3]) / 2, (t[o+2] + t[o+5]) / 2, 24, -10, [.45,1.0,1.9], life * 5); else if (k === 2) add(t[o+3], t[o+5], 7.5, -10, [.5,1.15,2.6], life * 5.5 * (.7 + .3 * Math.sin(time * 90 + i))); }
  // The alarm is a red lamp turning on the command post, not a red screen.
  if (F.red > .02) { const a = time * 3.4; for (const s of [0, Math.PI]) add(128, 128, 46, Math.atan2(Math.sin(a + s), Math.cos(a + s)), [2.6,.22,.12], F.red * dark * .62); add(128, 128, 30, -10, [2.4,.20,.10], F.red * (.25 + .75 * dark) * .26); }
  R.glow(add);
  F.lights = lights; F.nLights = n;
}
function ribbons(F) {
  const [n, d] = tracers, z = clamp(cam.d / 60, .6, 2.2);
  for (let i = 0; i < n; i++) { const o = i * 8, a = [d[o], d[o+1], d[o+2]], b = [d[o+3], d[o+4], d[o+5]], t = d[o+6], k = d[o+7], len = Math.hypot(b[0]-a[0], b[2]-a[2]) || 1, lite = R.lite; if (!inView((a[0]+b[0])/2, (a[2]+b[2])/2, len / 2 + 2)) { continue; } const ux = (b[0]-a[0]) / len, uz = (b[2]-a[2]) / len;
    if (k === 0) { const f = clamp(t / .07, 0, 1), q = 1 - f; const m = j => a[j] + (b[j]-a[j]) * q * .6; R.ribbon([m(0), m(1), m(2)], b, .05 * z, .11 * z, [.5,.22,.05,0], [5.2,2.9,1.0,0], 0); if (t > .045 && !lite) R.ribbon(a, [a[0] + ux * 5, a[1] - .4, a[2] + uz * 5], .10 * z, .16 * z, [.030,.030,.032,.03], [0,0,0,0], 1);
      if (t > .042) { const s = (.45 + Math.random() * .4) * (.6 + .4 * z), q = [a[0] + ux * s, a[1], a[2] + uz * s]; R.ribbon(a, q, .20 * z, .05 * z, [3.0,1.7,.55,0], [1.2,.36,.06,0], 0); if (!lite) R.ribbon([a[0] - ux * .15, a[1], a[2] - uz * .15], q, .42 * z, .30 * z, [.55,.30,.10,0], [.10,.04,.01,0], 1); if (i % (lite ? 8 : 4) === 0) R.ribbon(b, [b[0] + (Math.random() - .5) * 1.6, .5 + Math.random() * 1.8, b[2] + (Math.random() - .5) * 1.6], .05 * z, .01, [3.4,1.7,.5,0], [.8,.25,.03,0], 0); } }
    else if (k === 1) { const f = t / .16; R.ribbon(a, b, .26 * f * z, .34 * f * z, [2.6*f,4*f,5.4*f,0], [.8*f,1.7*f,2.8*f,0], 0); if (t > .12 && !trails.some(q => q.t < .12 && q.a[0] === a[0] && q.a[2] === a[2])) { if (trails.length > 23) trails.shift(); trails.push({ a, b, t: 0, s: i }); } R.ribbon(a, [a[0] + ux * 3.4, a[1], a[2] + uz * 3.4], .9 * f * z, .05, [3,5,7,0], [.2,.6,1.2,0], 0); }
    else if (k === 2) { const f = clamp(t / .22, 0, 1) * (.7 + .3 * Math.random()), s = Math.max(3, Math.min(7, len | 0)); let p = a; for (let j = 1; j <= s; j++) { const q = j / s, r = j < s ? .55 : 0, w = [a[0]+(b[0]-a[0])*q+(Math.random()-.5)*2*r, a[1]+(b[1]-a[1])*q+(Math.random()-.5)*2*r, a[2]+(b[2]-a[2])*q+(Math.random()-.5)*2*r]; R.ribbon(p, w, .2 * z, .2 * z, [1.5*f,3*f,5.6*f,0], [1.5*f,3*f,5.6*f,0], 0);
        if (Math.random() < (lite ? .22 : .5)) { const v = [w[0]+(Math.random()-.5)*3.2, Math.max(.1, w[1]+(Math.random()-.7)*2.2), w[2]+(Math.random()-.5)*3.2]; R.ribbon(w, v, .11 * z, .06 * z, [.9*f,2*f,4*f,0], [.4*f,1*f,2.2*f,0], 0); R.ribbon(v, [v[0]+(Math.random()-.5)*2, .05, v[2]+(Math.random()-.5)*2], .06 * z, .01, [.4*f,1*f,2.2*f,0], [0,0,0,0], 0); } p = w; } } }
  // A rail shot leaves a line of torn air: hot at first, soon only shreds of pale vapour that spread and drift.
  for (let i = trails.length - 1; i >= 0; i--) { const q = trails[i], u = q.t / .75, f = (1 - u) ** 2.2; q.t += F.dt; if (u >= 1) { trails.splice(i, 1); continue; } const m = R.lite ? 5 : 11, up = q.t * 1.1; if (u < .3) { const h = 1 - u / .3; R.ribbon(q.a, q.b, .07 * z, .05 * z, [.8*h,1.2*h,1.6*h,0], [.3*h,.5*h,.8*h,0], 0); }
    for (let j = 0; j < m; j++) { const h = Weather.hash(q.s * 7 + j * 3.3), v0 = (j + h * .5) / m, v1 = Math.min(1, v0 + (.35 + .5 * h) / m), g = f * (.35 + .65 * h), e = (h - .5) * u * 1.6; for (let c = 0; c < 3; c++) { const d = q.b[c] - q.a[c]; sA[c] = q.a[c] + d * v0 + (c === 1 ? up : e); sB[c] = q.a[c] + d * v1 + (c === 1 ? up : e * .4); } qA[0] = .085 * g; qA[1] = .115 * g; qA[2] = .15 * g; qA[3] = .07 * g; R.ribbon(sA, sB, (.16 + u * .7 * h) * z, (.12 + u * .5) * z, qA, qA, 1); qA[3] = 0; } }
  // Claws strike sparks from steel walls.
  if (F.dt && cam.d < 120) { const [m, w] = bd; for (let i = 0; i < m; i++) { const o = i * 8; if (w[o+2] !== 9 || !(w[o+6] > 0) || Math.random() > (R.lite ? .07 : .16) || !inView(w[o], w[o+1], 3)) continue; const l = Math.hypot(w[o]-128, w[o+1]-128) || 1, ox = (w[o]-128) / l, oz = (w[o+1]-128) / l, e = Math.random() - .5, x = w[o] + ox * 1.15 - oz * e * 1.8, y = .7 + Math.random() * 1.8, y2 = w[o+1] + oz * 1.15 + ox * e * 1.8; for (let j = 0; j < 4; j++) R.ribbon([x, y, y2], [x + (ox + Math.random() - .5) * 1.2, y + Math.random() * 1.1 - .3, y2 + (oz + Math.random() - .5) * 1.2], .045 * z, .01, [4,2.4,.9,0], [1,.3,.05,0], 0); } }
  const [m, h] = pack(11); for (let i = 0; i < m; i++) { const o = i * 7, t = h[o+4], k = h[o+5]; if (k === 1 || k === 2 || t > .75) continue; const y = t * (k === 3 ? 120 : 75), big = k === 3 ? 3.4 : 1; R.ribbon([h[o] + t * 9, y + 5 * big, h[o+1] + t * 6], [h[o] + t * 7, y, h[o+1] + t * 5], .02, .22 * big * z, [0,0,0,0], [4,2.4,.9,0], 0); }
  const [bn, b] = bd; if (playing && cam.d < 115) for (let i = 0; i < bn; i++) { const o = i * 8, hp = b[o+4]; if (hp > .95 || (b[o+2] > 7 && b[o+2] < 10 && hp > .6)) continue; const k = KIND[b[o+2]], y = b[o+2] === 0 ? 8 : b[o+2] === 11 ? 8 : k.size > 1 ? 4.6 : 3.8, w = Math.min(1.3, k.size * .55), r = R.cam.R, c = hp > .5 ? [.26,.46,.20,.9] : hp > .25 ? [.75,.46,.10,.9] : [.85,.12,.06,.9], L = [b[o] - r[0]*w, y - r[1]*w, b[o+1] - r[2]*w], E = s => [L[0] + r[0]*w*2*s, L[1] + r[1]*w*2*s, L[2] + r[2]*w*2*s]; R.ribbon(L, E(1), .11, .11, [.008,.01,.009,.62], [.008,.01,.009,.62], 2); R.ribbon(L, E(Math.max(.03, hp)), .065, .065, c, c, 2); }
}
function overlays(F) {
  F.rings = []; F.ghosts = []; F.grid = build >= 0 && ghost ? ghost : null; if (!playing) return;
  if (build >= 0 && ghost) { const [x, z] = snap(build, ...ghost), r = cmd(5, build, x, z), i = KIND[build], ok = !r && S[0] >= i.sup && S[1] >= i.scrap; F.ghosts.push({ k: build, x, z, c: ok ? [.6,1.5,.8,.75] : [1.8,.35,.25,.75] }); if (i.range) F.rings.push({ x, z, r: i.range * (build === 11 || build === 5 ? 1 : 1 + S[35] * .1), c: [.95,.80,.45,.75] }); }
  if (picked && KIND[picked.k].range) F.rings.push({ x: picked.x, z: picked.z, r: KIND[picked.k].range * (picked.k === 11 || picked.k === 5 ? 1 : 1 + S[35] * .1), c: [.95,.80,.45,.75] });
  if (strike >= 0 && aim) { const c = [1.25,.24,.14,.9]; if (strike === 2) { let dx = aim.x - aim.sx, dz = aim.z - aim.sz, l = Math.hypot(dx, dz); if (l < 5) { [dx, dz] = right(); l = 1; } aimDir = [dx / l, dz / l]; const mx2 = l > 1 ? (aim.x+aim.sx)/2 : aim.x, mz = l > 1 ? (aim.z+aim.sz)/2 : aim.z; for (let i = 0; i < 7; i++) { const o = (i - 3) * 10.4; F.rings.push({ x: mx2 + dx/l*o, z: mz + dz/l*o, r: 8, c, fill: 1 }); } } else F.rings.push({ x: aim.x, z: aim.z, r: STRIKES[strike][1], c, fill: 1 }); }
  const [m, h] = pack(11); for (let i = 0; i < m; i++) { const o = i * 7; if (h[o+5] === 3) F.rings.push({ x: h[o], z: h[o+1], r: h[o+2], c: [1.2,.26,.12,.7], fill: 1 }); }
}
let prev = performance.now();
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - prev) / 1000; prev = now; if (document.hidden || gone) return; const dt = Math.max(0, Math.min(.1, raw)); time += dt;
  try {
    measure(); const w = Math.max(2, Math.round(vw * scale)), h = Math.max(2, Math.round(vh * scale)); R.size(w, h);
    gamepad(dt);
    if (playing && !paused) { const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), kx = (held.has('d') || held.has('arrowright')) - (held.has('a') || held.has('arrowleft')), kz = (held.has('s') || held.has('arrowdown')) - (held.has('w') || held.has('arrowup')); cam.x += (kx * c + kz * s) * cam.d * dt; cam.z += (-kx * s + kz * c) * cam.d * dt; cam.yaw += (held.has('q') - held.has('e')) * dt * 1.6; if (!drag) { cam.x += cam.vx * dt; cam.z += cam.vz * dt; const f = Math.exp(-dt * 6); cam.vx *= f; cam.vz *= f; } bound(); }
    if (cine) { cine.t += dt; if (cine.out) cine.k -= dt * 4; if (cine.t > 3.4 || cine.k <= 0) cine = null; }
    // Title: along the inside of the wall at head height of the towers, looking out at what is coming.
    if (!playing) { const a = 2.2 + time * .022, up = vw < vh; cam.d = (up ? 66 : 47) + Math.sin(time * .11) * 5; cam.yaw = Math.atan2(-Math.cos(a), -Math.sin(a)) + (up ? 0 : .42) + Math.sin(time * .07) * .12; const r = up ? 60 : 63, s = up ? 0 : -9; cam.x = 128 + Math.cos(a) * r + Math.cos(cam.yaw) * s; cam.z = 128 + Math.sin(a) * r - Math.sin(cam.yaw) * s; }
    if (!paused) { acc += dt * (playing ? speed : 1); let n = Math.min(speed > 1 ? 5 : 3, Math.floor(acc / DT)); acc = Math.min(acc - n * DT, DT); if (n) X.fl_step(H, n); }
    S = [...pack(7)[1].subarray(0, 67)]; events(); shake *= Math.exp(-dt * 5); const q = cam.d * .011 * shake; look(q * .5 * (Math.sin(time * 47) + Math.sin(time * 71 + 1)) * .5, q * .5 * (Math.sin(time * 53 + 2) + Math.sin(time * 83)) * .5);
    const v = mem(view, 17); v.set(R.cam.pl); v[16] = paused ? 0 : clamp(acc / DT, 0, 1);
    bd = pack(5); bd[1] = bd[1].slice(0, bd[0] * 8); R.buildings(bd[1], bd[0]); let sh = S[18] !== bver; if (S[19] !== pver) { const [n, d] = pack(6); R.props(d, n); pver = S[19]; sh = true; } if (sh) { R.shadows(); bver = S[18]; }
    const [ns, sp] = pack(9); if (ns || time - lastSplat > 9) { const f = time - lastSplat > 9; if (f) lastSplat = time; R.splats(sp, ns, f ? 1 : 0); }
    if (!paused) day = clamp(day + (S[9] ? -dt : dt) / 6.5 * (playing ? Math.min(speed, 2) : 1), 0, 1); let hot = 0; for (let i = 0; i < 8; i++) hot = Math.max(hot, S[59+i]); red += ((playing && !ended ? hot && S[20] < .6 ? .35 + clamp((.6 - S[20]) / .45, 0, 1) * .65 : 0 : 0) - red) * Math.min(1, dt * 2);
    const F = { time, day: day * day * (3 - 2 * day), red: red * (.72 + .28 * Math.sin(time * 4)), at: [cam.x, cam.z], S, dt: paused ? 0 : dt * (playing ? speed : 1), playing }; gather(F); ribbons(F); overlays(F);
    if (jet) { jet.t += dt; const u = (jet.t - 1.9) * 95; F.jet = [jet.x + jet.dx * u, 26, jet.z + jet.dz * u, Math.atan2(jet.dz, jet.dx)]; if (jet.t > 4.4) jet = null; }
    [F.nZ, F.horde] = pack(0); [F.nC, F.corpses] = pack(1); [F.nQ, F.puffs] = pack(2); R.frame(F);
    if (playing) { if (frames % 6 === 0) hud(); if (time - mapT > .2) { drawMap(); mapT = time; } drawMarks(); if (frames % 10 === 0 && !paused) { let hits = 0, steel = 0; for (let i = 0; i < bd[0]; i++) { const o = i * 8; if (bd[1][o+6] > 0 && Math.hypot(bd[1][o] - cam.x, bd[1][o+1] - cam.z) < cam.d * .7) { hits++; if (bd[1][o+2] === 9) steel++; } } if (!ended) Sound.mood({ steel: hits ? steel / hits : 0, wall: clamp(hits / 9, 0, 1) * clamp(75 / cam.d, .35, 1), crowd: clamp(Math.sqrt(F.nZ / 2600), 0, 1) * clamp(80 / cam.d, .4, 1), near: F.nZ, brutes: S[8] > 3, night: !!S[9], zoom: cam.d, S }); } }
    // Trade resolution for frame rate when the phone cannot keep up.
    frames++; if (raw < .2) { slow += (raw - slow) * .04; if (frames % 90 === 0) { if (slow > 1 / 42 && scale > least()) scale *= .86; else if (slow < 1 / 57 && scale < most() && !document.hidden) scale = Math.min(scale * 1.06, most()); } }
  } catch (e) { crash(e); }
}
let lock = null; const awake = async () => { try { if (playing && !document.hidden && !lock) { lock = await navigator.wakeLock?.request('screen') || null; lock?.addEventListener('release', () => { lock = null; }); } else if (!playing && lock) { await lock.release(); lock = null; } } catch {} }; setInterval(awake, 5000);
addEventListener('visibilitychange', () => { if (document.hidden && playing && !paused && !ended) menu(); Sound.sleep(document.hidden); });
for (const e of ['pointerdown', 'pointerup', 'keydown']) document.addEventListener(e, () => Sound.start(), { capture: true });
drawItems(); title(); requestAnimationFrame(loop);
setTimeout(() => { try { gone || sessionStorage.removeItem('fl-gl'); } catch {} }, 15000);
window.__game = { weather: v => Weather.force(v), get lite() { return R.lite; }, get gfx() { return gfx; }, graphics, set day(v) { day = v; },  get playing() { return playing; }, toast, sheet, closeSheet() { $('#pause').hidden = true; focusFirst('#menu'); }, cam, step: n => X.fl_step(H, n), get S() { return S; }, get things() { return bd; }, play, cmd, title, choose, aimAt, get scale() { return scale; }, set scale(v) { scale = v; }, put };
}
