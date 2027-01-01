// Medals and records: 24 things worth doing, kept over all runs, and the best result on every battlefield. They pay no points.
// What counts is a handful of numbers in the store under 'medals'; a medal is won when its number is high enough, so nothing earned can go again.
const MD0 = { v: 1, era: 0, held: 0, hard: 0, mare: 0, river: 0, city: 0, posts: 0, clean: 0, full: 0, few: 0, quiet: 0, butcher: 0, colossus: 0, siege: 0, kills: 0, omens: 0, crates: 0, wins: 0, streak: 0 }, MDBITS = ['posts', 'omens'];
const bitsIn = n => { let c = 0; for (n |= 0; n; n &= n - 1) c++; return c; }, mdNum = v => Number.isFinite(+v) ? clamp(Math.floor(+v), 0, 1e9) : 0;
function readMedals() { const o = plainObj(store.get('medals')), m = { ...MD0, got: {} }; for (const k in MD0) if (k !== 'v') m[k] = mdNum(o[k]); for (const [k, t] of Object.entries(plainObj(o.got))) if (MEDALS.some(q => q.id === k)) m.got[k] = Number.isFinite(+t) && t > 0 ? +t : 1; return m; }
SHAPE.medal = ['M27 66L16 95l14-4 8 7 10-24 10 24 8-7 14 4-11-29zM48 4a42 42 0 100 84 42 42 0 000-84z', 'M48 12a34 34 0 100 68 34 34 0 000-68z'];
// id, name, how it is won, tier 0 to 2, how much is needed, how far along, picture.
const MEDALS = [
  ['dawn', 'First dawn', 'Hold the first night.', 0, 1, m => m.held, ICO.time], ['half', 'Halfway', 'Hold five nights in one run.', 0, 5, m => m.held, ICO.night], ['ten', 'Ten nights', 'Hold all ten nights.', 1, 10, m => m.held, ICO.hq], ['twenty', 'The long watch', 'Hold twenty nights in one run.', 2, 20, m => m.held, UI2.watch],
  ['hard', 'The hard way', 'Hold all ten nights on hard.', 1, 10, m => m.hard, SKULL], ['mare', 'Awake', 'Hold all ten nights on nightmare.', 2, 10, m => m.mare, FOES[8][3]], ['river', 'High water', 'Hold all ten nights on the River map.', 1, 10, m => m.river, '<path d="M2 8c3-3 5-3 7 0s4 3 6 0 4-3 7 0M2 14c3-3 5-3 7 0s4 3 6 0 4-3 7 0M2 20c3-3 5-3 7 0s4 3 6 0 4-3 7 0"/>'], ['city', 'Street by street', 'Hold all ten nights in the Dead city.', 1, 10, m => m.city, '<path d="M3 21V9h6v12M9 21V4h6v17M15 21v-9h6v9M12 7.500v.01M12 11v.01M12 14.500v.01M6 12.500v.01M18 15.500v.01"/>'],
  ['posts', 'At home anywhere', 'Hold five nights from each of the six starting posts.', 2, 6, m => bitsIn(m.posts), UI2.post], ['clean', 'Not a brick', 'Hold night 5 or a later one without losing a wall or a building.', 1, 1, m => m.clean, UPI[3]], ['full', 'Not a scratch', 'Hold all ten nights and end with the command post at full health.', 1, 1, m => m.full, UPI[24]], ['few', 'Few but good', 'Hold night 5 or a later one with ten guns or fewer.', 1, 1, m => m.few, UPI[2]],
  ['quiet', 'Radio silence', 'Hold night 5 or a later one without calling a strike.', 0, 1, m => m.quiet, UI2.radio], ['butcher', 'Butcher down', 'Kill the Butcher.', 0, 1, m => m.butcher, FOES[7][3]], ['colossus', 'Colossus down', 'Kill the Colossus.', 1, 1, m => m.colossus, UPI[31]], ['omens', 'All weathers', 'Hold a night under each of the six night conditions.', 1, 6, m => bitsIn(m.omens), IC.storm],
  ['crates', 'Special delivery', 'Win ten supply crates.', 0, 10, m => m.crates, IC.sup], ['siege10', 'Ten minutes', 'Hold the siege for ten minutes.', 0, 10, m => m.siege / 60 | 0, ICO.time], ['siege20', 'Twenty minutes', 'Hold the siege for twenty minutes.', 2, 20, m => m.siege / 60 | 0, UPI[19]], ['kill1', 'Ten thousand', 'Kill 10,000 zombies in all.', 0, 1e4, m => m.kills, IC.kill],
  ['kill2', 'A hundred thousand', 'Kill 100,000 zombies in all.', 1, 1e5, m => m.kills, IC.kill], ['kill3', 'One million', 'Kill 1,000,000 zombies in all.', 2, 1e6, m => m.kills, IC.kill], ['daily', 'Good day', 'Hold all ten nights in a daily challenge.', 1, 1, m => m.wins, ICO.star], ['week', 'Every day', 'Play the daily challenge seven days in a row.', 1, 7, m => m.streak, UPI[13]],
].map(([id, name, what, tier, need, at, art]) => ({ id, name, what, tier, need, at, art }));
const MD = readMedals();
// Another tab may have gone further: the higher number counts. A reset counts up `era` and wins.
function syncMedals() { const o = readMedals(); if (o.era < MD.era) return; if (o.era > MD.era) { Object.assign(MD, MD0, o); return; } for (const k in MD0) MD[k] = MDBITS.includes(k) ? MD[k] | o[k] : Math.max(MD[k], o[k]); MD.got = { ...o.got, ...MD.got }; }
let mdFresh = [], mdSeen = 0; // Won in this run and not yet told.
function keepMedals(quiet) { syncMedals(); for (const m of MEDALS) if (!MD.got[m.id] && m.at(MD) >= m.need) { MD.got[m.id] = Date.now(); if (!quiet) mdFresh.push(m); } store.set('medals', MD); }
// What the old results already prove is given at once, without a word.
function medalsFromBest() { const up = (k, v) => { MD[k] = Math.max(MD[k], mdNum(v)); }, past = d => { const r = reached(d); return r.won ? Math.max(10, r.night - 1) : Math.max(0, r.night - 1); }; for (let d = 0; d < 4; d++) { up('held', past(d)); up('siege', reached(d, 1).secs); } up('hard', Math.max(past(2), past(3))); up('mare', past(3)); up('kills', Array.isArray(best.s) ? best.s.reduce((n, s) => n + mdNum(s?.[1]), 0) : best.kills); keepMedals(1); }
medalsFromBest();
function dropMedals() { syncMedals(); Object.assign(MD, MD0, { era: MD.era + 1, got: {} }); mdFresh = []; store.set('medals', MD); }
let mdKills = 0, mdCalls = 0; const mdCool = new Float32Array(7);
const mdCount = () => { const k = S[14] - mdKills; if (k > 0) MD.kills += k; mdKills = S[14]; if (S[16]) MD.siege = Math.max(MD.siege, Math.floor(S[17])); };
MORE.begin.push(() => { mdKills = S[14]; mdCalls = 0; mdFresh = []; for (let i = 0; i < 7; i++) mdCool[i] = sCool(i); });
MORE.hud.push(() => { for (let i = 0; i < 7; i++) { const c = sCool(i); if (c > mdCool[i] + .5) mdCalls++; mdCool[i] = c; } });
MORE.event.push((t, x, z, v) => {
  if (t === 15) mdCalls = 0; else if (t === 19) { if (v === 9) MD.butcher = 1; else if (v === 10) MD.colossus = 1; } else if (t === 55) MD.crates++; else if (t === 50 && v) run.omen = v;
  else if (t === 16) { const held = S[8] - 1, up = (k, n) => { MD[k] = Math.max(MD[k], n); }; mdCount(); up('held', held); if (S[67] > 1) up('hard', held); if (S[67] > 2) up('mare', held); if (S[135] === 1) up('river', held); if (S[135] === 2) up('city', held); if (held >= 5) { MD.posts |= 1 << S[68]; if (!Object.keys(run.tonight).length) MD.clean++; if (count(isGun) <= 10) MD.few++; if (!mdCalls) MD.quiet++; } if (held === 10 && S[20] > .995) MD.full++; if (run.omen) MD.omens |= 1 << run.omen; run.omen = 0; keepMedals(); }
});
addEventListener('visibilitychange', () => { if (document.hidden && playing && !ended) { mdCount(); keepMedals(); } });
// ── What did the killing ────────────────────────────────────────────────────
// The rules count one night (S[144] on); summed here at every dawn and kept beside the save, so a run that goes on after a reload has its whole story.
const KILLERS = [[10, 'Gun nests'], [12, 'Flamethrowers'], [13, 'Mortars'], [14, 'Tesla coils'], [15, 'Rail cannons'], [18, 'Cryo'], [19, 'Rockets'], [20, 'Marksmen'], [21, 'Vulcans'], [22, 'Thumpers'], [23, 'Lasers'], [25, 'Drones'], [16, 'Traps'], [-1, 'Strikes'], [-1, 'Fire'], [-1, 'The rest']];
let killSum = new Array(16).fill(0), killDay = 0; const killNow = () => killSum.map((n, i) => n + (killDay === S[8] || S[16] ? S[144 + i] || 0 : 0));
MORE.begin.push((mode, resumed) => { const t = resumed ? plainObj(store.get('tally')) : {}; killSum = Array.from({ length: 16 }, (_, i) => t.id === tour?.id && Array.isArray(t.by) ? mdNum(t.by[i]) : 0); killDay = 0; });
MORE.event.push(t => { if (t === 15) killDay = S[8]; else if (t === 16) { killSum = killSum.map((n, i) => n + (S[144 + i] || 0)); killDay = 0; store.set('tally', { id: tour.id, by: killSum }); } });
const killRow = () => { const l = killNow(), all = l.reduce((a, b) => a + b, 0), top = l.map((n, i) => [n, i]).slice(0, 15).filter(q => q[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 3); return all > 20 && top.length ? `<div class="killers"><small>Most kills</small>${top.map(([n, i]) => `<span style="--f:${(n / top[0][0]).toFixed(2)}"><b>${KILLERS[i][1]}</b><em>${Math.round(n / all * 100)}%</em></span>`).join('')}</div>` : ''; };
// Told on the dawn card and on the sheet that ends a run.
const mdTell = () => { const l = mdFresh; mdFresh = []; return l; }, medalPic = m => badge(m.art, 'medal').replace('emb f-medal', `emb tier t${m.tier}`);
const medalRow = () => { mdCount(); keepMedals(); const l = mdTell(); return l.length ? `<div class="mdWon"><small>${l.length > 1 ? 'Medals' : 'Medal'}</small>${l.map(m => `<span>${medalPic(m)}<b>${m.name}</b></span>`).join('')}</div>` : ''; };
const medalN = () => MEDALS.filter(m => MD.got[m.id]).length;

// ── The page ────────────────────────────────────────────────────────────────
let mdPage = 0; function medalPage(p = 0) { mdPage = p; drawMedals(); show('med', p ? '#medTabs .on' : '#medGrid button'); }
function drawMedals() {
  $$('#medTabs button').forEach(b => b.classList.toggle('on', +b.dataset.r === mdPage)); const box = $('#medBody'); box.className = mdPage ? 'rec' : 'med'; if (mdPage) { box.innerHTML = recordsHtml(); return; }
  box.innerHTML = `<div id="medInfo"></div><div id="medGrid">${MEDALS.map((m, i) => { const g = MD.got[m.id], f = Math.min(1, m.at(MD) / m.need); return `<button data-i="${i}" class="${g ? 'got' : ''}" aria-label="${m.name}, ${g ? 'won' : 'not won yet'}">${medalPic(m)}<u style="--f:${g ? 1 : f.toFixed(2)}"><i></i></u></button>`; }).join('')}</div>`; showMedal(0);
}
function showMedal(i) { const m = MEDALS[i], g = MD.got[m.id], n = Math.min(m.at(MD), m.need), e = $('#medInfo'); if (!e) return; e.className = `t${m.tier} ${g ? 'got' : ''}`; e.innerHTML = `${medalPic(m)}<div><b>${m.name}</b><p>${m.what}</p><em>${g ? `${svg(ICO.tick)}Won ${g < 2 ? '' : new Date(g).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}` : m.need > 1 ? `${fmt(n)} of ${fmt(m.need)}` : 'Not won yet'}</em></div>`; $$('#medGrid button').forEach(b => b.classList.toggle('on', +b.dataset.i === i)); }
function recordsHtml() {
  const cell = r => r.won ? `<b class="w">${r.night > 10 ? `Night ${r.night}` : 'All ten'}</b>` : r.night ? `<b>Night ${r.night}</b>` : '<b class="n">None</b>', siege = d => { const s = reached(d, 1).secs; return s ? `<b>${clock(s)}</b>` : '<b class="n">None</b>'; };
  const row = (h, f) => `<div class="rr"><span>${h}</span>${[0, 1, 2, 3].map(f).join('')}</div>`, day = dayTop();
  return `<div class="rr rh"><span></span>${DIFFS.map((d, i) => `<small>${skulls(i, false)}${d[0]}</small>`).join('')}</div>${MAPS.map((m, i) => row(m[0], d => cell(reached(d, 0, i)))).join('')}${row('Siege', siege)}<div class="facts">${[['star', 'Best daily score', day.s ? fmt(day.s) : 'None'], ['time', 'Longest daily streak', plural(Math.max(MD.streak, 0), 'day')], ['kill', 'Killed in all', fmt(MD.kills)], ['sup', 'Crates won', fmt(MD.crates)]].map(([i, t, v]) => `<div>${svg(ICO[i])}<small>${t}</small><b>${v}</b></div>`).join('')}</div>`;
}
$('#medTabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; mdPage = +b.dataset.r; Sound.play('tap'); drawMedals(); hold(b); };
$('#medBody').addEventListener('focusin', e => { const b = e.target.closest('[data-i]'); if (b) showMedal(+b.dataset.i); });
$('#medBody').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { showMedal(+b.dataset.i); hold(b); Sound.play('tap'); } };
// Said once, at the first title after the update, to those who have played before.
addEventListener('floodlight:title', () => { if (store.get('news8') || purse.news) return; if (!saved && !farNight()) return store.set('news8', 1); setTimeout(() => { if (playing || topSheet()?.id !== 'title' || store.get('news8')) return; store.set('news8', 1); toast(`New: ${mapOpen(2) ? 'two more battlefields' : mapOpen(1) ? 'the River battlefield' : 'more battlefields'} under Change, a daily challenge, and medals.`, false, 7); }, 1400); });
