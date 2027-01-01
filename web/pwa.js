// Install button, offline copy and safe updates. Does nothing where the page is embedded in another one.
{
const embedded = self !== top, home = document.documentElement.classList.contains('home'), menu = document.querySelector('#menu');
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let prompt = null, fresh = null, swapped = false;

function button() {
  menu.querySelector('.slim')?.remove(); if (embedded || home || !(prompt || ios)) return;
  const b = document.createElement('button'); b.className = 'slim util'; b.innerHTML = `${svg(ICO.down)}Install`; b.setAttribute('aria-label', 'Install the app'); (menu.querySelector('.utils') || menu).append(b);
  b.onclick = async e => { e.stopPropagation(); Sound.play('tap');
    if (prompt) { const p = prompt; prompt = null; p.prompt(); const r = await p.userChoice.catch(() => null); if (r?.outcome !== 'accepted') prompt = p; button(); return; }
    __game.sheet('Install Floodlight', 'In Safari, tap the Share button (look under the ••• menu if you do not see it), then Add to Home Screen. It opens full screen and plays without a connection. Saves made in Safari stay in Safari.', [['Got it', () => __game.closeSheet(), 1]]); };
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; if (!__game.playing) button(); });
addEventListener('appinstalled', () => { prompt = null; button(); __game.toast('Installed. Open Floodlight from your Home Screen.'); });
addEventListener('floodlight:title', () => { button(); update(); });
button();

// A new version waits until you are back at the title, so it never interrupts a night.
function update() { if (fresh && !__game.playing) { fresh.postMessage('go'); fresh = null; } }
if (!embedded && 'serviceWorker' in navigator && location.protocol !== 'file:') (f => document.readyState === 'complete' ? f() : addEventListener('load', f))(async () => { // the page may have loaded long before this file
  try {
    const had = !!navigator.serviceWorker.controller, reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
    const watch = w => { if (!w) return; const on = () => { if (w.state !== 'installed') return; if (navigator.serviceWorker.controller) { fresh = w; if (__game.playing) __game.toast('An update is ready. It loads when you return to the menu.', false, 4); update(); } else { __game.toast('Saved. You can play without a connection now.', false, 4); navigator.storage?.persist?.().catch(() => {}); } }; w.addEventListener('statechange', on); on(); };
    watch(reg.waiting); watch(reg.installing); reg.addEventListener('updatefound', () => watch(reg.installing));
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !swapped && !__game.playing) { swapped = true; location.reload(); } });
    addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  } catch (e) { console.warn('offline copy unavailable', e); }
});
}
