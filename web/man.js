// Man the gun: taking a gun nest, a mortar pit or a rail cannon yourself. Who mans what, the aim under a thumb, a stick, the mouse or keys, and the camera that glides down behind the gun and back.
// The rules know the manned gun and its aim (commands 11 and 12, stats 160 to 175); manlook.js draws the sight and the buttons. Every way out goes through Man.leave.
const MANNED = { 10: { back: 9, up: 6, ahead: 24, near: 5 }, 13: { back: 11, up: 10, ahead: 30, near: 14 }, 15: { back: 11, up: 7.5, ahead: 24, near: 6 } }, canMan = k => !!MANNED[k];
const Man = { id: -1, kind: 0, gx: 0, gz: 0, x: 0, z: 0, yaw: 0, len: 20, pad: false, fire: false, thumb: null, go: 0, why: '', key: 't', enter: manEnter, leave: manLeave };
const mn = { yawT: 0, lenT: 20, face: 0, mode: 'touch', id: -1, px: 0, py: 0, pt: 0, busy: 0, age: 0, moved: false, mx: null, my: 0, hold: false, side: 0, up: 0, sideT: 0, upT: 0, look: 0, kick: 0, ramp: 0, home: null, pose: null, pitch: .2, last: 'touch', far: 30, fid: -1, fx: 0, fy: 0, fgo: false, tap: 0 }, mKeys = new Set();
const turnTo = a => Math.atan2(Math.sin(a), Math.cos(a)), manFoe = () => !!(S[9] || S[16]);
const manSlot = id => { const [n, d] = bd; for (let i = 0; i < n; i++) if (d[i*8+7] === id) return i * 8; return -1; };
// The gun that the panel shows, if it is one that can be manned now. Returns its number or -1.
const manPick = () => { const p = picked; if (!p || p.trap || !canMan(p.k) || !manFoe() || ended) return -1; const [n, d] = bd; for (let i = 0; i < n; i++) if (d[i*8] === p.x && d[i*8+1] === p.z && d[i*8+2] === p.k) return d[i*8+7]; return -1; };

function manEnter(id = manPick()) {
  if (!playing || paused || ended || Man.id >= 0) return false; const o = manSlot(id); if (o < 0) return false; const d = bd[1], k = d[o+2], x = d[o], z = d[o+1]; if (!canMan(k)) return false;
  const r = cmd(11, 1, x, z); if (r) { toast(r === 3 ? 'No power. The rail cannon cannot be manned.' : r === 1 ? 'Guns can be manned at night' : 'That gun cannot be manned', true); Sound.play('no'); rumble(0, .45, 90); return false; }
  const yaw = d[o+3]; done(); pts.clear(); drag = pinch = aim = null; held.clear(); mKeys.clear(); cam.vx = cam.vz = 0; if (fly) { cam.x = fly.x; cam.z = fly.z; cam.d = fly.d; fly = null; } cine = null; zoomTo = 0;
  if (Man.go <= 0) mn.home = { x: cam.x, z: cam.z, d: cam.d, yaw: cam.yaw };
  Object.assign(Man, { id, kind: k, gx: x, gz: z, yaw, len: MANNED[k].ahead, pad, fire: false, thumb: null, why: '' }); Object.assign(mn, { yawT: yaw, lenT: MANNED[k].ahead, face: yaw, mode: pad ? 'pad' : mn.last, id: -1, fid: -1, tap: 0, busy: 0, age: 0, moved: false, mx: null, hold: false, side: 0, up: 0, sideT: 0, upT: 0, look: 0, kick: 0, ramp: 0, far: reach(k, levels[o / 8]) });
  aimPoint(); cmd(12, 0, Man.x, Man.z); stats(); mn.first = thickest(S[167] || 5, S[166] || mn.far); document.body.classList.add('manned'); if (still) Man.go = 1; return true;
}
// Where the crowd in reach is thickest, among the bodies on the screen; asked once, for the first look.
let bodies = [0, null]; MORE.over.push(F => { bodies[0] = F.nZ; bodies[1] = F.horde; });
function thickest(near, far) {
  const [n, h] = bodies; if (!h || !n) return null; let best = 0, at = null; const a = Math.max(1, Math.floor(n / 220)), b = Math.max(1, Math.floor(n / 700));
  for (let i = 0; i < n; i += a) { const x = h[i*6], z = h[i*6+1], l = Math.hypot(x - Man.gx, z - Man.gz); if (l < near + 2 || l > far - 2) continue; let c = 0; for (let j = 0; j < n; j += b) if (Math.abs(h[j*6] - x) < 4 && Math.abs(h[j*6+1] - z) < 4) c++; c *= 1.3 - .6 * l / far; if (c > best) { best = c; at = [x, z]; } }
  return at;
}
function manLeave(why = 'left') {
  if (Man.id < 0) return; cmd(11, 0); Man.id = -1; Man.why = why; Man.fire = false; Man.thumb = null; mn.id = mn.fid = -1; mn.tap = 0; mn.hold = false; mKeys.clear(); held.clear(); document.body.classList.remove('manned'); if (still) manHome(); stats();
}
// Back in the player's own view at once.
function manHome() { const h = mn.home; if (h && playing) Object.assign(cam, h); Man.go = 0; mn.home = mn.pose = null; }
function manReset() { if (Man.id >= 0) manLeave('end'); Man.go = 0; mn.home = mn.pose = null; }
function aimPoint() { Man.x = Man.gx + Math.cos(Man.yaw) * Man.len; Man.z = Man.gz + Math.sin(Man.yaw) * Man.len; }

