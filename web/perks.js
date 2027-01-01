// Perks: three on offer at dawn, one to keep, and the ones already kept.
// By number, as in perks.blood: name, what it does, and the catch if there is one. 24 and up have to be earned first (unlocks.js).
const PERK = [
  ['Heavy rounds', 'All guns hit 20% harder.'], ['Faster feeds', 'All guns fire 12% faster.'], ['Long sights', 'All guns reach 10% farther.'], ['Armour plate', 'Walls get 40% tougher, everything else 15%.'], ['Supply lines', '30% more supplies and scrap.'], ['Direct line', 'Strikes hit 20% harder and come back 15% sooner.'],
  ['Burning ground', 'Flamethrowers and rockets leave the ground burning.', 'Flames reach 10% less far.'],
  ['Long arcs', 'Tesla coils jump twice as far and hit almost twice as many.', 'Coils use double the power.'],
  ['Through and through', 'Gun nest rounds fly on through whoever stands behind.', 'Gun nests fire 12% slower.'],
  ['Bursting rail', 'Rail shots set off three blasts along their line.', 'Rail cannons fire 15% slower.'],
  ['Twin shells', 'Mortar pits fire two shells at a time.', 'Shells land twice as wide, and pits fire 15% slower.'],
  ['Spiked walls', 'Walls wound everything that claws at them.', 'Walls have 10% less health.'],
  ['Live wire', 'Razor wire shocks and stops whoever steps in it.', 'Takes 1 power for every 5 pieces.'],
  ['Night masons', 'At dawn, repair bays put back fallen walls near them and mend all razor wire, for free.', 'Repair bays mend 40% slower.'],
  ['Overcharge', 'Generators and fuel plants make 50% more power.', 'They explode far bigger when they fall.'],
  ['Trophy hunters', 'Brutes, armoured dead and bosses leave scrap behind.', 'Every night is 10% bigger.'],
  ['Nothing to lose', 'Guns fire faster the more damaged they are, up to 80%.', 'Guns have 25% less health.'],
  ['Burning light', 'Floodlights set fire to whoever they shine on within 24 m.', 'Floodlights use double the power.'],
  ['Roof gun', 'The command post gets a gun of its own that covers 40 m all round.', 'It takes 4 crew.'],
  ['Kill clock', 'Every 200 kills take a second off the wait for every strike.', 'Strikes take 50% longer to come back.'],
  ['Watch rotation', 'Every gun with a crew of two or more needs one less.', 'All guns fire 10% slower.'],
  ['Day shift', 'Supplies and scrap come in three times as fast by day.', 'Nothing comes in at night.'],
  ['Killing light', 'Bodies in floodlight take 60% more damage instead of 30%.', 'In the dark they take 15% less.'],
  ['Hop mines', 'Two mines in three are still good after they go off.', 'Each blast is 25% weaker.'],
  ['Second chance', 'When the command post falls, it gets back up once at half health, and a blast clears the ground around it.', 'Works once.'],
  ['Burning strikes', 'Every strike leaves the ground burning for 9 seconds.', 'Strikes take 20% longer to come back.'],
  ['Backs to the wall', 'All guns fire 60% faster while the command post is under 70% health.', 'The command post has 15% less health.'],
  ['Spare current', 'Every 10 power left over makes all guns fire 10% faster, up to 30%.', 'When power runs short, powered guns stop.'],
  ['Rigged to blow', 'Everything you lose explodes among the horde.', 'Selling pays nothing back.'],
  ['Shatter', 'Cold bodies burst into ice when they die and cut those around them.', 'Until then they take 15% less damage.'],
  ['Wildfire', 'Burning bodies set their neighbours alight.', 'They run 12% faster while they burn.'],
  ['Big game', 'Guns, traps and strikes hit brutes, armoured dead and bosses 60% harder.', 'They hit everything else 10% weaker.'],
  ['Savings', 'At dawn you get 15% more of the supplies you still have, up to 250.', 'Depots make 10% less.'],
  ['Last stand', 'Walls under a third of their health take 60% less damage.', 'Repair bays mend walls 30% slower.'],
  ['Chain reaction', 'One kill in 25 by a gun goes off like a grenade.', 'All guns hit 8% weaker.'],
  ['Inner ring', 'Guns within 24 m of the command post hit 35% harder.', 'Guns farther than 40 m away hit 15% weaker.'],
  ['Quick builders', 'Buildings and gun levels cost 20% less by day.', 'They cost 30% more at night.'],
];
const UPI = [
  '<path d="M8 21V9c0-3 2-5 4-6 2 1 4 3 4 6v12zM8 16h8M8 19h8"/>', '<path d="M5 7h3v10H5zM10.500 7h3v10h-3zM16 7h3v10h-3zM3 20.500h18M3 4h13M13 1.500L16 4l-3 2.500"/>', '<path d="M12 19a7 7 0 100-14 7 7 0 000 14zM12 2v6M12 16v6M2 12h6M16 12h6"/>', '<path d="M4 5h16v14H4zM4 12h16M12 5v7M8 12v7M16 12v7"/>', '<path d="M2 7h11v9H2zM13 10h4.500L21 13v3h-8M6 19.500a2 2 0 100-4 2 2 0 000 4zM17 19.500a2 2 0 100-4 2 2 0 000 4z"/>', '<path d="M8 10a4 4 0 118 0M5 10a7 7 0 1114 0M12 10v5M9 21v-4a3 3 0 016 0v4z"/>',
  '<path d="M3 21h18M12 17.500c-3 0-4.500-2-4.500-4.200 0-2.600 2.600-3.800 2.900-7.800 2.700 1.400 3.500 3.300 3.300 5.300.8-.4 1.200-1.200 1.300-2 1.100 1.200 1.500 2.700 1.500 4.300 0 2.500-1.600 4.400-4.500 4.400zM3.500 17.500L5 15M20.500 17.500L19 15"/>',
  '<circle cx="4" cy="17" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="20" cy="17" r="2"/><path d="M5 14.800l2.500-2-.8-1.800 3.600-3.200M13.700 7.800l2.500 2.400-.6 2 3.400 2.600M8 20h8"/>',
  '<circle cx="8.500" cy="12" r="3.300"/><circle cx="16" cy="12" r="3.300"/><path d="M1.500 12h3M19.500 12H23M20.500 9.500L23 12l-2.500 2.500M7 12h3M14.500 12h3"/>',
  '<path d="M2 18L22 8M7 11.500V8M4.500 12.500L2.800 10M9.700 10.500l1.800-2.300M16 15v4M13 16l-1.800 2.600M18.800 13.600l2.200 2"/>',
  '<path d="M4.500 20V10c0-2.500 1-4.500 2.700-6 1.700 1.500 2.800 3.500 2.800 6v10zM14 20V10c0-2.500 1-4.500 2.700-6 1.700 1.500 2.800 3.500 2.800 6v10zM4.500 16H10M14 16h5.500"/>',
  '<path d="M10.500 4H20v16h-9.500zM10.500 12H20M15.500 4v8M13.500 12v8M10.500 5.500L3.500 8l7 2.500M10.500 13.500l-7 2.500 7 2.500"/>',
  '<path d="M2 18c1.500-5 3.500-5 5 0s3.500 4 5 0 3.500-5 5 0 3.500 4 5 0M13.500 2L9.500 8h4l-1.500 5"/>',
  '<path d="M3 13h18v8H3zM3 17h18M9 13v4M15 13v4M12 17v4M12 10V3M9 5.500L12 3l3 2.500"/>',
  '<path d="M13 5.500l-5 7h4l-1 6 5-7.500h-4zM4 4l2 2M20 4l-2 2M4 20l2-2M20 20l-2-2M2 12h2.500M19.500 12H22"/>',
  '<path d="M6 16c-1.700-1.100-2.700-3.100-2.700-5.200a6.700 6.700 0 0113.400 0c0 2.100-1 4.100-2.700 5.200v3.500H6zM8 11.500h.01M12 11.500h.01M19 14.500v7M15.500 18h7"/>',
  '<path d="M3 13h12v5H3zM15 14.500h6v2h-6M7.500 13l2 2-2 3M6.500 9.500c-1.700-1.600 1.700-3 0-5M12 9.500c-1.700-1.600 1.700-3 0-5"/>',
  '<path d="M3.500 4h9v7h-9zM8 11v10M5 21h6M12.500 5.500L20 4M12.500 9.500l5.500 1.700M18 21c-1.800 0-2.800-1.100-2.800-2.500 0-1.500 1.500-2.300 1.700-4 2.200 1 3.900 2.200 3.900 4 0 1.400-1 2.500-2.800 2.500z"/>',
  '<path d="M4 21.500v-7.500l8-4 8 4v7.500zM9.500 21.500v-4h5v4M12 10V6.500M7.500 6.500H13M13 4.500h8v3.500h-8z"/>',
  '<path d="M12 21.500a8 8 0 100-16 8 8 0 000 16zM12 9.500v4l3 2M9.500 2h5M12 2v3.500M19 5.500l1.500 1.500"/>',
  '<path d="M12 12a3 3 0 100-6 3 3 0 000 6zM7 18.500c0-3.500 2.500-4.500 5-4.500s5 1 5 4.500M3 14.500A9.500 9.500 0 015.500 5M3 5.500l2.700-.8.700 2.700M21 9.500a9.500 9.500 0 01-2.500 9.500M21 18.500l-2.700.8-.7-2.700"/>',
  '<circle cx="12" cy="8" r="3.300"/><path d="M12 1.500V3M5 8h1.500M17.500 8H19M7 3l1 1M17 3l-1 1M4 14.500h16V21H4zM9.500 14.500V21M14.500 14.500V21"/>',
  '<path d="M12 4L4.500 20.500h15zM9.500 4L12 1.500 14.500 4zM9 15h6M12 12v6"/>',
  '<path d="M4.500 20.500h7M6 20.500v-2.500h4v2.500M3 14c1-4.500 3-6.500 5-6.500s4.200 2 4.800 6.500M14 20.500c.3-3.500 1.200-5 2.500-5s2.200 1.500 2.500 5M21 20.500h1.500M8 4.500v-2M4.800 5.500L3.500 4M11.200 5.500L12.500 4"/>',
  '<path d="M12 2.500l7.500 2.800v6c0 5-3.200 7.800-7.500 10-4.300-2.200-7.500-5-7.500-10v-6zM8.800 13a3.300 3.300 0 101-3.800M9.300 6.800l.3 2.700 2.600-.4"/>',
  '<path d="M15.500 1.500l4 4-6 6-4.500.500.5-4.500zM18.500 1.500l1.500 1.500M2.500 21.500c0-2.500 1.700-3.500 2.200-6 1.600 1 2.200 2.200 2.400 3.400.9-1 1.400-2.400 1.400-4.400 2.200 1.200 3.300 3.200 3.500 4.800.7-.6 1.100-1.500 1.200-2.600 1.600 1.200 2.300 2.900 2.300 4.800zM19 21.500h2.500"/>',
  '<path d="M18.500 2.500h3v19h-3zM14.500 6.500a2.500 2.500 0 11-5 0 2.500 2.500 0 015 0zM15 21.500V12H3M3 10v4M10.500 21.500V16"/>',
  '<path d="M2.500 7h16v10h-16zM18.500 10H22v4h-3.500M6 12h4M8 10v4M14.500 9.500v5"/>',
  '<path d="M3.500 10h4v11.500h-4zM7.500 10h4v11.500h-4zM11.500 10h4v11.500h-4zM3.500 15h12M9.500 10c0-4 2.500-5.500 6-5M18.500 4.500l3-.500M18 2.500l1.500-1.500M18 7l2 1.500"/>',
  '<path d="M12 2v6M12 16v6M3.300 7l5.200 3M15.500 14l5.200 3M20.700 7l-5.200 3M8.500 14l-5.200 3M12 8.500l3.500 3.500-3.500 3.500L8.500 12zM9.700 3l2.300 2 2.300-2M9.700 21l2.300-2 2.300 2"/>',
  '<path d="M6.500 21C4.300 21 3 19.600 3 17.800c0-2.100 2-3 2.300-5.800 2.700 1.300 4.700 3.200 4.700 5.800 0 1.800-1.300 3.200-3.500 3.200zM17.500 21c-2.200 0-3.500-1.400-3.500-3.200 0-2.100 2-3 2.300-5.800 2.700 1.300 4.700 3.200 4.700 5.800 0 1.800-1.300 3.200-3.500 3.200zM6.500 8c2.500-3.500 7-4.500 10.500-1.500M17.500 2.500v4.300h-4"/>',
  '<circle cx="12" cy="12" r="7.500"/><path d="M12 1.500V6M12 18v4.500M1.500 12H6M18 12h4.500M9 10l1.800 1.200M15 10l-1.800 1.200M9.500 15c1.500-1 3.500-1 5 0"/>',
  '<path d="M3 9.500c0-1.700 2.700-3 6-3s6 1.300 6 3-2.700 3-6 3-6-1.300-6-3zM3 9.500v4c0 1.700 2.700 3 6 3s6-1.300 6-3v-4M3 13.500v4c0 1.700 2.700 3 6 3s6-1.300 6-3v-4M19 20V8M16 11l3-3 3 3"/>',
  '<path d="M2.500 9h19v11h-19zM2.500 14.500h6M15 14.500h6.500M8 9v5.500M16 14.500V20M12.500 9l-2 3.500 3 2-2.500 5.500M12 2v4M5.500 3.500L7.500 6M18.500 3.500L16.500 6"/>',
  '<circle cx="5" cy="18" r="2.500"/><circle cx="12" cy="11.500" r="2.500"/><path d="M6.800 16.300l3.400-3.200M13.800 9.800l2.200-2M19 1.500v3M19 8.500v3M14.500 6.500h2M21.500 6.500h1.500M15.800 3.300l1.500 1.500M22.200 3.300l-1.500 1.500M20.700 8.200l1.500 1.500"/>',
  '<circle cx="12" cy="12" r="9.500" stroke-dasharray="3 2.500"/><circle cx="12" cy="12" r="5.500"/><path d="M10 14v-3l2-1.500 2 1.500v3zM12 6.500v-4M6.500 12h-4M17.500 12h4M12 17.500v4"/>',
  '<path d="M3 6.500l4-4 5 4-1.500 1.700L20 19l-2 2L8 9.700 6.500 11zM14.500 8a5 5 0 116.500 6.500M18 5.500v3l2 1"/>',
];
// The family of every perk: it gives the card its colour, its frame and the shape behind its picture. Order of the rack: FAMS.
const FAMS = { guns: 'Guns', fire: 'Fire and strikes', volt: 'Power', base: 'Walls and crew', loot: 'Supplies', dare: 'Last stand' };
const FAM = 'guns guns guns base loot fire fire volt guns guns guns base volt base volt loot dare fire base fire base loot volt fire dare fire dare volt dare volt fire guns loot base fire guns base'.split(' ');
// The one line on a card: the number (or none), what it is, and a small second line where it is needed. PERK keeps the full sentences.
const GAIN = [['+20%', 'damage from all guns'], ['+12%', 'fire rate for all guns'], ['+10%', 'range for all guns'], ['+40%', 'wall health', 'Everything else gets 15%.'], ['+30%', 'supplies and scrap'], ['+20%', 'strike damage', 'Strikes come back 15% sooner.'],
  ['', 'Flames set the ground on fire', 'Flamethrowers and rockets.'], ['2\u00d7', 'jump for tesla coils', 'They hit almost twice as many.'], ['', 'Gun nest rounds fly on through', 'They hit whoever stands behind too.'], ['3', 'blasts along every rail shot'], ['2', 'shells at a time from mortar pits'], ['', 'Walls wound whoever claws at them'],
  ['', 'Razor wire shocks and stops them'], ['', 'Fallen walls return at dawn', 'Near repair bays, for free. Razor wire too.'], ['+50%', 'power', 'From generators and fuel plants.'], ['', 'Big ones leave scrap behind', 'Brutes, armoured dead and bosses.'], ['+80%', 'fire rate for damaged guns', 'More damage, more speed. This is the most.'], ['', 'Floodlights set zombies on fire', 'Within 24 m of the lamp.'],
  ['40 m', 'gun on the command post', 'It covers every side.'], ['\u22121 s', 'wait for every strike', 'For each 200 kills.'], ['\u22121', 'crew for every gun', 'Guns with a crew of two or more.'], ['3\u00d7', 'supplies and scrap by day'], ['+60%', 'damage in floodlight', 'It is 30% without this.'], ['2 in 3', 'mines still work after a blast'],
  ['', 'The command post gets up once', 'At half health, with a blast around it.'], ['9 s', 'of burning ground after a strike'], ['+60%', 'fire rate when things go wrong', 'While the command post is under 70% health.'], ['+10%', 'fire rate per 10 spare power', 'Up to 30%.'], ['', 'Everything you lose explodes', 'Right among the horde.'], ['', 'Cold bodies burst into ice', 'It cuts those around them.'], ['', 'Fire jumps to the next body', 'Burning ones set their neighbours alight.'], ['+60%', 'damage to the big ones', 'Brutes, armoured dead and bosses.'],
  ['+15%', 'of your supplies at dawn', 'Of what you still have, up to 250.'], ['\u221260%', 'damage to nearly broken walls', 'Under a third of their health.'], ['1 in 25', 'kills by a gun blows up', 'Like a grenade.'], ['+35%', 'damage near the command post', 'For guns within 24 m of it.'], ['\u221220%', 'cost of building by day', 'Gun levels too.']];
