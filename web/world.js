// Buildings, walls and props: models, instancing, moon shadows.
function World(C) {
  const { gl, hdr, LS, P, VERT, prog, buf, mesh, attach, sprite, dyn, up, tex, target, common, noise, light, decal, shT, shF, uSh, view } = C;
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
  const I = { b: dyn(), p: dyn(), one: dyn() };
  const mB = Models.buildings.map(m => mesh(m, I.b, [4, 4])), mP = Models.props.map(m => mesh(m, I.p, [4, 4]));
  const mOne = Models.buildings.concat([Models.jet]).map(m => mesh(m, I.one, [4, 4]));
  let bInst = new Float32Array(1400 * 8), bRuns = [], pInst = new Float32Array(700 * 8), pRuns = [];
  // Groups instances by model so each kind is one draw.
  function buildings(d, n) { bRuns = []; let o = 0; for (let k = 0; k < 16; k++) { const from = o; for (let i = 0; i < n; i++) if (d[i*8+2] === k) { const a = o * 8, s = i * 8; bInst[a] = d[s]; bInst[a+1] = 0; bInst[a+2] = d[s+1]; bInst[a+3] = d[s+3]; bInst[a+4] = d[s+4]; bInst[a+5] = d[s+5]; bInst[a+6] = d[s+6]; bInst[a+7] = d[s+7]; o++; } bRuns.push([from, o - from]); } up(I.b, bInst, o * 8); }
  function props(d, n) { pRuns = []; let o = 0; for (let k = 0; k < 4; k++) { const from = o; for (let i = 0; i < n; i++) if (d[i*6+2] === k && (d[i*6+5] || k < 1)) { pInst.set([d[i*6], 0, d[i*6+1], d[i*6+3], 1, 0, 0, k > 1 ? 1 : d[i*6+4]], o * 8); o++; } pRuns.push([from, o - from]); } up(I.p, pInst, o * 8); }
  function runs(ms, rs, b) { rs.forEach(([from, n], k) => { if (!n) return; gl.bindVertexArray(ms[k].vao); attach(b, [4, 4], from * 32); gl.drawArraysInstanced(gl.TRIANGLES, 0, ms[k].n, n); }); }
  function shadows() { gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.viewport(0, 0, 2048, 2048); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(P.shadow.p); gl.uniformMatrix4fv(P.shadow.u.uSh, false, uSh); gl.uniform1f(P.shadow.u.uSwap, 0); runs(mB, bRuns, I.b); gl.uniform1f(P.shadow.u.uSwap, 1); runs(mP, pRuns, I.p); }
  function one(k, x, y, z, yaw, hp, F, ghost) { const u = common(P.solid, F); gl.uniform1f(u.uSwap, k > 15 ? 1 : 0); gl.uniform4fv(u.uGhost, ghost || [0,0,0,0]); up(I.one, new Float32Array([x, y, z, yaw, hp, 0, 0, 1]), 8); gl.bindVertexArray(mOne[k].vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, mOne[k].n, 1); }
  // Everything solid, before the ground.
  function draw(F) {
    const u = common(P.solid, F); gl.uniform4f(u.uGhost, 0, 0, 0, 0); gl.uniform1f(u.uSwap, 0); runs(mB, bRuns, I.b); gl.uniform1f(u.uSwap, 1); runs(mP, pRuns, I.p);
    if (F.jet) one(16, F.jet[0], F.jet[1], F.jet[2], F.jet[3], 1, F);
  }
  return { buildings, props, shadows, one, draw };
}
