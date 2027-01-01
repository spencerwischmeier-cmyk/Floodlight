// What the renderer needs before the first frame: pictures (Art.want) and packed models (Art.need, see tools/geo.py). Fetching starts at once, side by side with the code; the game starts when all of it is here.
// Each picture goes onto the graphics card the moment it arrives and its decoded copy is dropped, so only one is ever in memory; Art.free lets go of the rest. A restored graphics context calls Art.load again first.
const Art = {
  tex: {}, geo: {}, list: [], got: 0, gl: null,
  // f: colour format on the card; exact: no colour management; part: [texture, width, height, y] when several pictures share one.
  want(name, url, f, exact, part) { this.add(this.tex, name, () => this.picture(url).then(im => this.put(im, f, exact, part), () => { console.warn('missing art', url); })); },
  put(im, f, exact, part) {
    const gl = this.context(); if (!gl || gl.isContextLost()) return;
    const t = part && this.tex[part[0]]?.t || gl.createTexture(), T = gl.TEXTURE_2D, c = f === 'RGB8' ? gl.RGB : gl.RGBA; gl.bindTexture(T, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, exact ? gl.NONE : gl.BROWSER_DEFAULT_WEBGL);
    if (part) { if (!this.tex[part[0]]) { gl.texImage2D(T, 0, gl[f], part[1], part[2], 0, c, gl.UNSIGNED_BYTE, null); this.tex[part[0]] = { t, n: 0 }; } gl.texSubImage2D(T, 0, 0, part[3], c, gl.UNSIGNED_BYTE, im); this.tex[part[0]].n++; } else gl.texImage2D(T, 0, gl[f], c, gl.UNSIGNED_BYTE, im);
    const r = { t, w: im.width, h: im.height }; im.close?.(); return r;
  },
  LOOK: { antialias: false, alpha: false, powerPreference: 'high-performance' },
  // i: how many bytes of points a mesh has; without it the file is plain data.
  need(name, i) { const url = `art/${name}.bin`, get = () => fetch(url).then(r => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.arrayBuffer(); }); this.add(this.geo, name, async () => { const b = await get().catch(() => new Promise(r => setTimeout(r, 700)).then(get)), d = await this.unpack(b); return i ? this.mesh(new Uint8Array(d), i) : d; }); },
  add(shelf, name, get) { const j = { shelf, name, get }; this.list.push(j); this.fetch(j); },
  // Work that can be done on a file as soon as it is here, while the others are still on their way.
  then(name, f) { const j = this.list.find(j => j.name === name && j.shelf === this.geo), v = j.shelf[name]; j.and = f; if (v) j.shelf[name] = f(v); },
  fetch(j) { if (!j.on) { j.on = j.get().then(v => { j.shelf[j.name] = j.and ? j.and(v) : v; this.got++; }); j.on.catch(() => { j.on = null; }); } return j.on; },
  load() { return Promise.all(this.list.map(j => this.fetch(j))); },
  free(...names) { for (const j of this.list) if (!names.length || names.includes(j.name)) { delete j.shelf[j.name]; j.on = null; } for (const n of names) delete this.tex[n]; },
  // The browser may take the context away at any moment, even while the game starts. lives counts how often it came back.
  lives: 0, made: null,
  context() {
    if (this.gl) return this.gl; const v = document.querySelector('#view'); this.gl = v.getContext('webgl2', this.LOOK);
    v.addEventListener('webglcontextlost', e => { e.preventDefault(); for (const j of this.list) if (j.shelf === this.tex && j.on) { j.on = null; this.got--; } for (const k in this.tex) delete this.tex[k]; }); // pictures already sent are gone too
    v.addEventListener('webglcontextrestored', () => this.lives++); return this.gl;
  },
  // Builds the renderer and the menu pictures. If the context goes away meanwhile, waits for it to come back and builds again; after a few tries the page reloads, once.
  async build() {
    let low; try { low = JSON.parse(localStorage.getItem('floodlight-graphics')); } catch {} const plain = low === 'high' ? false : low === 'low' ? true : undefined, v = document.querySelector('#view');
    for (let n = 0; n < 6; n++) {
      const life = this.lives; await this.load(); const gl = this.context(); if (!gl) return; if (life !== this.lives) continue;
      if (!gl.isContextLost()) try { const R = Renderer(v, plain), icons = R.icons(); if (!gl.isContextLost() && life === this.lives) { this.made = { R, icons, life }; return; } } catch (e) { if (!gl.isContextLost() && life === this.lives) throw e; }
      for (let t = 0; t < 60 && gl.isContextLost(); t++) await new Promise(r => setTimeout(r, 100));
      if (gl.isContextLost()) break;
    }
    let was = 0; try { was = +sessionStorage.getItem('fl-start') || 0; sessionStorage.setItem('fl-start', was + 1); } catch { was = 1; } if (!was) { location.reload(); return new Promise(() => {}); } throw new Error('the graphics did not come back');
  },
  // Bitmaps are decoded away from the main thread. Some browsers spoil the colours under see-through spots in them (the atlases keep data there), so one pixel is sent through first; if it comes back changed, plain images are used.
  BITMAP: { premultiplyAlpha: 'none', colorSpaceConversion: 'none' },
  async test() {
    try {
      const s = atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mM4kWqkAQAE4AGInhy9GQAAAABJRU5ErkJggg=='), im = await createImageBitmap(new Blob([Uint8Array.from(s, c => c.charCodeAt(0))], { type: 'image/png' }), this.BITMAP), gl = this.context(), { t } = this.put(im, 'RGBA8'), fb = gl.createFramebuffer(), px = new Uint8Array(4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteTexture(t); return px.join() === '200,101,50,40';
    } catch { return false; }
  },
  async picture(url) {
    const plain = () => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    if (await (this.bitmaps ??= this.test())) try { const r = await fetch(url); if (r.ok) return await createImageBitmap(await r.blob(), this.BITMAP); } catch {} return plain();
  },
  async unpack(b) { if (typeof DecompressionStream === 'function') try { return await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(); } catch {} return this.inflate(new Uint8Array(b)).buffer; },
  // Undoes tools/geo.py: columns of steps back into 20-byte points, then the corners.
  mesh(d, size) {
    const n = size / 20, m = (d.length - n * 20) >> 1, out = new ArrayBuffer(size + m * 2), w = new Uint16Array(out), b = new Uint8Array(out); let o = 0;
    const wide = (at, step, n) => { for (let i = 0, v = 0; i < n; i++, at += step) { const u = d[o+i] | d[o+n+i] << 8; w[at] = v = v + (u >> 1 ^ -(u & 1)) & 65535; } o += n * 2; };
    for (const c of [0, 1, 2, 3, 6, 7]) wide(c, 10, n);
    for (const c of [8, 9, 10, 11, 16, 17, 18, 19]) { for (let i = 0, v = 0, at = c; i < n; i++, at += 20) b[at] = v = v + d[o+i] & 255; o += n; }
    wide(size >> 1, 1, m); return out;
  },
  // For browsers from before 2023, which cannot unpack by themselves.
  inflate(s) {
    let p = 0, hold = 0, have = 0, out = new Uint8Array(s.length * 3), n = 0;
    const bits = k => { while (have < k) { hold |= s[p++] << have; have += 8; } const v = hold & (1 << k) - 1; hold >>>= k; have -= k; return v; };
    const tree = l => { const c = new Uint16Array(16), at = new Uint16Array(16), s = new Uint16Array(l.length); for (const k of l) c[k]++; c[0] = 0; for (let i = 1; i < 16; i++) at[i] = at[i-1] + c[i-1]; l.forEach((k, i) => { if (k) s[at[k]++] = i; }); return { c, s }; };
    const read = t => { let code = 0, first = 0, at = 0; for (let k = 1; k < 16; k++) { code |= bits(1); const c = t.c[k]; if (code - c < first) return t.s[at + code - first]; at += c; first = first + c << 1; code <<= 1; } throw new Error('damaged model file'); };
    const room = k => { if (n + k > out.length) { const a = new Uint8Array(Math.max(out.length * 2, n + k)); a.set(out); out = a; } };
    const LB = [], LE = [], DB = [], DE = []; for (let i = 0, b = 3; i < 28; i++) { LB.push(b); LE.push(i < 8 ? 0 : (i >> 2) - 1); b += 1 << LE[i]; } LB.push(258); LE.push(0); for (let i = 0, b = 1; i < 30; i++) { DB.push(b); DE.push(i < 4 ? 0 : (i >> 1) - 1); b += 1 << DE[i]; }
    for (let last = 0; !last;) { last = bits(1); const type = bits(2); if (type === 3) throw new Error('damaged model file');
      if (!type) { hold = have = 0; const k = s[p] | s[p+1] << 8; p += 4; room(k); out.set(s.subarray(p, p + k), n); n += k; p += k; continue; }
      let L, D; if (type === 1) { L = tree([...Array(288).keys()].map(i => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)); D = tree(Array(30).fill(5)); }
      else { const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, l = Array(19).fill(0); for (let i = 0; i < nc; i++) l[[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15][i]] = bits(3); const C = tree(l), a = []; while (a.length < nl + nd) { const q = read(C); if (q < 16) a.push(q); else { const v = q === 16 ? a[a.length-1] : 0; for (let r = q === 16 ? 3 + bits(2) : q === 17 ? 3 + bits(3) : 11 + bits(7); r--;) a.push(v); } } L = tree(a.slice(0, nl)); D = tree(a.slice(nl)); }
      for (;;) { const q = read(L); if (q === 256) break; room(258); if (q < 256) out[n++] = q; else { const k = LB[q-257] + bits(LE[q-257]), e = read(D), f = DB[e] + bits(DE[e]); for (let i = 0; i < k; i++, n++) out[n] = out[n-f]; } } }
    return out.slice(0, n);
  },
  // The rest of the code is asked for now and run in order once the art is here.
  start(...files) {
    for (const f of files) { const l = document.createElement('link'); l.rel = 'preload'; l.as = 'script'; l.href = f; document.head.append(l); }
    this.build().then(() => files.reduce((p, f) => p.then(() => new Promise(r => { const s = document.createElement('script'); s.src = f; s.onload = r; document.body.append(s); })), Promise.resolve()).then(() => { if (this.gl && this.lives !== this.made?.life && !this.gl.isContextLost()) document.querySelector('#view').dispatchEvent(new Event('webglcontextrestored')); try { sessionStorage.removeItem('fl-start'); } catch {} }), e => { console.error(e); Boot.stop('Part of the game did not arrive. Check your connection, then try again.'); });
  }
};