// An emblem: a shape for the family in two tones, and the picture on it with its own shadow and fill.
const SHAPE = { guns: ['M48 3l39 22.500v45L48 93 9 70.500v-45z', 'M48 11l32 18.500v37L48 85 16 66.500v-37z'], fire: ['M48 2l46 46-46 46L2 48z', 'M48 12l36 36-36 36-36-36z'], volt: ['M28 5h40l23 23v40L68 91H28L5 68V28z', 'M31 12h34l19 19v34L65 84H31L12 65V31z'], base: ['M48 3l38 12v32c0 25-17 37-38 46C27 84 10 72 10 47V15z', 'M48 11l31 9.500V47c0 20-13 30-31 38-18-8-31-18-31-38V20.500z'],
  loot: ['M42 3h12l2 9 9 3.600 8-5 8.400 8.400-5 8 3.600 9 9 2v12l-9 2-3.600 9 5 8-8.400 8.400-8-5-9 3.600-2 9H42l-2-9-9-3.600-8 5-8.400-8.400 5-8-3.600-9-9-2V42l9-2 3.600-9-5-8 8.400-8.400 8 5 9-3.600z', 'M48 18a30 30 0 100 60 30 30 0 000-60z'], dare: ['M48 1l11 17 19-7-2 20 19 7-14 14 9 19-20 2-4 20-18-10-18 10-4-20-20-2 9-19L1 38l19-7-2-20 19 7z', 'M48 19l27 11 4 27-31 21-31-21 4-27z'] };
