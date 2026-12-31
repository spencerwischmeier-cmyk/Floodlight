// The panels over the battlefield: supplies, wave, build cards, strikes, map, markers and short messages.
// hud() runs ten times a second, so everything here touches the page only when a value has changed.
const hTxt = (e, t) => { if (e.__t !== t) { e.__t = t; e.textContent = t; } }, hHtml = (e, t) => { if (e.__h !== t) { e.__h = t; e.innerHTML = t; } }, hVar = (e, k, v) => { const o = e.__v ||= {}; if (o[k] !== v) { o[k] = v; e.style.setProperty(k, v); } }, hCls = (e, c, on) => { if (e.classList.contains(c) !== !!on) e.classList.toggle(c, !!on); }, hHide = (e, on) => { if (e.hidden !== !!on) e.hidden = !!on; };
const hSvg = (d, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24">${d}</svg>`, hP = d => `<path d="${d}"/>`;
const IC = { sup: hP('M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9'), scr: '<circle cx="12" cy="12" r="3.500"/>' + hP('M10 2.500h4l.6 2.700 2.300 1 2.400-1.500 2 3.400-1.900 1.900v4l1.900 1.900-2 3.400-2.400-1.500-2.300 1-.6 2.700h-4l-.6-2.700-2.300-1-2.400 1.500-2-3.400L4.600 14v-4L2.700 8.100l2-3.400 2.400 1.500 2.300-1z'), crew: hP('M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-5 4-7 8-7s8 2 8 7'), pow: hP('M13 2L5 14h6l-1 8 9-13h-7z'), range: '<circle cx="12" cy="12" r="8.500"/>' + hP('M12 12l6-6M12 12h.01'), kill: hP('M7 17.500c-2-1.300-3-3.500-3-6a8 8 0 0116 0c0 2.500-1 4.700-3 6V21H7zM9 12h.01M15 12h.01M12 18v3'),
  clear: hP('M20 14A8.500 8.500 0 0110 4a8.500 8.500 0 1010 10z'), harvest: '<circle cx="12" cy="10" r="6"/>' + hP('M3 20h18M6 17h2M16 17h2'), fog: hP('M4 8h16M6 12h12M3 16h18M8 20h8'), rain: hP('M7 14a4.500 4.500 0 01.5-9 5.500 5.500 0 0110 2 3.500 3.500 0 010 7zM8 17l-1 3M13 17l-1 3M18 17l-1 3'), storm: hP('M7 13a4.500 4.500 0 01.5-9 5.500 5.500 0 0110 2 3.500 3.500 0 010 7M13 10l-3 5h4l-3 6'), snow: hP('M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9'), blood: '<circle cx="12" cy="12" r="7.500" style="fill:var(--alarm);stroke:var(--alarm)"/>' };
const SKY = { clear: 'Clear', harvest: 'Harvest moon', fog: 'Fog', rain: 'Rain', storm: 'Storm', snow: 'Snow', blood: 'Blood moon' };
const TABI = ['M3.500 11L12 4l8.500 7M6 9.500V20h12V9.500M10 20v-5h4v5', 'M14.500 6.500a4.500 4.500 0 01-6 6L4.500 16.500a2.100 2.100 0 003 3l4-4a4.500 4.500 0 006-6l-2.700 2.700-2.500-.5-.5-2.500z', 'M13 2L5 14h6l-1 8 9-13h-7z', 'M3 6h18v12H3zM3 12h18M9 6v6M15 6v6M6 12v6M12 12v6M18 12v6', 'M12 3v5M12 16v5M3 12h5M16 12h5M12 5.500a6.500 6.500 0 100 13 6.500 6.500 0 000-13z'];
// PlayStation buttons as drawn shapes, so no font has to have them.
const glyph = k => { const f = { x: ['#9dbcf0', 'M8 8l8 8M16 8l-8 8'], o: ['#ff8f86', 'M12 7.200a4.800 4.800 0 100 9.600 4.800 4.800 0 000-9.600z'], s: ['#f0a6d6', 'M7.800 7.800h8.400v8.400H7.800z'], t: ['#7fdcc0', 'M12 6.800l5 8.700H7z'] }[k];
  if (f) return `<svg class="gl" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11"/><path style="stroke:${f[0]}" d="${f[1]}"/></svg>`;
  if (k === 'dpad') return '<svg class="gl" viewBox="0 0 24 24"><path style="fill:#2b332a;stroke:#dfe2d2;stroke-width:1.500" d="M9 2.500h6V9h6.500v6H15v6.500H9V15H2.500V9H9z"/></svg>';
  if (k === 'opt' || k === 'pad') return `<svg class="gl wide" viewBox="0 0 34 24"><rect x="1" y="${k === 'pad' ? 3 : 6}" width="32" height="${k === 'pad' ? 18 : 12}" rx="${k === 'pad' ? 4 : 6}"/>${k === 'opt' ? '<path style="stroke-width:1.500" d="M11 10h12M11 12.500h12M11 15h12"/>' : '<path style="stroke-width:1.500" d="M5 16h24"/>'}</svg>`;
  if (k === 'ls' || k === 'rs' || k === 'L3' || k === 'R3') return `<svg class="gl" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11"/><circle cx="12" cy="12" r="7.500" style="fill:#3b4639"/><text x="12" y="16">${k[0].toUpperCase()}</text></svg>`;
  return `<svg class="gl wide" viewBox="0 0 34 24"><path style="fill:#2b332a;stroke:#dfe2d2;stroke-width:1.200" d="${k[1] === '2' ? 'M5 22V9q0-7 7-7h10q7 0 7 7v13z' : 'M2 19V11q0-6 6-6h18q6 0 6 6v8z'}"/><text x="17" y="17">${k}</text></svg>`; };

// Messages: up to two at once, a repeat only renews the one on screen, and an important one is never pushed out by a small one.
const said = []; let sayNext = [];
function toast(t, bad, secs = 2.6) {
  const box = $('#toast'), old = said.find(m => m.t === t); if (old) { clearTimeout(old.T); old.T = setTimeout(old.end, secs * 1000); return; } if (sayNext.some(m => m[0] === t)) return;
  const big = secs >= 4; if (said.length > 1) { const small = said.find(m => !m.big); if (small) small.end(); else if (big) { sayNext.push([t, bad, secs]); if (sayNext.length > 3) sayNext.shift(); return; } }
  const e = document.createElement('div'); e.className = 'panel msg' + (bad ? ' bad' : '') + (big ? ' big' : ''); e.textContent = t; if (big) box.prepend(e); else box.append(e); hCls(box, 'mid', !playing); toastTop();
  const m = { t, big, end() { clearTimeout(m.T); const i = said.indexOf(m); if (i < 0) return; said.splice(i, 1); e.classList.add('out'); setTimeout(() => e.remove(), 180); const n = sayNext.shift(); if (n) setTimeout(() => toast(...n), 200); } }; m.T = setTimeout(m.end, secs * 1000); said.push(m);
}
function hushToasts() { sayNext = []; for (const m of [...said]) m.end(); }
function toastTop() { if (!playing) return; let y = 0; for (const q of ['#state', '#hq', '#warn']) { const e = $(q); if (!e.hidden) y = Math.max(y, e.getBoundingClientRect().bottom); } hVar($('#toast'), '--y', `${Math.round(y + 8)}px`); }

$('#go').insertAdjacentHTML('beforeend', glyph('t')); $('#tabs').innerHTML = TABS.map((t, i) => `<button data-t="${i}">${hSvg(hP(TABI[i]))}<span>${t[0]}</span></button>`).join('') + glyph('L1') + glyph('R1');
$('#strikes').innerHTML = STRIKES.map((s, i) => `<button class="panel" data-k="${i}" aria-label="${s[0]}">${hSvg(s[2])}<span>${s[0]}</span><em></em><kbd>${'JKL;'[i]}</kbd><i hidden><b></b></i></button>`).join('');
// The build dock folds to its tabs when nothing is being built. Where there is room it stays open by day.
let dockOpen = false, wasNight = null; const roomy = () => vh > 620 && !S[16];
function dock(open) { if (dockOpen === open && $('#dock').classList.contains('shut') === !open) return; dockOpen = open; hCls($('#dock'), 'shut', !open); drawTabs(); hudBox = []; }
function layHud() { wasNight = null; hushToasts(); for (const e of $$('#res b')) e.__n = null; const kb = $('#sKill b'); if (kb) kb.__n = null; coolWas.fill(0); coolMax.fill(0); attackAt = {}; dock(roomy() && !S[9]); }
const drawTabs = () => $$('#tabs button').forEach((b, i) => { hCls(b, 'on', dockOpen && i === tab); hCls(b, 'was', i === tab); });
// Portraits are cut to what is drawn in them, so that every building fills its card.
let cutFor = null, cuts = []; function portrait(k) { if (cutFor !== icons) { cutFor = icons; cuts = []; }
  if (!cuts[k]) { const w = icons[k].width, h = icons[k].height, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = w; c.height = h; g.drawImage(icons[k], 0, 0); const d = g.getImageData(0, 0, w, h).data; let a = w, b = h, x1 = 0, y1 = 0; for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 24) { if (x < a) a = x; if (x > x1) x1 = x; if (y < b) b = y; if (y > y1) y1 = y; } cuts[k] = x1 > a ? [a, b, x1 - a + 2, y1 - b + 2] : [0, 0, w, h]; }
  const [x, y, w, h] = cuts[k], c = document.createElement('canvas'), W = 216, H = 144, s = Math.min(W / w, H / h); c.width = W; c.height = H; c.getContext('2d').drawImage(icons[k], x, y, w, h, (W - w * s) / 2, H - h * s, w * s, h * s); return c; }
