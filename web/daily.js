// The daily challenge: one battlefield, post, difficulty, seed and two special rules for everybody on a calendar day, worked out from the date on this device.
// One scored run a day, practice as often as you like. It has a store of its own ('daily'), so the post of the ten nights is never touched.
const RULES = { 1: ['Swarm', '60% more zombies, each with 35% less health.', '<path d="M4 20v-4a2.500 2.500 0 015 0v4M9.500 20v-6a2.500 2.500 0 015 0v6M15 20v-4a2.500 2.500 0 015 0v4"/><circle cx="6.500" cy="10.500" r="1.800"/><circle cx="12" cy="7.500" r="2"/><circle cx="17.500" cy="10.500" r="1.800"/>'], 2: ['Giants', 'Three times the brutes and armoured, 30% fewer zombies.', FOES[2][3]], 4: ['Tight purse', '25% less income. Kills pay double.', IC.scr], 8: ['Glass guns', 'Guns hit 30% harder. Buildings have 60% of their health.', ICO.broken], 16: ['Long dark', 'Every night brings fog or a blackout.', ICO.night], 32: ['No strikes', 'No strikes at all. Guns hit 15% harder.', '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M12 6a6 6 0 100 12 6 6 0 000-12zM4.500 4.500l15 15"/>'] };
const rulesOf = bits => Object.keys(RULES).filter(b => bits & b).map(b => RULES[b]);
// Pairs that go together. What would be hopeless or pointless is left out; the post is checked against the rules below.
const DAYPAIRS = [1 | 4, 1 | 8, 1 | 16, 1 | 32, 2 | 4, 2 | 8, 2 | 16, 2 | 32, 4 | 8, 4 | 16, 8 | 16, 8 | 32, 16 | 32];
const dayHash = n => { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); return (n ^ n >>> 16) >>> 0; };
// The k-th of a shuffled pack, a new pack every l.length days, so that everything comes up before anything repeats.
const dayDeal = (l, n, salt) => { const r = Math.floor(n / l.length), a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = dayHash(r * 131 + i * 17 + salt) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a[n - r * l.length]; };
const dayNo = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5), dayDate = n => new Date(n * 864e5), dayText = (n, o) => dayDate(n).toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
function daySpec(n) { const rules = dayDeal(DAYPAIRS, n, 3), map = dayDeal([0, 1, 2], n, 5), diff = dayDeal([1, 1, 2, 2, 2, 2, 3], n, 7); let post = dayDeal([0, 1, 2, 3, 4, 5], n, 11); if ((post === 3 && rules & 32) || (post === 2 && rules & 8) || (post === 5 && rules & 4) || (post === 1 && rules & 16)) post = 0; return { n, map, diff, post, rules, seed: dayHash(n * 7 + 1) & 0x7fffffff, open: 0x7fffffff }; }
// res: day -> score, nights held, kills, won, over. run and free: the scored and the practice run that wait at their last dawn.
function readDay() {
  const o = plainObj(store.get('daily')), res = {}, slot = (r, free) => { r = plainObj(r); return Array.isArray(r.save) && r.save.length > 64 && Number.isFinite(r.n) ? { n: r.n, save: r.save, hp: mdNum(r.hp), top: mdNum(r.top), free, tour: { id: String(plainObj(r.tour).id || 'day'), paid: whole(plainObj(r.tour).paid) } } : null; };
  for (const [k, r] of Object.entries(plainObj(o.res))) if (+k > 2e4 && +k < 6e4 && r && typeof r === 'object') res[+k] = { s: mdNum(r.s), h: mdNum(r.h), k: mdNum(r.k), won: !!r.won, over: !!r.over };
  return { v: 1, res, top: mdNum(o.top), run: slot(o.run, false), free: slot(o.free, true) };
}
const DAY = readDay(); let dayRun = null, dayGo = false; // The run being played: { n, free, hp, tour, top: the best score before it }; dayGo while it is being set up.
const dayStore = () => { const l = Object.keys(DAY.res).map(Number).sort((a, b) => b - a); for (const k of l.slice(90)) delete DAY.res[k]; store.set('daily', DAY); };
const dayTop = () => ({ s: Math.max(DAY.top, ...Object.values(DAY.res).map(r => r.s)) });
// Days in a row up to today; today may still be open.
const dayStreak = () => { let n = dayNo(), c = 0; if (!DAY.res[n]) n--; while (DAY.res[n]) { c++; n--; } return c; };
const dayScore = (held, kills, hp, secs, won) => ({ nights: held * 1000, kills: Math.floor(kills / 10), hp, secs: held >= 10 ? 0 : Math.min(300, Math.floor(secs)), won: won ? 2000 : 0 }), daySum = o => o.nights + o.kills + o.hp + o.secs + o.won;
function dayPlay(free, from) {
  const today = dayNo(), n = from ? from.n : today, q = daySpec(n), was = { ...game }; if (!from && !free && DAY.res[today]?.over) free = true;
  dayRun = from ? { n, free, hp: from.hp, top: from.top, tour: from.tour } : { n, free, hp: 0, top: DAY.top, tour: { id: Date.now().toString(36) + 'd', paid: 0 } }; if (!from) DAY[free ? 'free' : 'run'] = null; dayGo = true; for (const k of ['map', 'diff', 'post', 'rules', 'seed', 'open']) game[k] = q[k];
  try { play(0, from?.save); } finally { dayGo = false; Object.assign(game, was); game.open = opened(); }
  if (dayRun && playing) whenCalm(`${rulesOf(q.rules).map(r => `${r[0]}: ${r[1]}`).join(' ')}`, 8);
}
// A save that does not load costs the run, and nothing else.
function dayBroken() { const k = dayRun?.free ? 'free' : 'run'; DAY[k] = null; dayRun = null; dayStore(); }
function dayMark(secs, over) { const held = Math.max(0, S[8] - 1), won = held >= 10, o = dayScore(Math.min(10, held), S[14], dayRun.hp, secs, won), s = daySum(o); if (!dayRun.free) { const r = DAY.res[dayRun.n]; if (!r?.over) DAY.res[dayRun.n] = { s: Math.max(s, r?.s || 0), h: Math.min(10, held), k: S[14], won, over: !!over }; DAY.top = Math.max(DAY.top, s); if (won) MD.wins = Math.max(1, MD.wins); MD.streak = Math.max(MD.streak, dayStreak()); } return { ...o, s }; }
// The day a run began on is the day it counts for, whatever the clock says when it ends; a day that is over is never written again.
// At every dawn the run and its result so far are kept: see keep() in game.js.
function dayKeep(d) { if (!dayRun) return; DAY[dayRun.free ? 'free' : 'run'] = { n: dayRun.n, save: d, hp: dayRun.hp, top: dayRun.top, tour: dayRun.tour }; dayStore(); }
let dayDusk = 0; MORE.event.push(t => { if (!dayRun) return; if (t === 15) dayDusk = lasted(); else if (t === 16) { dayRun.hp += Math.round(clamp(S[20], 0, 1) * 100); dayMark(0); keepMedals(); } });
addEventListener('floodlight:title', () => { if (!dayGo) dayRun = null; });
// The end of a daily run, drawn by finish() in menus.js.
function dayEnd(won, sky, t) {
  const me = dayRun, was = me.top || 0, r = dayMark(won ? 0 : lasted() - dayDusk, true), today = me.n === dayNo(); DAY[me.free ? 'free' : 'run'] = null; dayStore(); const first = !was, high = !me.free && r.s > was, row = medalRow(), st = dayStreak();
  sheet(won ? 'Ten nights held' : 'The post fell', me.free ? `Practice. ${won ? 'All ten nights' : `Night ${S[8]}`}, ${fmt(r.s)} points. It does not count.` : `${dayText(me.n, { month: 'long', day: 'numeric' })}: ${won ? 'all ten nights' : `you fell on night ${S[8]}`}.`, [['Daily challenge', () => { title(); dailyPage(); }, !me.free || !today], ['Practice again', () => dayPlay(true), me.free && today], ['Main menu', () => title()]],
    { cls: `end ${won ? 'won' : 'lost'}`, sky, badges: `<span class="${high ? 'gold' : ''}">${svg(ICO.star)}${high && !first ? `New best, was ${fmt(was)}` : high ? 'First score' : me.free ? 'Practice' : `Best ${fmt(dayTop().s)}`}</span>${!me.free && st > 1 ? `<span>${svg(UPI[13])}${st} days in a row</span>` : ''}`,
      more: `<div class="dayScore"><b>${fmt(r.s)}</b><small>${me.free ? 'practice score' : 'daily score'}</small></div>${facts([['night', plural(r.nights / 1000, 'night'), fmt(r.nights)], ['kill', `${fmt(S[14])} kills`, fmt(r.kills)], ['hq', 'Post health', fmt(r.hp)], r.won ? ['star', 'All ten', fmt(r.won)] : ['time', 'Last night', fmt(r.secs)]])}${killRow()}${earnBar()}${row}` });
}