// A lamp beside the eye would fill the glass with its beam: it goes faint while one looks out through it.
const manHaze = (x, z) => { if (Man.go <= 0) return 1; const e = R.cam.e, l = Math.hypot(x - e[0], z - e[2]); return 1 - .85 * Man.go * clamp((30 - l) / 14, 0, 1); };

// ── Each frame, before the rules take their step ────────────────────────────
function manStep(dt) {
  if (Man.id < 0 && Man.go <= 0) return; if (!playing) return manReset();
  if (Man.id >= 0) { if (ended) manLeave('end'); else if (S[160] !== Man.id + 1) manLeave(S[170] === 2 ? 'fell' : S[170] === 3 ? 'dawn' : 'end'); }
  if (Man.id >= 0) { if (paused) { mn.id = mn.fid = -1; mn.tap = 0; Man.thumb = null; Man.fire = mn.hold = false; mKeys.clear(); } else if (dt) manAim(dt); }
  // The glide: in a little slower than out. The two views are mixed as place, distance, turn and tilt, so the camera never tumbles on the way.
  if (!paused) Man.go = clamp(Man.go + (Man.id >= 0 ? dt / .75 : -dt / .55), 0, 1); if (Man.go <= 0) return manHome();
  if (Man.id >= 0) manPose(dt); const p = mn.pose, h = mn.home; if (!p || !h) return manHome(); fly = null; cine = null; zoomTo = 0; cam.vx = cam.vz = 0;
  const u = Man.go, e = u * u * (3 - 2 * u), hp = .74 + clamp((h.d - 24) / 140, 0, 1) * .34; cam.x = h.x + (p.x - h.x) * e; cam.z = h.z + (p.z - h.z) * e; cam.d = h.d * (p.d / h.d) ** e; cam.yaw = h.yaw + turnTo(p.yaw - h.yaw) * e; mn.pitch = hp + (p.pitch - hp) * e;
}
function manAim(dt) {
  const M = MANNED[Man.kind]; mn.age += dt; mn.busy = Math.max(0, mn.busy - dt * 3.2); mn.far = S[166] || mn.far; const near = S[167] || M.near, px = S[173], pz = S[174]; Man.pad = pad; if (mn.mode === 'pad' && !pad) { mn.mode = mn.last; mn.hold = false; } // A controller that went away holds no trigger.
  // The first look goes to where the crowd is, unless the player already turns the gun.
  if (mn.age < .5 && !mn.moved) { const near1 = S[79] && Math.hypot(S[81] - Man.gx, S[82] - Man.gz) < mn.far, q = mn.first, x = near1 ? S[81] : q ? q[0] : px, z = near1 ? S[82] : q ? q[1] : pz; if (x) { mn.yawT = Math.atan2(z - Man.gz, x - Man.gx); mn.lenT = Math.hypot(x - Man.gx, z - Man.gz); } }
  if (mn.mode === 'touch' && mn.id >= 0 && mn.moved && (mn.id !== mn.fid || mn.fgo)) { const t = mn.px, e = t < 22 ? -1 : t > vw - 22 ? 1 : 0; if (e) mn.yawT += e * dt * 1.1; } // A thumb that has run into the edge of the glass keeps turning.
  const kx = (mKeys.has('d') || mKeys.has('arrowright')) - (mKeys.has('a') || mKeys.has('arrowleft')), kz = (mKeys.has('w') || mKeys.has('arrowup')) - (mKeys.has('s') || mKeys.has('arrowdown')); mn.ramp = kx || kz ? Math.min(1, mn.ramp + dt * 2.2) : 0;
  if (kx || kz) { mn.mode = 'keys'; mn.moved = true; mn.mx = null; mn.yawT += kx * dt * (.35 + 1.25 * mn.ramp); mn.lenT += kz * dt * (6 + 18 * mn.ramp); mn.busy = 1.1; }
  if (mn.mode === 'mouse' && mn.mx !== null && Man.go > .9) mouseAim(dt);
  else if (px) { // A light pull to the thick of the crowd, or to the boss: strongest when the hand is quiet, gone when it means to go elsewhere.
    const a = turnTo(Math.atan2(pz - Man.gz, px - Man.gx) - mn.yawT), l = Math.hypot(px - Man.gx, pz - Man.gz) - mn.lenT, far = Math.hypot(a * mn.lenT, l), boss = S[79] && Math.hypot(S[81] - px, S[82] - pz) < 3, R0 = boss ? 11 : 8; if (far < R0) { const k = (1 - Math.exp(-dt * (boss ? 3 : 1.3))) * (1 - far / R0) * (1 - .9 * Math.min(1, mn.busy)); mn.yawT += a * k; mn.lenT += l * k; } }
  mn.lenT = clamp(mn.lenT, near, mn.far); const f = 1 - Math.exp(-dt * 30); Man.yaw = turnTo(Man.yaw + turnTo(mn.yawT - Man.yaw) * f); Man.len += (mn.lenT - Man.len) * f; if (mn.mode !== 'mouse') mn.face = turnTo(mn.face + turnTo(Man.yaw - mn.face) * (1 - Math.exp(-dt * 40))); aimPoint();
  Man.fire = Man.go > .5 && (mn.fid >= 0 || mn.tap > 0 || mn.hold || mKeys.has('f')); if (Man.go > .5) mn.tap -= dt; cmd(12, Man.fire ? 1 : 0, Man.x, Man.z);
  const o = manSlot(Man.id); if (Man.kind === 10 && o >= 0 && bd[1][o+5] > 0) { rumble(.04, .22, 60); if (!still && opts.shake) shake = Math.max(shake, .09); }
  mn.kick *= Math.exp(-dt * 7);
}
// Mouse: the gun points at what is under the pointer, and the view turns after it once the pointer leaves the middle.
function mouseAim(dt) {
  const nx = clamp(mn.mx / vw * 2 - 1, -1, 1), a = Math.abs(nx); if (a > .3) mn.face = turnTo(mn.face + Math.sign(nx) * ((a - .3) / .7) ** 1.4 * 1.9 * dt); let g = null; for (let y = mn.my; y < vh && !(g = at({ clientX: mn.mx, clientY: y })); y += 12); if (!g) return;
  const e = R.cam.e, k = (e[1] - 1) / e[1], x = e[0] + (g[0] - e[0]) * k - Man.gx, z = e[2] + (g[1] - e[2]) * k - Man.gz; mn.yawT = Math.atan2(z, x); mn.lenT = Math.hypot(x, z);
}
// ── The eye behind the gun ──────────────────────────────────────────────────
function manPose(dt) {
  const M = MANNED[Man.kind], tall = vh > vw, c = Math.cos(mn.face), s = Math.sin(mn.face); if (--mn.look < 0) { mn.look = 12; clearEye(M, c, s); }
  const q = 1 - Math.exp(-dt * 1.8); mn.side += (mn.sideT - mn.side) * q; mn.up += (mn.upT - mn.up) * q;
  const b = M.back + (tall ? 1 : 0) + mn.up * .9 + mn.kick, h = M.up + (tall ? .8 : 0) + mn.up, L = clamp(M.ahead * .65 + Man.len * .35, 14, 42), ex = Man.gx - c * b - s * mn.side, ez = Man.gz - s * b + c * mn.side, x = Man.gx + c * L, z = Man.gz + s * L, dx = ex - x, dz = ez - z, l = Math.hypot(dx, dz);
  mn.pose = { x, z, d: Math.hypot(l, h), yaw: Math.atan2(dx, dz), pitch: Math.atan2(h, l) };
}
// A tower, a hut or another gun in the line of sight thins out (manlook.js). The eye also steps a little aside or up where that helps, slowly, and never so far that the gun leaves the middle. Staying put is worth something, so it does not waver.
const TALL = { 0: 7, 11: 8, 20: 8, 26: 6.5 }, nearB = [];
function clearEye(M, c, s) {
  const [n, d] = bd; nearB.length = 0; let wall = 0; for (let i = 0; i < n; i++) { const o = i * 8, k = d[o+2]; if (d[o+7] === Man.id || isTrap(k)) continue; const x = d[o] - Man.gx, z = d[o+1] - Man.gz, f = x * c + z * s; if (isWall(k)) { if (f > 1 && f < 13 && Math.abs(-x * s + z * c) < 3.5) wall = 1; continue; } if (f > -20 && f < 28 && Math.abs(-x * s + z * c) < 14) nearB.push([d[o], d[o+1], k === 11 ? 1.3 : KIND[k].size * .85, TALL[k] || 3.8]); }
  let best = 1e9, bs = 0, bu = 0; const wide = vh > vw ? .11 : .24; for (const u of [0, 2]) for (const w of [0, 2, -2]) { const h = M.up + u, ex = Man.gx - c * M.back - s * w, ez = Man.gz - s * M.back + c * w; let v = Math.abs(w) * .2 + u * .15 + (Math.abs(w - mn.sideT) + Math.abs(u - mn.upT)) * .08;
    for (const b of nearB) { const i = Math.hypot(b[0] - ex, b[1] - ez); if (i < b[2] + 1.8 && h < b[3] + 1.5) v += 4; for (let r = -2; r < 3; r++) { const a = mn.face + r * wide, tx = Man.gx + Math.cos(a) * Man.len - ex, tz = Man.gz + Math.sin(a) * Man.len - ez, t = ((b[0] - ex) * tx + (b[1] - ez) * tz) / (tx * tx + tz * tz); if (t > 0 && t < 1 && h + (1 - h) * t < b[3] && Math.hypot(ex + tx * t - b[0], ez + tz * t - b[1]) < b[2]) v += (r ? .6 / Math.abs(r) : 1) * (i < 8 ? 1.6 : 1); } }
    if (v < best - 1e-6) { best = v; bs = w; bu = u; } } mn.sideT = bs; mn.upT = wall ? Math.max(bu, 8.8 - M.up) : bu; // Close behind a wall the eye looks over it.
}

