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

function Renderer(canvas, plain) {
  const gl = canvas.getContext('webgl2', Art.LOOK);
  if (!gl) return null;
  const wide = gl.getExtension('EXT_color_buffer_float'), hdr = !!(wide || gl.getExtension('EXT_color_buffer_half_float'));
  gl.getExtension('OES_texture_float_linear');
  const HD = hdr ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
  // The picture itself needs no alpha: the packed float format is half as heavy to draw, blend, resolve and read. Portraits (icons) still ask for alpha.
  const SLIM = wide && gl.getInternalformatParameter(gl.RENDERBUFFER, gl.R11F_G11F_B10F, gl.SAMPLES)?.[0] >= 4 ? [gl.R11F_G11F_B10F, gl.RGB, gl.UNSIGNED_INT_10F_11F_11F_REV] : HD; let pix = SLIM;
  const LS = hdr ? 1 : 0.25, lite = plain ?? (matchMedia('(pointer:coarse)').matches || /[?&]lite\b/.test(location.search)); // Phones get shaders with fewer texture reads.

  const LIT = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
uniform mat4 uVP, uSh; uniform sampler2DShadow uShadow; uniform sampler2D uLight, uNoise, uDecal; uniform vec3 uEye; uniform float uTime, uDay;
uniform vec3 uL, uSun, uTop, uLow, uAir; uniform vec4 uWx; // Set by weather.js. uL: towards the sun or moon. uWx: wet, lying snow, ground fog, haze.
#define L uL
// Slow cloud shadows break up open ground (on phones only the ground itself asks for them).
float cloud(vec3 p){ return mix(0.40, 1.0, smoothstep(0.36, 0.56, textureLod(uNoise, p.xz * 0.0034 + uTime * vec2(0.0062, 0.0026), 0.0).r)); }
float moonlit(vec3 p){ vec4 s = uSh * vec4(p, 1.0); vec3 q = s.xyz * 0.5 + 0.5; q.z -= 0.0016;
  ${lite ? 'return textureLod(uShadow, q, 0.0); }' : `float t = 1.0 / 2048.0; return cloud(p) * 0.25 * (textureLod(uShadow, q + vec3(-t,-t,0), 0.0) + textureLod(uShadow, q + vec3(t,-t,0), 0.0) + textureLod(uShadow, q + vec3(-t,t,0), 0.0) + textureLod(uShadow, q + vec3(t,t,0), 0.0)); }`}
vec3 lampAt = vec3(0.0); // The last look at the lamps, so that the mist need not look again.
vec3 lamp(vec3 p){ vec3 l = textureLod(uLight, p.xz / 256.0, 0.0).rgb * ${(1 / LS).toFixed(1)} * exp(-max(p.y, 0.0) * 0.07); lampAt = l / (1.0 + max(l.r, max(l.g, l.b)) * 0.34); return lampAt; }
// The lamps stand in the base, so what is outside takes their light on the side that faces it.
float facing(vec3 n, vec3 p){ vec2 q = 128.0 - p.xz; float r = length(q) + 0.1; return max(0.5 + 0.5 * n.y + dot(n.xz, q) / r * 0.55 * smoothstep(16.0, 48.0, r), 0.10); }
vec3 sky(vec3 n){ return mix(uLow, uTop, 0.5 + 0.5 * n.y); }
vec3 moonc(){ return uSun; }
// How much of a thing the air has swallowed. It counts from the middle of the picture outwards, so near and far part at every zoom.
float thick(float d, float far){ return max(1.0 - exp(-max(d - 30.0, 0.0) * uWx.w - clamp(d / max(uEye.y, 6.0) - 1.25, 0.0, 1.2) * min(uWx.w * 260.0, 0.6)), max(smoothstep(120.0, 420.0, d) * 0.8, smoothstep(100.0, 172.0, far))); }
// The haze glows on the side where the moon or sun stands.
vec3 airc(vec3 p){ vec2 q = p.xz - uEye.xz; float s = 0.5 + 0.5 * dot(q, L.xz) / (length(q) * length(L.xz) + 1e-3); return uAir + uSun * (s * s * s * mix(0.050, 0.045, uDay)); }
// Haze with distance, dark (or pale) beyond the map's edge, and a low layer of fog that drifts, thins out in town and takes the colour of the lamps.
vec3 fog(vec3 c, vec3 p){ float d = distance(p, uEye), far = length(p.xz - 128.0);
  if (uWx.z > ${lite ? '0.2' : '0.03'}) { float k = uWx.z * exp(-max(p.y - 0.2, 0.0) * 0.85) * smoothstep(14.0, 84.0, far) * mix(0.42, 1.0, smoothstep(22.0, 90.0, d)) * (0.18 + 1.25 * smoothstep(0.26, 0.76, textureLod(uNoise, p.xz * 0.0085 + uTime * vec2(0.0042, 0.0017), 0.0).r)); vec3 lf = ${lite ? 'lampAt' : 'lamp(p)'}; float dn = smoothstep(0.72, 0.9, uWx.z); k *= 1.0 - 0.62 * dn * smoothstep(0.03, 0.55, lf.g); c = mix(c, uAir * 1.7 + uTop * 0.35 + uSun * 0.05 + lf * (0.055 + 0.10 * dn), min(k, 0.80 + 0.12 * dn)); } // In thick fog the lamps burn clear cones.
  return mix(c, airc(p), thick(d, far)); }
// Rain darkens things and puts a sheen on what faces up; snow settles there.
// Moon and sun also catch the edges of what stands between them and the eye.
vec3 lit(vec3 a, vec3 n, vec3 p, float sh){ vec3 l = lamp(p), v = normalize(uEye - p); float e = 1.0 - max(dot(n, v), 0.0); vec3 g = uSun * (e * e * e * sh * max(dot(n, L) + 0.35, 0.0) * mix(0.42, 0.10, uDay));
  if (uWx.x > 0.02) { float w = uWx.x * smoothstep(0.35, 0.95, n.y); a *= 1.0 - 0.30 * uWx.x; float f = 0.10 + 0.6 * e * e * e * e; g += w * f * (uTop * 1.6 + l * 0.35 + uSun * sh * 0.25); }
  if (uWx.y > 0.02) a = mix(a, max(a, vec3(0.36,0.39,0.44)), smoothstep(0.50, 0.88, n.y) * uWx.y * 0.85);
  return a * (sky(n) + uSun * max(dot(n, L), 0.0) * sh + l * facing(n, p)) + g; }
`;
  const made = [];
  function prog(vs, fs, plain) {
    const p = gl.createProgram(), pair = [];
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const o = gl.createShader(t); gl.shaderSource(o, (plain ? '#version 300 es\nprecision highp float;\n' : LIT) + s); gl.compileShader(o);
      gl.attachShader(p, o); pair.push([o, s]);
    }
    gl.linkProgram(p);
    // Asking how it went makes the browser wait for the compiler, so that is left to the first use (or the end of the setup): meanwhile the driver works on all of them side by side.
    const me = { p, get u() {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { for (const [o, s] of pair) if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) + '\n' + s.slice(0, 200)); throw new Error(gl.getProgramInfoLog(p)); }
      const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); }
      for (const [o] of pair) gl.deleteShader(o); Object.defineProperty(me, 'u', { value: u }); return u; } };
    made.push(me); return me;
  }

  const VERT = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; layout(location=3) in float aPart;`;
  const P = {};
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
  // The same with the corners cut off (an eight-sided strip): a round puff covers a sixth less of the screen.
  const octB = buf(new Float32Array([-.41422,-1, .41422,-1, -1,-.41422, 1,-.41422, -1,.41422, 1,.41422, -.41422,1, .41422,1]));
  function round(inst, sizes) { const vao = sprite(inst, sizes); gl.bindBuffer(gl.ARRAY_BUFFER, octB); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return vao; }
  const dyn = () => gl.createBuffer();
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
  const uSh = new Float32Array(16), wx = Weather.now, sunAt = [0, 0, 0]; let sunT = -9; // The matrix array stays the same object: every part keeps a reference to it.
  const turn = () => { const d = wx.dir; for (let i = 0; i < 3; i++) sunAt[i] = d[i]; uSh.set(M4.mul(M4.ortho(270, 270, 10, 420), M4.look([128 + d[0] * 200, d[1] * 200, 128 + d[2] * 200], [128, 0, 128]))); }; turn();
  const view = { cam: {}, w: 1, h: 1, detail: lite ? 1 : 0 }; // detail: 0 fine horde, 1 plain, 2 plainest
  const FINER = .9; let scene, W = 0, H = 0, bloom = [];
  // The world is drawn at w x h and sharpened up to the canvas, ow x oh, which stays as fine as the screen allows.
  // On a screen of three dots a point the last pass fills every dot, from a world drawn a little smaller: crisper, and fewer of the dear pixels.
  function size(w, h, ow = w, oh = h) {
    if (lite && w === ow && pix === SLIM && devicePixelRatio > 2.5 && w > innerWidth * 1.9) { const k = Math.min(devicePixelRatio, 2.5) / 2; ow = Math.round(ow * k); oh = Math.round(oh * k); w = Math.round(w * FINER); h = Math.round(h * FINER); }
    if (canvas.width !== ow || canvas.height !== oh) { canvas.width = ow; canvas.height = oh; }
    if (w === W && h === H) return; W = view.w = w; H = view.h = h;
    if (scene) { gl.deleteFramebuffer(scene.ms); gl.deleteRenderbuffer(scene.rc); gl.deleteRenderbuffer(scene.rd); gl.deleteTexture(scene.r.t); gl.deleteFramebuffer(scene.r.fb); bloom.forEach(b => { gl.deleteTexture(b.t); gl.deleteFramebuffer(b.fb); }); }
    const n = Math.min(4, gl.getInternalformatParameter(gl.RENDERBUFFER, pix[0], gl.SAMPLES)[0] || 0), ms = gl.createFramebuffer(), rc = gl.createRenderbuffer(), rd = gl.createRenderbuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.bindRenderbuffer(gl.RENDERBUFFER, rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, pix[0], w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rc);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rd); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rd);
    scene = { ms, rc, rd, r: target(w, h, pix) }; bloom = []; let bw = w >> 1, bh = h >> 1; for (let i = 0; i < 4; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); bloom.push(target(bw, bh, pix)); }
  }

  function camera(tx, tz, dist, yaw, pitch, asp, shx = 0, shy = 0) {
    const c = Math.cos(pitch), e = [tx + Math.sin(yaw) * c * dist, Math.sin(pitch) * dist, tz + Math.cos(yaw) * c * dist], t = [tx + shx, 0, tz + shy];
    const V = M4.look(e, t), fov = asp < 1 ? 0.92 : 0.66, vp = M4.mul(M4.persp(fov, asp, 2, 700), V), pl = new Float32Array(17);
    [[1,0],[-1,0],[1,1],[-1,1]].forEach(([s, r], i) => { const q = [0,1,2,3].map(c2 => vp[c2*4+3] + s * vp[c2*4+r]), l = Math.hypot(q[0], q[1], q[2]); for (let j = 0; j < 4; j++) pl[i*4+j] = q[j] / l; });
    const cam = view.cam = { e, vp, iv: M4.inv(vp), pl, R: [V[0], V[4], V[8]], U: [V[1], V[5], V[9]], dist, yaw }; return cam;
  }
  function ground(nx, ny) { const f = z => { const m = view.cam.iv, v = [0,1,2,3].map(r => m[r]*nx + m[4+r]*ny + m[8+r]*z + m[12+r]); return v.map(q => q / v[3]); }, a = f(-1), b = f(1), t = a[1] / (a[1] - b[1] || 1e-6); return t < 0 ? null : [a[0] + (b[0]-a[0])*t, a[2] + (b[2]-a[2])*t]; }
  function project(x, y, z) { const m = view.cam.vp, w = m[3]*x + m[7]*y + m[11]*z + m[15]; return [(m[0]*x + m[4]*y + m[8]*z + m[12]) / w, (m[1]*x + m[5]*y + m[9]*z + m[13]) / w, w]; }
  function common(p, F) { gl.useProgram(p.p); const u = p.u; u.uVP && gl.uniformMatrix4fv(u.uVP, false, view.cam.vp); u.uSh && gl.uniformMatrix4fv(u.uSh, false, uSh); u.uEye && gl.uniform3fv(u.uEye, view.cam.e); u.uTime && gl.uniform1f(u.uTime, F.time); u.uL && gl.uniform3fv(u.uL, sunAt); u.uSun && gl.uniform3fv(u.uSun, wx.sun); u.uTop && gl.uniform3fv(u.uTop, wx.top); u.uLow && gl.uniform3fv(u.uLow, wx.low); u.uAir && gl.uniform3fv(u.uAir, wx.air); u.uWx && gl.uniform4f(u.uWx, wx.soaked || 0, wx.lying || 0, wx.mist, wx.haze); u.uDay && gl.uniform1f(u.uDay, F.day); u.uShadow && gl.uniform1i(u.uShadow, 0); u.uNoise && gl.uniform1i(u.uNoise, 1); u.uLight && gl.uniform1i(u.uLight, 2); u.uDecal && gl.uniform1i(u.uDecal, 3); return u; }

  const binds = () => [[gl.TEXTURE0, shT], [gl.TEXTURE1, noise], [gl.TEXTURE2, light.t], [gl.TEXTURE3, decal.t]].forEach(([u, t]) => { gl.activeTexture(u); gl.bindTexture(gl.TEXTURE_2D, t); });
  const C = { gl, hdr, lite, LS, P, VERT, prog, buf, mesh, attach, sprite, round, dyn, up, tex, target, common, noise, light, decal, shT, shF, uSh, view, wx };
  const use = (F, ...n) => { const p = F(C); Art.free(...n); return p; }; // each part lets go of its art before the next one unpacks its own
  const world = use(World, 'world', 'worldN', 'arms', 'armsN'), horde = use(Horde, 'horde', 'titans', 'horde-mid'), scenery = use(Scenery, 'scenery', 'more', 'woods'), crew = use(Crew, 'crew'), fx = use(Effects, 'fx', 'ground'), parts = [world, horde, scenery, crew, fx], tell = (f, ...a) => { for (const p of parts) try { p[f]?.(...a); } catch (e) { console.error(f, e); } }; // Decoration that fails must not end the game.
  for (const m of made) m.u;

  let stale = true, shadeT = -9; // The shadow map costs as much as a frame: when walls fall one after another it is redrawn three times a second at most.
  let bad = 0; const safe = (p, f, F) => { if (bad < 60) try { p[f](F); } catch (e) { if (!bad++) console.error(f, e); gl.bindVertexArray(null); } };
  function frame(F) {
    Weather.tick(F); const d = wx.dir, dot = d[0] * sunAt[0] + d[1] * sunAt[1] + d[2] * sunAt[2]; if (dot < .99996 && (F.time - sunT > (lite ? .6 : .3) || F.time < sunT || dot < .98)) { sunT = F.time; turn(); stale = true; shadeT = -9; } if (stale && (F.time - shadeT > .35 || F.time < shadeT)) { stale = false; shadeT = F.time; tell('shadows'); } // A moving sun means a new shadow map, a few times a second at most.
    fx.lightmap(F); binds(); safe(horde, 'before', F);
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.ms); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    world.draw(F); safe(scenery, 'draw', F); horde.draw(F); safe(crew, 'draw', F);
    gl.disable(gl.CULL_FACE); fx.ground(F); horde.shade(F); safe(crew, 'shade', F);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); safe(scenery, 'over', F); fx.over(F, world.one);
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]); // Nobody reads the depth or the four samples again: a phone must not write them out to memory.
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, scene.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.r.fb); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]);
    fx.grade(F, scene, bloom, W, H, canvas.width, canvas.height);
  }
  // Portraits of each building for the build menu: the same models under a studio light, cut out of their background.
  function icons() {
    const S = 288, list = [], old = { sun: wx.sun, top: wx.top, low: wx.low, soaked: wx.soaked, lying: wx.lying, mist: wx.mist, haze: wx.haze }, at = [...sunAt]; pix = HD; W = 0; size(S, S); wx.sun = [2.9,2.5,2.0]; wx.top = [.46,.56,.78]; wx.low = [.26,.22,.19]; wx.soaked = wx.lying = wx.mist = wx.haze = 0; sunAt[0] = .30; sunAt[1] = .72; sunAt[2] = .62;
    const pic = target(S, S, [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE]), px = new Uint8Array(S * S * 4), cut = P.cut || (P.cut = prog(`layout(location=0) in vec2 aP; out vec2 vU; void main(){ vU = aP * vec2(0.5, -0.5) + 0.5; gl_Position = vec4(aP, 0.0, 1.0); }`, `in vec2 vU; out vec4 o; uniform sampler2D uT; void main(){ vec4 t = texture(uT, vU); vec3 c = t.rgb / max(t.a, 0.02) * 0.95; c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(l), c, 1.12); o = vec4(mix(c, c * c * (3.0 - 2.0 * c), 0.35), t.a); }`, true));
    fx.lightmap({ lights: new Float32Array(8), nLights: 0 }); gl.disable(gl.BLEND);
    for (let k = 1; k < 27; k++) { const [r, ty] = { 20: [14.5, 3.9], 21: [7.8, 1.5], 22: [9.6, 2.2], 23: [9.4, 2.1], 24: [8.0, 1.3], 25: [8.8, 1.6], 26: [11.6, 3.0], 16: [2.6, .2], 17: [4.9, .55], 18: [8.2, 1.7], 19: [9.0, 1.9], 1: [7.9, .9], 8: [6.9, 1.2], 9: [7.8, 1.5], 10: [7.4, .9], 11: [17.5, 3.6], 12: [7.3, 1.1], 13: [7.1, .7], 14: [9.4, 2.2], 15: [8.4, 1.6] }[k] || [8.8, 1.5], y = .72, h = .52, c = Math.cos(h), e = [128 + Math.sin(y) * c * r, ty + Math.sin(h) * r, 128 + Math.cos(y) * c * r]; camera(0, 0, r, .7, .5, 1);
      view.cam.vp = M4.mul(M4.persp(.56, 1, .5, 100), M4.look(e, [128, ty, 128])); view.cam.e = e; const F = { time: 1, day: 1 }; binds();
      gl.bindFramebuffer(gl.FRAMEBUFFER, scene.ms); gl.viewport(0, 0, S, S); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); world.one(k, 128, 0, 128, k === 16 || k === 17 ? .2 : k > 9 && k !== 11 ? 1.15 : .45, 1, F); gl.disable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, scene.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.r.fb); gl.blitFramebuffer(0, 0, S, S, 0, 0, S, S, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, pic.fb); gl.useProgram(cut.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, scene.r.t); gl.uniform1i(cut.u.uT, 0); gl.bindVertexArray(fx.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.readPixels(0, 0, S, S, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const v = document.createElement('canvas'); v.width = v.height = S; v.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px), S, S), 0, 0); list[k] = v; }
    gl.clearColor(0, 0, 0, 1); gl.deleteTexture(pic.t); gl.deleteFramebuffer(pic.fb); Object.assign(wx, old); for (let i = 0; i < 3; i++) sunAt[i] = at[i]; pix = SLIM; W = 0; return list;
  }
  return { gl, size, buildings: (d, n, lv) => tell('buildings', d, n, lv), props: (d, n) => tell('props', d, n), shadows: () => { stale = true; }, event: (t, x, z, v) => tell('event', t, x, z, v), reset: () => { Weather.reset(); sunT = -9; tell('reset'); }, glow: fx.glow, lite, splats: fx.splats, camera, ground, project, ribbon: fx.ribbon, topmost: fx.topmost, burst: fx.burst, frame, icons, get cam() { return view.cam; }, get detail() { return view.detail; }, set detail(v) { view.detail = v; } };
}
