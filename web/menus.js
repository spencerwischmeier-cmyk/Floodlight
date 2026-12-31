// Every screen outside the fight: title, settings, how to play, pause, upgrades, nightfall and dawn cards, and the ends of a run.
const svg = (p, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const ICO = {
  sup: '<path d="M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9"/>', scr: '<path d="M9 3h6l1 4 4 2-1 5 2 4-5 3-4-2-5 2-3-5 2-4-2-5 4-1z"/>',
  night: '<path d="M20 14A8.500 8.500 0 0110 4a8.500 8.500 0 1010 10z"/>', crew: '<path d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-5 4-7 8-7s8 2 8 7"/>', hq: '<path d="M12 3l8 3v6c0 5-3.500 7.500-8 9-4.500-1.500-8-4-8-9V6z"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5"/>', book: '<path d="M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14"/>', down: '<path d="M12 4v11M7 10.500l5 5 5-5M5 20h14"/>',
  skull: '<path d="M5 11a7 7 0 0114 0c0 3-1 4-2.500 5v3.500h-9V16C6 15 5 14 5 11zM9.500 11v1.500M14.500 11v1.500M12 16.500v3"/>', time: '<path d="M12 21a8.500 8.500 0 100-17 8.500 8.500 0 000 17zM12 7.500V12.500l3.500 2"/>', bldg: '<path d="M4 21V9l8-5 8 5v12zM9 21v-6h6v6"/>', star: '<path d="M12 3.500l2.600 5.600 6 .7-4.500 4.100 1.200 6L12 17l-5.300 2.900 1.200-6L3.400 9.800l6-.7z"/>',
  wrench: '<path d="M15 4a5 5 0 00-5 6.500L4 16.500 7.500 20l6-6A5 5 0 0020 9l-3 2.500-3-1.500-.5-3z"/>', broken: '<path d="M4 21V8l5-3 2 6-2 3 3 7M12 21l1-8 3-3-1-4 5 3v12z"/>', tick: '<path d="M5 12.500l4.500 4.500L19 7"/>',
  clear: '<path d="M20 14A8.500 8.500 0 0110 4a8.500 8.500 0 1010 10zM17 3v4M15 5h4"/>', harvest: '<path d="M12 19a7 7 0 100-14 7 7 0 000 14zM3 21h18"/>', fog: '<path d="M4 7h11M8 11h12M4 15h13M9 19h10"/>', rain: '<path d="M7 14a4 4 0 010-8 5.500 5.500 0 0110.500 1.500A3.500 3.500 0 0117 14zM8 17l-1 3M12.500 17l-1 3M17 17l-1 3"/>', storm: '<path d="M7 13a4 4 0 010-8 5.500 5.500 0 0110.500 1.500A3.500 3.500 0 0117 13M13 11l-3 5h4l-2.500 5"/>', snow: '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500"/>', blood: '<path d="M12 20a8 8 0 100-16 8 8 0 000 16zM8.500 9.500l2 2M14 8l1 3M11 15.500l4-1"/>'
};
const UPI = ['<path d="M8 21V9c0-3 2-5 4-6 2 1 4 3 4 6v12zM8 16h8M8 19h8"/>', '<path d="M5 7h3v10H5zM10.500 7h3v10h-3zM16 7h3v10h-3zM3 20.500h18M3 4h13M13 1.500L16 4l-3 2.500"/>', '<path d="M12 19a7 7 0 100-14 7 7 0 000 14zM12 2v6M12 16v6M2 12h6M16 12h6"/>', '<path d="M4 5h16v14H4zM4 12h16M12 5v7M8 12v7M16 12v7"/>', '<path d="M2 7h11v9H2zM13 10h4.500L21 13v3h-8M6 19.500a2 2 0 100-4 2 2 0 000 4zM17 19.500a2 2 0 100-4 2 2 0 000 4z"/>', '<path d="M8 10a4 4 0 118 0M5 10a7 7 0 1114 0M12 10v5M9 21v-4a3 3 0 016 0v4z"/>'];
// What each level gives, worded for the plate.
const GAIN = [['Damage', 20], ['Fire rate', 12], ['Range', 10], ['Wall strength', 40], ['Income', 30], ['Strike power', 20]];
const SKY = { clear: 'Clear sky', harvest: 'Harvest moon', fog: 'Fog', rain: 'Rain', storm: 'Storm', snow: 'Snow', blood: 'Blood moon' };
const chip = (i, t, c = '') => `<span class="chip ${c}">${svg(ICO[i])}${t}</span>`, plural = (n, a, b = a + 's') => `${fmt(n)} ${n === 1 ? a : b}`;
const listed = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;

// ── Choices the player keeps ────────────────────────────────────────────────
const opts = { shake: true, big: false, ...(store.get('options') || {}) };
const keepOpts = () => { store.set('options', opts); document.documentElement.classList.toggle('big', opts.big); }; keepOpts();
// Sound.level steps a volume, sends it to its bus and saves it. While v is pinned in Sound.vol, any value goes the same way.
function setVol(k, v) { const o = Sound.vol, pin = { enumerable: true, configurable: true }; v = clamp(Math.round(v * 100) / 100, 0, 1); Object.defineProperty(o, k, { ...pin, get: () => v, set() {} }); try { Sound.level(k); } finally { Object.defineProperty(o, k, { ...pin, value: v, writable: true }); } }

// ── Which sheet is open, and where the focus sits ───────────────────────────
const SHEETS = ['ask', 'how', 'set', 'lab', 'pause'], from = {}; let kind = '', guard = 0, backs = null;
const topSheet = () => { for (const i of SHEETS) { const e = $('#' + i); if (!e.hidden) return e; } return playing || $('#title').hidden ? null : $('#title'); };
const stops = e => [...e.querySelectorAll('button,input')].filter(b => !b.disabled && b.offsetParent);
const current = e => { const l = stops(e); return l.includes(sel) ? sel : l.includes(document.activeElement) ? document.activeElement : null; };
function hold(e) { if (!e) return; select(e); e.focus({ preventScroll: true }); if (!e.closest('#title')) e.scrollIntoView({ block: 'nearest' }); }
function show(id, first) { const e = $('#' + id); if (e.hidden) { const t = topSheet(); from[id] = t && current(t); } e.hidden = false; e.scrollTop = 0; $('#toast').classList.remove('show'); hold(first && e.querySelector(first) || stops(e)[0]); }
function hide(id) { $('#' + id).hidden = true; const f = from[id], t = topSheet(); from[id] = null; if (!t) { select(null); document.activeElement?.blur?.(); return; } hold(f && f.isConnected && f.offsetParent ? f : stops(t)[0]); }
function back() { const t = topSheet(); if (!t || t.id === 'title') return; Sound.play('tap'); if (t.id === 'ask') { hide('ask'); backs?.(); } else if (t.id === 'lab') lab(false); else if (t.id === 'pause') { if (kind === 'pause') menu(); else if (!ended) hide('pause'); } else hide(t.id); }
for (const i of ['set', 'how']) $(`#${i} [data-x]`).onclick = back;
// The nearest control in the direction pressed; a slider or a switch takes left and right for itself.
function go(dx, dy) {
  const t = topSheet(), l = stops(t), c = current(t); if (!c) return hold(l[0]);
  if (dx && c.type === 'range') { c.value = +c.value + dx * 5; c.dispatchEvent(new Event('input')); return; }
  const a = c.getBoundingClientRect(), ax = (a.left + a.right) / 2, ay = (a.top + a.bottom) / 2; let best = null, low = 1e9;
  for (const e of l) { if (e === c) continue; const r = e.getBoundingClientRect(), gap = dx > 0 ? r.left - a.right : dx < 0 ? a.left - r.right : dy > 0 ? r.top - a.bottom : a.top - r.bottom; if (gap < -6) continue;
    const off = dx ? Math.max(0, Math.max(r.top, a.top) - Math.min(r.bottom, a.bottom)) : Math.max(0, Math.max(r.left, a.left) - Math.min(r.right, a.right)), side = dx ? Math.abs((r.top + r.bottom) / 2 - ay) : Math.abs((r.left + r.right) / 2 - ax); if (dx && off > 0) continue; const k = gap + off * 3 + side * .2; if (k < low) { low = k; best = e; } }
  if (best && best !== c) { hold(best); Sound.play('tap'); }
}
let rest = 0, lastDir = '', hadPad = false;
function menuPad(b, hit, lx, ly, dt) {
  const t = topSheet(); if (!t) return false;
  const dx = (b[15] || lx > .6) - (b[14] || lx < -.6), dy = dx ? 0 : (b[13] || ly > .6) - (b[12] || ly < -.6), d = `${dx},${dy}`; rest -= dt; if (!hadPad) { hadPad = true; lastDir = d; rest = .36; } // The first push only shows where the focus is.
  if (!dx && !dy) lastDir = ''; else if (d !== lastDir || rest <= 0) { rest = d !== lastDir ? .36 : sel?.type === 'range' ? .07 : .15; lastDir = d; go(dx, dy); }
  if (!current(t) || !sel) hold(current(t) || stops(t)[0]);
  if (hit(4) || hit(5)) t.querySelector(`.seg button:${hit(4) ? 'first' : 'last'}-child`)?.click();
  if (performance.now() < guard) return true;
  if (hit(0)) { const c = current(t); if (c && c.type !== 'range') c.click(); } else if (hit(1)) back(); else if (hit(9) && t.id === 'pause') back(); else if ((hit(8) || hit(17)) && t.id === 'lab') back();
  return true;
}
addEventListener('keydown', e => {
  const t = topSheet(); if (!t || e.metaKey || e.ctrlKey || e.altKey) return; Sound.start(); if (pad) usePad(false); const k = e.key, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k], c = current(t); e.stopImmediatePropagation();
  hadPad = false; if (d) { if (!(d[0] && c?.type === 'range')) { e.preventDefault(); go(...d); } }
  else if (k === 'Tab') { e.preventDefault(); const l = stops(t), i = l.indexOf(c); hold(l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length]); }
  else if (e.repeat) return; else if (k === 'Escape' || (t.id === 'pause' && k.toLowerCase() === 'p') || (t.id === 'lab' && k.toLowerCase() === 'u')) { e.preventDefault(); back(); }
  else if ((k === 'Enter' || k === ' ') && c !== document.activeElement) { e.preventDefault(); c ? c.click() : hold(stops(t)[0]); }
}, true);
const KEY = { x: '<path d="M7 7l10 10M17 7L7 17"/>', o: '<path d="M12 18a6 6 0 100-12 6 6 0 000 12z"/>', s: '<path d="M6.500 6.500h11v11h-11z"/>', t: '<path d="M12 6l6.500 11h-13z"/>' }, glyph = k => KEY[k] ? `<kbd class="ps ${k}"><svg viewBox="0 0 24 24">${KEY[k]}</svg></kbd>` : `<kbd>${k}</kbd>`;
$('#padhint').innerHTML = `<span>${glyph('x')}Select</span><span class="b">${glyph('o')}Back</span>`;

