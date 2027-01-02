// Every screen outside the fight: title, settings, how to play, pause, upgrades, nightfall and dawn cards, and the ends of a run.
const svg = (p, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const ICO = {
  ...IC, // The battle panels' own set, so the same thing always has the same picture.
  night: '<path d="M20 14A8.500 8.500 0 0110 4a8.500 8.500 0 1010 10z"/>', hq: '<path d="M12 3l8 3v6c0 5-3.500 7.500-8 9-4.500-1.500-8-4-8-9V6z"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5"/>', book: '<path d="M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14"/>', down: '<path d="M12 4v11M7 10.500l5 5 5-5M5 20h14"/>',
  time: '<path d="M12 21a8.500 8.500 0 100-17 8.500 8.500 0 000 17zM12 7.500V12.500l3.500 2"/>', bldg: '<path d="M4 21V9l8-5 8 5v12zM9 21v-6h6v6"/>', star: '<path d="M12 3.500l2.600 5.600 6 .7-4.500 4.100 1.200 6L12 17l-5.300 2.900 1.200-6L3.400 9.800l6-.7z"/>',
  wrench: '<path d="M15 4a5 5 0 00-5 6.500L4 16.500 7.500 20l6-6A5 5 0 0020 9l-3 2.500-3-1.500-.5-3z"/>', broken: '<path d="M4 21V8l5-3 2 6-2 3 3 7M12 21l1-8 3-3-1-4 5 3v12z"/>', tick: '<path d="M5 12.500l4.500 4.500L19 7"/>',
};
// Difficulty in skulls: one to four of them lit.
const SKULL = '<path fill-rule="evenodd" d="M12 2C6.600 2 3 5.600 3 10.300c0 2.800 1.200 4.800 3 6.200v4.200c0 .7.500 1.300 1.300 1.300h1.900v-2.700h1.500V22h2.600v-2.700h1.500V22h1.900c.8 0 1.300-.6 1.300-1.300v-4.200c1.800-1.400 3-3.400 3-6.200C21 5.600 17.400 2 12 2zM8.300 8.700a2.300 2.300 0 100 4.600 2.300 2.300 0 000-4.600zM15.700 8.700a2.300 2.300 0 100 4.600 2.300 2.300 0 000-4.600zM12 13.300l-1.300 2.900h2.600z"/>';
const skulls = (d, all = true) => `<span class="skulls" aria-hidden="true">${[0, 1, 2, 3].filter(i => all || i <= d).map(i => `<svg viewBox="0 0 24 24" class="${i <= d ? 'f' : ''}">${SKULL}</svg>`).join('')}</span>`;
const tag = (i, t, c = '') => `<span class="chip ${c}">${svg(ICO[i])}${t}</span>`, plural = (n, a, b = a + 's') => `${fmt(n)} ${n === 1 ? a : b}`;
const listed = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;

// ── Choices the player keeps ────────────────────────────────────────────────
const opts = { shake: true, big: false, full: false, ...(store.get('options') || {}) };
const keepOpts = () => { store.set('options', opts); document.documentElement.classList.toggle('big', opts.big); }; keepOpts();
// Sound.level steps a volume, sends it to its bus and saves it. While v is pinned in Sound.vol, any value goes the same way.
function setVol(k, v) { const o = Sound.vol, pin = { enumerable: true, configurable: true }; v = clamp(Math.round(v * 100) / 100, 0, 1); Object.defineProperty(o, k, { ...pin, get: () => v, set() {} }); try { Sound.level(k); } finally { Object.defineProperty(o, k, { ...pin, value: v, writable: true }); } }

// ── Which sheet is open, and where the focus sits ───────────────────────────
const SHEETS = ['ask', 'how', 'set', 'unl', 'new', 'day', 'med', 'lab', 'pause'], from = {}; let kind = '', guard = 0, backs = null;
const topSheet = () => { for (const i of SHEETS) { const e = $('#' + i); if (!e.hidden) return e; } return playing || $('#title').hidden ? null : $('#title'); };
const stops = e => [...e.querySelectorAll('button,input')].filter(b => !b.disabled && b.offsetParent);
const current = e => { const l = stops(e); return l.includes(sel) ? sel : l.includes(document.activeElement) ? document.activeElement : null; };
function hold(e) { if (!e) return; select(e); e.focus({ preventScroll: true }); if (!e.closest('#title')) e.scrollIntoView({ block: 'nearest' }); }
function show(id, first) { const e = $('#' + id); if (e.hidden) { const t = topSheet(); from[id] = t && current(t); } e.hidden = false; e.scrollTop = 0; hushToasts(); hold(first && e.querySelector(first) || stops(e)[0]); }
function hide(id) { $('#' + id).hidden = true; const f = from[id], t = topSheet(); from[id] = null; if (!t) { select(null); document.activeElement?.blur?.(); return; } hold(f && f.isConnected && f.offsetParent ? f : stops(t)[0]); }
function back() { const t = topSheet(); if (!t || t.id === 'title') return; Sound.play('tap'); if (t.id === 'ask') { hide('ask'); backs?.(); } else if (t.id === 'lab') lab(false); else if (t.id === 'pause') { if (kind === 'pause') menu(); else if (!ended) hide('pause'); } else hide(t.id); }
for (const i of ['set', 'how', 'unl', 'new', 'day', 'med']) $(`#${i} [data-x]`).onclick = back;
// The nearest control in the direction pressed; a slider or a switch takes left and right for itself.
function go(dx, dy) {
  const t = topSheet(), l = stops(t), c = current(t); if (!c) return hold(l[0]);
  if (dx && c.type === 'range') { c.value = +c.value + dx * 5; c.dispatchEvent(new Event('input')); return; }
  const a = c.getBoundingClientRect(), ax = (a.left + a.right) / 2, ay = (a.top + a.bottom) / 2; let best = null, low = 1e9;
  for (const e of l) { if (e === c) continue; const r = e.getBoundingClientRect(), gap = dx > 0 ? r.left - a.right : dx < 0 ? a.left - r.right : dy > 0 ? r.top - a.bottom : a.top - r.bottom; if (gap < -6) continue;
    const off = dx ? Math.max(0, Math.max(r.top, a.top) - Math.min(r.bottom, a.bottom)) : Math.max(0, Math.max(r.left, a.left) - Math.min(r.right, a.right)), side = dx ? Math.abs((r.top + r.bottom) / 2 - ay) : Math.abs((r.left + r.right) / 2 - ax); if (dx && off > 0) continue; const k = gap + off * 3 + side * .2; if (k < low) { low = k; best = e; } }
  if (best && best !== c) { hold(best); Sound.play('tap'); } else if (dy) t.scrollBy({ top: dy * 90, behavior: 'smooth' }); // Nothing more to focus: move the page.
}
let rest = 0, lastDir = '', hadPad = false;
function menuPad(b, hit, lx, ly, dt) {
  const t = topSheet(); if (!t) return false;
  const dx = (b[15] || lx > .6) - (b[14] || lx < -.6), dy = dx ? 0 : (b[13] || ly > .6) - (b[12] || ly < -.6), d = `${dx},${dy}`; rest -= dt; if (!hadPad) { hadPad = true; lastDir = d; rest = .36; } // The first push only shows where the focus is.
  if (!dx && !dy) lastDir = ''; else if (d !== lastDir || rest <= 0) { rest = d !== lastDir ? .36 : sel?.type === 'range' ? .07 : .15; lastDir = d; go(dx, dy); }
  if (!current(t) || !sel) hold(current(t) || stops(t)[0]);
  if (hit(4) || hit(5)) { const l = [...(t.querySelector('.seg')?.children || [])], i = l.findIndex(b => b.classList.contains('on')) + (hit(4) ? -1 : 1); l[clamp(i, 0, l.length - 1)]?.click(); }
  if (performance.now() < guard) return true;
  if (hit(0)) { const c = current(t); if (c && c.type !== 'range') c.click(); } else if (hit(1)) back(); else if (hit(9) && t.id === 'pause') back(); else if ((hit(8) || hit(17)) && t.id === 'lab') back();
  return true;
}
addEventListener('keydown', e => {
  const t = topSheet(); if (!t || e.metaKey || e.ctrlKey || e.altKey) return; Sound.start(); if (pad) usePad(false); const k = e.key, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k], c = current(t); e.stopImmediatePropagation();
  hadPad = false; if (d) { if (!(d[0] && c?.type === 'range')) { e.preventDefault(); go(...d); } }
  else if (k === 'Tab') { e.preventDefault(); const l = stops(t), i = l.indexOf(c); hold(l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length]); }
  else if (e.repeat) return; else if (t.id === 'lab' && '123'.includes(k)) { e.preventDefault(); if (!labKept) pickPerk(+k - 1); } else if (k === 'Escape' || (t.id === 'pause' && k.toLowerCase() === 'p') || (t.id === 'lab' && k.toLowerCase() === 'u')) { e.preventDefault(); back(); }
  else if ((k === 'Enter' || k === ' ') && c !== document.activeElement) { e.preventDefault(); c ? c.click() : hold(stops(t)[0]); }
}, true);
$('#padhint').innerHTML = `<span>${glyph('x')}Select</span><span class="b">${glyph('o')}Back</span>`;

