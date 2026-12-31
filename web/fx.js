// Ground, light map, particles, beams, rings, stains and the final grade.
Art.want('fx', 'art/fx.webp'); Art.want('ground', 'art/ground.webp');
function Effects(C) {
  const { gl, hdr, lite, LS, P, VERT, prog, buf, mesh, attach, sprite, dyn, up, tex, target, common, noise, light, decal, shT, shF, uSh, view } = C;
  // Ground: four baked materials (dirt, gravel, dead grass, asphalt) blended by height, plus frost, tracks, puddles and stains.
  P.ground = prog(`layout(location=0) in vec2 aP; out vec3 vW; void main(){ vW = vec3(aP.x, 0.0, aP.y); gl_Position = uVP * vec4(vW, 1.0); }`,
`in vec3 vW; out vec4 o; uniform vec4 uGrid; uniform highp sampler2DArray uGr;
${lite ? 'uniform sampler2D uMap;' : ''} vec3 a, nn; float ht;
void lay(vec4 t, vec3 tint, float m, float bump){ float k = smoothstep(0.0, 0.24, t.a * 0.7 + m * 1.9 - 1.3); a = mix(a, tint * pow(t.r * 2.0, 1.7), k); nn = mix(nn, vec3((0.5 - t.gb) * bump, 1.0), k); ht = mix(ht, t.a, k); }
void main(){ vec2 p = vW.xz; vec4 t0 = texture(uGr, vec3(p / 11.0, 0.0)); ${lite ? 'vec4 M = texture(uMap, (p + 64.0) / 384.0); float n1 = M.r, n2 = M.g, n3 = t0.a, n4 = M.b;' : 'float n1 = texture(uNoise, p * 0.006).r, n2 = texture(uNoise, p * 0.043 + 0.3).r, n3 = texture(uNoise, p * 0.31).r, n4 = texture(uNoise, p.yx * 0.017 + 0.6).r;'}
  float sx = p.x - 128.0 - sin((p.y - 128.0) * 0.022) * 15.0, sz = p.y - 128.0 + sin((p.x - 128.0) * 0.019) * 17.0, rx = abs(sx), rz = abs(sz), rr = min(rx, rz), r = rr + (n3 - 0.5) * 1.1 + (n2 - 0.5) * 0.9;
  float far = length(p - 128.0), town = 1.0 - smoothstep(30.0, 62.0, far + (n1 - 0.5) * 34.0);
  float road = 1.0 - smoothstep(3.3, 4.2, r), mg = (1.0 - town) * smoothstep(0.36, 0.60, n2 * 0.55 + n4 * 0.55) * smoothstep(3.0, 7.0, r), ms = max(smoothstep(0.60, 0.74, n4 * 0.6 + n3 * 0.2 + n1 * 0.25) * 0.9, (1.0 - smoothstep(4.0, 6.6, r)) * 0.85);
  vec3 cg = mix(vec3(0.115,0.098,0.055), vec3(0.062,0.072,0.040), n4) * (0.7 + 0.6 * n2), cs = vec3(0.118,0.113,0.108) * (0.8 + 0.4 * n2), cr = vec3(0.050,0.051,0.056) * (0.8 + 0.45 * n2);
  ${lite ? 'float wh = road > 0.5 ? 3.0 : mg > ms ? 2.0 : 1.0; vec4 t3 = texture(uGr, vec3(p / 11.0, wh));' : 'vec4 t1 = texture(uGr, vec3(p.yx / 8.0 + 0.37, 1.0)), t2 = texture(uGr, vec3(mat2(0.8, 0.6, -0.6, 0.8) * p / 7.0, 2.0)), t3 = texture(uGr, vec3(p / 13.0, 3.0));'}
  a = mix(vec3(0.082,0.070,0.055), vec3(0.128,0.106,0.082), town) * pow(t0.r * 2.0, 1.7) * (0.72 + 0.56 * n2); nn = vec3((0.5 - t0.gb) * 2.6, 1.0); ht = t0.a;
  ${lite ? 'lay(t3, wh > 2.5 ? cr : wh > 1.5 ? cg : cs, wh > 2.5 ? 1.0 : max(mg, ms), 2.0);' : 'lay(t2, cg, mg, 1.7); lay(t1, cs, ms, 2.4); lay(t3, cr, road, 1.8);'}
  // Faded centre line, then two worn wheel tracks.
  float along = rx < rz ? p.y : p.x; a = mix(a, vec3(0.30,0.25,0.13), (1.0 - smoothstep(0.09, 0.16, rr)) * step(0.5, fract(along * 0.14)) * smoothstep(0.42, 0.56, t3.r + n2 * 0.12) * road * 0.8);
  float tr = smoothstep(0.42, 0.12, abs(abs(rr - 1.75) - 0.62)) * smoothstep(0.32, 0.6, n4 + n3 * 0.15); a *= 1.0 - tr * 0.34;
  // Frost lies in the hollows away from the town.
  float frost = smoothstep(0.54, 0.80, n1 * 0.62 + n4 * 0.36 + (1.0 - ht) * 0.13) * (1.0 - town * 0.85) * (1.0 - road * 0.55); a = mix(a, vec3(0.21,0.23,0.26) * (0.72 + 0.5 * n3), frost * mix(0.34, 0.5, uDay)); nn.xy *= 1.0 - frost * 0.45;
  vec2 d = texture(uDecal, p / 256.0).rg; float gore = smoothstep(0.28, 0.64, d.r * (0.45 + n3 * 0.8 + (0.5 - ht) * 0.6)), burn = smoothstep(0.08, 0.85, d.g * (0.55 + n2 * 0.5 + ht * 0.35));
  a = mix(a, vec3(0.012,0.011,0.011) * (0.6 + t0.r), burn * 0.9); a = mix(a, vec3(0.024,0.0040,0.003), gore * 0.80);
  float pud = smoothstep(0.60, 0.68, ${lite ? 'M.a' : 'texture(uNoise, p * 0.027 + 0.17).r'} * 0.75 + (1.0 - ht) * 0.28) * max(road, town * 0.7) * (1.0 - burn), wet = max(pud, gore * 0.55); a *= 1.0 - pud * 0.55;
  vec3 n = normalize(vec3(nn.x * (1.0 - pud), 1.0, nn.y * (1.0 - pud)));
  // The light map's slope says where the light comes from, so lamps rake across the bumps.
  vec3 raw = textureLod(uLight, p / 256.0, 0.0).rgb * ${(1 / LS).toFixed(1)}, lp = raw / (1.0 + max(raw.r, max(raw.g, raw.b)) * 0.34); float s0 = dot(raw, vec3(1));
  ${lite ? 'vec2 px = dFdx(p), py = dFdy(p), ds = vec2(dFdx(s0), dFdy(s0)); float dt = px.x * py.y - px.y * py.x; vec2 g = 2.5 * vec2(ds.x * py.y - ds.y * px.y, ds.y * px.x - ds.x * py.x) / (abs(dt) < 1e-7 ? 1e-7 : dt);' : `float s1 = dot(textureLod(uLight, (p + vec2(2.5, 0)) / 256.0, 0.0).rgb, vec3(${(1 / LS).toFixed(1)})), s2 = dot(textureLod(uLight, (p + vec2(0, 2.5)) / 256.0, 0.0).rgb, vec3(${(1 / LS).toFixed(1)})); vec2 g = vec2(s1 - s0, s2 - s0);`} g /= length(g) + 0.04 * s0 + 0.01;
  float sh = moonlit(vW + vec3(0,0.05,0)); vec3 V = normalize(uEye - vW);
  float dim = mix(0.52, 1.0, uDay); vec3 c = a * ((sky(n) * (0.62 + 0.55 * ht) + moonc() * max(dot(n, L), 0.0) * sh) * dim + lp * clamp(n.y + dot(n.xz, g) * 1.25, 0.12, 2.2));
  vec3 rf = reflect(-V, normalize(vec3(n.x * 0.4 + (n3 - 0.5) * 0.05, 1.0, n.z * 0.4 + (n2 - 0.5) * 0.05))); float fr = 0.05 + 0.5 * pow(1.0 - max(V.y, 0.0), 3.0);
  c += wet * (sky(vec3(0,1,0)) * fr * 1.5 + moonc() * sh * pow(max(dot(rf, L), 0.0), 48.0) * 0.8 + lp * (0.035 + fr * 0.35));
  // Low mist drifts in from the tree line; only the ground takes it, so things stand up out of it.
  float mi = smoothstep(46.0, 112.0, far) * smoothstep(0.34, 0.80, ${lite ? 'n4 * 0.6 + n1 * 0.5' : 'texture(uNoise, p * 0.0075 + uTime * vec2(0.0035, 0.0016)).r * 0.75 + texture(uNoise, p * 0.021 - uTime * vec2(0.004, 0.002)).r * 0.4'}) * mix(0.34, 0.20, uDay); c = mix(c, (sky(vec3(0,1,0)) * 0.62 + moonc() * 0.10) * mix(0.42, 1.0, uDay) + lp * 0.10, mi);
  if (uGrid.w > 0.0) { vec2 q = abs(fract(p * 0.5) - 0.5); float w = fwidth(p.x) * 0.55; float line = smoothstep(0.5 - w, 0.5, max(q.x, q.y)), m = 1.0 - smoothstep(4.0, 17.0, distance(p, uGrid.xy)); c += vec3(0.42,0.52,0.58) * line * m * step(length(p - 128.0), 78.0) * mix(0.075, 0.15, uDay); }
  o = vec4(fog(c, vW), 1.0); }`);
  // Particles. Fire, smoke, dust and gas play frames of the baked gas simulation: heat in red, cover in green, light from above in blue.
  P.puff = prog(`layout(location=0) in vec2 aP; layout(location=4) in vec3 iA; layout(location=5) in vec3 iB; uniform vec3 uR, uU; out vec2 vQ; out vec3 vF; flat out vec3 vK; out vec4 vL;
void main(){ float k = iB.z, t = iB.y, s = iB.x, h = fract(s * 91.7), h2 = fract(s * 417.3), a = 0.0, lift = 0.0, fr = 0.0, m = k; vec2 q = aP;
  if (k < 0.5 && s < 0.75) { m = 8.0; fr = 32.0 + fract(h + uTime * 1.5) * 16.0; s *= 1.9 * smoothstep(0.0, 0.2, t) * (1.0 - t * 0.35); q.x *= 0.6; lift = 0.62; }
  else if (k < 0.5) { fr = pow(t, 1.1) * 27.0; s *= 0.95 + t * 0.7; a = (h - 0.5) * 2.4; lift = 0.4; }
  else if (k < 1.5) { fr = 48.0 + t * 15.0; s *= (0.7 + t * 1.3) * min(1.0, 2.0 / s + 0.35); a = h * 6.28 + t * 0.5; lift = 0.5; }
  else if (k < 2.5) { q *= vec2(0.55, 2.2 - t); }
  else if (k > 3.5 && k < 5.5) { fr = 48.0 + t * 15.0; s *= 0.75 + t * 1.5; a = h * 6.28 + t * 0.6; lift = 0.4; }
  else if (k > 5.5 && k < 6.5) { fr = 1.0 + t * 23.0; s *= 0.35 + t * 1.35; a = h * 6.28 + t; }
  else a = h * 6.28 + t * 9.0;
  vec2 r = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a)); vec3 w = iA + (uR * r.x + uU * r.y) * s; w.y += s * lift; vQ = vec2(h2 > 0.5 && m != 8.0 ? -aP.x : aP.x, aP.y); vF = vec3(fr, w.y / (s * 0.45 + 0.05), t); vK = vec3(m, h, h2);
  vec3 lp = lamp(iA); vL = vec4(lp + mix(vec3(0.13,0.155,0.20), vec3(0.62,0.58,0.54), uDay), clamp(2.6 / iB.x, 0.22, 1.0)); if (k > 5.5 && k < 6.5) w.y += 2.6 * sin(min(t * 1.4, 1.0) * 3.14); gl_Position = uVP * vec4(w, 1.0); }`,
`in vec2 vQ; in vec3 vF; flat in vec3 vK; in vec4 vL; out vec4 o; uniform sampler2D uFx;
vec3 cell(float f){ vec2 c = vec2(mod(f, 8.0), floor(f / 8.0)); return texture(uFx, (c + clamp(vQ * vec2(0.5, -0.5) + 0.5, 0.012, 0.988)) / 8.0).rgb; }
vec3 burnc(float h){ return vec3(1.0,0.20,0.028) * h * h * 2.0 + vec3(1.0,0.43,0.085) * smoothstep(0.30, 0.85, h) * 1.25 + vec3(0.70,0.72,0.50) * smoothstep(0.74, 1.0, h) * 1.15; }
void main(){ float k = vK.x, t = vF.z, f = 1.0 - t, soft = smoothstep(0.0, 1.0, vF.y);
  if (k < 1.5 || (k > 3.5 && k < 6.5) || k > 7.5) {
    float b = k > 7.5 ? 32.0 : k < 0.5 || k > 5.5 ? 0.0 : 48.0, n = b > 0.0 ? 16.0 : 32.0, g = vF.x - b, i = floor(g), j = k > 7.5 ? mod(i + 1.0, n) : min(i + 1.0, n - 1.0); vec3 x = mix(cell(b + i), cell(b + j), g - i);
    if (b != 48.0) { float rough = texture(uNoise, vQ * 0.16 + vK.yz + t * 0.10).r, heat = min(x.r * (k > 7.5 ? 1.0 : 0.72 + 0.95 * rough), 1.0), cov = clamp(x.g * 1.15, 0.0, 1.0) * mix(1.0, vL.w, smoothstep(0.35, 0.7, t)), end = smoothstep(0.0, k > 7.5 ? 0.15 : 0.4, f) * (k > 7.5 ? smoothstep(1.0, 0.85, abs(vQ.x)) * smoothstep(1.0, 0.9, abs(vQ.y)) : soft * smoothstep(1.0, 0.72, length(vQ))); float hot = smoothstep(0.05, 0.4, heat); if (k > 7.5) { cov = hot * 0.6; } else if (k > 5.5) { cov *= 0.40; end *= smoothstep(0.15, 0.50, t) * 0.8; }
      o = vec4((vec3(0.045,0.040,0.038) * vL.rgb * x.b * 1.6 * cov * (1.0 - hot) + burnc(heat) * (k > 5.5 && k < 6.5 ? 0.62 : 1.0) * 1.25 * (0.35 + 0.65 * max(cov, hot))) * end, cov * end); return; }
    float cov = smoothstep(0.02, 0.9, x.g) * soft * smoothstep(1.05, 0.8, length(vQ)) * (k < 1.5 ? smoothstep(0.04, 0.34, t) : smoothstep(0.0, 0.1, t)) * smoothstep(0.0, 0.7, f), lum = 0.35 + x.b * 1.0;
    if (k < 1.5) { cov *= 0.46 * vL.w; vec3 li = mix(vL.rgb, vec3(dot(vL.rgb, vec3(0.333))), 0.45); o = vec4(mix(vec3(0.045,0.042,0.041), vec3(0.090,0.090,0.095), t) * lum * li * 1.4 * cov, cov); }
    else if (k < 4.5) { cov *= 0.5; o = vec4(vec3(0.165,0.135,0.10) * lum * vL.rgb * cov, cov); }
    else { cov *= 0.36; o = vec4(vec3(0.050,0.058,0.022) * lum * (vL.rgb * 0.7 + 0.20) * cov, cov * 0.85); } return; }
  float r = length(vQ);
  if (k < 2.5) { float e = max(1.0 - r, 0.0); o = vec4((vec3(2.6,0.75,0.12) * e + vec3(2.4,1.7,0.8) * e * e * e) * f * f * 1.6, 0.0); }
  else if (k < 3.5) { float a = smoothstep(1.0, 0.6, r + vK.y * 0.2); o = vec4(vec3(0.060,0.012,0.007) * (vL.rgb + 0.06) * (1.3 - r * 0.6) * a, a); }
  else { if (max(abs(vQ.x), abs(vQ.y) * (1.0 + vK.y)) > 0.7) discard; o = vec4(mix(vec3(0.075,0.055,0.042), vec3(0.09,0.09,0.095), vK.y) * (vL.rgb + 0.03) * (0.7 + 0.5 * vQ.y), 1.0); } }`);
  // Beams. Style 0 hot core with falloff, 1 soft light shaft, 2 flat, 3 flame jet (alpha runs 0 to 1 along it).
  P.line = prog(`layout(location=0) in vec3 aP; layout(location=1) in vec4 aC; layout(location=2) in vec2 aU; out vec4 vC; out vec2 vU; out vec3 vW; void main(){ vC = aC; vU = aU; vW = aP; gl_Position = uVP * vec4(aP, 1.0); }`,
`in vec4 vC; in vec2 vU; in vec3 vW; out vec4 o; vec3 burnc(float h){ return vec3(1.0,0.20,0.028) * h * h * 2.0 + vec3(1.0,0.43,0.085) * smoothstep(0.30, 0.85, h) * 1.25 + vec3(0.70,0.72,0.50) * smoothstep(0.74, 1.0, h) * 1.15; }
void main(){ if (vU.y > 2.5) { float u = vC.a, sd = vC.r, n = texture(uNoise, vec2(u * 0.50 - uTime * 1.7 + sd, vU.x * 0.13 + sd * 3.1)).r, n2 = texture(uNoise, vec2(u * 1.3 - uTime * 2.9, vU.x * 0.30 + sd)).r;
    float d = 1.0 - abs(vU.x + (n2 - 0.5) * 0.5 * u) - (n - 0.38) * (0.35 + 1.5 * u), body = smoothstep(0.0, 0.45, d), end = smoothstep(1.0, 0.50, u + (n2 - 0.5) * 0.45) * smoothstep(1.0, 0.60, u + vU.x * vU.x * 0.22) * smoothstep(1.0, 0.55, abs(vU.x)) * vC.g, h = clamp(body * (1.06 - u * 0.62) * (0.50 + 0.72 * n2 + 0.25 * smoothstep(0.4, 0.9, d)), 0.0, 1.0); o = vec4(burnc(h) * body * end * 0.85, body * end * 0.55); return; }
  float b = max(1.0 - vU.x * vU.x, 0.0), e = 1.0; if (vU.y < 0.5) e = b * b * b * 0.30 + pow(b, 22.0); else if (vU.y < 1.5) e = b * b * (0.72 + 0.56 * texture(uNoise, vW.xz * 0.018 + vec2(uTime * 0.012, vW.y * 0.05)).r); o = vC * e; }`);
  P.ring = prog(`layout(location=0) in vec2 aP; uniform vec4 uAt; out vec2 vQ; void main(){ vQ = aP; gl_Position = uVP * vec4(uAt.x + aP.x * uAt.z, 0.12, uAt.y + aP.y * uAt.z, 1.0); }`,
`in vec2 vQ; out vec4 o; uniform vec4 uCol, uAt; void main(){ float r = length(vQ) * uAt.z; if (r > uAt.z) discard; float w = max(fwidth(r) * 0.9, 0.05); float edge = smoothstep(uAt.z - w * 2.4, uAt.z - w * 1.2, r) * smoothstep(uAt.z, uAt.z - w * 0.8, r); float in1 = pow(r / uAt.z, 7.0); float hatch = smoothstep(0.42, 0.58, abs(fract((vQ.x + vQ.y) * uAt.z * 0.2 + uTime * 0.25) - 0.5) * 2.0); float a = edge * mix(0.42, 0.8, uAt.w) + in1 * mix(0.028, 0.12, uAt.w) + uAt.w * (0.018 + hatch * 0.028); o = vec4(uCol.rgb * a, a * 0.3) * uCol.a; }`);
  // Ash and thin snow falling around the camera; needs no buffers.
  P.ash = prog(`uniform vec4 uC; uniform float uPt; out float vA; out vec3 vL; float h(float n){ return fract(sin(n * 127.1) * 43758.5453); }
void main(){ float i = float(gl_VertexID), sp = 0.6 + h(i + 7.0); vec3 b = vec3(uC.z, 26.0, uC.z), q = vec3(h(i), h(i + 1000.0), h(i + 2000.0)) * b + vec3(uTime * (1.1 + sp * 0.8) + sin(uTime * 0.7 * sp + i) * 0.6, -uTime * sp * 1.5, uTime * 0.5 + cos(uTime * 0.6 * sp + i * 2.0) * 0.6), o = vec3(uC.x, 0.0, uC.y) - b * vec3(0.5, 0.0, 0.5); q = o + mod(q - o, b);
  vL = lamp(q) * 0.8 + mix(vec3(0.10,0.13,0.19), vec3(0.5), uDay); vec2 e = abs(q.xz - uC.xy) / b.xz * 2.0; vA = (0.35 + 0.4 * h(i + 3000.0)) * smoothstep(1.0, 0.7, max(e.x, e.y)) * smoothstep(0.0, 2.0, q.y) * smoothstep(26.0, 20.0, q.y); gl_Position = uVP * vec4(q, 1.0); gl_PointSize = clamp(uPt * (0.05 + 0.06 * h(i + 4000.0)) / gl_Position.w, 1.0, 9.0); }`,
`in float vA; in vec3 vL; out vec4 o; void main(){ float a = smoothstep(1.0, 0.2, length(gl_PointCoord * 2.0 - 1.0)) * vA * mix(1.0, 0.35, uDay); o = vec4(vL * 0.62 * a, a * 0.4); }`);
  P.light = prog(`layout(location=0) in vec2 aP; layout(location=4) in vec4 iA; layout(location=5) in vec4 iB; out vec2 vQ; out vec4 vB; void main(){ vQ = aP; vB = iB; vec2 p = iA.xy + aP * iA.z; gl_Position = vec4(p / 128.0 - 1.0, 0.0, 1.0); }`,
`in vec2 vQ; in vec4 vB; out vec4 o; void main(){ float r = length(vQ), q = max(1.0 - r * r, 0.0), f = q * q * (0.45 + 1.0 / (1.0 + 14.0 * r * r)); if (vB.w > -9.0) { float a = atan(vQ.y, vQ.x) - vB.w; a = abs(mod(a + 3.14159, 6.28318) - 3.14159); float beam = smoothstep(0.44, 0.10, a) * smoothstep(0.03, 0.22, r) * smoothstep(1.0, 0.5, r); f = beam * (0.72 + 0.35 * r) + q * q * q * 0.08; } o = vec4(vB.rgb * f, 1.0); }`, true);
  P.decal = prog(`layout(location=0) in vec2 aP; layout(location=4) in vec4 iA; out vec2 vQ; out float vK; void main(){ vQ = aP; vK = iA.w; gl_Position = vec4((iA.xy + aP * iA.z * 1.25) / 128.0 - 1.0, 0.0, 1.0); }`,
`in vec2 vQ; in float vK; out vec4 o; uniform sampler2D uNoise; void main(){ float n = texture(uNoise, gl_FragCoord.xy * 0.021 + vQ * 0.13).r, ang = texture(uNoise, vec2(atan(vQ.y, vQ.x) * 0.32, 0.37)).r; float r = length(vQ) + (n - 0.5) * 1.2, a = smoothstep(1.0, 0.25, r + (ang - 0.5) * (vK > 0.5 ? 0.9 : 0.4)); o = vK > 0.5 ? vec4(0.0, a * 0.7, 0.0, 1.0) : vec4(a * 0.30, 0.0, 0.0, 1.0); }`, true);
  const FULL = `layout(location=0) in vec2 aP; out vec2 vU; void main(){ vU = aP * 0.5 + 0.5; gl_Position = vec4(aP, 0.0, 1.0); }`;
  P.down = prog(FULL, `in vec2 vU; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; uniform float uCut; void main(){ vec3 c = vec3(0); for (int i = 0; i < 4; i++) { vec3 s = min(texture(uT, vU + vec2(i % 2 == 0 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0) * uPx).rgb, vec3(8.0)); c += s; } c *= 0.25; if (uCut > 0.0) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uCut, uCut * 3.0, l); c /= 1.0 + max(l - 1.0, 0.0) * 0.35; } o = vec4(c, 1.0); }`, true);
  P.up = prog(FULL, `in vec2 vU; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; void main(){ vec3 c = texture(uT, vU).rgb * 2.0; for (int i = 0; i < 4; i++) c += texture(uT, vU + vec2(i % 2 == 0 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0) * uPx * 1.5).rgb; o = vec4(c / 6.0, 1.0); }`, true);
  P.post = prog(FULL, `in vec2 vU; out vec4 o; uniform sampler2D uT, uB; uniform float uTime, uRed, uDay;
vec3 film(vec3 c){ return (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); }
void main(){ vec3 c = texture(uT, vU).rgb + texture(uB, vU).rgb * mix(0.24, 0.12, uDay); c *= mix(1.55, 1.12, uDay); float m = max(c.r, max(c.g, c.b)) + 1e-4; c = mix(film(c), c / m * film(vec3(m)), 0.38); c = clamp(c, 0.0, 1.0); c = pow(c, vec3(1.0 / 2.2));
  float l = dot(c, vec3(0.3, 0.59, 0.11)); c *= mix(mix(vec3(0.90,0.985,1.10), vec3(1.0), uDay), mix(vec3(1.035,1.0,0.95), vec3(1.03,1.0,0.955), uDay), smoothstep(0.05, 0.65, l)); c = mix(c, c * c * (3.0 - 2.0 * c), 0.42);
  vec2 q = (vU - 0.5) * 2.0; float v = dot(q * q, vec2(0.5)); c *= 1.0 - v * v * mix(0.42, 0.20, uDay); float e = smoothstep(0.80, 1.04, max(abs(q.x), abs(q.y))); c = mix(c, vec3(0.42,0.025,0.018), e * e * uRed * 0.42); float g = fract(sin(dot(gl_FragCoord.xy + uTime * 61.0, vec2(12.9898, 78.233))) * 43758.5453); o = vec4(c + (g - 0.5) * 0.011, 1.0); }`, true);

  P.fade = prog(FULL, `out vec4 o; void main(){ o = vec4(0.0); }`, true);

  // Baked art: the gas flipbook on unit 6, ground materials on unit 7 as brightness, slope and height.
  const mips = (t, lod) => { const x = gl.getExtension('EXT_texture_filter_anisotropic'); gl.generateMipmap(t); gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (lod) gl.texParameteri(t, gl.TEXTURE_MAX_LEVEL, lod); else if (x) gl.texParameterf(t, x.TEXTURE_MAX_ANISOTROPY_EXT, 4); };
  const book = gl.createTexture(); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, book); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  if (Art.img.fx) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, Art.img.fx); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); mips(gl.TEXTURE_2D, 3); } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  const land = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D_ARRAY, land);
  (() => { const im = Art.img.ground, N = im ? im.width / 2 : 1; gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(N)) + 1, gl.RGBA8, N, N, 4); if (!im) { gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 0, 1, 1, 4, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(16).fill(128)); return; }
    const cv = document.createElement('canvas'); cv.width = N * 2; cv.height = N; const x = cv.getContext('2d', { willReadFrequently: true }), out = new Uint8Array(N * N * 4), W = N * 2;
    for (let k = 0; k < 4; k++) { x.drawImage(im, 0, k * N, W, N, 0, 0, W, N); const d = x.getImageData(0, 0, W, N).data, H = (i, j) => d[((j + N) % N * W + N + (i + N) % N) * 4]; for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o += 4) { out[o] = d[(j * W + i) * 4]; out[o+1] = 128 + Math.max(-127, Math.min(127, H(i + 1, j) - H(i - 1, j))); out[o+2] = 128 + Math.max(-127, Math.min(127, H(i, j + 1) - H(i, j - 1))); out[o+3] = H(i, j); } gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, k, N, N, 1, gl.RGBA, gl.UNSIGNED_BYTE, out); }
    mips(gl.TEXTURE_2D_ARRAY); })();
  gl.activeTexture(gl.TEXTURE0);
  // Phones read the slow ground masks from one picture instead of four noise lookups (six texture reads a pixel in all, against nineteen).
  let map = null; if (lite) { map = target(1024, 1024, [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE]); const m = prog(FULL, `in vec2 vU; out vec4 o; uniform sampler2D uNoise; void main(){ vec2 p = vU * 384.0 - 64.0; o = vec4(texture(uNoise, p * 0.006).r, texture(uNoise, p * 0.043 + 0.3).r, texture(uNoise, p.yx * 0.017 + 0.6).r, texture(uNoise, p * 0.027 + 0.17).r); }`, true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, map.fb); gl.viewport(0, 0, 1024, 1024); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.useProgram(m.p); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, noise); gl.uniform1i(m.u.uNoise, 1); gl.bindVertexArray(sprite()); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, map.t); mips(gl.TEXTURE_2D); }
  const vNone = gl.createVertexArray();
  const I = { q: dyn(), l: dyn(), d: dyn() };
  const vPuff = sprite(I.q, [3, 3]), vLight = sprite(I.l, [4, 4]), vDecal = sprite(I.d, [4]), vQuad = sprite();
  const vGround = gl.createVertexArray(); gl.bindVertexArray(vGround); buf(new Float32Array([-260,-260, 520,-260, -260,520, 520,520])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const vLine = gl.createVertexArray(), lineB = dyn(), LMAX = 5000, line = new Float32Array(LMAX * 6 * 9); let ln = 0;
  gl.bindVertexArray(vLine); gl.bindBuffer(gl.ARRAY_BUFFER, lineB); [[0,3,0],[1,4,12],[2,2,28]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 36, o); });
  // Camera-facing ribbon. Style 0 hot core with falloff, 1 soft shaft, 2 flat.
  function ribbon(a, b, w0, w1, c0, c1, style = 0, whole) {
    if (ln > LMAX * 6 - 6) return; const e = view.cam.e, A = whole ? whole[0] : a, B = whole ? whole[1] : b, d = [B[0]-A[0], B[1]-A[1], B[2]-A[2]], v = [e[0]-A[0], e[1]-A[1], e[2]-A[2]]; let s = [d[1]*v[2]-d[2]*v[1], d[2]*v[0]-d[0]*v[2], d[0]*v[1]-d[1]*v[0]]; const l = Math.hypot(...s) || 1; s = s.map(q => q / l);
    const put = (p, w, side, c) => { line.set([p[0]+s[0]*w*side, p[1]+s[1]*w*side, p[2]+s[2]*w*side, ...c, side, style], ln); ln += 9; }; const base = ln * 9; ln *= 9;
    put(a, w0, -1, c0); put(a, w0, 1, c0); put(b, w1, 1, c1); put(a, w0, -1, c0); put(b, w1, 1, c1); put(b, w1, -1, c1); ln = (base + 54) / 9;
  }
  function splats(d, n, fade) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, decal.fb); gl.viewport(0, 0, 1024, 1024); gl.disable(gl.DEPTH_TEST);
    if (fade < 0) { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return; }
    if (fade > 0) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 1024, 1024); gl.enable(gl.BLEND); gl.blendColor(0.96, 0.96, 0.96, 1); gl.blendFunc(gl.ZERO, gl.CONSTANT_COLOR); gl.useProgram(P.fade.p); gl.bindVertexArray(vQuad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); }
    if (!n) return; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.decal.p); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, noise); gl.uniform1i(P.decal.u.uNoise, 1); up(I.d, d, n * 4); gl.bindVertexArray(vDecal); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND);
  }
  // World-space light map: every lamp, fire and blast adds into it.
  function lightmap(F) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, light.fb); gl.viewport(0, 0, 384, 384); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.light.p);
    if (!hdr) for (let i = 0; i < F.lights.length / 8; i++) for (let j = 4; j < 7; j++) F.lights[i*8+j] *= LS; up(I.l, F.lights, F.nLights * 8); gl.bindVertexArray(vLight); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, F.nLights);
  }
  function ground(F) {
    const u = common(P.ground, F), g = F.grid; g ? gl.uniform4f(u.uGrid, g[0], g[1], 0, 1) : gl.uniform4f(u.uGrid, 0, 0, 0, 0); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D_ARRAY, land); gl.uniform1i(u.uGr, 7); if (map) { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, map.t); gl.uniform1i(u.uMap, 6); } gl.bindVertexArray(vGround); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  // Everything see-through, after the ground.
  function over(F, one) {
    let u = common(P.ring, F); gl.bindVertexArray(vQuad); for (const r of F.rings) { gl.uniform4f(u.uAt, r.x, r.z, r.r, r.fill ? 1 : 0); gl.uniform4fv(u.uCol, r.c); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    for (const g of F.ghosts) one(g.k, g.x, 0, g.z, g.yaw || 0, 1, F, g.c);
    if (F.nQ) { u = common(P.puff, F); gl.uniform3fv(u.uR, view.cam.R); gl.uniform3fv(u.uU, view.cam.U); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, book); gl.uniform1i(u.uFx, 6); up(I.q, F.puffs, F.nQ * 6); gl.bindVertexArray(vPuff); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, F.nQ); }
    if (ln) { common(P.line, F); up(lineB, line, ln * 9); gl.bindVertexArray(vLine); gl.drawArrays(gl.TRIANGLES, 0, ln); ln = 0; }
    if (F.at) { u = common(P.ash, F); gl.uniform4f(u.uC, F.at[0], F.at[1], Math.min(170, view.cam.dist * 1.5 + 20), 0); gl.uniform1f(u.uPt, gl.drawingBufferHeight * 1.5); gl.bindVertexArray(vNone); gl.drawArrays(gl.POINTS, 0, 420); }
  }
  // Bloom, tone and lens.
  function grade(F, scene, bloom, W, H) {
    gl.bindVertexArray(vQuad); gl.activeTexture(gl.TEXTURE0); let src = scene.r; gl.useProgram(P.down.p); gl.uniform1i(P.down.u.uT, 0);
    bloom.forEach((b, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb); gl.viewport(0, 0, b.w, b.h); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform2f(P.down.u.uPx, .5 / src.w, .5 / src.h); gl.uniform1f(P.down.u.uCut, i ? 0 : (hdr ? .95 : .7)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); src = b; });
    gl.useProgram(P.up.p); gl.uniform1i(P.up.u.uT, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = bloom.length - 1; i > 0; i--) { const d = bloom[i-1], s = bloom[i]; gl.bindFramebuffer(gl.FRAMEBUFFER, d.fb); gl.viewport(0, 0, d.w, d.h); gl.bindTexture(gl.TEXTURE_2D, s.t); gl.uniform2f(P.up.u.uPx, 1 / s.w, 1 / s.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(P.post.p); gl.bindTexture(gl.TEXTURE_2D, scene.r.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, bloom[0].t); gl.uniform1i(P.post.u.uT, 0); gl.uniform1i(P.post.u.uB, 1); gl.uniform1f(P.post.u.uTime, F.time % 10); gl.uniform1f(P.post.u.uRed, F.red); gl.uniform1f(P.post.u.uDay, F.day); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  return { splats, ribbon, lightmap, ground, over, grade, quad: vQuad };
}
