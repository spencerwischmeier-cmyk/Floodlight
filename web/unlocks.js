// What a player earns between runs: points for every run, and the rewards they reach. Also difficulty and starting posts.
// Loaded after menus.js, which calls in here for the title, the end screens and How to play.
const DIFFS = [['Easy', 'Smaller hordes that fall sooner, and more income.', .75], ['Normal', 'The standard fight.', 1], ['Hard', 'A third more zombies, tougher ones, and less income.', 1.5], ['Nightmare', 'Far more, far tougher zombies. Few see night ten.', 2]];
// Names for the starting posts in arsenal.blood: what is good, what it costs.
const POSTS = [['Standard post', 'A bit of everything', 'Nothing special'], ['Quarry', '60% more scrap, two scrapyards', 'No floodlights at all'], ['Fuel depot', 'Four flamethrowers, 50% more power', 'Buildings burn down easily'], ['Radio hill', 'Strikes 40% cheaper and faster', 'Walls hold half as much'], ['Ironworks', 'Steel walls from the start, and steel needs no scrap', 'Repair bays mend half as fast'], ['Observation post', 'Two marksman towers, every gun reaches 20% farther', '25% less income']];
const UI2 = {
  cryo: '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500"/>', rocket: '<path d="M4 20l4-4M6 14l8-8c2-2 4-2.500 6-2-.5 2-.8 4-3 6l-8 8zM10 10l-4 .5-2 2.500 3 1M14 14l-.5 4-2.500 2-1-3"/>',
  quarry: '<path d="M3 20h18M5 20v-5h5v-5h5V5h5M8 20v-2M13 20v-6M18 20V9"/>', fuel: '<path d="M6 21V5a2 2 0 012-2h4a2 2 0 012 2v16M4 21h12M8 7h4M14 10h2a2 2 0 012 2v4a1.500 1.500 0 003 0V9l-3-3"/>', radio: '<path d="M12 11v10M8 21h8M8.500 14a5 5 0 010-7M15.500 14a5 5 0 000-7M6 16.500a8.500 8.500 0 010-12M18 16.500a8.500 8.500 0 000-12"/><circle cx="12" cy="10.500" r="1.300"/>', post: '<path d="M4 21V9l8-5 8 5v12zM9 21v-6h6v6"/>',
  iron: '<path d="M3 6.500h5.500V5H21c0 3.200-2.300 5-6 5.300V14h2.500v5h-12v-5H9v-3.600C5.500 10.200 3.300 9 3 6.500zM12 2v0"/>', watch: '<path d="M7.500 21L10 11h4l2.500 10M9 16.500h6M2.500 7C5 3.500 8.500 2 12 2s7 1.500 9.500 5c-2.500 3-6 4-9.500 4S5 10 2.500 7z"/><circle cx="12" cy="6.500" r="2"/>',
  sniper: '<path d="M8 21l2-9h4l2 9M9 17h6M6.500 12h11v-2.500h-11zM10 9.500V6.800l11-2.300M8 6.800h4.500"/><circle cx="9.500" cy="4" r="1.300"/>', vulcan: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="6.800" r="1.700"/><circle cx="16.500" cy="9.400" r="1.700"/><circle cx="16.500" cy="14.600" r="1.700"/><circle cx="12" cy="17.200" r="1.700"/><circle cx="7.500" cy="14.600" r="1.700"/><circle cx="7.500" cy="9.400" r="1.700"/>',
  thumper: '<path d="M9.500 2h5v8h-5zM6 10h12v4H6zM3 17.500h18M6.500 21L4 19M17.500 21l2.500-2M12 17.500V21M3.500 13L2 11.500M20.500 13l1.500-1.500"/>', laser: '<path d="M2.500 8.500h6v7h-6zM8.500 10.500l3 1.500-3 1.500M11.500 12H22M17 12l3-4M17 12l3 4M14 12v-3M14 12v3M5.500 15.500V20M3 20h5"/>',
  ammo: '<path d="M3 13h18v8H3zM3 16.500h18M6 13V7c0-1.800.8-3.200 1.800-4C8.800 3.800 9.600 5.200 9.600 7v6M14.400 13V7c0-1.800.8-3.200 1.800-4 1 .8 1.800 2.200 1.800 4v6M6 8h3.600M14.400 8H18"/>', drones: '<path d="M9 10.500h6v4H9zM9 11L5.500 8M15 11l3.500-3M9 14l-3.500 3M15 14l3.500 3M2.500 7h6M15.500 7h6M2.500 18h6M15.500 18h6M12 14.500v2"/>', shield: '<path d="M2.500 19a9.500 9.500 0 0119 0zM12 19v-7M10 12h4M6.500 19a5.500 5.500 0 0111 0M9 21.500h6"/>',
  lock: '<path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3"/>', perk: '<path d="M12 20V6M5.500 12L12 5.500l6.500 6.500M7 20h10"/>',
};
// Every reward by its bit in s.open: picture, name, what it does, and the building to show. Bits 8 to 20 are perks 24 to 36, named in perks.js.
const perkGift = p => ({ bit: p - 16, get art() { return UPI[p] || UI2.perk; }, get name() { return PERK[p]?.[0] || 'New upgrade'; }, get what() { return PERK[p]?.[1] || ''; }, kind: 'Upgrade', fam: FAM[p] });
const giftFam = g => g.fam || { Gun: 'guns', Strike: 'fire', Support: 'volt' }[g.kind] || 'base', postBit = p => p > 3 ? p + 25 : p + 3;
const GIFT = {}; for (const g of [
  { bit: 0, pic: 18, art: UI2.cryo, name: 'Cryo sprayer', what: 'A gun that freezes the crowd in front of it.', kind: 'Gun' }, { bit: 1, pic: 19, art: UI2.rocket, name: 'Rocket battery', what: 'A gun that throws salvos of rockets into the crowd.', kind: 'Gun' },
  { bit: 2, art: STRIKES[4][2], name: 'Napalm run', what: 'A strike that leaves a strip of ground burning for 8 seconds.', kind: 'Strike' }, { bit: 3, art: STRIKES[5][2], name: 'Decoy flare', what: 'A strike that draws the horde to one spot, then blows up.', kind: 'Strike' },
  { bit: 4, art: UI2.quarry, name: 'Quarry', what: '60% more scrap, but no floodlights.', kind: 'Starting post' }, { bit: 5, art: UI2.fuel, name: 'Fuel depot', what: 'Four flamethrowers and more power, but it burns down easily.', kind: 'Starting post' }, { bit: 6, art: UI2.radio, name: 'Radio hill', what: 'Strikes are cheaper and faster, but walls hold half as much.', kind: 'Starting post' },
  ...[24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36].map(perkGift),
  { bit: 21, pic: 20, art: UI2.sniper, name: 'Marksman tower', what: 'A gun that picks off the toughest zombie in a very long reach. Armour does not help.', kind: 'Gun' }, { bit: 22, pic: 21, art: UI2.vulcan, name: 'Vulcan cannon', what: 'A gun that spins up, then shreds whole crowds.', kind: 'Gun' },
  { bit: 23, pic: 22, art: UI2.thumper, name: 'Thumper', what: 'It slams the ground, throws back everyone near it and stuns them. Spread them out: two close together take turns.', kind: 'Gun' }, { bit: 24, pic: 23, art: UI2.laser, name: 'Laser lance', what: 'A beam that burns hotter the longer it stays on one body.', kind: 'Gun' },
  { bit: 25, pic: 24, art: UI2.ammo, name: 'Ammo dump', what: 'Guns near it fire 25% faster. It explodes when it falls.', kind: 'Support' }, { bit: 26, pic: 25, art: UI2.drones, name: 'Drone nest', what: 'Three drones fly out and shoot at the thickest crowd.', kind: 'Gun' }, { bit: 27, pic: 26, art: UI2.shield, name: 'Shield pylon', what: 'Everything near it takes 40% less damage while it has power.', kind: 'Support' },
  { bit: 28, art: STRIKES[6][2], name: 'Gunship', what: 'A strike that circles one spot for 14 seconds and pounds the crowd below.', kind: 'Strike' },
  { bit: 29, art: UI2.iron, name: 'Ironworks', what: 'Steel walls from the start, but repair bays work half as fast.', kind: 'Starting post' }, { bit: 30, art: UI2.watch, name: 'Observation post', what: 'Two marksman towers and longer reach for every gun, but less income.', kind: 'Starting post' },
]) GIFT[g.bit] = g;
// The track: what the n-th reward costs, and who stands where. LINE is the order for a new player, LINE1 the order when there were only fifteen, at the same points without the STEP.
// What a player already has always stands first, in the order it came, so nothing that was earned can lock again, whatever the order or the costs become.
const CURVE = [5, 35, 75, 125, 185, 250, 325, 410, 500, 600, 710, 830, 960, 1100, 1250, 1410, 1580, 1760, 1950, 2150, 2360, 2580, 2810, 3050, 3300, 3560, 3830, 4110, 4400, 4700], STEP = 6;
const LINE = [0, 13, 21, 2, 17, 25, 4, 9, 23, 1, 19, 3, 22, 12, 29, 5, 20, 27, 14, 28, 11, 24, 6, 16, 10, 26, 15, 30, 18, 8], LINE1 = [0, 13, 2, 4, 9, 1, 12, 3, 5, 14, 11, 6, 10, 15, 8];
const GIFTS = [], lineUp = own => { GIFTS.splice(0, 99, ...own.map(b => GIFT[b]), ...LINE.filter(b => !own.includes(b)).map(b => GIFT[b])); GIFTS.forEach((g, i) => { g.at = CURVE[i] * STEP; }); };