// ── Title ───────────────────────────────────────────────────────────────────
// What a dawn save says about itself: see save() in main.blood. Null when it does not read cleanly.
function peek(d) { try { const n = d[13], old = d[0] === 7301, w = old ? 4 : 5, at = (old ? 14 : 64) + d[12] * 6; if (!(d.length >= at + n * w)) return null; let room = 0, used = 0, hq = 0; for (let i = 0; i < n; i++) { const o = at + i * w, k = KIND[d[o]]; if (k.crew > 0) room += k.crew; else used -= k.crew; if (!d[o]) hq = d[o + 3] / (k.hp * (1 + d[9] * .15)); } return { day: d[1], room, used, hq: clamp(hq, 0, 1), sky: !old && d[63] ? `o${d[63]}` : Weather.night(d[1]), map: old ? 0 : d[61] || 0 }; } catch { return null; } }
function drawTitle(msg) {
  if (msg !== 1) { for (const i of ['set', 'how', 'ask', 'unl', 'new', 'day', 'med']) $('#' + i).hidden = true; $('#card').hidden = true; hushToasts(); } const put = $('#menu .slim'); const s = saved && peek(saved);
  $('#menu').innerHTML = (saved ? `<button class="go main" data-g="load"><b>Continue</b><small>${s ? tag('night', `Night ${s.day}`) + tag('crew', `${s.used}/${s.room}`) + tag('hq', `Post ${Math.round(s.hq * 100)}%`) + (s.map && MAPS[s.map] ? tag('range', MAPS[s.map][0]) : tag(s.sky, SKY[s.sky])) : `Dawn before night ${saved[1]}`}</small></button>` : '')
    + `<button class="go half ${saved ? '' : 'main'}" data-g="0"><b>Ten nights</b><small>${bestLine(game.diff) || 'Build up a small post'}</small></button>`
    + `<button class="tune" data-m="new" aria-label="Difficulty, battlefield and starting post"><b>${DIFFS[game.diff][0]}</b>${skulls(game.diff)}<i class="plaque">${game.map ? MAPS[game.map][0] : POSTS[game.post][0]}</i><small>${svg(ICO.gear)}Change</small></button>`
    + `<button class="go half" data-g="1"><b>Siege</b><small>${(s => s.secs ? `Best: ${clock(s.secs)} held` : 'The horde never stops')(reached(game.diff, 1))}</small></button>`
    + `<button class="go day" data-m="day"><b>Daily <span>challenge</span></b><small>${dayLine()}</small></button>`
    + `<div class="utils"><button class="util ${purse.seen < purse.pts ? 'fresh' : ''}" data-m="unl">${svg(ICO.star)}Unlocks<em>${GIFTS.filter(g => g.at <= purse.pts).length}/${GIFTS.length}</em></button><button class="util" data-m="med">${svg('<circle cx="12" cy="8.500" r="5.500"/><path d="M8.500 13L6.500 21.500l5.500-3 5.500 3L15.500 13"/>')}Medals<em>${medalN()}/${MEDALS.length}</em></button><button class="util" data-m="set">${svg(ICO.gear)}Settings</button><button class="util" data-m="how">${svg(ICO.book)}How to play</button></div>`; if (put && msg === 1) $('#menu .utils').append(put); $('#menu').prepend(menuLamp); lampTo($('#menu .main'));
}
// One lamp for the whole console: it slides to the switch in focus.
const menuLamp = document.createElement('i'); menuLamp.id = 'menuLamp';
function lampTo(b) { if (!b || !b.offsetParent) return; menuLamp.style.transform = `translate(${b.offsetLeft + 5}px,${b.offsetTop + b.offsetHeight / 2 - 11}px)`; menuLamp.classList.toggle('on', true); }
for (const t of ['focusin', 'pointerover']) $('#menu').addEventListener(t, e => lampTo(e.target.closest('button')));
$('#menu').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.m) { Sound.play('tap'); return { set: settings, how: () => howTo(), unl: unlocks, new: newGame, day: dailyPage, med: () => medalPage() }[b.dataset.m](); } if (!b.dataset.g) return;
  if (b.dataset.g === 'load') play(0, saved); else startNew(+b.dataset.g); };