const costOf = i => `<i data-c="0" data-v="${i.sup}">${hSvg(IC.sup)}${i.sup}</i>${i.scrap ? `<i data-c="1" data-v="${i.scrap}">${hSvg(IC.scr)}${i.scrap}</i>` : ''}`;
const lockOf = i => i.crew < 0 && S[3] - i.crew > S[2] ? 'crew' : i.power < 0 && S[5] - i.power > S[4] ? 'power' : '';
function drawItems() {
  drawTabs(); $('#items').replaceChildren(...TABS[tab][1].map((k, n) => { const b = document.createElement('button'), i = KIND[k]; b.dataset.b = k; b.append(portrait(k)); b.insertAdjacentHTML('beforeend', `<span>${NAMES[k]}</span><em>${costOf(i)}</em><u></u><kbd>${'zxcvb'[n]}</kbd>`); b.classList.toggle('on', k === build); return b; })); cards();
}
function cards() { for (const b of $$('#items button')) { const i = KIND[+b.dataset.b], l = lockOf(i); hCls(b, 'poor', S[0] < i.sup || S[1] < i.scrap); hCls(b, 'lock', l); hTxt(b.querySelector('u'), l ? `Needs ${l}` : ''); for (const e of b.querySelectorAll('em i')) hCls(e, 'no', S[+e.dataset.c] < +e.dataset.v); } }
const chip = (i, t, bad) => `<i class="${bad ? 'no' : ''}">${hSvg(IC[i])}${t}</i>`;
const reach = k => KIND[k].range * (k === 11 || k === 5 ? 1 : 1 + (S[35] || 0) * .1);
function showBuild() { const k = build, i = KIND[k], l = lockOf(i), short = Math.ceil(Math.max(0, i.sup - S[0])), scr = Math.ceil(Math.max(0, i.scrap - S[1]));
  const why = short || scr ? `Need ${[short && `${fmt(short)} more supplies`, scr && `${fmt(scr)} more scrap`].filter(Boolean).join(' and ')}.` : l === 'crew' ? 'Not enough crew. Build homes.' : l === 'power' ? 'Not enough power. Build a generator.' : '';
  info(`<b>${NAMES[k]}</b><em>${i.range ? chip('range', `${Math.round(reach(k))} m`) : ''}${i.crew ? chip('crew', `${i.crew > 0 ? '+' : '−'}${Math.abs(i.crew)}`, l === 'crew') : ''}${i.power ? chip('pow', `${i.power > 0 ? '+' : '−'}${Math.abs(i.power)}`, l === 'power') : ''}${costOf(i).replace(/data-c="(\d)" data-v="(\d+)"/g, (_, c, v) => S[+c] < +v ? 'class="no"' : '')}</em><small class="${why ? 'no' : ''}">${why || BLURB[k]}</small>`, 'Done'); }