// ── Title ───────────────────────────────────────────────────────────────────
// What a dawn save says about itself: see save() in main.blood. Null when it does not read cleanly.
function peek(d) { try { const n = d[13], at = 14 + d[12] * 6; if (!(d.length >= at + n * 4)) return null; let room = 0, used = 0, hq = 0; for (let i = 0; i < n; i++) { const o = at + i * 4, k = KIND[d[o]]; if (k.crew > 0) room += k.crew; else used -= k.crew; if (!d[o]) hq = d[o + 3] / (k.hp * (1 + d[9] * .15)); } return { day: d[1], room, used, hq: clamp(hq, 0, 1), sky: Weather.night(d[1]) }; } catch { return null; } }
function drawTitle(msg) {
  for (const i of ['set', 'how', 'ask']) $('#' + i).hidden = true; $('#card').hidden = true; $('#toast').classList.remove('show'); const s = saved && peek(saved);
  $('#menu').innerHTML = (saved ? `<button class="go main" data-g="load"><b>Continue</b><small>${s ? chip('night', `Night ${s.day}`) + chip('crew', `${s.used}/${s.room}`) + chip('hq', `Post ${Math.round(s.hq * 100)}%`) + chip(s.sky, SKY[s.sky]) : `Dawn before night ${saved[1]}`}</small></button>` : '')
    + `<button class="go ${saved ? '' : 'main'}" data-g="0"><b>Ten nights</b><small>${best.night ? (best.night >= 10 ? 'Best: all ten held' : `Best: night ${best.night}`) : 'Start with a small post and build it up'}</small></button>`
    + `<button class="go" data-g="1"><b>Siege</b><small>${best.siege ? `Best: ${clock(best.siege)} held, ${fmt(best.kills)} killed` : 'A finished fortress. The horde never stops.'}</small></button>`
    + `<button class="util" data-m="set">${svg(ICO.gear)}Settings</button><button class="util" data-m="how">${svg(ICO.book)}How to play</button>`;
}
$('#menu').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.m) { Sound.play('tap'); return b.dataset.m === 'set' ? settings() : howTo(); } if (!b.dataset.g) return;
  if (b.dataset.g === 'load') play(0, saved); else if (b.dataset.g === '0' && saved) ask('Start a new campaign?', `Your post at night ${saved[1]} will be replaced by the new one at its first dawn.`, 'Start again', () => play(0), 'Keep my post'); else play(+b.dataset.g); };