const startNew = mode => mode === 0 && saved ? ask('Start a new campaign?', `Your post at night ${saved[1]} will be replaced by the new one at its first dawn.`, 'Start again', () => play(0), 'Keep my post') : play(mode);
// One clear question. The safe answer has the focus.
function ask(h, p, yes, f, no = 'Cancel') { $('#ask h2').textContent = h; $('#ask p').textContent = p; backs = null; $('#askRow').innerHTML = `<button class="btn main">${no}</button><button class="btn warn">${yes}</button>`; const [n, y] = $('#askRow').children; n.onclick = back; y.onclick = () => { Sound.play('tap'); hide('ask'); f(); }; show('ask'); }

// ── Settings ────────────────────────────────────────────────────────────────
function settings() { drawOpts(); show('set', '#opts input'); }
function drawOpts() {
  const knob = (k, t) => `<label class="opt"><span>${t}</span><input type="range" min="0" max="100" step="5" data-v="${k}" value="${Math.round(Sound.vol[k] * 100)}" aria-label="${t} volume"><output></output></label>`, flip = (k, t, s) => `<div class="opt"><span>${t}<small>${s}</small></span><div class="seg two" data-o="${k}"><button data-w="1">On</button><button data-w="">Off</button></div></div>`;
  $('#opts').innerHTML = `<div>${knob('music', 'Music')}${knob('effects', 'Effects')}${knob('radio', 'Radio')}</div><div><div class="opt"><span>Graphics</span><div class="seg" id="gfx"><button data-q="auto">Auto</button><button data-q="high">High</button><button data-q="low">Low</button></div></div>${flip('shake', 'Shake and rumble', '')}${flip('big', 'Larger text', '')}${phone() ? flip('full', 'Show all panels', '') : ''}<div class="opt"><span>Progress</span><button class="btn thin warn" id="wipe">Reset progress</button></div></div>`;
  $$('#opts input').forEach(i => { const out = i.nextElementSibling, k = i.dataset.v, paint = () => { i.style.setProperty('--v', i.value / 100); out.textContent = +i.value ? `${i.value}%` : 'Off'; }; paint(); let t; i.oninput = () => { setVol(k, i.value / 100); paint(); clearTimeout(t); t = setTimeout(() => k === 'radio' ? Sound.say('up', 2, 0) : k === 'effects' && Sound.play('tap'), 160); }; });
  $('#gfx').onclick = e => { const b = e.target.closest('button'); if (!b) return; Sound.play('tap'); if (b.dataset.q !== gfx) graphics(b.dataset.q); marked(); };
  $$('#opts [data-o]').forEach(s => s.onclick = e => { const b = e.target.closest('button'); if (!b) return; Sound.play('tap'); opts[s.dataset.o] = !!b.dataset.w; keepOpts(); marked(); });
  $('#wipe').disabled = !saved && !best.night && !best.siege && !purse.pts && !medalN() && !dayTop().s; $('#wipe').onclick = () => { Sound.play('tap'); ask('Reset progress?', 'This clears your saved post, your best results, medals, daily scores and everything you unlocked. It cannot be undone. Settings stay as they are.', 'Clear it all', () => { saved = null; best = {}; run.dawn = false; dropUnlocks(); dropMedals(); Object.assign(DAY, { res: {}, top: 0, run: null, free: null }); for (const k of ['save', 'best', 'hints', 'daily']) store.set(k, null); $('#wipe').disabled = true; if (!playing) { drawTitle(); $('#set').hidden = false; dispatchEvent(new Event('floodlight:title')); } hold($('#opts input')); toast('Progress cleared'); }, 'Keep it'); };
  marked();
}
function marked() { $$('#gfx button').forEach(b => b.classList.toggle('on', b.dataset.q === gfx)); $$('#opts [data-o]').forEach(s => [...s.children].forEach(b => b.classList.toggle('on', !!b.dataset.w === opts[s.dataset.o]))); }