// ── Thumb and mouse ─────────────────────────────────────────────────────────
// Drag anywhere to aim, hold Fire to fire. Slow drags are precise, quick ones turn far; the ring runs along after the thumb, so there is no end to a drag.
// A thumb that stays on Fire and drags aims as well, so one hand is enough; a second finger on the glass takes the aim over and gives it back when it lifts.
const RING = 44, mine = e => Man.id >= 0 && playing && !paused && !topSheet(), swallow = e => { e.stopPropagation(); e.preventDefault(); };
addEventListener('pointerdown', e => {
  mn.last = e.pointerType === 'mouse' ? 'mouse' : 'touch'; if (e.target.closest?.('#mg .fire')) return fireDown(e); if (e.target !== canvas) return; if (Man.id < 0) { if (Man.go > 0) manHome(); return; } if (!mine(e)) return; e.stopPropagation(); Sound.start(); usePad(false); try { canvas.setPointerCapture(e.pointerId); } catch {}
  if (e.pointerType === 'mouse') { mn.mode = 'mouse'; mn.mx = e.clientX; mn.my = e.clientY; if (!e.button) mn.hold = true; return; }
  if (mn.id >= 0 && mn.id !== e.pointerId && mn.id !== mn.fid) return; if (mn.fid >= 0 && mn.id === mn.fid) { mn.fx = mn.px; mn.fy = mn.py; } mn.mode = 'touch'; mn.hold = false; mn.id = e.pointerId; mn.px = e.clientX; mn.py = e.clientY; mn.pt = e.timeStamp; Man.thumb = [e.clientX, e.clientY, e.clientX, e.clientY];
}, true);
addEventListener('pointermove', e => {
  if (!mine(e)) return; if (e.pointerType === 'mouse') { if (Man.go > .9 && (e.movementX || e.movementY)) { usePad(false); mn.mode = 'mouse'; mn.moved = true; mn.mx = e.clientX; mn.my = e.clientY; } if (e.target === canvas) e.stopPropagation(); return; }
  if (e.target === canvas) e.stopPropagation();
  if (e.pointerId === mn.fid) { if (!mn.fgo && Math.hypot(e.clientX - mn.fx, e.clientY - mn.fy) < 8) return; if (!mn.fgo || e.pointerId !== mn.id) { mn.fgo = true; mn.fx = e.clientX; mn.fy = e.clientY; mn.pt = e.timeStamp; if (mn.id === mn.fid) { mn.px = mn.fx; mn.py = mn.fy; } return; } } // a thumb that only presses does not shift the aim
  if (e.pointerId !== mn.id) return; const dx = e.clientX - mn.px, dy = e.clientY - mn.py, l = Math.hypot(dx, dy), dt = Math.max(4, e.timeStamp - mn.pt), v = l / dt * 1000; mn.px = e.clientX; mn.py = e.clientY; mn.pt = e.timeStamp; if (!l) return; if (l > .5) mn.moved = true;
  const g = 1.25 + clamp((v - 220) / 1100, 0, 1) * 2.6, f = vh / 2 / (vh > vw ? .4954 : .3426); mn.yawT = turnTo(mn.yawT + dx / f * g); mn.lenT = clamp(mn.lenT - dy * .075 * g * (.35 + mn.lenT / 32), S[167] || 5, mn.far); mn.busy = 1.1;
  const t = Man.thumb; if (t) { t[2] = e.clientX; t[3] = e.clientY; const x = t[2] - t[0], y = t[3] - t[1], r = Math.hypot(x, y); if (r > RING) { t[0] += x * (1 - RING / r); t[1] += y * (1 - RING / r); } }
}, true);
function fireDown(e) {
  if (!mine(e)) return; swallow(e); Sound.start(); usePad(false); if (mn.fid >= 0) return; try { e.target.setPointerCapture(e.pointerId); } catch {}
  mn.mode = 'touch'; mn.hold = false; mn.mx = null; mn.fid = e.pointerId; mn.fx = e.clientX; mn.fy = e.clientY; mn.fgo = false; mn.tap = Man.kind === 10 ? .1 : .3; // a quick tap is still one shot
  if (mn.id < 0) { mn.id = e.pointerId; mn.px = e.clientX; mn.py = e.clientY; mn.pt = e.timeStamp; }
}
const manUp = e => {
  if (e.pointerId === mn.fid) { mn.fid = -1; if (mn.id === e.pointerId) mn.id = -1; } else if (e.pointerType === 'mouse') { mn.hold = false; }
  else if (e.pointerId === mn.id) { mn.id = mn.fid; Man.thumb = null; if (mn.fid >= 0) { mn.px = mn.fx; mn.py = mn.fy; } } if (Man.id >= 0 && e.target === canvas) e.stopPropagation();
};
addEventListener('pointerup', manUp, true); addEventListener('pointercancel', manUp, true); addEventListener('wheel', e => { if (mine(e) && e.target === canvas) { swallow(e); mn.mode !== 'mouse' && (mn.lenT -= clamp(e.deltaY, -60, 60) * .05); } }, { capture: true, passive: false });
addEventListener('blur', () => { mKeys.clear(); mn.hold = false; if (mn.id === mn.fid) mn.id = -1; mn.fid = -1; });

