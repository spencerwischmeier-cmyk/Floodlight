// The dead: walkers, runners, brutes, bloaters, spitters, climbers, screamers, armoured ones, corpses and gibs; the bosses are at the end of the file. Meshes, poses and colours come from tools/bake_horde.py.
Art.want('horde', 'art/horde.webp', 'SRGB8_ALPHA8'); Art.then('horde', raw => Rig(HORDE, raw));
// Works out the posed points of a baked crowd: art/horde.bin and art/crew.bin hold bones and weights, the shaders want one row of points per pose.
// Table texture: 2048 wide, one column per vertex; vertices past 2048 go on to the next block of rows.
function Rig(H, raw) {
  const nb = 22 + H.x, up = [-1,0,1,2,3,4, 3,6,7,8,0,10,11,12, 3,14,15,16,0,18,19,20], v = H.v, R = H.r; let o = 0;
  const take = (T, n) => { const a = new T(raw, o, n); o += n * T.BYTES_PER_ELEMENT; return a; };
  const heads = take(Float32Array, H.b * 66), pos = take(Int16Array, v * 3), uv = take(Uint16Array, v * 2), idx = take(Uint16Array, H.i), q = [], hips = [];
  for (let b = 0; b < H.b; b++) q.push([take(Int16Array, R * 88), H.x ? take(Int16Array, R * H.x * 7) : null]); for (let b = 0; b < H.b; b++) hips.push(take(Int16Array, R * 3));
  const nr = take(Uint8Array, v * 2), sa = take(Uint8Array, v * 2), bo = take(Uint8Array, v * 3), we = take(Uint8Array, v * 3), W = 2048, pages = Math.ceil(v / W), M = new Float32Array(nb * 12), P = new Float32Array(66);
  let out = new Uint16Array(W * pages * R * 4); // let go once it is on the GPU
  const N = new Float32Array(v * 3), V = new Float32Array(v * 3); for (let i = 0; i < v; i++) { const x = nr[i*2] / 127.5 - 1, z = nr[i*2+1] / 127.5 - 1; let a = x, c = z; const y = 1 - Math.abs(x) - Math.abs(z); if (y < 0) { a = (1 - Math.abs(z)) * (x < 0 ? -1 : 1); c = (1 - Math.abs(x)) * (z < 0 ? -1 : 1); } N[i*3] = a; N[i*3+1] = y; N[i*3+2] = c; for (let k = 0; k < 3; k++) V[i*3+k] = pos[i*3+k] / 8192; }
  const turn = (m, a, k) => { let x = a[k], y = a[k+1], z = a[k+2], w = a[k+3]; const l = 1 / (Math.hypot(x, y, z, w) || 1); x *= l; y *= l; z *= l; w *= l; M[m] = 1-2*(y*y+z*z); M[m+1] = 2*(x*y-z*w); M[m+2] = 2*(x*z+y*w); M[m+4] = 2*(x*y+z*w); M[m+5] = 1-2*(x*x+z*z); M[m+6] = 2*(y*z-x*w); M[m+8] = 2*(x*z-y*w); M[m+9] = 2*(y*z+x*w); M[m+10] = 1-2*(x*x+y*y); };
  for (let b = 0; b < H.b; b++) { const m = H.m[b], v0 = m[2], v1 = m[6] + m[7], h = heads.subarray(b * 66, b * 66 + 66), [bq, bx] = q[b];
    for (let r = 0; r < R; r++) {
      for (let j = 0; j < 22; j++) { const a = j * 12, k = up[j], c = k * 12; turn(a, bq, (r * 22 + j) * 4); for (let i = 0; i < 3; i++) { P[j*3+i] = k < 0 ? hips[b][r*3+i] / 8192 : P[k*3+i] + M[c+i*4] * (h[j*3] - h[k*3]) + M[c+i*4+1] * (h[j*3+1] - h[k*3+1]) + M[c+i*4+2] * (h[j*3+2] - h[k*3+2]); M[a+i*4+3] = P[j*3+i] - M[a+i*4] * h[j*3] - M[a+i*4+1] * h[j*3+1] - M[a+i*4+2] * h[j*3+2]; } }
      for (let e = 0; e < H.x; e++) { const a = (22 + e) * 12, k = (r * H.x + e) * 7; if (bx[k] || bx[k+1] || bx[k+2] || bx[k+3]) turn(a, bx, k); else M.fill(0, a, a + 12); for (let i = 0; i < 3; i++) M[a+i*4+3] = bx[k+4+i] / 8192 || 0; }
      for (let i = v0; i < v1; i++) { const x = V[i*3], y = V[i*3+1], z = V[i*3+2], nx = N[i*3], ny = N[i*3+1], nz = N[i*3+2]; let X = 0, Y = 0, Z = 0, A = 0, B = 0, D = 0;
        for (let k = 0; k < 3; k++) { const w = we[i*3+k] / 255; if (!w) break; const a = bo[i*3+k] * 12; X += w * (M[a]*x + M[a+1]*y + M[a+2]*z + M[a+3]); Y += w * (M[a+4]*x + M[a+5]*y + M[a+6]*z + M[a+7]); Z += w * (M[a+8]*x + M[a+9]*y + M[a+10]*z + M[a+11]); A += w * (M[a]*nx + M[a+1]*ny + M[a+2]*nz); B += w * (M[a+4]*nx + M[a+5]*ny + M[a+6]*nz); D += w * (M[a+8]*nx + M[a+9]*ny + M[a+10]*nz); }
        const l = 1 / (Math.abs(A) + Math.abs(B) + Math.abs(D) + 1e-6); A *= l; D *= l; if (B < 0) { const s = A; A = (1 - Math.abs(D)) * (A < 0 ? -1 : 1); D = (1 - Math.abs(s)) * (D < 0 ? -1 : 1); }
        const t = (((i >> 11) * R + r) * W + (i & 2047)) * 4, c = u => u < 0 ? 0 : u > 65535 ? 65535 : u; out[t] = c((X + 5) * 6553.5 + .5); out[t+1] = c((Y + 5) * 6553.5 + .5); out[t+2] = c((Z + 5) * 6553.5 + .5); out[t+3] = Math.round((A * .5 + .5) * 255) | Math.round((D * .5 + .5) * 255) << 8; } } }
  const uvs = new Uint16Array(v * 4); for (let i = 0; i < v; i++) { uvs[i*4] = uv[i*2]; uvs[i*4+1] = uv[i*2+1]; let b = 0, w = 0; for (let k = 0; k < 3; k++) if (we[i*3+k] > w) { w = we[i*3+k]; b = bo[i*3+k]; } uvs[i*4+2] = sa[i*2] | (b === 5 && N[i*3+2] - .5 * N[i*3+1] < .22 ? 5 : b === 4 || b === 5 ? 1 : b === 8 || b === 9 || b === 16 || b === 17 ? 2 : b === 3 || b === 6 || b === 7 || b === 14 || b === 15 ? 3 : b > 9 && b < 22 && b !== 14 ? 4 : 0) << 8; uvs[i*4+3] = sa[i*2+1] * 257; }
  // Where a lost limb ends: the points nearest to the elbows, the neck and the hips, for the fine and the plain model of each body.
  const stumps = H.m.map((m, b) => [2, 6].map(k => [8, 16, 4, 10, 18].map(j => { let q = 0, d = 9; for (let i = m[k]; i < m[k] + m[k+1]; i++) { const e = Math.hypot(V[i*3] - heads[b*66+j*3], V[i*3+1] - heads[b*66+j*3+1], V[i*3+2] - heads[b*66+j*3+2]); if (e < d) { d = e; q = i; } } return q; })));
  const table = unit => { const gl = Art.gl, near = [gl.NEAREST, gl.CLAMP_TO_EDGE], t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16UI, W, pages * R, 0, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT, out); out = null;
    for (const [k, f] of [[gl.TEXTURE_MIN_FILTER, near[0]], [gl.TEXTURE_MAG_FILTER, near[0]], [gl.TEXTURE_WRAP_S, near[1]], [gl.TEXTURE_WRAP_T, near[1]]]) gl.texParameteri(gl.TEXTURE_2D, k, f); return t; };
  const atlas = (unit, had) => { const gl = Art.gl, t = had?.t || gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (!had) gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([90, 90, 80, 255]));
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  // The high byte of the third number says which part of the body it is: 1 head, 2 forearm and hand, 3 shoulders, 4 legs, 5 hair or helmet.
  // Reads a posed vertex; at() and nrm() unpack it. moon1 is a single shadow lookup.
  const GLSL = `uniform highp usampler2D uAnim;
uvec4 pose(int r){ return texelFetch(uAnim, ivec2(gl_VertexID & 2047, (gl_VertexID >> 11) * ${R} + r), 0); }
vec3 at(uvec4 q){ return vec3(q.xyz) * (10.0 / 65535.0) - 5.0; }
vec3 nrm(uint w){ vec2 e = vec2(float(w & 255u), float(w >> 8u)) / 127.5 - 1.0; vec3 n = vec3(e.x, 1.0 - abs(e.x) - abs(e.y), e.y); if (n.y < 0.0) n.xz = (1.0 - abs(n.zx)) * vec2(n.x < 0.0 ? -1.0 : 1.0, n.z < 0.0 ? -1.0 : 1.0); return n; }
float moon1(vec3 p){ vec3 q = (uSh * vec4(p, 1.0)).xyz * 0.5 + 0.5; q.z -= 0.0016; return textureLod(uShadow, q, 0.0); }
`;
  return { uvs, idx, table, atlas, GLSL, stumps };
}

// Puts the triangles from..from + n of an index list in an order in which neighbours follow each other: the card then works out each vertex about once instead of twice (Sander, Nehab, Barczak: Tipsify).
function woven(ix, from, n) {
  const src = ix.slice(from, from + n); let lo = 65535, hi = 0; for (let i = 0; i < n; i++) { if (src[i] < lo) lo = src[i]; if (src[i] > hi) hi = src[i]; } const m = hi - lo + 1, K = 16;
  const first = new Int32Array(m + 1), live = new Int32Array(m), seen = new Int32Array(m), tri = new Int32Array(n), done = new Uint8Array(n / 3), dead = []; for (let i = 0; i < n; i++) live[src[i] - lo]++; for (let v = 0; v < m; v++) first[v+1] = first[v] + live[v];
  const at = first.slice(); for (let i = 0; i < n; i++) tri[at[src[i] - lo]++] = i / 3 | 0; let o = from, now = K + 1, scan = 0, f = src[0] - lo;
  while (f >= 0) { const ring = []; for (let j = first[f]; j < first[f+1]; j++) { const t = tri[j]; if (done[t]) continue; done[t] = 1; for (let k = 0; k < 3; k++) { const v = src[t*3+k] - lo; ix[o++] = v + lo; ring.push(v); dead.push(v); live[v]--; if (now - seen[v] > K) seen[v] = now++; } }
    let top = -1; f = -1; for (const v of ring) if (live[v]) { const q = now - seen[v] + 2 * live[v] <= K ? now - seen[v] : 0; if (q > top) { top = q; f = v; } }
    while (f < 0 && dead.length) { const v = dead.pop(); if (live[v]) f = v; } while (f < 0 && scan < m) { if (live[scan]) f = scan; else scan++; } }
}

