// WebGL2 night renderer. It draws the buffers the Blood module packs and knows no game rules.
const M4 = {
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3]; return o; },
  persp(f, asp, n, z) { const t = 1 / Math.tan(f / 2); return new Float32Array([t/asp,0,0,0, 0,t,0,0, 0,0,(z+n)/(n-z),-1, 0,0,2*z*n/(n-z),0]); },
  ortho(w, h, n, z) { return new Float32Array([2/w,0,0,0, 0,2/h,0,0, 0,0,-2/(z-n),0, 0,0,-(z+n)/(z-n),1]); },
  look(e, t, up = [0,1,0]) {
    const nrm = v => { const l = Math.hypot(...v); return v.map(q => q / l); }, cr = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
    const z = nrm([e[0]-t[0], e[1]-t[1], e[2]-t[2]]), x = nrm(cr(up, z)), y = cr(z, x), d = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    return new Float32Array([x[0],y[0],z[0],0, x[1],y[1],z[1],0, x[2],y[2],z[2],0, -d(x,e),-d(y,e),-d(z,e),1]);
  },
  inv(m) {
    const a = [], o = new Float32Array(16);
    for (let r = 0; r < 4; r++) { a[r] = []; for (let c = 0; c < 4; c++) a[r][c] = m[c*4+r]; for (let c = 0; c < 4; c++) a[r][4+c] = r === c ? 1 : 0; }
    for (let i = 0; i < 4; i++) { let p = i; for (let r = i; r < 4; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r; [a[i], a[p]] = [a[p], a[i]]; const q = a[i][i]; for (let c = 0; c < 8; c++) a[i][c] /= q; for (let r = 0; r < 4; r++) if (r !== i) { const f = a[r][i]; for (let c = 0; c < 8; c++) a[r][c] -= f * a[i][c]; } }
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c*4+r] = a[r][4+c];
    return o;
  }
};

