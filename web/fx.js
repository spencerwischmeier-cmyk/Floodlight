// Ground, light map, particles, beams, rings, stains and the final grade.
function Effects(C) {
  const { gl, hdr, LS, P, VERT, prog, buf, mesh, attach, sprite, dyn, up, tex, target, common, noise, light, decal, shT, shF, uSh, view } = C;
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

  const I = { q: dyn(), l: dyn(), d: dyn() };
  const vPuff = sprite(I.q, [3, 3]), vLight = sprite(I.l, [4, 4]), vDecal = sprite(I.d, [4]), vQuad = sprite();
  const vGround = gl.createVertexArray(); gl.bindVertexArray(vGround); buf(new Float32Array([-260,-260, 520,-260, -260,520, 520,520])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const vLine = gl.createVertexArray(), lineB = dyn(), LMAX = 5000, line = new Float32Array(LMAX * 6 * 9); let ln = 0;
  gl.bindVertexArray(vLine); gl.bindBuffer(gl.ARRAY_BUFFER, lineB); [[0,3,0],[1,4,12],[2,2,28]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 36, o); });
  // Camera-facing ribbon. style 0 soft, 1 hot core, 2 flat.
  function ribbon(a, b, w0, w1, c0, c1, style = 0) {
    if (ln > LMAX * 6 - 6) return; const e = view.cam.e, d = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], v = [e[0]-a[0], e[1]-a[1], e[2]-a[2]]; let s = [d[1]*v[2]-d[2]*v[1], d[2]*v[0]-d[0]*v[2], d[0]*v[1]-d[1]*v[0]]; const l = Math.hypot(...s) || 1; s = s.map(q => q / l);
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
    const u = common(P.ground, F); gl.uniform1f(u.uGrid, F.grid || 0); gl.bindVertexArray(vGround); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  // Everything see-through, after the ground.
  function over(F, one) {
    let u = common(P.ring, F); gl.bindVertexArray(vQuad); for (const r of F.rings) { gl.uniform4f(u.uAt, r.x, r.z, r.r, r.fill ? 1 : 0); gl.uniform4fv(u.uCol, r.c); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    for (const g of F.ghosts) one(g.k, g.x, 0, g.z, g.yaw || 0, 1, F, g.c);
    if (F.nQ) { u = common(P.puff, F); gl.uniform3fv(u.uR, view.cam.R); gl.uniform3fv(u.uU, view.cam.U); up(I.q, F.puffs, F.nQ * 6); gl.bindVertexArray(vPuff); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, F.nQ); }
    if (ln) { common(P.line, F); up(lineB, line, ln * 9); gl.bindVertexArray(vLine); gl.drawArrays(gl.TRIANGLES, 0, ln); ln = 0; }
  }
  // Bloom, tone and lens.
  function grade(F, scene, bloom, W, H) {
    gl.bindVertexArray(vQuad); gl.activeTexture(gl.TEXTURE0); let src = scene.r; gl.useProgram(P.down.p); gl.uniform1i(P.down.u.uT, 0);
    bloom.forEach((b, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb); gl.viewport(0, 0, b.w, b.h); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform2f(P.down.u.uPx, .5 / src.w, .5 / src.h); gl.uniform1f(P.down.u.uCut, i ? 0 : (hdr ? .85 : .6)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); src = b; });
    gl.useProgram(P.up.p); gl.uniform1i(P.up.u.uT, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = bloom.length - 1; i > 0; i--) { const d = bloom[i-1], s = bloom[i]; gl.bindFramebuffer(gl.FRAMEBUFFER, d.fb); gl.viewport(0, 0, d.w, d.h); gl.bindTexture(gl.TEXTURE_2D, s.t); gl.uniform2f(P.up.u.uPx, 1 / s.w, 1 / s.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(P.post.p); gl.bindTexture(gl.TEXTURE_2D, scene.r.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, bloom[0].t); gl.uniform1i(P.post.u.uT, 0); gl.uniform1i(P.post.u.uB, 1); gl.uniform1f(P.post.u.uTime, F.time % 10); gl.uniform1f(P.post.u.uRed, F.red); gl.uniform1f(P.post.u.uDay, F.day); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  return { splats, ribbon, lightmap, ground, over, grade, quad: vQuad };
}