// ── The purse ───────────────────────────────────────────────────────────────
// pts: all points ever. seen: how many the player has been shown. own: bits of everything opened so far, in order. save: the run behind the dawn save.
// Every run keeps the most it was ever worth, and only what goes beyond that is paid. So a run played on from a dawn save, by a retry or after a reload, is never paid twice.
// The purse lives under 'unlocks2'. The one from the days of fifteen rewards, 'unlocks', is only read. Its points count six times up to its last reward, so the bar stands where it stood; what was earned past that, with nothing left to open, counts once. A tab that still runs the old page may go on adding to it (`from` is how much of it has been taken over).
const whole = v => Number.isFinite(+v) ? clamp(Math.floor(+v), 0, 1e6) : 0, plainObj = v => v && typeof v === 'object' ? v : {}, costOwn = n => n ? CURVE[n - 1] * STEP : 0, OLDTOP = CURVE[LINE1.length - 1], worthNow = p => Math.min(p, OLDTOP) * STEP + Math.max(0, p - OLDTOP);
const runOf = o => o.save && typeof o.save === 'object' ? { id: String(o.save.id), paid: whole(o.save.paid) } : null, rawPurse = () => { try { return localStorage.getItem('floodlight-unlocks2'); } catch { return null; } };
function readPurse() {
  const a = plainObj(store.get('unlocks')), b = plainObj(store.get('unlocks2')), old = whole(a.pts), v2 = b.v === 2, from = v2 ? whole(b.from ?? old) : 0, had = LINE1.filter((_, i) => CURVE[i] <= old), own = [];
  for (const k of [...(Array.isArray(b.own) ? b.own : []), ...had]) if (GIFT[k] && !own.includes(k)) own.push(k);
  const good = v2 && Number.isFinite(b.pts), pts = whole(Math.max((good ? b.pts : worthNow(from)) + Math.max(0, worthNow(old) - worthNow(from)), costOwn(own.length))); lineUp(own);
  return { v: 2, pts, seen: Math.min(pts, v2 ? whole(b.seen) : worthNow(Math.min(old, whole(a.seen)))), own: GIFTS.filter(g => g.at <= pts).map(g => g.bit), save: v2 && old === from ? runOf(b) : runOf(a), from: old, era: v2 ? whole(b.era) : 0, news: v2 ? whole(b.news) : old ? 1 : 0 };
}
const purse = readPurse(); let purseWas = rawPurse();
// Takes in what another tab has stored since this one last looked: the most points, everything either has opened. A reset counts up `era` and wins over both.
function syncPurse(mine) {
  const raw = rawPurse(); if (raw === purseWas || !raw) return false; purseWas = raw; const o = readPurse(); if (o.era < purse.era) { lineUp(purse.own); return false; } if (o.era > purse.era) { Object.assign(purse, o); return true; }
  purse.pts = Math.max(purse.pts, o.pts); purse.seen = Math.min(purse.pts, Math.max(purse.seen, o.seen)); for (const k of o.own) if (!purse.own.includes(k)) purse.own.push(k); purse.pts = Math.max(purse.pts, costOwn(purse.own.length)); purse.from = Math.max(purse.from, o.from); purse.news = Math.min(purse.news, o.news); lineUp(purse.own);
  if (o.save && purse.save && o.save.id === purse.save.id) purse.save.paid = Math.max(purse.save.paid, o.save.paid); else if (!mine) purse.save = o.save; return true;
}
// mine: the dawn save in the store is this tab's own.
function keepPurse(mine) { syncPurse(mine); for (const g of GIFTS) if (g.at <= purse.pts && !purse.own.includes(g.bit)) purse.own.push(g.bit); store.set('unlocks2', purse); purseWas = rawPurse(); }
keepPurse();
addEventListener('storage', e => { if (e.key && !/unlocks/.test(e.key)) return; if (syncPurse() && !playing) { game.open = opened(); if (!postOpen(game.post)) game.post = 0; if (topSheet()?.id === 'title') drawTitle(1); } });
let tour = null; // The run being played: { id, paid, boss }.
const opened = (at = purse.pts) => GIFTS.reduce((b, g) => b | (g.at <= at ? 1 << g.bit : 0), 0), nextGift = (at = purse.pts) => GIFTS.find(g => g.at > at), giftBetween = (a, b) => GIFTS.filter(g => g.at > a && g.at <= b);
const postOpen = p => !p || !!(opened() >> postBit(p) & 1);
// Said once, at the first title after the update, and again next time if it was cut short.
addEventListener('floodlight:title', () => { if (!purse.news) return; const more = purse.own.filter(b => !LINE1.includes(b)).length, t = `15 new unlocks. Everything you had is still yours.${more ? ` ${more === 15 ? 'All' : more} of the new ones ${more === 1 ? 'is' : 'are'} open already.` : ''}`; setTimeout(() => { if (playing || !purse.news) return; toast(t, false, 7); setTimeout(() => { if (said.some(m => m.t === t)) { purse.news = 0; keepPurse(); } }, 3000); }, 1200); });
function runWorth(end) {
  const k = DIFFS[S[67]]?.[2] ?? 1;
  if (S[16]) return S[17] < 60 && !end ? 0 : Math.round((5 + S[17] / 12 + S[14] / 8000) * k);
  const held = Math.max(0, S[8] - 1); if (!held && !end) return 0;
  const bosses = Math.floor(held / 5) + (tour.boss === S[8] ? 1 : 0);
  return Math.max(5, Math.round((8 + held * 10 + Math.max(0, held - 10) * 5 + bosses * 25 + (held >= 10 ? 40 : 0) + S[14] / 1000) * k));
}
function payRun(end) {
  if (!playing || !tour) return; S = [...pack(7)[1].subarray(0, 160)]; const w = runWorth(end), more = w - tour.paid; if (!(more > 0)) return;
  syncPurse(); const due = w - tour.paid; if (!(due > 0)) return; tour.paid = w; const was = purse.pts; purse.pts = whole(was + due); keepPurse(); game.open = opened(); if (dayRun) dayStore(); return giftBetween(was, purse.pts);
}
MORE.begin.push((mode, resumed) => { lure = null; tour = mode ? { id: 'siege', paid: 0 } : dayRun ? dayRun.tour : resumed && purse.save ? purse.save : { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), paid: 0 }; if (resumed && !dayRun && purse.save !== tour) { purse.save = tour; keepPurse(1); } bestWas = { ...reached(S[67], mode, mode ? undefined : S[135]) }; if (resumed) sayPlan(); });
MORE.event.push((t, x, z, v) => {
  if (t === 19) tour.boss = S[8];
  else if (t === 15) { keepBest(); }
  else if (t === 16) { syncPurse(1); if (!dayRun) purse.save = tour; keepBest(); const l = payRun(); keepPurse(1); if (l?.length) { setTimeout(() => { if (playing) { Sound.play('unlock'); Sound.say('new', 1, 0, 1); } }, 5200); whenCalm(`${listed(l.map(g => g.name))} unlocked for your next run`, 4.5); } sayPlan(); }
  else if (t === 31) lure = { x, z, till: S[17] + v };
});
// A closed tab loses nothing either.
addEventListener('visibilitychange', () => { if (document.hidden && playing && !ended) { keepBest(); payRun(); } });
const sayPlan = () => { if (OMEN[S[137]]) whenCalm(tidy() ? `Tonight: ${OMEN[S[137]][0].toLowerCase()}. ${OMEN[S[137]][3]}` : omenLine(), 5, 1); if (S[89]) whenCalm(`Tonight: ${PLANS[S[89]][0].toLowerCase()}. ${PLANS[S[89]][1]}`, 5, 1); };
const omenLine = () => { const o = OMEN[S[137]]; return `${S[9] ? o[0] : `Tonight: ${o[0].toLowerCase()}`}. ${o[1]} ${o[2]}`; };
// Said once the dawn card is gone and no sheet covers the field.
function whenCalm(text, secs, byDay) { const id = tour?.id, go = () => { if (!playing || ended || tour?.id !== id || (byDay && S[9])) return; paused || topSheet() || dawnPick > 0 || !$('#card').hidden ? setTimeout(go, 500) : toast(text, false, secs); }; setTimeout(go, 2300); }
// Night conditions by their number in the rules: name, what it costs, what it gives, and the short word for the card at nightfall. Said once at dawn, in short on a phone, and in full whenever the strip at the top is touched.
const OMEN = [null, ['Blackout', 'The power fails for up to 20 seconds. Gun nests, flamethrowers, mortars and marksmen do not need it.', 'In the dark the dead walk slower.', 'The power will fail. Count on guns without a plug.'], ['Thick fog', 'Guns reach 20% less, but not within 12\u00a0m of a working floodlight.', 'The dead come in thinner.', 'Guns reach less. Floodlights help.'], ['Blood moon', 'More of the dead come, many of them run, and all are 20% faster.', 'Every kill pays 50% more.', 'They are faster, and kills pay more.'], ['Cloudburst', 'Flames are half as strong and burn half as long.', 'Tesla coils hit 40% harder.', 'Flames are weak, tesla coils are strong.'], ['Hard frost', 'The dead take 20% less damage.', 'They walk slower, and cryo cold lasts longer.', 'They are slower but tougher.'], ['Ash wind', 'Strikes at night take 40% longer to come back.', 'Flamethrowers hit 30% harder.', 'Strikes are slow, flames are strong.']];
$('#state').addEventListener('click', e => { if (!playing || paused || S[16] || !OMEN[S[137]] || e.target.closest('button')) return; toast(omenLine(), false, 6); });
// Supply drops and the lights, in few words.
MORE.event.push((t, x, z, v) => { if (S[16]) return; if (t === 53) toast('A plane is dropping supplies outside the wall. Keep the dead away from the crate.', false, 6); else if (t === 55) { toast(`Crate won: ${fmt(v)} supplies and some scrap`, false, 4); floatUp('#rSup', `+${fmt(v)}`); } else if (t === 56) toast('The crate is lost', true); else if (t === 52) toast('The power is back', false, 2); });
const PLANS = ['', ['One column', 'All of them come from a single side, fast.'], ['Runners', 'Half the horde is running.'], ['Two waves', 'The second half comes after a pause.'], ['From everywhere', 'Seven sides at once.'], ['Heavy night', 'Many armoured zombies and brutes.']];