function Horde(C) {
  const { gl, P, prog, buf, attach, sprite, dyn, up, common, view } = C, H = HORDE, rig = Art.geo.horde, NB = H.b;
  // Rows of the pose table: gait A, gait B, clawing, reaching over the top, falling back, falling forward, sinking to the knees, broken.
  const WK = H.walk, AT = H.atk, FL = H.fall, R_ATK = WK * 2, R_FALL = R_ATK + AT * 2, R_DEAD = R_FALL + FL * 3;
  // Bodies: 0 jacket, 1 office, 2 hoodie, 3 brute, 4 bloater, 5 road worker, 6 soldier, 7 woman, 8 firefighter, 9 farmer, 10 doctor, 11 jogger, 12 spitter, 13 climber, 14 screamer, 15 armoured.
  const WALKERS = [0, 1, 5, 6, 7, 8, 9, 10, 11, 0, 1, 6, 9], RUNNERS = [2, 11, 2, 6, 7], SHARE = [.5, .12, .5, .4, .4, .5, 0, 0, .45, .45, .12, 0, 0, 0, 0, 0], fr = x => x - Math.floor(x);
  // Which body each of the special kinds wears: brute, bloater, spitter, climber, screamer, armoured. The bosses (8, 9) are drawn by Titans.
  const WEAR = [0, 0, 3, 4, 12, 13, 14, 15];
  const bodyOf = (kind, seed) => kind > 1 ? WEAR[kind] : kind ? RUNNERS[fr(seed * 57.3) * 5 | 0] : WALKERS[fr(seed * 57.3) * 13 | 0];
  // How far a falling body has turned from where it looked to where the blow sends it. iB.x: that heading.
  const TURN = `float turned(){ float fw = floor(iC.z * 0.5 + 0.25), g = iC.z - 2.0 * fw; fw = min(fw, 1.0); float d = iB.x - iC.y + 3.14159 * (1.0 - fw); d = atan(sin(d), cos(d)); return d * (1.0 - smoothstep(1.7, 2.4, abs(d))) * smoothstep(0.05, 0.85, g); }`;
  // Shared by the living and the fallen: pack light and fog so that the pixel only reads the atlas.
  const HEAD = `layout(location=0) in vec4 aV; layout(location=4) in vec3 iA; layout(location=5) in vec3 iB; uniform vec4 uKind; uniform vec4 uGait; out vec2 vUV; out vec3 vL, vE, vS, vF; out float vY; float red = 0.0, torn = 0.0; int VID; uniform int uStump[5];
${rig.GLSL.replaceAll('gl_VertexID', 'VID')}
// Lost limbs: every point of the limb moves to the stump. The dead have lost more than the living: more runs 0 to 1.
void maim(float seed, float more){ VID = gl_VertexID; if (uGait.w > 0.5) return; float q = floor((aV.z * 65535.0 + 0.5) / 256.0), a = fract(seed * 211.3), b = fract(seed * 307.9); int side = fract(aV.x * 8.0) > 0.5 ? 0 : 1;
  if (q == 2.0 && (side == 0 ? a < 0.07 + 0.20 * more : a > 0.93 - 0.20 * more)) { VID = uStump[side]; torn = 1.0; } else if (more > 0.5 && (q == 1.0 || q == 5.0) && b < 0.12) { VID = uStump[2]; torn = 1.0; } else if (more > 0.5 && q == 4.0 && (side == 0 ? b > 0.90 : b > 0.80 && b < 0.92)) { VID = uStump[3 + side]; torn = 1.0; } }
const vec3 CLOTH[12] = vec3[12](vec3(0.030,0.046,0.088), vec3(0.125,0.045,0.022), vec3(0.062,0.072,0.030), vec3(0.105,0.018,0.022), vec3(0.150,0.098,0.030), vec3(0.055,0.070,0.086), vec3(0.030,0.030,0.034), vec3(0.200,0.190,0.160), vec3(0.036,0.068,0.125), vec3(0.075,0.047,0.028), vec3(0.030,0.078,0.070), vec3(0.135,0.102,0.064));
// What it wears: tint goes over the atlas, flat_ is added under it so that a body keeps one clear colour from far off. Skin is pale and dead, hands are bloody.
void dress(float m, float h, float h2, float h3, out vec3 tint, out vec3 flat_, out float part){ float z = aV.z * 65535.0 + 0.5; part = floor(z / 256.0); float skin = min((z - part * 256.0) / 250.0, 1.0), low = step(3.5, part) * step(part, 4.5), k = fract(h * 3.7 + low * (0.37 + h2));
  if (m > 11.5) { tint = vec3(0.50 + 0.08 * h); flat_ = vec3(0.0); return; } // the special ones keep their own colours
  vec3 c = CLOTH[int(k * 11.99)] * (0.45 + 0.35 * h3); c = mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, 0.60) * mix(1.0, 0.55, low); vec3 s = mix(vec3(0.108,0.142,0.122), vec3(0.168,0.152,0.124), h2) * (0.62 + 0.45 * h3);
  if (m > 9.5 && m < 10.5) c = low > 0.5 ? c : vec3(0.135,0.140,0.130); else if (m > 4.5 && m < 5.5) c = low > 0.5 ? c : vec3(0.105,0.043,0.018); else if (m > 7.5 && m < 8.5) c = mix(vec3(0.085,0.066,0.030), vec3(0.035,0.030,0.026), low); else if (m > 5.5 && m < 6.5) c = vec3(0.038,0.046,0.024) * (1.0 - 0.3 * low);
  if (m > 2.5 && m < 3.5) { c = vec3(0.095,0.092,0.076) * (1.0 - 0.75 * low); s = vec3(0.170,0.162,0.138); } else if (m > 3.5 && m < 4.5) { c = mix(vec3(0.050,0.066,0.017), vec3(0.030,0.029,0.017), low); s = vec3(0.092,0.125,0.040); }
  if (part > 4.5 && m != 3.0) { float g = fract(h * 11.3 + h2 * 3.1); vec3 y = m == 5.0 ? vec3(0.16,0.13,0.08) : m == 6.0 ? vec3(0.030,0.036,0.020) : m == 8.0 ? vec3(0.035,0.030,0.026) : g < 0.48 ? vec3(0.016,0.013,0.011) : g < 0.72 ? vec3(0.046,0.026,0.014) : g < 0.86 ? vec3(0.075,0.075,0.072) : s * 0.75; s = y; } // hair or a helmet above a pale face
  if (part > 1.5 && part < 2.5) s = mix(s, vec3(0.052,0.0095,0.007), 0.85 * smoothstep(0.25, 0.55, fract(h * 7.3 + h3 * 2.1)));
  flat_ = mix(c, s, skin); tint = flat_ * (m > 4.5 ? 9.0 : 12.0) + (m > 4.5 ? 0.45 : 0.25); flat_ *= 0.62; }
// fog() and lit() of render.js, sharing one look at the lamps: haze() gives what the air adds, and in w how much of the colour is left.
vec4 haze(vec3 p, vec3 l){ float d = distance(p, uEye), far = length(p.xz - 128.0); vec4 q = vec4(0, 0, 0, 1);
  if (uWx.z > ${C.lite ? '0.2' : '0.03'}) { float k = min(uWx.z * exp(-max(p.y - 0.2, 0.0) * 0.85) * smoothstep(14.0, 84.0, far) * mix(0.42, 1.0, smoothstep(22.0, 90.0, d)) * (0.18 + 1.25 * smoothstep(0.26, 0.76, textureLod(uNoise, p.xz * 0.0085 + uTime * vec2(0.0042, 0.0017), 0.0).r)), 0.80); q = vec4((uAir * 1.7 + uTop * 0.35 + uSun * 0.05 + l * 0.055) * k, 1.0 - k); }
  float k = thick(d, far); return vec4(mix(q.rgb, airc(p), k), q.a * (1.0 - k)); }
vec3 shone(vec3 n, vec3 p, float sh, vec3 l){ vec3 g = vec3(0.0); float a = 1.0;
  if (uWx.x > 0.02) { float w = uWx.x * smoothstep(0.35, 0.95, n.y); a = 1.0 - 0.30 * uWx.x; float f = 0.10 + 0.6 * pow(1.0 - max(dot(n, normalize(uEye - p)), 0.0), 4.0); g = w * f * (uTop * 1.6 + l * 0.35 + uSun * sh * 0.25); }
  return a * (sky(n) + uSun * max(dot(n, L), 0.0) * sh + l * facing(n, p)) + g; }
void pack(vec3 c, vec3 f, vec3 e, vec3 w, vec3 l){ vec4 q = haze(w, l); vL = c * q.a; vF = f * q.a; vE = e * q.a + q.rgb; }
void shine(vec3 n, vec3 w, float sh, float wet, vec3 l){ // Wet blood catches the moon and the lamps; eyes throw lamp light back.
  vec3 v = normalize(uEye - w); float s = max(dot(n, normalize(v + L)), 0.0); s *= s; s *= s; s *= s; float g = 1.0 - max(dot(n, v), 0.0);
  g *= g; vS = red > 0.5 ? vec3(-1.0) : (moonc() * s * sh * 0.14 + l * (0.02 * s + 0.16 * g * g)) * wet; vY = (0.55 + 3.4 * min(l.g, 0.8)) * (1.0 - uDay) * smoothstep(0.0, 0.5, dot(n, v)); }
`, FRAG = `uniform sampler2D uAtlas; in vec2 vUV; in vec3 vL, vE, vS, vF; in float vY; uniform float uBias; out vec4 o; void main(){ vec4 t = texture(uAtlas, vUV, uBias); float y = smoothstep(0.38, 0.2, t.a); float b = min((1.0 - t.a) * 2.0, 1.0); float q = dot(t.rgb, vec3(0.35,0.50,0.15)); vec3 c = t.rgb * mix(vL, vec3(dot(vL, vec3(0.34))), b * 0.8) + mix(vF, vec3(0.165,0.022,0.014) * (vF.r + vF.g + vF.b), b) * min(0.26 + q * 12.0, 2.1) + vE + max(vS, 0.0) * (1.0 - t.a) * (1.0 - y) + (vS.x < 0.0 ? vec3(2.6, 0.16, 0.05) : vec3(1.0, 0.80, 0.45)) * max(vY, 0.0) * y; // a furious one has red eyes
  if (vY < 0.0) { float n = textureLod(uNoise, vUV * vec2(7.0, 10.0), 0.0).r, k = textureLod(uNoise, vUV * vec2(4.0, 5.0) - vec2(0.0, uTime * 0.05), 1.0).r; c += vec3(1.25, 0.21, 0.016) * -vY * (1.0 - smoothstep(0.0, 0.045, abs(n - 0.5))) * smoothstep(0.42, 0.62, k); } // embers in cracks of charred cloth
  o = vec4(c, 1.0); }`;
  // How one of the living stands and moves: from its row and the pose table to w, a point in the world. Bodies and eyes share it.
  const MOVE = `float look = iB.z, act = floor(look / 1024.0); look -= act * 1024.0; float cold = step(512.0, look); look -= cold * 512.0; float over = step(256.0, look); look -= over * 256.0; float fury = step(128.0, look); look -= fury * 128.0; float stun = step(64.0, look); look -= stun * 64.0; float fire = step(32.0, look); look -= fire * 32.0; float bite = step(16.0, look); look -= bite * 16.0;
  float seed = iB.y, h = fract(seed * 13.7), h2 = fract(seed * 29.3), h3 = fract(seed * 71.9), h4 = fract(seed * 101.3), h5 = fract(seed * 151.7), brute = step(2.5, uKind.x) * step(uKind.x, 3.5), bloat = step(3.5, uKind.x) * step(uKind.x, 4.5);
  float run = step(0.5, look) * step(look, 1.5), gB = uKind.x > 5.5 ? max(run, step(1.0 - uGait.x, h4)) : step(1.0 - uGait.x, h4), crawl = gB * uGait.z, high = step(0.55, h5) * (1.0 - brute); bite *= 1.0 - crawl;
  float t = uTime * (1.0 - stun) * (0.8 + seed * 0.4) * (1.0 + 0.45 * fury) * (1.0 - 0.5 * cold), n0 = bite > 0.5 ? ${AT}.0 : ${WK}.0, ph = t * (bite > 0.5 ? mix(1.5 + 0.4 * h, 1.0, brute) : gB > 0.5 ? uKind.z : uKind.y) + seed * 40.0, f = fract(ph + (1.0 - bite) * mix(0.11, 0.03, run) * (0.3 + h3) * sin(6.2832 * (ph + h))) * n0, a = min(floor(f), n0 - 1.0), b = a + 1.0 < n0 ? a + 1.0 : 0.0; f -= a;
  int r0 = bite > 0.5 ? ${R_ATK} + int(high) * ${AT} : int(gB) * ${WK}; 
  if (act > 0.5) { f = (act - 1.0) / 18.0; a = floor(f); f -= a; b = min(a + 1.0, ${WK - 1}.0); if (uKind.x == 13.0 && a > ${WK - 2}.5) b = 0.0; r0 = ${WK}; }
  uvec4 A = pose(r0 + int(a)), B = pose(r0 + int(b));
  vec3 p = mix(at(A), at(B), f), n = normalize(mix(nrm(A.w), nrm(B.w), f)); float up1 = clamp(p.y / uKind.w, 0.0, 1.0);
  float tall = 0.85 + 0.29 * h3; p *= tall; p.xz *= 0.88 + 0.30 * h2; p.x += sin(t * 2.1 + seed * 50.0) * 0.04 * p.y * (1.0 - bite);
  // Each holds itself in its own way: bent, crooked, rolling from side to side; runners lean into it. Now and then one trips and catches itself.
  float trip = max(sin(uTime * (0.55 + 0.5 * h2) + seed * 91.0), 0.0); trip *= trip; trip *= trip; trip *= trip; trip *= trip; trip *= (1.0 - bite) * (1.0 - crawl) * (1.0 - over) * step(0.3, h4) * (1.0 - step(0.5, act)) * (1.0 - stun); float bow = (1.0 - bite) * (1.0 - crawl) * (1.0 - step(0.5, act)) * up1 * up1 * uKind.w * 0.57;
  p.z += bow * (mix(0.30 * (h5 - 0.40), 0.10 + 0.14 * h5, run) + 0.42 * trip); p.x += bow * (0.36 * (h4 - 0.5) + (0.05 + 0.10 * h3) * sin(6.2832 * ph) * (1.0 - run) + 0.25 * trip * (h - 0.5)); p.y *= 1.0 - 0.20 * trip;
  float puffy = (up1 - 0.56) * 6.5; p.xz *= 1.0 + exp(-puffy * puffy) * (bloat * (0.05 + 0.05 * sin(uTime * 2.3 + seed * 30.0)) + (1.0 - bloat) * (1.0 - brute) * (0.30 * step(0.84, h4) - 0.10 * step(h4, 0.25)));
  // At the wall: lean in, and a few scramble up over the others.
  float climb = bite * step(0.74, h5) * (1.0 - brute) * (1.0 - bloat) * smoothstep(-0.2, 0.7, sin(uTime * 0.55 + seed * 70.0)); p.z += bite * (0.10 + 0.34 * up1 + 0.35 * climb) * (1.0 - 0.5 * brute); p.y += climb * (0.55 + 0.35 * h2 + 0.08 * sin(uTime * 7.0 + seed * 50.0));
  p.xz += stun * sin(uTime * vec2(71.0, 83.0) + seed * 90.0 + p.y * 9.0) * 0.045 * up1;
  p.xz += fury * sin(uTime * vec2(37.0, 43.0) + seed * 80.0 + p.y * 3.0) * 0.022 * up1;
  vec2 d = vec2(iA.z, iB.x); float len = length(d); d /= max(len, 0.0001); p.y += max(len - 1.0, 0.0); float q = ((h - 0.5) * 0.5 + sin(uTime * 0.7 + seed * 60.0) * 0.12) * (1.0 - over) * (1.0 - 0.7 * uGait.w); d = vec2(d.x * cos(q) + d.y * sin(q), d.y * cos(q) - d.x * sin(q));
  vec3 w = vec3(p.x * d.y + p.z * d.x + iA.x, p.y, -p.x * d.x + p.z * d.y + iA.y); n = vec3(n.x * d.y + n.z * d.x, n.y, -n.x * d.x + n.z * d.y);`;
  // uKind: body, loops a second of gait A and B, height. uGait: share of gait B, is far, crawls in gait B, is a special one.
  // A special one brings two things more: from 1024 up the look says which row of its own act it is in, and the length of its heading is 1 plus its height above the ground (climbers).
  P.horde = prog(`${HEAD}
void main(){ maim(iB.y, 0.0); ${MOVE}
  vec3 lm = lamp(w); float sh = moon1(vec3(iA.x, 0.9, iA.y)), rim = 1.0 - max(dot(n, normalize(uEye - w)), 0.0); rim *= rim;
  // Lamps and moon model it: head and shoulders bright, legs lost in the dark, a rim of moonlight on the side that faces it.
  float night = 1.0 - uDay, dim = night / (1.0 + 7.0 * lm.g), crown = smoothstep(0.42, 0.92, up1), up2 = smoothstep(-0.1, 0.8, n.y); vec3 dye, base, moon = uSun * 0.60 + uTop * 1.70; float part; dress(uKind.x, h, h2, h3, dye, base, part); if (torn > 0.5) { dye = vec3(1.3, 0.16, 0.12); base = vec3(0.05, 0.006, 0.005); }
  float small = smoothstep(48.0, 105.0, distance(uEye, w)) * (1.0 - uGait.w), bare = step(0.5, part) * step(part, 2.5), calm = smoothstep(32.0, 62.0, distance(uEye, w)) * (1.0 - uGait.w), hand = step(1.5, part) * bare, pale = 1.0 - bare * (0.30 * (1.0 - uGait.w) * (1.0 - calm) + 0.45 * small * hand + (0.42 - 0.20 * calm) * dim * (1.0 - uGait.w)); pale *= mix(1.0, pow(0.62 / max(dot(dye, vec3(0.30,0.59,0.11)), 0.15), 0.6), calm * (1.0 - bare)); dye *= pale; base *= pale; // from afar each is one figure: shirt and trousers of like brightness, the head a little lighter. // far off and in the dark bare heads and hands would look like salt: a far crowd is a dark mass with soft tops
  vec3 c = shone(n, w, sh, lm) * (mix(1.55, 1.10, uDay) + mix(1.5, 0.5, uDay) * rim) * mix(mix(0.38 + 0.20 * calm, 0.70, uDay), mix(1.45 - 0.30 * calm, 1.20, uDay), crown);
  c *= 1.0 / (1.0 + 0.35 * lm.g); c *= (1.0 + dim * (1.15 - 0.75 * small + 0.9 * uGait.w)) * (1.12 + 0.20 * small) * mix(0.34, 1.0, aV.w) * mix(1.0, 0.06, fire); // out in the dark the special ones still have to be told apart
  float fl = 0.5 + 0.5 * sin(uTime * 17.0 + seed * 60.0 - p.y * 9.0 + p.x * 15.0) * sin(uTime * 9.0 + p.z * 17.0 - p.y * 5.0 + seed * 20.0);
  vec3 e = fire * vec3(1.0,0.24,0.03) * fl * fl * fl * (0.15 + 0.85 * up1) * (0.10 + 1.15 * rim) + stun * vec3(0.05,0.17,0.40) * step(0.55, fract(uTime * 13.0 + seed * 9.0 + p.y * 0.7)) * (0.08 + 0.8 * rim) + bloat * vec3(0.006,0.009,0.002) * (0.6 + 0.4 * sin(uTime * 2.3 + seed * 30.0)) * smoothstep(0.3, 0.55, up1) * smoothstep(0.85, 0.6, up1);
  vUV = aV.xy; vS = vec3(0.0); vY = 0.0; red = fury; if (uGait.y < 0.5) { shine(n, w, sh, 1.0, lm); vY *= 1.0 + fury; } if (fire > 0.5) { vY = -(0.5 + 0.9 * fl) * smoothstep(0.35, 0.75, up1); e *= vec3(0.30, 0.20, 0.10); }
  e += moon * dim * (1.0 - 0.62 * small) * (1.0 - 0.30 * bare * (1.0 - uGait.w)) * (0.45 + 0.55 * sh) * crown * (rim * (0.11 + rim * (0.14 + 0.80 * smoothstep(-0.1, 0.8, dot(n, L)))) + 0.022 * up2 * step(0.5, part) * step(part, 3.5)) * (1.0 + 0.6 * uGait.w) * (1.0 - fire);
  e += moon * calm * (1.0 - uDay) * (1.0 - fire) * rim * (0.05 + 0.22 * rim) * (0.35 + 0.65 * sh) * smoothstep(0.15, 0.7, up1); // the moon draws its edge, in lamp light too
  if (uGait.w > 0.5) e += (uKind.x < 12.5 ? vec3(0.10,0.20,0.02) : uKind.x < 13.5 ? vec3(0.03,0.13,0.22) : uKind.x < 14.5 ? vec3(0.22,0.21,0.18) : vec3(0.22,0.085,0.02)) * rim * (0.25 + 0.75 * up1) * mix(1.0, 0.7, uDay) * (1.0 - fire); // each special kind has an edge of its own colour
  e += fury * vec3(0.10,0.008,0.004) * (0.03 + rim) * up1 * (1.0 - 0.6 * uDay);
  if (cold > 0.5) { float ice = 0.42 + 0.58 * smoothstep(-0.2, 0.7, n.y + 0.5 * sin(p.x * 31.0 + p.y * 23.0 + seed * 40.0) * sin(p.z * 29.0 - p.y * 17.0)); vec3 k = c; e += k * vec3(0.34,0.52,0.72) * ice * 0.30 + rim * vec3(0.03,0.08,0.15); c *= vec3(0.50,0.62,0.80); }
  pack(c * dye, c * base, e, w, lm); gl_Position = uVP * vec4(w, 1.0); }`, FRAG);
  // The fallen. iC: seed of the living body, the way it faced, progress of the fall (plus 2 when it goes forward), how much it tumbles.
  P.corpse = prog(`${HEAD}
layout(location=6) in vec4 iC; ${TURN}
void main(){ maim(iC.x, iC.w > 0.0 || fract(iC.x * 173.0) < 0.35 ? 1.0 : 0.0); float seed = iC.x, h = fract(seed * 13.7), h2 = fract(seed * 29.3), h3 = fract(seed * 71.9), wide = 0.88 + 0.30 * h2, tall = 0.85 + 0.29 * h3, fw = floor(iC.z * 0.5 + 0.25), g = iC.z - 2.0 * fw; vec3 w = vec3(0), n = vec3(0, 1, 0);
  if (iC.w < 1.0) { float f = min(g, 0.9999) * ${FL - 1}.0, a = floor(f); f -= a; int r = ${R_FALL} + int(fw) * ${FL} + int(a); uvec4 A = pose(r), B = pose(r + 1); vec3 p = mix(at(A), at(B), f) * tall; p.xz *= wide; n = mix(nrm(A.w), nrm(B.w), f);
    if (uKind.x > 3.5 && uKind.x < 4.5) p = mix(p, vec3(p.x * 1.12, p.y * 0.62, p.z), smoothstep(0.1, 1.0, g) * smoothstep(0.25, 0.6, aV.w)); // the bloater has burst: what is left lies flat
    p.y += 0.07 * sin(3.1416 * smoothstep(0.80, 1.0, g)) * (1.0 - step(0.999, g)); float yaw = iC.y + turned(), c = cos(yaw), s = sin(yaw); w = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c); n = vec3(n.x * c + n.z * s, n.y, -n.x * s + n.z * c); }
  if (iC.w > 0.0) { float c = cos(iB.y), s = sin(iB.y), hk = fract(iB.x * 3.17 + iA.x * 0.37); int k = s > 0.0 ? 1 + int(hk * 1.99) : int(hk * 2.99); k = s > 0.0 ? k : k == 0 ? 0 : k == 1 ? 3 : 2; uvec4 A = pose(${R_DEAD} + k); // face up, face down, curled on the side, twisted
    float S = uKind.w / 1.75, mid = uKind.w * 0.5; vec3 p = at(A), m = nrm(A.w); p.y -= mid; p *= tall; p = vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); m = vec3(m.x, m.y * c - m.z * s, m.y * s + m.z * c);
    p.y *= mix(0.85, 1.0, abs(c)); float c2 = cos(iB.x), s2 = sin(iB.x); vec3 q = vec3(p.x * c2 + p.z * s2, p.y, -p.x * s2 + p.z * c2) + vec3(0, abs(c) * mid + (1.0 - abs(c)) * (k == 2 ? 0.19 : 0.13) * S, 0); w = mix(w, q, iC.w); n = mix(n, vec3(m.x * c2 + m.z * s2, m.y, -m.x * s2 + m.z * c2), iC.w); }
  n = normalize(n + vec3(0, 0.001, 0)); w.y *= mix(1.0, 0.72, max(smoothstep(0.75, 1.0, g), iC.w)); w += iA; w.y = max(w.y, 0.03);
  vec3 lm = lamp(w); float sh = moon1(vec3(iA.x, 0.9, iA.z)), rim = 1.0 - max(dot(n, normalize(uEye - w)), 0.0); rim *= rim; vec3 T, B; float part, gone = min(g + iC.w, 1.0), gore = gone * (0.35 + 0.55 * smoothstep(0.30, 0.80, fract(h * 5.0 + aV.y * 9.0 + aV.x * 5.0))); dress(uKind.x, h, h2, h3, T, B, part); if (uKind.x > 3.5 && uKind.x < 4.5) gore = 0.9 * gone; if (uKind.x > 11.5) gore *= 0.5; T = mix(T * mix(1.0, 0.75, gone), vec3(0.27,0.120,0.075), gore); B = mix(B * mix(1.0, 0.45, gone), vec3(0.0085,0.0040,0.0023), gore); // cold, dark and bloody: the living stand out from them
  vUV = aV.xy; vS = vec3(0.0); vY = 0.0; if (uGait.y < 0.5) { shine(n, w, sh, 1.3, lm); vY = 0.0; } vec3 c = shone(n, w, sh, lm) * (mix(1.3, 0.85, uDay) + 0.9 * rim * (1.0 - 0.7 * gone)) * mix(1.0, mix(0.64, 0.85, uDay), gone) * mix(0.45, 1.0, aV.w); float dim = (1.0 - uDay) / (1.0 + 7.0 * lm.g); c *= (1.0 + 0.9 * dim) / (1.0 + (0.45 + 0.60 * gone) * lm.g); pack(c * T, c * B, (uSun * 0.55 + uTop * 0.8) * vec3(1.0, 0.80, 0.76) * dim * (0.4 + 0.6 * sh) * rim * (0.03 + 0.20 * max(n.y, 0.0)), w, lm); gl_Position = uVP * vec4(w, 1.0); }`, FRAG);
  P.gib = prog(`layout(location=0) in vec3 aP; layout(location=4) in vec3 iA; layout(location=5) in vec3 iB; out vec2 vUV; out vec3 vL, vE, vS, vF; out float vY;
void main(){ float h = fract(iB.x * 3.17 + iA.x * 0.37), h2 = fract(iB.x * 9.7); float limb = step(0.55, h); vec3 p = aP * mix(vec3(0.05 + 0.05 * h, 0.04 + 0.03 * h2, 0.07 + 0.10 * h2), vec3(0.055 - 0.018 * aP.z, 0.050 - 0.015 * aP.z, 0.24 + 0.12 * h2), limb), n = normalize(aP * vec3(1.0, 1.0, 1.0 - 0.7 * limb)); p.y += limb * 0.05 * (1.0 - aP.z * aP.z); // lumps, and here and there an arm or a shin float c = cos(iB.y), s = sin(iB.y); p = vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); n = vec3(n.x, n.y * c - n.z * s, n.y * s + n.z * c);
  float c2 = cos(iB.x), s2 = sin(iB.x); vec3 w = vec3(p.x * c2 + p.z * s2, p.y, -p.x * s2 + p.z * c2) + iA + vec3(0, 0.04, 0); n = vec3(n.x * c2 + n.z * s2, n.y, -n.x * s2 + n.z * c2);
  vUV = vec2(0.5, 0.9985) + vec2(aP.x * 0.2 + h - 0.5, aP.z * 0.001); vS = vF = vec3(0); vY = 0.0; vec3 f = fog(vec3(0), w); float k = fog(vec3(1), w).g - f.g; vL = lit(vec3(1), n, w, 0.8) * k * mix(vec3(0.60,0.42,0.38), vec3(0.66,0.60,0.48) * (0.7 + 0.5 * h2), limb * step(0.0, aP.z)); vE = f; gl_Position = uVP * vec4(w, 1.0); }`, FRAG);
  // Soft shadow under each body, stretched away from the moon. For the fallen it slides from the feet to under the body.
  P.blob = prog(`layout(location=0) in vec2 aP; layout(location=4) in vec3 iA; layout(location=5) in vec3 iB; layout(location=6) in vec4 iC; out vec2 vP; out float vS; out vec3 vC; ${TURN}
uniform float uDead; void main(){ float k = mod(iB.z, 16.0), s = k > 1.5 && k < 2.5 ? 2.1 : k > 2.5 && k < 3.5 ? 1.35 : k > 7.5 ? (k > 8.5 ? 5.0 : 3.4) : 1.0; if (uDead > 0.5 && iB.z > 14.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float fw = floor(iC.z * 0.5 + 0.25), g = (iC.z - 2.0 * fw); g *= g; if (fw > 1.5) fw = 0.68; vec2 a = vec2(0.7071, -0.7071), q = aP * vec2(0.78, 0.40) * s + vec2(0.42 * s, 0), o = iA.xy; if (uDead < 0.5) s *= 1.0 - 0.8 * clamp(length(vec2(iA.z, iB.x)) - 1.0, 0.0, 1.0); // a climber leaves its shadow behind
  if (uDead > 0.5) { float yaw = iC.y + turned(); vec2 u = vec2(sin(yaw), cos(yaw)); o = iA.xz + u * (fw * 1.25 - 0.85) * s * g * (1.0 - iC.w); a = iC.w > 0.5 ? vec2(sin(iB.x), cos(iB.x)) : u; q = aP * mix(vec2(0.5, 0.45), vec2(1.20, 0.78), max(g, iC.w)) * s; }
  vec3 w = vec3(o.x + q.x * a.x - q.y * a.y, 0.05, o.y + q.x * a.y + q.y * a.x); vP = aP; vS = uDead > 0.5 ? 0.56 * exp(-iA.y * 1.5) : 0.88; vC = vec3(0.0); if (uDead > 0.5 && iC.x < 2.0) vC = vec3(0.036,0.0060,0.0042) * (uTop * 1.6 + uSun * max(L.y, 0.0) * mix(1.0, 0.4, uDay) + lamp(w) * 0.32) * max(g, iC.w); gl_Position = uVP * vec4(w, 1.0); }`, `in vec2 vP; in float vS; in vec3 vC; out vec4 o; void main(){ float d = max(0.0, 1.0 - dot(vP, vP)), a = vS * d * (1.0 - 0.45 * smoothstep(-0.4, 1.0, vP.x)); o = vec4(vC * a, a); }`); // a pool of blood spreads with it (not through lit(): lying snow would turn it white)

  // Two glints for the eyes of each body that is not too far off, fixed to the points of the mesh next to them. uPix: half a pixel of the picture in clip space, smallest size.
  P.eyes = prog(`layout(location=4) in vec3 iA; layout(location=5) in vec3 iB; uniform vec4 uKind, uGait; uniform vec3 uPix; uniform ivec2 uAt; out vec2 vP; flat out vec3 vC; int VID;
${rig.GLSL.replaceAll('gl_VertexID', 'VID')}
void main(){ int c = gl_VertexID % 6; VID = gl_VertexID > 5 ? uAt.y : uAt.x; vP = vec2(c == 1 || c > 3 ? 1.0 : -1.0, c == 2 || c == 3 || c == 5 ? 1.0 : -1.0); if (c == 4) vP = vec2(1.0, -1.0);
  ${MOVE}
  w += n * 0.035; vec3 v = normalize(uEye - w); float to = smoothstep(-0.25, 0.45, dot(n, v)), l = min(lamp(w).g, 0.9), m = uKind.x; vec4 g = uVP * vec4(w, 1.0); float s = 0.050 * uPix.z / g.w, big = max(s, 1.25);
  vec3 k = fury > 0.5 ? vec3(3.4,0.16,0.05) : m == 12.0 ? vec3(0.55,1.9,0.12) : m == 13.0 ? vec3(0.45,1.25,1.7) : m == 14.0 ? vec3(2.0,1.8,1.5) : m == 15.0 ? vec3(2.6,0.75,0.12) : mix(vec3(1.25,0.98,0.50), vec3(1.05,1.10,0.85), h2);
  vC = k * (1.0 - (1.0 - uGait.w) * (0.25 + 0.72 * smoothstep(40.0, 80.0, distance(uEye, w)))) * to * (0.45 + 1.5 * l) * (1.0 - uDay) * (1.0 - fire) * min(s / big + 0.25, 1.0) * (0.75 + 0.5 * h3) * fog(vec3(1), w).g; g.xy += vP * uPix.xy * big * g.w; g.z -= 0.0006 * g.w; if (to * (1.0 - uDay) < 0.02 || fire > 0.5) g = vec4(2.0, 2.0, 2.0, 1.0); gl_Position = g; }`, `in vec2 vP; flat in vec3 vC; out vec4 o; void main(){ float d = max(0.0, 1.0 - dot(vP, vP)); o = vec4(vC * d * (0.4 + 0.6 * d), 0.0); }`);

  // One vertex buffer and one index buffer hold every mesh. gl_VertexID finds the column in the pose table.
  // Four models of each body: near and middle share one set of points, far and tiny another (middle and tiny index lists come from tools/bake_mid.mjs).
  const mid = H.mid || H.m.map(m => [m[0], m[1]]), tiny = H.tiny || H.m.map(m => [m[4], m[5]]), extra = H.mid ? new Uint16Array(Art.geo['horde-mid']) : new Uint16Array(0), all = new Uint16Array(rig.idx.length + extra.length); all.set(rig.idx); all.set(extra, rig.idx.length);
  const I = { z: dyn(), c: dyn() }, SZ = [3, 3], SC = [3, 3, 4], vb = buf(rig.uvs); gl.bindVertexArray(null); const ib = gl.createBuffer();
  const body = (inst, sz) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.UNSIGNED_SHORT, true, 8, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); attach(inst, sz); return v; };
  for (const m of H.m) { woven(all, m[0], m[1]); woven(all, m[4], m[5]); } if (H.mid) for (const g of H.mid.concat(H.tiny)) woven(all, g[0], g[1]);
  const vZ = body(I.z, SZ); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, all, gl.STATIC_DRAW); const vC = body(I.c, SC), vB = sprite(I.z, SZ), vD = sprite(I.c, SC);
  const vG = gl.createVertexArray(), gd = [], cv = i => [0, 1, 2].map(a => (i >> a & 1 ? 1 : -1) * (.62 + .38 * Math.sin(i * 5.3 + a * 2.1)));
  for (const f of ['1375', '0462', '2673', '0154', '4576', '0231']) for (const i of [0, 1, 2, 0, 2, 3]) gd.push(...cv(+f[i]));
  gl.bindVertexArray(vG); buf(new Float32Array(gd)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); attach(I.c, SC);
  const anim = rig.table(8), atlas = rig.atlas(5, Art.tex.horde); gl.activeTexture(gl.TEXTURE0);

  // The points next to the eyes: nearest to where the atlas has them.
  const EYES = [[.0581,.0664,.1492],[.3086,.3169,.1410],[.0586,.0664,.3069],[.3091,.3159,.3147],[.0576,.0649,.4773],[.3081,.3164,.4763],[.0586,.0664,.6428],[.3081,.3174,.6414],[.0571,.0654,.8020],[.3071,.3154,.8054],[.0586,.0669,.9719],[.3076,.3169,.9772],[.5547,.5649,.1309],[.8091,.8159,.1348],[.5601,.5652,.3043],[.8090,.8160,.3125]].map(([a, b, y], m) => [a, b].map(x => { let q = 0, d = 9; for (let i = H.m[m][2]; i < H.m[m][2] + H.m[m][3]; i++) { const e = Math.hypot(rig.uvs[i*4] / 65535 - x, rig.uvs[i*4+1] / 65535 - y); if (e < d) { d = e; q = i; } } return q; }));
  const vE = gl.createVertexArray(); gl.bindVertexArray(vE); attach(I.z, SZ); gl.bindVertexArray(null);
  function eyes(F) { if (F.day > .97) return; const u = common(P.eyes, F); gl.uniform1i(u.uAnim, 8); gl.uniform3f(u.uPix, 1 / view.w, 1 / view.h, view.h * Math.hypot(view.cam.vp[1], view.cam.vp[5], view.cam.vp[9])); gl.bindVertexArray(vE); gl.bindBuffer(gl.ARRAY_BUFFER, I.z); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE);
    for (let m = 0; m < NB; m++) { const b = m * 4, n = cnt[b] + cnt[b+1] + cnt[b+2]; if (!n) continue; point(at[b], 6); gl.uniform4f(u.uKind, m, H.rate[m][0], H.rate[m][1], H.tall[m]); gl.uniform4f(u.uGait, SHARE[m], 1, m === 1 || m === 10 ? 1 : 0, m > 11 ? 1 : 0); gl.uniform2i(u.uAt, EYES[m][0], EYES[m][1]); gl.drawArraysInstanced(gl.TRIANGLES, 0, 12, n); }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); }

  const NK = NB * 4 + 3, HIDE = NK - 1, SKIP = NK - 2, GIB = NK - 3, CS = 10; // groups: near, middle, far and tiny of each body, then gibs, then the bosses, which Titans draws, last those outside the picture, which never leave for the card. Floats per corpse.
  let cap = 0, zs, cs, key, nPrev = 0, clock = 0; const cnt = new Int32Array(NK), at = new Int32Array(NK), stats = { near: 0, mid: 0, far: 0, tris: 0 };
  // Which model a body gets goes by its height on the screen in pixels; crowd tightens that when very many are close. Small bodies in fine models only cost time and flicker.
  const FINE = C.lite ? [[56, 30, 19], [68, 36, 22], [90, 42, 25]] : [[30, 12, 7], [44, 17, 10], [60, 22, 14]], N2 = new Float32Array(NB), M2 = new Float32Array(NB), T2 = new Float32Array(NB); let crowd = 1;
  function reach() { const vp = view.cam.vp, k = view.h * .5 * Math.hypot(vp[1], vp[5], vp[9]), [a, b, c] = FINE[view.detail]; for (let m = 0; m < NB; m++) { const q = k * H.tall[m]; N2[m] = (q / a) ** 2 * crowd; M2[m] = (q / b) ** 2 * Math.min(1, crowd * 1.6); T2[m] = (q / c) ** 2; } }
  const unseen = (x, y, z, r) => { const p = view.cam.pl; for (let c = 0; c < 16; c += 4) if (p[c] * x + p[c+1] * y + p[c+2] * z + p[c+3] < -r) return true; return false; }; let hidZ = 0, hidC = 0; // 3.5 m round the feet hold a body, its shadow and its fall
  const room = n => { if (n <= cap) return; cap = Math.max(n, 4096, cap * 2); zs = new Float32Array(cap * 6); cs = new Float32Array(Math.min(cap, 6000) * CS); key = new Uint8Array(cap); next = new Int32Array(cap); nPrev = 0; };
  // Counting sort: groups instances by key so that each group is one draw.
  const starts = () => { let s = 0; for (let b = 0; b < NK; b++) { at[b] = s; s += cnt[b]; } }, back = () => { for (let b = 0; b < NK; b++) at[b] -= cnt[b]; };
  function group(src, n, dst) { starts(); for (let i = 0, o = 0; i < n; i++, o += 6) { let q = at[key[i]]++ * 6; dst[q++] = src[o]; dst[q++] = src[o+1]; dst[q++] = src[o+2]; dst[q++] = src[o+3]; dst[q++] = src[o+4]; dst[q] = src[o+5]; } back(); }
  // What we remember of each corpse, found again by its heading, which never changes and is as good as unique.
  const MEM = 16384, mK = new Uint32Array(MEM), mSeen = new Float32Array(MEM).fill(-99), mBorn = new Float32Array(MEM), mSeed = new Float32Array(MEM), mFace = new Float32Array(MEM), mFw = new Uint8Array(MEM), mThrow = new Float32Array(MEM), mHeap = new Float32Array(MEM), heap = new Uint8Array(16384), slot = new Int32Array(6000), bits = new Uint32Array(1), flt = new Float32Array(bits.buffer);
  function find(yaw) { flt[0] = yaw; const k = bits[0] || 1; let i = Math.imul(k, 2654435761) >>> 18, free = -1; for (let j = 0; j < 16; j++, i = i + 1 & MEM - 1) { if (mK[i] === k && mSeen[i] > clock - 17) { mSeen[i] = clock; return i; } if (free < 0 && mSeen[i] < clock - 17) free = i; } if (free < 0) free = i; mK[free] = k; mSeen[free] = clock; return -1 - free; }
  // Who stood where a new corpse appears: last frame's horde on a coarse grid, built only when someone died.
  const cell = new Int32Array(16384); let next, gridded = false; const cellOf = (x, z) => (z >> 1 & 127) * 128 + (x >> 1 & 127);
  function whoDied(kind, x, z) {
    if (!gridded) { gridded = true; cell.fill(-1); for (let i = 0; i < nPrev; i++) { const c = cellOf(zs[i*6], zs[i*6+1]); next[i] = cell[c]; cell[c] = i; } }
    let best = -1, bd = 1.7; for (let dz = -2; dz < 3; dz += 2) for (let dx = -2; dx < 3; dx += 2) for (let i = cell[cellOf(x + dx, z + dz)]; i >= 0; i = next[i]) { const l = zs[i*6+5]; if (l < 0 || (l & 15) !== kind) continue; const d = (zs[i*6] - x) ** 2 + (zs[i*6+1] - z) ** 2; if (d < bd) { bd = d; best = i; } } return best; }
  const SEE = C.lite ? 3600 : 8100; // far away nobody can tell who fell
  function meet(m, c, o) { // First sight of a corpse: take over the body, the heading and the way it falls.
    const x = c[o], y = c[o+1], z = c[o+2], yaw = c[o+3], rot = c[o+4], kind = c[o+5], quarter = Math.abs(Math.cos(rot)), old = y <= 0 && quarter < .002, ex = x - view.cam.e[0], ez = z - view.cam.e[2], i = old || ex * ex + ez * ez + view.cam.e[1] ** 2 > SEE ? -1 : whoDied(kind, x, z); let seed = fr(Math.abs(yaw) * 917.31), face = Math.atan2(128 - x, 128 - z), bite = false;
    if (i >= 0) { const p = i * 6; seed = zs[p+4]; bite = (zs[p+5] & 16) > 0; const q = (fr(seed * 13.7) - .5) * .5 + Math.sin(lastTime * .7 + seed * 60) * .12; face = Math.atan2(zs[p+2], zs[p+3]) + q; zs[p+5] = -1; }
    const b = bodyOf(kind, seed), crawl = (b === 1 || b === 10) && fr(seed * 101.3) >= 1 - SHARE[b], along = Math.cos(yaw - face); mSeed[m] = seed; mFace[m] = face; mFw[m] = crawl || along > .3 || (!bite && along < -.3 ? fr(seed * 211.7) < .22 : along > -.3 && fr(seed * 211.7) < .5) ? 1 : 0; if (!crawl && kind !== 2 && fr(seed * 433.1) < .3) mFw[m] = 2; mBorn[m] = old ? -99 : clock - Math.min(rot, 2) * .22 - (crawl ? .75 : 0); mThrow[m] = old && fr(seed * 7) < .5 ? -99 : 0; mHeap[m] = -1; }
  function point(first, st) { const o = first * st * 4; gl.vertexAttribPointer(4, 3, gl.FLOAT, false, st * 4, o); gl.vertexAttribPointer(5, 3, gl.FLOAT, false, st * 4, o + 12); if (st > 6) gl.vertexAttribPointer(6, 4, gl.FLOAT, false, st * 4, o + 24); }
  function bodies(u, inst, st) { gl.uniform1i(u.uAtlas, 5); gl.uniform1i(u.uAnim, 8); gl.bindBuffer(gl.ARRAY_BUFFER, inst); const us = u['uStump[0]'] || u.uStump;
    for (let l = 0; l < 4; l++) { gl.uniform1f(u.uBias, [-.7, .35, .9, 1][l]); for (let m = 0; m < NB; m++) { const b = m * 4 + l, n = cnt[b]; if (!n) continue; const g = l === 1 ? mid[m] : l > 2 ? tiny[m] : H.m[m], a = l === 2 ? 4 : 0; point(at[b], st); gl.uniform1iv(us, rig.stumps[m][l > 1 ? 1 : 0]); gl.uniform4f(u.uKind, m, H.rate[m][0], H.rate[m][1], H.tall[m]); gl.uniform4f(u.uGait, SHARE[m], l > 1 || l && C.lite ? 1 : 0, m === 1 || m === 10 ? 1 : 0, m > 11 ? 1 : 0); gl.drawElementsInstanced(gl.TRIANGLES, g[a+1], gl.UNSIGNED_SHORT, g[a] * 2, n); stats.tris += g[a+1] / 3 * n; } } }
  // The special ones are few, so each is followed: spitters rear back and throw their heads forward, climbers go up and over, screamers scream.
  // trick() rewrites the row in place: act and row in the look, height in the length of the heading (see the shader).
  const TN = 4096, tK = new Uint32Array(TN), tSeen = new Float32Array(TN).fill(-99), tAct = new Float32Array(TN), tUp = new Float32Array(TN), tX = new Float32Array(TN), tZ = new Float32Array(TN), calls = new Float32Array(32).fill(-99); let nCall = 0;
  const ease = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  function trick(d, o, k, dt) {
    let l = d[o+5]; const more = Math.floor(l / 1024); l -= more * 1024; d[o+5] = l; if (k > 6) return;
    flt[0] = d[o+4]; const id = bits[0] || 1; let m = Math.imul(id, 2654435761) >>> 20, n = 0; while (tK[m] !== id && tSeen[m] > clock - 2 && n++ < 12) m = m + 1 & TN - 1; if (n > 12) return;
    if (tK[m] !== id || tSeen[m] < clock - 2) { tK[m] = id; tAct[m] = -99; tUp[m] = 0; tX[m] = d[o]; tZ[m] = d[o+1]; } tSeen[m] = clock; const seed = d[o+4]; let row = -1;
    if (k === 5) {
      if (l & 256) { let u = more > 1 ? ((more >> 1) - .5) / 63 : -1; if (u < 0) { if (tAct[m] < clock - 9) tAct[m] = clock; u = Math.min(1, (clock - tAct[m]) / 1.6); } else if (tAct[m] < 0 || u < .1) tAct[m] = clock;
        // The rules slide it over the wall evenly; it should go up the face, across the top and drop.
        const w = ease(.40, .78, u); if (u > .06 && tUp[m] >= 0) { const q = w / u; d[o] = tX[m] + (d[o] - tX[m]) * q; d[o+1] = tZ[m] + (d[o+1] - tZ[m]) * q; }
        const h = u < .72 ? 3.0 * ease(-.08, .46, u) : 3.0 * (1 - ((u - .72) / .28) ** 2); tUp[m] = Math.max(.001, h); if (u < .52) row = fr(clock * 1.5 + seed * 7) * 14;
      } else { tX[m] = d[o]; tZ[m] = d[o+1]; if (tUp[m] > 0) tUp[m] = Math.max(0, tUp[m] - dt * 9); }
      if (tUp[m] > 0) { const q = (1 + tUp[m]) / (Math.hypot(d[o+2], d[o+3]) || 1); d[o+2] *= q; d[o+3] *= q; }
    } else {
      for (let i = 0; i < 32; i += 4) if (calls[i+3] > clock - .3 && calls[i+2] === k && Math.abs(calls[i] - d[o]) + Math.abs(calls[i+1] - d[o+1]) < 1.2) tAct[m] = calls[i+3];
      const t = clock - tAct[m], still = more & 1;
      if (k === 4) { if (t < 1.1) row = (t < .1 ? .30 + t * 1.2 : t < .24 ? .42 + (t - .1) * 1.4 : .616 + (t - .24) * .446) * 13; else if (still) row = (.15 + .10 * Math.sin(clock * 2.1 + seed * 50)) * 13; }
      else if (t < 2.4 && t < 9 && !still) row = (t < .3 ? t * 1.2 : t > 2.1 ? Math.max(0, .36 - (t - 2.1) * 1.2) : .68 + .28 * Math.sin(t * 17)) * 13;
      else if (still) { if (tUp[m] < 1) { tUp[m] = 1; if (t > 2) tAct[m] = clock; } const q = clock - tAct[m]; row = (q < .3 ? q * 1.2 : .68 + .28 * Math.sin(q * 17)) * 13; } if (k === 6 && !still) tUp[m] = 0; }
    if (row >= 0) d[o+5] = (l & ~16) + 1024 * (1 + Math.round(Math.min(13.95, row) * 18));
  }
  const titans = Titans(C, atlas);
  let lastTime = 0;
  function draw(F) {
    const nZ = F.nZ, nC = Math.min(F.nC, 6000), e = view.cam.e, y2 = e[1] * e[1]; clock += F.dt || 0; stats.tris = 0; titans.draw(F, stats); if (!nZ && !nC) { nPrev = 0; return; } room(Math.max(nZ, nC)); reach(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, anim);
    if (nC) { const d = F.corpses, soft = Math.min(1, (F.dt || 0) * 5); cnt.fill(0); heap.fill(0); gridded = false; // Before the horde: it still needs last frame's bodies.
      for (let i = 0, o = 0; i < nC; i++, o += 6) { const k = d[o+5]; if (k > 14.5) { const g = unseen(d[o], d[o+1], d[o+2], .8) ? HIDE : GIB; key[i] = g; cnt[g]++; slot[i] = -1; continue; } const huge = k > 7.5; if (huge) titans.fallen(d[o], d[o+2], k, F); let m = find(d[o+3]); if (m < 0) { m = -1 - m; meet(m, d, o); } if (huge) { key[i] = SKIP; cnt[SKIP]++; slot[i] = m; continue; } if (d[o+1] > .62 && !mThrow[m]) mThrow[m] = clock; slot[i] = m; const x = d[o] - e[0], z = d[o+2] - e[2], w = bodyOf(k, mSeed[m]), r = (x * x + z * z + y2) * 5, b = unseen(d[o], d[o+1] + .8, d[o+2], k > 1 ? 5 : 3.5) ? HIDE : w * 4 + (r < N2[w] ? 0 : r < M2[w] ? 1 : r < T2[w] ? 2 : 3); key[i] = b; cnt[b]++; }
      hidC = cnt[HIDE]; starts(); for (let i = 0, o = 0; i < nC; i++, o += 6) { let q = at[key[i]]++ * CS; const m = slot[i], g = m < 0; for (let j = 0; j < 6; j++) cs[q+j] = d[o+j]; if (g) { cs[q+6] = cs[q+7] = cs[q+8] = 0; cs[q+9] = 1; continue; }
        const t = Math.min(1, (clock - mBorn[m]) / ((d[o+5] === 2 ? 1.7 : mFw[m] === 2 ? 1.5 : mFw[m] ? 1.2 : 1.1) * (.8 + .5 * fr(mSeed[m] * 37.7)))); cs[q+6] = mSeed[m]; cs[q+7] = mFace[m]; cs[q+8] = t + mFw[m] * 2; cs[q+9] = mThrow[m] ? Math.min(1, (clock - mThrow[m]) * 7) : 0;
        // Bodies lie on those that fell there before: each square of ground counts them, and a newcomer settles on top.
        if (d[o+5] < 7.5) { const c = (d[o+2] * .8 & 127) * 128 + (d[o] * .8 & 127), n = heap[c]; if (n < 6) heap[c]++; const want = n * .15 * t; mHeap[m] = mBorn[m] < -50 && mHeap[m] < 0 ? want : Math.max(0, mHeap[m]) + (want - Math.max(0, mHeap[m])) * soft; cs[q+1] += mHeap[m]; } }
      back(); up(I.c, cs, (nC - hidC) * CS); let u = common(P.corpse, F); gl.bindVertexArray(vC); bodies(u, I.c, CS);
      if (cnt[GIB]) { u = common(P.gib, F); gl.uniform1i(u.uAtlas, 5); gl.uniform1f(u.uBias, -.5); gl.bindVertexArray(vG); gl.bindBuffer(gl.ARRAY_BUFFER, I.c); point(at[GIB], CS); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, cnt[GIB]); } }
    if (nZ) { const d = F.horde; cnt.fill(0); let near = 0, half = 0;
      for (let i = 0, o = 0; i < nZ; i++, o += 6) { const k = d[o+5] & 15; if (k > 7) { key[i] = SKIP; cnt[SKIP]++; continue; } if (k > 3) trick(d, o, k, F.dt || 0); const x = d[o] - e[0], z = d[o+1] - e[2], r = x * x + z * z + y2; let s = d[o+4] * 57.3; s -= Math.floor(s); const w = k > 1 ? WEAR[k] : k ? RUNNERS[s * 5 | 0] : WALKERS[s * 13 | 0], out = unseen(d[o], 1.2, d[o+1], k > 1 ? 5 : 3.5), q = out ? 9 : r < N2[w] ? 0 : r < M2[w] ? 1 : r < T2[w] ? 2 : 3, b = out ? HIDE : w * 4 + q; if (q < 1) near++; else if (q < 2) half++; key[i] = b; cnt[b]++; }
      hidZ = cnt[HIDE]; group(d, nZ, zs); up(I.z, zs, (nZ - hidZ) * 6); stats.near = near; stats.mid = half; stats.far = nZ - near - half - hidZ;
      // A budget in thousands of triangles for the close ones, by detail.
      const load = near * .6 + half * .23, most = (C.lite ? [620, 420, 260] : [1000, 640, 420])[view.detail]; if (load > most) crowd = Math.max(.08, crowd * Math.max(.7, most / load)); else if (load < most * .8 && crowd < 1) crowd = Math.min(1, crowd * 1.03);
      const u = common(P.horde, F); gl.bindVertexArray(vZ); bodies(u, I.z, 6); eyes(F); }
    nPrev = nZ; lastTime = F.time; gl.activeTexture(gl.TEXTURE0);
  }
  // Ground shadows. Call after the ground is drawn, before the see-through effects.
  function shade(F) { if (!F.nZ && !F.nC) return; const u = common(P.blob, F); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); [[F.nZ && F.nZ - hidZ, vB], [Math.min(F.nC, 6000) && Math.min(F.nC, 6000) - hidC, vD]].forEach(([n, v], i) => { if (n) { gl.uniform1f(u.uDead, i); gl.bindVertexArray(v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); } }); gl.depthMask(true); gl.disable(gl.BLEND); }
  return { draw, shade: F => { shade(F); titans.shade(F); }, stats, before: titans.before, event(t, x, z, v) { if (t === 22 || t === 23) { calls[nCall] = x; calls[nCall+1] = z; calls[nCall+2] = t === 22 ? 6 : 4; calls[nCall+3] = clock; nCall = nCall + 4 & 31; } titans.event(t, x, z, v); }, reset() { mSeen.fill(-99); tSeen.fill(-99); tAct.fill(-99); calls.fill(-99); clock = 0; nPrev = 0; titans.reset(); } };
}

