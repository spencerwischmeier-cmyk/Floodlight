# Floodlight

Build by day. Hold the walls by night. A 3D zombie siege with tens of thousands on the field, for phones, controllers and desktops.

**Play:** https://floodlight-ua5c.onrender.com

![A horde at the wall](web/icons/share.jpg)

## Install it

- **iPhone or iPad:** open the link in Safari, tap Share, then Add to Home Screen.
- **Android, Windows, Mac:** open the link in Chrome or Edge and choose Install the app.

It opens full screen and plays without a connection. Updates load the next time you are at the menu.

## Controls

| | Touch | PS5 controller | Keyboard and mouse |
|---|---|---|---|
| Move, zoom, turn | Drag, pinch, twist | Left stick, right stick | WASD, wheel, Q E |
| Pick a building | Tabs and cards | L1 R1, D-pad left and right | 1–5, then Z X C V B G H F T M , . |
| Place, or lay a wall | Tap, or drag | Cross, hold to lay | Click, or drag |
| Strikes | Buttons, then tap the target | L2 R2, then Cross | J K L ; I O P |
| Upgrade a gun | Tap it, then Upgrade (hold for all of that kind in view) | Cross on it, then Cross (hold for all) | R, Shift R |
| Sell | Tap a building | Square | Click a building |
| Undo, for 5 seconds by day | The Undo key | Square on the same spot | Ctrl Z |
| Start night, or go to an attack | Buttons and markers | Triangle | N, Y |
| Man a gun, at night | Tap it, then Man this gun. Drag to aim, hold Fire | Triangle on the picked gun, right stick, R2. Circle leaves | Enter on the picked gun, mouse, left button. Esc leaves |
| Pick an upgrade | Arrow button | Touchpad or Create | U |
| Pause | Top right | Options | Space, Esc |

## What to expect

- **Ten nights**, then as many more as you can hold, on four difficulty levels. Or a siege that never stops.
- **Zombies that break a plan:** spitters hit guns from behind the horde, climbers go over walls, screamers drive the crowd mad, armoured dead shrug off bullets.
- **Three battlefields:** the Crossroads, the River (opens once you reach night 4) and the Dead city (night 7). Rivers and ruins decide where the horde can come from.
- **Nights that change the plan:** blackout, thick fog, blood moon, cloudburst, hard frost and ash wind each take something and give something. The game says at dawn what the coming night brings.
- **Man the gun yourself:** take a gun nest, a mortar pit or a rail cannon at night and look down the barrel. It fires half again as fast and hits where you aim.
- **Supply drops:** some nights a plane leaves a crate outside the wall. Keep the dead away from it and it is yours.
- **A daily challenge:** the same battle for everybody on a calendar day, with two special rules and every gun open. One scored run a day, practice without limit, and a streak to keep.
- **24 medals and a page of records** for every battlefield and difficulty. Medals are told at dawn and at the end of a run.
- **Bosses** on night 5, night 10 and every fifth night after.
- **One upgrade of three** at each dawn, most with a catch. Guns also go up two levels, and mines and razor wire lie outside the wall.
- **Every run earns points**, lost or won, toward thirty unlocks: new guns, strikes, upgrades and starting posts.

## How it works

The whole simulation is written in [Blood](https://github.com/anomalyco/blood) and compiled to WebAssembly: the horde, pathfinding, turrets, strikes, economy, waves, corpses, particles and saves. The page draws what that module packs into its buffers.

| Files | What they do |
|---|---|
| `state.blood` | World data and what every building costs |
| `field.blood` | Map, build grid and the horde's flow field |
| `horde.blood` | Crowd movement, chewing on walls, dying |
| `kinds.blood`, `boss.blood` | What each kind of zombie does; the bosses |
| `man.blood` | The gun you stand at yourself |
| `guns.blood`, `traps.blood` | Turrets and strikes; gun levels, mines, wire, burning and frozen ground |
| `perks.blood`, `nights.blood`, `arsenal.blood` | Upgrades to choose from; difficulty and nights; unlocks and starting posts |
| `maps.blood`, `omens.blood` | Rivers and ruins; night conditions, supply drops and the rules of a challenge |
| `econ.blood` | Supplies, crew, power, research, waves |
| `fx.blood` | Corpses, particles, blasts |
| `main.blood` | What the page can call |
| `web/render.js` | WebGL2 renderer: camera, shared lighting, frame order |
| `web/world.js`, `web/scenery.js` | Buildings, walls and damage; ruins, trees, camp clutter and wreckage |
| `web/horde.js`, `web/crew.js` | The animated dead; the survivors at their posts |
| `web/hud.js`, `web/menus.js`, `web/css/` | The panels in the fight; title, settings, upgrades, debriefs and help |
| `web/perks.js`, `web/unlocks.js`, `web/medals.js`, `web/daily.js`, `web/arms.js`, `web/boss.js`, `web/foes.js` | The page side of upgrades, unlocks and battlefields, medals and records, the daily challenge, gun levels and traps, bosses and new zombies |
| `web/man.js`, `web/manlook.js` | Manning a gun: aiming, the camera behind it and every way out; what you see and hear there |
| `web/fx.js`, `web/weather.js` | Ground, fire, light and the final grade; the weather and light of each day and night |
| `web/art/`, `web/art-*.js` | Baked models and textures. Made with Higgsfield, packed by `tools/bake_*.py` (the second set of ruins and wrecks by `bake_more.py`, the lighter horde models by `bake_mid.mjs`, which runs after `bake_horde.py`) |
| `web/sound.js`, `web/sfx.js`, `web/music.js`, `web/radio.js` | Sound engine; battle and ambience; the score that follows the fight; the radio cast |
| `audio/` | ElevenLabs recordings, their prompts, every radio line (`lines.md`) and the `bake_*.py` scripts that mix them |
| `web/pwa.js`, `tools/pwa.mjs` | Install button, offline copy, updates |

## Change it

```sh
blood test                       # the rules
./build.sh                       # after editing any .blood file: writes web/sim.js
python3 -m http.server -d web    # then open http://localhost:8000
node tools/bot.mjs 1,2,3         # bots play whole campaigns, to check balance
python3 tools/look.py /tmp/look   # pictures of the running game from fixed views
python3 tools/shots.py /tmp/ui    # pictures of every menu and panel
node tools/man_same.mjs old/web web  # the same seed plays the same in two builds
```

Every push to `main` goes live by itself. Editing only files in `web/` needs no build. If you edit a `.blood` file, run `build.sh` and commit `web/sim.js` too.

Typeface: Saira Condensed, SIL Open Font License (`web/fonts/OFL.txt`).