// The ring a decoy draws from, while it burns.
let lure = null; MORE.over.push(F => { if (lure && S[17] < lure.till) F.rings.push({ x: lure.x, z: lure.z, r: 45, c: [1.3, .75, .25, .22 + .2 * Math.sin(time * 6) ** 2] }); });

// ── Battlefields: what they are, and the night that opens them in any run ───
const MAPS = [['Crossroads', 'Open ground on every side.', 0], ['River', 'Bridges and fords north and east.', 4], ['Dead city', 'Ruins, and streets between them.', 7]];
const farNight = () => Math.max(whole(best.far), whole(best.night), ...(Array.isArray(best.n) ? best.n.map(whole) : [0])), mapOpen = m => !m || farNight() >= (MAPS[m]?.[2] ?? 99);
let mapsSaid = farNight(); const mapsNew = () => { const was = mapsSaid, now = mapsSaid = farNight(); return [1, 2].filter(m => was < MAPS[m][2] && now >= MAPS[m][2]); };
// ── Best results, by difficulty ─────────────────────────────────────────────
// best.n: nights reached, best.w: ten nights held, best.s: siege seconds and kills. The old single results were made on normal.
let bestWas = {};
// best.m: the same as n and w for every battlefield. Before there were three, all of it was played on the first.
function reached(d, siege, map) { const b = best; if (!siege && map !== undefined) { const r = Array.isArray(b.m) ? b.m[map] : null; return Array.isArray(r) ? { night: whole(r[0]?.[d]), won: !!r[1]?.[d] } : map ? { night: 0, won: false } : reached(d); } if (siege) { const s = b.s?.[d] || (d === 1 && !b.s && b.siege ? [b.siege, b.kills || 0] : [0, 0]); return { secs: s[0], kills: s[1] }; } return { night: b.n?.[d] ?? (d === 1 && !b.n ? b.night || 0 : 0), won: !!(b.w?.[d] ?? (d === 1 && !b.n && b.night >= 10)) }; }
function keepBest(won) {
  if (!playing || !(S[16] || S[8] > 1 || S[9])) return; const d = S[67], all = f => [0, 1, 2, 3].map(f); if (!S[16]) best.far = Math.max(farNight(), won ? 10 : S[8]); if (dayRun) return store.set('best', best);
  if (S[16]) { const s = all(i => { const r = reached(i, 1); return [r.secs, r.kills]; }); if (S[17] > s[d][0]) s[d] = [S[17], S[14]]; best.s = s; best.siege = Math.max(best.siege || 0, S[17]); if (best.siege === S[17]) best.kills = S[14]; }
  else { const at = [0, 1, 2].map(m => [all(i => reached(i, 0, m).night), all(i => reached(i, 0, m).won)]), me = at[S[135]] || at[0], n = all(i => reached(i).night), w = all(i => reached(i).won); me[0][d] = Math.max(me[0][d], won ? 10 : S[8]); me[1][d] ||= !!won || S[8] > 10; best.m = at; n[d] = Math.max(n[d], won ? 10 : S[8]); w[d] ||= !!won || S[8] > 10; best.n = n; best.w = w; best.night = Math.max(best.night || 0, n[d]); }
  store.set('best', best);
}
const bestLine = d => { const r = reached(d, 0, game.map); return !r.night ? '' : r.won ? (r.night > 10 ? `Best: night ${r.night}` : 'All ten held') : `Best: night ${r.night}`; };

