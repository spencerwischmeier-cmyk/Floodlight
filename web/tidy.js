// The quiet fight screen for phones: two buttons, Strikes and Build, stand where the strike keys and the build tabs were, and each opens its own tray.
const acts = document.createElement('div'); acts.id = 'acts';
acts.innerHTML = `<button id="aStrike" class="steel rim">${hSvg(STRIKES[0][2])}${hSvg(hP('M6 6l12 12M18 6L6 18'), 'x')}<span></span><em></em></button><button id="aBuild" class="steel rim">${hSvg(hP(TABI[1]))}${hSvg(hP('M6 6l12 12M18 6L6 18'), 'x')}<span></span></button>`;
$('#right').append(acts);
const readyN = () => { let n = 0; for (let i = 0; i < STRIKES.length; i++) if (sOpen(i) && sCool(i) <= 0 && S[0] >= sCost(i)) n++; return n; };
$('#aStrike').onclick = () => { Sound.play('tap'); const open = !tray; if (dockOpen) dock(false); tray = open; tidyHud(); };
$('#aBuild').onclick = () => { Sound.play('tap'); dock(!dockOpen); tidyHud(); };
// By day a touch on the strip tells who comes tonight and from where.
$('#state').addEventListener('click', e => { if (!tidy() || S[9] || S[16] || e.target.closest('button')) return; Sound.play('tap'); const open = !(time < infoTill); infoTill = open ? time + 9 : 0; if (S[83]) bossInfo(open, 9); hudBox = []; });
let tidyWas = null, tidySum = '';
function tidyHud() {
  const on = tidy(), h = $('#hud'), foes = S[9] || S[16] || S[11] > 0;
  if (on !== tidyWas) { tidyWas = on; document.body.classList.toggle('tidy', on); on ? $('#right').insertBefore($('#strikes'), $('#dock')) : $('#left').append($('#strikes')); dock(roomy() && !S[9]); tidySum = ''; }
  if (!on) return; if (!foes) tray = false;
  const open = pad ? strike >= 0 : tray, n = readyN(), a = $('#aStrike'), b = $('#aBuild');
  hCls(h, 'tray', open); hCls(h, 'lean', (S[9] || S[16]) && !dockOpen && build < 0); hHide(a, !foes || !sOpen(0)); hCls(a, 'on', open); hCls(b, 'on', dockOpen); hCls(a, 'none', !n);
  hTxt(a.children[2], open ? 'Close' : 'Strikes'); hTxt(a.lastElementChild, open ? '' : String(n)); hTxt(b.children[2], dockOpen ? 'Close' : 'Build');
  const sum = `${open}${dockOpen}${foes}${h.className}`; if (sum !== tidySum) { tidySum = sum; hudBox = []; toastTop(); }
}
MORE.begin.push(() => { tray = false; infoTill = 0; hqHit = -99; });
MORE.hud.push(tidyHud);
