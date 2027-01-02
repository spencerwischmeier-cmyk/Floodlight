// How the game feels in the hands: gliding camera, shake, rumble, a tag at the finger, taking back the last placement, and three hints for a first night.
// ── Camera ──────────────────────────────────────────────────────────────────
// A jump to somewhere else is a short glide, so that one sees where it went. Any new input takes the camera over at once (cut in game.js).
function flyTo(x, z, d = cam.d) {
  const r = Math.hypot(x - 128, z - 128); if (r > 112) { x = 128 + (x - 128) / r * 112; z = 128 + (z - 128) / r * 112; } cam.vx = cam.vz = 0; zoomTo = 0; thumb.rest = 9;
  if (still || paused) { cam.x = x; cam.z = z; cam.d = d; return; } fly = { u: 0, x0: cam.x, z0: cam.z, d0: cam.d, x, z, d, len: clamp(.2 + Math.hypot(x - cam.x, z - cam.z) / 300, .22, .5) };
}
function camStep(dt) {
  if (fly) { const f = fly, u = f.u = Math.min(1, f.u + dt / f.len), e = 1 - (1 - u) ** 3; cam.x = f.x0 + (f.x - f.x0) * e; cam.z = f.z0 + (f.z - f.z0) * e; cam.d = f.d0 + (f.d - f.d0) * e; if (u >= 1) fly = null; return; }
  // The wheel sets where the zoom should go; it gets there in a few pictures and keeps the ground under the pointer where it is.
  if (zoomTo) { const g = zoomAt && at(zoomAt); cam.d += (zoomTo - cam.d) * (1 - Math.exp(-dt * 16)); if (Math.abs(zoomTo - cam.d) < .05) { cam.d = zoomTo; zoomTo = 0; } look(); const m = g && at(zoomAt); if (m) { cam.x += g[0] - m[0]; cam.z += g[1] - m[1]; bound(); look(); } }
}
let zoomTo = 0, zoomAt = null;
const zoomBy = (k, e) => { zoomTo = clamp((zoomTo || cam.d) * k, 22, 175); zoomAt = e ? { clientX: e.clientX, clientY: e.clientY } : null; };
// Shake: a blast pushes the picture away from itself once, on a spring, and a slow tremble follows. Many small blasts in a row wear off, so that a siege does not blur; a big one is always felt.
let worn = 0; const push = { x: 0, y: 0, vx: 0, vy: 0 };
function shock(v, dx, dz, far) {
  const near = clamp(1.2 - far / 90, 0, 1); if (!near) return; const big = v > 8, k = v * .035 * near / (big ? 1 : 1 + worn); if (!big) worn = Math.min(4, worn + .5);
  shake = Math.min(1.6, shake + k * (1 - shake / 2)); const l = Math.hypot(dx, dz) || 1, a = Math.min(1.2, k) * 15; push.vx -= dx / l * a; push.vy -= dz / l * a;
  if (v > 5) rumble(Math.min(1, v * .028) * near, Math.min(.7, v * .02) * near, big ? 380 : 110);
}
const shook = [0, 0];
function shakeStep(dt) {
  worn *= Math.exp(-dt * .9); shake *= Math.exp(-dt * 4.2); for (let n = Math.ceil(dt / .008), h = dt / n; n--;) { push.vx += (-push.x * 420 - push.vx * 20) * h; push.vy += (-push.y * 420 - push.vy * 20) * h; push.x += push.vx * h; push.y += push.vy * h; }
  // While something is being placed or aimed the ground holds still enough to aim at.
  const calm = build >= 0 || strike >= 0 ? .4 : 1, q = cam.d * .011 * calm, t = time, s = shake * shake / (shake + .35); shook[0] = q * (s * .62 * (Math.sin(t * 29) * .6 + Math.sin(t * 43 + 1) * .4) + push.x); shook[1] = q * (s * .62 * (Math.sin(t * 33 + 2) * .6 + Math.sin(t * 47) * .4) + push.y); return shook;
}