// One clear question. The safe answer has the focus.
function ask(h, p, yes, f, no = 'Cancel') { $('#ask h2').textContent = h; $('#ask p').textContent = p; backs = null; $('#askRow').innerHTML = `<button class="btn main">${no}</button><button class="btn warn">${yes}</button>`; const [n, y] = $('#askRow').children; n.onclick = back; y.onclick = () => { Sound.play('tap'); hide('ask'); f(); }; show('ask'); }

// ── Settings ────────────────────────────────────────────────────────────────
function settings() { drawOpts(); show('set', '#opts input'); }
function drawOpts() {
  const knob = (k, t) => `<label class="opt"><span>${t}</span><input type="range" min="0" max="100" step="5" data-v="${k}" value="${Math.round(Sound.vol[k] * 100)}" aria-label="${t} volume"><output></output></label>`, flip = (k, t, s) => `<div class="opt"><span>${t}<small>${s}</small></span><div class="seg two" data-o="${k}"><button data-w="1">On</button><button data-w="">Off</button></div></div>`;
  $('#opts').innerHTML = `<div>${knob('music', 'Music')}${knob('effects', 'Effects')}${knob('radio', 'Radio')}</div><div><div class="opt"><span>Graphics</span><div class="seg" id="gfx"><button data-q="auto">Auto</button><button data-q="high">High</button><button data-q="low">Low</button></div></div>${flip('shake', 'Camera shake', '')}${flip('big', 'Larger text', '')}<div class="opt"><span>Progress</span><button class="btn thin warn" id="wipe">Reset progress</button></div></div>`;
  $$('#opts input').forEach(i => { const out = i.nextElementSibling, k = i.dataset.v, paint = () => { i.style.setProperty('--v', i.value / 100); out.textContent = +i.value ? `${i.value}%` : 'Off'; }; paint(); let t; i.oninput = () => { setVol(k, i.value / 100); paint(); clearTimeout(t); t = setTimeout(() => k === 'radio' ? Sound.say('up', 2, 0) : k === 'effects' && Sound.play('tap'), 160); }; });
  $('#gfx').onclick = e => { const b = e.target.closest('button'); if (!b) return; Sound.play('tap'); if (b.dataset.q !== gfx) graphics(b.dataset.q); marked(); };
  $$('#opts [data-o]').forEach(s => s.onclick = e => { const b = e.target.closest('button'); if (!b) return; Sound.play('tap'); opts[s.dataset.o] = !!b.dataset.w; keepOpts(); marked(); });
  $('#wipe').disabled = !saved && !best.night && !best.siege; $('#wipe').onclick = () => { Sound.play('tap'); ask('Reset progress?', 'This clears your saved post and your best results. It cannot be undone. Settings stay as they are.', 'Clear it all', () => { saved = null; best = {}; run.dawn = false; for (const k of ['save', 'best', 'hints']) store.set(k, null); $('#wipe').disabled = true; if (!playing) { const was = sel; drawTitle(); dispatchEvent(new Event('floodlight:title')); select(was); } hold($('#opts input')); toast('Progress cleared'); }, 'Keep it'); };
  marked();
}
function marked() { $$('#gfx button').forEach(b => b.classList.toggle('on', b.dataset.q === gfx)); $$('#opts [data-o]').forEach(s => [...s.children].forEach(b => b.classList.toggle('on', !!b.dataset.w === opts[s.dataset.o]))); }

