// Music, effects and the radio operator. Recordings were made in ElevenLabs and baked by audio/bake.py;
// a few small interface sounds are synthesised, and stand in for anything that has not loaded yet.
// Nothing plays until the first tap, key or button, which is when browsers allow it.
const Sound = (() => {
  let ac, noise, out, bus = {}, buf = {}, off = {}, bytes = {}, loops = {}, live = [], last = {}, music = {}, want = null, talking = null, queue = null, said = {}, muted = false;
  const vol = { music: .7, effects: .7, radio: 1 }; try { Object.assign(vol, JSON.parse(localStorage.getItem('floodlight-volume') || '{}')); } catch {}
  const grab = n => bytes[n] ||= fetch(`audio/${n}.mp3`).then(r => { if (!r.ok) throw new Error(n + ' ' + r.status); return r.arrayBuffer(); }).catch(e => { delete bytes[n]; throw e; });
  const decode = async n => { if (buf[n]) return buf[n]; const b = await grab(n); if (buf[n]) return buf[n]; const d = await new Promise((ok, no) => ac.decodeAudioData(b.slice(0), ok, no)); delete bytes[n]; return buf[n] = d; };
  // The first click in a sprite marks its true start, whatever padding this browser's decoder added.
  const mark = (n, b) => { const d = b.getChannelData(0), m = Math.min(d.length, b.sampleRate * .3 | 0); let k = 0; for (let i = 0; i < m; i++) if (Math.abs(d[i]) > Math.abs(d[k])) k = i; off[n] = k / b.sampleRate; };
  ['sfx', 'voice', 'day'].forEach(n => grab(n).catch(() => {}));

  function start() {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); ac.resume?.().catch?.(() => {});
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .18; out = ac.createGain(); out.gain.value = muted ? 0 : 1; out.connect(comp); comp.connect(ac.destination);
    for (const k of ['music', 'effects', 'radio']) { bus[k] = ac.createGain(); bus[k].gain.value = vol[k]; bus[k + 'Duck'] = ac.createGain(); bus[k].connect(bus[k + 'Duck']); bus[k + 'Duck'].connect(out); }
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    decode('sfx').then(b => { mark('sfx', b); bed('wind', .5); }).catch(() => {}); decode('voice').then(b => mark('voice', b)).catch(() => {});
    tune(want || 'day');
  }
  // ── Synthesised helpers ──
  function burst(t, f0, f1, len, gain, type = 'lowpass') { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(b); b.connect(g); g.connect(bus.effects); s.start(t); s.stop(t + len); }
  function tone(t, f0, f1, len, gain, type = 'sine') { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(.0008, t); g.gain.linearRampToValueAtTime(gain, t + Math.min(.02, len / 3)); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g); g.connect(bus.effects); o.start(t); o.stop(t + len); }
  const small = {
    tap: t => tone(t, 620, 520, .04, .09, 'triangle'), no: t => tone(t, 170, 130, .09, .2, 'square'),
    alarm: t => { tone(t, 740, 740, .12, .1, 'square'); tone(t + .18, 740, 740, .12, .1, 'square'); },
    dawn: t => [262, 330, 392, 523].forEach((f, i) => tone(t + i * .16, f, f, 1.3, .1, 'triangle')), lose: t => [220, 185, 147, 110].forEach((f, i) => tone(t + i * .35, f, f * .97, 1.4, .13, 'sawtooth')),
    boom: (t, v) => { burst(t, 1500, 55, 1, .9 * v); tone(t, 95, 26, .6, .7 * v); }, gun: (t, v) => burst(t, 3200, 500, .08, .3 * v), place: t => { tone(t, 130, 62, .13, .5); burst(t, 1700, 300, .1, .26); }
  };
  // name: [takes, volume, shortest gap in seconds, most at once, pitch wobble]
  const FX = { gun: [['gun1', 'gun2'], .5, .07, 5, .1], boom: [['boom1', 'boom2', 'boom3'], .85, .05, 7, .12], huge: [['huge'], 1.25, .4, 2, .04], zap: [['zap'], .42, .09, 4, .14], mortar: [['mortar'], .7, .08, 4, .1], cannon: [['cannon'], .75, .1, 3, .06], gas: [['gas'], .4, .1, 4, .16], fall: [['fall'], .85, .15, 3, .1], growl: [['growl1', 'growl3'], .4, .5, 2, .16], roar: [['growl2'], .6, 3, 1, .1], place: [['place'], .8, .04, 3, .1], sell: [['sell'], .7, .1, 2, .06], up: [['up'], .8, .2, 1, 0], siren: [['siren'], .62, 5, 1, 0], jet: [['jet'], .95, 1, 2, .03], whistle: [['whistle'], .28, .3, 2, .08] };
  function play(n, v = 1, pan = 0) {
    if (!ac || muted || v < .02) return; const t = ac.currentTime, f = FX[n]; if (t - (last[n] ?? -9) < (f ? f[2] : .02)) return;
    if (!f || !buf.sfx || off.sfx == null) { if (small[n]) { last[n] = t; small[n](t, v); } return; }
    live = live.filter(q => q.end > t); if (live.length > 26 || live.filter(q => q.n === n).length >= f[3]) return; last[n] = t;
    const [at, len] = AUDIO.sfx[f[0][Math.random() * f[0].length | 0]], s = ac.createBufferSource(), g = ac.createGain(), r = 1 + (Math.random() * 2 - 1) * f[4]; s.buffer = buf.sfx; s.playbackRate.value = r; g.gain.value = f[1] * v; s.connect(g);
    // Far-off sounds lose their top end, and everything sits left or right where it happened.
    let end = g; if (v < .55 && n !== 'siren') { const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900 + v * 9000; end.connect(lp); end = lp; } if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-.8, Math.min(.8, pan)); end.connect(p); end = p; } end.connect(bus.effects);
    s.start(t, off.sfx + at, len); live.push({ n, end: t + len / r });
  }
  // Looping beds: wind, the crowd, fire, and fists on the wall.
  function bed(n, v) {
    if (!ac || !buf.sfx || off.sfx == null) return; let l = loops[n];
    if (!l) { if (v < .01) return; const [at, len] = AUDIO.sfx[n], s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf.sfx; s.loop = true; s.loopStart = off.sfx + at + .02; s.loopEnd = s.loopStart + len; g.gain.value = 0; s.connect(g); g.connect(bus.effects); s.start(0, s.loopStart + Math.random() * len * .8); l = loops[n] = { g }; }
    l.g.gain.setTargetAtTime(v, ac.currentTime, n === 'flame' ? .09 : .35);
  }
  // ── Music ──
  async function tune(n, fade = 1.6) {
    want = n; if (!ac) return; const t = ac.currentTime; for (const k in music) if (k !== n) { const m = music[k]; delete music[k]; m.g.gain.cancelScheduledValues(t); m.g.gain.setTargetAtTime(0, t, fade / 3); m.s.stop(t + fade * 2); }
    if (!n || music[n]) return; let b; try { b = await decode(n); } catch { return; } if (want !== n || music[n]) return;
    const s = ac.createBufferSource(), g = ac.createGain(), [a, z] = AUDIO.music[n], now = ac.currentTime; s.buffer = b; s.loop = true; s.loopStart = a + .06; s.loopEnd = z + .06; g.gain.value = 0; g.gain.setTargetAtTime(n === 'day' ? .62 : .8, now, n === 'day' ? 1.2 : .25); s.connect(g); g.connect(bus.music); s.start(); music[n] = { s, g };
    if (n === 'day') setTimeout(() => decode('night').catch(() => {}), 2500);
  }
  // ── The radio. rank 3 cuts in, 2 waits its turn, 1 is dropped when the channel is busy ──
  function say(n, rank = 1, wait = 0, delay = 0) {
    if (!ac || muted) return; if (delay) { setTimeout(() => say(n, rank, wait), delay * 1000); return; } if (!buf.voice || off.voice == null) return; const t = ac.currentTime; if (t - (said[n] ?? -999) < wait) return;
    if (talking && t < talking.end) { if (rank < 3 || talking.rank >= 3) { if (rank > 1) queue = { n, rank, by: t + 7 }; return; } try { talking.s.stop(); } catch {} }
    const [at, len] = AUDIO.voice[n], s = ac.createBufferSource(); s.buffer = buf.voice; s.connect(bus.radio); s.start(t, off.voice + at, len); said[n] = t; const me = talking = { s, rank, end: t + len };
    bus.musicDuck.gain.setTargetAtTime(.38, t, .06); bus.effectsDuck.gain.setTargetAtTime(.6, t, .06); s.onended = () => { if (talking !== me) return; talking = null; const q = queue; queue = null; if (q && ac.currentTime < q.by) return say(q.n, q.rank); const e = ac.currentTime; bus.musicDuck.gain.setTargetAtTime(1, e, .35); bus.effectsDuck.gain.setTargetAtTime(1, e, .25); };
  }
  let fire = 0, bang = 0, quiet = false;
  return { start, play, tune, say, vol,
    flame(v) { fire = Math.max(fire, v); }, wall(v) { bang = v; },
    crowd(v, brutes) { if (!ac) return; quiet = false; bed('horde', v * .85); bed('flame', Math.min(.5, fire * .5)); bed('bang', Math.min(.4, bang * .4)); fire *= .72; if (v > .06 && Math.random() < v * .16) play(brutes && Math.random() < .25 ? 'roar' : 'growl', .35 + v * .7, Math.random() * 1.4 - .7); },
    hush() { if (!ac || quiet) return; quiet = true; fire = bang = 0; ['horde', 'flame', 'bang'].forEach(n => loops[n] && bed(n, 0)); queue = null; },
    dim(d) { if (ac && !talking) bus.musicDuck.gain.setTargetAtTime(d ? .45 : 1, ac.currentTime, .2); },
    silence() { if (talking) { try { talking.s.stop(); } catch {} } queue = null; },
    level(k) { const s = [0, .35, .7, 1], i = s.findIndex(q => q >= vol[k] - .01); vol[k] = s[(i + 1) % 4]; if (bus[k]) bus[k].gain.setTargetAtTime(vol[k], ac.currentTime, .03); try { localStorage.setItem('floodlight-volume', JSON.stringify(vol)); } catch {} return vol[k]; },
    sleep(v) { if (ac) v ? ac.suspend().catch(() => {}) : ac.resume().catch(() => {}); },
    get state() { return { ctx: ac?.state, buf: Object.keys(buf), off, want, playing: Object.keys(music), talking: !!talking, said: Object.keys(said), live: live.length, loops: Object.fromEntries(Object.entries(loops).map(([k, l]) => [k, +l.g.gain.value.toFixed(2)])) }; } };
})();
