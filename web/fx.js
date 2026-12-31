// Ground, light map, particles, beams, rings, stains and the final grade.
Art.want('fx', 'art/fx.webp'); Art.want('ground', 'art/ground.webp');
function Effects(C) {
  const { gl, hdr, lite, LS, P, VERT, prog, buf, mesh, attach, sprite, dyn, up, tex, target, common, noise, light, decal, shT, shF, uSh, view } = C;
  // Ground: four baked materials (dirt, gravel, dead grass, asphalt) blended by height, plus frost, snow, tracks, puddles, stains and the shade at the foot of buildings.
  P.ground = prog(`layout(location=0) in vec2 aP; out vec3 vW; void main(){ vW = vec3(aP.x, 0.0, aP.y); gl_Position = uVP * vec4(vW, 1.0); }`,
`in vec3 vW; out vec4 o; uniform vec4 uGrid; uniform highp sampler2DArray uGr;
${lite ? 'uniform sampler2D uMap;' : ''} vec3 a, nn; float ht;
void lay(vec4 t, vec3 tint, float m, float bump){ float k = smoothstep(0.0, 0.24, t.a * 0.7 + m * 1.9 - 1.3); a = mix(a, tint * pow(t.r * 2.0, mix(1.7, 1.15, uDay)), k); nn = mix(nn, vec3((0.5 - t.gb) * bump * mix(1.0, 0.7, uDay), 1.0), k); ht = mix(ht, t.a, k); }
void main(){ vec2 p = vW.xz; vec4 t0 = texture(uGr, vec3(p / 11.0, 0.0)); ${lite ? 'vec4 M = texture(uMap, (p + 64.0) / 384.0); float n1 = M.r, n2 = M.g, n3 = t0.a, n4 = M.b;' : 'float n1 = texture(uNoise, p * 0.006).r, n2 = texture(uNoise, p * 0.043 + 0.3).r, n3 = texture(uNoise, p * 0.31).r, n4 = texture(uNoise, p.yx * 0.017 + 0.6).r;'}
  float sx = p.x - 128.0 - sin((p.y - 128.0) * 0.022) * 15.0, sz = p.y - 128.0 + sin((p.x - 128.0) * 0.019) * 17.0, rx = abs(sx), rz = abs(sz), rr = min(rx, rz), r = rr + (n3 - 0.5) * 1.1 + (n2 - 0.5) * 0.9;
  float far = length(p - 128.0), town = 1.0 - smoothstep(30.0, 62.0, far + (n1 - 0.5) * 34.0);
  float road = 1.0 - smoothstep(3.3, 4.2, r), mg = (1.0 - town) * smoothstep(0.36, 0.60, n2 * 0.55 + n4 * 0.55) * smoothstep(3.0, 7.0, r), ms = max(smoothstep(0.60, 0.74, n4 * 0.6 + n3 * 0.2 + n1 * 0.25) * 0.9, (1.0 - smoothstep(4.0, 6.6, r)) * 0.85);
  vec3 cg = mix(vec3(0.106,0.095,0.062), vec3(0.060,0.070,0.044), n4) * (0.7 + 0.6 * n2), cs = vec3(0.118,0.113,0.108) * (0.8 + 0.4 * n2), cr = vec3(0.050,0.051,0.056) * (0.8 + 0.45 * n2);
  ${lite ? 'float wh = road > 0.5 ? 3.0 : mg > ms ? 2.0 : 1.0; vec4 t3 = texture(uGr, vec3(p / 11.0, wh));' : 'vec4 t1 = texture(uGr, vec3(p.yx / 8.0 + 0.37, 1.0)), t2 = texture(uGr, vec3(mat2(0.8, 0.6, -0.6, 0.8) * p / 7.0, 2.0)), t3 = texture(uGr, vec3(p / 13.0, 3.0));'}
  a = mix(vec3(0.082,0.070,0.055), vec3(0.120,0.106,0.088), town) * pow(t0.r * 2.0, mix(1.7, 1.15, uDay)) * (0.72 + 0.56 * n2); nn = vec3((0.5 - t0.gb) * mix(2.6, 1.5, uDay), 1.0); ht = t0.a;
  ${lite ? 'lay(t3, wh > 2.5 ? cr : wh > 1.5 ? cg : cs, wh > 2.5 ? 1.0 : max(mg, ms), 2.0);' : 'lay(t2, cg, mg, 1.7); lay(t1, cs, ms, 2.4); lay(t3, cr, road, 1.8);'}
  // Broad patches of colour: rust and ochre against ash and moss, so that the land has depth from high up.
  float mac = ${lite ? 'M.b * 0.55 + M.r * 0.45' : 'texture(uNoise, p * 0.0031 + 0.21).r'}; a *= mix(mix(vec3(0.70,0.77,0.84), vec3(0.78,0.86,0.70), n4), mix(vec3(1.20,1.08,0.88), vec3(1.10,1.01,0.94), n1), smoothstep(0.26, 0.74, mac));
  // Faded centre line, then two worn wheel tracks.
  float along = rx < rz ? p.y : p.x; a = mix(a, vec3(0.30,0.25,0.13), (1.0 - smoothstep(0.09, 0.16, rr)) * step(0.5, fract(along * 0.14)) * smoothstep(0.42, 0.56, t3.r + n2 * 0.12) * road * 0.8);
  float tr = smoothstep(0.42, 0.12, abs(abs(rr - 1.75) - 0.62)) * smoothstep(0.32, 0.6, n4 + n3 * 0.15); a *= 1.0 - tr * 0.34;
  // Frost lies in the hollows away from the town.
  float frost = smoothstep(0.54, 0.80, n1 * 0.62 + n4 * 0.36 + (1.0 - ht) * 0.13) * (1.0 - town * 0.85) * (1.0 - road * 0.55); a = mix(a, vec3(0.21,0.23,0.26) * (0.72 + 0.5 * n3), frost * mix(0.34, 0.10, uDay)); nn.xy *= 1.0 - frost * 0.45;
  float lie = 0.0; if (uWx.y > 0.02) { lie = smoothstep(0.62, 0.92, uWx.y * 0.80 + n1 * 0.22 + n4 * 0.20 + (0.5 - ht) * 0.34 - tr * 0.24 - road * 0.10 - town * 0.13 * n3) * min(uWx.y * 1.4, 1.0); a = mix(a, vec3(0.36,0.40,0.47) * (0.72 + 0.36 * ht + 0.2 * n3), lie * 0.92); nn.xy *= 1.0 - lie * 0.55; }
  vec4 d = texture(uDecal, p / 256.0); float gore = smoothstep(0.28, 0.64, d.r * (0.45 + n3 * 0.8 + (0.5 - ht) * 0.6)), burn = smoothstep(0.08, 0.85, d.g * (0.55 + n2 * 0.5 + ht * 0.35));
  a = mix(a, vec3(0.012,0.011,0.011) * (0.6 + t0.r), burn * 0.9); a = mix(a, vec3(0.024,0.0040,0.003), gore * 0.80);
  float soak = uWx.x * (1.0 - lie), pud = smoothstep(0.60 - 0.14 * soak, 0.68 - 0.03 * soak, ${lite ? 'M.a' : 'texture(uNoise, p * 0.027 + 0.17).r'} * 0.75 + (1.0 - ht) * 0.28) * max(max(road, town * 0.7), soak * 0.85) * (1.0 - burn) * (1.0 - lie) * mix(0.30, 1.0, soak), wet = max(max(pud, gore * 0.30), soak * 0.30); a *= (1.0 - pud * 0.80) * (1.0 - soak * 0.34);
  vec3 n = normalize(vec3(nn.x * (1.0 - pud), 1.0, nn.y * (1.0 - pud))); float ao = 1.0 - d.b;
  // The light map's slope says where the light comes from, so lamps rake across the bumps.
  vec3 raw = textureLod(uLight, p / 256.0, 0.0).rgb * ${(1 / LS).toFixed(1)}, lp = raw / (1.0 + max(raw.r, max(raw.g, raw.b)) * 0.34); float s0 = dot(raw, vec3(1));
  ${lite ? 'vec2 px = dFdx(p), py = dFdy(p), ds = vec2(dFdx(s0), dFdy(s0)); float dt = px.x * py.y - px.y * py.x; vec2 g = 2.5 * vec2(ds.x * py.y - ds.y * px.y, ds.y * px.x - ds.x * py.x) / (abs(dt) < 1e-7 ? 1e-7 : dt);' : `float s1 = dot(textureLod(uLight, (p + vec2(2.5, 0)) / 256.0, 0.0).rgb, vec3(${(1 / LS).toFixed(1)})), s2 = dot(textureLod(uLight, (p + vec2(0, 2.5)) / 256.0, 0.0).rgb, vec3(${(1 / LS).toFixed(1)})); vec2 g = vec2(s1 - s0, s2 - s0);`} g /= length(g) + 0.04 * s0 + 0.01;
  float sh = moonlit(vW + vec3(0,0.05,0))${lite ? ' * cloud(vW)' : ''}; vec3 V = normalize(uEye - vW);
  float dim = mix(0.60, 1.0, uDay); vec3 c = a * ((sky(n) * (0.62 + 0.55 * ht) * ao * ao + moonc() * max(dot(n, L), 0.0) * sh * (0.5 + 0.5 * ao)) * dim + lp * clamp(n.y + dot(n.xz, g) * 1.25, 0.12, 2.2) * (0.25 + 0.75 * ao));
  vec2 rip = vec2(n4 - 0.5, n2 - 0.5) * 0.06;${lite ? '' : ' if (uWx.x > 0.5) rip += (vec2(texture(uNoise, p * 0.113 + vec2(uTime * 0.17, uTime * 0.06)).r, texture(uNoise, p.yx * 0.137 - vec2(uTime * 0.08, uTime * 0.15)).r) - 0.5) * 0.12 * pud;'}
  vec3 rf = reflect(-V, normalize(vec3(n.x * 0.4 + rip.x, 1.0, n.z * 0.4 + rip.y))); float fr = 0.05 + 0.5 * pow(1.0 - max(V.y, 0.0), 3.0);
  c += wet * (sky(vec3(0,1,0)) * fr * 1.5 + moonc() * sh * pow(max(dot(rf, L), 0.0), 140.0) * 0.8 + lp * fr * 0.16) * ao;
  // Standing water is dark and only glints where a lamp lies opposite the eye.
  if (pud > 0.01) { vec2 gd = g / (length(g) + 1e-4); float gl = max(dot(rf, normalize(vec3(gd.x, 0.62, gd.y))), 0.0); gl *= gl; gl *= gl; gl *= gl; c += pud * min(lp, vec3(1.3)) * (gl * 0.05 + gl * gl * gl * 0.22); }
  // Wet ground mirrors the lamps behind it as long smears.
  if (soak > 0.02) { vec3 m = textureLod(uLight, (p + rf.xz / max(rf.y, 0.3) * 5.0) / 256.0, 0.0).rgb * ${(1 / LS).toFixed(1)}; m /= 1.0 + max(m.r, max(m.g, m.b)) * 0.30; c += wet * min(m, vec3(1.3)) * (0.012 + fr * 0.34) * (0.4 + pud); }
  // Fresh scorches still glow in their cracks.
  if (d.a > 0.01) { float e = smoothstep(0.45, 1.0, d.a) * smoothstep(0.62, 1.05, (1.0 - ht) * 0.55 + n2 * 0.45 + d.a * 0.12); c += (vec3(0.62,0.10,0.012) + vec3(0.9,0.45,0.10) * e) * e; }
  // Low mist drifts in from the tree line; only the ground takes it, so things stand up out of it.
  float mi = smoothstep(46.0, 112.0, far) * smoothstep(0.34, 0.80, ${lite ? 'n4 * 0.6 + n1 * 0.5' : 'texture(uNoise, p * 0.0075 + uTime * vec2(0.0035, 0.0016)).r * 0.75 + texture(uNoise, p * 0.021 - uTime * vec2(0.004, 0.002)).r * 0.4'}) * mix(0.22, 0.04, uDay); c = mix(c, (sky(vec3(0,1,0)) * 0.62 + moonc() * 0.10) * mix(0.42, 1.0, uDay) + lp * 0.10, mi);
  if (uGrid.w > 0.0) { vec2 q = abs(fract(p * 0.5) - 0.5); float w = fwidth(p.x) * 0.55; float line = smoothstep(0.5 - w, 0.5, max(q.x, q.y)), m = 1.0 - smoothstep(4.0, 17.0, distance(p, uGrid.xy)); c += vec3(0.42,0.52,0.58) * line * m * step(length(p - 128.0), 78.0) * mix(0.075, 0.15, uDay); }
  o = vec4(fog(c, vW), 1.0); }`);
  // Particles. Fire, smoke, dust and gas play frames of the baked gas simulation: heat in red, cover in green, light from above in blue.
  P.puff = prog(`layout(location=0) in vec2 aP; layout(location=4) in vec3 iA; layout(location=5) in vec3 iB; uniform vec3 uR, uU; out vec2 vQ; out vec3 vF; flat out vec3 vK; out vec4 vL;
void main(){ float k = iB.z, t = iB.y, s = iB.x, h = fract(s * 91.7), h2 = fract(s * 417.3), a = 0.0, lift = 0.0, fr = 0.0, m = k; vec2 q = aP;
  if ((k < 0.5 && s < 0.75) || (k > 7.5 && k < 8.5)) { m = 8.0; fr = 32.0 + fract(h + uTime * 1.5) * 16.0; s *= 1.9 * smoothstep(0.0, 0.2, t) * (1.0 - t * 0.35); q.x *= 0.6; lift = 0.62; if (k > 7.5 && k < 8.5) { q *= vec2(1.5 + h2 * 0.9, 0.75 + 0.5 * h2); a = (h - 0.5) * 0.7 + sin(uTime * 2.0 + h * 40.0) * 0.09; } }
  else if (k < 0.5) { fr = pow(t, 1.1) * 27.0; s *= 0.95 + t * 0.7; a = (h - 0.5) * 2.4; lift = 0.4; }
  else if (k < 1.5) { fr = 48.0 + t * 15.0; s *= (0.7 + t * 1.3) * min(1.0, 2.0 / s + 0.35); a = h * 6.28 + t * 0.5; lift = 0.5; }
  else if (k < 2.5) { q *= vec2(0.55, 2.2 - t); }
  else if (k > 8.5) { m = 9.0; fr = 48.0 + h * 12.0; s = iB.x; q.y *= 0.42; lift = 0.30; a = (h - 0.5) * 0.3; }
  else if (k > 3.5 && k < 5.5) { fr = 48.0 + t * 15.0; s *= 0.75 + t * 1.5; a = h * 6.28 + t * 0.6; lift = 0.4; }
  else if (k > 5.5 && k < 6.5) { fr = 1.0 + t * 23.0; s *= 0.35 + t * 1.35; a = h * 6.28 + t; }
  else a = h * 6.28 + t * 9.0;
  vec2 r = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a)); vec3 w = iA + (uR * r.x + uU * r.y) * s; w.y += s * lift; vQ = vec2(h2 > 0.5 && m != 8.0 ? -aP.x : aP.x, aP.y); vF = vec3(fr, w.y / (s * 0.45 + 0.05), t); vK = vec3(m, h, h2);
  vec3 lp = lamp(iA); vL = vec4(lp + mix(uTop + uSun * 0.22, uTop + uSun * 0.22, uDay), clamp(2.6 / iB.x, 0.22, 1.0)); if (k > 5.5 && k < 6.5) w.y += 2.6 * sin(min(t * 1.4, 1.0) * 3.14); gl_Position = uVP * vec4(w, 1.0); }`,
`in vec2 vQ; in vec3 vF; flat in vec3 vK; in vec4 vL; out vec4 o; uniform sampler2D uFx;
vec2 vq; vec3 cell(float f){ vec2 c = vec2(mod(f, 8.0), floor(f / 8.0)); return texture(uFx, (c + clamp(vq * vec2(0.5, -0.5) + 0.5, 0.012, 0.988)) / 8.0).rgb; }
vec3 burnc(float h){ return vec3(1.0,0.20,0.028) * h * h * 2.0 + vec3(1.0,0.43,0.085) * smoothstep(0.30, 0.85, h) * 1.25 + vec3(0.70,0.72,0.50) * smoothstep(0.74, 1.0, h) * 1.15; }
void main(){ float k = vK.x, t = vF.z, f = 1.0 - t, soft = smoothstep(0.0, 1.0, vF.y); vq = vQ;
  if (k > 8.5) { vec3 x = cell(floor(vF.x)); float a = smoothstep(0.0, 0.8, x.g) * soft * smoothstep(1.0, 0.35, length(vQ)) * t; o = vec4((uAir * 1.9 + uTop * 0.45 + (vL.rgb - uTop - uSun * 0.22) * 0.06) * (0.75 + 0.5 * x.b) * a, a); return; }
  if (k > 7.5 && vK.z >= 0.0) { float up = vQ.y * 0.5 + 0.5, w = texture(uNoise, vec2(vQ.x * 0.10 + vK.y * 7.0, up * 0.16 - uTime * 0.55 + vK.z * 3.0)).r - 0.5; vq = vec2(vQ.x * (1.0 - 0.42 * up) + w * 1.1 * up, vQ.y + w * 0.5 * up); }
  if (k < 1.5 || (k > 3.5 && k < 6.5) || k > 7.5) {
    float b = k > 7.5 ? 32.0 : k < 0.5 || k > 5.5 ? 0.0 : 48.0, n = b > 0.0 ? 16.0 : 32.0, g = vF.x - b, i = floor(g), j = k > 7.5 ? mod(i + 1.0, n) : min(i + 1.0, n - 1.0); vec3 x = mix(cell(b + i), cell(b + j), g - i);
    if (b != 48.0) { float rough = texture(uNoise, vQ * 0.16 + vK.yz + t * 0.10).r, heat = min(x.r * (k > 7.5 ? 1.0 : 0.72 + 0.95 * rough), 1.0), cov = clamp(x.g * 1.15, 0.0, 1.0) * mix(1.0, vL.w, smoothstep(0.35, 0.7, t)), end = smoothstep(0.0, k > 7.5 ? 0.15 : 0.4, f) * (k > 7.5 ? smoothstep(1.0, 0.85, abs(vQ.x)) * smoothstep(1.0, 0.9, abs(vQ.y)) : soft * smoothstep(1.0, 0.72, length(vQ))); float hot = smoothstep(0.05, 0.4, heat); if (k > 7.5) { cov = hot * 0.6; } else if (k > 5.5) { cov *= 0.40; end *= smoothstep(0.15, 0.50, t) * 0.8; }
      o = vec4((vec3(0.045,0.040,0.038) * vL.rgb * x.b * 1.6 * cov * (1.0 - hot) + burnc(heat) * (k > 5.5 && k < 6.5 ? 0.62 : 1.0) * 1.25 * (0.35 + 0.65 * max(cov, hot))) * end, cov * end); return; }
    float cov = smoothstep(0.02, 0.9, x.g) * soft * smoothstep(1.05, 0.8, length(vQ)) * (k < 1.5 ? smoothstep(0.04, 0.34, t) : smoothstep(0.0, 0.1, t)) * smoothstep(0.0, 0.7, f), lum = 0.35 + x.b * 1.0;
    if (k < 1.5) { if (k > 1.1) cov = min(cov * 1.6, 1.0) * smoothstep(0.10, 0.75, x.g + 0.22 * texture(uNoise, vQ * 0.23 + vK.yz + t * 0.2).r); cov *= k > 1.1 ? 0.66 : 0.46 * vL.w; vec3 li = mix(vL.rgb, vec3(dot(vL.rgb, vec3(0.333))), 0.45); if (k > 1.1) li += vec3(2.6,0.95,0.22) * max(0.42 - t, 0.0) * (1.4 - x.b) + 0.10; o = vec4(mix(vec3(0.045,0.042,0.041), vec3(0.090,0.090,0.095), t) * (k > 1.1 ? 0.75 : 1.0) * lum * li * 1.4 * cov, cov); }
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
  // Ash and snow falling around the camera; needs no buffers. uK: fall speed, size, light, wind.
  P.ash = prog(`uniform vec4 uC, uK; uniform float uPt; out float vA; out vec3 vL; float h(float n){ return fract(sin(n * 127.1) * 43758.5453); }
void main(){ float i = float(gl_VertexID), sp = 0.6 + h(i + 7.0); vec3 b = vec3(uC.z, 26.0, uC.z), q = vec3(h(i), h(i + 1000.0), h(i + 2000.0)) * b + vec3(uTime * uK.w * (1.1 + sp * 0.8) + sin(uTime * 0.7 * sp + i) * 0.6, -uTime * sp * uK.x, uTime * 0.5 * uK.w + cos(uTime * 0.6 * sp + i * 2.0) * 0.6), o = vec3(uC.x, 0.0, uC.y) - b * vec3(0.5, 0.0, 0.5); q = o + mod(q - o, b);
  vL = (lamp(q) * 0.8 + uTop + uSun * 0.2) * uK.z; vec2 e = abs(q.xz - uC.xy) / b.xz * 2.0; vA = (0.35 + 0.4 * h(i + 3000.0)) * smoothstep(1.0, 0.7, max(e.x, e.y)) * smoothstep(0.0, 1.0, q.y) * smoothstep(26.0, 20.0, q.y); gl_Position = uVP * vec4(q, 1.0); gl_PointSize = clamp(uPt * uK.y * (0.05 + 0.06 * h(i + 4000.0)) / gl_Position.w, 1.0, 8.0); }`,
`in float vA; in vec3 vL; out vec4 o; uniform vec4 uK; void main(){ float a = smoothstep(1.0, 0.2, length(gl_PointCoord * 2.0 - 1.0)) * vA * mix(1.0, 0.45, uDay); o = vec4(vL * 0.62 * a, a * 0.4 * min(uK.z, 1.6)); }`);
  // Rain: slanted streaks lit by the lamps they fall through, and rings where drops hit ground or roofs. No buffers: six corners per drop.
  P.rain = prog(`uniform vec4 uC; uniform sampler2D uHt; out vec2 vQ; out vec4 vL; float h(float n){ return fract(sin(n * 91.17) * 43758.5453); }
void main(){ int c = gl_VertexID % 6; float i = float(gl_VertexID / 6); vec2 q = vec2(c == 1 || c == 2 || c == 4 ? 1.0 : -1.0, c == 2 || c == 4 || c == 5 ? 1.0 : -1.0); vec3 p; float near = clamp(uC.w / 60.0, 0.6, 3.0), a;
  if (gl_VertexID / 6 % 7 < 2) { float t = uTime * (2.4 + h(i + 5.0)) + h(i) * 9.0, n = floor(t), f = t - n; vec2 g = uC.xy + (vec2(h(i + n * 7.13), h(i * 1.7 + n * 3.31)) - 0.5) * uC.z * 0.8; float y = textureLod(uHt, g / 256.0, 0.0).r * 12.0, r = (0.05 + 0.17 * f) * near; p = vec3(g.x + q.x * r, y + 0.10, g.y + q.y * r); a = -(1.0 - f) * 0.32; }
  else { float s = 0.8 + h(i + 3.0) * 0.5; vec3 b = vec3(uC.z, 30.0, uC.z), o = vec3(uC.x, 0.0, uC.y) - b * vec3(0.5, 0.0, 0.5), w = vec3(0.22, -1.0, 0.09); p = vec3(h(i), h(i + 500.0), h(i + 900.0)) * b + w * uTime * 27.0 * s; p = o + mod(p - o, b); vec2 e = abs(p.xz - uC.xy) / b.xz * 2.0; a = (0.11 + 0.15 * h(i + 11.0)) * smoothstep(1.0, 0.7, max(e.x, e.y)) * smoothstep(30.0, 24.0, p.y);
    vec3 v = normalize(uEye - p), sd = normalize(cross(w, v)); p += w * q.y * 0.75 * near + sd * q.x * max(0.012 * near, distance(uEye, p) * 0.00068); }
  vQ = q; vL = vec4(lamp(p) * 0.55 + uTop * 1.5 + uSun * 0.5, a); gl_Position = uVP * vec4(p, 1.0); }`,
`in vec2 vQ; in vec4 vL; out vec4 o; void main(){ float a = vL.a; if (a < 0.0) { float r = length(vQ); a = -a * smoothstep(1.0, 0.86, r) * smoothstep(0.55, 0.86, r); } else a *= (1.0 - vQ.x * vQ.x) * (1.0 - vQ.y * vQ.y); o = vec4(vL.rgb * a, a * 0.25); }`);
  // The pressure wave of a blast, racing out over the ground.
  P.wave = prog(`layout(location=0) in vec2 aP; layout(location=4) in vec4 iA; out vec2 vQ; out float vA; out vec3 vW; void main(){ vQ = aP; vA = iA.w; vW = vec3(iA.x + aP.x * iA.z, 0.35, iA.y + aP.y * iA.z); gl_Position = uVP * vec4(vW, 1.0); }`,
`in vec2 vQ; in float vA; in vec3 vW; out vec4 o; void main(){ float r = length(vQ), n = texture(uNoise, vW.xz * 0.06).r, k = smoothstep(0.74, 0.96, r + (n - 0.5) * 0.10) * smoothstep(1.0, 0.95, r) * (0.15 + 1.1 * n), a = k * vA * 0.75; o = vec4((vec3(0.34,0.30,0.26) * (lamp(vW) + uTop) + vec3(1.1,0.42,0.12) * vA * vA * vA) * a, a * 0.45); }`);
  P.light = prog(`layout(location=0) in vec2 aP; layout(location=4) in vec4 iA; layout(location=5) in vec4 iB; out vec2 vQ, vP; out vec4 vB; flat out vec3 vC; void main(){ vQ = aP; vB = iB; vec2 p = iA.xy + aP * iA.z; vP = p; vC = iA.xyw; gl_Position = vec4(p / 128.0 - 1.0, 0.0, 1.0); }`,
`in vec2 vQ, vP; in vec4 vB; flat in vec3 vC; out vec4 o; uniform sampler2D uHt; void main(){ float r = length(vQ), q = max(1.0 - r * r, 0.0), f = q * q * (0.45 + 1.0 / (1.0 + 14.0 * r * r)); if (vB.w > -9.0) { float a = atan(vQ.y, vQ.x) - vB.w; a = abs(mod(a + 3.14159, 6.28318) - 3.14159); float beam = smoothstep(0.56, 0.12, a) * smoothstep(0.02, 0.18, r) * smoothstep(1.0, 0.56, r); f = beam * (0.72 + 0.42 * r) + q * q * q * 0.08; }
  // Flood towers and big blasts (vC.z: height of the source) are walked back to over a coarse map of heights: what stands between throws a soft shadow.
  if (vC.z > 0.0 && f > 0.004) { vec2 d = vC.xy - vP; float h0 = max(0.5, textureLod(uHt, vP / 256.0, 0.0).r * 12.0), k = 0.0; for (int i = 1; i <= ${lite ? 7 : 14}; i++) { float s = float(i) * ${lite ? '0.105' : '0.053'}; k = max(k, smoothstep(0.0, 1.1, textureLod(uHt, (vP + d * s) / 256.0, 1.0).r * 12.0 - mix(h0, vC.z, s))); } f *= 1.0 - (vB.w > -9.0 ? 0.5 : 0.7) * k; }
  o = vec4(vB.rgb * f, 1.0); }`, true);
  // Shade where ground meets building, taken from the same map of heights and kept in the stain map's blue.
  P.foot = prog(`layout(location=0) in vec2 aP; out vec2 vU; void main(){ vU = aP * 0.5 + 0.5; gl_Position = vec4(aP, 0.0, 1.0); }`, `in vec2 vU; out vec4 o; uniform sampler2D uHt; void main(){ float k = 0.0; for (int i = 0; i < 24; i++) { float a = float(i) * 2.39996, r = 0.35 + 0.72 * sqrt(float(i)); k += min(textureLod(uHt, vU + vec2(cos(a), sin(a)) * r / 256.0, 0.0).r * 12.0 / (0.7 + r * 0.55), 1.0); } o = vec4(0.0, 0.0, min(k / 24.0 * 1.25, 0.78), 0.0); }`, true);
  P.decal = prog(`layout(location=0) in vec2 aP; layout(location=4) in vec4 iA; out vec2 vQ; out float vK; void main(){ vQ = aP; vK = iA.w; gl_Position = vec4((iA.xy + aP * iA.z * 1.25) / 128.0 - 1.0, 0.0, 1.0); }`,
`in vec2 vQ; in float vK; out vec4 o; uniform sampler2D uNoise; void main(){ float n = texture(uNoise, gl_FragCoord.xy * 0.021 + vQ * 0.13).r, ang = texture(uNoise, vec2(atan(vQ.y, vQ.x) * 0.32, 0.37)).r; float r = length(vQ) + (n - 0.5) * 1.2, a = smoothstep(1.0, 0.25, r + (ang - 0.5) * (vK > 0.5 ? 0.9 : 0.4)); o = vK > 0.5 ? vec4(0.0, a * 0.7, 0.0, a) : vec4(a * 0.30, 0.0, 0.0, 0.0); }`, true);
  const FULL = `layout(location=0) in vec2 aP; out vec2 vU; void main(){ vU = aP * 0.5 + 0.5; gl_Position = vec4(aP, 0.0, 1.0); }`;
  P.down = prog(FULL, `in vec2 vU; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; uniform float uCut; void main(){ vec3 c = vec3(0); for (int i = 0; i < 4; i++) { vec3 s = min(texture(uT, vU + vec2(i % 2 == 0 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0) * uPx).rgb, vec3(8.0)); c += s; } c *= 0.25; if (uCut > 0.0) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uCut, uCut * 3.0, l); c /= 1.0 + max(l - 1.0, 0.0) * 0.35; } o = vec4(c, 1.0); }`, true);
  P.up = prog(FULL, `in vec2 vU; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; void main(){ vec3 c = texture(uT, vU).rgb * 2.0; for (int i = 0; i < 4; i++) c += texture(uT, vU + vec2(i % 2 == 0 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0) * uPx * 1.5).rgb; o = vec4(c / 6.0, 1.0); }`, true);
  P.post = prog(FULL, `in vec2 vU; out vec4 o; uniform sampler2D uT, uB; uniform float uTime, uRed, uDay; uniform vec3 uCold, uWarm; uniform vec4 uTone; uniform vec3 uFine; ${lite ? '' : 'uniform vec4 uWave[4]; uniform float uAsp;'}