function Renderer(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const hdr = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  gl.getExtension('OES_texture_float_linear');
  const HD = hdr ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
  const LS = hdr ? 1 : 0.25;

  const LIT = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
uniform mat4 uVP, uSh; uniform sampler2DShadow uShadow; uniform sampler2D uLight, uNoise, uDecal; uniform vec3 uEye; uniform float uTime, uDay;
const vec3 L = vec3(-0.46, 0.76, 0.46);
float moonlit(vec3 p){ vec4 s = uSh * vec4(p, 1.0); vec3 q = s.xyz * 0.5 + 0.5; q.z -= 0.0016;
  float t = 1.0 / 2048.0; return 0.25 * (textureLod(uShadow, q + vec3(-t,-t,0), 0.0) + textureLod(uShadow, q + vec3(t,-t,0), 0.0) + textureLod(uShadow, q + vec3(-t,t,0), 0.0) + textureLod(uShadow, q + vec3(t,t,0), 0.0)); }
vec3 lamp(vec3 p){ vec3 l = textureLod(uLight, p.xz / 256.0, 0.0).rgb * ${(1 / LS).toFixed(1)} * exp(-max(p.y, 0.0) * 0.07); return l / (1.0 + max(l.r, max(l.g, l.b)) * 0.22); }
vec3 fog(vec3 c, vec3 p){ float d = distance(p, uEye); float e = smoothstep(104.0, 175.0, length(p.xz - 128.0)); return mix(c, mix(vec3(0.006,0.009,0.017), vec3(0.16,0.19,0.24), uDay), max(smoothstep(120.0, 420.0, d) * 0.9, e)); }
vec3 lit(vec3 a, vec3 n, vec3 p, float sh){
  vec3 amb = mix(vec3(0.040,0.058,0.112), vec3(0.27,0.31,0.40), uDay) * (0.62 + 0.38 * n.y);
  vec3 moon = mix(vec3(0.23,0.33,0.60), vec3(1.02,0.80,0.60), uDay) * max(dot(n, L), 0.0) * sh;
  return a * (amb + moon + lamp(p) * (0.5 + 0.5 * n.y)); }
`;
  function prog(vs, fs, plain) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const o = gl.createShader(t); gl.shaderSource(o, (plain ? '#version 300 es\nprecision highp float;\n' : LIT) + s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) + '\n' + s.slice(0, 200));
      gl.attachShader(p, o);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); }
    return { p, u };
  }

  const VERT = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; layout(location=3) in float aPart;`;
  const P = {};
  P.solid = prog(`${VERT}
layout(location=4) in vec4 iA; layout(location=5) in vec4 iB; out vec3 vN, vW; out vec4 vC; out float vH, vI; uniform float uSwap;
void main(){ vec3 p = aP, n = aN; float yaw = iA.w, sc = 1.0; bool turn = aPart > 0.5;
  if (uSwap > 0.5) { turn = true; sc = iB.w; }
  if (turn) { if (uSwap < 0.5) p.x -= clamp(iB.y, 0.0, 0.3) * 1.2 * step(0.2, abs(p.x)); float c = cos(yaw), s = sin(yaw); p = vec3(p.x*c - p.z*s, p.y, p.x*s + p.z*c); n = vec3(n.x*c - n.z*s, n.y, n.x*s + n.z*c); }
  vW = p * sc + iA.xyz; vN = n; vC = aC; vH = iB.x; vI = uSwap > 0.5 ? 0.0 : iB.z; gl_Position = uVP * vec4(vW, 1.0); }`,
`in vec3 vN, vW; in vec4 vC; in float vH, vI; out vec4 o; uniform vec4 uGhost;
void main(){ vec3 n = normalize(vN); float g = texture(uNoise, vW.xz * 0.11 + vW.y * 0.17).r;
  if (uGhost.a > 0.0) { float f = 0.55 + 0.45 * n.y; o = vec4(uGhost.rgb * f * uGhost.a, uGhost.a * 0.75); return; }
  vec3 a = vC.rgb * (0.72 + 0.5 * g) * mix(0.35, 1.0, smoothstep(0.0, 0.8, vH));
  vec3 c = lit(a, n, vW + n * 0.12, moonlit(vW + n * 0.08));
  c += vC.rgb * vC.a * (1.0 - uDay * 0.75) * (vH > 0.0 ? 1.0 : 0.0);
  c += vec3(0.9, 0.12, 0.05) * max(vI, 0.0) * 0.16;
  o = vec4(fog(c, vW), 1.0); }`);
  P.shadow = prog(`${VERT}
layout(location=4) in vec4 iA; layout(location=5) in vec4 iB; uniform float uSwap; uniform mat4 uSh;
void main(){ vec3 p = aP; float c = cos(iA.w), s = sin(iA.w); if (uSwap > 0.5 || aPart > 0.5) p = vec3(p.x*c - p.z*s, p.y, p.x*s + p.z*c); if (uSwap > 0.5) p *= iB.w; gl_Position = uSh * vec4(p + iA.xyz, 1.0); }`, `void main(){}`, true);
  P.ground = prog(`layout(location=0) in vec2 aP; out vec3 vW; void main(){ vW = vec3(aP.x, 0.0, aP.y); gl_Position = uVP * vec4(vW, 1.0); }`,
`in vec3 vW; out vec4 o; uniform float uGrid;
void main(){ vec2 p = vW.xz; float n1 = texture(uNoise, p * 0.006).r, n2 = texture(uNoise, p * 0.043 + 0.3).r, n3 = texture(uNoise, p * 0.31).r;
  vec3 a = mix(vec3(0.060,0.068,0.052), vec3(0.115,0.112,0.085), n2); a = mix(a, vec3(0.145,0.165,0.195), smoothstep(0.50, 0.78, n1 * 0.75 + n2 * 0.35) * 0.7);
  float rx = abs(p.x - 128.0 - sin((p.y - 128.0) * 0.022) * 15.0), rz = abs(p.y - 128.0 + sin((p.x - 128.0) * 0.019) * 17.0), r = min(rx, rz) + (n3 - 0.5) * 1.2;
  a = mix(a, vec3(0.085,0.084,0.088) * (0.8 + n3 * 0.5), 1.0 - smoothstep(3.6, 4.6, r)); a = mix(a, vec3(0.42,0.36,0.2), (1.0 - smoothstep(0.10, 0.2, min(rx, rz))) * step(0.5, fract((rx < rz ? p.y : p.x) * 0.14)) * 0.6);
  float town = 1.0 - smoothstep(30.0, 62.0, length(p - 128.0) + (n1 - 0.5) * 34.0); a = mix(a, vec3(0.20,0.165,0.125) * (0.65 + n2 * 0.7), town * 0.8 * smoothstep(2.0, 5.0, r + 1.0));
  a *= 0.78 + 0.45 * n3;
  vec2 d = texture(uDecal, p / 256.0).rg; float gore = smoothstep(0.12, 0.7, d.r * (0.55 + n3 * 0.9)), burn = smoothstep(0.1, 0.9, d.g * (0.7 + n2 * 0.6));
  a = mix(a, vec3(0.020,0.018,0.018), burn * 0.88); a = mix(a, vec3(0.020,0.034,0.011), gore * 0.8);
  vec3 c = lit(a, vec3(0,1,0), vW, moonlit(vW + vec3(0,0.05,0))); c += vec3(0.04,0.13,0.015) * smoothstep(0.55, 1.0, gore * n3 * 1.5) * (1.0 - uDay) * 0.12;
  if (uGrid > 0.0) { vec2 g = abs(fract(p * 0.5) - 0.5); float w = fwidth(p.x) * 0.6; float line = smoothstep(0.5 - w, 0.5, max(g.x, g.y)); float inb = 1.0 - smoothstep(76.0, 80.0, length(p - 128.0)); c += vec3(0.35,0.5,0.6) * line * uGrid * inb * mix(0.10, 0.055, 1.0 - uDay); }
  o = vec4(fog(c, vW), 1.0); }`);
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
  P.puff = prog(`layout(location=0) in vec2 aP; layout(location=4) in vec3 iA; layout(location=5) in vec3 iB; uniform vec3 uR, uU; out vec2 vQ; out float vT, vK, vS; out vec3 vL;
void main(){ float k = iB.z, t = iB.y, s = iB.x; if (k < 0.5) s *= 0.55 + t * 0.85; else if (k < 1.5) s *= 0.6 + t * 1.5; else if (k > 3.5 && k < 5.5) s *= 0.6 + t * 1.6; else if (k > 5.5 && k < 6.5) s *= 0.25 + t * 1.5; else s *= 1.0;
  float a = fract(iA.x * 1.7 + iB.x * 9.0) * 6.28 + t * 0.7; vec2 q = vec2(aP.x * cos(a) - aP.y * sin(a), aP.x * sin(a) + aP.y * cos(a)); vec3 w = iA + (uR * q.x + uU * q.y) * s; vQ = aP; vT = t; vK = k; vS = fract(iB.x * 31.0); vL = lamp(iA) + mix(vec3(0.05,0.065,0.11), vec3(0.5), uDay); gl_Position = uVP * vec4(w, 1.0); }`,
`in vec2 vQ; in float vT, vK, vS; in vec3 vL; out vec4 o;
void main(){ float r = length(vQ); if (r > 1.0) discard; float n = texture(uNoise, vQ * 0.21 + vS + vT * 0.12).r; float f = 1.0 - vT;
  if (vK < 0.5 || (vK > 5.5 && vK < 6.5)) { float d = smoothstep(0.92, 0.3, r + (n - 0.5) * 1.7); float h = d * (0.35 + f * 0.75) * (0.55 + n * 0.8); vec3 c = mix(vec3(0.7,0.09,0.01), vec3(3.4,1.35,0.24), smoothstep(0.1, 0.55, h)); c = mix(c, vec3(4.6,3.6,1.9), smoothstep(0.55, 0.95, h)); float a = d * smoothstep(0.0, 0.35, f); o = vec4(c * a * (vK > 1.0 ? 0.55 : 0.95), a * 0.45); }
  else if (vK < 1.5) { float a = smoothstep(1.0, 0.2, r + (n - 0.5) * 0.9) * f * smoothstep(0.0, 0.12, vT) * 0.42; o = vec4(vec3(0.17,0.165,0.17) * vL * 1.5 * a, a); }
  else if (vK < 2.5) { o = vec4(vec3(4.0,1.9,0.5) * f * (1.0 - r), 0.0); }
  else if (vK < 3.5) { float a = smoothstep(1.0, 0.5, r); o = vec4((vec3(0.07,0.19,0.02) * (vL * 0.9 + 0.8)) * a, a); }
  else if (vK < 4.5) { float a = smoothstep(1.0, 0.1, r + (n - 0.5) * 0.8) * f * 0.4; o = vec4(vec3(0.3,0.25,0.2) * vL * a, a); }
  else if (vK < 5.5) { float a = smoothstep(1.0, 0.1, r + (n - 0.5) * 1.1) * f * 0.5; o = vec4(vec3(0.075,0.21,0.03) * a, a * 0.3); }
  else { float a = step(max(abs(vQ.x), abs(vQ.y)), 0.6); if (a < 0.5) discard; o = vec4(vec3(0.16,0.13,0.11) * (vL + 0.1), 1.0); } }`);
  P.line = prog(`layout(location=0) in vec3 aP; layout(location=1) in vec4 aC; layout(location=2) in vec2 aU; out vec4 vC; out vec2 vU; void main(){ vC = aC; vU = aU; gl_Position = uVP * vec4(aP, 1.0); }`,
`in vec4 vC; in vec2 vU; out vec4 o; void main(){ float e = vU.y > 1.5 ? 1.0 : pow(max(1.0 - vU.x * vU.x, 0.0), vU.y > 0.5 ? 1.5 : 1.0); o = vC * e; }`);
  P.ring = prog(`layout(location=0) in vec2 aP; uniform vec4 uAt; out vec2 vQ; void main(){ vQ = aP; gl_Position = uVP * vec4(uAt.x + aP.x * uAt.z, 0.12, uAt.y + aP.y * uAt.z, 1.0); }`,
`in vec2 vQ; out vec4 o; uniform vec4 uCol, uAt; void main(){ float r = length(vQ) * uAt.z; if (r > uAt.z) discard; float w = max(fwidth(r) * 1.6, 0.16); float edge = smoothstep(uAt.z - w * 2.0, uAt.z - w, r); float hatch = step(0.5, fract((vQ.x + vQ.y) * uAt.z * 0.33 + uTime * 0.4)); float a = edge * 0.95 + uAt.w * (0.10 + hatch * 0.13); o = vec4(uCol.rgb * a, a * 0.5) * uCol.a; }`);
  P.light = prog(`layout(location=0) in vec2 aP; layout(location=4) in vec4 iA; layout(location=5) in vec4 iB; out vec2 vQ; out vec4 vB; void main(){ vQ = aP; vB = iB; vec2 p = iA.xy + aP * iA.z; gl_Position = vec4(p / 128.0 - 1.0, 0.0, 1.0); }`,
`in vec2 vQ; in vec4 vB; out vec4 o; void main(){ float r = length(vQ); float f = max(1.0 - r * r, 0.0); f *= f; if (vB.w > -9.0) { float a = atan(vQ.y, vQ.x) - vB.w; a = abs(mod(a + 3.14159, 6.28318) - 3.14159); float beam = smoothstep(0.40, 0.22, a) * smoothstep(0.03, 0.2, r) * smoothstep(1.0, 0.72, r); f = beam * (0.55 + 0.6 * r) + f * f * 0.12; } o = vec4(vB.rgb * f, 1.0); }`, true);
  P.decal = prog(`layout(location=0) in vec2 aP; layout(location=4) in vec4 iA; out vec2 vQ; out float vK; void main(){ vQ = aP; vK = iA.w; gl_Position = vec4((iA.xy + aP * iA.z * 1.25) / 128.0 - 1.0, 0.0, 1.0); }`,
`in vec2 vQ; in float vK; out vec4 o; uniform sampler2D uNoise; void main(){ float n = texture(uNoise, gl_FragCoord.xy * 0.021 + vQ * 0.13).r; float a = smoothstep(1.0, 0.25, length(vQ) + (n - 0.5) * 1.3); o = vK > 0.5 ? vec4(-0.0, a * 0.8, 0.0, 1.0) : vec4(a * 0.34, 0.0, 0.0, 1.0); }`, true);
  const FULL = `layout(location=0) in vec2 aP; out vec2 vU; void main(){ vU = aP * 0.5 + 0.5; gl_Position = vec4(aP, 0.0, 1.0); }`;
  P.down = prog(FULL, `in vec2 vU; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; uniform float uCut; void main(){ vec3 c = vec3(0); for (int i = 0; i < 4; i++) c += texture(uT, vU + vec2(i % 2 == 0 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0) * uPx).rgb; c *= 0.25; if (uCut > 0.0) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uCut, uCut * 2.6, l); c = min(c, vec3(6.0)); } o = vec4(c, 1.0); }`, true);
  P.up = prog(FULL, `in vec2 vU; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; void main(){ vec3 c = texture(uT, vU).rgb * 2.0; for (int i = 0; i < 4; i++) c += texture(uT, vU + vec2(i % 2 == 0 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0) * uPx * 1.5).rgb; o = vec4(c / 6.0, 1.0); }`, true);
  P.post = prog(FULL, `in vec2 vU; out vec4 o; uniform sampler2D uT, uB; uniform float uTime, uRed, uDay; uniform vec2 uAsp; void main(){ vec3 c = texture(uT, vU).rgb + texture(uB, vU).rgb * 0.42; c *= 1.45; c = mix(vec3(dot(c, vec3(0.3,0.59,0.11))), c, 1.08); c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); c = mix(c, c * c * (3.0 - 2.0 * c), 0.6 - uDay * 0.3);
  vec2 q = (vU - 0.5) * 2.0; float v = dot(q * q, vec2(0.5)); c *= 1.0 - 0.42 * v * (1.0 - uDay * 0.6); float e = smoothstep(0.55, 1.05, max(abs(q.x), abs(q.y))); c = mix(c, vec3(0.62,0.03,0.02), e * e * uRed * 0.42); float g = fract(sin(dot(gl_FragCoord.xy + uTime * 61.0, vec2(12.9898, 78.233))) * 43758.5453); o = vec4(c + (g - 0.5) * 0.028, 1.0); }`, true);

  P.fade = prog(FULL, `out vec4 o; void main(){ o = vec4(0.0); }`, true);

  // Buffers and vertex layouts.
  const buf = (d, u = gl.STATIC_DRAW, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, u); return b; };
  const quadB = buf(new Float32Array([-1,-1, 1,-1, -1,1, 1,1]));
  function mesh(data, inst, sizes) {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buf(data);
    [[0,3,0],[1,3,12],[2,4,24],[3,1,40]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 44, o); });
    attach(inst, sizes); return { vao, n: data.length / 11 };
  }
  function attach(inst, sizes, off = 0) { gl.bindBuffer(gl.ARRAY_BUFFER, inst); const st = sizes.reduce((a, b) => a + b, 0) * 4; let o = off; sizes.forEach((n, i) => { gl.enableVertexAttribArray(4 + i); gl.vertexAttribPointer(4 + i, n, gl.FLOAT, false, st, o); gl.vertexAttribDivisor(4 + i, 1); o += n * 4; }); }
  function sprite(inst, sizes) { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, quadB); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); if (inst) attach(inst, sizes); return vao; }
  const dyn = () => gl.createBuffer();
  const I = { b: dyn(), p: dyn(), z: dyn(), c: dyn(), q: dyn(), l: dyn(), d: dyn(), one: dyn() };
  const mB = Models.buildings.map(m => mesh(m, I.b, [4, 4])), mP = Models.props.map(m => mesh(m, I.p, [4, 4]));
  const mOne = Models.buildings.concat([Models.jet]).map(m => mesh(m, I.one, [4, 4]));
  const mZ = [mesh(Models.zombie, I.z, [3, 3]), mesh(Models.far, I.z, [3, 3])], mC = mesh(Models.far, I.c, [3, 3]), mG = mesh(Models.gib, I.c, [3, 3]);
  const vPuff = sprite(I.q, [3, 3]), vLight = sprite(I.l, [4, 4]), vDecal = sprite(I.d, [4]), vQuad = sprite();
  const vGround = gl.createVertexArray(); gl.bindVertexArray(vGround); buf(new Float32Array([-260,-260, 520,-260, -260,520, 520,520])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const vLine = gl.createVertexArray(), lineB = dyn(), LMAX = 5000, line = new Float32Array(LMAX * 6 * 9); let ln = 0;
  gl.bindVertexArray(vLine); gl.bindBuffer(gl.ARRAY_BUFFER, lineB); [[0,3,0],[1,4,12],[2,2,28]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 36, o); });
  const up = (b, d, n) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d.subarray(0, n), gl.STREAM_DRAW); };

  // Textures and targets.
  function tex(w, h, f, data, filter = gl.LINEAR, wrap = gl.CLAMP_TO_EDGE) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, f[0], w, h, 0, f[1], f[2], data || null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
  function target(w, h, f) { const t = tex(w, h, f), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, fb, w, h }; }
  const noise = (() => { // Tiling value noise, four octaves.
    const S = 256, d = new Uint8Array(S * S * 4), g = {}; const rnd = s => { let x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };
    for (const f of [8, 16, 32, 64]) { g[f] = []; for (let i = 0; i < f * f; i++) g[f][i] = rnd(i + f * 991); }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let v = 0, a = .5; for (const f of [8, 16, 32, 64]) { const u = x / S * f, w = y / S * f, i = u | 0, j = w | 0, s = t => t * t * (3 - 2 * t), p = s(u - i), q = s(w - j), G = (m, n) => g[f][(n % f) * f + m % f]; v += a * ((G(i,j)*(1-p) + G(i+1,j)*p)*(1-q) + (G(i,j+1)*(1-p) + G(i+1,j+1)*p)*q); a *= .5; } v = Math.min(1, Math.max(0, (v / .9375 - .5) * 1.7 + .5)); d.fill(v * 255, (y * S + x) * 4, (y * S + x) * 4 + 4); }
    const t = tex(S, S, [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], d, gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT); gl.generateMipmap(gl.TEXTURE_2D); return t; })();
  const light = target(384, 384, HD), decal = target(1024, 1024, [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE]);
  const shT = tex(2048, 2048, [gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT]); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  const shF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shT, 0); gl.drawBuffers([gl.NONE]);
  const uSh = M4.mul(M4.ortho(270, 270, 10, 420), M4.look([128 - 92, 152, 128 + 92], [128, 0, 128]));
  let scene, W = 0, H = 0, bloom = [];
  function size(w, h) {
    if (w === W && h === H) return; W = w; H = h; canvas.width = w; canvas.height = h;
    if (scene) { gl.deleteFramebuffer(scene.ms); gl.deleteRenderbuffer(scene.rc); gl.deleteRenderbuffer(scene.rd); gl.deleteTexture(scene.r.t); gl.deleteFramebuffer(scene.r.fb); bloom.forEach(b => { gl.deleteTexture(b.t); gl.deleteFramebuffer(b.fb); }); }
    const n = Math.min(4, gl.getInternalformatParameter(gl.RENDERBUFFER, HD[0], gl.SAMPLES)[0] || 0), ms = gl.createFramebuffer(), rc = gl.createRenderbuffer(), rd = gl.createRenderbuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.bindRenderbuffer(gl.RENDERBUFFER, rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, HD[0], w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rc);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rd); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rd);
    scene = { ms, rc, rd, r: target(w, h, HD) }; bloom = []; let bw = w, bh = h; for (let i = 0; i < 5; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); bloom.push(target(bw, bh, HD)); }
  }

  let bInst = new Float32Array(1400 * 8), bRuns = [], pInst = new Float32Array(700 * 8), pRuns = [], cam = {};
  // Groups instances by model so each kind is one draw.
  function buildings(d, n) { bRuns = []; let o = 0; for (let k = 0; k < 16; k++) { const from = o; for (let i = 0; i < n; i++) if (d[i*8+2] === k) { const a = o * 8, s = i * 8; bInst[a] = d[s]; bInst[a+1] = 0; bInst[a+2] = d[s+1]; bInst[a+3] = d[s+3]; bInst[a+4] = d[s+4]; bInst[a+5] = d[s+5]; bInst[a+6] = d[s+6]; bInst[a+7] = d[s+7]; o++; } bRuns.push([from, o - from]); } up(I.b, bInst, o * 8); }
  function props(d, n) { pRuns = []; let o = 0; for (let k = 0; k < 4; k++) { const from = o; for (let i = 0; i < n; i++) if (d[i*6+2] === k && (d[i*6+5] || k < 1)) { pInst.set([d[i*6], 0, d[i*6+1], d[i*6+3], 1, 0, 0, k > 1 ? 1 : d[i*6+4]], o * 8); o++; } pRuns.push([from, o - from]); } up(I.p, pInst, o * 8); }
  function runs(ms, rs, b) { rs.forEach(([from, n], k) => { if (!n) return; gl.bindVertexArray(ms[k].vao); attach(b, [4, 4], from * 32); gl.drawArraysInstanced(gl.TRIANGLES, 0, ms[k].n, n); }); }
  function shadows() { gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.viewport(0, 0, 2048, 2048); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(P.shadow.p); gl.uniformMatrix4fv(P.shadow.u.uSh, false, uSh); gl.uniform1f(P.shadow.u.uSwap, 0); runs(mB, bRuns, I.b); gl.uniform1f(P.shadow.u.uSwap, 1); runs(mP, pRuns, I.p); }
  function splats(d, n, fade) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, decal.fb); gl.viewport(0, 0, 1024, 1024); gl.disable(gl.DEPTH_TEST);
    if (fade < 0) { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return; }
    if (fade > 0) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 1024, 1024); gl.enable(gl.BLEND); gl.blendColor(0.96, 0.96, 0.96, 1); gl.blendFunc(gl.ZERO, gl.CONSTANT_COLOR); gl.useProgram(P.fade.p); gl.bindVertexArray(vQuad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); }
    if (!n) return; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.decal.p); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, noise); gl.uniform1i(P.decal.u.uNoise, 1); up(I.d, d, n * 4); gl.bindVertexArray(vDecal); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND);
  }
  function camera(tx, tz, dist, yaw, pitch, asp, shx = 0, shy = 0) {
    const c = Math.cos(pitch), e = [tx + Math.sin(yaw) * c * dist, Math.sin(pitch) * dist, tz + Math.cos(yaw) * c * dist], t = [tx + shx, 0, tz + shy];
    const view = M4.look(e, t), fov = asp < 1 ? 0.92 : 0.66, vp = M4.mul(M4.persp(fov, asp, 2, 700), view), pl = new Float32Array(17);
    [[1,0],[-1,0],[1,1],[-1,1]].forEach(([s, r], i) => { const q = [0,1,2,3].map(c2 => vp[c2*4+3] + s * vp[c2*4+r]), l = Math.hypot(q[0], q[1], q[2]); for (let j = 0; j < 4; j++) pl[i*4+j] = q[j] / l; });
    cam = { e, vp, iv: M4.inv(vp), pl, R: [view[0], view[4], view[8]], U: [view[1], view[5], view[9]], dist, yaw }; return cam;
  }
  function ground(nx, ny) { const f = z => { const m = cam.iv, v = [0,1,2,3].map(r => m[r]*nx + m[4+r]*ny + m[8+r]*z + m[12+r]); return v.map(q => q / v[3]); }, a = f(-1), b = f(1), t = a[1] / (a[1] - b[1] || 1e-6); return t < 0 ? null : [a[0] + (b[0]-a[0])*t, a[2] + (b[2]-a[2])*t]; }
  function project(x, y, z) { const m = cam.vp, w = m[3]*x + m[7]*y + m[11]*z + m[15]; return [(m[0]*x + m[4]*y + m[8]*z + m[12]) / w, (m[1]*x + m[5]*y + m[9]*z + m[13]) / w, w]; }
  // Camera-facing ribbon. style 0 soft, 1 hot core, 2 flat.
  function ribbon(a, b, w0, w1, c0, c1, style = 0) {
    if (ln > LMAX * 6 - 6) return; const e = cam.e, d = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], v = [e[0]-a[0], e[1]-a[1], e[2]-a[2]]; let s = [d[1]*v[2]-d[2]*v[1], d[2]*v[0]-d[0]*v[2], d[0]*v[1]-d[1]*v[0]]; const l = Math.hypot(...s) || 1; s = s.map(q => q / l);
    const put = (p, w, side, c) => { line.set([p[0]+s[0]*w*side, p[1]+s[1]*w*side, p[2]+s[2]*w*side, ...c, side, style], ln); ln += 9; }; const base = ln * 9; ln *= 9;
    put(a, w0, -1, c0); put(a, w0, 1, c0); put(b, w1, 1, c1); put(a, w0, -1, c0); put(b, w1, 1, c1); put(b, w1, -1, c1); ln = (base + 54) / 9;
  }
  function common(p, F) { gl.useProgram(p.p); const u = p.u; u.uVP && gl.uniformMatrix4fv(u.uVP, false, cam.vp); u.uSh && gl.uniformMatrix4fv(u.uSh, false, uSh); u.uEye && gl.uniform3fv(u.uEye, cam.e); u.uTime && gl.uniform1f(u.uTime, F.time); u.uDay && gl.uniform1f(u.uDay, F.day); u.uShadow && gl.uniform1i(u.uShadow, 0); u.uNoise && gl.uniform1i(u.uNoise, 1); u.uLight && gl.uniform1i(u.uLight, 2); u.uDecal && gl.uniform1i(u.uDecal, 3); return u; }
  function one(k, x, y, z, yaw, hp, F, ghost) { const u = common(P.solid, F); gl.uniform1f(u.uSwap, k > 15 ? 1 : 0); gl.uniform4fv(u.uGhost, ghost || [0,0,0,0]); up(I.one, new Float32Array([x, y, z, yaw, hp, 0, 0, 1]), 8); gl.bindVertexArray(mOne[k].vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, mOne[k].n, 1); }

  function frame(F) {
    // World-space light map: every lamp, fire and blast adds into it.
    gl.bindFramebuffer(gl.FRAMEBUFFER, light.fb); gl.viewport(0, 0, 384, 384); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.light.p);
    if (!hdr) for (let i = 0; i < F.lights.length / 8; i++) for (let j = 4; j < 7; j++) F.lights[i*8+j] *= LS; up(I.l, F.lights, F.nLights * 8); gl.bindVertexArray(vLight); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, F.nLights);
    [[gl.TEXTURE0, shT], [gl.TEXTURE1, noise], [gl.TEXTURE2, light.t], [gl.TEXTURE3, decal.t]].forEach(([u, t]) => { gl.activeTexture(u); gl.bindTexture(gl.TEXTURE_2D, t); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.ms); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    let u = common(P.solid, F); gl.uniform4f(u.uGhost, 0, 0, 0, 0); gl.uniform1f(u.uSwap, 0); runs(mB, bRuns, I.b); gl.uniform1f(u.uSwap, 1); runs(mP, pRuns, I.p);
    if (F.jet) one(16, F.jet[0], F.jet[1], F.jet[2], F.jet[3], 1, F);
    if (F.nZ) { common(P.horde, F); up(I.z, F.horde, F.nZ * 6); const m = mZ[cam.dist > 62 || F.nZ > 9000 ? 1 : 0]; gl.bindVertexArray(m.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, F.nZ); }
    if (F.nC) { u = common(P.corpse, F); up(I.c, F.corpses, F.nC * 6); gl.uniform1f(u.uGib, 0); gl.bindVertexArray(mC.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, mC.n, F.nC); gl.uniform1f(u.uGib, 1); gl.bindVertexArray(mG.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, mG.n, F.nC); }
    gl.disable(gl.CULL_FACE); u = common(P.ground, F); gl.uniform1f(u.uGrid, F.grid || 0); gl.bindVertexArray(vGround); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    u = common(P.ring, F); gl.bindVertexArray(vQuad); for (const r of F.rings) { gl.uniform4f(u.uAt, r.x, r.z, r.r, r.fill ? 1 : 0); gl.uniform4fv(u.uCol, r.c); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    for (const g of F.ghosts) one(g.k, g.x, 0, g.z, g.yaw || 0, 1, F, g.c);
    if (F.nQ) { u = common(P.puff, F); gl.uniform3fv(u.uR, cam.R); gl.uniform3fv(u.uU, cam.U); up(I.q, F.puffs, F.nQ * 6); gl.bindVertexArray(vPuff); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, F.nQ); }
    if (ln) { common(P.line, F); up(lineB, line, ln * 9); gl.bindVertexArray(vLine); gl.drawArrays(gl.TRIANGLES, 0, ln); ln = 0; }
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, scene.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.r.fb); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindVertexArray(vQuad); gl.activeTexture(gl.TEXTURE0); let src = scene.r; gl.useProgram(P.down.p); gl.uniform1i(P.down.u.uT, 0);
    bloom.forEach((b, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb); gl.viewport(0, 0, b.w, b.h); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform2f(P.down.u.uPx, .5 / src.w, .5 / src.h); gl.uniform1f(P.down.u.uCut, i ? 0 : (hdr ? .85 : .6)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); src = b; });
    gl.useProgram(P.up.p); gl.uniform1i(P.up.u.uT, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = bloom.length - 1; i > 0; i--) { const d = bloom[i-1], s = bloom[i]; gl.bindFramebuffer(gl.FRAMEBUFFER, d.fb); gl.viewport(0, 0, d.w, d.h); gl.bindTexture(gl.TEXTURE_2D, s.t); gl.uniform2f(P.up.u.uPx, 1 / s.w, 1 / s.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(P.post.p); gl.bindTexture(gl.TEXTURE_2D, scene.r.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, bloom[0].t); gl.uniform1i(P.post.u.uT, 0); gl.uniform1i(P.post.u.uB, 1); gl.uniform1f(P.post.u.uTime, F.time % 10); gl.uniform1f(P.post.u.uRed, F.red); gl.uniform1f(P.post.u.uDay, F.day); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  // Portraits of each building for the build menu, drawn with the same models.
  function icons() {
    const S = 160, list = []; const old = [bRuns, pRuns]; size(S, S);
    for (let k = 1; k < 16; k++) { const wide = [8, 9, 11].includes(k); const r = k === 11 ? 15 : wide ? 7.4 : 11.5; camera(0, 0, r, .7, .5, 1, 0, 0);
      const e = cam.e, vp = M4.mul(M4.persp(.62, 1, .5, 100), M4.look([e[0]+128, e[1] + (k === 11 ? 2.6 : 1), e[2]+128], [128, k === 11 ? 3.3 : wide ? 1.3 : 1.35, 128])); cam.vp = vp; cam.e = [e[0]+128, e[1], e[2]+128]; bRuns = []; pRuns = [];
      frame({ time: 1, day: .85, lights: new Float32Array([128,128,30,0, .4,.36,.3,-10]), nLights: 1, rings: [], ghosts: [], nZ: 0, nC: 0, nQ: 0, red: 0, icon: k });
      const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); drawOne(k); x.drawImage(canvas, 0, 0); list[k] = c; }
    [bRuns, pRuns] = old; W = 0; return list;
  }
  function drawOne(k) { const F = { time: 1, day: .8 }; [[gl.TEXTURE0, shT], [gl.TEXTURE1, noise], [gl.TEXTURE2, light.t], [gl.TEXTURE3, decal.t]].forEach(([u, t]) => { gl.activeTexture(u); gl.bindTexture(gl.TEXTURE_2D, t); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.ms); gl.viewport(0, 0, W, H); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearColor(.028, .032, .03, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); one(k, 128, 0, 128, .45, 1, F); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, scene.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.r.fb); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(P.post.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, scene.r.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, noise); gl.bindTexture(gl.TEXTURE_2D, bloom[4].t); gl.uniform1i(P.post.u.uT, 0); gl.uniform1i(P.post.u.uB, 1); gl.uniform1f(P.post.u.uTime, 0); gl.uniform1f(P.post.u.uRed, 0); gl.uniform1f(P.post.u.uDay, 1); gl.bindVertexArray(vQuad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  return { gl, size, buildings, props, shadows, splats, camera, ground, project, ribbon, frame, icons, get cam() { return cam; } };
}
