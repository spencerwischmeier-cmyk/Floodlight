// Boss nights: the warning by day, the health bar, the arrival and the fall.
const BOSS = { 9: { n: 'The Butcher', what: 'Charges the wall and slams everything within 6 m.', stop: 'Bullets, fire and arcs hardly hurt it. Rail cannons, mortars, mines and strikes do.', cut: [], tall: 5.6, stride: 2.3 },
  10: { n: 'The Colossus', what: 'Throws wreckage at your guns from 60 m, and walls do not hold it.', stop: 'Bullets, fire and arcs hardly hurt it. Mass rail cannons and mortars, and save every strike for it.', cut: [60, 30], tall: 9, stride: 3.4 } };
const BOSS_FACE = '<svg class="ic" viewBox="0 0 24 24"><path d="M4 5c1 3 2 4 4 5M20 5c-1 3-2 4-4 5M6 13a6 6 0 0112 0c0 2.500-1 4-2.500 5V21h-7v-3C7 17 6 15.500 6 13zM9.500 13.500h.01M14.500 13.500h.01"/></svg>';
const bossBar = document.createElement('div'), bossDue = document.createElement('button'), bossTell = document.createElement('button');
bossBar.id = 'boss'; bossBar.className = 'steel rim'; bossBar.hidden = true; bossBar.innerHTML = `${BOSS_FACE}<span></span><u><s></s><i></i></u><b></b>`;
bossDue.id = 'due'; bossDue.className = 'panel tag'; bossDue.hidden = true; bossDue.innerHTML = `${BOSS_FACE}<span><b></b><em></em><s>tonight</s></span><p><span></span><span></span></p>`;
bossTell.id = 'bossmark'; bossTell.hidden = true; bossTell.innerHTML = `<i><svg viewBox="0 0 24 24"><path d="M12 2l7 9h-4v11H9V11H5z"/></svg></i>${BOSS_FACE}<span></span>`;
$('#notes').prepend(bossDue, bossBar);
let bossWas = 0, bossShown = 1, bossWalk = 0, bossOpen = false, bossTill = 0, bossTold = -1, bossHand = null; const bossAt = [0, 0];
const bossGo = () => { if (!S[79]) return false; cam.x = S[81]; cam.z = S[82]; bound(); return true; };
bossTell.onclick = () => { Sound.play('tap'); bossGo(); };
// The day's warning stands open for a while, then folds to one line. A tap, I or the round button opens it again.
function bossInfo(open = !bossOpen, secs = 14) { if (!S[83] || S[9]) return false; bossOpen = open; bossTill = time + secs; hCls(bossDue, 'open', open); hudBox = []; toastTop(); return true; }
bossDue.onclick = () => { Sound.play('tap'); bossInfo(); };
addEventListener('keydown', e => { if (e.key.toLowerCase() === 'i' && !e.repeat && !e.metaKey && !e.ctrlKey && playing && !paused) bossInfo(); });
MORE.begin.push(() => { bossWas = 0; bossTold = -1; bossOpen = false; bossHand = null; bossBar.hidden = bossDue.hidden = bossTell.hidden = true; hCls(bossDue, 'open', false); $('#marks').append(bossTell); });
MORE.event.push((t, x, z, v) => {
  const near = clamp(1.25 - Math.hypot(x - cam.x, z - cam.z) / 95, 0, 1), jolt = k => { if (opts.shake) shake = Math.min(1.6, shake + k * near); };
  if (t === 18) { const b = BOSS[v]; if (!b) return; bossShown = 1; bossWalk = 0; bossAt[0] = x; bossAt[1] = z; card(b.n, [`<span class="chip">${BOSS_FACE}Coming from the ${sideName(side(Math.atan2(z - 128, x - 128)))}</span>`], 'bossin'); }
  else if (t === 19) { const b = BOSS[v]; bossHand = null; if (b) card(`${b.n} is down`, [tag('sup', '400 supplies'), `<span class="chip">${hSvg(IC.scr)}60 scrap</span>`, S[11] + S[12] > 20 ? '<span class="chip">The horde falters</span>' : ''], 'bossdown'); jolt(.5); }
  else if (t === 26 && v) jolt(v > 1 ? 1.3 : .8); else if (t === 27) { if (v === 1) bossHand = [x, z]; else if (v === 2) jolt(1); } else if (t === 28) jolt(v > 1 ? .7 : .3);
});
// Its footfalls carry: heard and felt. The drawn body says when a foot lands (MORE.step); without that they go by the distance walked.
let bossTrod = -9;
function bossStep(x, z, k) { const [rx, rz] = right(), dx = x - cam.x, dz = z - cam.z, far = Math.hypot(dx, dz), v = clamp(1.3 - far / (cam.d * 1.7 + 45), .12, 1); Sound.play('step', v * (k > 9 ? 1 : .8), (dx * rx + dz * rz) / (cam.d * .55 + 12), k > 9 ? .86 : 1.05); if (opts.shake && !still) shake = Math.min(1.6, shake + .16 * v * v); }
(MORE.step ||= []).push((x, z, kind, what) => { if (what || !playing || paused) return; bossTrod = time; bossStep(x, z, kind + 1); });
MORE.hud.push(() => {
  const k = S[79], b = BOSS[k], due = !S[9] && !S[16] && BOSS[S[83]];
  if (!!b === bossBar.hidden) { hHide(bossBar, !b); hudBox = []; toastTop(); }
  if (b) { const hp = clamp(S[80], 0, 1), e = bossBar.children; hTxt(e[1], b.n); bossShown = Math.max(hp, bossShown - (bossShown - hp > .002 ? Math.max(.004, (bossShown - hp) * .12) : 1)); hVar(bossBar, '--f', hp.toFixed(3)); hVar(bossBar, '--g', bossShown.toFixed(3)); hTxt(e[3], `${Math.max(1, Math.ceil(hp * 100))}%`);
    if (bossWas !== k) hHtml(e[2], `<s></s><i></i>${b.cut.map(c => `<em class="cut" style="left:${c}%"></em>`).join('')}`);
    const d = Math.hypot(S[81] - bossAt[0], S[82] - bossAt[1]); bossAt[0] = S[81]; bossAt[1] = S[82]; bossWalk += Math.min(d, 3);
    if (bossWalk > b.stride) { bossWalk %= b.stride; if (time - bossTrod > 3) bossStep(S[81], S[82], k); } }
  bossWas = k;
  if (!!due === bossDue.hidden) { hHide(bossDue, !due); hudBox = []; toastTop(); }
  if (due) { const e = bossDue; hHtml(e.children[1].firstChild, due.n); hTxt(e.children[1].children[1], `comes tonight from the ${sideName(side(S[52]))}`); hTxt(e.children[2].firstChild, due.what); hTxt(e.children[2].lastChild, due.stop);
    if (bossTold !== S[8] && S[10] > 1.5 && $('#card').hidden && !S[78]) { bossTold = S[8]; if (!tidy()) bossInfo(true, 7); }
    if (bossOpen && (time > bossTill || build >= 0)) bossInfo(false); }
});
// Warning rings, the wreck in its hands and in the air, and the pointer to where it is.
let bossOut = null; const bossRing = [2.4,.20,.05,.95], bossCore = [2.0,.42,.08,.8];
MORE.over.push(F => {
  if (!S[79] && !bossHand) { if (!bossTell.hidden) bossTell.hidden = true; if (!S[9]) return; }
  const [m, h] = pack(11), beat = still ? 1 : .72 + .28 * Math.sin(time * 16);
  for (let i = 0; i < m; i++) { const o = i * 7, k = h[o+5], t = h[o+4]; if (k !== 20 && k !== 21) continue; const u = clamp(1 - t / h[o+6], 0, 1); bossRing[3] = .95 * beat;
    F.rings.push({ x: h[o], z: h[o+1], r: h[o+2], c: bossRing, fill: 1 }, { x: h[o], z: h[o+1], r: Math.max(.6, h[o+2] * u), c: bossCore });
    if (k === 20 && t < 2.8) { const top = 10, a = bossHand && t < 2.2 ? bossHand : [S[81], S[82]], q = clamp(1 - t / 2.2, 0, 1), y = t > 2.2 ? top * clamp((2.65 - t) / .35, 0, 1) : top * (1 - q) + 46 * q * (1 - q), x = a[0] + (h[o] - a[0]) * q, z = a[1] + (h[o+1] - a[1]) * q;
      F.ghosts.push({ k: 8, x, y, z, yaw: time * 6, hp: .35 }, { k: 8, x: x + .9, y: y + .8, z: z + .5, yaw: time * 6 + 1.9, hp: .2 }, { k: 8, x: x - 1, y: y - .7, z: z - .6, yaw: time * 6 - 1.2, hp: .15 });
      if (q > .02) { const p = Math.max(0, q - .10); R.ribbon([a[0] + (h[o] - a[0]) * p, top * (1 - p) + 46 * p * (1 - p) + 1, a[1] + (h[o+1] - a[1]) * p], [x, y + 1, z], .1, 1.5, [0,0,0,0], [.26,.085,.018,.5], 1); } } }
  if (!S[79]) return;
  // Off the screen an arrow on the rim says which way; on it a small mark stands over the head.
  const b = BOSS[S[79]], [px, py, pw] = R.project(S[81], b.tall, S[82]), out = pw < 0 || Math.abs(px) > .97 || Math.abs(py) > .95, busy = !$('#pause').hidden || !$('#card').hidden || !$('#lab').hidden;
  if (bossTell.hidden !== busy) bossTell.hidden = busy; if (busy) return; hCls(bossTell, 'out', out); hTxt(bossTell.lastChild, out ? `${Math.round(Math.hypot(S[81] - cam.x, S[82] - cam.z))} m` : '');
  let sx = (px * .5 + .5) * vw, sy = (.5 - py * .5) * vh - 12, r = Math.PI;
  if (out) { const [gx, gy, gw] = R.project(S[81], 1, S[82]); let dx = gx, dy = -gy; if (gw < 0) { dx = -gx; dy = 1; } dx *= vw; dy *= vh; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; r = Math.atan2(dx, -dy);
    let q = Math.min((vw / 2 - 34) / Math.max(.001, Math.abs(dx)), (vh / 2 - 34) / Math.max(.001, Math.abs(dy))); for (; q > 60; q -= 8) { sx = vw / 2 + dx * q; sy = vh / 2 + dy * q; if (!hudBox.some(e => sx + 32 > e.left && sx - 32 < e.right && sy + 46 > e.top && sy - 30 < e.bottom) && !Object.values(marks).some(e => Math.abs(e.__x - sx) < 92 && Math.abs(e.__y + 10 - sy) < 64)) break; } }
  // On the rim it glides round the wall markers instead of jumping.
  if (out && bossOut) { sx = bossOut[0] + (sx - bossOut[0]) * .3; sy = bossOut[1] + (sy - bossOut[1]) * .3; } bossOut = out ? [sx, sy] : null;
  bossTell.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)`; hVar(bossTell, '--r', `${r.toFixed(2)}rad`);
});