document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><linearGradient id="emA" x1="0" y1="0" x2=".3" y2="1"><stop stop-color="#fff" stop-opacity=".6"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".62"/></linearGradient><radialGradient id="emB" cx=".5" cy=".3" r=".8"><stop stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity=".86"/></radialGradient></svg>');
const badge = (art, f) => { const [o, i] = SHAPE[f]; return `<svg class="emb f-${f}" viewBox="0 0 96 96" aria-hidden="true"><path class="bk" d="${o}"/><path fill="url(#emA)" d="${o}"/><path class="bk in" d="${i}"/><path fill="url(#emB)" d="${i}"/><path class="lip" d="${i}"/><g transform="translate(22.800 22.800) scale(2.1)"><g class="sh" transform="translate(.5 .9)">${art}</g><g class="fi">${art}</g><g class="ln">${art}</g></g></svg>`; };
const emblem = p => badge(UPI[p], FAM[p]);
// Perks whose strength moves: what they give at this moment, for the list of kept ones.
const PERKNOW = { 26: () => S[20] < .7 ? 'working' : 'waiting', 27: () => S[5] > S[4] ? 'power is short' : `${Math.min(30, Math.floor(S[4] - S[5]))}% faster` };
const perkMax = p => p < 6 ? 3 : p === 11 || p === 18 ? 2 : 1, owns = p => S[90 + p] || 0;

