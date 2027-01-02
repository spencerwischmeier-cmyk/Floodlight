// Buildings, walls and props: baked models with one shared atlas, instancing, moon shadows.
Art.want('world', 'art/world.webp', 'SRGB8_ALPHA8'); Art.want('worldN', 'art/world-n.jpg', 'RGB8'); Art.want('arms', 'art/arms.webp', 'SRGB8_ALPHA8'); Art.want('armsN', 'art/arms-n.jpg', 'RGB8');
function World(C) {
  const { gl, lite, P, prog, dyn, up, attach, common, shF, uSh, view } = C;
  // Attributes and the per-instance placement shared by the colour and shadow passes. uKind is the model's number in art-world.js: 8 container, 9 steel wall, 16 rock, 17 tree, 18 car, 19 tanker, 21 cryo, 22 rockets, 23 mine, 24 wire. From 30 on the second pack, art-arms.js: 30 to 36 are the building kinds 20 to 26, 37 the gunship, 38 a drone, 39 the supply crate, 40 its parachute, 41 the plane that drops it (the gunship in transport paint).
  // iB.x below zero: the building is coming down, -1 at the end (see falling).
  // iB of a building: health, firing, hurt, gun level. Pieces of a gun that belong to a higher level fold away.
  // Second pack: aA.w says how a piece moves (1 spins about the barrel, 2 slides back, 3 rises, 4 a propeller), iB.y by how much. What flies: iB.y its bank, iB.w the time.
  const PV = ART_ARMS.at, f2 = v => v.toFixed(2);
  const PLACE = `layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec2 aU; layout(location=3) in vec4 aA; layout(location=4) in vec4 iA; layout(location=5) in vec4 iB; uniform float uSwap; uniform int uKind;
float falls(){ return uSwap > 0.5 || uKind > 36 ? 0.0 : clamp(-iB.x, 0.0, 1.0); }
// How far gone a building is: 0 above half health, 1 near its end. Walls buckle inwards, roofs sag, everything leans.
float ruin(){ return uSwap > 0.5 || uKind == 0 ? 0.0 : pow(clamp((0.55 - iB.x) * 2.0, 0.0, 1.0), 0.6) * step(0.001, iB.x); }
void wreck(inout vec3 p, float h, float d){ vec2 a = vec2(cos(h * 40.0), sin(h * 40.0)); float w = float(uKind == 8 || uKind == 9), y = max(p.y, 0.0);
  p += vec3(sin(p.y * 2.9 + p.z * 2.3 + h * 9.0), 0.8 * sin(p.x * 2.1 + p.z * 1.7 + h * 17.0), sin(p.x * 2.7 + p.y * 1.9 + h * 5.0)) * d * min(y, 1.0) * 0.13; p.z -= w * d * 0.38 * sin(min(y / 2.6, 1.0) * 3.1416) * (0.4 + 0.6 * cos(p.x * 1.4));
  p.y *= 1.0 - d * (0.16 + 0.14 * sin(dot(p.xz, a) * 0.9 + h * 6.0)); p.xz += a * y * d * (w > 0.5 ? 0.06 : 0.11); }
uniform float uT;
float hs(vec2 p){ return fract(sin(dot(floor(p + 0.5), vec2(12.9898, 78.233))) * 43758.5453); }
vec3 spin(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x*c - p.z*s, p.y, p.x*s + p.z*c); }
void place(out vec3 p, out vec3 n, out float h){ p = aP * 0.001; n = aN.xyz; h = hs(iA.xz); float h2 = fract(h * 57.31), sc = 1.0, yaw = iA.w; bool turn = aN.w > 0.5;
  if (uSwap > 0.5) { turn = true; sc = iB.w; if (uKind == 17) { float g = 0.82 + 0.4 * h; p *= vec3(g, 0.8 + 0.45 * h2, g); } else if (uKind == 16) p *= vec3(0.85 + 0.35 * h, 0.75 + 0.5 * h2, 1.0); }
  else if (uKind == 8 || uKind == 9) { float v = floor(aA.z * 255.0 + 0.5); if (v > 7.5 ? (v > 8.5) != (iB.x < 0.5 && abs(iB.x) > 0.001) : v > 0.5 && v != floor(h2 * 5.0)) p = vec3(0.0); p.y *= (uKind == 8 ? 0.94 : 0.98) + (uKind == 8 ? 0.12 : 0.04) * h; turn = true; if (uKind == 8 && h2 > 0.5) yaw += 3.1415927; }
  else if (uKind == 23 || uKind == 24) turn = true;
  else if (uKind > 36) { turn = true; if (aA.w > 0.0) { float z = ${f2(.577*8.6)}, y = ${f2(-.063*8.6)}; if (abs(p.z) < ${f2(.443*8.6)}) z = ${f2(.309*8.6)}; z *= sign(p.z); vec2 q = vec2(p.y - y, p.z - z); float c = cos(iB.w), s = sin(iB.w); p.yz = vec2(y + q.x * c - q.y * s, z + q.x * s + q.y * c); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c); } float c = cos(iB.y), s = sin(iB.y); p.yz = vec2(p.y * c - p.z * s, p.y * s + p.z * c); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c); sc = iB.x; if (uKind == 40) { float o = iB.w, e = length(p.xz) / 3.5; if (o < 0.99 && p.y > -0.5) { float g = floor(atan(p.z, p.x) * 3.0 + 0.5); p.xz *= 1.0 - (1.0 - o) * (0.16 + 0.5 * fract(sin(g * 12.9) * 43758.5) * e); } p.y = p.y * o + (1.0 - o) * (0.06 + 0.62 * hs(floor(p.xz * 1.3)) * max(1.1 - e, 0.0)) * step(0.0, p.y + 0.5) + o * 0.10 * sin(uT * 7.0 + p.x * 1.7 + p.z * 1.3) * e; if (p.y < -0.5) p = mix(vec3(0.0), p, step(0.5, o)); } }
  else if (uKind > 9 && floor(aA.z * 255.0 + 0.5) > iB.w + 0.5) p = vec3(0.0);
  else if (uKind > 29) { int mv = int(aA.w * 255.0 + 0.5); if (mv == 1) { float z = abs(p.z) > 0.42 ? 0.78 * sign(p.z) : 0.0; vec2 q = vec2(p.y - ${f2(PV.k21[1])}, p.z - z); float c = cos(iB.y), s = sin(iB.y); p.yz = vec2(${f2(PV.k21[1])} + q.x * c - q.y * s, z + q.x * s + q.y * c); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c); } else if (mv == 2) p.x -= iB.y; else if (mv == 3) p.y += iB.y; }
  else if (turn) p.x -= clamp(iB.y, 0.0, 0.3) * 1.2 * step(0.2, abs(p.x));
  else if (uKind > 0 && uKind < 8) { turn = true; float v = floor(aA.z * 255.0 + 0.5); if (v > 0.5 && v != floor(h2 * 5.0)) p = vec3(0.0); }
  float d = ruin(), fl = falls(); if (fl > 0.0) d = min(0.25 + fl * 3.0, 1.0); if (d > 0.0) wreck(p, h, d);
  // Coming down: walls tip over inwards, towers topple, everything else caves in on itself. A few pieces leave on their own.
  if (fl > 0.0) { float k = pow(fl, 1.35); if (uKind == 8 || uKind == 9) { float a = 1.5 * k, c = cos(a), q = sin(a); p = vec3(p.x, p.y * c + p.z * q * 0.5 - 0.5 * k * k, p.z * c - p.y * q); }
    else if (uKind == 11 || uKind == 30 || uKind == 36) p.y *= 1.0 - 0.25 * k;
    else { float y = max(p.y, 0.0); p.y *= 1.0 - k * (0.72 + 0.2 * sin(p.x * 1.9 + h * 30.0) * cos(p.z * 2.3)); p.xz *= 1.0 + 0.20 * k * min(y, 2.0) * 0.5; p.y -= 0.5 * k * k; } }
  if (turn) { p = spin(p, yaw); n = spin(n, yaw); }
  if (fl > 0.0 && (uKind == 11 || uKind == 30 || uKind == 36)) { float a = 1.52 * pow(fl, 1.5), c = cos(a), q = sin(a), g = h * 6.2832; vec2 u = vec2(cos(g), sin(g)); float t = dot(p.xz, u) - 1.4, y = p.y; p.xz += u * (t * c + y * q - t); p.y = max(y * c - t * q, -0.2) - 0.7 * fl * fl * fl * fl; }
  p = p * sc + iA.xyz; }
`;
  const VS = `${PLACE}
uniform float uDark; out vec3 vN, vW, vP; out vec2 vU; out vec4 vT; out vec3 vM; out float vH, vI, vG, vO, vL, vF, vE; // vP: place on the model in metres. vF: heat of a barrel that has just fired.
void main(){ float h; place(vW, vN, h); float h2 = fract(h * 91.7), h3 = fract(h * 317.3); vP = aP * 0.001; vF = uSwap > 0.5 || uKind < 10 || uKind == 11 || uKind > 22 && uKind != 31 ? 0.0 : fract(iB.w) * 2.2; vL = vP.x + vP.z * 1.3 + h * 7.0; vU = aU; vG = aA.x * (uKind == 14 ? 0.8 + vF * 1.6 : 1.0); vF *= uKind == 31 ? 0.55 * aN.w * smoothstep(1.7, 3.0, vP.x) * smoothstep(0.50, 0.97, vF) : uKind > 13 ? 0.0 : aN.w * smoothstep(1.7, 3.0, vP.x) * smoothstep(0.50, 0.97, vF); vE = 1.0; float pw = 1.0; if (uDark > 0.01 && uSwap < 0.5 && uKind < 37 && uKind != 6 && uKind != 7) { pw = 1.0 - clamp(uDark * 1.7 - 0.7 * fract(h * 13.7), 0.0, 1.0); if (pw > 0.0 && pw < 1.0) pw *= step(0.45, fract(sin(floor(uTime * 17.0) + h * 90.0) * 43758.5)); } if (uKind > 32) { vE = uKind == 33 ? 0.35 + 2.4 * iB.y : uKind == 36 ? iB.y : 1.0; if (uKind != 37) vG *= 0.4 + 0.6 * vE; if (uKind == 35) vG *= 0.35 + 0.65 * step(0.0, sin(uTime * 3.2 - aU.x * 40.0)); } vG *= uKind == 0 ? max(pw, 0.12) : pw; vE *= uKind == 0 ? max(pw, 0.12) : pw; vO = aA.y; vH = uKind > 36 ? 1.0 : iB.x; if (falls() > 0.0) { vG = vE = 0.0; vH = 0.50 - 0.34 * falls(); } if (uKind == 41) vG *= 1.6; vI = uSwap > 0.5 ? 0.0 : iB.z; vM = vec3(1.0); vT = vec4(0.0);
  if (uKind == 8) { vT = vec4(h < 0.24 ? vec3(0.215,0.046,0.034) : h < 0.36 ? vec3(0.215,0.118,0.036) : h < 0.62 ? vec3(0.036,0.088,0.165) : h < 0.82 ? vec3(0.052,0.112,0.066) : h < 0.92 ? vec3(0.185,0.180,0.155) : vec3(0.220,0.165,0.045), aA.w); vM = vec3(0.78 + 0.4 * h3); }
  else if (uKind == 9) vM = mix(vec3(0.84,0.92,1.04), vec3(1.04,1.0,0.95), h2) * (0.98 + 0.40 * h3);
  else if (uKind == 16) vM = mix(vec3(0.86,0.90,0.94), vec3(1.02,1.0,0.94), h2) * (0.75 + 0.35 * h3);
  else if (uKind == 17) vM = mix(vec3(0.50,0.66,0.46), vec3(0.62,0.62,0.36), h2 * h2) * (0.75 + 0.45 * h3) * (0.6 + 0.4 * smoothstep(0.5, 5.0, aP.y * 0.001));
  else if (uKind == 18) { vT = vec4(h < 0.25 ? vec3(0.22,0.075,0.05) : h < 0.5 ? vec3(0.07,0.11,0.16) : h < 0.75 ? vec3(0.20,0.19,0.16) : vec3(0.10,0.13,0.08), 1.0); vM = vec3(0.62 + 0.3 * h3); }
  else if (uKind == 19) { vT = vec4(h < 0.35 ? vec3(0.150,0.046,0.034) : h < 0.7 ? vec3(0.19,0.18,0.155) : vec3(0.10,0.12,0.085), 1.0); vM = vec3(0.60 + 0.3 * h3); }
  else if (uKind == 11) vM = vec3(0.92);
  else if (uKind == 41) vM = vec3(2.6, 2.35, 1.75);
  else if (uKind == 40) vM = vec3(1.25);
  else if (uKind == 0 && uSwap < 0.5 && aN.y > 0.6 && vP.y > 4.6 && vP.y < 6.0) vM = vec3(2.1, 2.0, 1.85); // the roof deck is tar paper bleached by the sun
  else if (uKind > 0 && uKind < 8) { float r = smoothstep(1.4, 2.2, aP.y * 0.001) * step(0.35, aN.y); vec3 a = h2 < 0.36 ? vec3(1.0) : h2 < 0.60 ? vec3(0.62,0.86,1.16) : h2 < 0.82 ? vec3(0.80,0.98,0.72) : vec3(1.12,0.96,0.78); vM = mix(vec3(0.92 + 0.16 * h3), a * (0.80 + 0.30 * h3), r); }
  if (uKind < 8 && aA.x > 0.0) vG *= 0.86 + 0.14 * sin(uTime * 7.0 + vL * 9.0) * sin(uTime * 2.3 + vL * 5.0);
  if (uKind == 0 && aN.w > 0.5) { float w = vP.x + 2.92; vW.z += sin(uTime * 5.5 - w * 3.4) * w * 0.20; vW.y += (sin(uTime * 4.1 - w * 2.6) - 0.8) * w * 0.09; vN.x += cos(uTime * 5.5 - w * 3.4) * 0.5 * sign(vN.z); }
  gl_Position = uVP * vec4(vW, 1.0); }`;
  // Badly hurt buildings get holes with burnt rims, so only their draws pay for the discard.
  const FS = holes => `in vec3 vN, vW, vP; in vec2 vU; in vec4 vT; in vec3 vM; in float vH, vI, vG, vO, vL, vF, vE; out vec4 o; uniform vec4 uGhost; uniform sampler2D uAtlas, uRelief; uniform vec3 uGlow; uniform int uKind;
void main(){ vec3 n = normalize(vN);
  if (uGhost.a > 0.0) { float f = (0.45 + 0.35 * n.y) * (0.6 + 1.6 * dot(texture(uAtlas, vU).rgb, vec3(0.4))); o = vec4(uGhost.rgb * f * uGhost.a, uGhost.a * 0.75); return; }
  vec4 t = texture(uAtlas, vU); float g = texture(uNoise, vec2(dot(vW.xz, vec2(0.11, 0.083)), dot(vW, vec3(-0.083, 0.13, 0.11)))).r, l = dot(t.rgb, vec3(0.3, 0.59, 0.11)), k = vT.a, rust = smoothstep(0.16, 0.42, (t.r - t.g) / (t.r + 0.004)); vec3 c0 = vec3(0.0); float rim = 0.0;
  // The relief picture: slopes along u and v, turned into the world by how the uv runs over the face. b: how much it shines.
  float near; vec3 rl = texture(uRelief, vU).rgb; { vec3 dx = dFdx(vW), dy = dFdy(vW), q1 = cross(dy, n), q2 = cross(n, dx); vec2 ux = dFdx(vU), uy = dFdy(vU); near = 1.0 - 0.70 * smoothstep(1.2, 5.0, 1024.0 * max(length(ux), length(uy))); vec3 tu = q1 * ux.x + q2 * uy.x, tv = q1 * ux.y + q2 * uy.y; vec2 sl = (rl.rg - 0.502) * 3.0 * near; n = normalize(n + tu * (sl.x / (length(tu) + 1e-9)) + tv * (sl.y / (length(tv) + 1e-9))); }
  ${holes ? 'if (vI < -1.0 && fract(52.9829 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711, 0.00584)))) < -1.0 - vI) discard; float gone = pow(clamp((0.52 - vH) * 1.95, 0.0, 1.0), 0.65), hn = texture(uNoise, vec2(vL, vW.y) * 0.17).r * 0.72 + g * 0.28, edge = hn - mix(0.0, 0.40, gone) * smoothstep(0.25, 1.0, vW.y) - (uKind == 8 && vT.a > 0.5 ? gone * 0.34 * smoothstep(1.1, 2.3, vP.y) : 0.0); if (edge < 0.0) discard; rim = smoothstep(0.13, 0.0, edge); bool back = !gl_FrontFacing; if (back) n = -n;' : ''}
  if (uKind == 8) k *= 1.0 - rust; else k *= smoothstep(0.18, 0.55, (t.r - t.g) / (t.r + 0.004)) * 0.94;
  vec3 a = mix(t.rgb, vT.rgb * (uKind == 8 ? l * 3.0 : l * 6.0 + 0.25), k) * vM * (0.66 + 0.6 * g);
  if (uKind == 8) a = mix(a, vec3(dot(a, vec3(0.36, 0.44, 0.20))) * vec3(1.06, 1.0, 0.90), 0.14 * vT.a);
  if (uKind == 9) a = mix(a, vec3(0.10, 0.042, 0.020) * (0.4 + l * 3.0), smoothstep(0.52, 0.80, g) * 0.50);
  // Rocks and wrecks: weathered, streaked with dirt, moss on top, sunk into the soil.
  if (uKind == 16 || uKind == 18 || uKind == 19) { if (uKind == 16) { float gr = texture(uNoise, vec2(vW.x + vW.z * 0.8, vW.y * 1.4 + vW.x * 0.5) * 0.31).r, g2 = texture(uNoise, vec2(vW.z - vW.x * 0.6, vW.y + vW.z * 0.4) * 0.83).r; n = normalize(n + (vec3(gr, g2, g2) - 0.5) * vec3(0.9, 0.6, 0.9)); a *= 0.40 + 0.70 * gr + 0.45 * g2; a *= 1.0 - 0.40 * smoothstep(0.045, 0.0, abs(gr - 0.47)); } float up = vN.y + (g - 0.5) * 1.5; a = mix(vec3(l), a, 0.75) * (uKind == 16 ? vec3(0.35, 0.34, 0.33) : vec3(0.62, 0.58, 0.54)) * (0.60 + 0.55 * smoothstep(0.30, 0.66, g)); a = mix(a, vec3(0.040, 0.050, 0.022) * (0.5 + l * 2.5), smoothstep(0.35, 0.90, up) * (uKind == 16 ? 0.50 : 0.28)); a = mix(a, vec3(0.040, 0.033, 0.025) * (0.6 + g), (1.0 - smoothstep(0.1, 1.0, vW.y - g * 0.8)) * 0.75) * (0.42 + 0.58 * smoothstep(0.0, 0.6, vW.y)); }
  ${lite ? '' : `if (uKind == 8) { vec2 q = vec2(vL, vW.y) * 0.10; float d0 = texture(uNoise, q).r; vec3 t1 = vec3(n.z, 0.0, -n.x); n = normalize(n + (t1 * (d0 - texture(uNoise, q + vec2(0.012, 0.0)).r) + vec3(0,1,0) * (d0 - texture(uNoise, q + vec2(0.0, 0.012)).r)) * 2.4); a *= 0.82 + 0.36 * d0; }`}
  // Years outdoors: soot in the creases and wear on the edges (the picture against its own blur), rain runs down the walls, dust on what faces up, mud at the feet.
  bool town = uKind < 16 || uKind > 20, metal = town && uKind > 5; float upw = smoothstep(0.50, 0.82, vN.y), s = g, wet = 0.0;
  if (town) { s = texture(uNoise, uKind == 8 ? vN.y > 0.62 ? vec2(vL - 1.3 * vP.z, vP.z * 0.16) * 0.62 : vec2(dot(vW.xz, vec2(vN.z, -vN.x)) * 1.15, vW.y * 0.045) : vN.y > 0.62 ? vW.xz * 0.36 : vec2(dot(vW.xz, vec2(vN.z, -vN.x)) * (metal ? 0.47 : 0.83), vW.y * 0.040)).r; 
    float run = smoothstep(0.50, 0.76, s) * (1.0 - upw); if (uKind == 8) run = smoothstep(0.42, 0.66, s) * (1.0 - upw) * max(smoothstep(0.5 + 3.0 * s, 0.1, 2.42 - vP.y), 0.8 * smoothstep(0.7 * s + 0.1, 0.0, vP.y)) * 2.2; a = mix(a, metal ? vec3(0.085, 0.036, 0.018) * (0.5 + l * 2.0) : a * vec3(0.34, 0.30, 0.25), run * (uKind == 8 ? 0.30 : metal ? 0.46 : 0.42));
    if (uKind == 8) wet = upw * smoothstep(0.34, 0.24, g) * 0.6; a *= 1.0 - 0.6 * wet;
    if (uKind != 8) a *= mix(1.0, 0.66 + 0.62 * smoothstep(0.30, 0.66, s), upw);
    a = mix(a, vec3(0.118, 0.096, 0.070) * (0.35 + 0.95 * g), upw * (uKind == 8 ? 0.34 : uKind > 29 ? 0.16 : 0.8) * (0.24 + 0.36 * smoothstep(0.35, 0.65, g)) * (1.0 - wet)); }
  float low = 1.0 - smoothstep(0.0, 0.5 + 1.5 * s, vW.y); a = mix(a, vec3(0.050, 0.039, 0.027) * (0.6 + g), low * (uKind == 16 ? 0.15 : 0.52)); if (town) a *= mix(1.0, mix(0.46, 1.0, smoothstep(0.0, 0.85, vW.y)), 1.0 - upw);
  float hurt = 1.0 - smoothstep(0.05, 0.95, vH); a *= 1.0 - hurt * (0.22 + 0.62 * smoothstep(0.40, 0.72, g + hurt * 0.22)); if (uKind == 8 || uKind == 9) a = mix(a, vec3(0.060, 0.006, 0.004), min(hurt * 1.6, 1.0) * smoothstep(0.50, 0.62, s) * (1.0 - upw) * 0.7); a *= town ? 0.30 + 0.70 * vO : 0.4 + 0.6 * vO; ${holes ? 'a = mix(a, vec3(0.010, 0.009, 0.008), max(rim * 0.92, !back || uKind == 8 && vT.a < 0.5 ? 0.0 : uKind == 9 ? 0.6 : 0.8)); c0 = vec3(1.1, 0.24, 0.035) * smoothstep(0.022, 0.0, edge) * smoothstep(0.62, 0.80, texture(uNoise, vW.xy * 0.4 + uTime * 0.05).r) * gone;' : ''}
  // A wall under attack: beaten in, scorched black, and hot where the metal tears.
  if ((uKind == 8 || uKind == 9) && vH < 0.85) { float dm = smoothstep(0.85, 0.30, vH); vec3 t2 = vec3(vN.z, 0.0, -vN.x); vec2 q = vec2(dot(vW.xz, t2.xz) + vW.y * 0.2, vW.y) * 0.115; float d0 = textureLod(uNoise, q, 1.0).r, d1 = textureLod(uNoise, q + vec2(0.012, 0.0), 1.0).r, d2 = textureLod(uNoise, q + vec2(0.0, 0.012), 1.0).r;
    n = normalize(n + (t2 * (d0 - d1) + vec3(0, 1, 0) * (d0 - d2)) * 6.0 * dm * (1.0 - upw)); a *= mix(1.0, 0.25 + 1.15 * smoothstep(0.28, 0.66, d0), dm); a = mix(a, vec3(0.15, 0.14, 0.13), smoothstep(0.66, 0.74, d0) * dm * 0.35);
    float crack = smoothstep(0.026, 0.0, abs(d0 - 0.40)) * smoothstep(0.50, 0.15, vH) * smoothstep(0.46, 0.66, g); c0 += vec3(0.95, 0.19, 0.025) * crack * (0.55 + 0.45 * sin(uTime * 3.0 + vL * 4.0 + d1 * 20.0)) * (1.0 - 0.7 * uDay); }
  vec3 v = normalize(uEye - vW); float sh = moonlit(vW + n * 0.08), nv = max(dot(n, v), 0.0);
  // Snow lies as one soft blanket, thin along edges, ribs and wherever the wind got at it. Rain leaves its sheen in patches.
  vec3 nw = n; if (uWx.x + uWx.y > 0.03) { float pt = ${lite ? 'g' : 'texture(uNoise, vW.xz * 0.43 + vW.y * 0.31).r * 0.55 + g * 0.45'}; nw.y *= 0.70 + 0.30 * smoothstep(0.30, 0.66, pt); if (uKind == 8) nw.y = min(nw.y, 0.66);
    if (town && uWx.y > 0.02) { nw.y = min(n.y, 0.52); float sn = smoothstep(0.42, 0.80, n.y) * (0.92 - 0.42 * smoothstep(0.30, 0.85, s * 0.6 + pt * 0.4)); if (uKind == 8 || uKind == 9) sn *= (0.84 + 0.16 * cos(vP.x * 21.99) * (1.0 - smoothstep(0.07, 0.20, fwidth(vP.x)))) * (1.0 - 0.60 * smoothstep(0.70, 1.0, abs(vP.z))); else sn *= 0.78 + 0.22 * smoothstep(0.04, 0.22, l);
      a = mix(a, vec3(0.37, 0.40, 0.455) * (0.86 + 0.28 * g), sn * min(uWx.y * 1.15, 1.0)); wet *= 1.0 - uWx.y; } }
  vec3 c = lit(a, nw, vW + n * 0.12, sh);
  if (town) c += a * uTop * ((0.42 * uDay * (1.0 - sh) + (uKind == 8 || uKind == 9 ? 0.55 : 0.18) * (1.0 - uDay)) * (0.4 + 0.6 * vO)); // the shade stays readable, walls at night too
  float sp = pow(max(dot(n, normalize(v + L)), 0.0), 22.0) * sh * (uKind == 16 || uKind == 17 ? 0.04 : metal ? mix(0.34, 0.16, upw) : 0.05) * (0.25 + g) * (0.3 + 2.0 * rl.b) * near;
  c += moonc() * 0.7 * sp * vO * (1.0 + 1.6 * uWx.x) + vec3(0.030, 0.042, 0.075) * pow(1.0 - nv, 3.0) * vO * (1.0 + uDay);
  if (vH > 0.0) c += (uGlow * (1.0 - t.a) * 2.0 * vE * (0.35 + 0.8 * g + min(l * 2.0, 0.5)) + t.rgb * vG * (uKind < 8 ? vec3(9.0, 5.9, 3.0) : vec3(7.0))) * (1.0 - uDay * 0.985);
  c += vec3(0.9, 0.12, 0.05) * max(vI, 0.0) * 0.16 + c0;
  c += vec3(0.36, 0.085, 0.014) * vF * (0.35 + l * 1.5) * (1.0 - 0.6 * uDay) + wet * vO * uTop * 0.10;
  // The light map's slope says where a lamp stands: faces turned to it brighten, the others fall dark, and metal glints.
  if (town) { vec3 lm = lamp(vW); float s0 = dot(lm, vec3(0.33)); if (s0 > 0.03) { vec2 g2 = vec2(dot(lamp(vW + vec3(2.5, 0, 0)), vec3(0.33)), dot(lamp(vW + vec3(0, 0, 2.5)), vec3(0.33))) - s0; g2 /= length(g2) + 0.05 * s0 + 0.004; vec3 ld = normalize(vec3(g2.x, 0.55, g2.y));
    c += a * lm * (max(dot(n, ld), 0.0) * 1.5 - facing(n, vW)) * 0.75 * dot(g2, g2);
    if (metal) c += lm * pow(max(dot(n, normalize(v + ld)), 0.0), 24.0) * (uKind == 8 || uKind == 9 ? 0.15 * (1.0 - rust * 0.8) + 0.5 * wet : uKind == 24 ? 0.5 : 0.17) * (0.3 + 1.4 * g) * vO * (0.4 + 2.2 * rl.b) * near; } }
  // At night a rock is a dark mass: only the top that faces the moon is lit.
  if (uKind == 16) c *= mix(0.28 + 0.9 * smoothstep(0.45, 0.95, vN.y) * max(dot(n, L), 0.0) * sh, 1.0, uDay);
  o = vec4(fog(c, vW), 1.0); }`;
  P.solid = prog(VS, FS(false)); P.holed = prog(VS, FS(true));
  P.shadow = prog(`${PLACE}
uniform mat4 uSh; void main(){ vec3 p, n; float h; place(p, n, h); gl_Position = uSh * vec4(p, 1.0); }`, `void main(){}`, true);
  // One vertex and one index buffer hold every model.
  const data = Art.geo.world, vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(data, 0, ART_WORLD.i), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(data, ART_WORLD.i), gl.STATIC_DRAW);
  const arms = Art.geo.arms, vb2 = gl.createBuffer(), ib2 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb2); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(arms, 0, ART_ARMS.i), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib2); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(arms, ART_ARMS.i), gl.STATIC_DRAW);
  function mesh([v, i, n], inst, vb, ib) {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    [[0, 3, gl.SHORT, false, 0], [1, 4, gl.BYTE, true, 8], [2, 2, gl.UNSIGNED_SHORT, true, 12], [3, 4, gl.UNSIGNED_BYTE, true, 16]].forEach(([l, c, t, q, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, t, q, 20, v + o); });
    attach(inst, [4, 4]); gl.bindVertexArray(null); return { vao, n, i };
  }
  const af = gl.getExtension('EXT_texture_filter_anisotropic'), skin = (name, unit, lod, plain, f) => { const t = Art.tex[name]?.t || gl.createTexture(); gl.activeTexture(unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (!Art.tex[name]) gl.texImage2D(gl.TEXTURE_2D, 0, f, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(plain));
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, lod); if (af && lod > 4) gl.texParameterf(gl.TEXTURE_2D, af.TEXTURE_MAX_ANISOTROPY_EXT, 4); gl.activeTexture(gl.TEXTURE0); return t; };
  const atlas = skin('world', gl.TEXTURE4, 5, [130, 125, 115, 255], gl.SRGB8_ALPHA8), relief = skin('worldN', gl.TEXTURE12, 4, [128, 128, 80, 255], gl.RGBA8), atlas2 = skin('arms', gl.TEXTURE4, 5, [130, 125, 115, 255], gl.SRGB8_ALPHA8), relief2 = skin('armsN', gl.TEXTURE12, 4, [128, 128, 80, 255], gl.RGBA8);
  const GLOW = { 0: [3.5, 1.9, .62], 1: [3.4, 1.5, .4], 11: [7, 7.4, 8.4], 15: [.5, 2.4, 3.6], 21: [1.2, 2.4, 3.4], 23: [5, .8, .4], 33: [5.5, .5, .32], 36: [1.3, 2.9, 4.6] }, WARM = [2.7, 1.45, .5];
  const I = { b: dyn(), p: dyn(), v: dyn(), one: dyn() }, all = ART_WORLD.m.map(m => mesh(m, I.v, vb, ib)), far = all.slice(25, 45); far.push(all[20], ...all.slice(45)); all.length = 30; ART_ARMS.m.forEach((m, k) => (k < 9 ? all : far)[30 + k % 9] = mesh(m, I.v, vb2, ib2));
  ART_ARMS.x.forEach((m, k) => all[39 + k] = far[39 + k] = mesh(m, I.v, vb2, ib2)); all[41] = all[37]; far[41] = far[37];
  const bInst = new Float32Array(1400 * 8), pInst = new Float32Array(700 * 8), tInst = new Float32Array(400 * 8), vis = new Float32Array(2500 * 8), REACH = [9, 4, 5, 5, 5, 4, 4, 6, 3, 4, 4, 8, 4, 4, 7, 6, 4, 8, 3, 4, 9, 5, 5, 3, 3, 0, 0, 0, 0, 0, 9, 5, 6, 6, 4, 5, 7, 24, 3, 4, 7, 24]; let bRuns = [], pRuns = [];
  // Walls turn so their long side follows the run and their outer face looks away from the middle of the map. Worked out again only when a wall comes or goes.
  let wallSig = -1; const wallYaw = new Map(), key = (x, z) => Math.round(x * 2) * 2048 + Math.round(z * 2);
  function runsOf(d, n) {
    let sig = 0; for (let i = 0; i < n; i++) { const k = d[i*8+2]; if (k === 8 || k === 9) sig = (sig + key(d[i*8], d[i*8+1]) * 7 + 1) % 1e9; } if (sig === wallSig) return; wallSig = sig; wallYaw.clear();
    for (let i = 0; i < n; i++) { const k = d[i*8+2]; if (k === 8 || k === 9) wallYaw.set(key(d[i*8], d[i*8+1]), 0); }
    for (let i = 0; i < n; i++) { const x = d[i*8], z = d[i*8+1], q = key(x, z); if (!wallYaw.has(q)) continue; const len = (a, b) => { let c = 0; for (const s of [1, -1]) for (let j = 1; j < 7 && wallYaw.has(key(x + a * j * s * 2, z + b * j * s * 2)); j++) c++; return c; }, u = len(1, 0), v = len(0, 1), ox = x - 128, oz = z - 128;
      const alongX = u === v ? Math.abs(oz) >= Math.abs(ox) : u > v; wallYaw.set(q, alongX ? (oz >= 0 ? 0 : Math.PI) : (ox >= 0 ? -Math.PI / 2 : Math.PI / 2)); }
  }
  // Trees (kind 1) and the jet are drawn by scenery.js.
  // Homes and works stand turned a little, or by a quarter, so that rows of them do not look stamped. The menu pictures keep the front.
  const setting = (k, x, z) => { if (k < 1 || k > 7 || x === 128 && z === 128) return 0; const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453, h = s - Math.floor(s); return (k === 5 || k === 7 ? h > .5 ? Math.PI : 0 : Math.floor(h * 4) * Math.PI / 2) + (h * 13 % 1 - .5) * .13; };
  // Groups instances by model so each kind is one draw.
  // Buildings are drawn in 25 runs: kinds 0-15, then the cryo sprayer (model 21), the rocket battery (22) and the second pack (30 to 36).
  const MODEL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 21, 22, 30, 31, 32, 33, 34, 35, 36], modelOf = k => k < 16 ? k : k === 16 ? 23 : k === 17 ? 24 : k > 19 ? k + 10 : k + 3;
  // A barrel warms while it fires and cools slowly: kept per cell, sent as the fraction of the gun's level.
  const warmth = new Float32Array(65536);
  // How far the moving part of a gun of the second pack has come, kept per cell: barrels turn on, the thumper's weight climbs and drops, the lance and the pylon glow.
  const moved = new Float32Array(65536), many = new Uint16Array(32); let moveT = 0;
  function motion(k, q, f, dt) {
    let m = moved[q]; if (k === 21) m = (m + Math.min(f, .5) * 62 * dt) % 6.2832; else if (k === 20) m = f > .2 ? .55 : Math.max(0, m - dt * .9); else if (k === 22) m = f > .3 ? Math.max(0, m - dt * 11) : Math.min(.78, m + dt * .42);
    else if (k === 23) m = f > 0 ? Math.min(1, m + dt * .34) : m * Math.exp(-dt * 3); else if (k === 26) m += ((f > .12 ? .9 + 2.6 * f : f > 0 ? .75 : .04) - m) * Math.min(1, dt * (f > .12 ? 20 : 4)); return moved[q] = m; }
  function buildings(d, n, lv) { runsOf(d, n); bRuns = []; const now = performance.now() / 1000, dt = typeof paused !== 'undefined' && paused ? 0 : Math.min(.1, now - moveT); moveT = now; many.fill(0); for (let i = 0; i < n; i++) many[d[i*8+2]]++; let o = 0; for (let j = 0; j < 25; j++) { const k = j < 16 ? j : j + 2, from = o; if (many[k]) for (let i = 0; i < n; i++) if (d[i*8+2] === k) { const a = o * 8, s = i * 8; bInst[a] = d[s]; bInst[a+1] = 0; bInst[a+2] = d[s+1]; bInst[a+3] = k === 8 || k === 9 ? wallYaw.get(key(d[s], d[s+1])) : k < 8 ? setting(k, d[s], d[s+1]) : d[s+3]; bInst[a+4] = d[s+4]; bInst[a+5] = k > 19 ? motion(k, (d[s] & 255) << 8 | d[s+1] & 255, d[s+5], dt) : d[s+5]; bInst[a+6] = d[s+6]; bInst[a+7] = lv ? lv[i] : 0; { const q = (d[s] & 255) << 8 | d[s+1] & 255; yawOf[q] = bInst[a+3]; lvOf[q] = bInst[a+7]; } if (k > 9 && k !== 11) { const q = (d[s] & 255) << 8 | d[s+1] & 255, w = warmth[q] = d[s+5] > (k === 21 ? .3 : 0) ? Math.min(1, warmth[q] + .0035) : warmth[q] * .992; bInst[a+7] += w * .45; } o++; } bRuns.push([from, o - from]); } up(I.b, bInst, o * 8); }
  // What flies: the drones of the nests and the gunship, banked into its circle, its four propellers turning.
  const aInst = new Float32Array(84 * 8); let aRuns = [];
  function fliers(F) { aRuns = []; const d = F.air, n = Math.min(F.nAir | 0, 80); let o = 0; for (const t of [1, 0]) { const from = o; for (let i = 0; i < n; i++) { const s = i * 6; if (d[s+4] !== t) continue; const a = o * 8, home = !t && d[s+1] < 3; aInst[a] = d[s]; aInst[a+1] = home ? PV.k25[1] + .02 : d[s+1] + (t ? 0 : .12 * Math.sin(F.time * 5 + i * 2)); aInst[a+2] = d[s+2]; aInst[a+3] = d[s+3]; aInst[a+4] = 1; aInst[a+5] = t ? .42 : home ? 0 : .14 * Math.sin(F.time * 3 + i); aInst[a+6] = 0; aInst[a+7] = t ? F.time * 23 % 6.2832 : 0; o++; } aRuns.push([from, o - from]); } return supply(F, o); }
  // The supply drop (events 53 to 56, stats 140 to 143): the plane crosses over the spot, the crate hangs under its parachute for the seconds the event names, then waits on the ground. C.drop is shared with crew.js, which carries a won one home at dawn.
  // st: 0 in the air, 1 on the ground, 2 won, 3 gone. t: seconds in this state.
  C.drop = null; const FLY = 55, HIGH = 25;
  function supply(F, o) {
    let d = C.drop; const S = F.S, dt = F.dt || 0; if (S && S[140] > 0 && !d) d = C.drop = { x: S[140], z: S[141], a: 0, v: 7, t: 9, all: 99, st: 1 }; const row = (x, y, z, yaw, size, bank, w) => { const a = o++ * 8; aInst[a] = x; aInst[a+1] = y; aInst[a+2] = z; aInst[a+3] = yaw; aInst[a+4] = size; aInst[a+5] = bank; aInst[a+6] = 0; aInst[a+7] = w; };
    if (!d) return o; d.t += dt; d.all += dt; const c = Math.cos(d.a), s = Math.sin(d.a), rel = d.v * .3, from = o;
    if (d.st === 0 && d.t > d.v + 1.5) { d.st = 1; d.t = 0; } if (d.st === 1 && d.t > 2 && S && !(S[140] > 0)) { d.st = 3; d.t = 0; }
    if (d.st === 3 && d.t > .7) { C.drop = null; return o; }
    const u = d.st ? 1 : clamp01((d.t - rel) / (d.v - rel)), wait = d.st ? 0 : 1 - u, sway = .16 * Math.sin(F.time * 1.7) * Math.min(1, wait * 4), side = wait * wait * 7, h = (HIGH - 3) * wait, x = d.x - s * side, z = d.z + c * side;
    if (d.st || d.t > rel) row(x + sway * 3, h, z, d.a + .5 + (d.st ? 0 : d.t * .25), d.st === 3 ? Math.max(.01, 1 - d.t / .7) : 1, d.st ? 0 : sway, 0); aRuns.push([from, o - from]);
    const at = o, open = clamp01((d.t - rel) / .8), land = d.st ? d.t : 0, flat = d.st ? Math.max(.05, 1 - land / 1.3) : 1; if (d.st ? d.st < 3 : d.t > rel) row(x - c * (1 - flat) * 3.4, d.st ? Math.max(.03, 5.6 * flat * flat - .3) : h + 5.6, z - s * (1 - flat) * 3.4, d.a + .5, d.st ? 1 : .25 + .75 * open * (2 - open), d.st ? 0 : sway * .6, flat); aRuns.push([at, o - at]);
    const p = o, way = (d.all - rel) * FLY; if (way < 190) row(d.x + c * way, HIGH + Math.max(0, way) * .05, d.z + s * way, d.a, .62, .05 * Math.sin(F.time), F.time * 25 % 6.2832); aRuns.push([p, o - p]); return o; }
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  // Buildings that come down: kept for a second or two after the rules have taken them away.
  const falling = [], yawOf = new Float32Array(65536), lvOf = new Uint8Array(65536), FALL = k => k === 0 ? 2.2 : k === 8 || k === 9 ? .7 : k === 11 || k === 20 || k === 26 ? 1.25 : .95;
  function event(t, x, z, v) {
    if (t === 4) { const q = (x & 255) << 8 | z & 255; if (falling.length > 23) falling.shift(); falling.push([v, x, z, yawOf[q], lvOf[q], 0]); }
    else if (t === 53) { const a = Math.atan2(z - 128, x - 128) + Math.PI / 2; C.drop = { x, z, a, v: v || 7, t: 0, all: 0, st: 0 }; }
    else if (C.drop && t === 54) { C.drop.x = x; C.drop.z = z; if (C.drop.st === 0) { C.drop.st = 1; C.drop.t = 0; } }
    else if (C.drop && t === 55) { C.drop.st = 2; C.drop.t = 9; } else if (C.drop && t === 56) { C.drop.st = 3; C.drop.t = 0; } }
  function ruins(F, list, o) { // adds them to what is drawn, always with the torn shader
    for (let i = falling.length - 1; i >= 0; i--) { const f = falling[i], k = f[0]; f[5] += F.dt || 0; const u = f[5] / FALL(k); if (u > 1) { falling.splice(i, 1); continue; } const m = modelOf(k); if (!all[m] || o > 2498) continue; const a = o * 8; vis[a] = f[1]; vis[a+1] = 0; vis[a+2] = f[2]; vis[a+3] = f[3]; vis[a+4] = -Math.max(.02, u); vis[a+5] = vis[a+6] = 0; vis[a+7] = f[4]; list.push([m, all[m], o, 1, true]); o++; } return o; }
  // Traps lie flat and cheap: one draw for the mines, one for the wire. Wire turns with its row, straight or slanting.
  let tRuns = [], tSig = -1; const tYaw = new Map();
  function traps(d, n, ver) {
    if (ver !== tSig) { tSig = ver; tYaw.clear(); for (let i = 0; i < n; i++) if (d[i*4+2] === 17) tYaw.set(key(d[i*4], d[i*4+1]), 0);
      for (let i = 0; i < n; i++) { if (d[i*4+2] !== 17) continue; const x = d[i*4], z = d[i*4+1]; let c = 0, s = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((a || b) && tYaw.has(key(x + a * 2, z + b * 2))) { const w = a && b ? .6 : 1, l = a * a + b * b; c += (a * a - b * b) / l * w; s += 2 * a * b / l * w; } tYaw.set(key(x, z), Math.hypot(c, s) > .1 ? Math.atan2(s, c) / 2 : Math.atan2(z - 128, x - 128) + Math.PI / 2); } }
    tRuns = []; let o = 0; for (const k of [16, 17]) { const from = o; for (let i = 0; i < n; i++) if (d[i*4+2] === k) { const a = o * 8, x = d[i*4], z = d[i*4+1]; tInst[a] = x; tInst[a+1] = 0; tInst[a+2] = z; tInst[a+3] = k === 17 ? tYaw.get(key(x, z)) || 0 : (x * 7 + z * 3) % 6; tInst[a+4] = k === 17 ? .25 + .75 * d[i*4+3] : 1; tInst[a+5] = tInst[a+6] = tInst[a+7] = 0; o++; } tRuns.push([from, o - from]); }
  }
  function props(d, n) { pRuns = []; let o = 0; for (let k = 0; k < 4; k++) { const from = o; for (let i = 0; i < n; i++) if (k > 9 && d[i*6+2] === k && (d[i*6+5] || k < 1)) { pInst.set([d[i*6], 0, d[i*6+1], d[i*6+3], 1, 0, 0, k > 1 ? 1 : d[i*6+4]], o * 8); o++; } pRuns.push([from, o - from]); } up(I.p, pInst, o * 8); }
  const kind = (u, k) => { gl.uniform1i(u.uKind, k); u.uGlow && gl.uniform3fv(u.uGlow, GLOW[k] || WARM); };
  function run(u, k, m, b, from, n) { if (!n) return; if (u.uAtlas) wear(k); kind(u, k); gl.bindVertexArray(m.vao); attach(b, [4, 4], from * 32); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, m.i, n); }
  // Keeps only what the camera sees, near models first and the light far versions behind them.
  function sift(list, src, rs, base, o) {
    const { pl, vp, e } = view.cam, ppm = view.h * .5 * Math.hypot(vp[1], vp[5], vp[9]) / 17, q2 = ppm * ppm;
    rs.forEach(([from, n], j) => { const k = base ? base + j : MODEL[j], r = REACH[k]; for (let pass = 0; pass < 2; pass++) { const start = o, thin = []; let hurt = false; for (let i = from; i < from + n; i++) { const a = i * 8, x = src[a], y = src[a+1] + 2.5, z = src[a+2], d = (x-e[0])**2 + (y-e[1])**2 + (z-e[2])**2; if ((d > (k === 23 || k === 24 ? q2 * .15 : k > 36 && k !== 38 ? 1e9 : q2)) !== (pass > 0)) continue;
      let ok = true; for (let c = 0; c < 16 && ok; c += 4) ok = pl[c]*x + pl[c+1]*y + pl[c+2]*z + pl[c+3] > -r; if (!ok) continue; if (src[a+6] < -1) { thin.push(a); continue; } if ((k < 16 || k > 20 && k < 23 || k > 29 && k < 37) && src[a+4] < .55) hurt = true; for (let c = 0; c < 8; c++) vis[o*8+c] = src[a+c]; o++; } if (o > start) list.push([k, pass ? far[k] : all[k], start, o - start, hurt]); for (const a of thin) { for (let c = 0; c < 8; c++) vis[o*8+c] = src[a+c]; list.push([k, pass ? far[k] : all[k], o++, 1, true]); } } });
    return o; }
  function shadows() { gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.viewport(0, 0, 2048, 2048); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); const u = P.shadow.u; gl.useProgram(P.shadow.p); gl.uniformMatrix4fv(u.uSh, false, uSh); gl.uniform1f(u.uSwap, 0); bRuns.forEach(([f, n], j) => run(u, MODEL[j], far[MODEL[j]], I.b, f, n)); gl.uniform1f(u.uSwap, 1); pRuns.forEach(([f, n], k) => run(u, k + 16, far[k+16], I.p, f, n)); }
  // Both packs have their own pictures; they change only between runs.
  let dress = null; const wear = k => { const s = k > 29; if (s === dress) return; dress = s; gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, s ? atlas2 : atlas); gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, s ? relief2 : relief); gl.activeTexture(gl.TEXTURE0); };
  function begin(F, holes) { const u = common(holes ? P.holed : P.solid, F); dress = null; gl.uniform1i(u.uAtlas, 4); gl.uniform1i(u.uRelief, 12); gl.uniform1f(u.uT, F.time || 0); gl.uniform1f(u.uDark, F.S ? Weather.now.black ?? (F.S[137] === 1 ? F.S[138] : 0) : 0); return u; }
  // One model by itself: ghosts and portraits. `k` is a building kind; `lv` the level of a gun.
  function one(k, x, y, z, yaw, hp, F, ghost, lv = 0) { const u = begin(F), m = modelOf(k); gl.uniform1f(u.uSwap, 0); gl.uniform4fv(u.uGhost, ghost || [0,0,0,0]); up(I.one, new Float32Array([x, y, z, k < 8 ? setting(k, x, z) : yaw, hp, k === 22 ? .4 : k === 26 ? .9 : k === 23 ? .25 : 0, 0, lv]), 8); run(u, m, all[m], I.one, 0, 1); }
  // Everything solid, before the ground.
  function draw(F) {
    const u = begin(F); gl.uniform4f(u.uGhost, 0, 0, 0, 0); const list = [], nb = sift(list, bInst, bRuns, 0, 0), np = sift(list, pInst, pRuns, 16, nb); traps(F.traps, F.nTraps | 0, F.S[86]); const nt = sift(list, tInst, tRuns, 23, np); fliers(F); const n = ruins(F, list, sift(list, aInst, aRuns, 37, nt)); up(I.v, vis, n * 8);
    gl.uniform1f(u.uSwap, 0); list.forEach(([k, m, f, c, hurt]) => { if (hurt) return; gl.uniform1f(u.uSwap, k > 15 && k < 21 ? 1 : 0); run(u, k, m, I.v, f, c); });
    if (list.some(l => l[4])) { const w = begin(F, true); gl.uniform4f(w.uGhost, 0, 0, 0, 0); gl.uniform1f(w.uSwap, 0); gl.disable(gl.CULL_FACE); list.forEach(([k, m, f, c, hurt]) => hurt && run(w, k, m, I.v, f, c)); gl.enable(gl.CULL_FACE); }
  }
  return { buildings, props, shadows, one, draw, event, reset() { falling.length = 0; C.drop = null; } };
}
