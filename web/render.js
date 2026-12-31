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
  const LS = hdr ? 1 : 0.25, lite = matchMedia('(pointer:coarse)').matches || /[?&]lite\b/.test(location.search); // Phones get shaders with fewer texture reads.

  const LIT = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
uniform mat4 uVP, uSh; uniform sampler2DShadow uShadow; uniform sampler2D uLight, uNoise, uDecal; uniform vec3 uEye; uniform float uTime, uDay;
const vec3 L = vec3(-0.555, 0.62, 0.555);
float moonlit(vec3 p){ vec4 s = uSh * vec4(p, 1.0); vec3 q = s.xyz * 0.5 + 0.5; q.z -= 0.0016;
  ${lite ? 'return textureLod(uShadow, q, 0.0); }' : `float t = 1.0 / 2048.0; return 0.25 * (textureLod(uShadow, q + vec3(-t,-t,0), 0.0) + textureLod(uShadow, q + vec3(t,-t,0), 0.0) + textureLod(uShadow, q + vec3(-t,t,0), 0.0) + textureLod(uShadow, q + vec3(t,t,0), 0.0)); }`}
vec3 lamp(vec3 p){ vec3 l = textureLod(uLight, p.xz / 256.0, 0.0).rgb * ${(1 / LS).toFixed(1)} * exp(-max(p.y, 0.0) * 0.07); return l / (1.0 + max(l.r, max(l.g, l.b)) * 0.34); }
vec3 fog(vec3 c, vec3 p){ float d = distance(p, uEye); float e = smoothstep(100.0, 172.0, length(p.xz - 128.0)); return mix(c, mix(vec3(0.0055,0.0085,0.0145), vec3(0.27,0.255,0.25), uDay), max(smoothstep(120.0, 420.0, d) * 0.9, e)); }
vec3 sky(vec3 n){ return mix(mix(vec3(0.031,0.036,0.048), vec3(0.048,0.068,0.113), 0.5 + 0.5 * n.y), mix(vec3(0.17,0.14,0.11), vec3(0.25,0.31,0.42), 0.5 + 0.5 * n.y), uDay); }
vec3 moonc(){ return mix(vec3(0.295,0.405,0.62), vec3(1.62,1.17,0.76), uDay); }
vec3 lit(vec3 a, vec3 n, vec3 p, float sh){ return a * (sky(n) + moonc() * max(dot(n, L), 0.0) * sh + lamp(p) * (0.5 + 0.5 * n.y)); }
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
  const uSh = M4.mul(M4.ortho(270, 270, 10, 420), M4.look([128 - 111, 124, 128 + 111], [128, 0, 128]));
  const view = { cam: {} };
  let scene, W = 0, H = 0, bloom = [];
  function size(w, h) {
    if (w === W && h === H) return; W = w; H = h; canvas.width = w; canvas.height = h;
    if (scene) { gl.deleteFramebuffer(scene.ms); gl.deleteRenderbuffer(scene.rc); gl.deleteRenderbuffer(scene.rd); gl.deleteTexture(scene.r.t); gl.deleteFramebuffer(scene.r.fb); bloom.forEach(b => { gl.deleteTexture(b.t); gl.deleteFramebuffer(b.fb); }); }
    const n = Math.min(4, gl.getInternalformatParameter(gl.RENDERBUFFER, HD[0], gl.SAMPLES)[0] || 0), ms = gl.createFramebuffer(), rc = gl.createRenderbuffer(), rd = gl.createRenderbuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.bindRenderbuffer(gl.RENDERBUFFER, rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, HD[0], w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rc);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rd); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rd);
    scene = { ms, rc, rd, r: target(w, h, HD) }; bloom = []; let bw = w, bh = h; for (let i = 0; i < 5; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); bloom.push(target(bw, bh, HD)); }
  }

  function camera(tx, tz, dist, yaw, pitch, asp, shx = 0, shy = 0) {
    const c = Math.cos(pitch), e = [tx + Math.sin(yaw) * c * dist, Math.sin(pitch) * dist, tz + Math.cos(yaw) * c * dist], t = [tx + shx, 0, tz + shy];
    const V = M4.look(e, t), fov = asp < 1 ? 0.92 : 0.66, vp = M4.mul(M4.persp(fov, asp, 2, 700), V), pl = new Float32Array(17);
    [[1,0],[-1,0],[1,1],[-1,1]].forEach(([s, r], i) => { const q = [0,1,2,3].map(c2 => vp[c2*4+3] + s * vp[c2*4+r]), l = Math.hypot(q[0], q[1], q[2]); for (let j = 0; j < 4; j++) pl[i*4+j] = q[j] / l; });
    const cam = view.cam = { e, vp, iv: M4.inv(vp), pl, R: [V[0], V[4], V[8]], U: [V[1], V[5], V[9]], dist, yaw }; return cam;
  }
  function ground(nx, ny) { const f = z => { const m = view.cam.iv, v = [0,1,2,3].map(r => m[r]*nx + m[4+r]*ny + m[8+r]*z + m[12+r]); return v.map(q => q / v[3]); }, a = f(-1), b = f(1), t = a[1] / (a[1] - b[1] || 1e-6); return t < 0 ? null : [a[0] + (b[0]-a[0])*t, a[2] + (b[2]-a[2])*t]; }
  function project(x, y, z) { const m = view.cam.vp, w = m[3]*x + m[7]*y + m[11]*z + m[15]; return [(m[0]*x + m[4]*y + m[8]*z + m[12]) / w, (m[1]*x + m[5]*y + m[9]*z + m[13]) / w, w]; }
  function common(p, F) { gl.useProgram(p.p); const u = p.u; u.uVP && gl.uniformMatrix4fv(u.uVP, false, view.cam.vp); u.uSh && gl.uniformMatrix4fv(u.uSh, false, uSh); u.uEye && gl.uniform3fv(u.uEye, view.cam.e); u.uTime && gl.uniform1f(u.uTime, F.time); u.uDay && gl.uniform1f(u.uDay, F.day); u.uShadow && gl.uniform1i(u.uShadow, 0); u.uNoise && gl.uniform1i(u.uNoise, 1); u.uLight && gl.uniform1i(u.uLight, 2); u.uDecal && gl.uniform1i(u.uDecal, 3); return u; }

  const binds = () => [[gl.TEXTURE0, shT], [gl.TEXTURE1, noise], [gl.TEXTURE2, light.t], [gl.TEXTURE3, decal.t]].forEach(([u, t]) => { gl.activeTexture(u); gl.bindTexture(gl.TEXTURE_2D, t); });
  const C = { gl, hdr, lite, LS, P, VERT, prog, buf, mesh, attach, sprite, dyn, up, tex, target, common, noise, light, decal, shT, shF, uSh, view };
  const keep = typeof ART_WORLD === 'object' && ART_WORLD.d; // World drops its text once it is on the GPU; a restored context needs it again.
  const world = World(C), horde = Horde(C), scenery = Scenery(C), crew = Crew(C), fx = Effects(C), parts = [world, horde, scenery, crew, fx], tell = (f, ...a) => { for (const p of parts) p[f]?.(...a); }; if (keep) ART_WORLD.d = keep;

  function frame(F) {
    fx.lightmap(F); binds();
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.ms); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    world.draw(F); scenery.draw(F); horde.draw(F); crew.draw(F);
    gl.disable(gl.CULL_FACE); fx.ground(F); horde.shade(F); crew.shade(F);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); scenery.over(F); fx.over(F, world.one);
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, scene.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.r.fb); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    fx.grade(F, scene, bloom, W, H);
  }
  // Portraits of each building for the build menu, drawn with the same models.
  function icons() {
    const S = 160, list = []; size(S, S); fx.lightmap({ lights: new Float32Array([128,128,30,0, .4,.36,.3,-10]), nLights: 1 }); gl.disable(gl.BLEND);
    for (let k = 1; k < 16; k++) { const [r, ty] = { 8: [7.8, 1.3], 9: [9.5, 1.6], 11: [17, 3.9], 14: [14, 2.5] }[k] || [11.5, 1.35]; camera(0, 0, r, .7, .5, 1, 0, 0);
      const cam = view.cam, e = cam.e, vp = M4.mul(M4.persp(.62, 1, .5, 100), M4.look([e[0]+128, e[1] + (k === 11 ? 2.6 : 1), e[2]+128], [128, ty, 128])); cam.vp = vp; cam.e = [e[0]+128, e[1], e[2]+128];
      const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); drawOne(k); x.drawImage(canvas, 0, 0); list[k] = c; }
    W = 0; return list;
  }
  function drawOne(k) { const F = { time: 1, day: .8 }; binds();
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.ms); gl.viewport(0, 0, W, H); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearColor(.028, .032, .03, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); world.one(k, 128, 0, 128, .45, 1, F); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, scene.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.r.fb); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(P.post.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, scene.r.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, bloom[4].t); gl.uniform1i(P.post.u.uT, 0); gl.uniform1i(P.post.u.uB, 1); gl.uniform1f(P.post.u.uTime, 0); gl.uniform1f(P.post.u.uRed, 0); gl.uniform1f(P.post.u.uDay, 1); gl.bindVertexArray(fx.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  return { gl, size, buildings: (d, n) => tell('buildings', d, n), props: (d, n) => tell('props', d, n), shadows: () => tell('shadows'), event: (t, x, z, v) => tell('event', t, x, z, v), reset: () => tell('reset'), lite, splats: fx.splats, camera, ground, project, ribbon: fx.ribbon, frame, icons, get cam() { return view.cam; } };
}
