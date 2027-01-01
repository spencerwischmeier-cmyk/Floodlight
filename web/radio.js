// The radio: three voices (Command, the spotter on the wall, the strike pilot), who speaks, when, and over what.
// AUDIO.voice lists every line as pool_letter: [file, first byte, bytes, seconds]. Each line is its own small mp3 inside
// the file and is decoded only when it is needed, so a big cast costs almost no memory.
function Radio(K) {
  const { bus } = K, T = (typeof AUDIO !== 'undefined' && AUDIO.voice) || {}, pools = {}, raw = [], clips = new Map(), log = [];
  for (const id in T) (pools[id.slice(0, -2)] ||= []).push(id);
  // Day tips are told in this order, the most useful first; everything else is shuffled.
  if (pools.chat) pools.chat = 'baegcdhf'.split('').map(l => 'chat_' + l).filter(id => T[id]);
  // topic: rank (0 chatter, 1 info, 2 important, 3 critical), seconds before it may come again, seconds it stays worth saying, quiet needed before it.
  const TOPIC = { intro: [2, 0, 8], resume: [2, 0, 8], dawn: [2, 0, 9], close: [2, 0, 9], eve: [2, 0, 9], night: [2, 0, 7], big: [2, 0, 7], ten: [2, 0, 7], siege: [2, 0, 8], won: [3, 0, 9], lost: [3, 0, 9],
    chat: [0, 30, 6], lull: [0, 100, 3], mile: [1, 60, 12], c: [1, 20, 3], breach: [2, 24, 5], gen: [2, 40, 5], home: [1, 60, 4], gun: [1, 45, 4], power: [2, 60, 6], hqa: [2, 30, 6], hqb: [3, 20, 6], hqc: [3, 20, 6],
    brute: [1, 90, 6], bloat: [1, 90, 6], up: [1, 25, 3, 1.5], s0: [1, 26, 1.2, 1], s1: [1, 16, 1.2, 1], s2: [2, 8, 1.6, .6], s3: [2, 0, 1.6, .6], r2: [0, 240, 4], r3: [0, 240, 4],
    // The boss by day (Butcher, Colossus), at the wall, and down; the special dead, once a night; perks, unlocks, napalm and the decoy.
    wb: [2, 0, 14], wc: [2, 0, 14], atb: [3, 0, 6], atc: [3, 0, 6], fell: [3, 0, 6], spit: [1, 90, 6], over: [2, 60, 5], wail: [2, 60, 5], riot: [1, 90, 6], perk: [1, 30, 9], new: [1, 20, 12], s4: [2, 8, 1.6, .6], s5: [2, 8, 1.6, .6] };
  const STORY = new Set(['intro', 'resume', 'siege', 'dawn', 'close', 'eve', 'night', 'big', 'ten']);
  let talking = null, queue = null, era = 0, hold = 0, lastEnd = -99, said = {}, last = {}, siege = false, S = [], hot = false;
  let raid = -99, raids = 0, hqWarned = null, powerWarned = false, worst = 1, seen = {}, met = {}, calm = 0, cool = [0, 0], mile = 0, moodAt = 0;
  const now = () => K.ac ? K.ac.currentTime : 0, topic = n => TOPIC[n] || TOPIC[n[0]] || [1, 0, 5];

  // Three files: calls for the fight first, then chatter, then bosses and the special dead once play has begun.
  const file = i => raw[i] ||= fetch(`audio/${['voice', 'voice2', 'voice3'][i]}.mp3`).then(r => { if (!r.ok) throw new Error('radio ' + r.status); return r.arrayBuffer(); }).catch(e => { raw[i] = null; throw e; });
  Art.load().catch(() => {}).then(() => file(0)).catch(() => {});
  async function clip(id) {
    if (clips.has(id)) return clips.get(id); const [f, a, n] = T[id], b = (await file(f)).slice(a, a + n), d = await new Promise((ok, no) => K.ac.decodeAudioData(b, ok, no));
    clips.set(id, d); if (clips.size > 8) clips.delete(clips.keys().next().value); return d;
  }
  // A shuffled bag for each pool: every variant is heard once before any comes back, even after a reload.
  let bags = {}; try { bags = JSON.parse(localStorage.getItem('floodlight-radio')) || {}; } catch {}
  function pick(n) {
    const all = pools[n]; let bag = (Array.isArray(bags[n]) ? bags[n] : []).filter(id => all.includes(id));
    if (!bag.length) { bag = all.slice(); if (n !== 'chat') { for (let i = bag.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [bag[i], bag[j]] = [bag[j], bag[i]]; } if (bag.length > 1 && bag[0] === last[n]) bag.push(bag.shift()); } }
    const id = bag.shift(); bags[n] = bag; last[n] = id; try { localStorage.setItem('floodlight-radio', JSON.stringify(bags)); } catch {} return id;
  }
  const quiet = (n, rank) => topic(n)[3] ?? [siege ? 16 : 8, siege ? 9 : 4, 1.5, .3][rank];
  const duck = d => { const t = now(); bus.musicDuck.gain.setTargetAtTime(d ? .38 : 1, t, d ? .06 : .35); bus.effectsDuck.gain.setTargetAtTime(d ? .6 : 1, t, d ? .06 : .25); };
  function stop() { const w = talking; talking = null; if (w) { try { w.s?.stop(); } catch {} duck(false); } }

  // A story line (a night starts, dawn, the opening) is due: small talk waits until it has been said.
  const story = (n, d) => { hold = now() + d + .3; say(n, 2, 0, d); };
  // Asks for a line. It plays now, waits its turn as the one queued line, or is dropped.
  function say(n, rank = topic(n)[0], wait = topic(n)[1] * (siege ? 2.2 : 1), delay = 0) {
    if (!pools[n] || !K.ac) return; if (delay) { const e = era; setTimeout(() => { if (e === era) say(n, rank, wait); }, delay * 1000); return; }
    const t = now(); if (K.muted || !K.vol.radio || t - (said[n] ?? -999) < wait) return;
    if (t < hold && rank < 3 && !STORY.has(n)) return; if (talking && rank === 3 && talking.rank < 3) stop();
    if (!talking && t - lastEnd >= quiet(n, rank)) { play(n, rank); return true; }
    if (rank && !(queue && queue.rank > rank && t < queue.by)) { queue = { n, rank, by: t + topic(n)[2] }; if (!talking) wake(quiet(n, rank) - (t - lastEnd)); }
  }
  const wake = s => { const e = era; setTimeout(() => { if (e === era) next(); }, Math.max(.05, s) * 1000 + 20); };
  function next() {
    if (!queue || talking) return; const q = queue, t = now(), left = quiet(q.n, q.rank) - (t - lastEnd); if (t > q.by) { queue = null; return; }
    if (left > .01) { if (t + left <= q.by) wake(left); else queue = null; return; } queue = null; play(q.n, q.rank);
  }
  function play(n, rank) {
    const id = pick(n), t0 = now(), me = talking = { rank, n, s: null }; said[n] = t0;
    const done = () => { if (talking !== me) return; talking = null; lastEnd = now(); duck(false); next(); };
    clip(id).then(b => {
      if (talking !== me) return; const t = now(); if (t - t0 > 2.5 && rank < 3) { talking = null; next(); return; }
      const s = me.s = K.ac.createBufferSource(); s.buffer = b; s.connect(bus.radio); s.onended = done; s.start(t); log.push([+t.toFixed(1), id]); if (log.length > 200) log.shift(); duck(true);
    }).catch(() => { if (talking === me) { talking = null; next(); } });
  }

  // A new kind of dead gets a call the first time in a run, and now and then on later nights.
  const spy = (n, d = .4) => { if (seen[n]) return; seen[n] = 1; if (!met[n] || Math.random() < .35) { met[n] = 1; say(n, undefined, undefined, d); } };
  function on(t, v, at) {
    if (!at.playing) return; S = at.S; siege = !!S[16]; const c = now();
    if (t === 3) { if (c - raid > (siege ? 38 : raids < 3 ? 8 : 17)) { raid = c; raids++; say('c' + v, 1, undefined, .35); } calm = c; }
    else if (t === 4) { if (v === 8 || v === 9) say('breach', 2, undefined, .3); else if (v === 6) { powerWarned = true; say('gen', 2, undefined, .4); } else if (v === 1 || v === 2) say('home', 1, undefined, .6); else if (v >= 10 && v !== 11) say('gun', 1, undefined, .4); }
    else if (t === 11) say(v === 6 ? 's2' : 's' + v); // The gunship has the strike pilot's voice. else if (t === 14) say('up', 1, undefined, .5);
    else if (t === 15) { worst = S[20]; raids = 0; raid = -99; seen = {}; if (v > 4 && Math.random() < .55) seen.brute = 0; if (v > 3 && Math.random() < .55) seen.bloat = 0; calm = c + 14; era++; queue = null; story(v === 10 ? 'ten' : v >= 5 ? 'big' : 'night', 1.6); }
    else if (t === 18) say(v > 9 ? 'atc' : 'atb', 3, 0, 1.6); else if (t === 19) say('fell', 3, 0, 2.2); else if (t === 20) say('perk', 1, undefined, 7);
    else if (t === 22) spy('wail', 1); else if (t === 23) spy('spit'); else if (t === 25) spy('over');
    else if (t === 16) { era++; queue = null; if (S[15] !== 2) { const d = S[8]; story(d === 10 ? 'eve' : worst < .5 ? 'close' : 'dawn', 1.4); if (d % 2) tip(24); } }
  }
  // A tip or a bit of life in the middle of a quiet day.
  const tip = s => { const e = era; setTimeout(() => { if (e !== era || S[9]) return; if (performance.now() - moodAt > 1500 || !say('chat', 0, 0)) tip(6); }, s * 1000); }; // waits while paused

  // S is the stats pack: 4 power made, 5 power used, 8 day, 9 night?, 10 seconds into it, 16 siege?, 17 seconds played, 20 HQ health, 23-24 strike waits, 31-32 their cost, 59-66 walls under attack.
  function mood(m) {
    S = m.S; moodAt = performance.now(); siege = !!S[16]; const t = now(), h = S[20], stage = h < .25 ? 3 : h < .5 ? 2 : h < .75 ? 1 : 0; worst = Math.min(worst, h);
    if (hqWarned === null) hqWarned = stage; else if (h > .9) hqWarned = 0; else if (stage > hqWarned) { hqWarned = stage; say(['', 'hqa', 'hqb', 'hqc'][stage]); }
    const low = S[5] > S[4]; if (low && !powerWarned) say('power', 2, undefined, .5); powerWarned = low;
    if (!siege && !S[9] && S[83] && !seen.boss && S[10] > (S[8] % 5 ? 1 : 9) && say(S[83] > 9 ? 'wc' : 'wb', 2, 120)) seen.boss = 1;
    const on = siege ? S[17] : S[9] ? S[10] : -1; hot = on >= 0; if (!hot) { calm = t; cool = [S[23], S[24]]; return; }
    // The big ones and the bloaters are only named on nights that have them, once enough have walked in.
    const again = siege ? Math.floor(on / 260) : 0; if (S[8] >= 4 && on % 260 > 22 && m.near > 80 && seen.brute !== again) { seen.brute = again; say('brute'); } if (S[8] >= 3 && on % 260 > 34 && m.near > 80 && seen.bloat !== again) { seen.bloat = again; say('bloat'); }
    if (S[84] & 128 && on > 46 && m.near > 80) spy('riot', 0);
    for (let i = 59; i < 67; i++) if (S[i] > 0) calm = Math.max(calm, t); if (t - calm > 11 && on > 25 && !seen.lull) { seen.lull = 1; say('lull'); }
    for (const i of [0, 1]) { const w = S[23 + i]; if (cool[i] > 0 && w <= 0 && S[0] >= S[31 + i] && Math.random() < .6) say('r' + (2 + i)); cool[i] = w; }
    if (siege) { const at = [180, 360, 600, 900, 1200][mile] ?? 1200 + (mile - 4) * 480; if (on > at) { mile++; if (on < at + 30) say('mile'); } }
  }
  function scene(n) {
    era++; queue = null; stop(); lastEnd = -99; if (n === 'title') return;
    if (n === 'won' || n === 'lost') { say(n, 3, 0, n === 'won' ? 1.2 : .7); return; }
    siege = n === 'siege'; said = {}; hqWarned = null; powerWarned = false; worst = 1; seen = {}; met = {}; raid = -99; raids = mile = 0; calm = now() + 20; cool = [0, 0];
    story(n, siege ? 1.4 : 1.2); if (n === 'intro') tip(30); setTimeout(() => file(1).catch(() => {}).then(() => file(2)).catch(() => {}), 2500);
  }
  return { say, on, mood, scene, hush() { queue = null; }, get talking() { return !!talking; }, get state() { return { talking: !!talking, radio: log.slice(-6).map(l => l[1]).join(' ') }; }, get log() { return log; } };
}