// ── What the kept perks change in the numbers the panels show ───────────────
// The same rules as crew_of, power_of and perk_reach in perks.blood; KIND is what every panel, ring and sight reads.
const kindWas = KIND.map(k => ({ ...k })), lampWas = BLURB[11], postWas = BLURB[0]; let perkSum = '';
function perkKinds() {
  const s = `${S.slice(90, 127).join()},${S[130]},${S[68]}`; if (s === perkSum) return; perkSum = s;
  KIND.forEach((k, i) => { const w = kindWas[i], gun = isGun(i);
    k.crew = i === 0 ? w.crew - owns(18) * 4 : gun && w.crew < -1 && owns(20) ? w.crew + 1 : w.crew;
    k.power = (i === 14 && owns(7)) || (i === 11 && owns(17)) ? w.power * 2 : (i === 6 || i === 7) && owns(14) ? w.power * 1.5 : w.power;
    k.sup = Math.round(w.sup * (S[130] || 1)); k.scrap = i === 9 && S[68] === 4 && !S[16] ? 0 : Math.round(w.scrap * (S[130] || 1));
    k.range = i === 0 ? owns(18) ? 40 : 0 : i === 12 && owns(6) ? w.range * .9 : w.range; });
  BLURB[11] = `${owns(17) ? 'Sets fire to whoever it shines on within 24 m. ' : ''}${owns(22) ? lampWas.replace('30%', '60%') : lampWas}`; BLURB[0] = owns(18) ? `${postWas} It has a gun on the roof.` : postWas; if (playing) drawItems();
}

