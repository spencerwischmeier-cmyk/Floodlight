// Things that only decorate: ruins, trees and roadside clutter outside, life and wreckage inside. The simulation knows nothing of them.
Art.want('scenery', 'art/scenery.webp', 'SRGB8_ALPHA8', false, ['woods', 2048, 3072, 0]); Art.want('more', 'art/more.webp', 'SRGB8_ALPHA8', false, ['woods', 2048, 3072, 2048]);
// Two bakes become one set of models: the second one's picture hangs below the first in the atlas, so the first one's v shrinks to two thirds.
function joined(a, b) {
  const p = new Uint8Array(Art.geo.scenery), q = new Uint8Array(Art.geo.more), all = new Uint8Array(p.length + q.length), i = a.i + b.i, ni = p.length - a.i, m = { ...a.m };
  all.set(p.subarray(0, a.i)); all.set(q.subarray(0, b.i), a.i); all.set(p.subarray(a.i), i); all.set(q.subarray(b.i), i + ni);
  const u = new Uint16Array(all.buffer, 0, a.i >> 1); for (let k = 7; k < u.length; k += 10) u[k] = Math.round(u[k] * 2 / 3);
  for (const k in b.m) { const [v, x, n, r] = b.m[k]; m[k] = [v + a.i, x + ni, n, r]; } return { m, i, data: all.buffer };
}
function Scenery(C) {
  const { gl, lite, P, prog, dyn, up, attach, common, shF, uSh, view } = C, A = joined(ART_SCENERY, ART_MORE), MID = 128;
  // Groups for tint and wind. 0 ruins and gear, 1 pine, 2 autumn tree, 3 grass, 4 scrub, 5 reeds, 6 stones, 7 far firs, 8 wreckage, 9 jet.
  const PLACE = `layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec2 aU; layout(location=3) in vec4 aA; layout(location=4) in vec4 iA; layout(location=5) in vec4 iB; uniform int uKind;
vec3 spin(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x*c - p.z*s, p.y, p.x*s + p.z*c); }
void place(out vec3 p, out vec3 n, float t){ p = spin(aP * 0.001 * iB.xyx, iA.w); n = spin(aN.xyz, iA.w); p += iA.xyz;
  if (t >= 0.0 && aN.w > 0.0) { float g = sin(t * 0.9 + p.x * 0.05 + p.z * 0.035) * 0.6 + sin(t * 2.3 + p.x * 0.21 + p.z * 0.17 + iB.z * 6.0) * 0.4, f = sin(t * 5.1 + p.x * 2.3 + p.y * 1.9 + p.z * 2.7); float w = aN.w * (1.0 + 1.3 * uWx.x) * (uKind == 1 || uKind == 2 ? 0.16 * smoothstep(0.0, 7.0, p.y) + 0.03 : 0.20 * smoothstep(0.0, 1.2, p.y - iA.y)); p += vec3(g + 0.45, f * 0.25, g * 0.6 + f * 0.2) * w; } }
`;
  const VS = `${PLACE} out vec3 vN, vW, vM; out vec2 vU; out float vG, vO, vC; out vec4 vV; void main(){ place(vW, vN, uTime); vec3 lp = aP * 0.001; vV = vec4(0.0, 1.0, 0.0, 1.0);
  // Trees as volumes: which way out of the crown a leaf lies, and how deep inside it is.
  if (uKind == 1) vV = vec4(spin(normalize(vec3(lp.x, 0.30 * length(lp.xz) + 0.05, lp.z) + vec3(1e-4)), iA.w), length(lp.xz) / (0.35 + 2.3 * clamp(1.0 - lp.y / 8.2, 0.0, 1.0))); else if (uKind == 2) { vec3 e = lp - vec3(0.0, 3.9, 0.0); vV = vec4(spin(normalize(e + vec3(1e-4)), iA.w), length(e) / 2.7); } vU = aU; vG = aA.x; vO = aA.y; vC = iB.w; float h = iB.z + aA.z, h2 = fract(h * 57.31); vM = vec3(0.80 + 0.35 * h); if (uKind == 10) vM = vec3(0.34,0.33,0.34) * (0.7 + 0.4 * h);
  if (uKind == 1) vM = (h2 < 0.45 ? vec3(0.72,0.84,0.90) : h2 < 0.80 ? vec3(0.88,0.86,0.76) : h2 < 0.94 ? vec3(1.02,0.90,0.70) : vec3(1.16,0.84,0.60)) * (0.46 + 0.42 * h); 
  else if (uKind == 2) vM = (h < 0.22 ? vec3(0.44,0.27,0.17) : h < 0.48 ? vec3(0.42,0.35,0.20) : h < 0.78 ? vec3(0.27,0.29,0.18) : vec3(0.31,0.24,0.17)) * (0.62 + 0.4 * h2);
  else if (uKind == 3) vM = mix(vec3(0.38,0.35,0.22), vec3(0.24,0.29,0.17), h2) * (0.75 + 0.5 * h);
  else if (uKind == 4) vM = mix(vec3(0.58,0.50,0.42), vec3(0.42,0.46,0.34), h2) * (0.65 + 0.4 * h);
  else if (uKind == 5) vM = vec3(0.50,0.47,0.36) * (0.7 + 0.4 * h);
  gl_Position = uVP * vec4(vW, 1.0); }`;
  const FS = leaf => `in vec3 vN, vW, vM; in vec2 vU; in float vG, vO, vC; in vec4 vV; out vec4 o; uniform sampler2D uAtlas; uniform int uKind;
void main(){ vec4 t = texture(uAtlas, vU); float al = 1.0; ${leaf ? 'vec2 q = vU * vec2(2048.0, 3072.0); float lod = max(0.0, 0.5 * log2(max(dot(dFdx(q), dFdx(q)), dot(dFdy(q), dFdy(q))))); al = clamp((t.a * (1.0 + lod * 0.22) - 0.42) / max(fwidth(t.a), 0.12) + 0.5, 0.0, 1.0); if (uKind == 3 || uKind == 5) al = mix(al, min(t.a * 1.3, 1.0), 0.45 * smoothstep(0.8, 2.6, lod)); if (uKind == 1 || uKind == 2) al *= 1.0 - vC * smoothstep(0.8, 2.6, vW.y); vec3 fn = cross(dFdx(vW), dFdy(vW)); if (uKind < 10) al *= smoothstep(0.06, 0.26, abs(dot(fn, normalize(uEye - vW))) / (length(fn) + 1e-9)); if (al < 0.06) discard;' : ''}
  vec3 n = normalize(vN); float g = texture(uNoise, vW.xz * 0.11 + vW.y * 0.17).r, l = dot(t.rgb, vec3(0.3, 0.59, 0.11)); vec3 a = t.rgb * vM * (0.70 + 0.55 * g);
  if (uWx.y > 0.02) a = mix(a, vec3(0.34,0.37,0.42), smoothstep(0.35, 0.95, n.y + (g - 0.5) * 0.6) * uWx.y * ${leaf ? '0.62' : '0.0'});
  ${leaf ? 'bool tree = uKind == 1 || uKind == 2; if (tree) { n = normalize(n * 0.45 + normalize(vV.xyz)); a *= mix(0.22, 1.12, smoothstep(0.10, 0.95, vV.w)) * (0.72 + 0.28 * smoothstep(-0.2, 0.5, n.y)); a = mix(a, vec3(dot(a, vec3(0.3, 0.59, 0.11))) * vec3(0.96, 1.0, 0.92), 0.38) * (1.0 - 0.30 * uDay); }' : ''}
  float sh = moonlit(vW + n * ${leaf ? '0.35' : '0.09'}); vec3 v = normalize(uEye - vW), c;
  ${leaf ? `float up = 0.45 + 0.55 * vO; if (uKind == 3) up *= 0.35 + 0.65 * smoothstep(0.0, 0.55, vW.y); a *= up * (1.0 - 0.14 * uDay); if (uKind == 3) a = mix(a, vec3(dot(a, vec3(0.3, 0.59, 0.11))), 0.42); if (uKind == 4) a = mix(a, vec3(dot(a, vec3(0.3, 0.59, 0.11))) * vec3(1.0, 1.0, 0.86), 0.50); if (uKind == 2) a = mix(a, vec3(dot(a, vec3(0.3, 0.59, 0.11))) * vec3(1.06, 1.0, 0.9), 0.30); c = a * (sky(n) + moonc() * (tree ? 0.10 + 1.05 * max(dot(n, L), 0.0) : 0.30 + 0.70 * max(dot(n, L), 0.0)) * sh + lamp(vW) * (uKind == 1 ? vec3(0.50, 0.40, 0.44) : vec3(0.85)) * (0.6 + 0.4 * n.y)); c += a * moonc() * sh * pow(max(dot(-v, L), 0.0), 3.0) * 0.8; if (tree) { float e = 1.0 - max(dot(n, v), 0.0); c += (a + 0.012) * moonc() * sh * e * e * max(dot(n, L) + 0.25, 0.0) * smoothstep(0.45, 1.0, vV.w) * mix(2.2, 0.9, uDay); }`
  : `float low = 1.0 - smoothstep(0.0, 1.1, vW.y - g * 0.8); if (uKind != 9) { a = mix(a, vec3(dot(a, vec3(0.3, 0.59, 0.11))) * vec3(1.02, 0.96, 0.88), 0.30) * (0.62 + 0.38 * smoothstep(0.25, 0.70, g)); a = mix(a, vec3(0.044, 0.036, 0.027) * (0.6 + g), min(low * 0.75 + smoothstep(0.5, 0.95, n.y) * smoothstep(0.42, 0.62, g) * 0.35, 0.85)) * (0.45 + 0.55 * smoothstep(0.0, 0.55, vW.y)); } if (vC > 0.0) a = mix(a, vec3(l + 0.03) * vec3(0.85, 0.40, 0.19), vC * smoothstep(0.30, 0.62, g + (0.16 - l) * 0.6)); a *= 1.0 - vC * (0.55 + 0.4 * smoothstep(0.35, 0.6, g)); a *= 0.32 + 0.68 * vO;
  ${lite ? '' : 'vec3 dx = dFdx(vW), dy = dFdy(vW), r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1), hx = dFdx(l), hy = dFdy(l), fade = smoothstep(0.10, 0.02, length(dx)); n = normalize(n - sign(det) * (hx * r1 + hy * r2) / max(abs(det), 1e-5) * 0.10 * fade);'}
  vec3 nw = n; if (uWx.x + uWx.y > 0.03) nw.y *= 0.68 + 0.32 * smoothstep(0.36, 0.60, g + (l - 0.12) * 0.6); c = lit(a, nw, vW + n * 0.12, sh); float nv = max(dot(n, v), 0.0); c += moonc() * 0.6 * pow(max(dot(n, normalize(v + L)), 0.0), 24.0) * sh * 0.16 * (1.0 + 1.5 * uWx.x) * (0.3 + g) * vO + vec3(0.030,0.042,0.075) * pow(1.0 - nv, 3.0) * vO * 0.8;
  c += t.rgb * vG * 7.0 * (1.0 - uDay * 0.985);`}
  // Tall things stand out of the haze past the edge of the map, so the woods end in outlines.
  if (uKind != 9) { float far = length(vW.xz - 128.0), keep = uKind == 7 ? 0.14 : 0.20 * smoothstep(0.0, 4.0, vW.y) * smoothstep(100.0, 172.0, far); c = mix(fog(c, vW), c * 0.7, keep); }
  o = vec4(c, al); }`;
  P.scen = prog(VS, FS(false)); P.leaf = prog(VS, FS(true));
  P.scenSh = prog(`const vec4 uWx = vec4(0.0); ${PLACE} uniform mat4 uSh; out vec2 vU; void main(){ vec3 p, n; place(p, n, -1.0); vU = aU; gl_Position = uSh * vec4(p, 1.0); }`, `in vec2 vU; uniform sampler2D uAtlas; void main(){ if (texture(uAtlas, vU).a < 0.4) discard; }`, true);
  // Marks on the ground: 0 scorch, 1 wheel tracks, 2 trodden dirt, 3 the jet's shadow.
  P.mark = prog(`layout(location=0) in vec2 aP; layout(location=4) in vec4 iA; layout(location=5) in vec4 iB; out vec2 vQ; out vec3 vW; flat out vec4 vB; void main(){ vQ = aP; vB = vec4(iA.w, iB.zw, iB.y); vec2 q = aP * iB.xy; float c = cos(iA.z), s = sin(iA.z); vW = vec3(iA.x + q.x*c - q.y*s, 0.045 + 0.004 * iA.w, iA.y + q.x*s + q.y*c); gl_Position = uVP * vec4(vW, 1.0); }`,
`in vec2 vQ; in vec3 vW; flat in vec4 vB; out vec4 o; void main(){ float n = texture(uNoise, vW.xz * 0.13 + vB.z).r, m = texture(uNoise, vW.xz * 0.55 + vB.z).r, r = length(vQ), a; vec3 c = vec3(0.010,0.009,0.009);
  if (vB.x < 0.5) a = smoothstep(1.0, 0.25, r + (n - 0.5) * 1.1) * (0.85 + 0.3 * m);
  else if (vB.x < 1.5) { float e = abs(abs(vQ.y) - 0.62); a = smoothstep(0.30, 0.10, e) * smoothstep(1.0, 0.75, abs(vQ.x)) * smoothstep(0.25, 0.6, m * 0.6 + n * 0.5) * (0.6 + 0.4 * step(0.5, fract(vQ.x * 40.0))); c = vec3(0.028,0.022,0.016) * (sky(vec3(0,1,0)) * 3.0 + lamp(vW)); a *= 1.0 - 0.72 * min(uWx.y * 1.4, 1.0); }
  else if (vB.x < 2.5) { vec2 q = max(abs(vQ) - 0.55, 0.0) / 0.45; a = smoothstep(1.0, 0.0, length(q) + (n - 0.5) * 1.7 + (m - 0.5) * 0.7) * (0.35 + 0.65 * m) * mix(1.0, 0.65, uDay); c = vec3(0.018,0.014,0.010) * (sky(vec3(0,1,0)) * 3.0 + lamp(vW)); }
  else { float w = abs(vQ.y); a = max(smoothstep(0.16, 0.05, w) * smoothstep(1.0, 0.8, abs(vQ.x)), smoothstep(1.0, 0.85, w) * smoothstep(0.20, 0.06, abs(vQ.x + w * 0.45 - 0.05))) ; }
  a *= vB.y * clamp(fog(vec3(1.0), vW).g - fog(vec3(0.0), vW).g, 0.0, 1.0); o = vec4(c * a, a); }`);
  // Wires overhead and cables on the ground: ribbons at least a pixel wide.
  P.wire = prog(`layout(location=0) in vec3 aP; layout(location=1) in vec3 aD; layout(location=2) in vec2 aS; uniform vec2 uPx; out vec3 vW; out float vA; void main(){ vW = aP; vec4 a = uVP * vec4(aP, 1.0), b = uVP * vec4(aP + aD, 1.0); vec2 d = (b.xy / b.w - a.xy / a.w) * uPx; d /= length(d) + 1e-6; float w = aS.y * uPx.y * 1.45 / a.w, k = max(w, 0.7); vA = w / k; a.xy += vec2(-d.y, d.x) * aS.x * k / uPx * a.w; gl_Position = a; }`,
`in vec3 vW; in float vA; out vec4 o; void main(){ float a = min(vA * 1.6, 1.0); vec3 c = vec3(0.020,0.019,0.020) * (sky(vec3(0,1,0)) * 2.0 + moonc() * 0.6 + lamp(vW) * 0.8); o = vec4(fog(c, vW) * a, a); }`);

  // Models, one vertex and one index buffer.
  const data = A.data, vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(data, 0, A.i), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(data, A.i), gl.STATIC_DRAW);
  const LEAF = { pine: 1, pineF: 1, broad: 2, broadF: 2, thin: 2, grass: 3, bush: 4, reed: 5, firs: 7, branch: 10 }, GROUP = { ...LEAF, stones: 6, rubble: 8, crush: 8, torn: 8, jet: 9 }, FAR = { pine: 'pineF', broad: 'broadF' }, M = {};
  const I = { v: dyn(), s: dyn(), one: dyn(), m: dyn(), w: dyn(), c: dyn() };
  const layout = v => [[0, 3, gl.SHORT, false, 0], [1, 4, gl.BYTE, true, 8], [2, 2, gl.UNSIGNED_SHORT, true, 12], [3, 4, gl.UNSIGNED_BYTE, true, 16]].forEach(([l, c, t, q, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, t, q, 20, v + o); });
  for (const k in A.m) { const [v, i, n, r] = A.m[k], vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    layout(v); attach(I.v, [4, 4]); gl.bindVertexArray(null); M[k] = { vao, i, n, r, leaf: k in LEAF, g: GROUP[k] || 0 }; }
  const wood = Art.tex.woods?.n === 2 && Art.tex.woods.t, atlas = wood || gl.createTexture(); gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  if (!wood) gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([110, 105, 95, 255]));
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, 5); gl.activeTexture(gl.TEXTURE0);
  const vMark = C.sprite(I.m, [4, 4]), ribbonVao = b => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 32, o); }); return v; }, vWire = ribbonVao(I.w), vCable = ribbonVao(I.c); gl.bindVertexArray(null);

  // ---- Where things stand ----
  const roadX = z => MID + Math.sin((z - MID) * .022) * 15, roadZ = x => MID - Math.sin((x - MID) * .019) * 17, offRoad = (x, z) => Math.min(Math.abs(x - roadX(z)), Math.abs(z - roadZ(x)));
  const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
  let seed = 1; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pack = L => { const o = {}; for (const [k, a] of Object.entries(L)) if (a.length) o[k] = new Float32Array(a); return o; };
  let land = {}, burnt = [], slabs = [], landSig = '', base = {}, wreck = [], marks = [], nWire = 0, nCable = 0;
  // Fewer kinds on screen means fewer draws: reeds are tall grass, and phones make do with four sorts of clutter.
  const SAME = lite ? { reed: 'grass', tarp: 'crates', drums: 'crates' } : { reed: 'grass' };
  const SNAG = { snag: 'dead', snag2: 'dead2', snag3: 'bare' };
  const put = (L, k, x, z, yaw = 0, s = 1, sy = s, h = hash(x, z), y = 0, burnt = 0) => { k = SAME[k] || k; if (lite && k === 'branch') return; if (A.m[SNAG[k] || k]) (L[k] ||= []).push(x, y, z, yaw, s, sy, h, burnt); };
  function strand(out, a, b, sag, w, seg = 10, wig = 0) { let p = null; const at = t => [a[0] + (b[0]-a[0]) * t + wig * Math.sin(t * 9 + a[0]) * Math.sin(t * 3.14), Math.max(.03, a[1] + (b[1]-a[1]) * t - sag * 4 * t * (1 - t)), a[2] + (b[2]-a[2]) * t + wig * Math.cos(t * 7 + a[2]) * Math.sin(t * 3.14)];
    for (let i = 0; i <= seg; i++) { const q = at(i / seg), n = at((i + 1) / seg), d = [n[0]-q[0], n[1]-q[1], n[2]-q[2]], e = [[...q, ...d, -1, w], [...q, ...d, 1, w]]; if (p) out.push(...p[0], ...p[1], ...e[1], ...p[0], ...e[1], ...e[0]); p = e; } }
  // Everything solid outside is welded into nine slabs of land, one draw each. Slabs store half-size places so that 16 bits reach far enough.
  const src = { b: new Uint8Array(data), s: new Int16Array(data, 0, A.i >> 1), n: new Int8Array(data), i: new Uint16Array(data, A.i) }, WELD = ['house', 'gas', 'barn', 'tower', 'bus', 'truck', 'pickup', 'pole', 'barrier', 'gate', 'supply', 'rubble', 'crush', 'torn', 'stones', 'snag', 'snag2', 'snag3', 'post', 'house2', 'gas2', 'ruins', 'tower2', 'bus2', 'truck2', 'pickup2', 'pole2', 'supply2', 'rubble2', 'gun2', 'jet2', 'signA', 'signB', 'fence', 'graves', 'bales', 'rockA', 'rockB'];
  function weld(L) {
    for (const s of slabs) { gl.deleteVertexArray(s.vao); gl.deleteBuffer(s.vb); gl.deleteBuffer(s.ib); } slabs = []; const cells = {};
    for (const k of WELD) { const a = L[k]; if (!a) continue; delete L[k]; const [v0, i0, ni] = A.m[SNAG[k] || k]; let nv = 0; for (let i = 0; i < ni; i++) nv = Math.max(nv, src.i[(i0 >> 1) + i] + 1);
      for (let j = 0; j < a.length; j += 8) { const cx = Math.floor((a[j] + 16) / 96), cz = Math.floor((a[j+2] + 16) / 96), id = cx + ',' + cz; let c = cells[id]; if (!c || c.nv + nv > 65000) { if (c) cells[id + '+' + j] = c; c = cells[id] = { x: cx * 96 + 32, z: cz * 96 + 32, nv: 0, parts: [], idx: 0 }; } c.parts.push([v0, i0, ni, nv, a.slice(j, j + 8), A.m[SNAG[k] || k][3]]); c.nv += nv; c.idx += ni; } }
    for (const c of Object.values(cells)) { const near = p => { const x = (p[4][0] - c.x + 64) / 16 | 0, z = (p[4][2] - c.z + 64) / 16 | 0; let m = 0; for (let b = 0; b < 3; b++) m |= (x >> b & 1) << b * 2 | (z >> b & 1) << b * 2 + 1; return m; }; c.parts.sort((a, b) => near(a) - near(b)); // neighbours lie next to each other in the index list
      const lots = [], buf8 = new ArrayBuffer(c.nv * 20), s = new Int16Array(buf8), b = new Uint8Array(buf8), q = new Int8Array(buf8), ix = new Uint16Array(c.idx); let v = 0, o = 0;
      for (const [v0, i0, ni, nv, p, r] of c.parts) { const q5 = r * Math.max(p[4], p[5]); lots.push(p[0], p[1] + Math.min(q5 * .5, 5), p[2], q5 * 1.2 + 1, o, ni); const cs = Math.cos(p[3]), sn = Math.sin(p[3]), S = v0 >> 1; for (let i = 0; i < ni; i++) ix[o++] = src.i[(i0 >> 1) + i] + v;
        for (let i = 0; i < nv; i++, v++) { const a = S + i * 10, t = v * 10, B = v0 + i * 20, T = v * 20, x = src.s[a] * p[4], z = src.s[a+2] * p[4], nx = src.n[B+8], nz = src.n[B+10]; s[t] = (x * cs - z * sn + (p[0] - c.x) * 1000) / 2; s[t+1] = (src.s[a+1] * p[5] + p[1] * 1000) / 2; s[t+2] = (x * sn + z * cs + (p[2] - c.z) * 1000) / 2; q[T+8] = nx * cs - nz * sn; q[T+9] = src.n[B+9]; q[T+10] = nx * sn + nz * cs; for (let e = 12; e < 20; e++) b[T+e] = src.b[B+e]; b[T+18] = p[6] * 255; } }
      const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf8, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); layout(0); attach(I.v, [4, 4]); gl.bindVertexArray(null); slabs.push({ vao, vb, ib, i: 0, n: c.idx, g: 0, leaf: false, x: c.x, z: c.z, lots }); }
  }
  // The ruins and bridges of the other battlefields (land.js) have a sheet of their own, fetched the first time it is needed.
  let town = [], townV = 0, townT = null;
  function raise() { townV = Land.ver; for (const s of town) { gl.deleteVertexArray(s.vao); gl.deleteBuffer(s.vb); gl.deleteBuffer(s.ib); } town = []; if (!Land.id) return;
    // Ruins keep more of their own colours than the old wrecks; where those glow, these carry the shade of their house.
    if (!P.town) P.town = prog(VS, [['min(low * 0.75 + smoothstep(0.5, 0.95, n.y) * smoothstep(0.42, 0.62, g) * 0.35, 0.85)) * (0.45 + 0.55 * smoothstep(0.0, 0.55, vW.y))', 'min(low * 0.34 * (1.0 - n.y) + smoothstep(0.52, 0.66, g) * 0.22, 0.6)) * mix(vec3(1.16,1.00,0.86), vec3(0.90,1.02,1.12), vG)'], ['c += t.rgb * vG * 7.0 * (1.0 - uDay * 0.985);', ''],
      // Calm walls: little of the cloudy noise, but soot under the tops and damp that climbs up from the ground. Ground fog stays low inside.
      ['.r, l = dot(t.rgb', '.r, g0 = g, l = (g = 0.5 + (g - 0.5) * 0.25, dot(t.rgb'], ['vec3(0.3, 0.59, 0.11)); vec3 a = t.rgb * vM', 'vec3(0.3, 0.59, 0.11))); vec3 a = t.rgb * vM * mix(1.0, mix(0.46, 1.0, smoothstep(0.1, 1.7, vW.y + (g0 - 0.5) * 1.6)), 1.0 - abs(n.y))'], ['c = mix(fog(c, vW), c * 0.7, keep)', 'c = mix(fog(c, vW + vec3(0.0, 1.5, 0.0)), c * 0.7, keep)']].reduce((s, [a, b]) => { if (!s.includes(a)) console.warn('town shader', a); return s.replace(a, b); }, FS(false)));
    for (const c of Land.build()) { const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, c.data, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, c.idx, gl.STATIC_DRAW); layout(0); attach(I.v, [4, 4]); gl.bindVertexArray(null); town.push({ vao, vb, ib, x: c.x, z: c.z, n: c.n, lots: c.lots, town: true }); }
    if (!townT) { townT = gl.createTexture(); const set = () => { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, 5); }; gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, townT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([120, 110, 100, 255])); set(); gl.activeTexture(gl.TEXTURE0);
      Art.picture('art/town.webp').then(im => { if (gl.isContextLost()) return; gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, townT); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, im); im.close?.(); set(); gl.activeTexture(gl.TEXTURE0); }).catch(e => console.warn('missing art town.webp', e)); } }
  let fixed = {}, taken = [];
  function props(d, n) {
    let q = n; for (let i = 0; i < n; i++) q = (q * 31 + d[i*6] * 64 + d[i*6+1]) % 2147483647; q += Land.ver; if (townV !== Land.ver) raise(); if (q !== landSig) { landSig = q; landscape(d, n); }
    // Its cars and lorries are the rusted wrecks of this atlas.
    const W = {}; for (let i = 0; i < n; i++) { const o = i * 6, k = d[o+2]; if (k < 2 || k > 3 || !d[o+5]) continue; const x = d[o], z = d[o+1], h = hash(x, z); put(W, k === 2 ? h < .5 ? 'pickup' : 'pickup2' : h < .5 ? 'truck' : 'truck2', x, z, d[o+3] + 1.5708, k === 2 ? .82 : .78, k === 2 ? .82 : .78, h, 0, .42); }
    // The simulation's trees keep their place and size; which wood grows where changes slowly over the land.
    const L = {}; for (let i = 0; i < n; i++) { const o = i * 6; if (d[o+2] !== 1 || !d[o+5]) continue; const x = d[o], z = d[o+1], h = hash(x, z), s = d[o+4]; if (Land.near(x, z)[0] > -.4 || taken.some(t => Math.hypot(t[0] - x, t[1] - z) < t[2] + .5)) continue; const r = Math.hypot(x - MID, z - MID), near = r < 105, bare = r > 82 && offRoad(x, z) > 6.5, oak = Math.sin(x * .045 + .6) + Math.cos(z * .05 - x * .02) + (h - .5) * 1.1 > 1.0;
      // Near the walls the woods are thin: slim firs, half bare trees and dead ones, so that the horde stays in sight.
      put(L, bare && h > (near ? .8 : .95) ? 'dead' : oak ? near ? 'thin' : 'broad' : 'pine', x, z, d[o+3], s * (near ? .68 : .92), s * (.86 + .3 * hash(z, x)) * (near ? .9 : 1), hash(x + 3, z)); }
    land = { ...fixed, ...pack(L), ...pack(W) };
  }
  // On the other battlefields nothing stands in the water, on a crossing or in a ruin; little grows in the streets, reeds and stones line the banks.
  function dress(L) {
    for (const k in L) { const a = L[k], o = [], r = (A.m[SNAG[k] || k] || [0, 0, 0, 1])[3], soft = k in LEAF || k === 'stones'; for (let i = 0; i < a.length; i += 8) { const m = Math.min(4, r * a[i+4] * (soft ? .15 : .55)); if (Land.free(a[i], a[i+2], m) && !(soft && Land.near(a[i], a[i+2])[1] < 9 && hash(a[i+2], a[i]) > .14)) for (let j = 0; j < 8; j++) o.push(a[i+j]); } L[k] = o; }
    const m = []; for (let i = 0; i < burnt.length; i += 8) if (Land.free(burnt[i], burnt[i+1], 2)) m.push(...burnt.slice(i, i + 8)); burnt = m; if (Land.id !== 1) return;
    for (let i = 0; i < (lite ? 22000 : 34000); i++) { const x = rnd() * 256, z = rnd() * 256, s = Land.near(x, z)[0], h = rnd(); if (s < -2.6 || s > -.1 || !Land.free(x, z, 0)) continue; const ford = Land.field[((z * 2 | 0) * Land.N + (x * 2 | 0)) * 4 + 1] > 40; if (h < (ford ? .8 : .16)) { const q = .5 + rnd() * .8; put(L, 'stones', x, z, rnd() * 6.28, q, q * .8); } else if (!ford && Math.sin(x * .16 + 1) + Math.cos(z * .19) > -.3) { const q = .8 + rnd() * .6; put(L, 'reed', x, z, rnd() * 6.28, q, q * (1.3 + rnd() * .5), rnd()); } }
  }
  const ROCK = 1.7;
  function landscape(d, n) {
    seed = 77; const L = {}, solid = []; for (let i = 0; i < n; i++) { if (d[i*6+2] !== 1) solid.push([d[i*6], d[i*6+1]]); if (d[i*6+2] === 0) { const x = d[i*6], z = d[i*6+1], q = d[i*6+4] * ROCK, h = hash(x, z); put(L, h < .5 ? 'rockA' : 'rockB', x, z, d[i*6+3], q * (.94 + .12 * hash(z, x)), q * (.64 + .42 * h), h); } }
    // Landmarks go where the fewest rocks and wrecks are in the way, close to the wished place. The horde appears 116 to 125 m out, so the big ones stand about there, where nobody has to wade through them for long.
    taken = []; const site = (k, x, z, r, yaw, s = 1) => { let best = [x, z], cost = 1e9; for (let i = 0; i < 60; i++) { const a = i * 2.4, q = Math.sqrt(i) * 1.6, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (offRoad(X, Z) < r + 4 || Math.hypot(X - MID, Z - MID) < 86 + r || X < 2 || Z < 2 || X > 254 || Z > 254 || !Land.free(X, Z, r)) continue; let c = q * .12; for (const p of solid) if (Math.hypot(p[0] - X, p[1] - Z) < r + 1.5) c += 1; if (c < cost) { cost = c; best = [X, Z]; } } put(L, k, best[0], best[1], yaw, s); taken.push([best[0], best[1], r]); return best; };
    const [hx, hz] = site('house', 216, 41, 8, -2.35), [gx, gz] = site('gas', 135, 13, 8, Math.PI / 2 + 1.57), [bx, bz] = site('barn', 40, 215, 9, .7), [tx, tz] = site('tower', 46, 45, 5, .3), [cx, cz] = site('supply', 211, 212, 3, -.8);
    put(L, 'pickup', hx - 9.5, hz + 8, 1.1); taken.push([hx - 9.5, hz + 8, 3]); put(L, 'supply', cx + 6, cz - 3.5, 1.9, .9); put(L, 'crush', cx - 5, cz + 4, .4, 1.6, 1.5); put(L, 'rubble', hx + 5, hz - 6.5, .4, 1.2, .8); put(L, 'rubble', gx - 5, gz + 8.5, 1.4, .9, .7); put(L, 'torn', tx + 5, tz + 2, 1, 1.2);
    // The other side of the map: an army post that did not hold, a shelled village, a second filling station and water tower, and a jet that never made it home.
    const [px, pz] = site('post', 216, 174, 8.5, 1.35), [vx, vz] = site('house2', 93, 224, 8, 2.75), [fx, fz] = site('gas2', 23, 122, 8, .16), [wx, wz] = site('tower2', 225, 90, 5, 1.1), [jx, jz] = site('jet2', 178, 229, 10, 2.2); burnt = [jx, jz, 2.2, 0, 9, 11, .62, .3];
    // Old wheel tracks that wander over the meadow, and bare trodden patches.
    for (let i = 0; i < 13; i++) { let a = i * .483 + rnd() * .2, x = MID + Math.cos(a) * 88, z = MID + Math.sin(a) * 88, y = a + (rnd() - .5) * 1.6, bend = (rnd() - .5) * .22; for (let j = 0; j < 7; j++) { if (offRoad(x, z) > 7) burnt.push(x, z, y, 1, 5.4, 1.35, .36, rnd()); x += Math.cos(y) * 9; z += Math.sin(y) * 9; y += bend + (rnd() - .5) * .1; } }
    for (let i = 0; i < 60; i++) { const x = rnd() * 256, z = rnd() * 256, s = 2 + rnd() * 4; if (Math.hypot(x - MID, z - MID) > 84 && offRoad(x, z) > 8) burnt.push(x, z, rnd() * 6.28, 2, s, s * (.5 + rnd() * .5), .5, rnd()); }
    const beside = (k, x, z, r, yaw, s = 1, sy = s) => { put(L, k, x, z, yaw, s, sy); taken.push([x, z, r]); };
    beside('gun2', px - 9, pz - 5.5, 3, .5); beside('supply2', px - 7.5, pz + 5.5, 2.6, 1.9); beside('truck2', px + 3, pz + 11, 4, 1.9); beside('rubble2', px + 8, pz - 8, 4, .6, .8); put(L, 'barrier', px - 10.5, pz + .5, 1.5); put(L, 'gate', px - 11, pz + 9.5, 1.2);
    beside('ruins', vx - 16.5, vz - 1, 6, .35); beside('ruins', vx + 13, vz + 9.5, 6, -1.9, .85, .8); beside('rubble2', vx - 5, vz + 10, 4, 2.2, .9, .8); beside('pickup2', vx + 3, vz - 10, 3, .5); put(L, 'rubble', vx - 7, vz - 7.5, .9, 1.1, .7);
    beside('pickup2', fx - 6, fz + 9, 3, 1.75); put(L, 'crush', fx - 8, fz - 4, 1.1, 1.3, 1.2); beside('supply2', wx + 6, wz + 3, 2.6, .4, .9);
    // What people left behind: signs, field fences, bales by the barn and a small graveyard behind the house.
    put(L, 'signA', roadX(41) - 9.5, 41, .12); taken.push([roadX(41) - 9.5, 41, 4]); put(L, 'signB', gx + 1, gz + 11.5, -.15); put(L, 'graves', hx - 12, hz - 5, .5); taken.push([hx - 12, hz - 5, 4]); put(L, 'bales', bx + 12, bz - 6, .8); put(L, 'bales', bx - 4, bz - 14, 2.4); put(L, 'signB', 24, roadZ(24) - 9, .3);
    const rail = (x, z, yaw) => { if (rnd() < .72 && offRoad(x, z) > 5.5 && Math.hypot(x - MID, z - MID) > 88) put(L, 'fence', x, z, yaw + (rnd() - .5) * .1, 1, .85 + rnd() * .25); };
    for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) { const c = Math.cos(.7), q = Math.sin(.7), a = i * 6, b = s * 15; rail(bx + a * c - b * q, bz + a * q + b * c, .7); rail(bx - b * c - a * q, bz - b * q + a * c, .7 + 1.5708); }
    for (let t = 94; t < 160; t += 6) { rail(MID + t, roadZ(MID + t) - 7.2, Math.atan2(roadZ(MID + t + 3) - roadZ(MID + t - 3), 6)); rail(MID - t, roadZ(MID - t) + 7.2, Math.atan2(roadZ(MID - t + 3) - roadZ(MID - t - 3), 6)); rail(roadX(MID + t) - 7.4, MID + t, 1.5708 - Math.atan2(roadX(MID + t + 3) - roadX(MID + t - 3), 6)); }
    // Wrecks across the roads.
    const across = (k, x, z, yaw, s) => { put(L, k, x, z, yaw, s); taken.push([x, z, 5]); }; across('bus', 231, roadZ(231) + .6, 1.15); across('truck2', roadX(228) - 1.2, 228, .75); across('pickup', 27, roadZ(27) - 1, -1.0); across('bus2', roadX(24) + .8, 24, .95); across('pickup2', roadX(241) + 2.2, 241, 2.6); across('truck', roadX(14) + 1.6, 14, -.5); across('pickup', 243, roadZ(243) + 3.4, 1.9);
    // Road blocks just outside the building ground, with a gap in the middle.
    for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1]]) for (const [o, f, k] of [[0, -2.9, 'barrier'], [.8, 2.8, 'barrier'], [3.2, -4.9, 'gate'], [5.5, 4.4, 'barrier'], [6.5, .3, 'barrier']]) { const t = MID + s * (87 + o), x = ax ? t : roadX(t) + f, z = ax ? roadZ(t) + f : t; put(L, k, x, z, (ax ? 1.57 : 0) + (rnd() - .5) * .7 + (o > 6 ? .8 : 0)); }
    // Poles along one side of each road, sagging wires, and a torn end at the last one.
    const W = []; for (const [ax, s, off] of [[0, 1, 7.6], [0, -1, -7.6], [1, 1, -7.8], [1, -1, 7.8]]) { let last = null; for (let i = 0; i < 5; i++) { const t = MID + s * (88 + i * 21), x = ax ? t : roadX(t) + off, z = ax ? roadZ(t) + off : t, yaw = ax ? 1.57 : 0, q = 1.45; if (!Land.free(x, z, .6)) { last = null; continue; } put(L, (ax ? s : -s) > 0 ? 'pole2' : 'pole', x, z, yaw + (rnd() - .5) * .12, 1, .95 + rnd() * .1);
      const ends = [-1, 0, 1].map(j => ax ? [x, j ? 8.05 : 8.75, z + j * q] : [x + j * q, j ? 8.05 : 8.75, z]); if (last) ends.forEach((e, j) => { if (i === 2 && j === 0) strand(W, last[j], [e[0] * .4 + last[j][0] * .6, .05, e[2] * .4 + last[j][2] * .6], .4, .03); else strand(W, last[j], e, .7 + rnd() * .5, .03, 12); }); else ends.forEach((e, j) => j !== 1 && strand(W, e, [e[0] - (ax ? s * (1.5 + j) : .6), j ? .05 : 3.5, e[2] - (ax ? .5 : s * (1.5 + j))], -.2, .03, 7)); last = ends; } }
    nWire = W.length / 8; gl.bindBuffer(gl.ARRAY_BUFFER, I.w); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(W), gl.STATIC_DRAW);
    const inside = (x, z, m = 1) => taken.some(t => Math.hypot(t[0] - x, t[1] - z) < t[2] + m), clear = (x, z, r) => offRoad(x, z) > 5.2 && Math.hypot(x - MID, z - MID) > r && !inside(x, z);
    const RING = lite ? 700 : 1100, k = lite ? .72 : 1.15, spread = (N, f) => { for (let i = 0; i < N; i++) f(rnd() * 262 - 3, rnd() * 262 - 3); }, lush = (x, z) => Math.sin(x * .09 + 1) * Math.cos(z * .08 - 1) + Math.sin(x * .031 + z * .043) * .7;
    spread(7000 * k, (x, z) => { if (clear(x, z, 82) && lush(x, z) + rnd() * .9 > .35) { const s = .95 + rnd() * .95; put(L, 'grass', x, z, rnd() * 6.28, s, s * (.7 + rnd() * .5), rnd()); } });
    spread(1500 * k, (x, z) => { if (clear(x, z, 83) && lush(x + 20, z) + rnd() > .75) { const s = .6 + rnd() * .7; put(L, 'bush', x, z, rnd() * 6.28, s, s * (.8 + rnd() * .3), rnd()); } });
    spread(330, (x, z) => { if (clear(x, z, 82)) put(L, 'stones', x, z, rnd() * 6.28, .7 + rnd() * .9); }); spread(110, (x, z) => { if (clear(x, z, 82)) put(L, 'branch', x, z, rnd() * 6.28, .7 + rnd() * .6); }); spread(36, (x, z) => { if (clear(x, z, 88) && offRoad(x, z) > 6.5) put(L, ['snag', 'snag2', 'snag3'][hash(z, x) * 3 | 0], x, z, rnd() * 6.28, .7 + rnd() * .5); });
    for (const [x, z] of [[78, 34], [232, 176], [30, 104]]) for (let i = 0; i < 26 * k; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 9, X = x + Math.cos(a) * r * 1.5, Z = z + Math.sin(a) * r * .8; if (clear(X, Z, 84)) put(L, 'reed', X, Z, rnd() * 6.28, .7 + rnd() * .4, 1.3 + rnd() * .5); }
    // Rocks and wrecks have stood long enough for weeds to close round them.
    for (const [X, Z] of solid) if (clear(X, Z, 80)) for (let i = 0; i < 3; i++) { const a = rnd() * 6.28, r = 1.5 + rnd() * .8, s = .7 + rnd() * .6; put(L, i || rnd() < .6 ? 'grass' : 'bush', X + Math.cos(a) * r, Z + Math.sin(a) * r, a, s, s * .8, rnd()); }
    // Round the landmarks everything has grown over.
    for (const t of taken) for (let i = 0; i < 12 * k; i++) { const a = rnd() * 6.28, r = t[2] + rnd() * 2.2, x = t[0] + Math.cos(a) * r, z = t[1] + Math.sin(a) * r; if (offRoad(x, z) > 4.6) put(L, rnd() < .3 ? 'bush' : 'grass', x, z, a, .6 + rnd() * .6, .6 + rnd() * .5, rnd()); }
    // Past the edge of the map: woods, then only their outline.
    for (let i = 0; i < RING; i++) { const a = i * 2.39996, r = 130 + 75 * Math.sqrt((i + .5) / RING), x = MID + Math.cos(a) * r, z = MID + Math.sin(a) * r; if (Math.max(Math.abs(x - MID), Math.abs(z - MID)) < 125 || Math.sin(x * .07) + Math.cos(z * .06) < -.9 || offRoad(x, z) < 6) continue; put(L, 'pineF', x, z, a * 3, .9 + rnd() * .7, 1 + rnd() * .6); }
    for (let i = 0; i < 90; i++) { const a = i / 90 * 6.2832, r = 196 + (i % 3) * 9; put(L, 'firs', MID + Math.cos(a) * r, MID + Math.sin(a) * r, a - 1.5708, 1.5 + rnd() * .5, 1.4 + rnd() * .9); }
    if (Land.id) dress(L); weld(L); fixed = pack(L);
  }
  // ---- Life around the buildings ----
  // Low tufts and pebbles inside the walls, only where nothing stands.
  const sod = []; seed = 5; for (let i = 0; i < (lite ? 420 : 800); i++) { const a = rnd() * 6.283, r = 26 + 56 * Math.sqrt(rnd()), x = MID + Math.cos(a) * r, z = MID + Math.sin(a) * r, l = Math.sin(x * .13 + 2) * Math.cos(z * .11) + rnd() * .8; if (l > .35 && offRoad(x, z) > 4.8) sod.push(x, z, rnd() * 6.283, .55 + rnd() * .5, rnd() < .84); }
  let sig = -1; const occ = new Uint8Array(128 * 128), cell = (x, z) => (z >> 1) * 128 + (x >> 1), size = k => k === 0 ? 4 : k === 8 || k === 9 || k === 11 ? 1 : 2;
  const walls = new Set(), wallAt = (x, z) => walls.has(x * 512 + z);
  const KIT = { 1: ['line', 'crates', 'wood', 'boards'], 2: ['wood', 'line', 'crates', 'boards'], 3: ['crates', 'tarp', 'drums', 'boards'], 4: ['drums', 'crates', 'boards', 'tarp'], 5: ['tarp', 'crates', 'boards', 'drums'], 6: ['drums', 'boards', 'crates', 'drums'], 7: ['drums', 'boards', 'drums', 'crates'] };
  const free = (x0, z0, x1, z1) => { for (let z = z0 + .5; z < z1; z += 1) for (let x = x0 + .5; x < x1; x += 1) if (occ[cell(x, z)]) return false; return true; };
  function buildings(d, n) {
    let s = 7; for (let i = 0; i < n; i++) { const o = i * 8; s = (s * 31 + d[o] * 512 + d[o+1] * 2 + d[o+2] * 7) % 2147483647; } if (s === sig) return; sig = s;
    walls.clear(); for (let i = 0; i < n; i++) if (d[i*8+2] === 8 || d[i*8+2] === 9) walls.add(d[i*8] * 512 + d[i*8+1]);
    occ.fill(0); for (let i = 0; i < n; i++) { const o = i * 8, q = size(d[o+2]); for (let a = 0; a < q; a++) for (let b = 0; b < q; b++) occ[cell(d[o] - q + a * 2 + 1, d[o+1] - q + b * 2 + 1)] = 1; }
    const L = {}, K = [...burnt], cab = []; let hq = null;
    for (let i = 0; i < n; i++) { const o = i * 8, x = d[o], z = d[o+1], k = d[o+2], h = hash(x, z); if (k === 0) hq = [x, z]; 
      // Every few metres of wall somebody has left a ladder, a lantern and spare ammunition on the inside.
      if ((k === 8 || k === 9) && h < .13) { const alongX = wallAt(x - 2, z) || wallAt(x + 2, z), alongZ = wallAt(x, z - 2) || wallAt(x, z + 2); if (alongX !== alongZ) { const c = alongX ? [0, z > MID ? -1 : 1] : [x > MID ? -1 : 1, 0], X = x + c[0] * 2, Z = z + c[1] * 2; if (free(X - 1, Z - 1, X + 1, Z + 1)) put(L, 'ladder', x + c[0] * 1.06, z + c[1] * 1.06, c[1] > 0 ? 0 : c[1] < 0 ? 3.1416 : c[0] > 0 ? -1.5708 : 1.5708, 1, 1, h * 5); } }
      // Broken stone, offcuts and torn sheet lie along the foot of the wall, on both sides of it.
      if (k === 8 || k === 9) { const h2 = hash(z + 3, x), a = h2 * 6.28, q = 1.75 + h * 1.1, sx = Math.sign(x - MID) || 1, sz = Math.sign(z - MID) || 1, out = h2 > .6 ? 1 : -1, X = x + (Math.abs(x - MID) > Math.abs(z - MID) ? sx * q * out : h - .5), Z = z + (Math.abs(x - MID) > Math.abs(z - MID) ? h - .5 : sz * q * out); if (h > .52 && !occ[cell(X, Z)]) put(L, h > .9 ? 'torn' : h > .8 ? 'stones' : 'bits', X, Z, a, h > .9 ? .42 : h > .8 ? .5 : .75 + h2 * .5, h > .9 ? .3 : h > .8 ? .45 : .8, h2, 0, .35); }
      if (k > 7 && k !== 10 && k < 12) continue;
      const w = size(k) * 1.0; K.push(x, z, h * 6.28, 2, w * 1.75, w * (1.4 + h * .5), .62, h);
      // Trodden paths, or wheel ruts for the works, down to the nearer road.
      if (k > 0 && k < 8) { const a = roadX(z) - x, b = roadZ(x) - z, r = Math.min(Math.abs(a), Math.abs(b)); if (r > 6 && r < 22) { const ax = Math.abs(a) < Math.abs(b), s = Math.sign(ax ? a : b), m = (r + 2) / 2, rut = k > 3 && k !== 5; K.push(x + (ax ? s * m : (h - .5)), z + (ax ? (h - .5) : s * m), (ax ? 0 : 1.5708) + (h - .5) * .12, rut ? 1 : 2, m - 1, rut ? 1.35 : .75, rut ? .75 : .6, h); } }
      if (k === 10) { put(L, 'nest', x, z, h * 6.28); continue; } if (!KIT[k]) continue;
      // One or two free sides get something leaning against them.
      let got = 0; const want = h > .35 ? 2 : 1; for (let j = 0; j < 4 && got < want; j++) { const sd = (j + (h * 4 | 0)) % 4, c = [[0, 1], [1, 0], [0, -1], [-1, 0]][sd]; if (!free(x + c[0] * 3 - 1 - Math.abs(c[1]), z + c[1] * 3 - 1 - Math.abs(c[0]), x + c[0] * 3 + 1 + Math.abs(c[1]), z + c[1] * 3 + 1 + Math.abs(c[0]))) continue;
        const kit = KIT[k][((h * 97 | 0) + got * 3 + j) % 4]; put(L, kit, x + c[0] * 1.98, z + c[1] * 1.98, [0, -1.5708, 3.1416, 1.5708][sd], .96, .96, hash(z + j, x)); got++; } }
    for (let a = 0; a < sod.length; a += 5) if (!occ[cell(sod[a], sod[a+1])] && Land.free(sod[a], sod[a+1], .6)) put(L, sod[a+4] ? 'grass' : 'bits', sod[a], sod[a+1], sod[a+2], sod[a+3], sod[a+3] * .55, sod[a+2] / 6.3);
    // Cables run from each generator to the nearest users.
    for (let i = 0; i < n; i++) { const o = i * 8; if (d[o+2] !== 6 && d[o+2] !== 7) continue; const near = []; for (let j = 0; j < n; j++) { const q = j * 8, k = d[q+2], r = Math.hypot(d[q] - d[o], d[q+1] - d[o+1]); if (j !== i && k !== 8 && k !== 9 && k !== 6 && k !== 7 && r < 17) near.push([r, d[q], d[q+1]]); } near.sort((a, b) => a[0] - b[0]); near.slice(0, 4).forEach((q, j) => strand(cab, [d[o] + (j % 2 ? .8 : -.8), .04, d[o+1] + 1], [q[1], .04, q[2] + .6], 0, .05, 14, .9)); }
    // Strings of bulbs from roof to roof between neighbours.
    const tied = new Map(), home = k => k === 1 || k === 2 || k === 3 || k === 5; for (let i = 0; i < n; i++) { const a = i * 8; if (!home(d[a+2])) continue; for (let j = i + 1; j < n; j++) { const b = j * 8, r = Math.hypot(d[a] - d[b], d[a+1] - d[b+1]); if (!home(d[b+2]) || r > 9.5 || hash(d[a] + d[b], d[a+1] + d[b+1]) > .42 || (tied.get(i) || 0) > 1 || (tied.get(j) || 0) > 1) continue; tied.set(i, (tied.get(i) || 0) + 1); tied.set(j, (tied.get(j) || 0) + 1);
      const y = k => k === 1 ? 2.3 : k === 2 ? 2.75 : 2.6, ya = y(d[a+2]), yb = y(d[b+2]), ux = (d[b] - d[a]) / r, uz = (d[b+1] - d[a+1]) / r, p = [d[a] + ux * 1.5, ya, d[a+1] + uz * 1.5], q = [d[b] - ux * 1.5, yb, d[b+1] - uz * 1.5]; strand(cab, p, q, .32, .018, 9); const m = Math.max(3, Math.round((r - 3) / .75)); for (let c = 1; c < m; c++) { const t = c / m; put(L, 'bulb', p[0] + (q[0]-p[0]) * t, p[2] + (q[2]-p[2]) * t, t * 5, 1, 1, .5, ya + (yb - ya) * t - 1.28 * t * (1 - t) - .1); } } }
    if (hq) { const [x, z] = hq, spot = [[6.2, -1, 0], [-6.2, 1, 0], [-1, -6.2, 1], [1, 6.2, 1]].find(([a, b, t]) => free(x + a - (t ? 4 : 1.9), z + b - (t ? 1.9 : 4), x + a + (t ? 4 : 1.9), z + b + (t ? 1.9 : 4))); if (spot) { put(L, 'truck2', x + spot[0], z + spot[1], (spot[2] ? 1.5708 : 0) + .04, .96); K.push(x + spot[0] + (spot[2] ? 7 : 0), z + spot[1] + (spot[2] ? 0 : 7), spot[2] ? .03 : 1.6, 1, 9, 1.5, .8, .3); }
      const pile = [[6.4, 6.4], [-6.4, 6.4], [6.4, -6.4], [-6.4, -6.4]].filter(([a, b]) => free(x + a - 2.2, z + b - 2.2, x + a + 2.2, z + b + 2.2) && !(spot && Math.hypot(a - spot[0], b - spot[1]) < 5)); pile.slice(0, 2).forEach(([a, b], i) => put(L, i ? 'supply2' : 'supply', x + a, z + b, a > 0 ? .2 : 3.3, .95)); }
    // Whatever is built on takes the wreckage away.
    wreck = wreck.filter(w => { const q = size(w.k) - .5; for (let z = w.z - q; z <= w.z + q; z += 1) for (let x = w.x - q; x <= w.x + q; x += 1) if (occ[cell(x, z)]) return false; return true; });
    base = pack(L); marks = K.slice(0, 8000); nCable = cab.length / 8; gl.bindBuffer(gl.ARRAY_BUFFER, I.c); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cab), gl.STATIC_DRAW);
  }
  // ---- Ruin ----
  function event(t, x, z, v) {
    if (t === 4) { if (wreck.length > 150) wreck.shift(); wreck.push({ x, z, k: v, life: -1, h: hash(x, z), age: 0 }); } else if (t === 16) for (const w of wreck) if (w.life < 0) w.life = 26 + w.h * 14;
  }
  function wreckage(dt) { const L = {}; for (let i = wreck.length; i--;) { const w = wreck[i]; w.age += dt; if (w.life >= 0 && (w.life -= dt) < 0) { wreck.splice(i, 1); continue; } const f = w.life < 0 ? 1 : Math.min(1, w.life / 9), r = Math.min(1, w.age * 5), y = -(1 - f) * 1.7, a = w.h * 6.28, k = w.k, s = k === 0 ? 2 : 1;
      if (k === 8) put(L, 'crush', w.x, w.z, (w.h > .5 ? 1.57 : 0) + (w.h - .5) * .7, 1, r * (.8 + .4 * w.h), w.h, y, .5); else if (k === 9) put(L, 'torn', w.x, w.z, a, 1.05, r, w.h, y, .45);
      else { put(L, 'rubble', w.x, w.z, a, (k === 11 ? .5 : k > 9 ? .8 : 1) * s, r * (k > 9 ? .7 : 1) * s * .95, w.h, y, .22); if (k > 9) put(L, 'torn', w.x + .3, w.z, a + 2, .8, r * .8, w.h, y, .4); } } return pack(L); }
  let ruin = {}, still = 0;
  // ---- Drawing ----
  // Small things are left out once a metre covers fewer pixels than this.
  const FINE = { grass: 8, nest: 10, wood: 10, crates: 10, drums: 10, line: 9, tarp: 9, boards: 11, ladder: 9, bulb: 6, branch: 8, bush: 6, bits: 11 };
  // Trees turn see-through while the dead walk under them, or when the camera looks closely at that spot. One value per 8 m of ground, eased over time.
  const thick = new Float32Array(1024), clear8 = new Float32Array(1024), TREE = { pine: 1, broad: 1, thin: 1 }; let tick = 0;
  function crowd(F) { if (tick++ % 6 === 0) { thick.fill(0); const d = F.horde; for (let i = 0, o = 0; i < F.nZ; i++, o += 6) { const c = (d[o+1] >> 3) * 32 + (d[o] >> 3); if (c >= 0 && c < 1024) thick[c]++; } }
    const cx = F.at ? F.at[0] : 0, cz = F.at ? F.at[1] : 0, look = view.cam.dist < 60 && F.playing ? .5 : 0; for (let c = 0; c < 1024; c++) { const x = (c & 31) * 8 + 4, z = (c >> 5) * 8 + 4, near = look && Math.hypot(x - cx, z - cz) < 15 ? look : 0, w = Math.max(near, Math.min(.72, thick[c] * .12)); clear8[c] += (w - clear8[c]) * .05; } }
  const vis = new Float32Array(9000 * 8); let list = [];
  function sift(set, o) {
    const { pl, vp, e } = view.cam, ppm = view.h * .5 * Math.hypot(vp[1], vp[5], vp[9]) / 15, q2 = ppm * ppm;
    for (const k in set) { const src = set[k], fk = M[FAR[k]] ? FAR[k] : 0, m = M[k], lim = FINE[k] ? (ppm * 15 / FINE[k] / (lite ? 1.6 : 1)) ** 2 : 1e9; if (!m || lim < 1e9 && e[1] > 6 && (e[1] - 6) ** 2 > lim) continue; /* too small even right below the camera */ for (let pass = 0; pass < (fk ? 2 : 1); pass++) { const start = o; for (let a = 0; a < src.length; a += 8) { const x = src[a], z = src[a+2], s = src[a+4], r = m.r * s, y = src[a+1] + Math.min(r * .5, 5);
        let ok = true; for (let c = 0; c < 16 && ok; c += 4) ok = pl[c]*x + pl[c+1]*y + pl[c+2]*z + pl[c+3] > -r; if (!ok || o >= 8999 || lim < 1e9 && (x-e[0])**2 + (y-e[1])**2 + (z-e[2])**2 > lim) continue; if (fk && ((x-e[0])**2 + (y-e[1])**2 + (z-e[2])**2 > q2) !== (pass > 0)) continue; for (let c = 0; c < 8; c++) vis[o*8+c] = src[a+c]; if (TREE[k]) vis[o*8+7] = x > 0 && z > 0 && x < 256 && z < 256 ? clear8[(z >> 3) * 32 + (x >> 3)] : 0; o++; } if (o > start) list.push([M[pass ? fk : k], start, o - start]); } }
    return o;
  }
  const bindAtlas = u => { gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.uAtlas, 8); };
  const run = (u, m, b, f, n) => { gl.uniform1i(u.uKind, m.g); gl.bindVertexArray(m.vao); attach(b, [4, 4], f * 32); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, m.i, n); };
  function draw(F) {
    crowd(F);
    if (wreck.some(w => w.age < 1 || w.life >= 0) || still !== wreck.length) { ruin = wreckage(F.dt); still = wreck.length; } list = []; let o = sift(land, 0); o = sift(base, o); o = sift(ruin, o);
    const pl = view.cam.pl; for (const s of Land.id ? [...slabs, ...town] : slabs) { let ok = o < 8900; for (let c = 0; c < 16 && ok; c += 4) ok = pl[c] * (s.x + (pl[c] > 0 ? 56 : -56)) + pl[c+1] * (pl[c+1] > 0 ? 20 : 0) + pl[c+2] * (s.z + (pl[c+2] > 0 ? 56 : -56)) + pl[c+3] > 0; if (!ok) continue; vis.set([s.x, 0, s.z, 0, 2, 2, 0, 0], o * 8);
      // Of a slab only the stretches that are in the picture: a few draws, gaps of under 900 points go along.
      const q = s.lots; let a = -1, b = 0; for (let i = 0; i < q.length; i += 6) { let see = true; for (let c = 0; c < 16 && see; c += 4) see = pl[c] * q[i] + pl[c+1] * q[i+1] + pl[c+2] * q[i+2] + pl[c+3] > -q[i+3]; if (!see) continue; if (a >= 0 && q[i+4] - b > 900) { list.push([{ vao: s.vao, i: a * 2, n: b - a, g: 0, leaf: false, town: s.town }, o, 1]); a = -1; } if (a < 0) a = q[i+4]; b = q[i+4] + q[i+5]; }
      if (a >= 0) list.push([{ vao: s.vao, i: a * 2, n: b - a, g: 0, leaf: false, town: s.town }, o, 1]); o++; }
    if (F.jet && M.jet) { vis.set([F.jet[0], F.jet[1], F.jet[2], F.jet[3], 1, 1, .4, 0], o * 8); list.push([M.jet, o, 1]); o++; }
    if (!o) return; up(I.v, vis, o * 8); let u = common(P.scen, F); bindAtlas(u); for (const [m, f, n] of list) if (!m.leaf && !m.town) run(u, m, I.v, f, n); if (Land.id && town.length) { u = common(P.town, F); gl.uniform1i(u.uAtlas, 8); gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, townT); gl.activeTexture(gl.TEXTURE0); for (const [m, f, n] of list) if (m.town) run(u, m, I.v, f, n); }
    u = common(P.leaf, F); bindAtlas(u); gl.disable(gl.CULL_FACE); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); for (const [m, f, n] of list) if (m.leaf) run(u, m, I.v, f, n); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.enable(gl.CULL_FACE);
  }
  const markBuf = new Float32Array(1400 * 8), SKIP = { bulb: 1, bits: 1, grass: 1, reed: 1, stones: 1, branch: 1, firs: 1, pineF: 1 };
  function shadows() {
    gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.viewport(0, 0, 2048, 2048); const u = P.scenSh.u; gl.useProgram(P.scenSh.p); gl.uniformMatrix4fv(u.uSh, false, uSh); gl.uniform1i(u.uKind, 0); bindAtlas(u); gl.disable(gl.CULL_FACE);
    for (const set of [land, base, wreckage(0)]) for (const k in set) if (!SKIP[k] && !(lite && FINE[k])) { const m = M[FAR[k]] || M[k]; if (!m) continue; up(I.s, set[k], set[k].length); gl.bindVertexArray(m.vao); attach(I.s, [4, 4]); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, m.i, set[k].length / 8); }
    for (const s of Land.id ? [...slabs, ...town] : slabs) { up(I.s, new Float32Array([s.x, 0, s.z, 0, 2, 2, 0, 0]), 8); gl.bindVertexArray(s.vao); attach(I.s, [4, 4]); gl.drawElementsInstanced(gl.TRIANGLES, s.n, gl.UNSIGNED_SHORT, 0, 1); }
  }
  function over(F) {
    let m = marks.length; markBuf.set(marks); const add = (...v) => { if (m + 8 <= markBuf.length) { markBuf.set(v, m); m += 8; } }; for (const w of wreck) { const f = w.life < 0 ? 1 : Math.min(1, w.life / 9), s = w.k === 0 ? 8 : w.k === 8 || w.k === 9 || w.k === 11 ? 2.3 : 4.2; add(w.x, w.z, w.h * 6.28, 0, s, s, .9 * f, w.h); } if (F.jet) { const h = F.jet[1], l = typeof Weather === 'object' ? Weather.now.dir : [-.555, .62, .555], q = h / Math.max(.35, l[1]); add(F.jet[0] - l[0] * q, F.jet[2] - l[2] * q, F.jet[3], 3, 9, 7, .5, 0); }
    for (let i = 0, d = F.air, n = F.nAir | 0; i < n; i++) { const a = i * 6, h = d[a+1], l = Weather.now.dir, q = h / Math.max(.45, l[1]); if (h > 3) d[a+4] === 1 ? add(d[a] - l[0] * q, d[a+2] - l[2] * q, d[a+3], 3, 8.5, 8.5, .6, 0) : add(d[a] - l[0] * q, d[a+2] - l[2] * q, 0, 0, 1.3, 1.3, .62, .3); }
    if (m) { common(P.mark, F); up(I.m, markBuf, m); gl.bindVertexArray(vMark); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m / 8); }
    if (nWire + nCable) { const u = common(P.wire, F); gl.uniform2f(u.uPx, view.w * .5, view.h * .5); if (nCable) { gl.bindVertexArray(vCable); gl.drawArrays(gl.TRIANGLES, 0, nCable); } gl.bindVertexArray(vWire); gl.drawArrays(gl.TRIANGLES, 0, nWire); }
  }
  return { props, buildings, event, reset() { wreck = []; ruin = {}; sig = -1; }, shadows, draw, over };
}
