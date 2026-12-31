// The panels over the battlefield: supplies, wave, build cards, strikes, map, markers and short messages.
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