// ── Rumble, for controllers that have it in a browser that lets a page use it ──
let padNow = null, rumT = 0, rumK = 0;
function rumble(strong, weak, ms = 80) {
  if (!pad || !playing || paused || !opts.shake) return; const a = padNow?.vibrationActuator, k = strong + weak, t = performance.now(); if (!a?.playEffect || k < .04 || (t < rumT && k <= rumK)) return; rumT = t + ms; rumK = k;
  try { a.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: clamp(strong, 0, 1), weakMagnitude: clamp(weak, 0, 1) })?.catch?.(() => {}); } catch {}
}
const BUZZ = { 9: [1, 1, 900], 12: [0, .28, 35], 13: [.12, .2, 60], 14: [.1, .4, 90], 15: [.35, .25, 420], 16: [0, .3, 260], 18: [.8, .4, 800], 19: [1, .7, 900], 51: [.5, .2, 260], 52: [.15, .35, 160], 54: [.6, .3, 160], 55: [.2, .5, 220] };
MORE.event.push((t, x, z, v) => { const b = BUZZ[t]; if (b) return rumble(...b); if (t === 10 || t === 26 || t === 42) { const near = clamp(1 - Math.hypot(x - cam.x, z - cam.z) / 55, 0, 1); rumble((t === 26 ? .7 : .3) * near, .25 * near, t === 26 ? 180 : 70); } });

// ── The stick ───────────────────────────────────────────────────────────────
// A round dead zone and a soft start: a small push moves the sight a little, a full push as fast as before. The speed follows the thumb within a few hundredths of a second.
const thumb = { x: 0, z: 0, k: 0, rest: 9 };
function stick(x, y, o) { const m = Math.hypot(x, y); if (m < .14) { o[0] = o[1] = 0; return 0; } const k = clamp((m - .14) / .82, 0, 1), q = (k * .45 + k * k * .55) / m; o[0] = x * q; o[1] = y * q; return k; }
// The building the sight is on or close to. Walls do not pull: there are too many of them.
function pullTo(o, wide) { const [n, d] = bd; let b = null, best = 1e9; for (let i = 0; i < n; i++) { const q = i * 8, k = d[q+2]; if (isWall(k)) continue; const l = Math.max(Math.abs(d[q] - o[0]), Math.abs(d[q+1] - o[1])) - KIND[k].size; if (l < wide && l < best) { best = l; b = q; } } return b; }
const sA2 = [0, 0], sB2 = [0, 0];
function sightStep(ax, ay, bx, by, dt) {
  const k = stick(ax, ay, sA2); stick(bx, by, sB2); const free = build < 0 && strike < 0, o = free && (k || thumb.rest < .7) ? R.ground(0, 0) : null, b = o ? pullTo(o, k ? .4 : clamp(cam.d * .035, 1, 3.5)) : null;
  // Over a building a gentle push goes slower, and when the stick is let go the sight slides onto the middle of what is under it.
  const slow = b !== null && k ? .6 + .4 * clamp((k - .45) / .4, 0, 1) : 1, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), v = cam.d * 1.05 * slow, tx = (sA2[0] * c + sA2[1] * s) * v, tz = (-sA2[0] * s + sA2[1] * c) * v, f = 1 - Math.exp(-dt * (k > thumb.k ? 15 : 24));
  thumb.x += (tx - thumb.x) * f; thumb.z += (tz - thumb.z) * f; thumb.k = k; if (k) thumb.rest = 0; else { thumb.rest += dt; if (thumb.rest > .25) thumb.x = thumb.z = 0; } cam.x += thumb.x * dt; cam.z += thumb.z * dt;
  if (!k && b !== null && !fly && thumb.rest < .7) { const d = bd[1], g = 1 - Math.exp(-dt * 11); cam.x += (d[b] - o[0]) * g; cam.z += (d[b+1] - o[1]) * g; }
  cam.yaw -= sB2[0] * dt * 1.9; cam.d = clamp(cam.d * Math.exp(sB2[1] * dt * 1.4), 22, 175); bound(); look(); return k;
}
// A held button repeats after a third of a second. Returns true on the press and on every repeat.
const holdFor = {}; function again2(i, down, fresh, dt, gap = .085) { if (!down) { holdFor[i] = 0; return false; } if (fresh) { holdFor[i] = -.33; return true; } if ((holdFor[i] += dt) >= gap) { holdFor[i] = 0; return true; } return false; }

