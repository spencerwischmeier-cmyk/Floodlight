// Effects: one-shot recordings, looping beds and small synthesised stand-ins. Knows which game event makes which sound.
function Sfx(K) {
  const { bus, buf, off, decode } = K;
  let live = [], last = {}, loops = {}, fire = 0, bang = 0, quiet = false;
  // ── Synthesised helpers ──
  function burst(t, f0, f1, len, gain, type = 'lowpass') { const s = K.ac.createBufferSource(), b = K.ac.createBiquadFilter(), g = K.ac.createGain(); s.buffer = K.noise; b.type = type; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(b); b.connect(g); g.connect(bus.effects); s.start(t); s.stop(t + len); }
  function tone(t, f0, f1, len, gain, type = 'sine') { const o = K.ac.createOscillator(), g = K.ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(.0008, t); g.gain.linearRampToValueAtTime(gain, t + Math.min(.02, len / 3)); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g); g.connect(bus.effects); o.start(t); o.stop(t + len); }
  const small = {
    tap: t => tone(t, 620, 520, .04, .09, 'triangle'), no: t => tone(t, 170, 130, .09, .2, 'square'),
    alarm: t => { tone(t, 740, 740, .12, .1, 'square'); tone(t + .18, 740, 740, .12, .1, 'square'); },
    dawn: t => [262, 330, 392, 523].forEach((f, i) => tone(t + i * .16, f, f, 1.3, .1, 'triangle')), lose: t => [220, 185, 147, 110].forEach((f, i) => tone(t + i * .35, f, f * .97, 1.4, .13, 'sawtooth')),
    boom: (t, v) => { burst(t, 1500, 55, 1, .9 * v); tone(t, 95, 26, .6, .7 * v); }, gun: (t, v) => burst(t, 3200, 500, .08, .3 * v), place: t => { tone(t, 130, 62, .13, .5); burst(t, 1700, 300, .1, .26); }
  };
  // name: [takes, volume, shortest gap in seconds, most at once, pitch wobble]
  const FX = { gun: [['gun1', 'gun2'], .5, .07, 5, .1], boom: [['boom1', 'boom2', 'boom3'], .85, .05, 7, .12], huge: [['huge'], 1.25, .4, 2, .04], zap: [['zap'], .42, .09, 4, .14], mortar: [['mortar'], .7, .08, 4, .1], cannon: [['cannon'], .75, .1, 3, .06], gas: [['gas'], .4, .1, 4, .16], fall: [['fall'], .85, .15, 3, .1], growl: [['growl1', 'growl3'], .4, .5, 2, .16], roar: [['growl2'], .6, 3, 1, .1], place: [['place'], .8, .04, 3, .1], sell: [['sell'], .7, .1, 2, .06], up: [['up'], .8, .2, 1, 0], siren: [['siren'], .62, 5, 1, 0], jet: [['jet'], .95, 1, 2, .03], whistle: [['whistle'], .28, .3, 2, .08] };
  function play(n, v = 1, pan = 0) {
    if (!K.ac || K.muted || v < .02) return; const t = K.ac.currentTime, f = FX[n]; if (t - (last[n] ?? -9) < (f ? f[2] : .02)) return;
    if (!f || !buf.sfx || off.sfx == null) { if (small[n]) { last[n] = t; small[n](t, v); } return; }
    live = live.filter(q => q.end > t); if (live.length > 26 || live.filter(q => q.n === n).length >= f[3]) return; last[n] = t;
    const [at, len] = AUDIO.sfx[f[0][Math.random() * f[0].length | 0]], s = K.ac.createBufferSource(), g = K.ac.createGain(), r = 1 + (Math.random() * 2 - 1) * f[4]; s.buffer = buf.sfx; s.playbackRate.value = r; g.gain.value = f[1] * v; s.connect(g);
    // Far-off sounds lose their top end, and everything sits left or right where it happened.
    let end = g; if (v < .55 && n !== 'siren') { const lp = K.ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900 + v * 9000; end.connect(lp); end = lp; } if (pan && K.ac.createStereoPanner) { const p = K.ac.createStereoPanner(); p.pan.value = Math.max(-.8, Math.min(.8, pan)); end.connect(p); end = p; } end.connect(bus.effects);
    s.start(t, off.sfx + at, len); live.push({ n, end: t + len / r });
  }
  // Looping beds: wind, the crowd, fire, and fists on the wall.
  function bed(n, v) {
    if (!K.ac || !buf.sfx || off.sfx == null) return; let l = loops[n];
    if (!l) { if (v < .01) return; const [at, len] = AUDIO.sfx[n], s = K.ac.createBufferSource(), g = K.ac.createGain(); s.buffer = buf.sfx; s.loop = true; s.loopStart = off.sfx + at + .02; s.loopEnd = s.loopStart + len; g.gain.value = 0; s.connect(g); g.connect(bus.effects); s.start(0, s.loopStart + Math.random() * len * .8); l = loops[n] = { g }; }
    l.g.gain.setTargetAtTime(v, K.ac.currentTime, n === 'flame' ? .09 : .35);
  }
  // Every event from the simulation. t is the event number in state.blood, v its value; at has vol and pan for where it happened.
  function on(t, v, at) {
    const { vol, pan, S, playing } = at, P = (n, k = 1) => play(n, vol * k, pan);
    if (t === 1) P('gun'); else if (t === 2) fire = Math.max(fire, vol); else if (t === 5) P(v > 20 ? 'huge' : 'boom', Math.max(.4, Math.min(1.1, v / 8))); else if (t === 6) P('gas'); else if (t === 7) P('mortar'); else if (t === 8) P('zap'); else if (t === 10) P('cannon');
    else if (!playing) return;
    else if (t === 3) { if (!S[16]) play('alarm', .7); } else if (t === 4) P('fall'); else if (t === 11) v === 2 ? play('jet') : play('whistle', 1, pan);
    else if (t === 12) play('place', 1, pan * .5); else if (t === 13) play('sell', 1, pan * .5); else if (t === 14) play('up'); else if (t === 15) play('siren'); else if (t === 16) play('dawn');
  }
  // About six times a second while playing. m: crowd 0..1 near the camera, brutes, wall 0..1 being hit near the camera, day, S.
  function mood(m) {
    if (!K.ac) return; quiet = false; bang = m.wall; const v = m.crowd; bed('horde', v * .85); bed('flame', Math.min(.5, fire * .5)); bed('bang', Math.min(.4, bang * .4)); fire *= .72;
    if (v > .06 && Math.random() < v * .16) play(m.brutes && Math.random() < .25 ? 'roar' : 'growl', .35 + v * .7, Math.random() * 1.4 - .7);
  }
  function hush() { if (!K.ac || quiet) return; quiet = true; fire = bang = 0; ['horde', 'flame', 'bang'].forEach(n => loops[n] && bed(n, 0)); }
  function ready() { bed('wind', .5); }
  return { play, on, mood, hush, ready, get state() { return { live: live.length, loops: Object.fromEntries(Object.entries(loops).map(([k, l]) => [k, +l.g.gain.value.toFixed(2)])) }; } };
}
