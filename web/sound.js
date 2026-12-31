// Music, effects and the radio operator. Recordings were made in ElevenLabs and baked by audio/bake.py;
// a few small interface sounds are synthesised, and stand in for anything that has not loaded yet.
// Nothing plays until the first tap, key or button, which is when browsers allow it.
const Sound = (() => {
  let ac, out; const bus = {}, buf = {}, off = {}, bytes = {};
  const vol = { music: .7, effects: .7, radio: 1 }; try { Object.assign(vol, JSON.parse(localStorage.getItem('floodlight-volume') || '{}')); } catch {}
  const grab = n => bytes[n] ||= fetch(`audio/${n}.mp3`).then(r => { if (!r.ok) throw new Error(n + ' ' + r.status); return r.arrayBuffer(); }).catch(e => { delete bytes[n]; throw e; });
  const decode = async n => { if (buf[n]) return buf[n]; const b = await grab(n); if (buf[n]) return buf[n]; const d = await new Promise((ok, no) => ac.decodeAudioData(b.slice(0), ok, no)); delete bytes[n]; return buf[n] = d; };
  // Frees a decoded file that is no longer needed. Decoded music is large on a phone.
  const forget = n => { delete buf[n]; };
  // The first click in a sprite marks its true start, whatever padding this browser's decoder added.
  const mark = (n, b) => { const d = b.getChannelData(0), m = Math.min(d.length, b.sampleRate * .3 | 0); let k = 0; for (let i = 0; i < m; i++) if (Math.abs(d[i]) > Math.abs(d[k])) k = i; off[n] = k / b.sampleRate; };
  ['sfx', 'voice', 'title'].forEach(n => grab(n).catch(() => {}));

  const K = { bus, buf, off, vol, decode, forget, mark, ac: null, noise: null, muted: false }, sfx = Sfx(K), music = Music(K), radio = Radio(K);

  function start() {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); ac.resume?.().catch?.(() => {});
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .18; out = ac.createGain(); out.gain.value = K.muted ? 0 : 1; out.connect(comp); comp.connect(ac.destination);
    for (const k of ['music', 'effects', 'radio']) { bus[k] = ac.createGain(); bus[k].gain.value = vol[k]; bus[k + 'Duck'] = ac.createGain(); bus[k].connect(bus[k + 'Duck']); bus[k + 'Duck'].connect(out); }
    K.ac = ac; K.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = K.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    decode('sfx').then(b => { mark('sfx', b); sfx.ready(); }).catch(() => {}); decode('voice').then(b => mark('voice', b)).catch(() => {});
    music.start();
  }
  const all = (f, ...a) => { for (const p of [sfx, music, radio]) p[f]?.(...a); };
  return { start, vol, play: sfx.play, say: radio.say,
    on(t, v, at) { all('on', t, v, at); },       // an event from the simulation
    mood(m) { all('mood', m); },                 // how things stand, about six times a second
    scene(n) { all('scene', n); if (n === 'won') sfx.play('dawn'); if (n === 'lost') sfx.play('lose'); }, // title, intro, resume, siege, won, lost
    hush() { all('hush'); },
    dim(d) { if (ac && !radio.talking) bus.musicDuck.gain.setTargetAtTime(d ? .45 : 1, ac.currentTime, .2); },
    level(k) { const s = [0, .35, .7, 1], i = s.findIndex(q => q >= vol[k] - .01); vol[k] = s[(i + 1) % 4]; if (bus[k]) bus[k].gain.setTargetAtTime(vol[k], ac.currentTime, .03); try { localStorage.setItem('floodlight-volume', JSON.stringify(vol)); } catch {} return vol[k]; },
    sleep(v) { if (ac) v ? ac.suspend().catch(() => {}) : ac.resume().catch(() => {}); },
    get state() { return { ctx: ac?.state, buf: Object.keys(buf), off, ...sfx.state, ...music.state, ...radio.state }; } };
})();