// ── How to play ─────────────────────────────────────────────────────────────
const STEPS = [[10, 'Put guns behind the wall', 'The moon marker shows the side tonight\u2019s horde comes from.'], [1, 'Give them a crew', 'Guns and works need people. Tents hold 6, cabins hold 18.'], [3, 'Keep supplies coming', 'Depots bring supplies. Scrapyards bring scrap for bigger guns and upgrades.'], [6, 'Make power', 'Lamps, coils and cannons need it. Run short and all of them weaken.'], [5, 'Mend the wall', 'A repair bay fixes everything within 26\u00a0m, even at night.'], [-1, 'Call strikes at night', 'Strikes cost supplies and need time between calls.']];
const HANDS = [['Touch', [['Move the view', 'Drag'], ['Zoom and turn', 'Two fingers'], ['Build', 'Pick a card, then tap the ground'], ['Lay a wall', 'Pick a wall, then drag'], ['Sell', 'Tap a building, then Sell'], ['Strike', 'Pick it, touch the target, lift'], ['Airstrike', 'Drag along the line to bomb'], ['Jump to a fight', 'Tap its marker or the map']]],
  ['Controller', [['Move the view', ['Left stick']], ['Turn and zoom', ['Right stick']], ['Change tab', ['L1', 'R1']], ['Pick a building', ['\u25C0', '\u25B6']], ['Pick a strike', ['L2', 'R2']], ['Place or fire', ['x']], ['Cancel', ['o']], ['Sell', ['s']], ['Start night, find the attack', ['t']], ['Upgrades', ['Create']], ['Game speed', ['L3']], ['Pause', ['Options']]]],
  ['Keyboard', [['Move the view', ['W', 'A', 'S', 'D']], ['Turn', ['Q', 'E']], ['Zoom', ['Wheel']], ['Change tab', ['1', 'to', '5']], ['Pick a building', ['Z', 'X', 'C', 'V', 'B']], ['Pick a strike', ['J', 'K', 'L', ';']], ['Start night', ['N']], ['Find the attack', ['Y']], ['Upgrades', ['U']], ['Pause', ['Esc']]]]];