// ── The sheet ───────────────────────────────────────────────────────────────
let labKept = false, labBusy = 0, labOpenAt = 0, dawnPick = 0;
$('#bLab').onclick = () => lab(true); $('#labX').onclick = () => { Sound.play('tap'); lab(false); };
function lab(open) {
  if (open === !$('#lab').hidden || (open && (!playing || ended || topSheet()))) return; paused = open; Sound.dim(open);
  if (open) { S = [...pack(7)[1].subarray(0, 130)]; dawnPick = 0; labBusy = 0; labOpenAt = performance.now(); labKept = !S[78]; drawLab(); show('lab', '#ups button'); if (labKept && !$('#ups button')) hold($('#labX')); } else hide('lab');
}
const perkPips = (p, n) => perkMax(p) > 1 ? `<u aria-label="${n} of ${perkMax(p)}">${Array.from({ length: perkMax(p) }, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('')}</u>` : '';
// The face of a card, the same on offer and in the rack.
const perkFace = (p, n, key = '', now = '') => { const [name, , c] = PERK[p], [num, line, sub] = GAIN[p]; return `<span class="art">${emblem(p)}${key}${perkPips(p, n)}</span><b>${name}</b><em class="gain${num ? '' : ' plain'}">${num ? `<strong>${num}</strong> ` : ''}<span>${line}</span></em>${now || sub ? `<small>${now || sub}</small>` : ''}<em class="catch${c ? '' : ' free'}">${c || 'No catch'}</em>`; };
function drawLab() {
  const on = S[78] > 0, kept = Object.keys(FAMS).flatMap(f => PERK.map((_, p) => p).filter(p => owns(p) && FAM[p] === f)), more = S[88]; if (!on) labKept = true;
  $('#lab').classList.toggle('offer', !labKept); $('#lab h2').textContent = labKept ? 'Upgrades' : 'Pick one'; $('#labX').textContent = on ? 'Later' : 'Done';
  $('#labWhen').textContent = labKept ? '' : S[16] ? `Siege ${clock(S[17])}` : `Dawn ${S[8]}`; $('#labWhen').hidden = labKept;
  $('#labTabs').hidden = !on; $('#labTabs').innerHTML = `<button data-l="0" class="${labKept ? '' : 'on'}">On offer</button><button data-l="1" class="${labKept ? 'on' : ''}">Kept ${kept.length}</button>`;
  $('#labFoot').textContent = labKept ? on ? '' : S[16] ? 'You pick one more every 90 seconds.' : 'You pick one more at every dawn.' : more ? `${more} more ${more === 1 ? 'pick' : 'picks'} after this one.` : 'It lasts until this run ends.';
  $('#ups').innerHTML = labKept ? kept.length ? `<div id="rack" class="${kept.length < 6 ? 'few' : kept.length < 10 ? 'some' : ''}">${Object.entries(FAMS).map(([f, t]) => { const l = kept.filter(p => FAM[p] === f); return l.length ? `<section class="f-${f}"><h3>${t}</h3><div>${l.map(p => `<button class="kept${p === 24 && owns(p) > 1 ? ' spent' : ''}" data-k="${p}" aria-label="${PERK[p][0]}. ${PERK[p][1]}">${emblem(p)}${owns(p) > 1 && p !== 24 ? `<i>${owns(p)}</i>` : ''}</button>`).join('')}</div></section>` : ''; }).join('')}</div><div id="labInfo"></div>` : '<p class="none">Nothing kept yet.</p>'
    : [0, 1, 2].map(i => { const p = S[75 + i], [n, w, c] = PERK[p], have = owns(p); return `<button data-u="${i}" style="--i:${i}" class="pickme f-${FAM[p]}" aria-label="${n}. ${w} ${perkMax(p) > 1 ? `You have ${have || 'none'}.` : ''} ${c ? `Catch: ${c}` : ''}">${perkFace(p, have, `<kbd>${i + 1}</kbd>`)}</button>`; }).join('');
  if (labKept && kept.length) showKept(kept[0]);
}
function showKept(p) { const e = $('#labInfo'), spent = p === 24 && owns(p) > 1; if (!e) return; e.className = `pickme f-${FAM[p]}`; e.innerHTML = perkFace(p, owns(p), '', spent ? 'Used. It will not get up again.' : PERKNOW[p] ? `Now: ${PERKNOW[p]()}.` : ''); $$('#rack .kept').forEach(b => b.classList.toggle('on', +b.dataset.k === p)); }
$('#ups').addEventListener('focusin', e => { const b = e.target.closest('.kept'); if (b) showKept(+b.dataset.k); });
$('#labTabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; labKept = b.dataset.l === '1'; Sound.play('tap'); drawLab(); hold($('#ups button') || $('#labX')); };
$('#ups').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k) { showKept(+b.dataset.k); Sound.play('tap'); } else pickPerk(+b.dataset.u); };
function pickPerk(i) {
  const b = $(`#ups [data-u="${i}"]`); if (!b || labBusy || performance.now() - labOpenAt < 350) return; const p = S[75 + i]; if (cmd(8, i)) { Sound.play('no'); return; }
  S = [...pack(7)[1].subarray(0, 130)]; perkKinds(); Sound.play('tap'); navigator.vibrate?.(12); hold(b); $('#ups').classList.add('done'); b.classList.add('took'); b.querySelectorAll('u i')[owns(p) - 1]?.classList.add('f');
  labBusy = setTimeout(() => { labBusy = 0; $('#ups').classList.remove('done'); if ($('#lab').hidden) return; if (S[78]) { labOpenAt = performance.now(); labKept = false; drawLab(); hold($('#ups button')); } else { lab(false); toast(`${PERK[p][0]} added`, false, 2); } }, still ? 160 : 640);
}
// Keys 1, 2 and 3 pick a card too: see the key handler in menus.js.