// ── The page ────────────────────────────────────────────────────────────────
const mapPic = m => `<i class="mapPic" style="background-image:url(art/map${m}.webp)"></i>`;
function dailyPage() { drawDaily(); show('day', '#dayRow .main'); }
function drawDaily() {
  const n = dayNo(), q = daySpec(n), r = DAY.res[n], run = DAY.run?.n === n && !r?.over ? DAY.run : null, free = DAY.free?.n === n ? DAY.free : null, old = DAY.run && DAY.run.n !== n && !DAY.res[DAY.run.n]?.over ? DAY.run : null, top = Math.max(1, ...[0, 1, 2, 3, 4, 5, 6].map(i => DAY.res[n - i]?.s || 0)), st = dayStreak(), left = Math.ceil((new Date(new Date().setHours(24, 0, 0, 0)) - Date.now()) / 36e5);
  $('#dayBody').innerHTML = `<div class="dayMap">${mapPic(q.map)}<small>${dayText(n, { weekday: 'long', month: 'long', day: 'numeric' })}</small><b>${MAPS[q.map][0]}</b><span>${skulls(q.diff, false)}${DIFFS[q.diff][0]}<i class="plaque">${POSTS[q.post][0]}</i></span></div>
    <div class="dayRules">${rulesOf(q.rules).map(([h, t, a]) => `<div>${svg(a)}<b>${h}</b><p>${t}</p></div>`).join('')}</div>
    <div class="dayWeek"><div class="bars">${[6, 5, 4, 3, 2, 1, 0].map(i => { const d = DAY.res[n - i]; return `<div class="${i ? '' : 'now'} ${d?.won ? 'won' : ''}"><em>${d ? d.s >= 1e4 ? `${(d.s / 1000).toFixed(1)}k` : fmt(d.s) : ''}</em><u style="--f:${d ? Math.max(.06, d.s / top).toFixed(2) : 0}"></u><small>${i ? dayText(n - i, { weekday: 'short' }) : 'Today'}</small></div>`; }).join('')}</div><p><span>Streak <b>${plural(st, 'day')}</b></span><span>Best <b>${dayTop().s ? fmt(dayTop().s) : 'none yet'}</b></span></p></div>
    <p class="hint">${r?.over ? `Today\u2019s score is ${fmt(r.s)}. The next challenge comes in ${left < 2 ? 'about an hour' : `${left} hours`}.` : run ? `Your scored run waits at the dawn before night ${run.save[1]}.` : 'Every gun and strike is open. One scored run a day, and practice as often as you like. Your own post stays saved.'}</p>`;
  const b = [r?.over ? null : run ? [`Continue, night ${run.save[1]}`, () => dayPlay(false, run), 1] : ['Start scored run', () => dayPlay(false), 1], old && [`Finish ${dayText(old.n, { month: 'short', day: 'numeric' })}`, () => dayPlay(false, old)], free && [`Continue practice, night ${free.save[1]}`, () => dayPlay(true, free), r?.over], [free ? 'New practice' : 'Practice', () => dayPlay(true), r?.over && !free]].filter(Boolean);
  $('#dayRow').replaceChildren(...b.map(([t, f, m]) => { const e = document.createElement('button'); e.className = 'btn' + (m ? ' main' : ''); e.textContent = t; e.onclick = () => { Sound.play('tap'); f(); }; return e; }));
}
const dayLine = () => { const n = dayNo(), r = DAY.res[n], run = DAY.run?.n === n && !r?.over; return r?.over ? `${fmt(r.s)} points today` : run ? `Night ${DAY.run.save[1]} waits` : rulesOf(daySpec(n).rules).map(r => r[0]).join(', '); };