// ── Keys ────────────────────────────────────────────────────────────────────
addEventListener('keydown', e => {
  if (!playing || paused || topSheet() || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase();
  if (Man.id < 0) { if (k === 'enter' && !e.repeat && manPick() >= 0 && !(document.activeElement?.matches?.('button,input') && document.activeElement.matches(':focus-visible'))) { swallow(e); mn.last = 'mouse'; manEnter(); } return; }
  if (k === ' ' || k === 'p') return; e.stopImmediatePropagation(); if (e.repeat) return; if (k.startsWith('arrow') || k === 'enter') e.preventDefault(); if (k === 'escape' || k === 'enter') return manLeave('left'); usePad(false); mKeys.add(k); if (k === 'f' && mn.mode === 'touch') mn.mode = 'keys';
}, true);
addEventListener('keyup', e => mKeys.delete(e.key.toLowerCase()), true);

// ── Controller ──────────────────────────────────────────────────────────────
// Right stick aims, R2 fires, circle leaves. Over the crowd a gentle push goes slower. Returns true while it has the controller to itself.
const mStick = [0, 0];
function manPad(g, b, hit, dt) {
  if (Man.id < 0) return false; $('#reticle').hidden = true; if (mn.mode !== 'pad') { mn.mode = 'pad'; mn.id = -1; Man.thumb = null; } if (hit(9)) { menu(); return true; } if (hit(1)) { Sound.play('tap'); manLeave('left'); return true; }
  const k = stick(g.axes[2] || 0, g.axes[3] || 0, mStick); mn.hold = (g.buttons[7]?.value || 0) > .25 || !!g.buttons[7]?.pressed;
  if (k) { const px = S[173], over = px && Math.hypot(px - Man.x, S[174] - Man.z) < 3.5, slow = over ? .7 + .3 * clamp((k - .4) / .4, 0, 1) : 1; mn.moved = true; mn.busy = 1.1; mn.yawT = turnTo(mn.yawT + mStick[0] * dt * 2.3 * slow); mn.lenT -= mStick[1] * dt * (10 + mn.lenT * .8) * slow; }
  hints([['rs', 'Aim'], ['R2', 'Fire'], ['o', 'Leave gun']]); return true;
}
// Triangle on the gun that the panel shows.
const manKey = hit => hit(3) && manPick() >= 0 && (manEnter(), true), manKeyTip = () => manPick() >= 0 ? [['t', 'Man this gun']] : [];

// ── Weight ──────────────────────────────────────────────────────────────────
MORE.event.push((t, x, z, v) => { if (Man.id < 0 || v !== 1 || (t !== 7 && t !== 10)) return; const big = t === 10; rumble(big ? .9 : .65, big ? .6 : .4, big ? 220 : 150); if (still || !opts.shake) return; mn.kick = big ? .7 : .35; shake = Math.min(1.2, shake + (big ? .5 : .3)); });
MORE.begin.push(manReset);