// Sharpens in a compressed range so that lights do not ring, and never past what the neighbours show.
vec3 dim(vec3 c){ return c / (1.0 + max(c.r, max(c.g, c.b))); }
// Catmull-Rom in five reads: smooth slanted edges when the world is drawn smaller than the screen.
vec3 cubic(vec2 p){ vec2 s = p / uFine.xy, t = floor(s - 0.5) + 0.5, f = s - t, w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f), m = w1 + w2, q = (t + w2 / m) * uFine.xy, a = (t - 1.0) * uFine.xy, b = (t + 2.0) * uFine.xy;
  float k0 = m.x * w0.y, k1 = w0.x * m.y, k2 = m.x * m.y, k3 = w3.x * m.y, k4 = m.x * w3.y; vec3 c = dim(texture(uT, vec2(q.x, a.y)).rgb) * k0 + dim(texture(uT, vec2(a.x, q.y)).rgb) * k1 + dim(texture(uT, q).rgb) * k2 + dim(texture(uT, vec2(b.x, q.y)).rgb) * k3 + dim(texture(uT, vec2(q.x, b.y)).rgb) * k4; return max(c / (k0 + k1 + k2 + k3 + k4), 0.0); }
vec3 crisp(vec2 p){ vec3 c = uFine.z > 0.5 ? cubic(p) : dim(texture(uT, p).rgb), a = dim(texture(uT, p + vec2(uFine.x, 0.0)).rgb), b = dim(texture(uT, p - vec2(uFine.x, 0.0)).rgb), d = dim(texture(uT, p + vec2(0.0, uFine.y)).rgb), e = dim(texture(uT, p - vec2(0.0, uFine.y)).rgb);
  vec3 lo = min(c, min(min(a, b), min(d, e))), hi = max(c, max(max(a, b), max(d, e))); c = clamp(c + (c - (a + b + d + e) * 0.25) * uFine.z, lo, hi); return c / max(1.0 - max(c.r, max(c.g, c.b)), 0.01); }
