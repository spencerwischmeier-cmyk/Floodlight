// Behind a gun: what is drawn while one is manned. The button on its panel, the crosshair, the lane and the landing ring, the card of the gun, short lines at the edge, and a clear view past towers.
// Man (man.js) says which gun and where it points; nothing here decides anything. Everything that moves each picture is moved by transform or drawn as ribbons, so that the page lays nothing out.
const ManLook = (() => {
  const GUNS = { 10: 1, 13: 1, 15: 1 }, on = () => typeof Man === 'object' && Man.id >= 0, mk = (html, to, id) => { const d = document.createElement('div'); d.innerHTML = html; const e = d.firstElementChild; if (id) e.id = id; to.append(e); return e; };
  const SIGHT = '<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><path d="M12 1v6M12 17v6M1 12h6M17 12h6"/></svg>';
  // ── The button over the gun's panel ──
  const but = mk(`<button hidden>${SIGHT}<span>Man this gun</span><kbd>Enter</kbd><i></i></button>`, $('#right'), 'manBtn');
  const slotOf = p => { const [n, d] = bd; for (let i = 0; i < n; i++) if (d[i*8] === p.x && d[i*8+1] === p.z && d[i*8+2] === p.k) return d[i*8+7]; return -1; };
  const can = () => playing && !paused && !ended && !on() && !!picked && !!GUNS[picked.k] && build < 0 && strike < 0 && !!(S[9] || S[16]), dead = () => picked.k === 15 && (powerOut() || S[4] <= 0);
  but.onclick = () => { if (!can()) return; Sound.play('tap'); Man.enter(slotOf(picked)); };
  // ── The glass ──
  const box = mk(`<div hidden><div class="sight"><svg viewBox="-36 -36 72 72"><g class="un"><circle r="21"/><path d="M0-31v13M0 18v13M-31 0h13M18 0h13"/></g><g class="up"><circle class="load" r="21" pathLength="24" transform="rotate(-90)"/><path d="M0-31v13M0 18v13M-31 0h13M18 0h13"/></g><circle class="dot" r="2.200"/></svg></div>
    <div class="thumb" hidden><svg viewBox="-62 -62 124 124"><circle r="44"/><path d="M0-58l6 7h-12zM0 58l6-7h-12zM-58 0l7-6v12zM58 0l-7-6v12z"/></svg><i></i></div>
    <div class="card"><b></b><span></span><u><i></i></u></div><button class="out"><svg viewBox="0 0 18 18"><path d="M11 3L5 9l6 6"/></svg><span>Leave gun</span></button><div class="edge" role="status"></div></div>`, document.body, 'mg');
  const q = s => box.querySelector(s), sight = q('.sight'), load = q('.load'), thumbE = q('.thumb'), knob = q('.thumb i'), card = q('.card'), nameE = q('.card b'), subE = q('.card span'), bar = q('.card u i'), edge = q('.edge');
  q('.out').onclick = () => { Sound.play('tap'); Man.leave(1); };
  // ── Lines at the edge: what is lost elsewhere, and on which side as one looks now ──
  let lineT = 0, lineK = '', hq = 1, hqT = -9; const ARROW = { left: 'M15 4l-8 8 8 8', right: 'M9 4l8 8-8 8', ahead: 'M4 15l8-8 8 8', behind: 'M4 9l8 8 8-8' };
  function say(t, side, bad = true) { const k = t + side; if (k === lineK && time - lineT < 4) { lineT = time; return; } lineK = k; lineT = time; edge.className = `edge ${side || 'ahead'}${bad ? ' bad' : ''}`; hHtml(edge, `<p><svg viewBox="0 0 24 24"><path d="${ARROW[side] || ARROW.ahead}"/></svg><span>${t}</span></p>`); const e = edge.firstElementChild; e.style.animation = 'none'; e.offsetWidth; e.style.animation = ''; }
  const where = (x, z) => { let a = Math.atan2(z - Man.z, x - Man.x) - Man.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(a) < .5 ? 'ahead' : Math.abs(a) > 2.4 ? 'behind' : a > 0 ? 'right' : 'left'; };
  MORE.event.push((t, x, z, v) => { if (!on()) return; if (t === 4) { const s = where(x, z), w = s === 'left' || s === 'right' ? ` on the ${s}` : ` ${s}`; say(isWall(v) ? `Wall broken${w}` : `${NAMES[v]} lost${w}`, s); } });
  const wide = v => (v = Math.round(v * 100), v);
  // ── Ten times a second: the button, the card, the command post ──
  let since = 0, kills0 = 0;
  MORE.hud.push(() => {
    const c = can(); if (but.hidden === c) hudBox = []; hHide(but, !c); if (c) { const no = dead(); hCls(but, 'off', no); hTxt(but.children[1], no ? 'No power for this gun' : 'Man this gun'); hHtml(but.lastElementChild, pad ? glyph(Man.key || 't') : ''); }
    if (!on()) return; const k = Man.kind, [n, d] = bd; let i = 0; while (i < n && d[i*8+7] !== Man.id) i++; if (i === n) return; const lv = (levels[i] | 0) + 1, hp = d[i*8+4], f = S[176] > 1 ? S[176] : 1.5, faster = `${wide(f - 1)}% faster`, won = Math.max(0, S[175] | 0);
    if (S[20] < hq - .004 && time - hqT > 6) { hqT = time; say(`Command post hit, ${Math.max(0, Math.ceil(S[20] * 100))}% left`, where(128, 128)); } hq = S[20];
    hTxt(nameE, NAMES[k]); hCls(card, 'hurt', hp < .5); hTxt(subE, hp < .5 ? `Gun at ${Math.max(1, Math.ceil(hp * 100))}%` : S[169] < .05 ? 'No power' : k === 15 && time - since > 6 ? S[165] > .97 ? 'Charged' : 'Charging' : time - since < 6 || !won ? `Level ${lv}, ${k === 10 ? 'fires' : k === 13 ? 'reloads' : 'charges'} ${faster}` : `Level ${lv}, ${fmt(won)} killed`);
    if (!edge.hidden && time - lineT > 3.6 && lineK) { lineK = ''; hHtml(edge, ''); }
  });
  // ── Each picture ──
  const A = [0, 0, 0], B = [0, 0, 0], RAIL = [.28, .62, 1.05, .55], RAILF = [.05, .11, .19, .05], GOLD = [1.15, .66, .16, .85], GOLDF = [.55, .32, .08, .35], WHITE = [.8, .8, .76, .6];
  // A line on the glass keeps its thickness: the farther, the wider in metres.
  const thick = p => { const e = R.cam.e; return .00135 * Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]); }, line = (c, k = 1) => R.ribbon(A, B, thick(A) * k, thick(B) * k, c, c, 2), to = (p, x, y, z) => { p[0] = x; p[1] = y; p[2] = z; };
  let shown = false, loadWas = -1, barWas = -1, thumbOn = false;
  function show(v) { if (shown === v) return; shown = v; document.body.classList.toggle('manned', v); hHide(box, !v); hudBox = []; if (v) { since = time; lineK = ''; hHtml(edge, ''); hq = S[20]; hqT = time; kills0 = 0; } else { thumbOn = false; hHide(thumbE, true); } }
  function frame() {
    if (!on() || !playing || ended) return show(false); show(true); const go = Man.go ?? 1, c = Math.cos(Man.yaw), s = Math.sin(Man.yaw), ax = Man.x + c * Man.len, az = Man.z + s * Man.len, k = Man.kind, vis = clamp(go * 2 - 1, 0, 1).toFixed(2); hVar(box, '--go', vis);
    if (go < .5) return; const ready = clamp(S[165] || 0, 0, 1);
    if (k === 13) { // The ring lies at head height, or the crowd would hide it.
      const r = S[168] || 7, n = R.lite ? 32 : 44, e = R.cam.e; for (let i = 0; i < n; i++) { const a = i / n * 6.28319, b = (i + 1) / n * 6.28319; to(A, ax + Math.cos(a) * r, 2, az + Math.sin(a) * r); to(B, ax + Math.cos(b) * r, 2, az + Math.sin(b) * r); line(GOLD, 1.3); if (i % 3 === 0) { to(A, ax + Math.cos(a) * r * .3, 2, az + Math.sin(a) * r * .3); to(B, ax + Math.cos(b) * r * .3, 2, az + Math.sin(b) * r * .3); line(GOLDF); } }
      // The way of the shell, in dots that run with it.
      const top = 5 + Man.len * .22, m = 26, run = time * .5 % 1; for (let i = 0; i < m; i++) { const u = (i + run) / m, v = u + .008, h = w => 2.4 * (1 - w) + 1.2 * w + top * 4 * w * (1 - w); to(A, Man.x + c * Man.len * u, h(u), Man.z + s * Man.len * u); to(B, Man.x + c * Man.len * v, h(v), Man.z + s * Man.len * v); line(WHITE, 1.1); } }
    else if (k === 15) { const far = S[166] || 50, w = S[168] || 1.1; for (const o of [-w, w]) { to(A, Man.x + c * 4.5 - s * o, 2.2, Man.z + s * 4.5 + c * o); to(B, Man.x + c * far - s * o, 1, Man.z + s * far + c * o); line(RAIL); } to(A, Man.x + c * 4.5, 2.2, Man.z + s * 4.5); to(B, Man.x + c * far, 1, Man.z + s * far); R.ribbon(A, B, w, w, RAILF, RAILF, 2); }
    if (k === 13) { if (sight.__k !== 13) { sight.__k = 13; sight.style.visibility = 'hidden'; } } else { if (sight.__k !== k) { sight.__k = k; sight.style.visibility = ''; } const p = R.project(ax, 1, az); sight.style.transform = `translate(${((p[0] * .5 + .5) * vw).toFixed(1)}px,${((.5 - p[1] * .5) * vh).toFixed(1)}px)`; const l = k === 15 ? Math.round(ready * 24) : 24; if (l !== loadWas) { loadWas = l; load.setAttribute('stroke-dasharray', `${l} 48`); } hCls(sight, 'rest', Man.fire === false || Man.fire === 0); }
    const b = Math.round((k === 10 ? 1 : ready) * 50) / 50; if (b !== barWas) { barWas = b; bar.style.transform = `scaleX(${b})`; }
    const t = Man.thumb; if (!!t !== thumbOn) { thumbOn = !!t; hHide(thumbE, !t); } if (t) { const dx = t[2] - t[0], dy = t[3] - t[1], l = Math.hypot(dx, dy), m = l > 34 ? 34 / l : 1; thumbE.style.transform = `translate(${t[0].toFixed(1)}px,${t[1].toFixed(1)}px)`; knob.style.transform = `translate(${(dx * m).toFixed(1)}px,${(dy * m).toFixed(1)}px)`; }
  }
  // ── A clear view ──
  // Anything tall between the eye and the spot one aims at thins out, and comes back when one looks elsewhere. The row's seventh number, how freshly hit it was, carries it to the shader as -1 minus how thin.
  const TALL = { 0: 9, 1: 3, 2: 4, 3: 5, 4: 4.5, 5: 5, 6: 4, 7: 6, 10: 3, 11: 9, 12: 3.5, 13: 3, 14: 6.5, 15: 4, 18: 3.2, 19: 4, 20: 9, 21: 3.5, 22: 5.5, 23: 4.5, 24: 3, 25: 3.5, 26: 7.5 }, thin = new Map();
  function veil(n, d, dt) {
    const me = on(); if (!me && !thin.size) return; const e = R.cam?.e, c = me ? Math.cos(Man.yaw) : 1, s = me ? Math.sin(Man.yaw) : 0, go = me ? Man.go ?? 1 : 0, f0 = 1 - Math.exp(-dt * 9), ex = e ? e[0] : 0, ez = e ? e[2] : 0, eh = e ? e[1] : 5, reach = me ? Math.max(12, (Man.x + c * Man.len - ex) * c + (Man.z + s * Man.len - ez) * s) : 1;
    for (let i = 0; i < n; i++) { const o = i * 8, k = d[o+2], id = d[o+7]; if (me && id === Man.id) { d[o+3] = Man.yaw; continue; } let want = 0; const was = thin.get(id) || 0;
      if (me && go > .2 && !isWall(k)) { const dx = d[o] - ex, dz = d[o+1] - ez, f = dx * c + dz * s, size = KIND[k].size; if (f > -size && f < reach) { const l = Math.abs(dz * c - dx * s), ray = eh + (1 - eh) * clamp(f / reach, 0, 1), w = size + .8 + Math.max(0, f) * .16; if ((TALL[k] || 4) > ray - 1 - f * .04) want = clamp((w - l) / 1.2, 0, 1) * .84; } }
      if (!want && !was) continue; const v = was + (want - was) * f0; if (v < .02 && !want) { thin.delete(id); continue; } thin.set(id, v); if (v > .03) d[o+6] = -1 - v; }
  }
  return { frame, say, veil, get on() { return shown; } };
})();