let page = 0, hand = 0;
function howTo(p = 0) { hand = pad ? 1 : matchMedia('(pointer:coarse)').matches ? 0 : 2; page = p; drawHow(); show('how', '#howTabs .on'); }
function drawHow() {
  $$('#howTabs button').forEach((b, i) => b.classList.toggle('on', i === page)); const box = $('#howBody'); box.className = page ? 'hands' : 'steps';
  if (!page) { box.innerHTML = STEPS.map(([k, h, t]) => `<div class="step"><div class="pic">${k < 0 ? svg(STRIKES[2][2]) : ''}</div><div><b>${h}</b><p>${t}</p></div></div>`).join(''); STEPS.forEach(([k], i) => { if (k < 0 || !icons[k]) return; const c = document.createElement('canvas'); c.width = c.height = 288; c.getContext('2d').drawImage(icons[k], 0, 0); box.children[i].firstChild.append(c); }); return; }
  box.innerHTML = `<div class="seg" id="hand">${HANDS.map((h, i) => `<button data-d="${i}" class="${i === hand ? 'on' : ''}">${h[0]}</button>`).join('')}</div><dl>${HANDS[hand][1].map(([a, b]) => `<div><dt>${a}</dt><dd>${Array.isArray(b) ? b.map(k => k === 'to' ? 'to' : glyph(k)).join('') : b}</dd></div>`).join('')}</dl>`;
  $('#hand').onclick = e => { const b = e.target.closest('button'); if (b) { hand = +b.dataset.d; Sound.play('tap'); drawHow(); hold($(`#hand [data-d="${hand}"]`)); } };
}
$('#howTabs').onclick = e => { const b = e.target.closest('button'); if (b) { page = +b.dataset.h; Sound.play('tap'); drawHow(); hold(b); } };