vec3 film(vec3 c){ return (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); }
void main(){ vec2 at = vU; ${lite ? '' : 'for (int i = 0; i < 4; i++) if (uWave[i].w > 0.0) { vec2 q = (vU - uWave[i].xy) * vec2(uAsp, 1.45); float l = length(q) + 1e-4, k = (l - uWave[i].z) / (uWave[i].z * 0.16 + 0.004); at -= q / l * exp(-k * k) * uWave[i].w * vec2(1.0 / uAsp, 0.7); }'}
  vec3 c = crisp(at) + texture(uB, at).rgb * mix(0.24, 0.10, uDay); c *= uTone.z; float m = max(c.r, max(c.g, c.b)) + 1e-4; c = mix(film(c), c / m * film(vec3(m)), 0.38); c = clamp(c, 0.0, 1.0); c = pow(c, vec3(1.0 / 2.2));
  float l = dot(c, vec3(0.3, 0.59, 0.11)); c *= mix(uCold, uWarm, smoothstep(0.05, 0.65, l)); c = max(mix(vec3(l), c, uTone.y), 0.0); c = min(c, 1.0); c = mix(c, c * c * (3.0 - 2.0 * c), uTone.x);
  vec2 q = (vU - 0.5) * 2.0; float v = dot(q * q, vec2(0.5)); c *= 1.0 - v * v * mix(0.42, 0.22, uDay); float e = smoothstep(0.86, 1.06, max(abs(q.x), abs(q.y))); c = mix(c, vec3(0.40,0.025,0.018), e * e * uRed * 0.22);
  float g = fract(sin(dot(gl_FragCoord.xy + uTime * 61.0, vec2(12.9898, 78.233))) * 43758.5453) + fract(sin(dot(gl_FragCoord.xy - uTime * 37.0, vec2(39.346, 11.135))) * 24634.6345); o = vec4(c + (g - 1.0) * mix(0.013, 0.008, l), 1.0); }`, true);

  P.fade = prog(FULL, `out vec4 o; void main(){ o = vec4(0.0, 0.0, 0.0, 0.04); }`, true);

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
  const I = { q: dyn(), l: dyn(), d: dyn(), x: dyn(), w: dyn() }, wx = Weather.now, hash = Weather.hash;
  const vPuff = sprite(I.q, [3, 3]), vLight = sprite(I.l, [4, 4]), vDecal = sprite(I.d, [4]), vQuad = sprite(), vMore = sprite(I.x, [3, 3]), vWave = sprite(I.w, [4]);
  const vGround = gl.createVertexArray(); gl.bindVertexArray(vGround); buf(new Float32Array([-260,-260, 520,-260, -260,520, 520,520])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const vLine = gl.createVertexArray(), lineB = dyn(), LMAX = lite ? 900 : 5000, line = new Float32Array(LMAX * 6 * 9); let ln = 0;
  gl.bindVertexArray(vLine); gl.bindBuffer(gl.ARRAY_BUFFER, lineB); [[0,3,0],[1,4,12],[2,2,28]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 36, o); });
  // Camera-facing ribbon. Style 0 hot core with falloff, 1 soft shaft, 2 flat.
  // It runs hundreds of times a frame, so it makes no arrays.
  function ribbon(a, b, w0, w1, c0, c1, style = 0, whole) {
    if (ln > LMAX * 6 - 6) return; const e = view.cam.e, A = whole ? whole[0] : a, B = whole ? whole[1] : b, dx = B[0]-A[0], dy = B[1]-A[1], dz = B[2]-A[2], vx = e[0]-A[0], vy = e[1]-A[1], vz = e[2]-A[2]; let sx = dy*vz-dz*vy, sy = dz*vx-dx*vz, sz = dx*vy-dy*vx; const l = Math.sqrt(sx*sx + sy*sy + sz*sz) || 1; sx /= l; sy /= l; sz /= l;
    let o = ln * 9; for (let i = 0; i < 6; i++) { const end = i === 2 || i > 3, side = i === 0 || i === 3 || i === 5 ? -1 : 1, p = end ? b : a, c = end ? c1 : c0, w = (end ? w1 : w0) * side; line[o] = p[0] + sx*w; line[o+1] = p[1] + sy*w; line[o+2] = p[2] + sz*w; line[o+3] = c[0]; line[o+4] = c[1]; line[o+5] = c[2]; line[o+6] = c[3]; line[o+7] = side; line[o+8] = style; o += 9; } ln += 6;
  }
  function splats(d, n, fade) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, decal.fb); gl.viewport(0, 0, 1024, 1024); gl.disable(gl.DEPTH_TEST);
    if (fade < 0) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.clearColor(0, 0, 0, 1); dirty = true; return; }
    if (fade > 0) { gl.enable(gl.BLEND); gl.colorMask(true, true, false, false); gl.blendColor(0.96, 0.96, 0.96, 1); gl.blendFunc(gl.ZERO, gl.CONSTANT_COLOR); gl.useProgram(P.fade.p); gl.bindVertexArray(vQuad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.colorMask(true, true, true, true); gl.disable(gl.BLEND); }
    if (!n) return; for (let i = 0; i < n; i++) if (d[i*4+3] > .5) hotT = 7;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.decal.p); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, noise); gl.uniform1i(P.decal.u.uNoise, 1); up(I.d, d, n * 4); gl.bindVertexArray(vDecal); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND);
  }
  // A coarse map of how high things stand (one metre a cell, 12 m at most), for lamp shadows, shade at the foot of walls and rain on roofs.
  const TALL = [8.4, 2.4, 3.5, 3.8, 3.2, 3.8, 2.3, 4.4, 3.4, 4.0, .9, .5, 1.4, 1.0, 3.2, 2.4], HALF = [3.6, 1.6, 1.7, 1.7, 1.6, 1.7, 1.6, 1.8, 1, 1, 1.9, .6, 1.6, 1.7, 1.3, 1.6], tall = new Uint8Array(65536);
  const htT = tex(256, 256, [gl.R8, gl.RED, gl.UNSIGNED_BYTE], tall, gl.LINEAR_MIPMAP_LINEAR); let things = [null, 0], plants = [null, 0], dirty = true, sig = 0, hotT = 0, coolT = 0;
  function heights() {
    dirty = false; tall.fill(0); const stamp = (x, z, h, y) => { const v = y / 12 * 255; for (let j = Math.max(0, Math.round(z - h)); j < Math.min(256, Math.round(z + h)); j++) for (let i = Math.max(0, Math.round(x - h)); i < Math.min(256, Math.round(x + h)); i++) if (tall[j*256+i] < v) tall[j*256+i] = v; };
    const [d, n] = things, [q, m] = plants; for (let i = 0; i < n; i++) stamp(d[i*8], d[i*8+1], HALF[d[i*8+2]] || 1.6, TALL[d[i*8+2]] || 3); for (let i = 0; i < m; i++) if (q[i*6+5] || q[i*6+2] < 1) stamp(q[i*6], q[i*6+1], [1.3, 1.2, 1.4, 1.7][q[i*6+2]] * (q[i*6+2] > 1 ? 1 : q[i*6+4]), [1.4, 1.6, 1.4, 2.4][q[i*6+2]]);
    gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, htT); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 256, gl.RED, gl.UNSIGNED_BYTE, tall); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, decal.fb); gl.viewport(0, 0, 1024, 1024); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.colorMask(false, false, true, false); gl.useProgram(P.foot.p); gl.uniform1i(P.foot.u.uHt, 10); gl.bindVertexArray(vQuad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.colorMask(true, true, true, true); gl.activeTexture(gl.TEXTURE0);
  }
  // World-space light map: every lamp, fire and blast adds into it.
  function lightmap(F) {
    if (dirty) heights(); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
    // Scorch marks cool: the stain map's alpha runs down in small steps while anything still glows.
    if (hotT > 0 && F.dt) { hotT -= F.dt; coolT += F.dt; if (coolT > .12) { coolT = 0; gl.bindFramebuffer(gl.FRAMEBUFFER, decal.fb); gl.viewport(0, 0, 1024, 1024); gl.colorMask(false, false, false, true); gl.blendEquation(gl.FUNC_REVERSE_SUBTRACT); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.fade.p); gl.bindVertexArray(vQuad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.blendEquation(gl.FUNC_ADD); gl.colorMask(true, true, true, true); } }
    gl.bindFramebuffer(gl.FRAMEBUFFER, light.fb); gl.viewport(0, 0, 384, 384); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.light.p); gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, htT); gl.uniform1i(P.light.u.uHt, 10); gl.activeTexture(gl.TEXTURE0);
    if (!hdr) for (let i = 0; i < F.nLights; i++) for (let j = 4; j < 7; j++) F.lights[i*8+j] *= LS; up(I.l, F.lights, F.nLights * 8); gl.bindVertexArray(vLight); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, F.nLights);
  }
  function ground(F) {
    const u = common(P.ground, F), g = F.grid; g ? gl.uniform4f(u.uGrid, g[0], g[1], 0, 1) : gl.uniform4f(u.uGrid, 0, 0, 0, 0); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D_ARRAY, land); gl.uniform1i(u.uGr, 7); if (map) { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, map.t); gl.uniform1i(u.uMap, 6); } gl.bindVertexArray(vGround); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  // Everything see-through, after the ground.
  function over(F, one) {
    let u = common(P.ring, F); gl.bindVertexArray(vQuad); for (const r of F.rings) { gl.uniform4f(u.uAt, r.x, r.z, r.r, r.fill ? 1 : 0); gl.uniform4fv(u.uCol, r.c); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    for (const g of F.ghosts) one(g.k, g.x, g.y || 0, g.z, g.yaw || 0, g.hp ?? 1, F, g.c);
    more(F); if (nw) { common(P.wave, F); up(I.w, waves, nw * 4); gl.bindVertexArray(vWave); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nw); }
    if (F.nQ + nx) { u = common(P.puff, F); gl.uniform3fv(u.uR, view.cam.R); gl.uniform3fv(u.uU, view.cam.U); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, book); gl.uniform1i(u.uFx, 6); if (nx) { up(I.x, extra, nx * 6); gl.bindVertexArray(vMore); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nx); } if (F.nQ) { up(I.q, F.puffs, F.nQ * 6); gl.bindVertexArray(vPuff); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, F.nQ); } }
    if (wx.strike) bolt(...wx.strike);
    if (ln) { common(P.line, F); up(lineB, line, ln * 9); gl.bindVertexArray(vLine); gl.drawArrays(gl.TRIANGLES, 0, ln); ln = 0; }
    if (F.at) { const box = Math.min(170, view.cam.dist * 1.5 + 20); gl.bindVertexArray(vNone);
      const sn = wx.snow, cold = sn > .05, n = Math.round((lite ? 300 : 420) * (1 - Math.min(1, wx.rain * 2)) + sn * (lite ? 900 : 2600)); if (n > 9) { u = common(P.ash, F); gl.uniform4f(u.uC, F.at[0], F.at[1], box, 0); gl.uniform4f(u.uK, cold ? 2.6 : 1.5, cold ? 2.1 : 1, cold ? 2.6 : 1 + wx.ash, cold ? 1.9 : 1); gl.uniform1f(u.uPt, gl.drawingBufferHeight * 1.5); gl.drawArrays(gl.POINTS, 0, n); }
      if (wx.rain > .03) { u = common(P.rain, F); gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, htT); gl.uniform1i(u.uHt, 10); gl.uniform4f(u.uC, F.at[0], F.at[1], box, view.cam.dist); gl.drawArrays(gl.TRIANGLES, 0, 6 * Math.round((lite ? 1300 : 4600) * (0.25 + 0.75 * wx.rain))); } }
  }
  // Extra smoke, flames and debris. Nothing is stored per particle: a short list of blasts is kept and every piece is worked out from its age, so pausing and slow phones cost nothing.
  const XMAX = 1300, extra = new Float32Array(XMAX * 6), waves = new Float32Array(24 * 4), booms = [], shots = []; let nx = 0, nw = 0, T = 0, run = -9, bi = 0; for (let i = 0; i < 36; i++) booms.push({ x: 0, z: 0, r: 0, t: -99, s: 0, fire: 0 });
  const put = (x, y, z, s, t, k) => { if (nx >= XMAX) return; const o = nx++ * 6; extra[o] = x; extra[o+1] = y; extra[o+2] = z; extra[o+3] = s; extra[o+4] = t; extra[o+5] = k; };
  function event(t, x, z, v) {
    if (t === 5) { const b = booms[bi]; bi = (bi + 1) % 36; b.x = x; b.z = z; b.r = v; b.t = T; b.s = hash(x * 3.1 + z * 7.7 + T) * 900; b.fire = T - run < 5 ? 1 : v > 20 ? 2 : 0; }
    else if (t === 7) { if (shots.length > 11) shots.shift(); shots.push([x, z, T, hash(x + T) * 90]); } else if (t === 11 && v === 2) run = T; else if (t === 4 && v !== 8 && v !== 9) { const b = booms[bi]; bi = (bi + 1) % 36; b.x = x; b.z = z; b.r = v ? 5 : 11; b.t = T; b.s = x + z; b.fire = 1; }
  }
  const seen = (x, z, r) => { const p = view.cam.pl; for (let c = 0; c < 16; c += 4) if (p[c]*x + p[c+1]*3 + p[c+2]*z + p[c+3] < -r) return false; return true; };
  const HOT = [0,0,0,0], DIM = [0,0,0,0], pa = [0,0,0], pb = [0,0,0];
  function more(F) {
    nx = nw = 0; T += F.dt || 0; if (!F.at) return; const zoom = Math.max(.6, Math.min(2.4, view.cam.dist / 60)), few = lite ? .5 : 1;
    for (const b of booms) { const a = T - b.t, r = b.r; if (a < 0 || a > 11 || !r || !seen(b.x, b.z, r * 2.4)) continue; const big = r > 20, sz = Math.sqrt(r / 8);
      const wl = .30 + r * .016; if (a < wl && nw < 24) { const u = a / wl, o = nw++ * 4; waves[o] = b.x; waves[o+1] = b.z; waves[o+2] = r * (.35 + 2.0 * (1 - (1 - u) ** 2.4)); waves[o+3] = (1 - u) ** 1.5 * .9; }
      if (a < 1.5) { const n = Math.min(big ? 20 : 10, r * 1.1) * few | 0; for (let i = 0; i < n; i++) { const g = (i + hash(b.s + i) * .8) / n * 6.283, q = r * (.35 + 1.15 * (1 - Math.exp(-a * 3.2))); put(b.x + Math.cos(g) * q, .5, b.z + Math.sin(g) * q, 1.1 + r * .10, a / 1.5, 4); } }
      // Burning pieces fly out and drop, each drawn as the streak it leaves; the largest trail smoke.
      if (a < 2.4) { const n = Math.min(30, 5 + r * 1.3) * (lite ? .6 : 1) | 0; for (let i = 0; i < n; i++) { const h1 = hash(b.s + i * 1.7), h2 = hash(b.s + i * 2.9 + 5), g = h1 * 6.283 + i * 2.4, v = r * (.5 + 1.5 * h2) / sz * .9, w = (6 + 11 * hash(b.s + i * 4.3)) * sz, end = w / 9.5; if (a > end) continue;
          const f = 1 - a / end, tb = Math.max(0, a - .055 - .03 * h2), c = Math.cos(g) * v, s = Math.sin(g) * v; pa[0] = b.x + c * a; pa[1] = .4 + w * a - 9.5 * a * a; pa[2] = b.z + s * a; pb[0] = b.x + c * tb; pb[1] = .4 + w * tb - 9.5 * tb * tb; pb[2] = b.z + s * tb; const k = .35 + f; HOT[0] = 4.6 * k; HOT[1] = 1.75 * k * k; HOT[2] = .42 * k * k; ribbon(pb, pa, .015, (.07 + .05 * h1) * zoom, DIM, HOT, 0); if (i % 2) put(pa[0] + c * .1, pa[1] * .8, pa[2] - s * .1, (.10 + .24 * h2) * sz, a * .8 % 1, 7);
          if (i < 5 * few * sz) for (let j = 1; j < 6; j++) { const q = a - j * .085; if (q < 0) break; put(b.x + c * q, .4 + w * q - 9.5 * q * q, b.z + s * q, .30 + j * .13, .22 + j * .12, 1); } } }
      // Smoke stands over the place for a while and leans with the wind.
      const life = 4.2 + r * .16; if (!big && r > (lite ? 6 : 4.5)) { const n = Math.min(6, 2 + r * .35) * (lite ? .6 : 1) | 0; for (let j = 0; j < n; j++) { const q = a - .25 - j * .38; if (q < 0 || q > life) continue; const u = q / life; put(b.x + (hash(b.s + j) - .5) * r * .4 + q * 1.1, 1.5 + r * .7 * (1 - Math.exp(-q * .8)) + q * .55, b.z + (hash(b.s + j + 9) - .5) * r * .4 + q * .5, r * (.22 + .12 * hash(b.s + j + 4)), .1 + u * .9, 1.2); } }
      // Hellfire: a stem that keeps pulling fire upwards and a cap that rolls outwards as it climbs.
      if (big && a < 9) { const u = a / 9, top = 4 + 21 * (1 - Math.exp(-a * .72)), rad = 3 + 11 * (1 - Math.exp(-a * .62)); for (let i = 0; i < (lite ? 9 : 16); i++) { const g = i * 2.399 + a * .12, lay = i % 2, q = rad * (lay ? 1 : .5), cold = Math.min(1, a / 4.6); put(b.x + Math.cos(g) * q + a * .5, top + (lay ? -1.5 : 2.2) + Math.sin(i * 1.7) * 1.2, b.z + Math.sin(g) * q + a * .2, 5.2 + 1.8 * hash(b.s + i), cold < 1 ? .10 + cold * .72 : .25 + u * .74, cold < 1 ? 0 : 1.2); if (a > 2 && cold < 1) put(b.x + Math.cos(g + .4) * q * 1.08 + a * .5, top - .5, b.z + Math.sin(g + .4) * q * 1.08, 5.2, Math.min(.42, (a - 2) * .16), 1); }
        for (let j = 0; j < (lite ? 5 : 9); j++) { const q = (a * .45 + j / 9) % 1, y = q * top; put(b.x + a * .5 * q + (hash(j + b.s) - .5) * 2, y, b.z + (hash(j * 3 + b.s) - .5) * 2, 3.2 + 1.6 * (1 - q), a < 3.4 ? .12 + a * .13 + q * .12 : .2 + u * .78, a < 3.4 ? 0 : 1); } }
      // Fire keeps burning where the airstrike and hellfire fell.
      if (b.fire && a > .12) { const end = b.fire > 1 ? 8 : 5.5, n = (b.fire > 1 ? 66 : 14) * (lite ? .5 : 1) | 0; if (a < end) for (let i = 0; i < n; i++) { const c = i / 2 | 0, g = hash(c * 5.1 + b.s) * 6.283 + (hash(i * 3.3 + b.s) - .5) * .25, q = Math.sqrt(hash(c * 2.3 + b.s + 3)) * r * (b.fire > 1 ? .85 : .8) + (hash(i + b.s * 2) - .5) * 1.6, k = Math.min(1, (a - .12) * 3) * Math.min(1, (end - a) / (1.2 + 2 * hash(i + b.s))); if (k > .05 && i % 6 === 0) embers(b.x + Math.cos(g) * q, .8, b.z + Math.sin(g) * q, 1.5, b.s + i, lite ? 2 : 5, k, zoom); if (k > .05) put(b.x + Math.cos(g) * q, .1, b.z + Math.sin(g) * q, (.45 + 1.45 * hash(i * 3 + b.s) ** 2.4) * k * (b.fire > 1 ? 1.35 : 1), (i * .37 + b.s) % .3 + .3, 8); if (i % (lite ? 8 : 4) === 0) { const v = (a * .22 + hash(i + b.s)) % 1; put(b.x + Math.cos(g) * q + v * 4, 1 + v * 9, b.z + Math.sin(g) * q + v * 1.6, 1.6 + r * .06, .08 + v * .9, 1); } } }
    }
    // A mortar's launch: a tongue of fire straight up, then a ring of smoke.
    for (const [x, z, t, sd] of shots) { const a = T - t; if (a < 0 || a > 2.2 || !seen(x, z, 5)) continue; if (a < .10) { const f = 1 - a / .10; pa[0] = x; pa[1] = 1.4; pa[2] = z; pb[0] = x + .4; pb[1] = 5.4; pb[2] = z; HOT[0] = 5.5 * f; HOT[1] = 3 * f; HOT[2] = 1.0 * f; ribbon(pa, pb, .60 * zoom, .05, HOT, DIM, 0); put(x + .1, 2.4, z, .76, .16 + a, 0); } for (let i = 0; i < 5; i++) { const g = i * 1.257 + sd, q = .5 + 2.2 * (1 - Math.exp(-a * 2.4)); put(x + Math.cos(g) * q + a * .7, 1.8 + a * 1.1, z + Math.sin(g) * q, .8 + a * .5, .14 + a * .38, 1); } }
    banks(F);
    // Buildings that are nearly lost burn: flames on the roof and a dark column leaning with the wind.
    const [d, m] = things; let left = lite ? 10 : 26; for (let i = 0; i < m && left; i++) { const o = i * 8, k = d[o+2], hp = d[o+4]; if (hp > .5 || (k > 7 && k < 10 && hp > .3) || !seen(d[o], d[o+1], 9)) continue; left--; const x = d[o], z = d[o+1], y = TALL[k] * .72, h = HALF[k], sd = d[o+7] * 1.37, bad = 1 - hp * 1.6;
      for (let j = 0; j < 1 + bad * 3; j++) put(x + (hash(sd + j) - .5) * h * 1.3, y, z + (hash(sd + j + 7) - .5) * h * 1.3, (.55 + .6 * hash(sd + j * 3)) * (.6 + bad), .3 + hash(sd + j) * .3, 8);
      embers(x, y + 1, z, h, sd, lite ? 4 : 9, bad + .3, zoom); const n = lite ? 3 : 6; for (let j = 0; j < n; j++) { const q = (F.time * .16 + j / n + hash(sd)) % 1; put(x + q * 5.5 + Math.sin(q * 6 + sd) * .8, y + .8 + q * 12, z + q * 2.6, 1.5 + bad * 1.3 + q, .10 + q * .88, 1.2); } }
  }
  // Banks of fog that drift past between the walls and the trees (full shaders only).
  function banks(F) { const m = wx.mist - .30; if (lite || m <= 0) return; for (let i = 0; i < 30; i++) { const h = hash(i * 3.3), g = i * .2094 + F.time * .004 * (.5 + h), r = 98 + 32 * hash(i * 7.1), x = 128 + Math.cos(g) * r + Math.sin(F.time * .05 + i) * 6, z = 128 + Math.sin(g) * r; if (seen(x, z, 16)) put(x, 1.6 + h * 2.4, z, 11 + 9 * h, Math.min(.32, m * .6) * (.7 + .3 * Math.sin(F.time * .13 + i * 2)), 9); } }
  // Sparks that rise from a fire and ride the wind.
  function embers(x, y, z, w, sd, n, k, zoom) { for (let i = 0; i < n; i++) { const h = hash(sd + i * 3.7), q = (T * (.28 + .2 * h) + h * 7) % 1, f = k * (1 - q) * (.6 + .4 * Math.sin(T * 30 + i * 5)); pa[0] = x + (hash(sd + i) - .5) * w * 2 + q * q * 6 + Math.sin(T * 3 + i * 2) * .3; pa[1] = y + q * 8.5; pa[2] = z + (hash(sd + i + 5) - .5) * w * 2 + q * 1.8 + Math.cos(T * 2.6 + i) * .3; pb[0] = pa[0] + .13 + q * .1; pb[1] = pa[1] + .20; pb[2] = pa[2] + .05; HOT[0] = 4.5 * f; HOT[1] = 1.7 * f; HOT[2] = .35 * f; ribbon(pa, pb, .045 * zoom, .035 * zoom, HOT, HOT, 0); } }
  // Light from what burns; game.js asks for it while it fills the light list.
  function glow(add) {
    for (const b of booms) { const a = T - b.t; if (b.fire && a > .3 && a < (b.fire > 1 ? 8 : 5.5)) add(b.x, b.z, b.r * (b.fire > 1 ? 2.2 : 2.6), -10, [1.9,.74,.18], (b.fire > 1 ? 1.5 : .85) * Math.min(1, ((b.fire > 1 ? 8 : 5.5) - a) / 2) * (.85 + .15 * Math.sin(T * 17 + b.s))); }
    const [d, m] = things; let left = 24; for (let i = 0; i < m && left; i++) { const o = i * 8, k = d[o+2]; if (d[o+4] < .5 && (k < 8 || k > 9)) { left--; add(d[o], d[o+1], 11, -10, [1.9,.74,.18], (.8 - d[o+4]) * (.8 + .2 * Math.sin(T * 13 + d[o+7] * 2)) * (.8 + .2 * Math.sin(T * 31 + d[o+7]))); } }
    if (wx.strike) add(wx.strike[0], wx.strike[1], 46, -10, [.8,1.1,1.9], 3.2 * Math.max(0, 1 - wx.strike[3] * 3));
  }
  function bolt(x, z, sd, t) { const f = Math.max(0, 1 - t * 3.1), n = 13; let p = [x + 14 * (hash(sd + 3) - .5), 78, z + 14 * (hash(sd + 4) - .5)]; for (let i = 1; i <= n; i++) { const u = i / n, w = i === n ? [x, 0, z] : [p[0] + (x - p[0]) / (n - i + 1) + (hash(sd + i * 7) - .5) * 11, 78 * (1 - u), p[2] + (z - p[2]) / (n - i + 1) + (hash(sd + i * 11) - .5) * 11]; ribbon(p, w, .55, .5, [5*f,6.5*f,10*f,0], [5*f,6.5*f,10*f,0], 0); if (i % 4 === 2) ribbon(w, [w[0] + (hash(sd + i) - .5) * 22, w[1] - 11, w[2] + (hash(sd + i + 2) - .5) * 22], .3, .04, [2.5*f,3.4*f,5.6*f,0], [0,0,0,0], 0); p = w; } }
  // Bloom, tone and lens.
  const bend = new Float32Array(16);
  function grade(F, scene, bloom, W, H, OW = W, OH = H) {
    gl.bindVertexArray(vQuad); gl.activeTexture(gl.TEXTURE0); let src = scene.r; gl.useProgram(P.down.p); gl.uniform1i(P.down.u.uT, 0);
    bloom.forEach((b, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb); gl.viewport(0, 0, b.w, b.h); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform2f(P.down.u.uPx, .5 / src.w, .5 / src.h); gl.uniform1f(P.down.u.uCut, i ? 0 : (hdr ? .95 : .7)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); src = b; });
    gl.useProgram(P.up.p); gl.uniform1i(P.up.u.uT, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = bloom.length - 1; i > 0; i--) { const d = bloom[i-1], s = bloom[i]; gl.bindFramebuffer(gl.FRAMEBUFFER, d.fb); gl.viewport(0, 0, d.w, d.h); gl.bindTexture(gl.TEXTURE_2D, s.t); gl.uniform2f(P.up.u.uPx, 1 / s.w, 1 / s.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, OW, OH); gl.useProgram(P.post.p); gl.uniform3f(P.post.u.uFine, 1 / W, 1 / H, OW > W * 1.02 ? Math.min(1.1, .55 + (OW / W - 1) * .6) : .35); gl.bindTexture(gl.TEXTURE_2D, scene.r.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, bloom[0].t); gl.uniform1i(P.post.u.uT, 0); gl.uniform1i(P.post.u.uB, 1); gl.uniform1f(P.post.u.uTime, F.time % 10); gl.uniform1f(P.post.u.uRed, F.red); gl.uniform1f(P.post.u.uDay, F.day); gl.uniform3fv(P.post.u.uCold, wx.cold); gl.uniform3fv(P.post.u.uWarm, wx.warm); gl.uniform4f(P.post.u.uTone, wx.con, wx.sat, wx.exp, 0);
    if (!lite) { let k = 0; bend.fill(0); for (let i = 0; i < 36 && k < 4; i++) { const b = booms[(bi + 35 - i) % 36], a = T - b.t, l = .32 + b.r * .014; if (b.r < 6 || a < 0 || a > l) continue; const u = a / l, m = view.cam.vp, w = m[3]*b.x + m[7] + m[11]*b.z + m[15]; if (w < 1) continue; const R = b.r * (.35 + 2.2 * (1 - (1 - u) ** 2.4)); bend[k*4] = (m[0]*b.x + m[4] + m[8]*b.z + m[12]) / w * .5 + .5; bend[k*4+1] = (m[1]*b.x + m[5] + m[9]*b.z + m[13]) / w * .5 + .5; bend[k*4+2] = R * 1.46 / w; bend[k*4+3] = .011 * (1 - u) * Math.min(1.6, b.r / 10); k++; } gl.uniform4fv(P.post.u['uWave[0]'], bend); gl.uniform1f(P.post.u.uAsp, W / H); }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  return { splats, ribbon, lightmap, ground, over, grade, event, glow, quad: vQuad, buildings(d, n) { things = [d, n]; }, props(d, n) { plants = [d.slice(0, n * 6), n]; dirty = true; }, shadows() { const [d, n] = things; let q = n; for (let i = 0; i < n; i++) q = (q * 31 + d[i*8] * 517 + d[i*8+1] * 7 + d[i*8+2]) % 1e9; if (q !== sig) { sig = q; dirty = true; } }, reset() { T = 0; run = -9; shots.length = 0; for (const b of booms) b.t = -99; hotT = 0; dirty = true; } };
}
