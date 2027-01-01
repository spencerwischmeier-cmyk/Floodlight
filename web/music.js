// Music: one score in D minor. Decides which cue plays, how hard the night plays, and what to keep in memory.
// Cues: title, day, night (stalk and battle run together, one of them heard), siege (nights 8 and 9, siege mode), last (night 10, or the HQ nearly lost).
// Stingers: dusk, dawn, victory, defeat. Every loop starts on beat one, so bar lines can be worked out from its start time.
function Music(K) {
  const { bus, buf, decode } = K, T = AUDIO.music, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const PARTS = { title: ['title'], day: ['day'], night: ['stalk', 'battle'], siege: ['siege'], last: ['last'] }, LEVEL = { title: .9, day: .66, stalk: .72, battle: 1.1, siege: 1.1, last: 1.15 }, LEAD = { dusk: 2.4, dawn: 3.6, victory: 11.5, defeat: 7 };
  let cue = null, turn = 0, live = {}, sting = null, need = new Set(), heat = 0, hot = false, since = 0, last = 0, began = 0, weak = 0, loading = {}, quiet = -99;
  const now = () => K.ac ? K.ac.currentTime : 0, cueFor = n => n >= 10 ? 'last' : n >= 8 ? 'siege' : 'night';
  const ramp = (p, v, t, tau) => { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tau); };
  // Decoded music is large, so only what plays now and what comes next is kept.
  const tidy = () => { for (const n in T) if (buf[n] && !need.has(n)) K.forget(n); };
  const load = n => buf[n] ? Promise.resolve(buf[n]) : loading[n] ||= decode(n).catch(() => null).then(b => { delete loading[n]; if (!need.has(n)) K.forget(n); return b; });
  function keep(list) { const s = new Set(list.filter(n => T[n])); if (s.size === need.size && [...s].every(n => need.has(n))) return; need = s; tidy(); if (K.ac) [...s].reduce((p, n) => p.then(() => need.has(n) && load(n)), Promise.resolve()); }
  function fade(n, t, secs) { const m = live[n]; if (!m) return; delete live[n]; ramp(m.g.gain, 0, t, secs / 4); try { m.s.stop(t + secs * 1.6); } catch {} }
  function run(n, t, level, tau) {
    const s = K.ac.createBufferSource(), f = K.ac.createBiquadFilter(), g = K.ac.createGain(), [a, z] = T[n]; s.buffer = buf[n]; s.loop = true; s.loopStart = a; s.loopEnd = z; f.type = 'lowpass'; f.frequency.value = 18000; f.Q.value = .3;
    g.gain.value = 0; g.gain.setTargetAtTime(level, t, tau); s.connect(f); f.connect(g); g.connect(bus.music); s.start(t, a); live[n] = { s, f, g, t };
  }
  // The next bar line of the piece that is playing, at least a moment ahead.
  function bar(n) { const m = live[n], t = now() + .06; if (!m) return t; const b = T[n][2]; return m.t + Math.max(0, Math.ceil((t - m.t) / b)) * b; }
  function hitSting(n) {
    const t = now() + .03; if (sting) { ramp(sting.g.gain, 0, t, .08); try { sting.s.stop(t + .5); } catch {} sting = null; } if (!n || !buf[n]) return t;
    const s = K.ac.createBufferSource(), g = K.ac.createGain(); s.buffer = buf[n]; g.gain.value = .95; s.connect(g); g.connect(bus.music); s.start(t); const me = sting = { n, s, g }; s.onended = () => { if (sting === me) sting = null; }; return t + LEAD[n];
  }
  // Moves to a cue. With a stinger: the old music drops away under it and the new music enters as it rings out. onBar: change on a bar line.
  async function go(c, { st = null, onBar = false, out = 1.6 } = {}) {
    if (c === cue && !st && (!c || PARTS[c].some(n => live[n]))) return;
    cue = c; const my = ++turn, parts = c ? PARTS[c] : []; hot = false; heat = c === 'night' ? 0 : c === 'siege' || c === 'last' ? Math.max(heat, .6) : heat; if (!K.ac) return; since = began = now();
    // The stinger is decoded ahead of time. If it is not there yet, wait for it only briefly.
    keep([...parts, ...(st ? [st] : [])]); if (st && !buf[st]) { await Promise.race([load(st), new Promise(r => setTimeout(r, 700))]); if (my !== turn) return; }
    let at = 0; if (st || sting) { const e = hitSting(st); if (st) { at = e; for (const n in live) fade(n, now(), .9); } }
    if (!c) { for (const n in live) fade(n, now(), out); return; }
    await Promise.all(parts.map(load)); if (my !== turn) return;
    const old = Object.keys(live).filter(n => !parts.includes(n)); at = Math.max(at, onBar && old.length ? bar(old[0]) : now() + .06); for (const n of old) fade(n, at, onBar ? .7 : out);
    // Both night layers start at the same instant, so they stay in step. If one is missing the other is always heard.
    const have = parts.filter(n => buf[n] && !live[n]); have.forEach((n, i) => run(n, at, i ? 0 : LEVEL[n], st === 'dusk' ? .25 : onBar ? .08 : c === 'day' ? 1 : .35)); began = since = at;
    if (c === 'title') setTimeout(() => { if (my === turn) for (const n of ['day', 'dusk']) fetch(`audio/${n}.mp3`).then(r => r.arrayBuffer()).catch(() => {}); }, 3000); // so that the first day starts at once
  }
  // Threat, 0 to 1: the wall being hit in view or anywhere, the crowd in view, and a damaged HQ. Rises in about 1.5 s, falls in about 8.
  function mood({ wall, crowd, S }) {
    if (!K.ac || !cue) return; const t = now(), dt = clamp(t - last, 0, .5), hp = S[20], n = S[8], base = S[16] ? 'siege' : cueFor(n); last = t; let sides = 0; for (let i = 0; i < 8; i++) if (S[59 + i] > 0) sides++;
    const want = clamp(Math.max(wall * 1.25, crowd * .8, sides * .33) + clamp(1 - hp, 0, 1) * .45, 0, 1); heat += (want - heat) * (1 - Math.exp(-dt / (want > heat ? 1.6 : 8)));
    if (cue === 'night' && t > since) {
      // Two thresholds and a shortest stay, so it cannot flutter.
      const flip = hot ? heat < .2 && t - since > 12 : heat > .42 && t - since > 5;
      if (flip && live.stalk && live.battle) { hot = !hot; const b = bar('stalk'); since = b; ramp(live.battle.g.gain, hot ? LEVEL.battle : 0, b, hot ? .09 : .9); ramp(live.stalk.g.gain, hot ? 0 : LEVEL.stalk, b, hot ? .25 : .7); }
    } else for (const k of ['siege', 'last']) if (live[k]) { const m = live[k], q = heat > .4 ? 1 : heat < .2 ? 0 : m.q ?? 1; if (q !== m.q && t > m.t) { m.q = q; const b = bar(k); ramp(m.g.gain, LEVEL[k] * (q ? 1 : .74), b, q ? .12 : 1.2); ramp(m.f.frequency, q ? 18000 : 3200, b, q ? .12 : 1.2); } }
    // HQ nearly lost: the last stand takes over on a bar line, and gives way again only if the HQ is well repaired.
    weak = hp > 0 && hp < .25 ? weak + dt : 0;
    if ((cue === 'night' || cue === 'siege') && (S[9] || S[16]) && weak > .8) go('last', { onBar: true }); else if (cue === 'last' && base !== 'last' && S[9] && hp > .6 && t - began > 20) go(base, { onBar: true });
    // What to have ready: by day the coming night, by night the dawn, and the last stand once the HQ is hurt.
    if (t - began < 2.5) return; const more = [];
    if (cue === 'day') { if (!S[9]) more.push('dusk', ...PARTS[base]); } else { more.push(S[16] ? 'defeat' : n >= 10 ? 'victory' : 'dawn'); if (hp < .55) more.push('defeat', ...(cue === 'last' ? hp > .4 && base !== 'last' ? PARTS[base] : [] : ['last'])); }
    keep([...PARTS[cue], ...more]);
  }
  // While the power is off the score sinks away, as if it had been on the base's own speakers.
  let sunk = false; function under(on) { if (on === sunk || !K.ac) return; sunk = on; const g = bus.music.gain; ramp(g, K.vol.music * (on ? .38 : 1), now(), on ? .25 : .5); }
  function lose() { if (now() - quiet < 12) return; quiet = now(); go(null, { st: 'defeat' }); }
  // Events that change the score: 9 the HQ fell, 15 night falls, 16 dawn (after the last night the victory follows instead).
  // A boss turns the night's score up until it falls.
  function on(t, v, { playing, S }) { if (!playing) return; if (t === 51 || t === 52 || t === 16) under(t === 51); if (t === 18 && cue === 'night') return void go('siege', { onBar: true }); if (t === 19 && cue === 'siege' && cueFor(S[8]) === 'night') return void go('night', { onBar: true }); if (t === 9) lose(); else if (t === 15) go(cueFor(v), { st: 'dusk' }); else if (t === 16 && (S[8] !== 11 || S[15] !== 2)) go('day', { st: 'dawn' }); }
  function scene(n) { under(false); if (n === 'lost') lose(); else { quiet = -99; heat = 0; if (n === 'won') go('day', { st: 'victory' }); else if (n === 'siege') go('siege', { st: 'dusk' }); else go(n === 'title' ? 'title' : 'day'); } } // title, intro, resume, siege, won, lost
  return { on, mood, scene, start() { const c = cue || 'title'; cue = null; go(c); }, get state() { return { want: cue, playing: Object.keys(live), hot, heat: +heat.toFixed(2), sting: sting?.n || null, keep: [...need] }; } };
}