// ── New game: difficulty and starting post ──────────────────────────────────
{ const s = store.get('setup') || {}; game.diff = [0, 1, 2, 3].includes(s.diff) ? s.diff : 1; game.open = opened(); game.post = POSTS[s.post] && postOpen(s.post) ? s.post : 0; game.map = MAPS[s.map] && mapOpen(s.map) ? s.map : 0; }
function setup(k, v) { game[k] = v; store.set('setup', { diff: game.diff, post: game.post, map: game.map }); }
function newGame() { drawNew(); show('new', '#newDiff .on'); }
function drawNew(note) {
  const d = DIFFS[game.diff], b = [bestLine(game.diff), reached(game.diff, 1).secs ? `Siege: ${clock(reached(game.diff, 1).secs)}` : ''].filter(Boolean).join('. ');
  $('#newBody').innerHTML = `<div class="seg" id="newDiff">${DIFFS.map((q, i) => `<button data-d="${i}" class="${i === game.diff ? 'on' : ''}">${skulls(i, false)}${q[0]}</button>`).join('')}</div><p class="dl"><span>${d[1]}</span><b>${d[2] === 1 ? '' : `${d[2]}\u00d7 points`}</b><em>${b}</em></p>
    <div id="newMap">${MAPS.map((q, i) => { const o = mapOpen(i); return `<button data-t="${i}" class="${i === game.map ? 'on' : ''} ${o ? '' : 'shut'}">${mapPic(i)}${o ? '' : svg(UI2.lock)}<b>${q[0]}</b><small>${o ? q[1] : `Opens at night ${q[2]}`}</small></button>`; }).join('')}</div><div id="newPost">${POSTS.map((q, i) => { const o = postOpen(i), g = GIFT[postBit(i)]; return `<button data-p="${i}" class="${i === game.post ? 'on' : ''} ${o ? '' : 'shut'}">${svg(o ? [UI2.post, UI2.quarry, UI2.fuel, UI2.radio, UI2.iron, UI2.watch][i] : UI2.lock)}<b>${q[0]}</b>${o ? `<small>${q[1]}</small><small class="${i ? 'cost' : ''}">${i ? q[2] : ''}</small>` : `<small>${q[1]}</small><small class="at">At ${fmt(g.at)} points</small>`}</button>`; }).join('')}</div><p class="hint ${note ? 'warn' : ''}">${note || `${MAPS[game.map][0]}: ${MAPS[game.map][1].toLowerCase()} A siege always starts in the fortress.`}</p>`;
}
$('#new').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.d) { setup('diff', +b.dataset.d); Sound.play('tap'); drawNew(); hold($('#newDiff .on')); drawTitle(1); } else if (b.dataset.t) { const m = +b.dataset.t; if (!mapOpen(m)) { Sound.play('no'); drawNew(`${MAPS[m][0]} opens once you reach night ${MAPS[m][2]} in any run.`); } else { setup('map', m); Sound.play('tap'); drawNew(); drawTitle(1); } hold($(`#newMap [data-t="${m}"]`)); } else if (b.dataset.p) { const p = +b.dataset.p; if (!postOpen(p)) { Sound.play('no'); drawNew(`${POSTS[p][0]} opens at ${fmt(GIFT[postBit(p)].at)} points. You have ${fmt(purse.pts)}.`); } else { setup('post', p); Sound.play('tap'); drawNew(); drawTitle(1); } hold($(`#newPost [data-p="${p}"]`)); } else if (b.dataset.n) { $('#new').hidden = true; startNew(+b.dataset.n); } };

