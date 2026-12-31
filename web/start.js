// Everything is defined: draw the first panels, open the title and let the frames run.
drawItems(); title(); requestAnimationFrame(loop);
window.__game = { weather: v => Weather.force(v), get lite() { return R.lite; }, get gfx() { return gfx; }, graphics, set day(v) { day = v; },  get playing() { return playing; }, toast, sheet, closeSheet() { $('#pause').hidden = true; focusFirst('#menu'); }, cam, step: n => X.fl_step(H, n), get S() { return S; }, get things() { return bd; }, play, cmd, title, choose, aimAt, get scale() { return scale; }, set scale(v) { scale = v; }, put };
