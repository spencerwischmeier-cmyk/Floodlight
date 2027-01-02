// Takes, aims, leaves, sells and raises guns at random, with wild numbers too, on every map, in every condition and in a siege: node tools/man_fuzz.mjs [minutes of play a run]
// A trap in the rules would end the run; it also checks that the numbers for the page always make sense.
import { open } from './sim.mjs';
const MIN = +(process.argv[2] || 4); let bad = 0, took = 0, ends = [0, 0, 0, 0];
for (const [mode, map, day] of [[1, 0, 7], [0, 0, 3], [0, 1, 5], [0, 2, 6], [0, 0, 8], [0, 1, 9], [0, 2, 10], [0, 0, 11]]) {
  const g = open(20000); g.e.fl_setup(g.h, 1, 0, 0xffffff); g.e.fl_place(g.h, map, 0); g.e.fl_new(g.h, mode, 100 + day); let r = day * 77 + 1; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
  if (!mode) { const [n, d] = g.pack(10); d[1] = day; d[2] = 90000; d[3] = 9000; const p = g.e.blood_alloc(n * 4, 16) >>> 0; new Float32Array(g.e.memory.buffer, p, n).set(d.subarray(0, n)); g.e.fl_load(g.h, p, n);
    for (let i = 0; i < 90; i++) { const a = rnd() * 6.283, q = 12 + rnd() * 14; g.cmd(0, [10, 13, 15, 2, 6, 10][i % 6], 128 + Math.cos(a) * q, 128 + Math.sin(a) * q); } }
  let was = 0, fights = 0;
  for (let t = 0; t < MIN * 1800; t += 3) { let S = g.pack(7)[1]; if (S[15] === 1) break; if (!S[9]) g.cmd(4); if (S[78]) g.cmd(8, t % 3);
    const [n, d] = g.pack(5); if (!S[160] && rnd() < .2) { const i = (rnd() * n | 0) * 8, ask = g.cmd(11, 2, d[i], d[i + 1]), c = g.cmd(11, 1, d[i], d[i + 1]); if (ask !== c || (c === 0) !== [10, 13, 15].includes(d[i + 2]) && c !== 3 && c !== 1) { bad++; console.log('FAIL answer', ask, c, d[i + 2]); } if (!c) took++; }
    const x = rnd() < .03 ? [NaN, Infinity, -1e9, 1e30][rnd() * 4 | 0] : rnd() * 256, z = rnd() * 256; g.cmd(12, rnd() < .85 ? 1 : 0, x, z);
    if (rnd() < .002) g.cmd(11, 0); if (S[160] && rnd() < .002) g.cmd(1, 0, S[162], S[163]); if (S[160] && rnd() < .01) g.cmd(7, 0, S[162], S[163]); if (rnd() < .01) g.cmd(2, rnd() * 7 | 0, rnd() * 256, rnd() * 256, 1, 0);
    g.e.fl_step(g.h, 3); S = g.pack(7)[1]; if (was && !S[160]) ends[S[170]]++; was = S[160]; if (S[160]) { fights++; const l = Math.hypot(S[171] - S[162], S[172] - S[163]); if (!(l <= S[166] + .1 && l >= S[167] - .1 && S[165] >= 0 && S[165] <= 1 && S[169] >= 0 && S[169] <= 1.001) || S.subarray(160, 180).some(v => !isFinite(v)) || ![10, 13, 15].includes(S[161])) { bad++; if (bad < 9) console.log('FAIL numbers', [...S.subarray(160, 180)]); } } }
  const S = g.pack(7)[1]; console.log(mode ? 'siege' : 'nights', 'map', map, 'from', day, 'to', S[8], 'condition', S[137], 'killed', S[14], 'manned', (fights / 10).toFixed(0) + ' s');
}
console.log(`${took} guns taken; left ${ends[1]}, gone ${ends[2]}, dawn or over ${ends[3]}`); console.log(bad ? `FAILED ${bad}` : 'all good'); process.exit(bad ? 1 : 0);