// ── How to play ─────────────────────────────────────────────────────────────
const STEPS = [[10, 'Put guns behind the wall', 'The moon marker shows the side tonight\u2019s horde comes from.'], [1, 'Give them a crew', 'Guns and works need people. Tents hold 6, cabins hold 18.'], [3, 'Keep supplies coming', 'Depots bring supplies. Scrapyards bring scrap for bigger guns and upgrades.'], [6, 'Make power', 'Lamps and the big guns need it. Run short and all of them weaken.'], [5, 'Mend the wall', 'A repair bay fixes everything within 26\u00a0m, even at night.'], [-1, 'Call strikes at night', 'Strikes cost supplies and need time between calls.']];
const HANDS = [['Touch', [['Move the view', 'Drag'], ['Zoom and turn', 'Two fingers'], ['Build', 'Pick a card, then tap the ground'], ['Place exactly', 'Hold the ground, then drag'], ['Undo', 'The Undo key, for 5 seconds by day'], ['Go somewhere', 'Double tap'], ['Lay a wall', 'Pick a wall, then drag'], ['Sell', 'Tap a building, then Sell'], ['Man a gun, at night', 'Tap a gun nest, mortar or rail cannon'], ['Aim that gun', 'Drag anywhere, it fires by itself'], ['Strike', 'Pick it, touch the target, lift'], ['Airstrike, napalm', 'Drag along the line'], ['Bigger map', 'Hold the map']]],
  ['Controller', [['Move the view', ['ls']], ['Turn and zoom', ['rs']], ['Change tab', ['L1', 'R1']], ['Pick a building', ['dpad']], ['Pick a strike', ['L2', 'R2']], ['Place or fire', ['x']], ['Cancel', ['o']], ['Sell, undo', ['s']], ['Start night, find the attack', ['t']], ['Man the picked gun', ['t']], ['Aim and fire it', ['rs', 'R2']], ['Leave the gun', ['o']], ['Upgrades', ['pad']], ['Game speed', ['L3']], ['Bigger map', ['R3']], ['Pause', ['opt']]]],
  ['Keyboard', [['Move the view', ['W', 'A', 'S', 'D']], ['Turn', ['Q', 'E']], ['Zoom', ['Wheel']], ['Change tab', ['1', 'to', '5']], ['Pick a building', ['Z', 'X', 'C', 'V', 'B', '\u2026']], ['Pick a strike', ['J', 'K', 'L', ';', 'I', 'O', 'P']], ['Undo, by day', ['Ctrl', 'Z']], ['Start night', ['N']], ['Find the attack', ['Y']], ['Man the picked gun', ['Enter']], ['Fire it', ['F']], ['Leave the gun', ['Esc']], ['Upgrades', ['U']], ['Pause', ['Space']]]]];
const WORD = { ls: 'Left stick', rs: 'Right stick', L3: 'Press left stick', R3: 'Press right stick', pad: 'Touchpad', opt: 'Options', dpad: 'Left, right' };
let page = 0, hand = 0;
function howTo(p = 0) { hand = pad ? 1 : matchMedia('(pointer:coarse)').matches ? 0 : 2; page = p; drawHow(); show('how', '#howTabs .on'); }
function drawHow() {
  $$('#howTabs button').forEach(b => b.classList.toggle('on', +b.dataset.h === page)); const box = $('#howBody'); if (page > 1) return drawMore(page, box); box.className = page ? 'hands' : 'steps';
  if (!page) { box.innerHTML = STEPS.map(([k, h, t]) => `<div class="step"><div class="pic">${k < 0 ? svg(STRIKES[2][2]) : ''}</div><div><b>${h}</b><p>${t}</p></div></div>`).join(''); STEPS.forEach(([k], i) => { if (k < 0 || !icons[k]) return; const c = document.createElement('canvas'); c.width = c.height = 288; c.getContext('2d').drawImage(icons[k], 0, 0); box.children[i].firstChild.append(c); }); return; }
  box.innerHTML = `<div class="seg" id="hand">${HANDS.map((h, i) => `<button data-d="${i}" class="${i === hand ? 'on' : ''}">${h[0]}</button>`).join('')}</div><dl>${HANDS[hand][1].map(([a, b]) => `<div><dt>${a}</dt><dd>${tidy() && !hand && (a === 'Build' || a === 'Strike') ? `Tap ${a === 'Build' ? 'Build, pick a card, tap the ground' : 'Strikes, pick one, touch the target, lift'}` : Array.isArray(b) ? b.map(k => k === 'to' ? 'to' : hand === 1 ? (WORD[k] || '') + glyph(k) : `<kbd>${k}</kbd>`).join('') : b}</dd></div>`).join('')}</dl>`;
  $('#hand').onclick = e => { const b = e.target.closest('button'); if (b) { hand = +b.dataset.d; Sound.play('tap'); drawHow(); hold($(`#hand [data-d="${hand}"]`)); } };
}
$('#howTabs').onclick = e => { const b = e.target.closest('button'); if (b) { page = +b.dataset.h; Sound.play('tap'); drawHow(); hold(b); } };