// ── In play ─────────────────────────────────────────────────────────────────
// The words stand with the other notes under the strip, so that they never lie over the boss warning or tonight's list.
const pickNote = document.createElement('button'); pickNote.id = 'pickNote'; pickNote.hidden = true; pickNote.innerHTML = `${svg('<path d="M12 20V6M5.500 12L12 5.500l6.500 6.500M7 20h10"/>')}Pick an upgrade`; pickNote.onclick = () => { Sound.play('tap'); lab(true); }; $('#notes').prepend(pickNote);
let notesWere = '';
// At dawn the sheet opens by itself, once, and only while the hands are empty; otherwise the button glows until it is wanted.
// `dawnPick` is the time until which it may do so, 0 when it may not.
const handsFree = () => build < 0 && strike < 0 && !picked && !drag && !pts.size && !held.size && !padPaint && !was.some(Boolean) && !(dockOpen && !roomy());
let labelTill = 0;
MORE.begin.push((mode, resumed) => { perkSum = ''; perkKinds(); drawItems(); labBusy = 0; labelTill = 0; dawnPick = mode === 0 && resumed && S[78] ? time + 6.5 : 0; });
MORE.event.push((t, x, z, v) => {
  if (t === 16) dawnPick = time + 7.5; else if (t === 15) dawnPick = 0;
  else if (t === 20) { labelTill = time + 7; if (S[16]) toast(pad ? 'An upgrade is waiting: press the touchpad' : 'An upgrade is waiting', false, 3); }
  else if (t === 29) toast('The command post is back up. Second chance used.', true, 5);
  else if (t === 30) toast(`Repair bays put back ${plural(v, 'wall section')}`, false, 3);
});
MORE.hud.push(() => {
  perkKinds(); const on = S[78] > 0 && !ended, b = $('#bLab'); hCls(b, 'due', on); hHide(b, tidy() && !on); hHide(pickNote, tidy() || !(on && ((!S[9] && !S[16]) || time < labelTill))); hVar(b, '--n', S[88] ? `"${S[88] + 1}"` : '""');
  // Whenever a note comes or goes, the card and the messages find their new place below them.
  let q = ''; for (const e of $('#notes').children) if (!e.hidden) q += e.id + (e.className.includes('open') ? 1 : 0); if (q !== notesWere) { notesWere = q; hudBox = []; toastTop(); }
  if (!dawnPick || ended) return; if (paused) { dawnPick = Math.max(dawnPick, time + 3); return; } if (S[9] || !on || time > dawnPick) { dawnPick = 0; return; }
  if (time > dawnPick - 5.3 && $('#card').hidden && handsFree() && !topSheet()) { guard = performance.now() + 450; lab(true); }
});
// What three of them look like: spikes on the outer face of every wall, sparks in live wire, and the gun on the roof of the command post, which follows its own tracers.
const PKHOT = [1.6, 3.4, 6, 0], PKDIM = [.3, .8, 1.8, 0], pkA = [0, 0, 0], pkB = [0, 0, 0], pkC = [0, 0, 0, 1], pkD = [0, 0, 0, 1]; let roofYaw = 0;
MORE.over.push(F => {
  // Live wire spits a small blue spark here and there, as long as there is power.
  if (owns(12) && F.nTraps && S[5] <= S[4] && F.dt && cam.d < 110) for (let q = R.lite ? 1 : 2; q--;) { const o = (Math.random() * F.nTraps | 0) * 4, x = F.traps[o], z = F.traps[o+1]; if (F.traps[o+2] !== 17 || Math.random() > .5 || !inView(x, z, 2)) continue; pkA[0] = x + Math.random() * 1.6 - .8; pkA[1] = .5 + Math.random() * .4; pkA[2] = z + Math.random() * 1.6 - .8; pkB[0] = pkA[0] + Math.random() - .5; pkB[1] = pkA[1] + Math.random() * .7; pkB[2] = pkA[2] + Math.random() - .5; R.ribbon(pkA, pkB, .09, .03, PKHOT, PKDIM, 0); }
  const spikes = owns(11), gun = owns(18); if (!spikes && !gun) return; const day = F.day, v = .07 + .20 * day;
  if (gun && inView(128, 128, 8)) { const [n, d] = tracers; for (let i = 0; i < n; i++) { const o = i * 8; if (d[o+7] === 0 && d[o+1] > 7.5 && d[o+1] < 7.7) roofYaw = Math.atan2(d[o+5] - 128, d[o+3] - 128); }
    const c = Math.cos(roofYaw), s = Math.sin(roofYaw), put = (x0, y0, x1, y1, w0, w1, side, k) => { pkA[0] = 128 + c * x0 - s * side; pkA[1] = y0; pkA[2] = 128 + s * x0 + c * side; pkB[0] = 128 + c * x1 - s * side; pkB[1] = y1; pkB[2] = 128 + s * x1 + c * side; pkC[0] = v * k; pkC[1] = v * k * 1.04; pkC[2] = v * k; R.ribbon(pkA, pkB, w0, w1, pkC, pkC, 2); };
    put(0, 5.6, 0, 7.5, .20, .12, 0, .5); put(-1, 7.6, .8, 7.6, .26, .22, 0, .7); for (let g = 0; g < gun; g++) { const o = gun > 1 ? g * .7 - .35 : 0; put(.6, 7.7, 3.4, 7.6, .085, .07, o, 1.1); } }
  if (!spikes || cam.d > (R.lite ? 70 : 100)) return; const [n, d] = bd, each = R.lite ? 1 : 2; pkC[0] = pkC[1] = pkC[2] = v * .35; pkD[0] = pkD[1] = v * 1.3; pkD[2] = v * 1.4;
  for (let i = 0; i < n; i++) { const o = i * 8, k = d[o+2], x = d[o], z = d[o+1]; if ((k !== 8 && k !== 9) || !inView(x, z, 3)) continue; const l = Math.hypot(x - 128, z - 128) || 1, ox = (x - 128) / l, oz = (z - 128) / l;
    for (let j = 0; j < each * spikes; j++) { const e = ((j + .5) / (each * spikes) - .5) * 1.7, y = (k === 9 ? 3.5 : 2.9) - (j + i) % 2 * .5; pkA[0] = x + ox * .8 - oz * e; pkA[1] = y; pkA[2] = z + oz * .8 + ox * e; pkB[0] = pkA[0] + ox * 1.35; pkB[1] = y + .55; pkB[2] = pkA[2] + oz * 1.35; R.ribbon(pkA, pkB, .10, .015, pkC, pkD, 2); } }
});
