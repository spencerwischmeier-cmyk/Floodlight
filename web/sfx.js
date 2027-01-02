// Effects: recorded one-shots with several takes each, looping beds and small synthesised stand-ins. Knows which game event makes which sound.
// Path: one-shot or bed > mix (+ shared outdoor echo) > gentle compressor > soft ceiling > bus.effects. Files: sfx first, then sfx2, then the wide beds when they are needed.
function Sfx(K) {
  const { bus, buf, off } = K, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, rnd = (a, b) => a + Math.random() * (b - a);
  let beds, low, thick = 0, eased = 0, tired = {}, live = [], last = {}, bag = {}, loops = {}, want = {}, busy = {}, mix, wet, soft, quiet = false, seen = 0, fire = 0, lit = -9, burn = 0, chill = 0, heat = 0, ripple = 0, blaze = 0, close = .5, clicks = 0, over = '';
  function chain() {
    if (mix) return; const ac = K.ac, comp = ac.createDynamicsCompressor(), trim = ac.createGain(), top = ac.createWaveShaper(), rev = ac.createConvolver(), n = ac.sampleRate * 1.3 | 0, ir = ac.createBuffer(2, n, ac.sampleRate), c = new Float32Array(1025);
    mix = ac.createGain(); wet = ac.createGain(); soft = ac.createGain(); wet.gain.value = .8;
    // Open ground at night: a few early slaps off the walls, then a dark tail.
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let y = 0; for (let i = 0; i < n; i++) { const t = i / ac.sampleRate; y += (Math.random() * 2 - 1 - y) * (.5 * Math.exp(-t * 2.2) + .05); d[i] = t < .018 ? 0 : y * Math.exp(-t * 4.6); } for (const [t, g] of [[.031, .5], [.057, .38], [.093, .3], [.141, .22]]) d[(t + ch * .006) * ac.sampleRate | 0] += g; }
    rev.buffer = ir; comp.threshold.value = -9; comp.knee.value = 6; comp.ratio.value = 4; comp.attack.value = .003; comp.release.value = .16; trim.gain.value = .8;
    for (let i = 0; i < 1025; i++) { const x = i / 512 - 1, a = Math.abs(x); c[i] = Math.sign(x) * (a < .45 ? a : .45 + .23 * Math.tanh((a - .45) / .23)); } top.curve = c;
    // The beds (crowd, wind, fire) have a bus of their own. In a big fight it gives up its rumble and a little of its middle, so that guns, blasts and calls stand out from the roar.
    beds = ac.createGain(); low = ac.createBiquadFilter(); low.type = 'lowshelf'; low.frequency.value = 190; const mid = beds.mid = ac.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 1900; mid.Q.value = .7; beds.connect(low); low.connect(mid); mid.connect(soft);
    soft.connect(mix); wet.connect(rev); rev.connect(mix); mix.connect(comp); comp.connect(trim); trim.connect(top); top.connect(bus.effects);
  }
  // ── Synthesised stand-ins, for anything that is missing or still loading ──
  function burst(t, f0, f1, len, gain, type = 'lowpass') { const s = K.ac.createBufferSource(), b = K.ac.createBiquadFilter(), g = K.ac.createGain(); s.buffer = K.noise; b.type = type; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(b); b.connect(g); g.connect(mix); s.start(t); s.stop(t + len); }
  function tone(t, f0, f1, len, gain, type = 'sine') { const o = K.ac.createOscillator(), g = K.ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(.0008, t); g.gain.linearRampToValueAtTime(gain, t + Math.min(.02, len / 3)); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g); g.connect(mix); o.start(t); o.stop(t + len); }
  const boom = (t, v) => { burst(t, 1500, 55, 1, .9 * v); tone(t, 95, 26, .6, .7 * v); }, small = {
    tap: t => tone(t, 620, 520, .04, .09, 'triangle'), deny: t => tone(t, 170, 130, .09, .2, 'square'), horn: t => { tone(t, 233, 233, .16, .1, 'sawtooth'); tone(t + .22, 233, 220, .3, .1, 'sawtooth'); },
    dawn: t => [262, 330, 392, 523].forEach((f, i) => tone(t + i * .16, f, f, 1.3, .1, 'triangle')), lose: t => [220, 185, 147, 110].forEach((f, i) => tone(t + i * .35, f, f * .97, 1.4, .13, 'sawtooth')),
    boomS: boom, boomM: boom, huge: boom, gun: (t, v) => burst(t, 3200, 500, .08, .3 * v), wood: t => { tone(t, 130, 62, .13, .5); burst(t, 1700, 300, .1, .26); } };
  // name: [how many takes, volume, shortest gap in seconds, most at once, pitch wobble, rank (who keeps playing when it is crowded), echo]
  const FX = { tap: [3, .5, .03, 3, .04, 9, 0], select: [2, .5, .03, 2, .04, 9, 0], open: [2, .3, .05, 2, .03, 9, 0], deny: [1, .45, .08, 1, 0, 9, 0], horn: [1, .5, 2.5, 1, .02, 9, .35], siren: [1, .5, 5, 1, 0, 9, .3], lose: [1, .8, 3, 1, 0, 9, .2], up: [1, .5, .2, 1, .02, 8, .08],
    wood: [2, .7, .04, 3, .08, 8, .08], metal: [2, .52, .04, 3, .08, 8, .1], heavy: [2, .7, .04, 3, .06, 8, .1], sell: [2, .7, .1, 2, .06, 8, .06],
    huge: [2, 1.15, .4, 2, .04, 9, .3], fallC: [2, .75, .12, 2, .08, 7, .2], fallS: [2, .75, .12, 2, .08, 7, .2], ruin: [2, .75, .15, 2, .08, 7, .2], rail: [2, .6, .1, 3, .05, 6, .3], boomM: [4, .8, .06, 5, .1, 6, .25], cluster: [2, .7, .4, 2, .06, 6, .25], whistle: [2, .4, .3, 2, .08, 6, .15],
    boomS: [4, .47, .05, 5, .13, 4, .2], boomfar: [3, .5, .11, 4, .12, 3, .5], mortar: [2, .6, .07, 3, .1, 4, .15], tesla: [3, .36, .08, 3, .14, 4, .15], gas: [3, .5, .2, 3, .16, 4, .1], ignite: [2, .45, .6, 1, .08, 5, .1], roar: [2, .55, 3, 1, .1, 6, .35], stomp: [2, .34, .3, 2, .1, 3, .1],
    gun: [5, .42, .065, 5, .09, 3, .14], gunfar: [3, .34, .12, 3, .1, 2, .5], snarl: [3, .24, .35, 2, .14, 2, .15], moan: [3, .32, .6, 2, .12, 1, .3], shriek: [2, .24, 1.2, 1, .1, 2, .3], body: [2, .3, .09, 2, .18, 0, .05],
    // Third file: bosses, the special dead, traps, the locked guns and strikes, perks.
    roarA: [2, .86, 2.5, 1, .04, 9, .4], roarB: [2, 1.05, 2.5, 1, .03, 9, .45], step: [3, .62, .16, 3, .07, 7, .15], slam: [2, .82, .2, 2, .05, 8, .25], throw: [2, .8, .8, 1, .05, 8, .3], bossdie: [2, .95, 3, 1, .03, 9, .35], charge: [2, .85, 1.5, 1, .05, 8, .2],
    spit: [2, .42, .3, 2, .12, 4, .12], acid: [2, .42, .35, 2, .12, 4, .12], scream: [2, .52, 3.2, 1, .07, 7, .4], climb: [2, .42, .4, 2, .12, 4, .1], ping: [3, .3, .11, 3, .14, 3, .12], wire: [2, .4, .14, 2, .14, 2, .05],
    rocket: [2, .66, .9, 2, .07, 6, .25], napalm: [2, .95, .5, 2, .05, 8, .25], flare: [1, .6, .5, 2, .04, 8, .2], raise: [2, .5, .1, 2, .04, 8, .1], perk: [2, .8, .1, 1, .03, 9, .1], unlock: [1, .8, 1.5, 1, 0, 9, .2] };
  const FAR = { gun: 'gunfar', boomS: 'boomfar', boomM: 'boomfar' }, ALIAS = { no: 'deny', place: 'wood', growl: 'snarl', boom: 'boomM', alarm: 'horn', cannon: 'rail', zap: 'tesla' }, WIDE = { jet: .85, dawn: .5 };
  const spot = k => { for (const f of ['sfx', 'sfx2', 'sfx3']) if (AUDIO[f]?.[k] && (pcm[f] || buf[f]) && off[f] != null) return [f, ...AUDIO[f][k], k]; };
  // Three and a half minutes of effects as the browser decodes them take 40 MB. They wait as 16-bit samples, half of that, and the takes heard lately are cut out as buffers of their own.
  const pcm = {}, cuts = new Map(); let held = 0;
  function pack(f) { const b = buf[f]; if (!b || b.numberOfChannels > 1) return; const d = b.getChannelData(0), q = new Int16Array(d.length); let top = 1; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > top) top = a; } const k = 32767 / top; for (let i = 0; i < d.length; i++) q[i] = Math.round(d[i] * k); pcm[f] = { q, k: 1 / k, rate: b.sampleRate }; K.forget(f); }
  // The buffer for a take from spot, and where in it the take begins. Two hundredths of a second are kept before it and a tenth after it.
  function take([f, a, len, k]) {
    a += off[f]; const p = pcm[f]; if (!p) return [buf[f], a]; let c = cuts.get(k); if (c) cuts.delete(k);
    else { const i = Math.max(0, Math.floor((a - .02) * p.rate)), n = Math.min(p.q.length, Math.ceil((a + len + .1) * p.rate)) - i, b = K.ac.createBuffer(1, n, p.rate), d = b.getChannelData(0); for (let j = 0; j < n; j++) d[j] = p.q[i + j] * p.k; b.take = k; c = { b, at: a - i / p.rate, n }; held += n; for (const [o, v] of cuts) { if (held < p.rate * 30) break; cuts.delete(o); held -= v.n; } }
    cuts.set(k, c); return [c.b, c.at];
  }
  // Deals the takes like cards: all of them before any comes round again, and never the same one twice running.
  function pick(n, many) { let b = bag[n]; for (let i = 0; i <= many; i++) { if (!b?.left.length) { const old = b?.now, l = Array.from({ length: many }, (_, k) => k + 1); for (let q = many - 1; q > 0; q--) { const r = Math.random() * (q + 1) | 0; [l[q], l[r]] = [l[r], l[q]]; } if (many > 1 && l[many - 1] === old) l.unshift(l.pop()); b = bag[n] = { left: l, now: old }; } const k = b.left.pop(), at = spot(n + k); if (at) { b.now = k; return at; } } }
  function drop(q) { try { q.g.gain.setTargetAtTime(0, K.ac.currentTime, .012); q.s.stop(K.ac.currentTime + .06); } catch {} live.splice(live.indexOf(q), 1); }
  function out(node, pan) { if (pan && K.ac.createStereoPanner) { const p = K.ac.createStereoPanner(); p.pan.value = clamp(pan, -.85, .85); node.connect(p); node = p; } return node; }
  // A sound that comes back again and again is soon known: each repeat within a few seconds takes a little off it, down to about half, and a pause brings it back. What is rare or important stays loud.
  function weary(n, rank, t) { if (rank > 7) return 1; const q = tired[n] ||= { k: 0, t }; q.k *= Math.exp((q.t - t) / 2.5); q.t = t; const g = 1 / (1 + .13 * q.k); q.k = Math.min(8, q.k + 1); return g; }
  function play(n, v = 1, pan = 0, speed = 1) {
    if (n === 'tap' || n === 'no') clicks++; n = ALIAS[n] || n; if (n === 'tap' && /items|strikes/.test(over)) n = 'select';
    if (!K.ac || K.muted || !(v >= .02)) return; chain(); if (WIDE[n]) return wide(n, v, pan);
    if (v < .42 && FAR[n]) { v = Math.min(1, v * 1.9); n = FAR[n]; } // a far-off fight has its own recordings
    const t = K.ac.currentTime, f = FX[n]; if (!f || t - (last[n] ?? -9) < f[2]) return;
    live = live.filter(q => q.end > t); const same = live.filter(q => q.n === n); if (same.length >= f[3]) { if (f[5] < 6) return; drop(same[0]); }
    if (live.length >= 18) { const low = live.reduce((a, b) => b.rank < a.rank ? b : a); if (low.rank >= f[5]) return; drop(low); }
    const at = pick(n, f[0]); last[n] = t; if (!at) { small[n]?.(t, v); return; }
    const s = K.ac.createBufferSource(), g = K.ac.createGain(), r = speed * (1 + rnd(-1, 1) * f[4]), len = at[2], [b, from] = take(at); s.buffer = b; s.playbackRate.value = r; g.gain.value = f[1] * v * rnd(.88, 1.06) / (1 + same.length * .22) * weary(n, f[5], t); s.connect(g);
    // Distance takes the top end off and adds echo; everything sits left or right where it happened.
    let end = g; if (v < .8 && f[5] < 8) { const lp = K.ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900 + v * v * 17000; end.connect(lp); end = lp; } end = out(end, pan); end.connect(f[5] < 5 ? soft : mix);
    if (f[6]) { const e = K.ac.createGain(); e.gain.value = f[6] * (1.5 - clamp(v)); end.connect(e); e.connect(wet); }
    s.start(t, from, len); const q = { n, s, g, rank: f[5], end: t + len / r }; live.push(q);
  }
  // Machine guns. The nearest few that are firing have a voice each, which joins burst to burst for as long as the gun shoots; the rest are in the bed.
  // SPAN is how long each take really rattles: what follows is echo, and the next burst goes over it.
  const SPAN = { gun1: .2, gun2: .2, gun3: .18, gun4: .14, gun5: .18, gunfar1: .9, gunfar2: .62, gunfar3: .6 }, voices = [];
  function voice() { const g = K.ac.createGain(), lp = K.ac.createBiquadFilter(), p = K.ac.createStereoPanner?.(), e = K.ac.createGain(), lo = K.ac.createBiquadFilter(); lp.type = 'lowpass'; lo.type = 'lowshelf'; lo.frequency.value = 220; lo.gain.value = 0; g.connect(lo); lo.connect(lp); const end = p ? (lp.connect(p), p) : lp; end.connect(soft); end.connect(e); e.connect(wet); return { g, lp, lo, p, e, id: -1, next: 0 }; }
  // list: [id, how loud 0..1, left or right, yours] of every gun firing now. The one the player mans is close by: lower, with more weight, and the others step back a little. Called about a dozen times a second in play.
  function guns(list) {
    if (!K.ac || K.muted || !spot('gun1')) return; chain(); while (voices.length < 4) voices.push(voice()); const t = K.ac.currentTime, held = new Set(voices.map(q => q.id));
    let sum = 0; for (const q of list) sum += q[1]; heat += (sum - heat) * .3;
    const mine = list.some(q => q[3]), top = list.filter(q => q[1] > .03).sort((a, b) => !!b[3] - !!a[3] || b[1] * (held.has(b[0]) ? 1.35 : 1) - a[1] * (held.has(a[0]) ? 1.35 : 1)).slice(0, 4), loud = .46 / (1 + .3 * (top.length - 1));
    for (const q of voices) if (!top.some(l => l[0] === q.id)) q.id = -1;
    for (const [id, v, pan, own] of top) {
      let q = voices.find(q => q.id === id); if (!q) { q = voices.find(q => q.id < 0); q.id = id; q.next = Math.max(q.next, t + rnd(0, .06)); }
      const far = v < .42 && !!spot('gunfar1'), k = far ? Math.min(1, v * 1.9) * .85 : v;
      q.g.gain.setTargetAtTime(own ? .62 : loud * k * (mine ? .6 : 1), t, .03); q.lo.gain.setTargetAtTime(own ? 7 : 0, t, .03); q.lp.frequency.setTargetAtTime(k < .8 ? 900 + k * k * 17000 : 18000, t, .05); q.p?.pan.setTargetAtTime(clamp(pan, -.85, .85), t, .05); q.e.gain.setTargetAtTime((far ? .5 : .14) * (1.5 - k), t, .05);
      for (let i = 0; i < 3 && q.next < t + .2; i++) { const n = far ? 'gunfar' : 'gun', at = pick(n, far ? 3 : 5); if (!at) break; const s = K.ac.createBufferSource(), g = K.ac.createGain(), r = (own ? .84 : 1) + rnd(-.07, .07), w = Math.max(t, q.next), [b, from] = take(at); s.buffer = b; s.playbackRate.value = r; g.gain.value = rnd(.82, 1.06); s.connect(g); g.connect(q.g); s.start(w, from, at[2]);
        // Now and then the gunner lets go of the trigger for a breath.
        q.next = w + (SPAN[n + bag[n].now] || .2) / r * rnd(.94, 1.08) * (own ? .72 : 1) + (!own && Math.random() < .09 ? rnd(.05, .16) : 0); }
    }
  }
  // A stereo recording with a file of its own. Late is worse than never, so it gives up after a second.
  function wide(n, v, pan) { const t0 = K.ac.currentTime, f = 'sfx-' + n; if (t0 - (last[n] ?? -9) < 1.5) return; last[n] = t0;
    K.decode(f).then(b => { if (K.ac.currentTime - t0 > 1.2) return 0; const s = K.ac.createBufferSource(), g = K.ac.createGain(); s.buffer = b; g.gain.value = WIDE[n] * v; s.connect(g); g.connect(mix); s.start(); s.onended = () => K.forget(f); }).catch(() => small[n]?.(K.ac.currentTime, v)); }
  // The crowd steps back for a moment when something big goes off.
  function duck(to, hold) { const g = soft.gain, t = K.ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, .025); g.setTargetAtTime(1, t + hold, .45); }
  // ── Looping beds. The wide ones are fetched on first use and freed after a while in silence ──
  const LAND = { few: 1, crowd: 1, swarm: 1, wind: 1, day: 1, base: 1 };
  function bed(n, v) {
    want[n] = v; if (!K.ac) return; chain(); const t = K.ac.currentTime; let l = loops[n];
    if (!l) {
      if (v < .01 || busy[n] > t) return; let b, a, len;
      if (LAND[n]) { len = AUDIO.beds?.[n]; if (!len) return; b = buf['sfx-' + n]; a = .1; if (!b) { busy[n] = t + 12; K.decode('sfx-' + n).then(() => { busy[n] = 0; bed(n, want[n]); }).catch(() => {}); return; } }
      else { const at = spot(n); if (!at) return; [b, a] = take(at); a += .02; len = at[2]; }
      const s = K.ac.createBufferSource(), g = K.ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = a; s.loopEnd = a + len; g.gain.value = 0; s.connect(g); g.connect(beds); s.start(0, a + Math.random() * len * .8); l = loops[n] = { s, g, on: t };
    }
    if (v >= .01) l.on = t; else if (LAND[n] && t - l.on > 25) { l.s.stop(); l.g.disconnect(); delete loops[n]; K.forget('sfx-' + n); return; }
    l.g.gain.setTargetAtTime(v, t, n === 'flame' || n === 'cryo' ? .09 : n === 'guns' ? .25 : LAND[n] ? .7 : .3);
  }
  // What runs on without a break has a voice that glides instead of one sound for each shot: motor and hum from oscillators, rounds and hiss from a loop. `x` 0..1 moves the pitch (spin, heat).
  // wave: [shape, slow, fast]; take: [loop, slow, fast, how loud]; hiss: [centre, how loud]; cut: lowpass slow, fast.
  const HUMS = { vulcan: { loud: .62, wave: [['sawtooth', 62, 168], ['square', 31, 84]], tone: .07, take: ['guns', 1.15, 1.9, .5], cut: [500, 5200] }, laser: { loud: .32, wave: [['sawtooth', 196, 466], ['sine', 393, 938], ['sine', 98, 117]], tone: .12, hiss: [3200, .10], cut: [900, 3800] },
    drones: { loud: .20, wave: [['sawtooth', 208, 236], ['sawtooth', 215, 247]], tone: .11, cut: [1300, 1700] }, ship: { loud: .33, wave: [['sawtooth', 55, 55], ['sawtooth', 57.3, 57.3], ['sine', 41, 41]], tone: .34, take: ['guns', 1.45, 1.45, .28], cut: [620, 620] } }, hums = {}, runs = {};
  const run = (n, v, x = 0) => { const t = K.ac?.currentTime ?? 0, r = runs[n] ||= { v: 0, x: 0, t: -9 }; r.v = Math.max(v, t - r.t < .6 ? r.v * .85 : 0); r.x = Math.max(x, t - r.t < .6 ? r.x - .06 : 0); r.t = t; hum(n, r.v, r.x); };
  function hum(n, v, x = 0) {
    if (!K.ac) return; const t = K.ac.currentTime, d = HUMS[n]; let l = hums[n]; v = K.muted ? 0 : clamp(v);
    if (!l) { if (v < .02) return; chain(); const g = K.ac.createGain(), lp = K.ac.createBiquadFilter(), tg = K.ac.createGain(); g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = d.cut[0]; tg.gain.value = d.tone; tg.connect(lp); lp.connect(g); g.connect(soft); l = hums[n] = { g, lp, v: 0, on: t, all: [], osc: [] };
      for (const [type, f] of d.wave) { const o = K.ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(tg); o.start(); l.osc.push(o); l.all.push(o); }
      const loop = (b, a, len, k, to) => { const s = K.ac.createBufferSource(), q = K.ac.createGain(); s.buffer = b; s.loop = true; if (len) { s.loopStart = a; s.loopEnd = a + len; } q.gain.value = k; s.connect(q); q.connect(to); s.start(0, a); l.all.push(s); return [s, q]; };
      const at = d.take && spot(d.take[0]); if (at) { const [b, a] = take(at); l.take = loop(b, a + .02, at[2], d.take[3], g)[0]; }
      if (d.hiss) { const bp = K.ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = .8; bp.frequency.value = d.hiss[0]; bp.connect(g); loop(K.noise, 0, 0, d.hiss[1], bp); } }
    if (v >= .02) l.on = t; else if (t - l.on > 12) { for (const s of l.all) try { s.stop(); } catch {} l.g.disconnect(); delete hums[n]; return; }
    l.g.gain.setTargetAtTime(v * d.loud * (.62 + .38 * x), t, v > l.v ? .09 : .24); l.v = v; const to = (p, a, b) => p.setTargetAtTime(a + (b - a) * x, t, .2); d.wave.forEach((w, i) => to(l.osc[i].frequency, w[1], w[2])); if (l.take) to(l.take.playbackRate, d.take[1], d.take[2]); to(l.lp.frequency, d.cut[0], d.cut[1]);
  }
  const PLACE = ['heavy', 'wood', 'wood', 'metal', 'metal', 'metal', 'heavy', 'heavy', 'heavy', 'heavy', 'metal', 'metal', 'heavy', 'heavy', 'heavy', 'heavy', 'metal', 'wire', 'heavy', 'heavy', 'metal', 'heavy', 'heavy', 'metal', 'wood', 'metal', 'metal'];
  // Every event from the simulation. t is the event number in state.blood, v its value; at has vol and pan for where it happened.
  function on(t, v, at) {
    const { vol, pan, S, playing } = at, P = (n, k = 1) => play(n, vol * k, pan), now = K.ac?.currentTime ?? 0;
    if (t === 1) { if ((S[84] & 128 || S[79]) && Math.random() < (S[79] ? .3 : .16)) P('ping'); } // some rounds come off armour
    else if (t === 2) { if (vol > .1 && now - lit > 2) P('ignite'); if (vol > .1) lit = now; fire = Math.max(fire, vol); burn = Math.min(1, burn + vol * .03); }
    else if (t === 5) {
      burn = Math.min(1, burn + vol * v * .01);
      if (v > 20) { P('huge', 1.1); if (vol > .05 && mix) duck(.18, 1.2); } else if (v > 5.6) { P('boomM', clamp(v / 8, .75, 1.1)); if (vol > .35 && mix) duck(.5, .22); }
      else if (now < blaze && spot('napalm1')) { play('napalm', Math.max(.4, vol), pan); blaze = 0; last.boomS = now + .5; } else if (now < ripple && spot('cluster1')) { play('cluster', vol, pan); ripple = 0; last.boomS = now + .25; } else P('boomS');
    } else if (t === 6) P('gas'); else if ((t === 7 || t === 10) && v === 1) { const big = t === 10; play(big ? 'rail' : 'mortar', 1.35, 0, big ? .86 : .80); play('heavy', big ? .95 : .8, 0, big ? .52 : .62); play('boomfar', big ? .8 : .6, 0, big ? .8 : .95); if (mix) duck(big ? .5 : .65, .22); } // The gun the player mans: the same shot a little lower, the blow of it, and what comes back from the woods.
    else if (t === 7) P('mortar'); else if (t === 8) P('tesla'); else if (t === 10) P('rail');
    else if (!playing) return;
    else if (t === 3) { if (!S[16]) play('horn', .8, pan * .5); } else if (t === 4) P(v === 8 ? 'fallC' : v === 9 ? 'fallS' : 'ruin', v < 8 ? 1.2 : 1); else if (t === 9) { play('ruin', 1); play('huge', 1); }
    else if (t === 11 && v === 6) return; else if (t === 11) { if (v === 4) blaze = now + 4; if (v === 2 || v === 4) play('jet'); else play('whistle', v === 3 ? 1.3 : 1, pan, v === 3 ? .72 : 1); if (v === 1) ripple = now + 3; }
    else if (t === 12) play(PLACE[v] || 'wood', 1, pan * .5); else if (t === 13) play('sell', 1, pan * .5); else if (t === 14) play(spot('perk1') ? 'perk' : 'up'); else if (t === 15) play('siren'); else if (t === 16) play('dawn');
    // Bosses are heard wherever the camera is, only softer from afar.
    else if (t > 17 && t < 29) { const big = (q, k = 1, sp = 1) => play(q, Math.max(.45, vol) * k, pan * .7, sp);
      if (t === 18) { play(v > 9 ? 'roarB' : 'roarA', .95, pan * .5); if (mix) duck(.3, 1.6); } else if (t === 19) { big('bossdie', 1.1); if (mix) duck(.22, 2.6); } else if (t === 21) play('raise', 1, pan * .5);
      else if (t === 22) big('scream'); else if (t === 23) P('spit'); else if (t === 24) P('acid'); else if (t === 25) P('climb');
      else if (t === 26) { if (!v) big('roar', 1, .82); else { big('slam', v > 1 ? 1.1 : 1, v > 1 ? .78 : 1); if (mix) duck(.45, .3); } }
      else if (t === 27) { if (!v) big('throw'); else if (v === 2) { big('slam'); P('boomM', .8); if (mix) duck(.45, .3); } }
      else if (t === 28) { if (v === 1) big('charge'); else { big('roarB', 1, .94); if (mix) duck(.35, 1.2); } } }
    else if (t === 31) P('flare'); else if (t === 34) chill = Math.max(chill, vol); else if (t === 35) P('wire'); else if (t === 36) P('rocket');
    // The second batch. Marksman: a dry crack with a long tail. Thumper: a low blow with iron in it. Gunship cannon: a deep thud from above. The ones that run on go to their voices.
    else if (t === 40) { play('gun', Math.min(1.3, vol * 1.5), pan, .58); play('rail', vol * .42, pan, 1.7); } else if (t === 41) run('vulcan', vol, clamp(v)); else if (t === 42) { play('heavy', vol, pan, .62); play('stomp', Math.min(1.4, vol * 1.8), pan, .7); }
    else if (t === 43) run('laser', vol, clamp(v)); else if (t === 44) { run('drones', vol); play('gunfar', vol * .55, pan, 1.55); } else if (t === 46) play('mortar', Math.max(.45, vol), pan * .6, .68); else if (t === 47) play('ignite', vol * .8, pan, 1.7);
    else if (t > 49 && t < 59) odd(t, v, vol, pan, at);
    else if (t === 48) { play('huge', Math.max(.45, vol * .8), pan, 1.28); play('cluster', Math.max(.5, vol), pan, .9); if (mix) duck(.3, .8); }
  }
  // ── The odd nights, the plane and its crate, and water. Made from the takes there are, slowed, filtered and laid over each other, with a little noise and a few tones ──
  let dark = false, plane = null, now57 = 0, now58 = 0;
  const splash = (v, pan, big) => { const ac = K.ac, t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), len = big ? rnd(.42, .6) : rnd(.16, .26), f = big ? rnd(1100, 1500) : rnd(1500, 2300); s.buffer = K.noise; b.type = 'bandpass'; b.Q.value = .7; b.frequency.setValueAtTime(f * 1.5, t); b.frequency.exponentialRampToValueAtTime(f * .32, t + len); g.gain.setValueAtTime(.0008, t); g.gain.linearRampToValueAtTime(v, t + (big ? .025 : .04)); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(b); b.connect(g); const end = out(g, pan); end.connect(soft); if (big) { const e = ac.createGain(); e.gain.value = .25; end.connect(e); e.connect(wet); } s.start(t, Math.random() * .3, len + .05); };
  // A big dynamo running down, or up again.
  const dynamo = (f0, f1, len, v) => { const ac = K.ac, t = ac.currentTime, g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(f0 * 7, t); lp.frequency.exponentialRampToValueAtTime(f1 * 7, t + len); g.gain.setValueAtTime(.0008, t); g.gain.linearRampToValueAtTime(v, t + .05); g.gain.setValueAtTime(v, t + len * .6); g.gain.exponentialRampToValueAtTime(.0008, t + len); lp.connect(g); g.connect(mix); for (const [type, k] of [['sawtooth', 1], ['sawtooth', 1.013], ['sine', .5]]) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0 * k, t); o.frequency.exponentialRampToValueAtTime(f1 * k, t + len); o.connect(lp); o.start(t); o.stop(t + len); } };
  // Four engines far off, over the base, and away again with the note falling. It is loudest about when the crate leaves it.
  function flyBy(secs, pan) {
    if (plane) return; const ac = K.ac, t = ac.currentTime, top = Math.max(1.2, secs * .55), end = top + 7, g = ac.createGain(), lp = ac.createBiquadFilter(), p = ac.createStereoPanner?.(), e = ac.createGain(), tones = []; g.gain.setValueAtTime(.0008, t); g.gain.exponentialRampToValueAtTime(.30, t + top); g.gain.setTargetAtTime(0, t + top + .4, 1.7); lp.type = 'lowpass'; lp.frequency.setValueAtTime(220, t); lp.frequency.exponentialRampToValueAtTime(900, t + top); lp.frequency.setTargetAtTime(240, t + top + .2, 1.2);
    for (const [type, f, k] of [['sawtooth', 82, .34], ['sawtooth', 84.1, .34], ['sawtooth', 41.3, .3], ['sine', 55, .5]]) { const o = ac.createOscillator(), q = ac.createGain(); o.type = type; q.gain.value = k; o.frequency.setValueAtTime(f * 1.05, t); o.frequency.setValueAtTime(f * 1.05, t + top - .5); o.frequency.exponentialRampToValueAtTime(f * .88, t + top + 1.4); o.connect(q); q.connect(lp); o.start(t); o.stop(t + end); tones.push(o); }
    lp.connect(g); let to = g; if (p) { p.pan.setValueAtTime(clamp(pan, -.7, .7), t); p.pan.linearRampToValueAtTime(-clamp(pan, -.7, .7), t + end); g.connect(p); to = p; } to.connect(mix); e.gain.value = .3; to.connect(e); e.connect(wet); plane = { g, tones }; tones[0].onended = () => { plane = null; };
  }
  const lay = (n, k, pan, speed, wait) => wait ? setTimeout(() => !K.muted && !quiet && play(n, k, pan, speed), wait * 1000) : play(n, k, pan, speed);
  function odd(t, v, vol, pan, at) {
    if (!K.ac || K.muted) return; chain(); const near = Math.max(.5, vol), side = pan * .7;
    // The night's own sign, after the siren has had its say.
    if (t === 50) { if (v === 3) { lay('roarB', .5, -.5, .62, 2.6); lay('moan', .8, .5, .6, 3.3); } else if (v === 4) { lay('huge', .36, .4, .6, 2.2); lay('boomfar', .8, -.5, .55, 2.9); } else if (v === 2) { lay('moan', .7, -.6, .55, 2.4); lay('moan', .5, .6, .5, 4); } else if (v === 5) { lay('ignite', .8, .2, .5, 2.4); lay('wire', .7, -.3, .5, 2.8); } else if (v === 6) { lay('napalm', .42, -.4, .55, 2.2); lay('ignite', .5, .5, .45, 2.9); } }
    else if (t === 51) { dark = true; lay('heavy', 1, 0, .6); lay('metal', .8, .15, .55, .09); dynamo(118, 24, 1.9, .18); bed('base', 0); duck(.4, 1.1); }
    else if (t === 52) { dark = false; lay('metal', .9, -.1, .7); dynamo(30, 118, 1.1, .15); lay('heavy', .8, 0, .8, .55); lay('raise', .45, 0, .8, .8); }
    else if (t === 53) flyBy(v / (at.fast || 1), side || .5);
    else if (t === 54) { lay('heavy', near * 1.1, side, .7); lay('wood', near, side, .72, .05); lay('boomfar', .5, side, .7); lay('flare', near * .7, side, 1, .35); }
    else if (t === 55) { lay('wood', .8, side, .9); lay('metal', .6, side, 1.15, .1); lay('unlock', .75, 0, 1.06); }
    else if (t === 56) { lay('fallC', near * .8, side, .78); lay('deny', .7, 0, .7, .3); }
    else if (t === 57) { if (vol < .05 || now57 > K.ac.currentTime) return; now57 = K.ac.currentTime + .13; splash(.34 * vol, pan, true); if (vol > .5) play('body', vol * .6, pan, .7); }
    else if (t === 58) { if (vol < .12 || now58 > K.ac.currentTime) return; now58 = K.ac.currentTime + .2; splash(.10 * vol, pan, false); }
  }
  // About six times a second while playing. near: how many are out there; wall 0..1 being hit near the camera, steel 0..1 how much of that is steel; zoom: camera distance.
  function mood(m) {
    if (!K.ac) return; quiet = false; close = clamp((100 - m.zoom) / 55); const n = clamp(Math.sqrt((m.near || 0) / 2600)), far = 1 - close, st = clamp(m.steel || 0), kills = m.S?.[14] || 0;
    // Three crowds, handed over by size. Close in you hear throats and shuffling, far out one roar.
    bed('few', ease(n, .01, .12) * (1 - ease(n, .3, .6)) * .5); bed('crowd', ease(n, .12, .42) * (1 - .45 * ease(n, .6, 1)) * (.24 + .2 * close)); bed('swarm', ease(n, .4, .95) * (.26 + .14 * far));
    { const t = K.ac.currentTime, busy = clamp(heat / 7 + live.length / 30) * n; thick += (busy - thick) * .25; if (low && Math.abs(thick - eased) > .03) { eased = thick; low.gain.setTargetAtTime(-7 * thick, t, .4); beds.mid.gain.setTargetAtTime(-5 * thick, t, .4); } }
    const sky = m.S?.[137] || 0; dark = !!m.night && sky === 1 && m.S[138] > .5; const grip = m.night ? m.S?.[138] || 0 : 0; // ash wind and frost blow harder, a fog swallows the wind
    bed('wind', m.night ? (.4 - n * .2) * (sky === 6 ? 1 + .9 * grip : sky === 5 ? 1.35 : sky === 2 ? .55 : 1) : .18); bed('day', m.night ? 0 : .42); bed('base', dark ? 0 : close * (m.night ? .3 * (1 - n) : .5));
    bed('hitC', m.wall * (1 - st) * .36); bed('hitS', m.wall * st * .32); bed('flame', Math.min(.32, fire * .32)); bed('fire', Math.min(.22, burn * .25) * (.4 + .6 * close)); bed('guns', ease(heat, 1.8, 7) * .2);
    { const t = K.ac.currentTime, up = m.S?.[131] || 0; for (const n of ['vulcan', 'laser', 'drones']) { const r = runs[n]; if (r && hums[n]) { if (t - r.t > .5) hum(n, 0, n === 'vulcan' ? Math.max(0, r.x -= .18) : r.x); } } if (up > 0 || hums.ship) hum('ship', up > 0 ? Math.min(1, up / 2) * (.5 + .5 * close) : 0); }
    bed('cryo', Math.min(.34, chill * .34)); fire *= .72; chill *= .7; burn *= .965; heat *= .9;
    if (n > .03 && Math.random() < .05 + n * .2) { const q = Math.random(); play(q < .5 - m.wall * .25 ? 'moan' : q < .88 ? 'snarl' : 'shriek', (.3 + .6 * close) * rnd(.6, 1.1), rnd(-.8, .8)); }
    if (m.brutes && n > .05) { if (Math.random() < .02) play('roar', .45 + .5 * close, rnd(-.7, .7)); if (close > .25 && Math.random() < .1) play('stomp', close * rnd(.4, .9), rnd(-.7, .7)); }
    if (kills > seen && close > .3 && Math.random() < .2 + (kills - seen) * .05) play('body', close * rnd(.4, .9), rnd(-.6, .6)); seen = kills;
  }
  function hush() { if (!K.ac || quiet) return; quiet = true; if (plane) { plane.g.gain.cancelScheduledValues(0); plane.g.gain.setTargetAtTime(0, K.ac.currentTime, .3); } for (const n in hums) hum(n, 0); fire = burn = heat = chill = 0; for (const n in loops) if (n !== 'wind' && n !== 'day') bed(n, 0); for (const n in want) if (n !== 'wind' && n !== 'day') want[n] = 0; }
  function scene(n) { if (n === 'title') { bed('day', 0); bed('wind', .28); } else if (K.ac) K.decode('sfx-jet').catch(() => {}); }
  function ready() { pack('sfx'); chain(); bed('wind', .28); const more = f => K.decode(f).then(b => { K.mark(f, b); pack(f); }).catch(() => {}); more('sfx2').then(() => more('sfx3')); }
  // Buttons the game has no sound for (menus, the upgrade sheet) open with a soft latch.
  document.addEventListener('click', e => { const b = e.target.closest?.('button'); over = b?.closest('#items, #strikes')?.id || ''; if (!b || b.closest('#ups')) return; const was = clicks; setTimeout(() => { if (clicks === was) play('open', .8); }, 0); }, true);
  return { play, on, guns, mood, scene, hush, ready, get state() { return { packed: Object.keys(pcm), cuts: cuts.size, live: live.length, thick: +thick.toFixed(2), dark, plane: !!plane, hums: Object.fromEntries(Object.entries(hums).map(([k, l]) => [k, +l.g.gain.value.toFixed(3)])), heat: +heat.toFixed(2), loops: Object.fromEntries(Object.entries(loops).map(([k, l]) => [k, +l.g.gain.value.toFixed(2)])) }; } };
}
