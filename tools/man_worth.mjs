// What is a manned gun worth? In the siege, one gun of a kind stays and fights for a while, alone and then with a plain-minded gunner: node tools/man_worth.mjs [seconds] [start at second]
// The gunner goes for the thickest crowd in reach, turns no faster than a thumb (80 degrees a second) and looks anew every second and a half. LV=0 to 2 is the gun's level.
import { open } from './sim.mjs';
const LOOK = +(process.env.LOOK || 45);
const SECS = +(process.argv[2] || 50), AT = +(process.argv[3] || 40), LV = +(process.env.LV ?? 2), NAME = { 10: 'Gun nest', 13: 'Mortar pit', 15: 'Rail cannon' }, TOLL = { 10: 144, 13: 146, 15: 148 };
function fight(k, n, mode, seed) {
  const g = open(26000); g.e.fl_new(g.h, 1, seed); for (let i = 0; i < AT * 2; i++) { g.e.fl_step(g.h, 15); if (g.pack(7)[1][78]) g.cmd(8, 0); }
  const list = () => { const [m, d] = g.pack(5), r = []; for (let i = 0; i < m; i++) if (d[i * 8 + 2] === k) r.push([d[i * 8], d[i * 8 + 1]]); return r; };
  const all = list(); if (n >= all.length) return null; const [x, z] = all[n]; for (const [a, b] of all) if (a !== x || b !== z) g.cmd(1, 0, a, b);
  for (let i = 0; i < LV; i++) g.cmd(7, 0, x, z); if (mode && g.cmd(11, 1, x, z)) return null;
  const S0 = g.pack(7)[1].slice(), far = mode ? S0[166] : 0, near = mode ? S0[167] : 0; let shots = 0, yaw = S0[164], d = far * .7, gx = 0, gz = 0;
  for (let t = 0; t < SECS * 30; t++) {
    if (mode) { const S = g.pack(7)[1]; if (!S[160]) return null;
      if (t % LOOK === 0) { const m = g.pack(13)[1]; let best = 0; for (let i = 0; i < 4096; i++) if (m[i]) { const X = i % 64 * 4 + 2, Z = (i >> 6) * 4 + 2, l = Math.hypot(X - x, Z - z); if (l > far || l < near) continue; let o = Math.atan2(Z - z, X - x) - yaw; o = Math.abs(Math.atan2(Math.sin(o), Math.cos(o))); const w = m[i] - l * .1 - o * 12; if (w > best || !best) { best = w; gx = X; gz = Z; } } }
      else if (S[173] && mode > 1) { gx += (S[173] - gx) * .1; gz += (S[174] - gz) * .1; }
      const a = Math.atan2(gz - z, gx - x), da = Math.atan2(Math.sin(a - yaw), Math.cos(a - yaw)), q = 80 / 57.3 / 30; yaw += Math.max(-q, Math.min(q, da)); d += Math.max(-1.5, Math.min(1.5, Math.hypot(gx - x, gz - z) - d)); const X = x + Math.cos(yaw) * d, Z = z + Math.sin(yaw) * d; g.cmd(12, !process.env.HOLD || Math.hypot(X - gx, Z - gz) < 3 ? 1 : 0, X, Z); }
    g.e.fl_step(g.h, 1); { const [n, e] = g.pack(8); for (let i = 0; i < n; i++) if (e[i * 4] === 7 && e[i * 4 + 1] === x && e[i * 4 + 2] === z) shots++; }
  }
  const S = g.pack(7)[1]; return [S[TOLL[k]] - S0[TOLL[k]], S[175], shots];
}
for (const k of (process.env.K || '10,13,15').split(',').map(Number)) { let a = 0, b = 0, own = 0, n = 0, sa = 0, sb = 0; for (const seed of [3, 11]) for (const i of [0, 2, 4, 6]) { const p = fight(k, i, 0, seed), q = p && fight(k, i, 2, seed); if (!q) continue; a += p[0]; b += q[0]; own += q[1]; sa += p[2]; sb += q[2]; n++; }
  console.log(`${NAME[k]} level ${LV + 1}: alone ${(a / n).toFixed(0)} kills in ${SECS} s, manned ${(b / n).toFixed(0)} (its own count ${(own / n).toFixed(0)}), ${(b / a).toFixed(2)} times, ${n} fights, shells ${sa} ${sb}`); }