// ── Upgrades ────────────────────────────────────────────────────────────────
$('#bMenu').onclick = () => menu(); $('#bLab').onclick = () => lab(true); $('#labX').onclick = () => lab(false);
function lab(open) { if (open === !$('#lab').hidden || (open && (!playing || ended || topSheet()))) return; paused = open; Sound.dim(open); if (open) { S = [...pack(7)[1]]; drawLab(); show('lab', '#ups button'); } else hide('lab'); }
function drawLab(bought = -1) {
  const lack = (have, cost) => have < cost;
  $('#lab .purse').innerHTML = `${chip('sup', fmt(S[0]))}${chip('scr', fmt(S[1]))}`;
  $('#ups').innerHTML = UPS.map((u, i) => { const l = S[33 + i], max = l >= 3, a = S[39 + i], c = S[45 + i], ps = lack(S[0], a), pc = lack(S[1], c), poor = !max && (ps || pc), [g, n] = GAIN[i];
    return `<button data-u="${i}" class="${max ? 'max' : poor ? 'poor' : 'can'}${i === bought ? ' bought' : ''}"><span class="art">${svg(UPI[i])}<u>${[0,1,2].map(j => `<i class="${j < l ? 'f' : ''}${i === bought && j === l - 1 ? ' new' : ''}"></i>`).join('')}</u></span><span class="txt"><b>${u[0]}</b><em>${g}</em><em>+${n * l}%${max ? '' : `<s></s><strong>+${n * (l + 1)}%</strong>`}</em>${i === 5 ? `<em class="sub">Ready ${15 * Math.min(3, l + 1)}% sooner</em>` : ''}</span><span class="cost">${max ? `${svg(ICO.tick)}Complete` : `<span class="${ps ? 'no' : ''}">${svg(ICO.sup)}${fmt(a)}</span><span class="${pc ? 'no' : ''}">${svg(ICO.scr)}${fmt(c)}</span><q>${ps ? `${fmt(Math.ceil(a - S[0]))} short` : pc ? `${fmt(Math.ceil(c - S[1]))} scrap short` : 'Buy'}</q>`}</span></button>`; }).join('');
}
$('#ups').onclick = e => { const b = e.target.closest('button'); if (!b) return; const at = +b.dataset.u, r = cmd(3, at); if (r) { Sound.play('no'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); return; } S = [...pack(7)[1]]; drawLab(at); hold($(`#ups [data-u="${at}"]`)); navigator.vibrate?.(12); };

// ── Pause ───────────────────────────────────────────────────────────────────
function sheet(h, p, btns, o = {}) { const e = $('#pause'), had = !e.hidden; kind = o.kind || ''; e.className = `sheet ${o.cls || ''}`; e.querySelector('h2').textContent = h; e.querySelector('p').textContent = p; $('#pMore').innerHTML = o.more || ''; $('#pRow').replaceChildren(...btns.filter(Boolean).map(([t, f, m]) => { const b = document.createElement('button'); b.className = 'btn' + (m ? ' main' : ''); b.textContent = t; b.onclick = () => { Sound.play('tap'); f(b); }; return b; })); if (had) hold(stops($('#pRow'))[0]); else show('pause', '#pRow button'); }
const facts = l => `<div class="facts">${l.map(([i, t, v, c]) => `<div class="${c || ''}">${svg(ICO[i])}<small>${t}</small><b>${v}</b></div>`).join('')}</div>`;
const lasted = () => S[16] ? S[17] : pack(10)[1][5]; // Simulated seconds: the siege clock, or the whole campaign with the days before this session.
function menu() {
  if (!playing || ended) return; if (!$('#pause').hidden) { hide('pause'); paused = false; Sound.dim(false); return; } if (topSheet()) return;
  paused = true; Sound.hush(); Sound.dim(true); S = [...pack(7)[1]]; const cool = [0,1,2,3].map(i => [S[21 + i], STRIKES[i][0]]), ready = cool.filter(c => c[0] <= 0), next = cool.sort((a, b) => a[0] - b[0])[0], siege = S[16], since = lasted() - run.t0 > 20;
  const leave = (h, yes, f) => () => since || siege ? ask(h, siege ? 'Siege runs are not saved. This one ends here.' : run.dawn ? `What you did since the dawn before night ${saved?.[1] ?? S[8]} will be lost.` : 'Nothing is saved until the first dawn, so this post will be lost.', yes, f, 'Stay') : f();
  sheet('Paused', siege ? 'Siege runs are not saved.' : 'The game saves itself at every dawn.', [['Resume', () => menu(), 1], ['Settings', settings], ['How to play', () => howTo()], [siege ? 'Restart the siege' : run.dawn ? 'Restart from dawn' : 'Restart', leave(siege ? 'Restart the siege?' : run.dawn ? 'Restart from dawn?' : 'Restart?', 'Restart', () => siege ? play(1) : run.dawn && saved ? play(0, saved) : play(0))], ['Main menu', leave('Leave for the main menu?', 'Leave', () => title())]],
    { kind: 'pause', cls: 'paused', more: facts([siege ? ['time', 'Held for', clock(S[17])] : ['night', S[9] ? 'Night' : 'Day', S[8]], siege ? ['hq', 'Command post', `${Math.ceil(S[20] * 100)}%`] : ['time', 'Time held', clock(lasted())], ['skull', 'Killed', fmt(S[14])], ['star', ready.length ? 'Strikes ready' : `${next[1]} ready in`, ready.length ? `${ready.length} of 4` : `${Math.ceil(next[0])}s`]]) });
}