// ── At the finger: what is being laid and what it costs ─────────────────────
const tagE = document.createElement('div'); tagE.id = 'tag'; tagE.hidden = true; document.body.append(tagE); let tagT = 0;
function tagAt(x, y, html, bad) { tagT = time + .5; hHtml(tagE, html); hCls(tagE, 'bad', bad); hHide(tagE, false); const up = y > 120 ? y - 78 : y + 54; tagE.style.transform = `translate(${Math.round(clamp(x, 70, vw - 70))}px,${Math.round(up)}px) translate(-50%,-50%)`; }
const price = (s, c) => `<i>${hSvg(IC.sup)}${fmt(s)}</i>${c ? `<i>${hSvg(IC.scr)}${fmt(c)}</i>` : ''}`;
function lineTag(e) { const n = stroke ? stroke.n : 0, i = KIND[build], poor = S[0] < i.sup || S[1] < i.scrap; if (n || poor) tagAt(e.clientX, e.clientY, `<b>${n}</b>${price(stroke ? stroke.sup : 0, stroke ? stroke.scrap : 0)}${poor ? '<u>Out of supplies</u>'.replace('supplies', S[0] < i.sup ? 'supplies' : 'scrap') : ''}`, poor); }
function spotTag(e, g) { const i = KIND[build], r = S[0] < i.sup ? 1 : S[1] < i.scrap ? 6 : cmd(5, build, ...snap(build, ...g)); tagAt(e.clientX, e.clientY, r ? whyNot(r, build) || 'Not there' : `Lift to place ${price(i.sup, i.scrap)}`, r); }

// ── Taking back ─────────────────────────────────────────────────────────────
// One touch, one drag or one hold of the button is a stroke. For five seconds by day the last stroke can be taken back at its full price.
let stroke = null, lastPut = null;
function laid() { if (S[9] || S[16]) return; const i = KIND[build]; if (!stroke) stroke = lastPut = { n: 0, sup: 0, scrap: 0, k: build }; stroke.n++; stroke.sup += i.sup; stroke.scrap += i.scrap; stroke.at = performance.now(); lastPut = stroke; lastPut.on = ghost ? snap(build, ...ghost) : null; }
// A line says what was wrong once, when it is done, and only if something was.
let lineWhy = 0; function lineEnd() { const r = lineWhy || (stroke ? 0 : 2); lineWhy = 0; if (r) { toast(whyNot(r, build) || 'Not there', true); Sound.play('no'); rumble(0, .45, 90); } }
const canUndo = () => !!lastPut && !S[9] && !S[16] && performance.now() - lastPut.at < 5000;
function undoLast() { if (!canUndo()) return false; const u = lastPut; lastPut = stroke = null; drawUndo(); const was = S[0]; if (cmd(10, u.n)) { Sound.play('no'); return false; } stats(); floatUp('#rSup', `+${fmt(S[0] - was)}`); rumble(.1, .3, 70); return true; }
const undoE = document.createElement('button'); undoE.id = 'undo'; undoE.className = 'steel rim'; undoE.hidden = true; undoE.setAttribute('aria-label', 'Undo the last placement'); undoE.innerHTML = `${hSvg('<path d="M9 6L4 11l5 5M4.500 11H14a5.500 5.500 0 010 11h-3"/>')}<span>Undo</span><em></em><u></u>`; $('#right').append(undoE); undoE.onclick = () => { Sound.play('tap'); undoLast(); };
let undoFor = null;
function drawUndo() { const on = canUndo() && !pad && !drag; hHide(undoE, !on); if (!on) { undoFor = null; return; } hTxt(undoE.children[2], lastPut.n > 1 ? String(lastPut.n) : ''); 
  // On a phone it lies on the name in the building bar, or beside Build: never on the ground, so neither the next wall nor a marker meets it. With more room it stands over the cards.
  const bar = $('#hud').classList.contains('slim'), at = bar ? 'bar' : tidy() && !dockOpen && $('#info').hidden ? 'low' : ''; if (undoE.dataset.at !== at) { undoE.dataset.at = at; undoE.style.width = bar ? `${$('#info p').offsetWidth}px` : ''; undoE.style.right = at === 'low' ? `${$('#aBuild').offsetWidth + 8}px` : ''; }
  const key = lastPut.at; if (undoFor !== key) { undoFor = key; const u = undoE.lastElementChild; u.style.animation = 'none'; u.offsetWidth; u.style.animation = ''; } }
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && playing && !paused && !topSheet()) { e.preventDefault(); undoLast(); } });
// Controller: square on what was just placed takes it back; anywhere else it sells, as always.
const undoHere = o => { if (!canUndo() || !lastPut.on) return false; const [x, z] = lastPut.on, h = KIND[lastPut.k].size + .6; return Math.abs(o[0] - x) < h && Math.abs(o[1] - z) < h; };