// ── The track ───────────────────────────────────────────────────────────────
const giftSpan = v => { const n = nextGift(v), from = GIFTS.filter(g => g.at <= v).pop()?.at || 0; return n ? (v - from) / (n.at - from) : 1; }, toNext = v => { const n = nextGift(v); return n ? `Next: ${n.name}, ${fmt(n.at - v)} to go` : 'Everything is unlocked'; };
// Fifteen nodes on one line that turns back at the end of each row of five. The one in focus stands large beside them.
function unlocks() {
  const from = purse.seen, pts = purse.pts, nx = nextGift();
  $('#unlBody').innerHTML = `<div id="unlInfo"></div><div id="rail">${GIFTS.map((g, i) => { const row = i / 5 | 0, col = row % 2 ? 5 - i % 5 : i % 5 + 1, got = g.at <= pts, nxt = GIFTS[i + 1]; return `<button data-g="${i}" style="grid-area:${row + 1}/${col}" aria-label="${g.name}, ${got ? 'unlocked' : `at ${fmt(g.at)} points`}" class="f-${giftFam(g)} ${got ? 'got' : ''} ${got && g.at > from ? 'new' : ''} ${g === nx ? 'next' : ''} ${nxt ? i % 5 === 4 ? 'd' : row % 2 ? 'l' : 'r' : ''} ${nxt && nxt.at <= pts ? 'lit' : ''}">${badge(g.art, giftFam(g))}<em>${got ? svg(ICO.tick) : fmt(g.at)}</em></button>`; }).join('')}</div>`;
  showGift(nx ? GIFTS.indexOf(nx) : GIFTS.length - 1); show('unl', nx ? '#rail .next' : '#rail [data-g="29"]'); { const r = $('#rail'), b = r.querySelector('.next') || r.lastElementChild; r.scrollTop += b.getBoundingClientRect().top - r.getBoundingClientRect().top - (r.clientHeight - b.offsetHeight) * .45; } fillBar($('#unl .earn'), from); drawTitle(1);
}
function showGift(i) {
  const g = GIFTS[i], got = g.at <= purse.pts, e = $('#unlInfo'), pic = g.pic && icons[g.pic]; if (!e) return; e.className = `f-${giftFam(g)} ${got ? 'got' : ''}`;
  e.innerHTML = `<span class="art">${pic ? '' : badge(g.art, giftFam(g))}<i class="plaque">${g.kind}</i></span><b>${g.name}</b><p>${g.what}</p>${got ? `<em>${svg(ICO.tick)}Unlocked</em>` : `<em><strong>${fmt(g.at - purse.pts)}</strong> points to go</em>`}`;
  if (pic) { const c = document.createElement('canvas'); c.width = c.height = 288; c.getContext('2d').drawImage(pic, 0, 0); e.firstChild.prepend(c); } $$('#rail button').forEach(b => b.classList.toggle('on', +b.dataset.g === i));
}
$('#unlBody').addEventListener('focusin', e => { const b = e.target.closest('[data-g]'); if (b) showGift(+b.dataset.g); });
$('#unlBody').onclick = e => { const b = e.target.closest('[data-g]'); if (b) { showGift(+b.dataset.g); Sound.play('tap'); } };
// The strip with the points: one huge number that counts up, the rail to the next reward, and a plate for each reward as the rail passes it.
const earnBar = () => '<div class="earn"><p><b></b><span></span></p><div class="bar"><i></i></div><div class="nx"></div><div class="won"></div></div>';
let earnT = 0;
function fillBar(e, from = purse.seen) {
  if (!e) return; cancelAnimationFrame(earnT); const to = purse.pts, gain = to - from, [n, t] = e.querySelector('p').children, bar = e.querySelector('.bar i'), box = e.querySelector('.won'), nx = e.querySelector('.nx'), l = giftBetween(from, to); let nxWas; box.innerHTML = ''; e.classList.toggle('some', gain > 0); purse.seen = to; keepPurse(); let done = 0; const t0 = performance.now(), len = gain && !still ? Math.min(2600, 900 + gain * 12 + l.length * 260) : 0;
  const at = v => { const g = nextGift(Math.floor(v)); if (nx && nxWas !== g) { nxWas = g; nx.className = `nx f-${g ? giftFam(g) : 'base'}`; nx.innerHTML = badge(g ? g.art : ICO.tick, g ? giftFam(g) : 'base'); }
    n.innerHTML = gain ? `+${fmt(v - from)}<small> ${Math.round(v - from) === 1 ? 'point' : 'points'}</small>` : `${fmt(to)}<small> points</small>`; t.innerHTML = (gain ? `<u>${fmt(v)} in all. </u>` : '') + toNext(Math.floor(v)); bar.style.transform = `scaleX(${giftSpan(v).toFixed(3)})`; while (l[done] && l[done].at <= v) { const w = l[done]; if (!done) box.innerHTML = '<small>Unlocked</small>'; box.insertAdjacentHTML('beforeend', `<span class="f-${giftFam(w)}">${badge(w.art, giftFam(w))}<b>${w.name}</b></span>`); done++; Sound.play('ready'); } };
  const run = () => { if (!e.isConnected) return; const u = len ? clamp((performance.now() - t0 - 350) / len, 0, 1) : 1; at(from + gain * (1 - (1 - u) ** 2)); if (u < 1) earnT = requestAnimationFrame(run); }; run();
}
function dropUnlocks() { syncPurse(); Object.assign(purse, { pts: 0, seen: 0, own: [], save: null, from: 0, news: 0, era: purse.era + 1 }); lineUp([]); store.set('unlocks', null); keepPurse(1); store.set('setup', null); game.open = 0; game.post = 0; game.diff = 1; game.map = 0; mapsSaid = 0; }