// ── The story of this run: what fell and where, for the cards and the debrief ─
let run = { dawn: false, t0: 0, broke: [], gone: {}, dim: 0 };
function newRun(mode, dawn) { run = { mode, dawn, t0: pack(10)[1][5] || 0, broke: new Array(8).fill(0), hits: new Array(8).fill(0), gone: {}, tonight: {}, dim: 0, need: 0, made: 0, hint: 0, guns: 0 }; for (const i of SHEETS) $('#' + i).hidden = true; $('#card').hidden = true; select(null); }
function story(t, v, x, z) { if (t === 3) run.hits[v]++; else if (t === 4) { run.gone[v] = (run.gone[v] || 0) + 1; run.tonight[v] = (run.tonight[v] || 0) + 1; if (v === 8 || v === 9) run.broke[side(Math.atan2(z - 128, x - 128))]++; } }
const sideName = i => SIDES[i].toLowerCase(), count = f => { let n = 0; for (let i = 0; i < bd[0]; i++) if (f(bd[1][i * 8 + 2], bd[1][i * 8 + 4])) n++; return n; };
let cardT; function card(h, lines, cls) { const e = $('#card'); clearTimeout(cardT); e.hidden = true; e.className = cls; e.innerHTML = `<b>${h}</b><p>${lines.join('')}</p>`; void e.offsetWidth; e.hidden = false; $('#toast').classList.remove('show'); cardT = setTimeout(() => { e.classList.add('out'); cardT = setTimeout(() => e.hidden = true, 260); }, 2500); }
function nightCard(n) { run.tonight = {}; const w = [...new Set(Array.from({ length: S[51] }, (_, i) => sideName(side(S[52 + i]))))], sky = Weather.night(n); card(`Night ${n}`, [`<span class="chip">${fmt(S[13])} coming from ${w.length > 3 ? 'every side' : 'the ' + listed(w)}</span>`, chip(sky, SKY[sky])], 'dusk'); }
function dawnCard(v) { run.dawn = true; const g = run.tonight, walls = (g[8] || 0) + (g[9] || 0), other = Object.keys(g).reduce((n, k) => n + (k < 8 || k > 9 ? g[k] : 0), 0), hurt = count((k, h) => h < .98), bay = count(k => k === 5), lost = [walls && plural(walls, 'wall section'), other && plural(other, 'building')].filter(Boolean);
  card('Dawn', [chip('sup', `${fmt(v)} supplies recovered`), lost.length ? chip('broken', `${listed(lost)} lost`, 'bad') : chip('hq', 'Nothing lost'), hurt ? chip('wrench', bay ? `${fmt(hurt)} under repair` : `${fmt(hurt)} damaged, no repair bay`, bay ? '' : 'bad') : ''], 'dawn'); }
// Twice a second: how long the power ran short, and the first-day hints.
let hints = store.get('hints') || 0; const hintsOff = () => { hints = 3; store.set('hints', 3); };
setInterval(() => {
  if (!playing || paused || ended || S.length < 60) return; if (S[5] > S[4]) { if (S[9]) run.dim += .5; run.need = S[5]; run.made = S[4]; }
  if (hints >= 3 || run.mode || S[8] !== 1 || run.dawn) return; if (S[9]) return hintsOff(); run.hint += .5; run.guns = count(k => k >= 10 && k !== 11);
  if ($('#toast').classList.contains('show')) return; run.had ??= run.guns; const placed = run.guns - run.had;
  if (hints === 0 && placed <= 0 && run.hint > 7) { hints = 1; toast(pad ? 'Press R1 for a gun, aim just inside the wall, then press \u2715.' : 'Pick Gun nest below, then tap just inside the wall.', false, 5); }
  else if (hints <= 1 && placed > 0) { hints = 2; run.wait = run.hint; toast(`${plural(Math.max(0, S[2] - S[3]), 'crew member')} left for more guns. Tents bring more.`, false, 4); }
  else if (hints === 2 && run.hint - run.wait > 14) { hintsOff(); toast(pad ? 'Ready early? \u25B3 starts the night.' : 'Ready early? Start night brings them now.', false, 4); }
}, 500);

