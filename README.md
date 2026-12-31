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
| Pick a building | Tabs and cards | L1 R1, D-pad left and right | 1–5, then Z X C V B |
| Place, or lay a wall | Tap, or drag | Cross, hold to lay | Click, or drag |
| Strikes | Buttons, then tap the target | L2 R2, then Cross | J K L ; |
| Sell | Tap a building | Square | Click a building |
| Start night, or go to an attack | Buttons and markers | Triangle | N, Y |
| Upgrades | Arrow button | Touchpad or Create | U |
| Pause | Top right | Options | Space |

## How it works

The whole simulation is written in [Blood](https://github.com/anomalyco/blood) and compiled to WebAssembly: the horde, pathfinding, turrets, strikes, economy, waves, corpses, particles and saves. The page draws what that module packs into its buffers.

| Files | What they do |
|---|---|
| `state.blood` | World data and what every building costs |
| `field.blood` | Map, build grid and the horde's flow field |
| `horde.blood` | Crowd movement, chewing on walls, dying |
| `guns.blood` | Turrets and call-in strikes |
| `econ.blood` | Supplies, crew, power, research, waves |
| `fx.blood` | Corpses, particles, blasts |
| `main.blood` | What the page can call |
| `web/render.js` | WebGL2 renderer: camera, shared lighting, frame order |
| `web/world.js`, `web/scenery.js` | Buildings, walls and damage; ruins, trees, camp clutter and wreckage |
| `web/horde.js`, `web/crew.js` | The animated dead; the survivors at their posts |
| `web/hud.js`, `web/menus.js`, `web/css/` | The panels in the fight; title, settings, upgrades, debriefs and help |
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
```

Every push to `main` goes live by itself. Editing only files in `web/` needs no build. If you edit a `.blood` file, run `build.sh` and commit `web/sim.js` too.

Typeface: Saira Condensed, SIL Open Font License (`web/fonts/OFL.txt`).