function choose(k) { build = k; if (k >= 0) { aimAt(-1); picked = null; if (!TABS[tab][1].includes(k)) { tab = TABS.findIndex(t => t[1].includes(k)); drawItems(); } dock(true); showBuild(); } else { ghost = null; if (!picked) info(null); } $$('#items button').forEach(b => hCls(b, 'on', +b.dataset.b === k)); }
function done() { choose(-1); aimAt(-1); picked = null; info(null); if (!roomy() || S[9]) dock(false); }
function showStrike() { const k = strike, short = Math.ceil(S[29 + k] - S[0]); info(`<b>${STRIKES[k][0]}</b><em>${chip('sup', fmt(S[29 + k]), short > 0)}</em><small class="${short > 0 ? 'no' : ''}">${short > 0 ? `Need ${fmt(short)} more supplies.` : pad ? (k === 2 ? 'Turn the line with the right stick.' : 'Put the ring on the crowd and fire.') : k === 2 ? 'Drag along the line you want bombed.' : 'Touch the target. Lift to fire.'}</small>`, 'Cancel'); }
function aimAt(k) { if (k >= 0 && S[21 + k] > 0) { toast(`${STRIKES[k][0]} ready in ${Math.ceil(S[21 + k])}s`, true); Sound.play('no'); return; } strike = k; aim = null; if (k >= 0) { build = -1; ghost = null; picked = null; if (!roomy()) dock(false); $$('#items .on').forEach(b => b.classList.remove('on')); showStrike(); } else if (build < 0 && !picked) info(null); $$('#strikes button').forEach((b, i) => hCls(b, 'on', i === k)); }
function info(html, act, sell) { const e = $('#info'), a = $('#act'); hHide(e, !html); if (html) { hHtml(e.querySelector('p'), html); hHtml(a, act); hCls(a, 'sell', sell); } }
function pick(x, z) { const [n, d] = bd; let b = null; for (let i = 0; i < n; i++) { const o = i * 8, h = KIND[d[o+2]].size + .1; if (Math.abs(d[o] - x) < h && Math.abs(d[o+1] - z) < h) b = { x: d[o], z: d[o+1], k: d[o+2] }; } picked = b; if (!roomy() || S[9]) dock(false); if (!b) return info(null); showPicked(); }
function showPicked() { const [n, d] = bd, p = picked; for (let i = 0; i < n; i++) { const o = i * 8; if (d[o] === p.x && d[o+1] === p.z && d[o+2] === p.k) { const K = KIND[p.k], hp = Math.ceil(d[o+4] * 100), back = Math.floor(K.sup * d[o+4] * .6);
  return info(`<b>${NAMES[p.k]}</b><em>${K.range ? chip('range', `${Math.round(reach(p.k))} m`) : ''}${K.crew ? chip('crew', `${K.crew > 0 ? '+' : '−'}${Math.abs(K.crew)}`) : ''}${K.power ? chip('pow', `${K.power > 0 ? '+' : '−'}${Math.abs(K.power)}`) : ''}</em><span class="hp ${hp < 30 ? 'low' : hp < 65 ? 'mid' : ''}"><u><i style="width:${hp}%"></i></u>${hp}%</span><small>${BLURB[p.k]}</small>`, p.k ? `Sell<span>${hSvg(IC.sup)}+${back}</span>` : 'Close', p.k > 0); } } picked = null; info(null); }
