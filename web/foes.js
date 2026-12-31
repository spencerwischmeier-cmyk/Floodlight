// The special dead on the page: which of them come tonight, and a word of advice the first time each is seen in a run.
const FOE = { 2: ['Brutes', '<path d="M9 6.500a3 3 0 016 0M4 20v-6c0-3 3-5 8-5s8 2 8 5v6M8 20v-5M16 20v-5"/>'], 3: ['Bloaters', '<circle cx="12" cy="13" r="7.500"/><path d="M9 11h.01M15 11h.01M9.500 16h5"/>'],
  4: ['Spitters', '<path d="M12 3c3.500 4.500 5.500 7.300 5.500 10.500a5.500 5.500 0 01-11 0C6.500 10.300 8.500 7.500 12 3zM9.500 14a2.500 2.500 0 002.500 2.500"/>'], 5: ['Climbers', '<path d="M3 20h7v-9h11M6 13V4M2.500 7.500L6 4l3.500 3.500M15 15h.01M19 18h.01"/>'],
  6: ['Screamers', '<path d="M4 9v6h3l5 4V5L7 9zM15.500 9.500a3.500 3.500 0 010 5M18 7a7 7 0 010 10"/>'], 7: ['Armoured', '<path d="M12 3l7.500 3v6c0 4.500-3 7.500-7.500 9-4.500-1.500-7.500-4.500-7.500-9V6z"/>'] };
const FOE_TIP = { 4: 'Spitters hit guns from behind the horde. Mortars and the rail cannon reach them.', 5: 'Climbers go over walls. Razor wire keeps them off. Put a gun behind the wall.', 6: 'Screamers make the horde furious. Kill them first, with a strike.', 7: 'Armoured dead shrug off bullets. Mortars, mines and the rail cannon get through.' };
const foeRow = document.createElement('div'); foeRow.id = 'tonight'; foeRow.className = 'panel tag'; foeRow.hidden = true; $('#notes').prepend(foeRow);
// `foeSaid`: kinds already explained, one bit each. A siege throws all of them in at once, so there only what this player has never met is explained.
let foeSaid = 0, foeWait = 0, foeF = null; const foeMet = () => store.get('foes') || 0, foeNew = d => { let m = 0; for (let k = 2; k < 8; k++) if (S[84] >> k & 1 && FOE_FIRST[k] === d) m |= 1 << k; return m; }, FOE_FIRST = { 2: 4, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7 };
MORE.begin.push((mode, resumed) => { foeF = null; foeWait = 0; foeSaid = mode === 1 ? foeMet() : 0; if (resumed) for (const k in FOE_TIP) if (FOE_FIRST[k] < S[8]) foeSaid |= 1 << k; });
MORE.over.push(F => { foeF = F; });
MORE.hud.push(() => {
  const by = !S[9] && !S[16] && !ended, mix = S[84] & 252; hHide(foeRow, !by || !mix || (tidy() && time > infoTill && (S[10] > 14 || BOSS[S[83]]))); { const home = vw >= 1360 && vh > 620 ? $('#st') : $('#notes'); if (foeRow.parentNode !== home) home.prepend(foeRow); }
  if (!foeRow.hidden) { const now = foeNew(S[8]); hHtml(foeRow, `<span>Tonight</span>${[2, 3, 4, 5, 6, 7].filter(k => mix >> k & 1).map(k => `<i class="${now >> k & 1 ? 'new' : ''}" title="${FOE[k][0]}">${hSvg(FOE[k][1])}${now >> k & 1 ? FOE[k][0] : ''}</i>`).join('')}`); }
  const seen = foeF ? foeF.kinds & 240 & ~foeSaid : 0; if (!seen || time < foeWait || !$('#card').hidden || ended) return;
  for (let k = 4; k < 8; k++) if (seen >> k & 1) { foeSaid |= 1 << k; store.set('foes', foeMet() | 1 << k); foeWait = time + 9; toast(FOE_TIP[k], false, 7); break; }
});
// Climbers getting in are easy to miss from high up, so the page says where, now and then.
let overT = -99; MORE.begin.push(() => { overT = -99; }); MORE.event.push((t, x, z) => { if (t !== 25 || S[16] || time - overT < 24 || time < foeWait || (S[84] & 32 && !(foeSaid & 32)) || !$('#card').hidden) return; overT = time; toast(`Climbers over the ${SIDES[side(Math.atan2(z - 128, x - 128))].toLowerCase()} wall`, true); });
// The card at nightfall names the kinds that come for the first time.
MORE.event.push(t => { if (t !== 15 || S[16]) return; const now = foeNew(S[8]), list = [2, 3, 4, 5, 6, 7].filter(k => now >> k & 1); if (list.length) setTimeout(() => { const p = $('#card.dusk p'); if (p) p.insertAdjacentHTML('beforeend', list.map(k => `<span class="chip">${hSvg(FOE[k][1])}${FOE[k][0]}</span>`).join('')); }, 0); });
