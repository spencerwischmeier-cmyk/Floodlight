// The dead: walkers, runners, brutes, bloaters, corpses and gibs.
function Horde(C) {
  const { gl, hdr, LS, P, VERT, prog, buf, mesh, attach, sprite, dyn, up, tex, target, common, noise, light, decal, shT, shF, uSh, view } = C;
  P.horde = prog(`${VERT}
layout(location=4) in vec3 iA; layout(location=5) in vec3 iB; out vec3 vCol;
void main(){ float look = iB.z, stun = step(16.0, look); look -= stun * 16.0; float fire = step(8.0, look); look -= fire * 8.0; float bite = step(4.0, look); look -= bite * 4.0;
  float brute = step(1.5, look) * step(look, 2.5), run = step(0.5, look) * step(look, 1.5), bloat = step(2.5, look), seed = iB.y;
  vec3 p = aP; float t = uTime * mix(mix(6.5, 12.0, run), 4.2, brute) * (0.85 + seed * 0.3) + seed * 40.0; float sw = sin(t) * mix(0.55, 0.9, run) * (1.0 - stun);
  if (aPart > 0.5 && aPart < 1.5) { float a = sw; p = vec3(p.x, 0.8 + (p.y - 0.8) * cos(a), p.z + (0.8 - p.y) * sin(a)); }
  else if (aPart > 1.5 && aPart < 2.5) { float a = -sw; p = vec3(p.x, 0.8 + (p.y - 0.8) * cos(a), p.z + (0.8 - p.y) * sin(a)); }
  else if (aPart > 2.5 && aPart < 4.5) { float a = (aPart < 3.5 ? 1.0 : -1.0) * sw * 0.35 + bite * (0.5 + 0.7 * sin(uTime * 11.0 + seed * 50.0 + aPart * 2.0)); float y = p.y - 1.3, z = p.z; p.y = 1.3 + y * cos(a) + z * sin(a); p.z = z * cos(a) - y * sin(a); }
  p.z += max(p.y - 0.7, 0.0) * mix(0.22, 0.5, run); p.x += sin(t * 0.5) * 0.09 * p.y; p.y += abs(sw) * 0.06;
  p.xz *= mix(1.0, 1.75, bloat * step(aPart, 0.5)); p *= mix(1.0, 2.1, brute) * (1.0 + bloat * 0.18) * (0.9 + fract(seed * 7.0) * 0.24);
  if (stun > 0.5) p.xz += sin(uTime * 70.0 + seed * 90.0) * 0.06;
  vec2 d = iA.yz * 0.0 + vec2(iA.z, iB.x); vec3 w = vec3(p.x * d.y + p.z * d.x + iA.x, p.y, -p.x * d.x + p.z * d.y + iA.y); vec3 n = vec3(aN.x * d.y + aN.z * d.x, aN.y, -aN.x * d.x + aN.z * d.y);
  float h = fract(seed * 13.7); vec3 cloth = h < 0.3 ? vec3(0.16,0.17,0.22) : h < 0.52 ? vec3(0.27,0.14,0.11) : h < 0.75 ? vec3(0.22,0.22,0.17) : vec3(0.33,0.33,0.31);
  vec3 a = aC.r > 0.9 && aC.b > 0.9 ? cloth : aC.rgb * (0.7 + 0.5 * fract(seed * 29.0)); a = mix(a, vec3(0.13,0.21,0.06), bloat * step(aPart, 0.5) * 0.8); a = mix(a, a * vec3(0.75,0.5,0.45), brute);
  vec3 c = lit(a * 0.62, n, w, moonlit(vec3(iA.x, 0.9, iA.y))); c *= 0.55 + 0.45 * smoothstep(0.0, 1.2, aP.y);
  c += aC.rgb * aC.a * 0.16 * (1.0 - uDay); c += bloat * vec3(0.012,0.045,0.005) * step(aPart, 0.5) * (0.6 + 0.4 * sin(uTime * 4.0 + seed * 30.0)); c += fire * vec3(1.6,0.55,0.12) * (0.5 + 0.5 * sin(uTime * 23.0 + seed * 60.0 + aP.y * 5.0)); c += stun * vec3(0.15,0.45,0.9);
  vCol = fog(c, w); gl_Position = uVP * vec4(w, 1.0); }`, `in vec3 vCol; out vec4 o; void main(){ o = vec4(vCol, 1.0); }`);
  P.corpse = prog(`${VERT}
layout(location=4) in vec3 iA; layout(location=5) in vec3 iB; out vec3 vCol; uniform float uGib;
void main(){ float k = iB.z; bool g = k > 7.5; if (g != (uGib > 0.5)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vCol = vec3(0); return; }
  float brute = step(1.5, k) * step(k, 2.5), bloat = step(2.5, k) * step(k, 3.5); vec3 p = aP; float mid = g ? 0.1 : 0.9; p.y -= mid; p *= mix(1.0, 2.1, brute); p.xz *= 1.0 + bloat * 0.6;
  if (!g && aPart > 0.5 && aPart < 2.5) p.x += (aPart < 1.5 ? -1.0 : 1.0) * 0.14; float c = cos(iB.y), s = sin(iB.y); p = vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); vec3 n = vec3(aN.x, aN.y * c - aN.z * s, aN.y * s + aN.z * c);
  float c2 = cos(iB.x), s2 = sin(iB.x); vec3 w = vec3(p.x * c2 + p.z * s2, p.y, -p.x * s2 + p.z * c2) + iA + vec3(0, mix(abs(c) * mid, 0.0, 0.0) + (g ? 0.1 : 0.17), 0); n = vec3(n.x * c2 + n.z * s2, n.y, -n.x * s2 + n.z * c2);
  float h = fract(iA.x * 3.7 + iA.z * 1.3); vec3 a = aC.r > 0.9 && aC.b > 0.9 ? mix(vec3(0.16,0.17,0.2), vec3(0.25,0.17,0.13), floor(h * 1.99)) : aC.rgb;
  vec3 col = lit(a * 0.5, n, w, 0.8) + aC.rgb * min(aC.a, 1.0) * 0.12 + vec3(0.004,0.016,0.002); vCol = fog(col, w); gl_Position = uVP * vec4(w, 1.0); }`, `in vec3 vCol; out vec4 o; void main(){ o = vec4(vCol, 1.0); }`);
  const I = { z: dyn(), c: dyn() };
  const mZ = [mesh(Models.zombie, I.z, [3, 3]), mesh(Models.far, I.z, [3, 3])], mC = mesh(Models.far, I.c, [3, 3]), mG = mesh(Models.gib, I.c, [3, 3]);
  function draw(F) {
    if (F.nZ) { common(P.horde, F); up(I.z, F.horde, F.nZ * 6); const m = mZ[view.cam.dist > 62 || F.nZ > 9000 ? 1 : 0]; gl.bindVertexArray(m.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, F.nZ); }
    if (F.nC) { const u = common(P.corpse, F); up(I.c, F.corpses, F.nC * 6); gl.uniform1f(u.uGib, 0); gl.bindVertexArray(mC.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, mC.n, F.nC); gl.uniform1f(u.uGib, 1); gl.bindVertexArray(mG.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, mG.n, F.nC); }
  }
  return { draw };
}