$('#act').onclick = () => { Sound.play('tap'); if (build >= 0 || strike >= 0) done(); else if (picked) { if (picked.k) cmd(1, 0, picked.x, picked.z); picked = null; info(null); } };
$('#tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; const t = +b.dataset.t; Sound.play('tap'); if (dockOpen && t === tab) { if (build >= 0) choose(-1); dock(false); return; } tab = t; if (build >= 0) choose(-1); if (strike >= 0) aimAt(-1); drawItems(); dock(true); };
$('#items').onclick = e => { const b = e.target.closest('button'); if (b) { Sound.play('tap'); choose(+b.dataset.b === build ? -1 : +b.dataset.b); } };
$('#strikes').onclick = e => { const b = e.target.closest('button'); if (b) { Sound.play('tap'); aimAt(+b.dataset.k === strike ? -1 : +b.dataset.k); } };
$('#go').onclick = () => cmd(4);
function setSpeed(s) { speed = s; const b = $('#speed'); hTxt(b.lastElementChild, `${s}×`); b.dataset.s = s; }
$('#speed').onclick = () => { setSpeed(speed % 3 + 1); Sound.play('tap'); };

// Numbers run to their new value instead of jumping.
const roll = (e, v, show) => { const n = e.__n; e.__n = n == null || still || Math.abs(v - n) < 1.2 ? v : n + (v - n) * .34; hTxt(e, show(e.__n)); };
function floatUp(q, t) { const e = $(q); if (!e || !playing) return; const f = document.createElement('span'); f.className = 'float'; f.textContent = t; e.append(f); setTimeout(() => f.remove(), 2200); }
const coolMax = [0, 0, 0, 0], coolWas = [0, 0, 0, 0]; let attackAt = {};
function hud() {
  const short = v => v >= 10000 && vw < 900 ? `${(v / 1000).toFixed(v < 1e5 ? 1 : 0)}k` : fmt(v), gauge = (q, u, m) => { const e = $(q), f = m ? u / m : u ? 1 : 0; hTxt(e.children[1], `${fmt(u)}/${fmt(m)}`); hVar(e.children[2], '--f', clamp(f, 0, 1).toFixed(2)); hCls(e, 'bad', u > m); hCls(e, 'tight', u <= m && f > .9); };
  roll($('#rSup b'), S[0], short); roll($('#rScr b'), S[1], short); hTxt($('#rSup small'), `+${S[6].toFixed(1)}/s`); hTxt($('#rScr small'), `+${S[7].toFixed(1)}/s`); gauge('#rCrew', S[3], S[2]); gauge('#rPow', S[5], S[4]);
  // Day, night or siege.
  const st = $('#state'), siege = !!S[16], night = !!S[9] && !siege, left = S[11] + S[12], dayLen = S[8] === 1 ? 90 : 60, mode = siege ? 'siege' : night ? 'night' : 'day';
  if (st.dataset.m !== mode) st.dataset.m = mode; const p = st.querySelector('b'), kill = $('#sKill');
  hTxt(p, siege ? 'Siege' : `${night ? 'Night' : 'Day'} ${S[8]}`); hTxt($('#sTime'), siege ? clock(S[17]) : night ? '' : clock(Math.max(0, dayLen - S[10])));
  if (night || siege) { hHtml($('#sInfo'), siege ? `${fmt(S[11])} out there` : `${fmt(left)} left`); if (!kill.firstChild) kill.innerHTML = `${hSvg(IC.kill)}<b></b>`; roll(kill.lastChild, S[14], fmt); } else { const n = S[51], from = Array.from({ length: n }, (_, i) => SIDES[side(S[52 + i])].toLowerCase()).filter((a, i, l) => l.indexOf(a) === i).join(', '); hHtml($('#sInfo'), `${fmt(S[13])} ${n > 2 || (n > 1 && vw < 960) ? `from ${n} sides` : `<s>from </s><s class="t">the </s>${from}`}`); const w = Weather.night(S[8]); hHtml($('#sSky'), `${hSvg(IC[w])}<span>${SKY[w]}</span>`); }
  const f = siege ? (best.siege ? clamp(S[17] / best.siege, 0, 1) : 0) : night ? clamp(left / Math.max(1, S[13]), 0, 1) : clamp(S[10] / dayLen, 0, 1); hVar($('#bar'), '--f', f.toFixed(3)); hHide($('#bar'), siege && !best.siege); hHide($('#go'), S[9] || siege);
  if (wasNight !== !!S[9] && !siege) { if (S[9]) { if (build < 0) dock(false); } else if (wasNight && roomy()) dock(true); } wasNight = !!S[9];
  // Strikes: a sweep that uncovers the button, then one pulse.
  $$('#strikes button').forEach((b, i) => { const c = S[21 + i], e = b.lastElementChild; if (c > coolWas[i] + .5 || c > coolMax[i]) coolMax[i] = c; if (c <= 0 && coolWas[i] > 0) { b.classList.add('ready'); setTimeout(() => b.classList.remove('ready'), 700); } coolWas[i] = c; hHide(e, c <= 0); hCls(b, 'cool', c > 0); if (c > 0) { hTxt(e.firstChild, String(Math.ceil(c))); hVar(e, '--c', (c / (coolMax[i] || 1)).toFixed(2)); } hTxt(b.children[2], fmt(S[29 + i])); hCls(b, 'poor', S[0] < S[29 + i]); });
  if (dockOpen) cards(); if (build >= 0) showBuild(); else if (strike >= 0) showStrike(); else if (picked) showPicked();
  // The command post and what is short, one calm line each.
  let hit = 0; const [n, d] = bd; for (let i = 0; i < n; i++) if (d[i * 8 + 2] === 0) { hit = d[i * 8 + 6]; break; }
  const hq = $('#hq'), h = Math.ceil(S[20] * 100), warn = $('#warn'), wasOff = hq.hidden + 2 * warn.hidden; hHide(hq, !(h < 100)); if (h < 100) { hTxt(hq.lastElementChild, `${Math.max(0, h)}%`); hVar(hq, '--f', clamp(S[20], 0, 1).toFixed(2)); hCls(hq, 'hit', hit > 0); hCls(hq, 'low', h < 40); }
  const w = S[5] > S[4] ? 'Low power. Build a generator.' : S[3] > S[2] ? `Short ${Math.ceil(S[3] - S[2])} crew. Build homes.` : ''; hHide(warn, !w); if (w) hHtml(warn, `${hSvg(IC[S[5] > S[4] ? 'pow' : 'crew'])}${w}`); if (hq.hidden + 2 * warn.hidden !== wasOff) { hudBox = []; toastTop(); }
  // Laying a wall or drawing a bombing line: the panels fade so that the ground behind them shows.
  hCls($('#hud'), 'drawing', drag && drag.moved && !drag.pan && (build >= 0 || strike >= 0)); if (pad) hudReticle();
}
// What the controller's sight is on: the building to be placed and whether it fits, or the building under it.
function hudReticle() { const e = $('#reticle'); if (e.hidden) return; const o = R.ground(0, 0); let t = '', c = ''; if (build >= 0 && o) { const i = KIND[build], r = S[0] < i.sup ? 1 : S[1] < i.scrap ? 6 : lockOf(i) === 'crew' ? 7 : lockOf(i) === 'power' ? 8 : cmd(5, build, ...snap(build, ...o)); c = r ? 'no' : 'ok'; t = r ? WHY[r] || 'Not there' : NAMES[build]; } else if (strike >= 0) { c = S[0] < S[29 + strike] ? 'no' : 'aim'; t = c === 'no' ? WHY[1] : STRIKES[strike][0]; } else if (o) { const [n, d] = bd; for (let i = 0; i < n; i++) { const q = i * 8, h = KIND[d[q+2]].size + .1; if (Math.abs(d[q] - o[0]) < h && Math.abs(d[q+1] - o[1]) < h) t = `${NAMES[d[q+2]]}${d[q+4] < .995 ? ` ${Math.ceil(d[q+4] * 100)}%` : ''}`; } } if (e.className !== c) e.className = c; hTxt(e.lastElementChild, t); }
// The line of controller hints: [button, words] pairs; the ones marked 1 go first when the screen is narrow.
function hints(list) { hHtml($('#keys'), list.map(([g, t, opt]) => `<span class="${opt ? 'opt' : ''}">${g.split(' ').map(glyph).join('')}${t}</span>`).join('')); }

// Markers for walls under attack, and for where tonight's horde will come from.
const marks = {}, lastAt = {}; let hudBox = [];
function drawMarks() {
  const want = {};
  if (playing && !ended) { const low = new Array(8).fill(1), [n, d] = bd; for (let i = 0; i < n; i++) { const o = i * 8, b = d[o+2]; if (b > 7 && b < 10 && d[o+6] > 0) { const s = side(Math.atan2(d[o+1]-128, d[o]-128)); low[s] = Math.min(low[s], d[o+4]); } }
    for (let i = 0; i < 8; i++) if (S[59 + i] > 0 && (!S[16] || low[i] < .4)) want['a' + i] = [i / 8 * 6.28318, `${SIDES[i]} wall${low[i] < 1 ? ` ${Math.ceil(low[i] * 100)}%` : ''}`, '<svg viewBox="0 0 24 24"><path d="M12 4v10M12 19v.5"/></svg>', 0, low[i]]; if (!S[9]) for (let i = 1; i <= S[51]; i++) want['s' + i] = [S[51 + i], `Horde, ${SIDES[side(S[51 + i])].toLowerCase()}`, '<svg viewBox="0 0 24 24"><path d="M20 14A8.5 8.5 0 0110 4a8.500 8.500 0 1010 10z"/></svg>', 1]; }
  // At most three: the worst first, close ones folded into one, all kept clear of the panels.
  const w = vw, h = vh, top = frames % 15 && hudBox.length ? 0 : (hudBox = ['#res', '#util', '#state', '#hq', '#warn', '#info', '#mapBox', '#strikes', '#dock', '.msg', '#keys'].flatMap(q => $$(q)).filter(e => !e.hidden && e.childNodes.length).map(e => e.getBoundingClientRect())), shown = [];
  const all = Object.keys(want).map(k => { const [a, , , soon] = want[k]; let r = soon ? 84 : 40, at = null; if (!soon) { const [n, d] = bd; let m = 0, x = 0, z = 0; for (let i = 0; i < n; i++) { const o = i * 8; if (d[o+6] > 0 && side(Math.atan2(d[o+1]-128, d[o]-128)) === +k[1]) { x += d[o]; z += d[o+1]; m++; } } if (m) lastAt[k] = [x / m, z / m]; at = lastAt[k]; }
    at = at || [128 + Math.cos(a) * r, 128 + Math.sin(a) * r]; const [px, py, pw] = R.project(at[0], 3, at[1]); let sx = px, sy = py; if (pw < 0) { sx = -px * 9; sy = -Math.abs(py) * 9 - 1; } sx = clamp((sx * .5 + .5) * w, 58, w - 58); sy = clamp((.5 - sy * .5) * h - 14, 30, h - 44);
    for (let q = 0; q < 2; q++) for (const b of hudBox) if (sx + 42 > b.left && sx - 42 < b.right && sy + 34 > b.top && sy - 16 < b.bottom) sy = b.top + b.bottom < h ? b.bottom + 18 : b.top - 36; return { k, at, sx, sy, soon, n: 1, rank: (want[k][4] ?? 1) - (marks[k] ? .15 : 0) }; }).sort((p, q) => p.rank - q.rank);
  for (const m of all) { const near = shown.find(o => Math.abs(o.sx - m.sx) < 120 && Math.abs(o.sy - m.sy) < 90); if (near) near.n++; else if (shown.length < 3) shown.push(m); }
  for (const k in marks) if (!shown.some(m => m.k === k)) { marks[k].remove(); delete marks[k]; }
  for (const m of shown) { const [, t, g, soon] = want[m.k]; let e = marks[m.k]; if (!e) { e = marks[m.k] = document.createElement('button'); e.className = 'mark' + (soon ? ' soon' : ''); e.innerHTML = `<i>${g}</i><span></span>`; e.onclick = () => { cam.x = e.at[0]; cam.z = e.at[1]; Sound.play('tap'); }; $('#marks').append(e); }
    const l = m.n > 1 ? (soon ? `Horde, ${m.n} sides` : `${m.n} walls hit`) : t; if (e.lastElementChild.textContent !== l) e.lastElementChild.textContent = l; e.at = m.at; e.style.transform = `translate(${m.sx}px,${m.sy}px)`; }
}
const mapC = $('#map'), mx = mapC.getContext('2d'), heatC = document.createElement('canvas'); let mapT = 0, ping = null; heatC.width = heatC.height = 64; const heatX = heatC.getContext('2d'), heatI = heatX.createImageData(64, 64);
function drawMap() {
  const css = mapC.clientWidth || 96, D = Math.round(css * Math.min(3, Math.max(1.5, dpr()))); if (mapC.width !== D) mapC.width = mapC.height = D; const u = D / css, k = D / 200, P = v => (v - 28) * k, M = D / 2;
  mx.globalAlpha = 1; mx.fillStyle = '#0b0e0c'; mx.fillRect(0, 0, D, D); mx.fillStyle = '#1b221b'; mx.beginPath(); mx.arc(M, M, 84 * k, 0, 7); mx.fill(); mx.strokeStyle = '#2b352a'; mx.lineWidth = u; mx.beginPath(); mx.arc(M, M, 42 * k, 0, 7); mx.stroke();
  // The horde as heat: thin crowds dark red, packed ones white hot.
  const [, c] = pack(13), q = heatI.data; for (let i = 0; i < 4096; i++) { const v = c[i], o = i * 4; if (v > 0) { const t = Math.min(1, v / 7); q[o] = 190 + 65 * Math.min(1, t * 3); q[o+1] = 30 + 200 * t * t; q[o+2] = 24 + 130 * t * t * t; q[o+3] = 130 + 125 * Math.min(1, t * 2.500); } else q[o+3] = 0; } heatX.putImageData(heatI, 0, 0); mx.imageSmoothingEnabled = true; mx.drawImage(heatC, P(0), P(0), 256 * k, 256 * k);
  const [n, d] = bd; for (let i = 0; i < n; i++) { const o = i * 8, b = d[o+2], wall = b === 8 || b === 9, s = Math.max(wall ? 1.6 * u : 2 * u, KIND[b].size * 2 * k - (wall ? 0 : .5 * u)); mx.fillStyle = d[o+6] > 0 && Math.sin(time * 14) > -.3 ? '#ff5a3c' : b === 0 ? '#ffc04d' : wall ? '#a9ad9c' : b >= 10 ? '#f1efe2' : '#7a8a72'; mx.fillRect(P(d[o]) - s / 2, P(d[o+1]) - s / 2, s, s); }
  // Sides under attack flash on the rim; tonight's sides are marked there by day.
  for (let i = 0; i < 8; i++) if (S[59 + i] > 0) { const a = i / 8 * 6.28318; mx.strokeStyle = Math.sin(time * 9) > -.2 || still ? '#ff5a3c' : '#ff5a3c55'; mx.lineWidth = 4 * u; mx.beginPath(); mx.arc(M, M, M - 3.500 * u, a - .36, a + .36); mx.stroke(); }
  if (!S[9] && !S[16]) for (let i = 1; i <= S[51]; i++) { const a = S[51+i]; mx.save(); mx.translate(M + Math.cos(a) * (M - 8 * u), M + Math.sin(a) * (M - 8 * u)); mx.rotate(a + Math.PI); mx.fillStyle = '#ffc04d'; mx.beginPath(); mx.moveTo(6 * u, 0); mx.lineTo(-4 * u, -6 * u); mx.lineTo(-4 * u, 6 * u); mx.fill(); mx.restore(); }
  mx.beginPath(); [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a, b], i) => { const g = R.ground(a, b) || [128, 128]; mx[i ? 'lineTo' : 'moveTo'](clamp(P(g[0]), -D, 2 * D), clamp(P(g[1]), -D, 2 * D)); }); mx.closePath(); mx.fillStyle = '#f1efe214'; mx.fill(); mx.strokeStyle = '#f1efe2'; mx.lineWidth = 1.2 * u; mx.stroke();
  if (ping) { const t = (time - ping.t) / .6; if (t > 1) ping = null; else { mx.globalAlpha = 1 - t; mx.strokeStyle = '#ffc04d'; mx.lineWidth = 2 * u; mx.beginPath(); mx.arc(ping.x * u, ping.y * u, (4 + 16 * t) * u, 0, 7); mx.stroke(); mx.globalAlpha = 1; } }
}
function mapBig(v = !$('#left').classList.contains('big')) { $('#left').classList.toggle('big', v); hudBox = []; drawMap(); }
let mapHold = 0, mapAt = null; const mapGo = e => { const r = mapC.getBoundingClientRect(); cam.x = 28 + (e.clientX - r.left) / r.width * 200; cam.z = 28 + (e.clientY - r.top) / r.height * 200; bound(); };
mapC.onpointerdown = e => { mapC.setPointerCapture(e.pointerId); const r = mapC.getBoundingClientRect(); mapAt = [e.clientX, e.clientY]; ping = { x: e.clientX - r.left, y: e.clientY - r.top, t: time }; mapGo(e); clearTimeout(mapHold); mapHold = setTimeout(() => { mapAt = null; mapBig(); Sound.play('tap'); }, 420); };
mapC.onpointermove = e => { if (!mapAt || !(e.buttons || e.pressure > 0)) return; if (Math.hypot(e.clientX - mapAt[0], e.clientY - mapAt[1]) > 6) clearTimeout(mapHold); mapGo(e); }; mapC.onpointerup = mapC.onpointercancel = () => clearTimeout(mapHold);
