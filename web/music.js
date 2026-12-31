// Music: which piece plays when, looping without a seam, and crossfades.
function Music(K) {
  const { bus, buf, off, decode } = K;
  let music = {}, want = null;
  async function tune(n, fade = 1.6) {
    want = n; if (!K.ac) return; const t = K.ac.currentTime; for (const k in music) if (k !== n) { const m = music[k]; delete music[k]; m.g.gain.cancelScheduledValues(t); m.g.gain.setTargetAtTime(0, t, fade / 3); m.s.stop(t + fade * 2); }
    if (!n || music[n]) return; let b; try { b = await decode(n); } catch { return; } if (want !== n || music[n]) return;
    const s = K.ac.createBufferSource(), g = K.ac.createGain(), [a, z] = AUDIO.music[n], now = K.ac.currentTime; s.buffer = b; s.loop = true; s.loopStart = a + .06; s.loopEnd = z + .06; g.gain.value = 0; g.gain.setTargetAtTime(n === 'day' ? .62 : .8, now, n === 'day' ? 1.2 : .25); s.connect(g); g.connect(bus.music); s.start(); music[n] = { s, g };
    if (n === 'day') setTimeout(() => decode('night').catch(() => {}), 2500);
  }
  // Events that change the score. finish: 1 won, 0 lost.
  function on(t, v, at) { if (!at.playing) return; if (t === 9) tune(null, 1); else if (t === 15) tune(v >= 8 ? 'siege' : 'night', 1.2); else if (t === 16) tune('day', 4); }
  function mood(m) {}
  function scene(n) { tune(n === 'siege' ? 'siege' : n === 'lost' ? null : 'day', n === 'lost' || n === 'won' ? 2.5 : 1.6); } // title, campaign, siege, won, lost
  return { on, mood, scene, start() { tune(want || 'day'); }, get state() { return { want, playing: Object.keys(music) }; } };
}
