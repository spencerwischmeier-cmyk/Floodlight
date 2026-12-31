// Pictures the renderer needs before the first frame. world.js, horde.js and fx.js ask with Art.want; the game starts once all have arrived.
const Art = {
  img: {}, list: [],
  want(name, url) { this.list.push([name, url]); },
  bytes(b64) { const s = atob(b64), d = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) d[i] = s.charCodeAt(i); return d.buffer; },
  load() { return Promise.all(this.list.map(([n, u]) => new Promise(done => { const i = new Image(); i.onload = () => { this.img[n] = i; done(); }; i.onerror = () => { console.warn('missing art', u); done(); }; i.src = u; }))); },
  start(...files) { this.load().then(() => files.reduce((p, f) => p.then(() => new Promise(r => { const s = document.createElement('script'); s.src = f; s.onload = r; document.body.append(s); })), Promise.resolve())); }
};