// The bosses. One or two at a time, so each gets the full model at any distance, bones bent every frame (moves blend into each other, feet keep to the ground they cover),
// light worked out per pixel and a real shadow. Built by tools/bake_horde.py at a third of their size.
function Titans(C, atlas) {
  const { gl, prog, buf, target, common, view, lite, sprite } = C, H = { ...TITANS, tall: TITANS.tall.map(v => v * 1.1), stride: TITANS.stride.map(v => v * 1.1) }, raw = Art.geo.titans, R = H.r, up = [-1,0,1,2,3,4, 3,6,7,8,0,10,11,12, 3,14,15,16,0,18,19,20], BIG = 3.3; let o = 0;
  const take = (T, n) => { const a = new T(raw, o, n); o += n * T.BYTES_PER_ELEMENT; return a; }, heads = take(Float32Array, H.b * 66), pos = take(Int16Array, H.v * 3), uv = take(Uint16Array, H.v * 2), idx = take(Uint16Array, H.i), quat = [], hips = [];
  for (let b = 0; b < H.b; b++) quat.push(take(Int16Array, R * 88)); for (let b = 0; b < H.b; b++) hips.push(take(Int16Array, R * 3));
  // Rows of each move: walk, run, slam, roar, fall back, fall forward, throw.
  const N = [H.walk, H.run, H.slam, H.roar, H.fall, H.fall, H.hurl], ROW = N.map((_, i) => N.slice(0, i).reduce((a, b) => a + b, 0)), WALK = 0, RUN = 1, SLAM = 2, ROAR = 3, BACK = 4, FORE = 5, HURL = 6;
  const VS = `layout(location=0) in vec3 aP; layout(location=1) in vec2 aN; layout(location=2) in vec2 aUV; layout(location=3) in vec2 aS; layout(location=4) in vec3 aB; layout(location=5) in vec3 aW; uniform vec4 uBone[66];
void bend(out vec3 w, out vec3 n){ ivec3 b = ivec3(aB + 0.5) * 3; vec4 x = uBone[b.x] * aW.x + uBone[b.y] * aW.y + uBone[b.z] * aW.z, y = uBone[b.x+1] * aW.x + uBone[b.y+1] * aW.y + uBone[b.z+1] * aW.z, z = uBone[b.x+2] * aW.x + uBone[b.y+2] * aW.y + uBone[b.z+2] * aW.z;
  vec4 p = vec4(aP / 8192.0, 1.0); w = vec3(dot(x, p), dot(y, p), dot(z, p)); vec2 e = aN * 2.0 - 1.0; vec3 m = vec3(e.x, 1.0 - abs(e.x) - abs(e.y), e.y); if (m.y < 0.0) m.xz = (1.0 - abs(m.zx)) * vec2(m.x < 0.0 ? -1.0 : 1.0, m.z < 0.0 ? -1.0 : 1.0); n = vec3(dot(x.xyz, m), dot(y.xyz, m), dot(z.xyz, m)); }
`;
  // uMood: furious, cold, burning, strength of the glow. uFell: how far a dead one has gone cold, its height, how much lighter it is drawn (the Butcher wears dark clothes).
  const body = prog(VS + `out vec3 vW, vN; out vec2 vUV; out float vA; void main(){ vec3 n; bend(vW, n); vN = n; vUV = aUV; vA = aS.y; gl_Position = uVP * vec4(vW, 1.0); }`, `in vec3 vW, vN; in vec2 vUV; in float vA; uniform sampler2D uAtlas; uniform vec4 uMood; uniform vec3 uFell; out vec4 o;
void main(){ vec4 t = texture(uAtlas, vUV, ${lite ? '-0.5' : '-0.8'}); vec3 n = normalize(vN), v = normalize(uEye - vW); float up1 = clamp(vW.y / uFell.y, 0.0, 1.0), y = smoothstep(0.38, 0.2, t.a);
${`  { vec2 a = dFdx(vUV), b = dFdy(vUV); float l = dot(t.rgb, vec3(0.4)), hx = dot(texture(uAtlas, vUV + a).rgb, vec3(0.4)) - l, hy = dot(texture(uAtlas, vUV + b).rgb, vec3(0.4)) - l; vec3 dx = dFdx(vW), dy = dFdy(vW), r1 = cross(dy, n), r2 = cross(n, dx); float e = dot(dx, r1); n = normalize(abs(e) * n - sign(e) * (hx * r1 + hy * r2) * 0.09 * (1.0 - y)); }
`}  float sh = moonlit(vW + n * 0.3), rim = 1.0 - max(dot(n, v), 0.0), dead = uFell.x; rim *= rim; vec3 lm = lamp(vW * vec3(1.0, 0.45, 1.0)); float dim = (1.0 - uDay) / (1.0 + 8.0 * max(lm.g, lm.r * 0.6)); vec3 a = t.rgb * mix(0.30, 1.0, vA) * mix(vec3(1.0), vec3(0.72,0.60,0.56), dead); a *= mix(1.0, 0.42, uMood.z) * uFell.z;
  float ice = uMood.y * (0.35 + 0.65 * smoothstep(-0.2, 0.6, n.y + 0.8 * textureLod(uNoise, vUV * 7.0, 0.0).r - 0.4)); a = mix(a, vec3(0.42,0.56,0.70), ice * 0.7);
  float wet = uWx.x * smoothstep(0.35, 0.95, n.y); vec3 c = a * (1.0 - 0.3 * uWx.x) * (sky(n) + uSun * max(dot(n, L), 0.0) * sh + lm * facing(n, vW)) * (mix(0.86, 1.05, uDay) + 1.90 * dim + (0.40 + 0.60 * dim) * rim) * mix(mix(0.36, 0.62, uDay), 1.22, smoothstep(0.10, 0.80, up1)) / (1.0 + 0.45 * lm.g);
  c += rim * rim * (uSun * 0.70 + uTop * 1.10) * smoothstep(-0.15, 0.75, dot(n, L)) * (0.25 + 0.75 * sh) * (0.35 + 0.65 * dim) * (1.0 - uDay) * (1.0 - 0.6 * dead); // the moon draws its outline
  c += a * lm * max(dot(n, normalize(vec3(0.0, -0.35, 0.0) + v)), 0.0) * 0.16; // lamps stand about its knees and light it from below
  c += rim * (vec3(0.045,0.065,0.11) * (1.0 + 1.0 * dim) * (0.35 + 0.65 * sh) * max(n.y + 0.55, 0.0) * (1.0 - uDay) + ice * vec3(0.05,0.10,0.16)) * (1.0 - 0.5 * dead);
  c += rim * rim * vec3(0.62,0.120,0.032) * (0.35 + 0.65 * up1) * (1.0 - dead) * (1.0 - 0.8 * uDay); // a hot edge that nobody else has
  c += wet * (0.03 + 0.4 * rim * rim) * (uTop + lm * 0.3); float s = max(dot(n, normalize(v + L)), 0.0); s *= s; s *= s; s *= s; c += (uSun * s * s * sh * 0.5 + lm * (0.07 * s + 0.14 * rim * rim)) * (1.0 - t.a) * (1.0 - y);
  vec3 g = t.rgb * vec3(1.0, 0.75, 0.55) * uMood.w * (0.80 + 0.20 * sin(uTime * 3.1 + vW.y * 1.3)) * (0.75 + 0.5 * textureLod(uNoise, vUV * 9.0 + uTime * 0.03, 0.0).r); g = mix(g, vec3(1.0,0.10,0.03) * uMood.w * 1.6, uMood.x * 0.75); c = mix(c, g + c * 0.3, y);
  c += uMood.x * vec3(0.30,0.02,0.008) * rim * up1;
  if (uMood.z > 0.0) { float f = textureLod(uNoise, vUV * vec2(9.0, 13.0), 0.0).r, k = textureLod(uNoise, vUV * vec2(5.0, 6.0) - vec2(0.0, uTime * 0.05), 1.0).r; c += uMood.z * vec3(1.7, 0.27, 0.02) * ((1.0 - smoothstep(0.0, 0.040, abs(f - 0.5))) * smoothstep(0.42, 0.62, k) * smoothstep(0.25, 0.65, up1) + 0.10 * rim * rim); }
  o = vec4(mix(c, fog(c, vW), 0.55), 1.0); }`); // the mist hides less of him than of the rest
  // The shadow: the body pressed flat along the moonlight into a small picture, which then lies on the ground. uBox: middle of the picture on the ground, half its size, steepness of the light.
  const flat_ = prog(VS + `uniform vec4 uBox; void main(){ vec3 w, n; bend(w, n); vec2 g = w.xz - uL.xz / uBox.w * max(w.y, 0.0); gl_Position = vec4((g - uBox.xy) / uBox.z, 0.0, 1.0); }`, `out vec4 o; void main(){ o = vec4(1.0); }`);
  const cast = prog(`layout(location=0) in vec2 aP; uniform vec4 uBox; out vec2 vU; void main(){ vU = aP * 0.5 + 0.5; gl_Position = uVP * vec4(uBox.x + aP.x * uBox.z, 0.07, uBox.y + aP.y * uBox.z, 1.0); }`, `in vec2 vU; uniform sampler2D uAtlas; uniform float uDark; out vec4 o; void main(){ float r = 1.0 / float(textureSize(uAtlas, 0).x), a = 0.0; for (int i = 0; i < 4; i++) a += texture(uAtlas, vU + vec2(float(i & 1) - 0.5, float(i >> 1) - 0.5) * 3.0 * r).r; o = vec4(0.0, 0.0, 0.0, a * 0.25 * uDark); }`);
  // Dust that runs out along the ground from a footfall or a fist. iA: x, z, reach; iB: age 0-1, strength.
  const dust = prog(`layout(location=0) in vec2 aP; uniform vec4 uAt; uniform float uDark; out vec2 vP; out vec3 vC; void main(){ vP = aP; vec3 w = vec3(uAt.x + aP.x * uAt.z, 0.09, uAt.y + aP.y * uAt.z); vC = lit(vec3(0.165,0.138,0.110), vec3(0,1,0), w + vec3(0,0.5,0), 0.8); gl_Position = uVP * vec4(w, 1.0); }`, `in vec2 vP; in vec3 vC; uniform vec4 uAt; uniform float uDark; out vec4 o; void main(){ float r = length(vP), e = mix(0.25, 0.92, sqrt(uAt.w)), n = textureLod(uNoise, vP * 0.55 + uAt.xy * 0.37, 0.0).r * 0.7 + textureLod(uNoise, vP * 1.7 + uAt.yx * 0.23, 0.0).r * 0.5, b = smoothstep(e - 0.42, e - 0.02, r) * smoothstep(e + 0.08, e - 0.04, r) + 0.35 * smoothstep(e, 0.0, r); float a = clamp(b * smoothstep(0.30, 0.85, n) * (1.0 - uAt.w) * (1.0 - uAt.w) * uDark * smoothstep(0.0, 0.06, uAt.w), 0.0, 0.75); o = vec4(vC * a, a); }`);
  // What glows in it throws a little light on the ground and on those around its feet.
  const pool = prog(`layout(location=0) in vec2 aP; uniform vec4 uAt; out vec2 vP; void main(){ vP = aP; gl_Position = uVP * vec4(uAt.x + aP.x * uAt.z, 0.6, uAt.y + aP.y * uAt.z, 1.0); }`, `in vec2 vP; uniform vec3 uGlow; out vec4 o; void main(){ float d = max(0.0, 1.0 - dot(vP, vP)); o = vec4(uGlow * d * d * d * (0.85 + 0.15 * sin(uTime * 3.1)), 0.0); }`);
  // Eyes that burn: a hot point and a halo on the points of the mesh where the atlas has them. uAt: place and size, uGrow: metres to clip space.
  const halo = prog(`layout(location=0) in vec2 aP; uniform vec4 uAt; uniform vec2 uGrow; out vec2 vP; void main(){ vP = aP; vec4 q = uVP * vec4(uAt.xyz, 1.0); q.xy += aP * uAt.w * uGrow; q.z -= 0.004 * q.w; gl_Position = q; }`, `in vec2 vP; uniform vec3 uGlow; out vec4 o; void main(){ float d = max(0.0, 1.0 - dot(vP, vP)), k = d * d; o = vec4(uGlow * (0.045 * k * k + 2.6 * smoothstep(0.955, 0.995, d)), 0.0); }`);
  const EYE = [[.6157,.6304,.6005],[.6174,.6338,.9448]].map(([a, b, y], m) => [a, b].map(x => { let q = 0, d = 9; for (let i = H.m[m][2]; i < H.m[m][2] + H.m[m][3]; i++) { const e = Math.hypot(uv[i*2] / 65535 - x, uv[i*2+1] / 65535 - y); if (e < d) { d = e; q = i; } } return [pos[q*3] / 8192, pos[q*3+1] / 8192, pos[q*3+2] / 8192 + .012]; }));
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  [[pos, 3, gl.SHORT, false], [take(Uint8Array, H.v * 2), 2, gl.UNSIGNED_BYTE, true], [uv, 2, gl.UNSIGNED_SHORT, true], [take(Uint8Array, H.v * 2), 2, gl.UNSIGNED_BYTE, true], [take(Uint8Array, H.v * 3), 3, gl.UNSIGNED_BYTE, false], [take(Uint8Array, H.v * 3), 3, gl.UNSIGNED_BYTE, true]].forEach(([d, n, t, u], i) => { buf(d); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, u, 0, 0); });
  for (const m of H.m) woven(idx, m[0], m[1]); buf(idx, gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); const quad = sprite(), PIC = lite ? 160 : 256, T = new Float32Array(91), M = new Float32Array(264), P = new Float32Array(66), found = [];
  const all = [0, 1, 2].map(() => ({ on: false, kind: 8, x: 0, z: 0, yaw: 0, tx: 0, tz: 0, v: 0, step: 0, clip: 0, was: 0, t: 0, fade: 0, act: 0, at: 0, seen: -9, dead: 0, fell: false, look: 0, share: 1, low: [0, 0], q: new Float32Array(91), old: new Float32Array(91), bone: new Float32Array(264), box: new Float32Array(4), pic: null }));
  const puffs = Array.from({ length: 8 }, () => ({ x: 0, z: 0, r: 0, a: 0, t: -9, s: 1 })); let np = 0, now = 0, ready = -1;
  const puff = (x, z, r, a, s) => { const p = puffs[np++ & 7]; p.x = x; p.z = z; p.r = r; p.a = a; p.s = s; p.t = now; }, ease = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  // Tells the page about a footfall (what 0), a fist or a body hitting the ground (what 1): MORE.step in game.js.
  const thud = (g, x, z, what) => { puff(x, z, (g.kind > 8 ? 4.6 : 2.8) * (what ? 1.9 : 1), what ? 1.5 : .8, what ? 1.3 : .8); try { MORE.step?.forEach(f => f(x, z, g.kind, what)); } catch {} };
  function sample(b, clip, f, loop) { const n = N[clip]; f = Math.max(0, f); let i = Math.floor(f), u = f - i; if (loop) i %= n; else if (i >= n - 1) { i = n - 1; u = 0; } const j = loop ? (i + 1) % n : Math.min(n - 1, i + 1), A = (ROW[clip] + i) * 88, B = (ROW[clip] + j) * 88, q = quat[b], h = hips[b], a3 = A / 88 * 3, b3 = B / 88 * 3;
    for (let k = 0; k < 88; k += 4) { const s = q[A+k] * q[B+k] + q[A+k+1] * q[B+k+1] + q[A+k+2] * q[B+k+2] + q[A+k+3] * q[B+k+3] < 0 ? -u : u; for (let c = 0; c < 4; c++) T[k+c] = (q[A+k+c] * (1 - u) + q[B+k+c] * s) / 32767; } for (let c = 0; c < 3; c++) T[88+c] = (h[a3+c] * (1 - u) + h[b3+c] * u) / 8192; }
  function mix(g, w) { const a = g.old, q = g.q; for (let k = 0; k < 88; k += 4) { let s = a[k] * T[k] + a[k+1] * T[k+1] + a[k+2] * T[k+2] + a[k+3] * T[k+3] < 0 ? -w : w, x = a[k] * (1 - w) + T[k] * s, y = a[k+1] * (1 - w) + T[k+1] * s, z = a[k+2] * (1 - w) + T[k+2] * s, r = a[k+3] * (1 - w) + T[k+3] * s; const l = 1 / (Math.hypot(x, y, z, r) || 1); q[k] = x * l; q[k+1] = y * l; q[k+2] = z * l; q[k+3] = r * l; } for (let c = 88; c < 91; c++) q[c] = a[c] * (1 - w) + T[c] * w; }
  function bones(g, b, sink) { const h = b * 66, q = g.q, s = Math.sin(g.yaw) * BIG, c = Math.cos(g.yaw) * BIG, out = g.bone;
    for (let j = 0; j < 22; j++) { const k = j * 4, x = q[k], y = q[k+1], z = q[k+2], w = q[k+3], m = j * 9, p = up[j], a = p * 9; M[m] = 1-2*(y*y+z*z); M[m+1] = 2*(x*y-z*w); M[m+2] = 2*(x*z+y*w); M[m+3] = 2*(x*y+z*w); M[m+4] = 1-2*(x*x+z*z); M[m+5] = 2*(y*z-x*w); M[m+6] = 2*(x*z-y*w); M[m+7] = 2*(y*z+x*w); M[m+8] = 1-2*(x*x+y*y);
      const hx = heads[h+j*3], hy = heads[h+j*3+1], hz = heads[h+j*3+2]; for (let i = 0; i < 3; i++) P[j*3+i] = p < 0 ? q[88+i] : P[p*3+i] + M[a+i*3] * (hx - heads[h+p*3]) + M[a+i*3+1] * (hy - heads[h+p*3+1]) + M[a+i*3+2] * (hz - heads[h+p*3+2]);
      const e = j * 12, t0 = P[j*3] - M[m] * hx - M[m+1] * hy - M[m+2] * hz, t1 = P[j*3+1] - M[m+3] * hx - M[m+4] * hy - M[m+5] * hz, t2 = P[j*3+2] - M[m+6] * hx - M[m+7] * hy - M[m+8] * hz;
      for (let i = 0; i < 3; i++) { out[e+i] = M[m+i] * c + M[m+6+i] * s; out[e+4+i] = M[m+3+i] * BIG; out[e+8+i] = -M[m+i] * s + M[m+6+i] * c; } out[e+3] = t0 * c + t2 * s + g.x; out[e+7] = t1 * BIG - sink; out[e+11] = -t0 * s + t2 * c + g.z; } }
  const near = (x, z, far, dead) => { let best = null, d = far; for (const g of all) if (g.on && g.dead > 0 === dead) { const e = Math.hypot(g.x - x, g.z - z); if (e < d) { d = e; best = g; } } return best; };
  const play = (g, clip, t = 0) => { g.old.set(g.q); g.fade = 0; g.clip = clip; g.t = t; };
  function kill(g) { g.dead = 1e-3; g.fell = false; g.act = 0; play(g, g.look & 16 ? BACK : FORE); }
  // Fists: seconds since the arms began to rise, to a row of the slam. They hang at the top and land at 1.2 s, when the rules strike.
  const TOP = [22, 17], LOW = [34, 30], fist = (b, t) => t < .8 ? TOP[b] * ease(-.1, .8, t) : t < 1.04 ? TOP[b] + (t - .8) * 6 : t < 1.2 ? TOP[b] + 1.44 + (LOW[b] - TOP[b] - 1.44) * ((t - 1.04) / .16) ** 1.4 : t < 1.5 ? LOW[b] + (t - 1.2) * 3 : LOW[b] + .9 + (t - 1.5) * 12;
  function live(g, dt) { const b = g.kind - 8; let clip = WALK;
    const dx = g.x - g.tx, dz = g.z - g.tz, moved = Math.hypot(dx, dz); g.tx = g.x; g.tz = g.z; if (dt > 0 && moved < 3) g.v += (moved / dt - g.v) * Math.min(1, dt * 6); g.at += dt;
    if (g.act === SLAM && g.at < 1.75) clip = SLAM; else if (g.act === HURL && g.at < 1.75) clip = HURL; else if (g.act === ROAR && g.at < 2.1) clip = ROAR; else { g.act = 0; if (g.look & 16 && g.v < 1) clip = SLAM; else if (g.v > 3.4) clip = RUN; }
    if (clip !== g.clip) { if (clip === WALK || clip === RUN) g.step = g.clip < 2 ? g.step : 0; play(g, clip); if (!g.act) g.at = 0; }
    g.fade += dt; let f = 0; const loop = clip < 2, before = g.t;
    if (loop) { g.step += moved < 3 ? moved / H.stride[b*2+clip] : 0; f = g.step * N[clip]; }
    else if (clip === SLAM) { const every = b ? 3.0 : 2.3, k = g.act ? 1 : 1.9 / every; if (!g.act && g.at * k > 1.9) { g.at = 0; play(g, SLAM); } g.t = g.at * k; f = fist(b, g.t); if (before < 1.2 && g.t >= 1.2) thud(g, g.x + Math.sin(g.yaw) * 1.3 * BIG * (b ? .9 : .6), g.z + Math.cos(g.yaw) * 1.3 * BIG * (b ? .9 : .6), 1); }
    else { g.t = g.at; f = clip === HURL ? g.t / 1.6 * (H.hurl - 1) : g.t / 2.1 * (H.roar - 1); }
    sample(b, clip, f, loop); mix(g, ease(0, clip === SLAM ? .3 : .4, g.fade));
    // Standing still it breathes.
    if (loop && g.v < .2) for (let i = 1; i < 4; i++) { const k = i * 4, a = Math.sin(now * 1.5) * .012; g.q[k] += a; }
    bones(g, b, 0);
    if (loop) for (let i = 0; i < 2; i++) { const y = Math.min(P[(12 + i * 8) * 3 + 1] - heads[b*66 + (12 + i * 8) * 3 + 1], P[(13 + i * 8) * 3 + 1] - heads[b*66 + (13 + i * 8) * 3 + 1]); if (y > .055) g.low[i] = 1; else if (y < .022 && g.low[i]) { g.low[i] = 0; const e = (13 + i * 8) * 12, h = b * 66 + (13 + i * 8) * 3, m = g.bone; thud(g, m[e] * heads[h] + m[e+1] * heads[h+1] + m[e+2] * heads[h+2] + m[e+3], m[e+8] * heads[h] + m[e+9] * heads[h+1] + m[e+10] * heads[h+2] + m[e+11], 0); } }
  }
  const HIT = [1.5, 2.0], LAND = { [BACK]: .43, [FORE]: .80 }; // seconds until a dead one hits the ground, and how far through its fall that is
  function lie(g, dt) { const b = g.kind - 8; g.dead += dt; g.fade += dt; const u = g.dead / HIT[b] * LAND[g.clip]; if (u < 1.4) { sample(b, g.clip, (H.fall - 1) * Math.min(1, u), false); mix(g, ease(0, .35, g.fade)); } if (!g.fell && u >= LAND[g.clip]) { g.fell = true; if (dt < .5) thud(g, g.x + Math.sin(g.yaw) * (g.clip === BACK ? -1 : 1) * H.tall[b] * .35, g.z + Math.cos(g.yaw) * (g.clip === BACK ? -1 : 1) * H.tall[b] * .35, 1); }
    const sink = Math.max(0, g.dead - 200) * .25; if (sink > 2.5) g.on = false; bones(g, b, sink); }
  function update(F) { if (ready === F.time) return; ready = F.time; const dt = F.dt || 0; now += dt; let any = false;
    if (!F.S || F.S[79] > 0) { const d = F.horde; for (let i = 0, o = 0; i < F.nZ; i++, o += 6) if ((d[o+5] & 15) > 7) { const x = d[o], z = d[o+1], kind = d[o+5] & 15; let g = near(x, z, 9, false); if (g && (g.kind !== kind || g.seen === now && dt > 0 && g.id !== i)) g = null;
      if (!g) { g = all.find(q => !q.on) || all.find(q => q.dead) || all[0]; g.on = true; g.dead = 0; g.kind = kind; g.x = g.tx = x; g.z = g.tz = z; g.yaw = Math.atan2(d[o+2], d[o+3]); g.v = 2; g.step = 0; g.act = 0; g.at = 0; g.clip = WALK; g.fade = 9; g.low[0] = g.low[1] = 0; }
      g.id = i; g.seen = now; g.look = d[o+5] & 1023; g.share = F.S ? F.S[80] : 1; g.x = x; g.z = z; if (Math.hypot(d[o+2], d[o+3]) > .5) { let a = Math.atan2(d[o+2], d[o+3]) - g.yaw; a -= Math.round(a / 6.28318) * 6.28318; g.yaw += a * Math.min(1, dt * 2.2); } } }
    for (const g of all) { if (!g.on) continue; if (g.dead) lie(g, dt); else if (g.seen === now) live(g, dt); else if (F.S && !F.S[79] && g.seen < now - 1) g.on = false; } }
  const shown = g => g.on && (g.dead > 0 || g.seen === now);
  // Before the scene is drawn: poses and shadow pictures, so that the main picture is not interrupted.
  function before(F) { update(F); const l = C.wx.dir, steep = Math.max(.42, l[1]);
    for (const g of all) { if (!shown(g)) continue; g.pic ||= target(PIC, PIC, [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE]); const t = H.tall[g.kind-8]; g.box[0] = g.x - l[0] / steep * t * .5; g.box[1] = g.z - l[2] / steep * t * .5; g.box[2] = t * (.62 + .5 * Math.hypot(l[0], l[2]) / steep) + (g.dead ? t * .4 : 0); g.box[3] = steep;
      gl.bindFramebuffer(gl.FRAMEBUFFER, g.pic.fb); gl.viewport(0, 0, PIC, PIC); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.clearColor(0, 0, 0, 1); const u = common(flat_, F); gl.uniform4fv(u['uBone[0]'], g.bone); gl.uniform4fv(u.uBox, g.box); gl.bindVertexArray(vao); const m = H.m[g.kind-8]; gl.drawElements(gl.TRIANGLES, m[1], gl.UNSIGNED_SHORT, m[0] * 2); } }
  function draw(F, stats) { update(F); let u = null; for (const g of all) { if (!shown(g)) continue; if (!u) { u = common(body, F); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.uAtlas, 5); gl.bindVertexArray(vao); }
      const b = g.kind - 8, l = g.look, cold = g.dead ? Math.min(1, g.dead / 5) : 0; gl.uniform4fv(u['uBone[0]'], g.bone); gl.uniform4f(u.uMood, l & 128 || g.act === ROAR ? 1 : 0, l & 512 ? 1 : 0, l & 32 && !g.dead ? .8 : 0, (b ? 1.5 + 1.5 * (1 - g.share) + (g.act ? 1.2 : 0) : 2.2) * (1 - cold) * (F.day > .6 ? .7 : 1)); gl.uniform3f(u.uFell, cold, H.tall[b], b ? 1.0 : 2.3); const m = H.m[b]; gl.drawElements(gl.TRIANGLES, m[1], gl.UNSIGNED_SHORT, m[0] * 2); stats.tris += m[1] / 3; } }
  function shade(F) { let on = false; for (const g of all) if (shown(g) && g.pic) on = true; for (const p of puffs) if (now - p.t < p.s) on = true; if (!on) return; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(quad); let u = common(cast, F); gl.uniform1i(u.uAtlas, 6);
    gl.activeTexture(gl.TEXTURE6); for (const g of all) { if (!shown(g) || !g.pic) continue; gl.bindTexture(gl.TEXTURE_2D, g.pic.t); gl.uniform4fv(u.uBox, g.box); gl.uniform1f(u.uDark, .62); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
    u = common(pool, F); for (const g of all) { if (!shown(g)) continue; const b = g.kind - 8, k = (b ? .13 + .07 * (1 - g.share) + (g.act ? .06 : 0) : .15 + (g.act ? .07 : 0)) * (1 - .9 * F.day) * Math.max(0, 1 - g.dead / 4); if (k <= 0) continue; gl.uniform4f(u.uAt, g.x, g.z, b ? 13 : 9, 0); gl.uniform3f(u.uGlow, k, k * .26, k * .05); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    u = common(halo, F); const vp = view.cam.vp; gl.uniform2f(u.uGrow, Math.hypot(vp[0], vp[4], vp[8]), Math.hypot(vp[1], vp[5], vp[9]));
    for (const g of all) { if (!shown(g)) continue; const b = g.kind - 8, m = g.bone, k = (1 - .75 * F.day) * Math.max(0, 1 - g.dead / 3) * (g.act ? 1.6 : 1) * (.88 + .12 * Math.sin(now * 7)); if (k > .02) for (const p of EYE[b]) { gl.uniform4f(u.uAt, m[60] * p[0] + m[61] * p[1] + m[62] * p[2] + m[63], m[64] * p[0] + m[65] * p[1] + m[66] * p[2] + m[67], m[68] * p[0] + m[69] * p[1] + m[70] * p[2] + m[71], b ? .74 : .52); gl.uniform3f(u.uGlow, 1.5 * k, (g.look & 128 ? .06 : b ? .42 : .22) * k, .04 * k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }
    u = common(dust, F); for (const p of puffs) { const a = (now - p.t) / p.s; if (a < 0 || a >= 1) continue; gl.uniform4f(u.uAt, p.x, p.z, p.r, a); gl.uniform1f(u.uDark, p.a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.depthMask(true); gl.disable(gl.BLEND); }
  // The rules call the moves: 26 fists rise (0; above that a blow lands), 27 a wreck is picked up (0) and thrown (1), 28 a charge (1) or a roar (2 and up), 19 it dies.
  function event(t, x, z, v) { if (t === 19) { const g = near(x, z, 30, false); if (g) { g.x = x; g.z = z; kill(g); } return; } if (t < 26 || t > 28) return; const g = near(x, z, 40, false); if (!g) return; if (t === 26) { if (!v) { g.act = SLAM; g.at = 0; if (g.clip === SLAM) play(g, SLAM); } } else if (t === 27) { if (v === 1) { if (g.act === HURL) g.at = Math.max(g.at, 1); } else if (!v) { g.act = HURL; g.at = 0; } } else if (v > 1) { g.act = ROAR; g.at = 0; } }
  // A dead boss in the rules' list of bodies that we did not see fall, after a page came back or from out of view.
  function fallen(x, z, kind, F) { if (near(x, z, 14, true)) return; const w = near(x, z, 14, false); if (w && w.kind === kind) { kill(w); return; } const g = all.find(q => !q.on); if (!g) return; g.on = true; g.kind = kind; g.x = x; g.z = z; g.yaw = Math.atan2(128 - x, 128 - z); g.look = 0; g.clip = FORE; g.fade = 9; g.dead = 9; g.fell = true; sample(kind - 8, FORE, H.fall - 1, false); g.old.set(T); mix(g, 1); bones(g, kind - 8, 0); }
  return { before, draw, shade, event, fallen, reset() { for (const g of all) g.on = false; for (const p of puffs) p.t = -9; } };
}
