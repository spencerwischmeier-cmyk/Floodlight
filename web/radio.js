// The radio: who speaks, when, and over what.
function Radio(K) {
  const { bus, buf, off, decode } = K;
  let talking = null, queue = null, said = {}, raid = -99, hqWarned = 1, powerWarned = false;
  function say(n, rank = 1, wait = 0, delay = 0) {
    if (!K.ac || K.muted) return; if (delay) { setTimeout(() => say(n, rank, wait), delay * 1000); return; } if (!buf.voice || off.voice == null) return; const t = K.ac.currentTime; if (t - (said[n] ?? -999) < wait) return;
    if (talking && t < talking.end) { if (rank < 3 || talking.rank >= 3) { if (rank > 1) queue = { n, rank, by: t + 7 }; return; } try { talking.s.stop(); } catch {} }
    const [at, len] = AUDIO.voice[n], s = K.ac.createBufferSource(); s.buffer = buf.voice; s.connect(bus.radio); s.start(t, off.voice + at, len); said[n] = t; const me = talking = { s, rank, end: t + len };
    bus.musicDuck.gain.setTargetAtTime(.38, t, .06); bus.effectsDuck.gain.setTargetAtTime(.6, t, .06); s.onended = () => { if (talking !== me) return; talking = null; const q = queue; queue = null; if (q && K.ac.currentTime < q.by) return say(q.n, q.rank); const e = K.ac.currentTime; bus.musicDuck.gain.setTargetAtTime(1, e, .35); bus.effectsDuck.gain.setTargetAtTime(1, e, .25); };
  }
  function on(t, v, at) {
    const { S, playing } = at, now = K.ac ? K.ac.currentTime : 0; if (!playing) return;
    if (t === 3) { if (!S[16] && now - raid > 7) { say('c' + v, 1, 24, .35); raid = now; } } else if (t === 4) { if (v === 8 || v === 9) say('breach', 2, S[16] ? 40 : 22, .3); }
    else if (t === 11) say(['mortar', 'cluster', 'jets', 'hellfire'][v], v > 1 ? 2 : 1, [26, 20, 14, 0][v]); else if (t === 15) say(v >= 5 ? 'thousands' : 'lights', 2, 0, 1.6);
    else if (t === 16) { if (S[8] !== 11 || S[15] !== 2) say(S[8] === 10 ? 'bigone' : S[8] % 2 ? 'morning' : 'sunsup', 2, 0, 1.4); }
  }
  // S is the stats pack: 5 power used, 4 power made, 8 day, 9 night?, 16 siege?, 20 HQ health 0..1.
  function mood({ S }) {
    if (S[20] > .95) hqWarned = 1; else if (S[20] < hqWarned - .2) { hqWarned = S[20]; say('hq', 3, 12); }
    const low = S[5] > S[4]; if (low && !powerWarned) say('power', 2, 45, .5); powerWarned = low;
  }
  function scene(n) { if (n === 'title') { if (talking) { try { talking.s.stop(); } catch {} } } queue = null; if (n === 'siege') say('siege', 2, 0, 1.4); else if (n === 'intro' || n === 'resume') say(n === 'resume' ? 'morning' : 'intro', 2, 0, 1.2); else if (n === 'won' || n === 'lost') say(n, 3, 0, n === 'won' ? 1.2 : .7); }
  return { say, on, mood, scene, hush() { queue = null; }, get talking() { return !!talking; }, get state() { return { talking: !!talking, said: Object.keys(said) }; } };
}
