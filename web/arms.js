// Gun upgrades and traps: what the panel says, one press to raise a gun, hold to raise all of its kind, and the look of the two new guns' fire.
const TOPS = { 10: 'twin barrels, stops runners', 12: 'reaches a third farther', 13: 'a much wider blast', 14: 'the longest chains', 15: 'bolts never lose force', 18: 'freezes the ground too', 19: 'sets the ground on fire', 20: 'the shot goes on into a second one', 21: 'never spins down fully', 22: 'leaves slow ground behind', 23: 'the beam splits to a second body', 25: 'two more drones' };
// The two supports: who stands near enough to be helped. The Laser, the Cryo sprayer and the Tesla coil take no shells, so an ammo dump does nothing for them.
const AIDS = { 24: k => isGun(k) && k !== 14 && k !== 18 && k !== 23, 26: k => k !== 26 }, aidNear = (k, x, z, f) => { const [n, d] = bd, r = KIND[k].range; let c = 0; for (let i = 0; i < n; i++) { const o = i * 8; if (AIDS[k](d[o+2]) && Math.hypot(d[o] - x, d[o+1] - z) <= r) { c++; if (f) f(d[o], d[o+1], KIND[d[o+2]].size); } } return c; };
const aidLine = (k, x, z, plan) => { if (!AIDS[k]) return ''; const n = aidNear(k, x, z), w = k === 24 ? n === 1 ? 'gun' : 'guns' : n === 1 ? 'building' : 'buildings'; return k === 24 ? n ? `${n} ${w} ${plan ? 'would ' : ''}fire 25% faster.` : 'No gun within 16 m.' : S[5] > S[4] && !plan ? 'Too little power: the shield is down.' : `${n || 'No'} ${w} ${plan ? 'would take' : n === 1 ? 'takes' : 'take'} 40% less damage.`; };
const isGun = k => k > 9 && k < 27 && k !== 11 && k !== 24 && k !== 26 && !isTrap(k), ask9 = (p, what, lv) => cmd(9, what + 8 * lv, p.x, p.z) / 100;
let soldTrap = null, holdT = 0, holdSell = 0; const pulses = [];
const chev = '<path d="M5 15l7-7 7 7"/>', marksOf = lv => `<span class="lv" aria-label="Level ${lv + 1} of 3">${[1, 2].map(i => `<svg viewBox="0 0 24 24" class="${lv >= i ? 'on' : ''}">${chev}</svg>`).join('')}</span>`;
// What this level does, and what the next one would.
const num = v => v < 10 ? String(+v.toFixed(1)) : String(Math.round(v)), pace9 = r => r >= 2 ? `${num(r)}/s` : `${num(1 / r)} s`;
const STAT9 = { Damage: hP('M12 3l1.800 5.700L19 6l-2.700 5.200L22 13l-5.700 1.800L19 20l-5.200-2.700L12 22l-1.800-4.700L5 20l2.700-5.200L2 13l5.700-1.800L5 6l5.200 2.700z'), Cold: IC.snow, Rate: hP('M4 6l6 6-6 6M12 6l6 6-6 6'), Reload: '<circle cx="12" cy="13.500" r="7.500"/>' + hP('M12 9.500v4l2.500 2M10 2.500h4M12 2.500V6'), Range: IC.range };
function gunNumbers(p) {
  const top = p.lv > 1, cold = p.k === 18, row = (name, what, f) => { const a = f(ask9(p, what, p.lv)), b = top ? a : f(ask9(p, what, p.lv + 1)); return `<i title="${name}" aria-label="${name}">${hSvg(STAT9[name])}<b>${a}${a === b ? '' : `<u>${b}</u>`}</b></i>`; };
  return `<em class="gain">${row(cold ? 'Cold' : 'Damage', 0, v => cold ? `${num(v)} s` : num(v))}${row(ask9(p, 1, 0) >= 2 ? 'Rate' : 'Reload', 1, pace9)}${row('Range', 2, v => `${Math.round(v)} m`)}</em>`;
}
const topLine = p => p.lv > 1 ? `${TOPS[p.k][0].toUpperCase()}${TOPS[p.k].slice(1)}.` : `${p.lv ? 'Next' : 'Level 3'}: ${TOPS[p.k]}.`;
function spentOn(p) { let v = 0; if (isGun(p.k)) for (let i = 1; i <= p.lv; i++) v += ask9(p, 3, i); return v; }
// Guns of one kind on screen that can still rise, the lowest level and the nearest first.
function risers(k) { const [n, d] = bd, l = []; for (let i = 0; i < n; i++) { const o = i * 8; if (d[o+2] === k && levels[i] < 2 && inView(d[o], d[o+1], 1)) l.push([d[o], d[o+1], levels[i] * 1000 + Math.hypot(d[o] - cam.x, d[o+1] - cam.z)]); } return l.sort((a, b) => a[2] - b[2]); }
const lacks = p => { const a = Math.ceil(ask9(p, 3, p.lv + 1) - S[0]), b = Math.ceil(ask9(p, 4, p.lv + 1) - S[1]); return a > 0 ? `${fmt(a)} supplies` : b > 0 ? `${fmt(b)} scrap` : ''; };
let manyT = 0, manyN = 0;
// The upgrade button stands on the left of the panel, as far from Sell as it can be, and stays there as a plain plate at the top level.
function showRaise() {
  const p = picked, b = $('#raise'); if (!p || p.trap || build >= 0 || strike >= 0 || !isGun(p.k)) return false;
  if (p.lv > 1) { hHtml(b, `<span class="top">${marksOf(2)}Top level</span>`); hCls(b, 'poor', false); hCls(b, 'full', true); return true; }
  const need = lacks(p), s = ask9(p, 3, p.lv + 1), c = ask9(p, 4, p.lv + 1); if (time - manyT > .4 || time < manyT) { manyT = time; manyN = risers(p.k).length; }
  hHtml(b, `${pad ? glyph('x') : ''}<b>Upgrade</b><span><i class="${S[0] < s ? 'no' : ''}">${hSvg(IC.sup)}${fmt(s)}</i><i class="${S[1] < c ? 'no' : ''}">${hSvg(IC.scr)}${fmt(c)}</i></span><small>${need ? `Need ${need}` : manyN > 1 ? `Hold for all ${manyN}` : ''}</small>`); hCls(b, 'poor', need); hCls(b, 'full', false); return true;
}
const freshen = () => { stats(); levels = pack(15)[1].slice(0, bd[0]); manyT = 0; if (picked) showPicked(); };
function raiseOne() {
  const p = picked; if (!p || p.trap || !isGun(p.k)) return; if (p.lv > 1) { toast('Already at the top level'); return; }
  const need = lacks(p), r = cmd(7, 0, p.x, p.z); if (r) { toast(need ? `Need ${need} more` : WHY[r], true); Sound.play('no'); } freshen();
}
function raiseAll(k) { let n = 0, r = 0; const l = risers(k); for (const [x, z] of l) { r = cmd(7, 0, x, z); if (r) break; n++; } if (n) toast(`${n} ${n > 1 ? 'guns' : 'gun'} upgraded${r ? `. ${WHY[r]} for the other ${l.length - n}` : ''}`); else if (l.length) { toast(WHY[r], true); Sound.play('no'); } freshen(); }
function raiseTap(all) { if (!picked && ghost === null) { const g = hoverAt; if (g) pick(...g); } if (picked && isGun(picked.k)) all ? raiseAll(picked.k) : raiseOne(); }
let hoverAt = null; canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && playing) hoverAt = at(e); });
// A press acts at once when it ends; held for half a second it acts on every one of the kind.
function holdable(b, tap, hold) {
  let T = 0, did = false; const stop = () => { clearTimeout(T); T = 0; b.classList.remove('held'); };
  b.addEventListener('pointerdown', () => { did = false; stop(); if (hold(true)) { b.classList.add('held'); T = setTimeout(() => { stop(); did = true; hold(false); }, 550); } });
  for (const e of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(e, stop); b.oncontextmenu = e => e.preventDefault(); const was = b.onclick; b.onclick = e => { if (did) { did = false; return; } (tap || was)(e); };
}
holdable($('#raise'), () => { Sound.play('tap'); raiseOne(); }, probe => probe ? picked && manyN > 1 && picked.lv < 2 : raiseAll(picked.k));
holdable($('#act'), null, probe => probe ? picked && picked.trap : clearNear(picked));
// Controller: cross on the picked gun raises it, held it raises all of its kind; square held on a trap clears its neighbours too.
function raisePad(o) { const p = picked; if (!p || p.trap || !isGun(p.k) || Math.abs(o[0] - p.x) > 2.1 || Math.abs(o[1] - p.z) > 2.1) return false; holdT = 1e-3; raiseOne(); return true; }
function armsHeld(x, sq, dt) { if (!x) holdT = 0; else if (holdT > 0 && (holdT += dt) > .55) { holdT = 0; if (picked && isGun(picked.k)) raiseAll(picked.k); } if (!sq) { soldTrap = null; holdSell = 0; } else if (soldTrap && (holdSell += dt) > .55) { clearNear(soldTrap); soldTrap = null; holdSell = 0; } }
const raiseHint = () => picked && !picked.trap && isGun(picked.k) && picked.lv < 2 ? [['x', manyN > 1 ? `Upgrade, hold for all ${manyN}` : 'Upgrade']] : [];

// ── Traps ───────────────────────────────────────────────────────────────────
function trapUnder(x, z) { if (!S[85]) return null; const [n, t] = pack(14); let b = null, r = 1.6; for (let i = 0; i < n; i++) { const o = i * 4, q = Math.max(Math.abs(t[o] - x), Math.abs(t[o+1] - z)); if (q < r) { r = q; b = { x: t[o], z: t[o+1], k: t[o+2], hp: t[o+3], trap: 1 }; } } return b; }
function showTrap() { const p = trapUnder(picked.x, picked.z); if (!p || p.k !== picked.k) { picked = null; return info(null); } const hp = Math.ceil(p.hp * 100), back = S[118] ? 0 : Math.floor(KIND[p.k].sup * .6 * (p.k === 17 ? p.hp : 1)); info(`<b>${NAMES[p.k]}</b>${p.k === 17 ? `<span class="hp ${hp < 30 ? 'low' : hp < 65 ? 'mid' : ''}"><u><i style="width:${hp}%"></i></u>${hp}%</span>` : `<em>${p.hp < 1 ? 'Arming' : 'Live'}</em>`}<small>Hold ${pad ? '□' : 'Sell'} to clear all within 12 m.</small>`, `Sell<span>${hSvg(IC.sup)}+${back}</span>`, true); }
function clearNear(p) { const [n, t] = pack(14), l = []; for (let i = 0; i < n; i++) if (t[i*4+2] === p.k && Math.hypot(t[i*4] - p.x, t[i*4+1] - p.z) < 12) l.push([t[i*4], t[i*4+1]]); for (const q of l) cmd(1, 0, ...q); if (l.length) toast(`${l.length} cleared`); picked = null; if (build < 0 && strike < 0) info(null); }
// Why the trap in hand cannot lie under the sight or the pointer.
const trapWhy = k => { const r = cmd(5, k, ...snap(k, ...ghost)); return r ? whyNot(r, k) : ''; };

// ── Fire of the new guns ────────────────────────────────────────────────────
// A cone of pale mist that rolls outwards (the flame jet's shader in cold colours); it lights the ground cold.
const COLD9 = [.30, .75, 1.35];
function frostJet(d, o, len, add) {
  const f = Math.min(1, d[o+5] * 7), x = d[o], z = d[o+1]; if (!(f > 0) || !inView(x, z, len)) return; const c = Math.cos(d[o+3]), s = Math.sin(d[o+3]), n = R.lite ? 5 : 7, L = len - 3; add(x + c * len * .6, z + s * len * .6, len * .55, -10, COLD9, f * .5);
  const p9 = u => [x + c * (3 + L * u), 2.9 - 2.1 * u, z + s * (3 + L * u)], ends = [p9(0), p9(1)], sd = d[o+7] * .53 % 1; qA[0] = qB[0] = sd; qA[1] = qB[1] = f; qA[2] = qB[2] = 1;
  for (let i = 0; i < n; i++) { qA[3] = i / n; qB[3] = (i + 1) / n; R.ribbon(p9(qA[3]), p9(qB[3]), .22 + 3.6 * qA[3], .22 + 3.6 * qB[3], qA, qB, 3, ends); }
  qA[3] = qB[3] = 0;
}
// A rocket is a tracer of kind 4: it waits its turn on the rail, then flies its arc in 1.1 s. `at9` finds a point of the arc.
const FLY = 1.1, at9 = (p, a, b, u, h) => { p[0] = a[0] + (b[0] - a[0]) * u; p[1] = a[1] + (b[1] - a[1]) * u + h * 4 * u * (1 - u); p[2] = a[2] + (b[2] - a[2]) * u; }, HOT9 = [2.0, .95, .35];
function rocketAt(t, o, add) { const u = 1 - t[o+6] / FLY; if (u < 0) return; add(t[o] + (t[o+3] - t[o]) * u, t[o+2] + (t[o+5] - t[o+2]) * u, 11, -10, HOT9, .9); }
function rocketTrail(a, b, t, z) {
  const u = 1 - t / FLY; if (u < 0) return; const h = Math.hypot(b[0] - a[0], b[2] - a[2]) * .24, n = R.lite ? 4 : 7, len = .34;
  for (let i = 0; i < n; i++) { const v0 = Math.max(0, u - len * (i + 1) / n), v1 = Math.max(0, u - len * i / n); if (v1 <= v0) break; at9(sA, a, b, v0, h); at9(sB, a, b, v1, h); const f = 1 - (i + 1) / n, g = 1 - i / n; qA[0] = qA[1] = qA[2] = .10 * f; qA[3] = .34 * f; qB[0] = .10 * g; qB[1] = qB[2] = .09 * g; qB[3] = .34 * g; R.ribbon(sA, sB, (.55 - .35 * f) * z, (.55 - .35 * g) * z, qA, qB, 1); }
  at9(sA, a, b, Math.max(0, u - .045), h); at9(sB, a, b, u, h); qA[0] = 1.2; qA[1] = .35; qA[2] = .05; qB[0] = 6; qB[1] = 3.4; qB[2] = 1.2; qA[3] = qB[3] = 0; R.ribbon(sA, sB, .10 * z, .26 * z, qA, qB, 0); R.burst(b[0] * u + a[0] * (1 - u), sB[1], b[2] * u + a[2] * (1 - u), .75 * z);
}
MORE.event.push((t, x, z) => { if (t === 21) { pulses.push({ x, z, t: time }); if (pulses.length > 12) pulses.shift(); } });
MORE.over.push(F => { for (let i = pulses.length - 1; i >= 0; i--) { const p = pulses[i], u = (time - p.t) / .6; if (u > 1 || u < 0) { pulses.splice(i, 1); continue; } F.rings.push({ x: p.x, z: p.z, r: 2.4 + 4 * Math.sqrt(u), c: [2, 1.3, .4, 1 - u] }); } });
// Said once ever: that guns can be raised, on a calm day when there is money for it.
let toldRaise = store.get('raised');
MORE.hud.push(() => { if (toldRaise || S[9] || S[16] || S[8] < 2 || S[10] < 14 || S[0] < 160 || S[1] < 10 || said.length || S[78] || picked || build >= 0 || strike >= 0 || !$('#card').hidden) return; toldRaise = 1; store.set('raised', 1); toast(pad ? 'Put the sight on a gun: ✕ picks it, ✕ again upgrades it' : 'Tap a gun to upgrade it', false, 6); });
MORE.event.push(t => { if (t === 21 && !toldRaise) { toldRaise = 1; store.set('raised', 1); } });
MORE.begin.push(() => { picked = null; drawItems(); pulses.length = 0; soldTrap = null; holdT = 0; });
// Rings for the supports: each one helped gets a small ring while an ammo dump or a pylon is in hand or picked, and the reach of those already built shows faintly while something they could help is being placed.
const AIDC = [.45, 1.5, .7, .85], AIDF = [.35, .9, .55, .30], SHOTC = [1.25, .55, .2, .45];
MORE.over.push(F => {
  const g = build >= 0 && ghost ? snap(build, ...ghost) : null, k = g ? build : picked && !picked.trap ? picked.k : -1, ring = (x, z, s) => { if (F.rings.length < 70) F.rings.push({ x, z, r: s * 1.1 + .5, c: AIDC }); };
  if (k === 24) aidNear(24, g ? g[0] : picked.x, g ? g[1] : picked.z, ring);
  if (g) for (const a of [24, 26]) if (k !== a && AIDS[a](k)) { const [n, d] = bd; for (let i = 0; i < n; i++) { const o = i * 8; if (d[o+2] === a && inView(d[o], d[o+1], KIND[a].range)) F.rings.push({ x: d[o], z: d[o+1], r: KIND[a].range, c: Math.hypot(d[o] - g[0], d[o+1] - g[1]) <= KIND[a].range ? AIDC : AIDF }); } }
  if (strike === 6 && aim) F.rings.push({ x: aim.x, z: aim.z, r: 34, c: SHOTC });
  if (ship && S[16] + S[9] && shipTime() < ship.till) F.rings.push({ x: ship.x, z: ship.z, r: 26, c: [1.2, .5, .2, .22 + .12 * Math.sin(time * 5) ** 2] });
});
// Where the gunship is circling, for as long as it stays.
let ship = null; const shipTime = () => S[16] ? S[17] : S[8] * 1e4 + S[10]; MORE.begin.push(() => { ship = null; }); MORE.event.push((t, x, z, v) => { if (t === 45) ship = { x, z, till: shipTime() + v }; });