$('#bMenu').onclick = () => menu(); // Upgrades are in perks.js.

// ── Pause ───────────────────────────────────────────────────────────────────
function sheet(h, p, btns, o = {}) { const e = $('#pause'), had = !e.hidden; e.querySelector('.sky').innerHTML = o.sky || ''; e.querySelector('.badges').innerHTML = o.badges || ''; kind = o.kind || ''; e.className = `sheet ${o.cls || ''}`; e.querySelector('h2').textContent = h; e.querySelector('p').textContent = p; $('#pMore').innerHTML = o.more || ''; $('#pRow').replaceChildren(...btns.filter(Boolean).map(([t, f, m]) => { const b = document.createElement('button'); b.className = 'btn' + (m ? ' main' : ''); b.textContent = t; b.onclick = () => { Sound.play('tap'); f(b); }; return b; })); if (had) hold(stops($('#pRow'))[0]); else show('pause', '#pRow button'); }
const facts = l => `<div class="facts">${l.map(([i, t, v, c]) => `<div class="${c || ''}">${svg(ICO[i])}<small>${t}</small><b>${v}</b></div>`).join('')}</div>`;
const lasted = () => S[16] ? S[17] : pack(10)[1][5]; // Simulated seconds: the siege clock, or the whole campaign with the days before this session.
function menu() {
  if (!playing || ended) return; if (!$('#pause').hidden) { hide('pause'); paused = false; Sound.dim(false); return; } if (topSheet()) return;
  paused = true; Sound.hush(); Sound.dim(true); S = [...pack(7)[1]]; const cool = STRIKES.map((_, i) => i).filter(sOpen).map(i => [sCool(i), STRIKES[i][0]]), all = cool.length, ready = cool.filter(c => c[0] <= 0), next = cool.sort((a, b) => a[0] - b[0])[0], siege = S[16], since = lasted() - run.t0 > 20;
  if (dayRun) return dayPause();
  const leave = (h, yes, f) => () => since || siege ? ask(h, siege ? 'Siege runs are not saved. This one ends here.' : run.dawn ? `What you did since the dawn before night ${saved?.[1] ?? S[8]} will be lost.` : 'Nothing is saved until the first dawn, so this post will be lost.', yes, () => { gone(); f(); }, 'Stay') : (gone(), f()), gone = () => { keepBest(); payRun(); };
  sheet('Paused', siege ? 'Siege runs are not saved.' : 'The game saves itself at every dawn.', [['Resume', () => menu(), 1], ...(tidy() ? [['Upgrades', () => { menu(); lab(true); }]] : []), ['Settings', settings], ['How to play', () => howTo()], [siege ? 'Restart the siege' : run.dawn ? 'Restart from dawn' : 'Restart', leave(siege ? 'Restart the siege?' : run.dawn ? 'Restart from dawn?' : 'Restart?', 'Restart', () => siege ? play(1) : run.dawn && saved ? play(0, saved) : play(0))], ['Main menu', leave('Leave for the main menu?', 'Leave', () => title())]],
    { kind: 'pause', cls: 'paused', more: facts([siege ? ['time', 'Held for', clock(S[17])] : ['night', S[9] ? 'Night' : 'Day', S[8]], siege ? ['hq', 'Command post', `${Math.ceil(S[20] * 100)}%`] : ['time', 'Time held', clock(lasted())], ['kill', 'Killed', fmt(S[14])], ['star', ready.length || !next ? 'Strikes ready' : `${next[1]} ready in`, ready.length || !next ? `${ready.length} of ${all}` : `${Math.ceil(next[0])}s`], ...(siege ? [['range', 'Out there', fmt(S[11])], ['time', 'Best', bestWas.secs ? clock(bestWas.secs) : 'None yet']] : [['hq', 'Command post', `${Math.ceil(S[20] * 100)}%`], [Weather.night(S[8]), S[9] ? 'Left tonight' : 'Coming tonight', fmt(S[9] ? S[11] + S[12] : S[13])]])]) + omenTip() });
}
const omenTip = () => OMEN[S[137]] && !S[16] ? `<p class="tip"><b>${OMEN[S[137]][0]}</b>${OMEN[S[137]].slice(1, 3).join(' ')}</p>` : '';
// A daily run has no way back to a dawn: leaving keeps it for later, and only a practice can start over.
function dayPause() {
  const q = daySpec(dayRun.n), at = DAY[dayRun.free ? 'free' : 'run']?.save[1];
  sheet('Paused', `Daily challenge, ${dayRun.free ? 'practice' : 'scored run'}.`, [['Resume', () => menu(), 1], tidy() && ['Upgrades', () => { menu(); lab(true); }], ['Settings', settings], ['How to play', () => howTo()], dayRun.free && ['New practice', () => ask('Start over?', 'This practice run ends here.', 'Start over', () => { payRun(); dayPlay(true); }, 'Stay')], ['Main menu', () => ask('Leave for the main menu?', at ? `This run waits at the dawn before night ${at}.` : 'Nothing is saved until the first dawn, so this run starts again.', 'Leave', () => { payRun(); title(); }, 'Stay')]],
    { kind: 'pause', cls: 'paused', more: facts([['night', S[9] ? 'Night' : 'Day', S[8]], ['star', 'Score so far', fmt(daySum(dayScore(Math.max(0, S[8] - 1), S[14], dayRun.hp, 0)))], ['kill', 'Killed', fmt(S[14])], ['hq', 'Command post', `${Math.ceil(S[20] * 100)}%`]]) + rulesOf(q.rules).map(r => `<p class="tip"><b>${r[0]}</b>${r[1]}</p>`).join('') + omenTip() });
}