// ── The ends of a run ───────────────────────────────────────────────────────
// One line of advice from what really happened, most telling first.
function advice() {
  const guns = count(k => k >= 10 && k !== 11), worst = run.broke.indexOf(Math.max(...run.broke)), n = run.broke[worst];
  if (run.dim > 6) return `Power ran short: ${run.need} needed, ${run.made} made. Build another generator before the next big gun.`;
  if (S[0] > (S[16] ? 2500 : 700)) return `${fmt(S[0])} supplies were left unspent. Turn them into guns, or call strikes when a wall starts to go.`;
  if (!count(k => k === 5) && !run.gone[5]) return `Nothing was mending the wall. A repair bay fixes everything within 26\u00a0m, even at night.`;
  if (n > 2) return `The ${sideName(worst)} wall broke first, with ${plural(n, 'section')} gone. Double it up and put a mortar pit well behind it.`;
  if (guns < 6) return `Only ${plural(guns, 'gun was', 'guns were')} left standing. Build more on the side the moon marker shows.`;
  return S[33] + S[34] + S[35] < 3 ? 'Heavy rounds and Faster feeds help every gun you own. Buy one before the next night.' : 'Watch the red wall markers and drop a strike there before the wall gives way.';
}
function finish(won) {
  if (ended && !$('#pause').hidden) return; ended = true; paused = !!won; Sound.hush(); Sound.scene(won ? 'won' : 'lost'); guard = performance.now() + 700; for (const i of ['lab', 'set', 'how', 'ask']) $('#' + i).hidden = true; $('#pause').hidden = true; $('#card').hidden = true;
  S = [...pack(7)[1]]; const k = fmt(S[14]), t = lasted(), walls = count(b => b === 8 || b === 9), rest = Math.max(0, count(b => b && b !== 8 && b !== 9)), worst = run.broke.indexOf(Math.max(...run.broke)), where = run.broke[worst] > 2 ? `The ${sideName(worst)} wall gave way and the command post went down` : 'The command post went down', stood = ['bldg', 'Left standing', `${fmt(rest)} <small>and ${plural(walls, 'wall')}</small>`], tip = s => `<p class="tip"><b>Next time</b>${s}</p>`;
  if (S[16]) { const was = best.siege || 0, b = S[17] > was; if (b) { best.siege = S[17]; best.kills = S[14]; } store.set('best', best);
    sheet('The fortress fell', `${where} after ${clock(S[17])}.`, [['Siege again', () => play(1), 1], ['Main menu', () => title()]], { cls: 'end lost', more: facts([['time', 'Held for', clock(S[17])], ['skull', 'Killed', k], b ? ['star', was ? 'New best, was' : 'First run', was ? clock(was) : 'Set', 'best'] : ['star', 'Best', clock(was)], stood]) + tip(advice()) }); }
  else if (won) { best.night = Math.max(best.night || 0, 10); store.set('best', best);
    sheet('Ten nights held', 'The horde broke on your walls. You can keep going for as long as they stand.', [['Keep going', () => { cmd(6); ended = false; paused = false; hide('pause'); keep(); run.dawn = true; }, 1], ['Main menu', () => title()]], { cls: 'end won', more: facts([['night', 'Nights held', 10], ['skull', 'Killed', k], ['time', 'Time held', clock(t)], stood]) }); }
  else { const was = best.night || 0, n = S[8], b = n > was; best.night = Math.max(was, n); store.set('best', best); const retry = run.dawn && saved;
    sheet('The post fell', `${where} on night ${n}.`, [retry && [`Retry from dawn ${saved[1]}`, () => play(0, saved), 1], ['New game', () => saved && !run.dawn ? play(0) : retry ? ask('Start a new campaign?', `Your post at night ${saved[1]} will be replaced by the new one at its first dawn.`, 'Start again', () => play(0), 'Keep my post') : play(0), !retry], ['Main menu', () => title()]], { cls: 'end lost', more: facts([['night', 'Night reached', n], ['skull', 'Killed', k], ['time', 'Time held', clock(t)], b ? ['star', was ? 'New best, was' : 'First run', was ? `Night ${was}` : `Night ${n}`, 'best'] : ['star', 'Best', `Night ${was}`], stood]) + tip(advice()) }); }
}