// ── How to play: the horde, and getting stronger ────────────────────────────
const FOES = [['Runner', 'Weak but fast. They arrive first.', 2, '<path d="M9 20l3-6 4 2 2 4M12 14l1-6-5 1-2 3M13 8l4 3 3-1M4 16h3M3 19h4"/><circle cx="14.500" cy="4.500" r="2"/>'], ['Bloater', 'Bursts into gas that eats buildings. Kill it far out.', 3, '<circle cx="12" cy="13" r="7"/><path d="M12 6V3M9.500 12h.01M14.500 12h.01M5 7L3.500 5M19 7l1.500-2"/>'], ['Brute', 'Slow, huge and hard on walls.', 4, '<path d="M4 21v-6c0-4 3-6 8-6s8 2 8 6v6M8 21v-5M16 21v-5"/><circle cx="12" cy="5.500" r="2.500"/>'], ['Spitter', 'Stands back and spits acid over the wall.', 4, '<path d="M4 9a4 4 0 118 0c0 2-1.500 3-4 3S4 11 4 9zM12 9c4-1 7 2 7.500 6M19.500 18.500c-1 0-1.800.8-1.800 1.500h3.600c0-.7-.8-1.500-1.800-1.500zM14 13l1 2M8 12v6"/>'], ['Climber', 'Goes over the wall. Keep a gun or two inside.', 5, '<path d="M4 21V9h7v12M4 13h7M4 17h7M11 9c2 0 3-1 4-3M15 6l3 3M15 6l1-3M18 9v5"/>'], ['Screamer', 'Its scream makes everyone near it run.', 6, '<path d="M4 10v4l5 1 5 4V5L9 9zM17 9a4 4 0 010 6M19.500 6.500a8 8 0 010 11"/>'], ['Armoured', 'Bullets hardly hurt it. Use cannons, mortars, marksmen and strikes.', 7, '<path d="M12 3l7 3v6c0 5-3 7.500-7 9-4-1.500-7-4-7-9V6zM8 10h8M8 13h8"/>'], ['Butcher', 'A boss, on nights 5, 15 and 25.', 5, '<path d="M4 4h12v7c0 1.500-1 2-2.500 2H4zM16 6h5M7 13v7"/>'], ['Colossus', 'The biggest boss, on nights 10, 20 and 30.', 10, '<path d="M5 21v-9l3-4h8l3 4v9M9 21v-6h6v6M5 13H3v4M19 13h2v4"/><circle cx="12" cy="4.500" r="2"/>']];
const NIGHTS = [...OMEN.slice(1).map((o, i) => [IC[`o${i + 1}`], o[0], `${o[1]} ${o[2]}`]), [IC.sup, 'Supply drop', 'Some nights a plane drops a crate outside the wall. Keep the dead 9\u00a0m away from it for 12 seconds in all, before its time runs out.'], [ICO.range, 'River', 'From the north and east they have to cross two bridges or three fords. Put mortars on those, and wire and mines right on them.'], [ICO.bldg, 'Dead city', 'Ruins block the way, so they come down the streets. Guns shoot over ruins. Nothing can be built on them.']];
const GROW = [[UI2.perk, 'Pick an upgrade at dawn', 'Three are on offer after every night. You keep one for the rest of the run.'], [10, 'Raise your guns', 'Tap a gun, then its upgrade button. Hold the button to raise every gun of that kind. Two levels each.'], [24, 'Help what you have', 'An ammo dump makes guns within 16 m fire faster. A shield pylon protects everything within 14 m. Both have to be unlocked.'], [16, 'Lay traps outside', 'Under Walls. Mines blow up once. Razor wire slows and cuts whoever walks through.'], [UI2.lock, 'Unlock more between runs', 'Every run earns points, lost ones too. Points open guns, strikes, upgrades and starting posts.'], [ICO.star, 'Play the daily challenge', 'A new battle every day, with two special rules and every gun open. One scored run a day. It earns points too.'], [SKULL, 'Choose how hard it is', 'Hard and nightmare are open from the start and pay more points.'], [ICO.night, 'Go past night ten', 'Keep playing after you win. Each night is worse, with a boss on every fifth.']];
function drawMore(p, box) { // p 2 the horde, 3 getting stronger, 4 the nights
  const l = p === 2 ? FOES.map(([n, t, d, a]) => [a, n, t, `Night ${d}`]) : p === 4 ? NIGHTS : GROW; box.className = 'steps' + (p === 2 || p === 4 ? ' foes' : '');
  box.innerHTML = l.map(([a, h, t, n]) => `<div class="step"><div class="pic">${typeof a === 'string' ? svg(a) : ''}</div><div><b>${h}${n ? `<i>${n}</i>` : ''}</b><p>${t}</p></div></div>`).join('');
  l.forEach(([a], i) => { if (typeof a !== 'number' || !icons[a]) return; const c = document.createElement('canvas'); c.width = c.height = 288; c.getContext('2d').drawImage(icons[a], 0, 0); box.children[i].firstChild.append(c); });
}