// ── The story of this run: what fell and where, for the cards and the debrief ─
let run = { dawn: false, t0: 0, broke: [], gone: {}, dim: 0 };
function newRun(mode, dawn) { if (!dayGo) dayRun = null; run = { mode, dawn, t0: pack(10)[1][5] || 0, broke: new Array(8).fill(0), hits: new Array(8).fill(0), gone: {}, tonight: {}, dim: 0, need: 0, made: 0, hint: 0, guns: 0 }; for (const i of SHEETS) $('#' + i).hidden = true; $('#card').hidden = true; select(null); }
function story(t, v, x, z) { if ((t === 3 || t === 4) && !$('#card').hidden) dropCard(); if (t === 3) run.hits[v]++; else if (t === 4) { run.gone[v] = (run.gone[v] || 0) + 1; run.tonight[v] = (run.tonight[v] || 0) + 1; if (v === 8 || v === 9) run.broke[side(Math.atan2(z - 128, x - 128))]++; } }
const sideName = i => SIDES[i].toLowerCase(), count = f => { let n = 0; for (let i = 0; i < bd[0]; i++) if (f(bd[1][i * 8 + 2], bd[1][i * 8 + 4])) n++; return n; };
let cardT; const dropCard = () => { clearTimeout(cardT); $('#card').classList.add('out'); cardT = setTimeout(() => $('#card').hidden = true, 200); }; // Gone after two seconds, or as soon as a wall is hit.
function card(h, lines, cls, ms = 2000) { const e = $('#card'); clearTimeout(cardT); e.hidden = true; e.className = cls; e.innerHTML = `<div class="cp"><span class="dial">${svg(cls === 'dawn' ? '<circle cx="12" cy="12" r="4.500"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>' : ICO.night)}</span><b>${h}</b><p>${lines.join('')}</p></div>`; void e.offsetWidth; e.hidden = false; hushToasts(); cardT = setTimeout(dropCard, e.querySelector('.gold') ? 3400 : ms); }
function nightCard(n) { run.tonight = {}; const w = [...new Set(Array.from({ length: S[51] }, (_, i) => sideName(side(S[52 + i]))))], sky = skyNow(), odd = OMEN[S[137]]; card(`Night ${n}`, [`<span class="chip">${fmt(S[13])} coming from ${w.length > 3 ? 'every side' : 'the ' + listed(w)}</span>`, tag(sky, SKY[sky]), S[89] ? tag('kill', PLANS[S[89]][0]) : '', odd ? `<span class="odd">${odd[3]}</span>` : ''], 'dusk', odd ? 3400 : 2000); }
function dawnCard(v) { run.dawn = true; const g = run.tonight, walls = (g[8] || 0) + (g[9] || 0), other = Object.keys(g).reduce((n, k) => n + (k < 8 || k > 9 ? g[k] : 0), 0), hurt = count((k, h) => h < .98), bay = count(k => k === 5), lost = [walls && plural(walls, 'wall section'), other && plural(other, 'building')].filter(Boolean);
  card('Dawn', [tag('sup', `${fmt(v)} supplies recovered`), lost.length ? tag('broken', `${listed(lost)} lost`, 'bad') : tag('hq', 'Nothing lost'), ...mdTell().map(m => `<span class="chip gold">${medalPic(m)}Medal: ${m.name}</span>`), ...mapsNew().map(m => tag('range', `${MAPS[m][0]} battlefield open`, 'gold')), hurt ? tag('wrench', bay ? `${fmt(hurt)} under repair` : `${fmt(hurt)} damaged, no repair bay`, bay ? '' : 'bad') : ''], 'dawn'); }
// Twice a second: how long the power ran short, and the first-day hints.
let nudged = store.get('hints') || 0; const nudgedOff = () => { nudged = 3; store.set('hints', 3); };
setInterval(() => {
  if (!playing || paused || ended || S.length < 60) return; if (S[5] > S[4]) { if (S[9]) run.dim += .5; run.need = S[5]; run.made = S[4]; }
  if (nudged >= 3 || run.mode || S[8] !== 1 || run.dawn) return; if (S[9]) return nudgedOff(); run.hint += .5; run.guns = count(isGun);
  if (said.length) return; run.had ??= run.guns; const placed = run.guns - run.had;
  if (nudged === 0 && placed <= 0 && run.hint > 7) { nudged = 1; toast(pad ? 'Press R1 for a gun, aim just inside the wall, then press \u2715.' : tidy() ? 'Tap Build, pick Gun nest, then tap just inside the wall.' : 'Tap Guns, pick Gun nest, then tap just inside the wall.', false, 5); }
  else if (nudged <= 1 && placed > 0) { nudged = 2; run.wait = run.hint; toast(`${plural(Math.max(0, S[2] - S[3]), 'crew member')} left for more guns. Tents bring more.`, false, 4); }
  else if (nudged === 2 && run.hint - run.wait > 14) { nudgedOff(); toast(pad ? 'Ready early? \u25B3 starts the night.' : 'Ready early? Start night brings them now.', false, 4); }
}, 500);

