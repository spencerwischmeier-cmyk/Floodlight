// The sky over the post: which weather a day and its night bring, where the sun and moon stand, and the numbers every shader lights with.
// The day number decides, so a night always looks the same when it is played again. Siege mode drifts from one weather to the next.
const Weather = (() => {
  // sun: direct light. top, low: light from above and from below. air: colour of far haze. mist: ground fog. haze: thickness of the air.
  // Grade: cold and warm tint dark and bright parts, con is contrast, sat colour strength, exp exposure.
  const N = {
    clear:  { sun: [.33,.46,.72], top: [.044,.064,.112], low: [.027,.032,.045], air: [.0105,.0195,.0340], mist: .27, haze: .0011,   cold: [.80,.98,1.18], warm: [1.06,1.0,.90], con: .60, sat: 1.06, exp: 1.62, el: 33, az: 198 },
    harvest:{ sun: [1.12,.66,.32], top: [.042,.070,.112], low: [.042,.040,.044], air: [.0240,.0225,.0240], mist: .30, haze: .0010, cold: [.84,.97,1.14], warm: [1.08,.99,.86], con: .60, sat: 1.06, exp: 1.64, el: 22, az: 205 },
    fog:    { sun: [.19,.25,.34], top: [.062,.078,.102], low: [.040,.046,.056], air: [.0220,.0350,.0480], mist: .70, haze: .0017, cold: [.88,1.0,1.08], warm: [1.05,1.0,.91], con: .50, sat: .92, exp: 1.64, el: 36, az: 160 },
    rain:   { sun: [.24,.37,.60], top: [.058,.090,.144], low: [.030,.041,.060], air: [.0095,.0210,.0370], mist: .27, haze: .0014, wet: 1, rain: .55, cold: [.76,.99,1.18], warm: [1.07,1.0,.88], con: .62, sat: .98, exp: 1.58, el: 35, az: 190 },
    storm:  { sun: [.21,.29,.45], top: [.068,.092,.132], low: [.038,.047,.060], air: [.0110,.0190,.0285], mist: .10, haze: .0014, wet: 1, rain: 1, bolt: 1, cold: [.78,1.0,1.14], warm: [1.07,1.0,.87], con: .60, sat: .98, exp: 1.68, el: 33, az: 172 },
    snow:   { sun: [.24,.32,.46], top: [.060,.078,.114], low: [.044,.053,.070], air: [.0250,.0320,.0440], mist: .12, haze: .0011, snow: 1, cover: 1, cold: [.84,.98,1.14], warm: [1.02,1.0,.98], con: .52, sat: .96, exp: 1.42, el: 33, az: 156 },
    blood:  { sun: [.78,.105,.060], top: [.040,.034,.048], low: [.028,.024,.034], air: [.0270,.0052,.0058], mist: .30, haze: .0004, ash: 1, cold: [1.0,.94,1.02], warm: [1.07,.99,.90], con: .66, sat: .98, exp: 1.62, el: 30, az: 190 }
  }, D = {
    clear:  { sun: [2.02,1.70,1.36], top: [.180,.265,.440], low: [.125,.108,.088], air: [.200,.225,.270], mist: .02, haze: .0004, cold: [.88,.98,1.12], warm: [1.03,1.0,.95], con: .72, sat: 1.04, exp: 1.04, el: 50 },
    golden: { sun: [2.06,1.66,1.24], top: [.220,.285,.420], low: [.140,.122,.100], air: [.250,.225,.205], mist: .06, haze: .0006, cold: [.90,.97,1.09], warm: [1.05,1.0,.91], con: .72, sat: .98, exp: 1.04, el: 44 },
    hazy:   { sun: [1.75,1.45,1.12],  top: [.270,.300,.350], low: [.165,.145,.125], air: [.280,.270,.255], mist: .14, haze: .0010, cold: [.92,.98,1.07], warm: [1.04,1.0,.93], con: .66, sat: 1.0, exp: 1.02, el: 44 },
    grey:   { sun: [1.80,1.60,1.32], top: [.215,.295,.420], low: [.150,.142,.132], air: [.225,.245,.270], mist: .10, haze: .0009, wet: .55, cold: [.88,.99,1.10], warm: [1.04,1.0,.92], con: .72, sat: .94, exp: 1.02, el: 55 },
    drizzle:{ sun: [1.25,1.20,1.10],  top: [.235,.305,.410], low: [.155,.160,.170], air: [.180,.205,.235], mist: .16, haze: .0013, wet: 1, rain: .35, cold: [.86,1.0,1.10], warm: [1.03,1.0,.94], con: .74, sat: .92, exp: 1.04, el: 55 },
    white:  { sun: [1.05,1.02,1.0],  top: [.330,.400,.520], low: [.260,.275,.300], air: [.330,.360,.410], mist: .08, haze: .0010, snow: .4, cover: .86, cold: [.94,.99,1.07], warm: [1.02,1.0,.97], con: .54, sat: .96, exp: .92, el: 40 },
    dust:   { sun: [1.80,1.16,.70],  top: [.270,.250,.285], low: [.170,.130,.105], air: [.290,.215,.165], mist: .22, haze: .0014, cold: [.94,.96,1.04], warm: [1.08,.99,.84], con: .70, sat: .90, exp: 1.02, el: 32 }
  };
  // Night by night: the day that leads into it, then the night.
  const PLAN = [['golden','clear'],['hazy','fog'],['grey','rain'],['clear','harvest'],['drizzle','storm'],['white','snow'],['hazy','clear'],['grey','fog'],['drizzle','storm'],['dust','blood']], MORE = [['clear','clear'],['drizzle','storm'],['white','snow'],['hazy','fog'],['golden','harvest'],['grey','rain'],['dust','blood']], SIEGE = ['clear','rain','storm','fog','harvest','snow','blood'];
  for (const k in N) for (let i = 0; i < 3; i++) { N[k].sun[i] *= 1.62; N[k].top[i] *= 1.06; N[k].low[i] *= 1.0; } // The horde must read against the ground outside the lamps too.
  const hash = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); }, mix = (a, b, k) => a + (b - a) * k, step = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const pair = d => PLAN[d - 1] || MORE[(d * 5 + Math.floor(hash(d) * 3)) % MORE.length];
  const V3 = ['sun','top','low','air','cold','warm'], V1 = ['mist','haze','wet','rain','snow','cover','bolt','ash','con','sat','exp'];
  const blank = () => { const o = {}; for (const k of V3) o[k] = [0,0,0]; for (const k of V1) o[k] = 0; return o; };
  const blend = (o, a, b, k) => { for (const c of V3) for (let i = 0; i < 3; i++) o[c][i] = mix(a[c][i], b[c][i], k); for (const c of V1) o[c] = mix(a[c] || 0, b[c] || 0, k); return o; };
  // One sky per game page; it outlives a rebuilt renderer.
  const w = blank(), n = blank(), d = blank(), dir = [-.555,.62,.555]; let cover = -1, wet = -1, next = 6, bolt = 9, seed = 1, force = null, calm = false; try { calm = matchMedia('(prefers-reduced-motion:reduce)').matches; } catch {}
  Object.assign(w, blend(blank(), D.clear, D.clear, 0)); w.dir = dir; w.flash = 0; w.strike = null; w.name = '';
  const aim = (az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180, c = Math.cos(e); dir[0] = Math.cos(a) * c; dir[1] = Math.sin(e); dir[2] = Math.sin(a) * c; };
  function tick(F) {
    const S = F.S || [], day = F.day, num = Math.max(1, S[8] || 1), dt = F.dt || 0; let a, b, moon, sunny;
    if (force) { moon = N[force[1]]; sunny = D[force[0]]; blend(n, moon, moon, 0); w.name = force[1]; }
    else if (!F.playing) { moon = N.storm; sunny = D.golden; blend(n, moon, moon, 0); w.name = 'storm'; }
    else if (S[16]) { const t = (S[17] || 0) / 80, i = Math.floor(t); a = N[SIEGE[i % 7]]; b = N[SIEGE[(i + 1) % 7]]; const k = step(.7, 1, t - i); blend(n, a, b, k); moon = k > .5 ? b : a; sunny = D.clear; w.name = SIEGE[(i + (k > .5)) % 7]; }
    else { const p = pair(num); moon = N[p[1]]; sunny = D[p[0]]; blend(n, moon, moon, 0); w.name = p[1]; }
    // The sun climbs, crosses and sinks with the day's clock; near the ground its light turns gold and thin.
    const len = num === 1 ? 90 : 60, sec = S[10] || 0, night = S[9] || S[16], ph = night ? (day > .5 && !S[9] ? .3 : 1) : Math.min(1, sec / len), rise = night ? 1 : step(-2, 6.5, sec), set = night ? 1 : step(len - 15, len, sec), el = 23 + (sunny.el - 9 - 23) * Math.min(rise, 1 - set * .94), gold = Math.max(1 - rise, set);
    blend(d, sunny, sunny, 0); const noon = 1 - gold; for (let i = 0; i < 3; i++) { d.sun[i] *= 1.22 + .20 * noon; d.top[i] *= 1.78 + .08 * noon; d.low[i] *= 1.95 + .05 * noon; } d.exp *= 1.60 + .06 * noon; d.con -= .16 + .06 * noon; d.haze *= .7; const thick = sunny.sun[0] > 1 ? 1 : .35; d.sun[0] *= mix(1, 1.12, gold * thick); d.sun[1] *= mix(1, .89, gold * thick); d.sun[2] *= mix(1, .67, gold * thick); d.top[0] *= mix(1, 1.0, gold); d.top[1] *= mix(1, .97, gold); d.top[2] *= mix(1, 1.08, gold); d.mist += gold * .09 * (ph < .5); d.air[1] *= 1 - gold * .16; d.air[2] *= 1 - gold * .28;
    blend(w, n, d, step(.2, 1, day)); // The pale light of day goes first, or dusk turns to grey milk.
    // Between the two the sun is gone and the moon not yet up: only a blue sky over a last ember of red. That is also when the light changes sides unseen.
    const sun = step(.46, .84, day), mn = step(.45, .27, day), dusk = 4 * day * (1 - day); for (let i = 0; i < 3; i++) w.sun[i] = d.sun[i] * sun + n.sun[i] * mn; w.top[0] += dusk * .034; w.top[1] += dusk * .076; w.top[2] += dusk * .126; w.low[0] += dusk * .034; w.low[1] += dusk * .032; w.low[2] += dusk * .034; w.air[0] += dusk * .010; w.air[1] += dusk * .011; w.air[2] += dusk * .016;
    if (day > .455) aim(136 + 84 * ph, el); else aim(moon.az, moon.el);
    // Snow lies and rain soaks in over time.
    if (cover < 0 || dt > 4) { cover = w.cover * (S[9] ? .6 : 1); wet = w.wet; } cover += Math.max(-dt * .025, Math.min(dt * .02, w.cover - cover)); wet += Math.max(-dt * .03, Math.min(dt * .14, w.wet - wet)); w.lying = cover; w.soaked = wet;
    // Lightning: a double beat, then dark for a while. One in two is seen to strike, far out.
    w.flash = 0; w.strike = null; if (w.bolt > .5 && dt) { bolt += dt; if (bolt > next) { bolt = 0; seed++; next = 5 + hash(seed) * 11; const g = hash(seed + .5) * 6.283, r = 92 + hash(seed + .9) * 26; w.at = [128 + Math.cos(g) * r, 128 + Math.sin(g) * r]; w.hit = hash(seed + .2) < .6; } }
    if (w.bolt > .5 && bolt < 1) { const t = bolt; w.flash = (Math.exp(-t * 16) * .75 + (t > .13 ? Math.exp(-(t - .13) * 7) : 0)) * (calm ? .22 : 1); if (w.hit && t < .32) w.strike = [w.at[0], w.at[1], seed, t]; const f = w.flash; w.sun[0] += f * 2.2; w.sun[1] += f * 2.6; w.sun[2] += f * 3.5; w.top[0] += f * .13; w.top[1] += f * .16; w.top[2] += f * .23; w.air[0] += f * .03; w.air[1] += f * .04; w.air[2] += f * .06; }
    return w;
  }
  return { now: w, tick, reset() { cover = wet = -1; bolt = 3; next = 6; }, force(v) { force = v ? (Array.isArray(v) ? v : [v in D ? v : 'clear', v in N ? v : 'clear']) : null; cover = wet = -1; }, night: x => pair(x)[1], hash };
})();
