// Nobody at a gun: does the same seed still play out exactly as it did? node tools/man_same.mjs old/web new/web [ticks]
// Every draw buffer of both builds is compared on all three maps, in ten nights and in a siege, with a base, gun levels, strikes and a save.
// OTHER=1 gives the second build another seed, to see that the check can fail.
import fs from 'fs'; import { createHash } from 'crypto';
const T = +(process.argv[4] || 5400), CAP = 26000, load = d => new WebAssembly.Module(Buffer.from(fs.readFileSync(d + '/sim.js', 'utf8').match(/SIM_WASM="([^"]+)"/)[1], 'base64'));
const [a, b] = process.argv.slice(2, 4).map(load), LEN = 200000;
function open(m, map, rules, mode, seed) {
  const e = new WebAssembly.Instance(m, {}).exports; e.__wasm_call_ctors?.(); const h = e.fl_open(CAP), vp = e.blood_alloc(68, 16) >>> 0, op = e.blood_alloc(LEN * 4, 16) >>> 0; e.fl_setup(h, 1, 0, 0xffffff); e.fl_place(h, map, rules); e.fl_new(h, mode, seed);
  const g = { e, h, pack(w) { const v = new Float32Array(e.memory.buffer, vp, 17); v.fill(0); for (let i = 0; i < 4; i++) v[i * 4 + 3] = 1; const n = e.fl_pack(h, w, vp, 17, op, LEN); return [n, new Float32Array(e.memory.buffer, op, LEN)]; }, cmd: (o, k = 0, x = 0, z = 0, dx = 0, dz = 0) => e.fl_cmd(h, o, k, x, z, dx, dz), rich(day) { const [n, d] = g.pack(10), s = Float32Array.from(d.subarray(0, n)); s[1] = day; s[2] = 90000; s[3] = 9000; s[4] = 0; const p = e.blood_alloc(n * 4, 16) >>> 0; new Float32Array(e.memory.buffer, p, n).set(s); return e.fl_load(h, p, n); } };
  return g;
}
const WIDE = { 0: 6, 1: 6, 2: 6, 3: 8, 4: 6, 5: 8, 6: 6, 8: 4, 9: 4, 11: 7, 14: 4, 15: 1, 16: 5, 17: 6, 19: 1 };
function sum(g) { const h = createHash('sha256'); for (const w of [0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 13, 14, 15, 16, 17, 18, 19]) { const [n, d] = g.pack(w), m = Math.min(LEN, n * (WIDE[w] || 1)); h.update(`${w}:${n}`).update(Buffer.from(d.buffer, d.byteOffset, m * 4)); } const d = g.pack(7)[1]; h.update(Buffer.from(d.buffer, d.byteOffset, 640)); return h.digest('hex'); }
function base(g, day) { g.rich(day); for (let i = 0; i < 6.2; i += .35) { const x = 128 + Math.cos(i) * 24, z = 128 + Math.sin(i) * 24; g.cmd(0, [10, 13, 10, 14, 15, 11][Math.floor(i * 3) % 6], x, z); g.cmd(7, 0, x, z); g.cmd(0, 2, 128 + Math.cos(i) * 15, 128 + Math.sin(i) * 15); } for (let i = 0; i < 6.2; i += .8) g.cmd(0, 6, 128 + Math.cos(i) * 10, 128 + Math.sin(i) * 10); }
let bad = 0;
for (const [mode, map, rules, seed, day] of [[0, 0, 0, 11, 1], [0, 0, 0, 16, 5], [0, 1, 0, 12, 6], [0, 2, 0, 13, 8], [0, 1, 5, 14, 4], [1, 0, 0, 15, 1]]) {
  const g = [open(a, map, rules, mode, seed), open(b, map, rules, mode, seed + (process.env.OTHER ? 1 : 0))]; if (!mode) for (const q of g) base(q, day); let off = -1, t = 0, top = 0;
  for (; t < T && off < 0; t += 30) { for (const q of g) { const s = q.pack(7)[1], al = s[52]; if (!s[9] && !mode) q.cmd(4); if (t % 300 === 0) q.cmd(2, t / 300 % 4, 128 + Math.cos(al) * 50, 128 + Math.sin(al) * 50, 1, 0); if (s[78]) q.cmd(8, 0); q.e.fl_step(q.h, 30); } top = Math.max(top, g[1].pack(7)[1][11]); if (sum(g[0]) !== sum(g[1])) off = t; }
  const s = g[1].pack(7)[1]; console.log(off < 0 ? 'ok  ' : 'FAIL', mode ? 'siege' : 'nights', mode ? '' : `from ${day}`, 'map', map, 'rules', rules, off < 0 ? `same for ${t} steps, night ${s[8]}, ${s[14]} killed, at most ${top} on the field` : `apart from step ${off}`); if (off >= 0) bad++;
}
console.log(bad ? `FAILED ${bad}` : 'all good'); process.exit(bad ? 1 : 0);