// ── The painted sky over the ends of a run: dawn behind a wall that stood, or a red night over one that broke ─
function skyline(won) {
  let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, g = (id, l) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${l.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`, sx = 552, sy = won ? 176 : 180;
  let s = `<svg viewBox="0 0 900 260" preserveAspectRatio="xMidYMax slice"><defs>${won ? g('skA', [[0, '#16202f'], [.35, '#4a4456'], [.62, '#b9603c'], [.82, '#f7a94a'], [1, '#ffe09a']]) : g('skA', [[0, '#070408'], [.4, '#3a0f10'], [.72, '#8e2a14'], [1, '#f0702f']])}${g('skB', won ? [[0, '#3a2a26'], [1, '#17120f']] : [[0, '#2a0d0a'], [1, '#0b0504']])}<radialGradient id="skC"><stop stop-color="${won ? '#fff6d2' : '#ff8a5c'}"/><stop offset=".25" stop-color="${won ? '#ffdc8a' : '#e0502c'}" stop-opacity=".75"/><stop offset="1" stop-color="${won ? '#ffb347' : '#a02612'}" stop-opacity="0"/></radialGradient><radialGradient id="skD"><stop stop-color="#0a0404"/><stop offset=".5" stop-color="#0a0404" stop-opacity=".7"/><stop offset="1" stop-color="#0a0404" stop-opacity="0"/></radialGradient></defs><rect width="900" height="260" fill="url(#skA)"/>`;
  if (won) for (let i = 0; i < 17; i++) { const a = Math.PI * (1 + (i + .5) / 17) + rnd() * .06, w = .035 + rnd() * .045; s += `<path d="M${sx} ${sy}L${(sx + Math.cos(a - w) * 900).toFixed()} ${(sy + Math.sin(a - w) * 900).toFixed()}L${(sx + Math.cos(a + w) * 900).toFixed()} ${(sy + Math.sin(a + w) * 900).toFixed()}z" fill="#ffe2a0" opacity="${(.10 + rnd() * .14).toFixed(2)}"/>`; }
  s += `<circle cx="${sx}" cy="${sy}" r="${won ? 170 : 190}" fill="url(#skC)"/><circle cx="${sx}" cy="${sy}" r="${won ? 34 : 42}" fill="${won ? '#fffbe8' : '#ff8a56'}"/>`;
  for (let i = 0; i < 13; i++) { const y = 20 + rnd() * 120, w = 90 + rnd() * 240; s += `<ellipse cx="${(rnd() * 900).toFixed()}" cy="${y.toFixed()}" rx="${w.toFixed()}" ry="${(3 + rnd() * 9).toFixed()}" fill="${won ? y > 80 ? '#ffc98a' : '#7c6470' : '#0c0506'}" opacity="${won ? .35 : .55}"/>`; }
  if (!won) for (const [x, w] of [[250, 20], [690, 26]]) for (let j = 0; j < 9; j++) s += `<circle cx="${x + j * j * 1.9 + j * 5}" cy="${205 - j * 23}" r="${w * (.9 + j * .2)}" fill="url(#skD)" opacity="${.8 - j * .06}"/>`;
  s += `<path d="M0 214L90 196 210 210 330 188 470 206 600 192 730 208 900 190V260H0z" fill="${won ? '#8d4a34' : '#3d120c'}" opacity=".85"/>`;
  // The wall, block by block; a lost one has a gap with the horde pouring through.
  let p = ''; for (let x = 0; x < 900; x += 30) { const gap = !won && x > 380 && x < 560; const y = gap ? 246 - rnd() * 8 : 214 - (x / 30 % 3 ? 0 : 7) + (won ? 0 : rnd() * 9); p += `M${x} 260V${y.toFixed()}h29v${260 - y | 0}z`; if (!gap) p += `M${x + 5} ${y.toFixed()}v-6h4v6zM${x + 20} ${y.toFixed()}v-6h4v6z`; }
  const mast = (x, t, lit) => `<g transform="rotate(${t} ${x} 214)"><path d="M${x - 3} 216V120h6v96zM${x - 17} 106h34v18h-34zM${x - 12} 214l12-60 12 60-4 0-8-44-8 44z" fill="#120d0b"/>${lit ? `<path d="M${x - 14} 109h12v12h-12zM${x + 2} 109h12v12h-12z" fill="#fff3c0"/>` : ''}</g>`;
  s += mast(330, 0, won) + mast(790, won ? 0 : 24, won) + (won ? '<path d="M448 214v-90h4v90zM448 126l-36 7 36 11z" fill="#120d0b"/><path d="M400 214v-34h26l4-10h20l4 10h30v34z" fill="#120d0b"/>' : '<path d="M600 214v-22l14 6 8-16 12 14 14-6 4 24z" fill="#120d0b"/>') + `<path d="${p}" fill="url(#skB)"/>`;
  if (!won) for (let i = 0; i < 64; i++) { const x = 362 + rnd() * 216, y = 210 + rnd() * 36, k = .9 + rnd() * .6; s += `<path transform="translate(${x.toFixed()} ${y.toFixed()}) scale(${k.toFixed(2)})" d="M-3 24V8l-7-7 2-2 7 5h5l6-7 2 2-6 8v17zM-3-1a4 4 0 118 0 4 4 0 01-8 0" fill="${i % 3 ? '#090404' : '#1a0806'}"/>`; }
  for (let i = 0; i < 26; i++) s += `<circle cx="${(rnd() * 900).toFixed()}" cy="${(rnd() * 210).toFixed()}" r="${(.8 + rnd() * 1.5).toFixed(1)}" fill="${won ? '#fff0c0' : '#ff9a50'}" opacity="${(.3 + rnd() * .6).toFixed(2)}"/>`;
  return s + '</svg>';
}
// Marks of a run: how hard, which bosses fell, the best so far. And everything it kept.
const medals = (d, best, isNew) => { const n = S[16] ? 0 : Math.floor(Math.max(0, S[8] - 1) / 5) + (tour.boss === S[8] ? 1 : 0); return `<span>${skulls(d, false)}${DIFFS[d][0]}</span>${n ? `<span>${svg(FOES[7][3])}${plural(n, 'boss', 'bosses')} killed</span>` : ''}${best ? `<span class="${isNew ? 'gold' : ''}">${svg(ICO.star)}${best}</span>` : ''}`; };
const keptRow = () => { const l = Object.keys(FAMS).flatMap(f => PERK.map((_, p) => p).filter(p => owns(p) && FAM[p] === f)); return l.length ? `<div class="built" role="img" aria-label="Upgrades kept: ${l.map(p => PERK[p][0]).join(', ')}">${l.map(p => `<span class="f-${FAM[p]}">${emblem(p)}${owns(p) > 1 && p !== 24 ? `<i>${owns(p)}</i>` : ''}</span>`).join('')}</div>` : ''; };

// ── The ends of a run ───────────────────────────────────────────────────────
// One line of advice from what really happened, most telling first.
function advice() {
  const guns = count(isGun), worst = run.broke.indexOf(Math.max(...run.broke)), n = run.broke[worst];
  if (run.dim > 6) return `Power ran short: ${run.need} needed, ${run.made} made. Build another generator before the next big gun.`;
  if (S[0] > (S[16] ? 2500 : 700)) return `${fmt(S[0])} supplies were left unspent. Turn them into guns, or call strikes when a wall starts to go.`;
  if (!count(k => k === 5) && !run.gone[5]) return `Nothing was mending the wall. A repair bay fixes everything within 26\u00a0m, even at night.`;
  if (n > 2) return `The ${sideName(worst)} wall broke first, with ${plural(n, 'section')} gone. Double it up and put a mortar pit well behind it.`;
  if (guns < 6) return `Only ${plural(guns, 'gun was', 'guns were')} left standing. Build more on the side the moon marker shows.`;
  return S[33] + S[34] + S[35] < 3 ? 'Heavy rounds and Faster feeds help every gun you own. Take one at dawn when it is offered.' : 'Watch the red wall markers and drop a strike there before the wall gives way.';
}
function finish(won) {
  if (ended && !$('#pause').hidden) return; ended = true; paused = !!won; Sound.hush(); Sound.scene(won ? 'won' : 'lost'); guard = performance.now() + 700; for (const i of ['lab', 'set', 'how', 'ask', 'day', 'med']) $('#' + i).hidden = true; $('#pause').hidden = true; $('#card').hidden = true;
  S = [...pack(7)[1]]; const k = fmt(S[14]), t = lasted(), walls = count(b => b === 8 || b === 9), rest = Math.max(0, count(b => b && b !== 8 && b !== 9)), worst = run.broke.indexOf(Math.max(...run.broke)), where = run.broke[worst] > 2 ? `The ${sideName(worst)} wall gave way and the command post went down` : 'The command post went down', stood = ['bldg', 'Left standing', `${fmt(rest)} <small>and ${plural(walls, 'wall')}</small>`], tip = s => `<p class="tip"><b>Next time</b>${s}</p>`;
  keepBest(won); payRun(true); const d = S[67], sky = skyline(won), won2 = dayRun ? '' : medalRow(), more = (l, tail = '') => earnBar() + facts(l) + killRow() + won2 + keptRow() + tail;
  if (dayRun) { dayEnd(won, sky); return fillBar($('#pMore .earn')); }
  if (S[16]) { const was = bestWas.secs || 0, b = S[17] > was;
    sheet('The fortress fell', `${where} after ${clock(S[17])}.`, [['Siege again', () => play(1), 1], ['Main menu', () => title()]], { cls: 'end lost', sky, badges: medals(d, b ? was ? `New best, was ${clock(was)}` : 'First run' : `Best ${clock(was)}`, b), more: more([['time', 'Held for', clock(S[17])], ['kill', 'Killed', k], stood], tip(advice())) }); }
  else if (won) {
    sheet('Ten nights held', 'You won. The post is still yours: keep playing, and every night comes harder, with a boss on every fifth.', [['Play on: night 11', () => { cmd(6); ended = false; paused = false; hide('pause'); keep(); run.dawn = true; bestWas = { ...reached(d, 0, S[135]) }; sayPlan(); }, 1], ['Main menu', () => title()]], { cls: 'end won', sky, badges: medals(d, 'All ten held', true), more: more([['night', 'Nights', 10], ['kill', 'Killed', k], ['time', 'Time held', clock(t)], stood]) }); }
  else { const was = bestWas.night || 0, n = S[8], b = n > was, retry = run.dawn && saved;
    sheet('The post fell', `${where} on night ${n}.`, [retry && [`Retry from dawn ${saved[1]}`, () => play(0, saved), 1], ['New game', () => saved && !run.dawn ? play(0) : startNew(0), !retry], ['Main menu', () => title()]], { cls: 'end lost', sky, badges: medals(d, b ? was ? `New best, was night ${was}` : 'First run' : `Best night ${was}`, b), more: more([['night', 'Night', n], ['kill', 'Killed', k], ['time', 'Time held', clock(t)], stood], tip(advice())) }); }
  fillBar($('#pMore .earn'));
}