// ── A finger is wider than a hut ────────────────────────────────────────────
// A touch that hits nothing takes the nearest building that is not a wall, if it is within a finger's width on the glass.
function pickNear(e, g) { const had = picked; pick(...g); if (picked || had || e.pointerType !== 'touch') return; const a = at({ clientX: e.clientX + 24, clientY: e.clientY }), w = a ? Math.min(4.5, Math.hypot(a[0] - g[0], a[1] - g[1])) : 0, b = pullTo(g, w); if (b !== null) pick(bd[1][b], bd[1][b+1]); }
// Two quick touches on the same spot go there: close up, or back out when already close.
let tap1 = null;
function twice(e, g) { const t = performance.now(), p = tap1; tap1 = { t, x: e.clientX, y: e.clientY }; if (e.pointerType !== 'touch' || !p || t - p.t > 320 || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 30) return; tap1 = null; flyTo(g[0], g[1], cam.d > 50 ? 40 : 76); }
// How fast the finger was going when it left the glass, from its last tenth of a second.
const slide = []; let slideN = 0;
function slid(t) { const q = slide[slideN % 8] ||= [0, 0, 0]; q[0] = t; q[1] = cam.x; q[2] = cam.z; slideN++; }
function fling(t) { cam.vx = cam.vz = 0; if (slideN < 2) return; const e = slide[(slideN - 1) % 8]; if (t - e[0] > 60) return; let s = e; for (let i = 2; i <= Math.min(8, slideN); i++) { const q = slide[(slideN - i) % 8]; if (e[0] - q[0] > 100) break; s = q; } const dt = (e[0] - s[0]) / 1000; if (dt < .012) return; const x = (e[1] - s[1]) / dt, z = (e[2] - s[2]) / dt, v = Math.hypot(x, z), top = cam.d * 3.2, k = v > top ? top / v : 1; if (v < cam.d * .12) return; cam.vx = x * k; cam.vz = z * k; }

// ── A first night ───────────────────────────────────────────────────────────
// Three short hints, each at the moment it helps and only when the player has not found it alone. Once ever, and never for someone who has held a night.
let told = store.get('guided') || 0, guide = null;
MORE.begin.push((mode, loaded) => { stroke = lastPut = tap1 = null; fly = null; zoomTo = 0; thumb.x = thumb.z = 0; guide = mode === 0 && !loaded && told < 7 && !best.night && !best.siege ? { gun: 0, wall: 0, shot: 0 } : null; });
MORE.event.push((t, x, z, v) => { if (!guide) return; if (t === 12 && v >= 10 && !isTrap(v) && v !== 11) guide.gun ||= time; else if (t === 12 && isWall(v)) guide.wall ||= time; else if (t === 11) guide.shot = 1; });
const hint = (bit, touch, ctl) => { told |= bit; store.set('guided', told); toast(pad ? ctl : touch, false, 7); };
// Once ever, in the thick of a fight: that a gun can be taken over. Not for someone who has already done it.
let gunHint = !!store.get('manned'), gunHintT = 0; const gunKnown = () => { if (!gunHint) { gunHint = true; store.set('manned', 1); } };
MORE.begin.push(() => { gunHintT = 0; });
MORE.hud.push(() => {
  if (gunHint) return; if (S[160]) return gunKnown(); if (!(S[9] || S[16]) || S[11] < 60) { gunHintT = 0; return; } gunHintT ||= time;
  if (time - gunHintT < 14 || guide || said.length || paused || ended || covered() || build >= 0 || strike >= 0 || !$('#card').hidden || !count(k => k === 10 || k === 13)) return;
  gunKnown(); toast(pad ? 'Pick a gun nest with \u2715, then \u25B3 to fire it yourself.' : 'Tap a gun nest to fire it yourself.', false, 6);
});
MORE.hud.push(() => {
  drawUndo(); if (!tagE.hidden && time > tagT) hHide(tagE, true);
  if (!guide || said.length || paused || ended || covered() || S[8] !== 1 || S[16]) { if (guide && S[8] > 1) guide = null; return; }
  if (!S[9]) { const t = S[10]; if (!(told & 1) && !guide.gun && t > 11 && build < 0) hint(1, 'Touch Build, then Guns, then the ground. Hold and drag to place it exactly.', 'L1 R1 opens Build. Left and right pick, ✕ places.');
    else if (!(told & 2) && !guide.wall && guide.gun && time - guide.gun > 4) hint(2, 'Now a wall in front. Pick Walls and drag along the ground.', 'Now a wall in front. Pick Walls, hold ✕ and move.'); }
  else if (!(told & 4) && !guide.shot && S[10] > 14 && S[11] > 25 && sCool(0) <= 0 && S[0] >= sCost(0)) hint(4, 'Touch Strikes, then Mortar, then the thickest crowd.', 'L2 R2 picks a strike. Put the ring on the crowd and press ✕.');
});
