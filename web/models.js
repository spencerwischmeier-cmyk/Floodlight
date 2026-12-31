// Simple horde stand-ins built from boxes. Buildings, walls and props come from art-world.js.
// Vertex: position 3, normal 3, colour 3, glow 1, part 1. Part 1 turns with the turret.
const Models = (() => {
  let out;
  const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255].map(v => Math.pow(v, 2.2));
  function tri(a, b, c, col, glow, part) {
    const u = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], v = [c[0]-a[0], c[1]-a[1], c[2]-a[2]];
    let n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
    const l = Math.hypot(...n) || 1; n = n.map(q => q / l);
    for (const p of [a, b, c]) out.push(...p, ...n, ...col, glow, part);
  }
  const quad = (a, b, c, d, col, g, p) => { tri(a, b, c, col, g, p); tri(a, c, d, col, g, p); };
  // Box: centre x/z, bottom y, size, colour, glow, part, turn about y, lean about z.
  function B(x, y, z, w, h, d, c, glow = 0, part = 0, ry = 0, rz = 0) {
    const col = hex(c), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
    const P = (i, j, k) => {
      let px = i * w / 2, py = j * h, pz = k * d / 2;
      [px, py] = [px * cz - py * sz, px * sz + py * cz];
      return [x + px * cy - pz * sy, y + py, z + px * sy + pz * cy];
    };
    const v = [P(-1,0,-1), P(1,0,-1), P(1,0,1), P(-1,0,1), P(-1,1,-1), P(1,1,-1), P(1,1,1), P(-1,1,1)];
    quad(v[4], v[7], v[6], v[5], col, glow, part);
    quad(v[3], v[2], v[6], v[7], col, glow, part);
    quad(v[1], v[0], v[4], v[5], col, glow, part);
    quad(v[2], v[1], v[5], v[6], col, glow, part);
    quad(v[0], v[3], v[7], v[4], col, glow, part);
  }
  // Upright tube, or a cone when the top radius is smaller.
  function Y(x, y, z, r, h, c, n = 8, glow = 0, part = 0, rt = r) {
    const col = hex(c);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2;
      const p = (t, q, yy) => [x + Math.cos(t) * q, yy, z + Math.sin(t) * q];
      quad(p(b, r, y), p(a, r, y), p(a, rt, y + h), p(b, rt, y + h), col, glow, part);
      if (rt > 0.01) tri([x, y + h, z], p(b, rt, y + h), p(a, rt, y + h), col, glow, part);
    }
  }
  // Tube lying along x.
  function T(x, y, z, r, len, c, n = 8, glow = 0, part = 0, r2 = r) {
    const col = hex(c);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2;
      const p = (t, q, xx) => [xx, y + Math.cos(t) * q, z + Math.sin(t) * q];
      quad(p(a, r, x), p(b, r, x), p(b, r2, x + len), p(a, r2, x + len), col, glow, part);
      tri([x + len, y, z], p(a, r2, x + len), p(b, r2, x + len), col, glow, part);
      tri([x, y, z], p(b, r, x), p(a, r, x), col, glow, part);
    }
  }
  const make = f => { out = []; f(); return new Float32Array(out); };
  // Horde body. Parts: 1/2 legs, 3/4 arms, 5 head, 0 torso. White cloth takes a tint in the shader.
  const zombie = () => { B(-.15,0,0,.2,.8,.22,0x474b54,0,1); B(.15,0,0,.2,.8,.22,0x474b54,0,2); B(0,.78,0,.52,.68,.3,0xffffff,0,0); B(-.34,1.22,.3,.15,.16,.66,0x738064,0,3); B(.34,1.22,.34,.15,.16,.7,0x738064,0,4); B(0,1.47,.05,.3,.32,.3,0x7d8a6c,0,5); B(-.07,1.62,.21,.06,.05,.02,0xffd9a0,5,5); B(.07,1.62,.21,.06,.05,.02,0xffd9a0,5,5); };
  const far = () => { B(0,0,0,.44,.8,.24,0x474b54,0,1); B(0,.78,.06,.6,.68,.42,0xffffff,0,0); B(0,1.47,.06,.32,.32,.3,0x7d8a6c,0,5); };
  const gib = () => { B(0,0,0,.17,.17,.62,0x7f9670); B(0,-.02,.33,.2,.2,.12,0x4d7a2c,.7); };
  return { zombie: make(zombie), far: make(far), gib: make(gib) };
})();
