// The dead: walkers, runners, brutes, bloaters, corpses and gibs. Meshes, poses and colours come from tools/bake_horde.py.
Art.want('horde', 'art/horde.webp');
function Horde(C) {
  const { gl, P, prog, buf, attach, sprite, dyn, up, common, view } = C, H = HORDE, raw = Art.bytes(ART_HORDE);
  const iOff = H.v * 8, aOff = iOff + H.i * 2 + (8 - H.i * 2 % 8) % 8, ROWS = H.walk + H.atk + H.dead;
  // Shared by the living and the fallen: read a posed vertex from the table, and pack light and fog so that the pixel only reads the atlas.
  const HEAD = `layout(location=0) in vec4 aV; layout(location=4) in vec3 iA; layout(location=5) in vec3 iB; uniform highp usampler2D uAnim; uniform vec4 uKind; out vec2 vUV; out vec3 vL, vE;
vec3 at(uvec4 q){ return vec3(q.xyz) * (8.0 / 65535.0) - 4.0; }
vec3 nrm(uint w){ vec2 e = vec2(float(w & 255u), float(w >> 8u)) / 127.5 - 1.0; vec3 n = vec3(e.x, 1.0 - abs(e.x) - abs(e.y), e.y); if (n.y < 0.0) n.xz = (1.0 - abs(n.zx)) * vec2(n.x < 0.0 ? -1.0 : 1.0, n.z < 0.0 ? -1.0 : 1.0); return n; }
float moon1(vec3 p){ vec3 q = (uSh * vec4(p, 1.0)).xyz * 0.5 + 0.5; q.z -= 0.0016; return textureLod(uShadow, q, 0.0); }
const vec3 CLOTH[12] = vec3[12](vec3(2.6,1.8,1.15), vec3(2.2,2.2,2.2), vec3(3.0,1.15,0.95), vec3(2.9,2.45,1.5), vec3(1.2,1.65,2.4), vec3(1.65,1.9,1.1), vec3(1.0,1.0,1.05), vec3(3.8,3.6,3.2), vec3(1.9,1.35,1.0), vec3(1.3,1.35,1.3), vec3(2.0,1.35,1.45), vec3(2.4,2.1,1.7));
vec3 dress(float m, float h, float h2, float h3){ // Shirt and trousers by hash, skin grey and green.
  float low = step(fract((1.0 - aV.y) * 3.003), 0.47); vec3 c = CLOTH[int(fract(h * 3.7 + low * (0.37 + h2)) * 11.99)] * (0.8 + 0.4 * h3);
  c = m < 1.5 ? c : m < 2.5 ? mix(vec3(0.5), c * 0.4, 0.75) : m < 3.5 ? vec3(1.22,1.2,1.05) * (0.85 + 0.35 * h) : vec3(0.62,0.66,0.50) * (0.75 + 0.4 * h);
  vec3 s = mix(vec3(0.52,0.62,0.45), vec3(0.62,0.58,0.50), h2) * (0.75 + 0.4 * h3); return mix(c, m > 3.5 ? vec3(0.58,0.64,0.48) : m > 2.5 ? vec3(0.95,1.0,0.86) : s, aV.z); }
void pack(vec3 c, vec3 e, vec3 w){ vec3 f = fog(vec3(0), w); float k = fog(vec3(1), w).g - f.g; vL = c * k; vE = e * k + f; }
`, FRAG = `uniform sampler2D uAtlas; in vec2 vUV; in vec3 vL, vE; out vec4 o; void main(){ o = vec4(texture(uAtlas, vUV, -0.6).rgb * vL + vE, 1.0); }`;
  // uKind: mesh 0-4, loops a second, is far, height for corpses.
  P.horde = prog(`${HEAD}
void main(){ float look = iB.z, stun = step(16.0, look); look -= stun * 16.0; float fire = step(8.0, look); look -= fire * 8.0; float bite = step(4.0, look);
  float seed = iB.y, h = fract(seed * 13.7), h2 = fract(seed * 29.3), h3 = fract(seed * 71.9), brute = step(2.5, uKind.x) * step(uKind.x, 3.5), bloat = step(3.5, uKind.x);
  float t = uTime * (1.0 - stun) * (0.85 + h2 * 0.3), n0 = bite > 0.5 ? ${H.atk}.0 : ${H.walk}.0, f = fract(t * (bite > 0.5 ? mix(1.7, 1.1, brute) : uKind.y) + seed * 40.0) * n0, a = min(floor(f), n0 - 1.0), b = a + 1.0 < n0 ? a + 1.0 : 0.0; f -= a;
  int r0 = bite > 0.5 ? ${H.walk} : 0; uvec4 A = texelFetch(uAnim, ivec2(gl_VertexID, r0 + int(a)), 0), B = texelFetch(uAnim, ivec2(gl_VertexID, r0 + int(b)), 0);
  vec3 p = mix(at(A), at(B), f), n = normalize(mix(nrm(A.w), nrm(B.w), f)); float up1 = clamp(p.y / uKind.w, 0.0, 1.0);
  float tall = 0.9 + 0.22 * h3; p *= tall; p.xz *= 0.94 + 0.16 * h2; p.x += sin(t * 2.1 + seed * 50.0) * 0.05 * p.y * (1.0 - bite);
  p.xz += stun * sin(uTime * vec2(71.0, 83.0) + seed * 90.0 + p.y * 9.0) * 0.045 * up1;
  float q = (h - 0.5) * 0.5 + sin(uTime * 0.7 + seed * 60.0) * 0.12; vec2 d = vec2(iA.z, iB.x); d = vec2(d.x * cos(q) + d.y * sin(q), d.y * cos(q) - d.x * sin(q));
  vec3 w = vec3(p.x * d.y + p.z * d.x + iA.x, p.y, -p.x * d.x + p.z * d.y + iA.y); n = vec3(n.x * d.y + n.z * d.x, n.y, -n.x * d.x + n.z * d.y);
  float sh = moon1(vec3(iA.x, 0.9, iA.y)), rim = 1.0 - max(dot(n, normalize(uEye - w)), 0.0); rim *= rim;
  vec3 c = lit(vec3(1), n, w, sh) * (mix(1.6, 0.85, uDay) + mix(2.0, 0.6, uDay) * rim) + rim * vec3(0.20,0.27,0.42) * (0.45 + 0.55 * sh) * max(n.y + 0.45, 0.0) * (1.0 - uDay);
  vec3 tint = dress(uKind.x, h, h2, h3);
  c *= tint * mix(0.35, 1.0, aV.w) * (0.62 + 0.38 * smoothstep(0.0, 0.55, up1)) * mix(1.0, 0.22, fire);
  float fl = 0.5 + 0.5 * sin(uTime * 17.0 + seed * 60.0 - p.y * 9.0 + p.x * 15.0) * sin(uTime * 9.0 + p.z * 17.0 - p.y * 5.0 + seed * 20.0);
  vec3 e = fire * vec3(1.15,0.30,0.04) * fl * fl * fl * (0.15 + 0.85 * up1) * (0.35 + rim) + stun * vec3(0.05,0.17,0.40) * step(0.55, fract(uTime * 13.0 + seed * 9.0 + p.y * 0.7)) * (0.08 + 0.8 * rim) + bloat * vec3(0.006,0.009,0.002) * (0.6 + 0.4 * sin(uTime * 3.0 + seed * 30.0)) * smoothstep(0.3, 0.55, up1) * smoothstep(0.85, 0.6, up1);
  vUV = aV.xy; pack(c, e, w); gl_Position = uVP * vec4(w, 1.0); }`, FRAG);
  P.corpse = prog(`${HEAD}
void main(){ float h = fract(iB.x * 3.17 + iA.x * 0.37), h2 = fract(iB.x * 7.31 + iA.z * 0.53), h3 = fract(iB.x * 13.7), c = cos(iB.y), s = sin(iB.y);
  int k = s > 0.0 ? 1 + int(h * 1.99) : int(h * 2.99); k = s > 0.0 ? k : k == 0 ? 0 : k == 1 ? 3 : 2; uvec4 A = texelFetch(uAnim, ivec2(gl_VertexID, ${H.walk + H.atk} + k), 0); // face up, face down, curled on the side, twisted
  float S = uKind.w / 1.75, mid = uKind.w * 0.5; vec3 p = at(A), n = nrm(A.w); p.y -= mid; p *= 0.92 + 0.18 * h2; p = vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); n = vec3(n.x, n.y * c - n.z * s, n.y * s + n.z * c);
  p.y *= mix(0.85, 1.0, abs(c)); float c2 = cos(iB.x), s2 = sin(iB.x); vec3 w = vec3(p.x * c2 + p.z * s2, p.y, -p.x * s2 + p.z * c2) + iA + vec3(0, abs(c) * mid + (1.0 - abs(c)) * (k == 2 ? 0.19 : 0.13) * S, 0); w.y = max(w.y, 0.03); n = vec3(n.x * c2 + n.z * s2, n.y, -n.x * s2 + n.z * c2);
  float rim = 1.0 - max(dot(n, normalize(uEye - w)), 0.0); rim *= rim; vec3 tint = dress(uKind.x, h2, h, h3) * mix(vec3(1), vec3(0.60,0.27,0.22), 0.7 * smoothstep(0.45, 0.95, fract(h * 5.0 + aV.y * 9.0 + aV.x * 5.0)));
  vUV = aV.xy; pack(lit(vec3(1), n, w, moon1(vec3(iA.x, 0.9, iA.z))) * tint * (mix(1.3, 0.68, uDay) + 0.9 * rim) * mix(0.62, 1.0, aV.w), vec3(0), w); gl_Position = uVP * vec4(w, 1.0); }`, FRAG);
  P.gib = prog(`layout(location=0) in vec3 aP; layout(location=4) in vec3 iA; layout(location=5) in vec3 iB; out vec2 vUV; out vec3 vL, vE;
void main(){ float h = fract(iB.x * 3.17 + iA.x * 0.37), h2 = fract(iB.x * 9.7); vec3 p = aP * vec3(0.05 + 0.05 * h, 0.04 + 0.03 * h2, 0.07 + 0.10 * h2), n = normalize(aP); float c = cos(iB.y), s = sin(iB.y); p = vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); n = vec3(n.x, n.y * c - n.z * s, n.y * s + n.z * c);
  float c2 = cos(iB.x), s2 = sin(iB.x); vec3 w = vec3(p.x * c2 + p.z * s2, p.y, -p.x * s2 + p.z * c2) + iA + vec3(0, 0.04, 0); n = vec3(n.x * c2 + n.z * s2, n.y, -n.x * s2 + n.z * c2);
  vUV = vec2(0.75, 0.17) + aP.xz * 0.09 + (h - 0.5) * 0.12; vec3 f = fog(vec3(0), w); float k = fog(vec3(1), w).g - f.g; vL = lit(vec3(1), n, w, 0.8) * k * vec3(0.60,0.42,0.38); vE = f; gl_Position = uVP * vec4(w, 1.0); }`, FRAG);
  // Soft shadow under each body, stretched away from the moon.
  P.blob = prog(`layout(location=0) in vec2 aP; layout(location=4) in vec3 iA; layout(location=5) in vec3 iB; out vec2 vP; out float vS;
uniform float uDead; void main(){ float k = mod(iB.z, 4.0), s = k > 1.5 && k < 2.5 ? 2.1 : k > 2.5 ? 1.35 : 1.0; if (uDead > 0.5 && iB.z > 7.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec2 a = uDead > 0.5 ? vec2(sin(iB.x), cos(iB.x)) : vec2(0.7071, -0.7071), q = uDead > 0.5 ? aP * vec2(1.0, 0.62) * s : aP * vec2(0.78, 0.40) * s + vec2(0.42 * s, 0), g = uDead > 0.5 ? iA.xz : iA.xy; vec3 w = vec3(g.x + q.x * a.x - q.y * a.y, 0.05, g.y + q.x * a.y + q.y * a.x); vP = aP; vS = uDead > 0.5 ? 0.6 * exp(-iA.y * 1.5) : 0.62; gl_Position = uVP * vec4(w, 1.0); }`, `in vec2 vP; in float vS; out vec4 o; void main(){ float d = max(0.0, 1.0 - dot(vP, vP)); o = vec4(0, 0, 0, vS * d * (1.0 - 0.45 * smoothstep(-0.4, 1.0, vP.x))); }`);

  // One vertex buffer and one index buffer hold every mesh. gl_VertexID finds the column in the pose table.
  const uvs = new Uint16Array(raw, 0, H.v * 4), idx = new Uint16Array(raw, iOff, H.i); for (let i = 1; i < uvs.length; i += 4) uvs[i] = 65535 - uvs[i];
  const I = { z: dyn(), c: dyn() }, SZ = [3, 3], vb = buf(uvs); gl.bindVertexArray(null); const ib = gl.createBuffer();
  const body = inst => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.UNSIGNED_SHORT, true, 8, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); attach(inst, SZ); return v; };
  const vZ = body(I.z); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); const vC = body(I.c), vB = sprite(I.z, SZ), vD = sprite(I.c, SZ);
  const vG = gl.createVertexArray(), gd = [], cv = i => [0, 1, 2].map(a => (i >> a & 1 ? 1 : -1) * (.62 + .38 * Math.sin(i * 5.3 + a * 2.1)));
  for (const f of ['1375', '0462', '2673', '0154', '4576', '0231']) for (const i of [0, 1, 2, 0, 2, 3]) gd.push(...cv(+f[i]));
  gl.bindVertexArray(vG); buf(new Float32Array(gd)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); attach(I.c, SZ);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  const anim = gl.createTexture(); gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, anim); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16UI, H.v, ROWS, 0, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT, new Uint16Array(raw, aOff, H.v * ROWS * 4));
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const atlas = gl.createTexture(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, atlas);
  if (Art.img.horde) gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, Art.img.horde); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([90, 90, 80, 255]));
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.activeTexture(gl.TEXTURE0);

  // Mesh, loops a second and height for: walker, office walker, runner, brute, bloater.
  const RATE = [1.45, 1.35, 2.2, .72, 1.3], TALL = [1.75, 1.75, 1.72, 3.7, 2.0];
  let cap = 0, zs, cs, key; const cnt = new Int32Array(11), at = new Int32Array(11), stats = { near: 0, far: 0, tris: 0 }; let R2 = 9025;
  const room = n => { if (n <= cap) return; cap = Math.max(n, 4096, cap * 2); zs = new Float32Array(cap * 6); cs = new Float32Array(cap * 6); key = new Uint8Array(cap); };
  // Counting sort: groups instances by key so that each group is one draw.
  function group(src, n, dst) { let s = 0; for (let b = 0; b < 11; b++) { at[b] = s; s += cnt[b]; } for (let i = 0, o = 0; i < n; i++, o += 6) { let q = at[key[i]]++ * 6; dst[q++] = src[o]; dst[q++] = src[o+1]; dst[q++] = src[o+2]; dst[q++] = src[o+3]; dst[q++] = src[o+4]; dst[q] = src[o+5]; } for (let b = 0; b < 11; b++) at[b] -= cnt[b]; }
  function point(first) { const o = first * 24; gl.vertexAttribPointer(4, 3, gl.FLOAT, false, 24, o); gl.vertexAttribPointer(5, 3, gl.FLOAT, false, 24, o + 12); }
  function bodies(u, inst, stride) { gl.uniform1i(u.uAtlas, 5); gl.uniform1i(u.uAnim, 8); gl.bindBuffer(gl.ARRAY_BUFFER, inst);
    for (let l = 0; l < stride; l++) for (let m = 0; m < 5; m++) { const b = m * stride + l, n = cnt[b]; if (!n) continue; const g = H.m[m * 2 + (stride === 1 ? 1 : l)]; point(at[b]); gl.uniform4f(u.uKind, m, RATE[m], l, TALL[m]); gl.drawElementsInstanced(gl.TRIANGLES, g[1], gl.UNSIGNED_SHORT, g[0] * 2, n); stats.tris += g[1] / 3 * n; } }
  function draw(F) {
    const nZ = F.nZ, nC = F.nC; stats.tris = 0; if (!nZ && !nC) return; room(Math.max(nZ, nC)); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, anim);
    if (nZ) { const d = F.horde, e = view.cam.e, y2 = e[1] * e[1]; cnt.fill(0); let near = 0;
      for (let i = 0, o = 0; i < nZ; i++, o += 6) { const k = d[o+5] & 3, x = d[o] - e[0], z = d[o+1] - e[2], q = x * x + z * z + y2 < R2 ? 0 : 1, s = d[o+4] * 57; const b = (k ? k + 1 : s - Math.floor(s) < .5 ? 0 : 1) * 2 + q; near += 1 - q; key[i] = b; cnt[b]++; }
      group(d, nZ, zs); up(I.z, zs, nZ * 6); stats.near = near; stats.far = nZ - near;
      // Only the closest bodies get the fine mesh; the radius follows the crowd.
      const most = nZ > 9000 ? 1000 : 1600; if (near > most) R2 *= Math.max(.5, most / near); else if (near < most * .8) R2 = Math.min(R2 * 1.03 + 1, 9025);
      const u = common(P.horde, F); gl.bindVertexArray(vZ); bodies(u, I.z, 2); }
    if (nC) { const d = F.corpses; cnt.fill(0); for (let i = 0, o = 0; i < nC; i++, o += 6) { const k = d[o+5], b = k > 7.5 ? 10 : k > .5 ? k + 1 : i & 1; key[i] = b; cnt[b]++; }
      group(d, nC, cs); up(I.c, cs, nC * 6); let u = common(P.corpse, F); gl.bindVertexArray(vC); bodies(u, I.c, 1);
      if (cnt[10]) { u = common(P.gib, F); gl.uniform1i(u.uAtlas, 5); gl.bindVertexArray(vG); gl.bindBuffer(gl.ARRAY_BUFFER, I.c); point(at[10]); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, cnt[10]); } }
    gl.activeTexture(gl.TEXTURE0);
  }
  // Ground shadows. Call after the ground is drawn, before the see-through effects.
  function shade(F) { if (!F.nZ && !F.nC) return; const u = common(P.blob, F); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); [[F.nZ, vB], [F.nC, vD]].forEach(([n, v], i) => { if (n) { gl.uniform1f(u.uDead, i); gl.bindVertexArray(v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); } }); gl.depthMask(true); gl.disable(gl.BLEND); }
  return { draw, shade, stats };
}
