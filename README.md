# PokeRift

A Pokémon battle arena in the style of a MOBA, played in the browser on a phone or a computer. Pick a base-form Pokémon, push down the lanes with your minions, level up and evolve during the match, and win by destroying the enemy's base.

Two maps and three more modes, against CPU Pokémon:

- **Skirmish:** one lane, 1 v 1 to 3 v 3. Win by destroying the enemy core, or by leading on points when time runs out. A little past halfway, the legendary Terrakion comes to the river; beat it and it charges the other team's front structure.
- **Survival, Duel and King of the hill**: you and up to two CPU allies against ten waves of wild Pokémon on Skirmish's lane; or, in the Stadium, 1 v 1, first to three KOs, or hold the ring in the middle to 100.
- **The Rift:** three lanes and a jungle on a diagonal square map, 3 v 3 to 5 v 5, laid out like League of Legends. Each lane has three towers and an inhibitor; win by destroying the nexus. No points here: coins are gold. You pick a role (top, jungle, mid, bottom or support). Fog of war hides whatever your team can't see. The jungle has walls, tall grass that hides you from enemies, towers, minions and wild Pokémon until you attack, packs of wild Pokémon that fight back together, blue and red buff camps, river crabs that leave a speed shrine, and two bosses, joined late in the match by the legendary Rayquaza; map events (rain, sun, sandstorm, fog and Pay Day) change the fight every few minutes; the jungler has Smite and a companion that grows as it clears; tap the minimap to ping your team. On both maps, berry bushes heal a hurt Pokémon that walks over them and launch pads in each base fly you out to your outer towers. See [docs/adr/0001-rift-map-and-structures.md](docs/adr/0001-rift-map-and-structures.md).

**Pixel-art attacks:** every move is drawn frame by frame in pixel art: Flamethrower streams fire, Hydro Pump a water jet, Thunderbolt a crackling bolt, Ice Beam frost; Surf crashes in as two waves, Earthquake splits the ground, Vine Whip lashes a vine, drains pull a stream of life back, and buffs, shields and heals glow on the Pokémon. Each type has its own colours and each famous move its own look.

**3D trees, rocks and crystals:** the trees, bushes and stones of Skirmish and the Rift are small voxel models drawn in stacked slices (sprite stacking), lit from the art's top-left sun with their own shadows. They lean with the camera as it pans, sway in the wind, shake and drop leaves when a big hit lands near them, and bushes give way as Pokémon push through. The Rift's thickets have rounded, shaded edges lined with undergrowth, and the towers, inhibitors and cores carry faceted crystals in their team's colours that slowly turn. Settings can turn all of it back into flat sprites.

**A living world:** rivers ripple around wading Pokémon and under hits and rain, lily pads bob and drift, leaves float downstream and fish jump; a meadow of grass and flowers parts as Pokémon walk through, is mown by slashes, burnt by fire and flattened by big hits, and grows back; birds scatter from fights; trees sway, cloud shadows pass over, sand keeps footprints, and in the Stadium flags flutter, cameras flash, the crowd gets up to cheer with its scarves held high, and confetti falls on the winner.

**Day into dusk:** a match on the Rift or Skirmish starts in daylight and ends in the evening. The light turns gold, then a dim lavender; lanterns by the bases light up, and from the golden hour on the glow of guardian fires, crystals and moves lights the Pokémon standing near them. At dusk, fireflies come out over the jungle. Pokémon in or by the river show upside down in it, rippling with the waves, and the sun glints on open water. Light falls in slanting shafts through the jungle canopy, with dust turning in it. Butterflies flutter over the open grass, settle, and take off when a Pokémon comes near. The stone guardians at each gate watch whoever is nearest, and their fires lean after anyone running past and roar when their team scores or knocks someone out. A boss den's runes light one by one as the boss's return nears. A tower's crystal flares each time the tower fires, and when a tower, inhibitor or core falls its crystal bursts into shards. The Time of day setting keeps it daytime all match. The Stadium stays as it was.

**Choose your moves:** at level 5 (move 1) and level 7 (move 2) a Pokémon learns a new move, chosen from up to three that its line learns in the main games, or keeps the one it has, which then gets its + at once (20% more power and a 15% shorter cooldown). A move kept is offered again at level 11 or 13, the new moves then coming with their +. The choice waits until you make it, and the CPUs choose too, sometimes keeping theirs.

Every match earns trainer XP (shown at the top of the menu). Trainer levels unlock **styles** for your Pokémon (Shiny, Golden, Shadow, Crystal) and **trails** it leaves as it walks (Sparkles, Embers, Bubbles, Petals, Frost, Rainbow), chosen for each Pokémon in its details. Progress, each Pokémon's games and wins, and the settings are saved in the browser, and so is a match in progress, every 30 seconds of play: the menu offers to resume it.

**Crossover fighters:** besides Pokémon, 115 fighters from other games can be picked: Goku, Vegeta, Naruto, Sasuke, Luffy, Ichigo and 65 more Jump Ultimate Stars characters (Super Saiyan forms, Frieza, Piccolo, Zoro, Sanji, Kakashi, Rukia, Gon, Killua, Yusuke, Hiei, Kenshin, Kenshiro, Raoh, Jotaro, DIO, Gintoki, Bobobo, Yugi and others); Sonic, Shadow, Knuckles, Tails, Amy, Cream, Rouge, Dr. Eggman, Chaos, E-102 Gamma and Emerl from Sonic Battle; Mega Man, Proto Man, Bass and Duo; Zero; and 28 Street Fighter Alpha 3 fighters (Ryu, Ken, Chun-Li, Akuma, Sagat, M. Bison, Guy, Cammy, Zangief, Dhalsim, Sakura, Vega, Balrog, Blanka, E. Honda, Rose, Gen, Rolento, Cody, Dan, Juli, Juni, Charlie, Karin, Adon, Birdie, R. Mika and Sodom). The pick screen's series row filters by franchise (Pokémon, Jump Ultimate, SEGA, Capcom) and combines with the class chips. Each plays as a line of one, with a class and its own signature moves and Ultimate (`js/crossmoves.js`): Goku's Ki Blast, Kamehameha and Spirit Bomb, Ryu's Hadouken, Shoryuken and Shinku Hadouken, Sonic's Homing Attack, Mega Man's Mega Buster, and so on for all 115, each drawn with its own effect in its own colours. CPU teams draft one about one pick in ten.

**Install it and play offline:** the Pokémon art is hosted with the game, so it doesn't depend on another site. Open the game once online and it starts without a connection afterwards; Settings installs it on a phone or computer (on an iPhone or iPad: Share, then Add to Home Screen) and can keep every Pokémon on the device for offline play (about 30 MB; the ones you've played with are kept anyway). Cries and move sounds still load from their archives, so offline you hear the game's own sounds and whatever music it has already played.

The full plan (CPU roles, jungle walls and tall grass, Styles) is in [docs/DESIGN.md](docs/DESIGN.md) and [docs/THREE-LANES.md](docs/THREE-LANES.md).

**Play:** https://stev3n47.github.io/PokeRift/ (once GitHub Pages is turned on for this repository)

## Controls

| | Phone | Computer |
|---|---|---|
| Move | Left thumb on the stick, which follows your thumb anywhere in the lower-left corner | WASD or arrow keys |
| Basic attack | Hold or tap the big ATTACK button (the nearest enemy Pokémon in reach) | Hold left click or Space; clicking an enemy locks onto it |
| Minions and wild Pokémon | Hold the Poké Ball button: it finishes off the one your hit would defeat, walking to it if needed | Hold Z |
| Tower | Hold the tower button | Hold X |
| Pokémon only | | Hold C |
| Moves | Tap a move button to cast at the nearest enemy, or drag from it to aim; for leaps, how far you drag is how far you go (drag back to where you started to cancel) | Q and E (or 1 and 2), aimed with the mouse |
| Ultimate | The yellow button, tapped or dragged the same way | R (or 3) |
| Recall | The house button | B |
| Pause | II, or the phone's Back button | P or Esc |
| Scoreboard | Tap the points | Hold Tab |
| Shop | The bag under the pause button (buy at your base or while knocked out) | I |
| Battle item | The item button on the small arc | T |
| Smite (a jungler's) | The lightning button | V |
| Ping the map (the Rift) | Tap the minimap | G, where the mouse points |
| New move (levels 5 and 7; 11 and 13 after keeping) | Tap a move to learn it, or Keep | J, K or L to learn, H to keep |
| Surrender vote | Yes or No | Y or N |

Left-handed controls, and attacking the weakest Pokémon in reach instead of the nearest, are in Settings and in the pause menu. Settings also lets you change the computer keys above, all but H, J, K, L, Y and N. Forfeit, in the pause menu, counts as a loss. A team far behind can surrender: a CPU team gives up, and when it's yours you're asked.

## Files

| Path | What it is |
|---|---|
| `index.html`, `css/style.css` | The page |
| `js/data.js` | Pokémon, moves, types and evolution levels (generated, see below) |
| `js/cross.js` | The crossover fighters' roster rows, generated by `tools/cross/build.py` |
| `js/crossmoves.js` | The crossover fighters' own moves and Ultimates, and the colour ramps their effects are painted in |
| `js/abilities.js` | Each Pokémon's real abilities (generated, see below). What each does is in `js/game.js` |
| `js/learn.js` | The moves each Pokémon learns by level-up in the main games, among those the game has (generated, see below): the third move a level 5 or 7 choice can offer |
| `js/maps.js` | The maps as data (lanes, bases, structures, camps) and the lane geometry. See [docs/adr/0003-map-as-data.md](docs/adr/0003-map-as-data.md) |
| `js/game.js` | The rules engine. No page code, so it also runs in Node |
| `js/progress.js` | Trainer XP and levels, and the styles and trails they unlock. No page code |
| `js/assets.js` | Downloads and the 30-day cache; sprites and portraits from `sc/`, a note when downloads fail, and keeping every Pokémon for offline play |
| `sc/` | The PMD Sprite Collab files the game uses (sheets, shiny sheets, portraits, credits; CC BY-NC 4.0). See [sc/README.md](sc/README.md) |
| `sw.js`, `manifest.webmanifest` | The service worker (the game starts offline once opened online) and the web app manifest (installable). Icons in `img/icon-*.png` |
| `js/pixel.js` | Shapes and a pixel font drawn in whole art pixels |
| `js/audio.js` | Cries, move sounds and synthesized effects |
| `js/foley.js` | The world's own sounds, synthesised: blows, footsteps, the river, birds, the Stadium's crowd, the menus' buttons |
| `js/music.js` | The soundtrack: which music fits the moment (the menus, a match's opening and its battle, the last stretch, a boss fight, victory or defeat), played as seamless loops that cross-fade |
| `music/` | Nine tracks from xDeviruchi's 16-bit Fantasy & Adventure, cut into loops by `tools/music.js`. Part of the game only, not licensed for reuse |
| `js/fx.js` | Particles, projectiles, beams and blasts |
| `js/grains.js` | The pictures of what a hit throws off: flames, drops, ice, sparks, stars, rings and bubbles |
| `js/fall.js` | How the beaten go down: knocked off their feet, then apart into light |
| `js/scars.js` | Arena damage: the marks moves leave on the ground |
| `js/ground.js` | The maps' ground, painted a pixel at a time: what each art pixel is (water, sand, lawn, paving...), its colours, and where the trees and props stand |
| `js/wayside.js` | What lies on the Rift's roads and stands beside them, and the places in its jungle |
| `js/arena.js` | The Stadium: its pitch, the stone dais in the middle of it, track, wall, stands, and the crowd in them, each a small person seated or on their feet |
| `js/dais.js` | The light in the Stadium's dais: it runs along the channels in the stone in the colour of whoever holds the hill |
| `js/crowd.js` | The Stadium's crowd: who jumps up when, the wave that goes round, and the big flags at each end |
| `js/brush.js` | Paints a map's ground on another thread, and the towers and guardians on a second one, so a match starts sooner; where there is none, the page paints them itself |
| `js/brink.js` | What lies past the map's edge, and how far the camera may go there so that the buttons cover woods or crowd and not the fight |
| `js/focus.js` | Where you stand on the screen: in the middle of what the clock and the buttons leave clear. With touch controls it also moves the camera over during a fight, so that you and whoever you fight aren't behind the buttons or panels |
| `js/room.js` | Elbow room in a brawl: bodies that overlap are drawn a few pixels apart, minions first and never you, without changing where they are in the match |
| `js/bars.js` | Where the health bars go in a crowd: off each other and off everybody's head, gliding rather than jumping |
| `js/xray.js` | Whoever is behind a tree, a tower, a big body or a heap of moves still shows: only the covered part, edged in their team's colour (yours in gold) |
| `js/aura.js` | What a Pokémon is wearing: power as gold fire, a shield as a glass bubble that cracks, ice, burns, poison and shocks |
| `js/timers.js` | The timers under the score: bosses, weather, the other team's buffs, the hill and the next wave, each a small chip with its picture |
| `js/minimap.js` | The minimap: a small painted copy of the real map, with towers, camps, portraits and fog on it |
| `js/stick.js` | The thumbstick, drawn in pixels: it leans and lights up the way you push it |
| `js/keys.js` | The battle buttons, drawn in pixels as real keys: a rim, a face that sinks when pressed, and a cooldown that sweeps round |
| `js/ko.js` | The card while you are knocked out: who did it, what the damage was, and how long until you are back |
| `js/finale.js` | The end of a match: VICTORY or DEFEAT in big pixel letters over a ribbon with the score; and the big words during one |
| `js/cutin.js` | The call-out when an Ultimate is used: a pixel band with the Pokémon and the move's name |
| `js/stall.js` | The held items' shop as a market stall: the awning, the counter, Kecleon and what it says |
| `js/notes.js` | Notes and tips during a match, each with a picture; a tip lights up the button it speaks of |
| `js/blast.js` | Blasts, dust, smoke, sparkles, coins and the comets that towers fire, drawn in code |
| `js/towers.js` | Towers, inhibitors, cores, ruins and banners, built stone by stone in code |
| `js/guard.js` | The guardian statues and their fires, the boss dens' runes, the camps' nests, and how wild Pokémon and minion waves arrive |
| `js/warn.js` | Where an attack is about to land: the warnings painted on the ground |
| `js/weight.js` | Footfalls, skids, landings, dashes, and the white flash of a body that is hit |
| `js/meadow.js` | Everything that grows, drawn live: grass and flowers that part, get mown, burnt and frozen, and grow back; the river's crests |
| `js/props.js` | The small map props' pixels (generated by `tools/props/build.mjs`) |
| `js/stack.js` | 3D trees, bushes, stones and tower crystals (sprite stacking): voxel models built and lit in code, cut into slices, and the cache of their stacked images |
| `js/pad.js` | Controllers, in a match and in the menus, and vibration |
| `js/steady.js` | Smoothness: paints the map ahead of a match, makes a match's first view in idle moments on the menu, warms up the rest behind the VS screen, and automatic graphics quality |
| `js/hud.js` | The match screen's answers: presses that can't work, where a held move would go, who is knocked out, your health in numbers |
| `js/pages.js` | The results' medal ceremony, a Pokémon's page and your trainer page |
| `js/wipe.js` | The change from one screen to the next: a cloth of pixel diamonds |
| `js/lesson.js` | The rules as small live scenes: the card before a first match, and How to play |
| `js/ahead.js` | Draws the next match's teams on the menu and fetches what they need; offline, picks from what the device keeps |
| `js/scindex.js` | Which sheets each Pokémon has in `sc/` (generated by `tools/build-sc.js --index`) |
| `js/stage.js` | The menu's stage: your Pokémon walking through the map you chose, and evolving |
| `js/icons.js` | A picture for each move, on its button, its card and the upgrade picker: cut in the browser from the move's own Mystery Dungeon effect (`js/mdfx.js`), its clearest frame over a ground in its type's colours. The ATTACK button's is cut from your basic attack the same way. No two of a fighter's four buttons show the same picture, and an Ultimate's ground breaks into rays. Until that art is in, and for crossover fighters, one from `img/moveicons.webp`, whose key list `tools/build-moveicons.cjs` writes |
| `js/weather.js` | The Rift's weather on the map: rain that splashes and fills puddles, sunbeams, banks of dust and tumbleweed, fog that lies low and parts round whoever walks through |
| `js/life.js` | The hour of the day and its light, reflections and sun glints on the water, light shafts through the canopy, butterflies, and tower crystals that flare and shatter |
| `js/lowsun.js` | The evening's long shadows, in the shape of whatever throws them |
| `js/floods.js` | The Stadium's evening: the sun goes down, the floodlights come on, dark stands with phones held up, and four crossed shadows for everyone |
| `js/moveanims.js` | Pokémon Showdown's move animations (generated, see below) |
| `js/moveanim.js` | Plays those animations on the map |
| `js/beam.js` | Every beam in the game, painted as light that moves: an edge to suit its type, strands winding round it, a flare at the mouth, a burst at the end, and whoever a wide one catches still showing inside it. |
| `js/mdfx.js` | Each Pokémon move's own Mystery Dungeon effect, and one for each type's basic attacks, near and far: which pictures it plays (a table built by `tools/build-mdfx.py`), fetching them, and playing them on the map |
| `js/movefx.js` | The pixelfx effect each part of each Pokémon move plays where its own can't be had (`js/main.js` draws them) |
| `js/ults.js` | Ultimates' own shapes: what a charge wears, what goes round a beam, and what falls |
| `js/drops.js` | What the crossover fighters call down (bombs, chessmen, a serpent of lightning) and throw (knives, stars, missiles), and the same things on their move buttons |
| `js/main.js` | Pick screen, controls, the pixel-art renderer and the HUD |
| `img/` | Effect art cut from free itch.io packs and the menu's pictures of the maps. [img/CREDITS.md](img/CREDITS.md) lists each file's pack and author |
| `img/pfx/` | The moves' pixel effects, a picture each, baked from pixelfx by `tools/build-pixelfx.mjs` |
| `img/fx/` | Pokémon Showdown's effect pictures for the move animations (CC0) |
| `cross/` | The crossover fighters' sheets, portraits and credits, in the same layout as `sc/` (ids from 20001), built by `tools/cross/build.py` |
| `assets/roster/` | Non-Pokémon crossover sprite sheets (the source of `cross/`), sound effects and League of Legends icons (unused), not CC0. [assets/roster/README.md](assets/roster/README.md) lists their sources and licensing |
| `tools/build-data.js` | Builds `js/data.js` |
| `tools/build-sc.js` | Fills `sc/` from the PMD Sprite Collab: whatever a Pokémon the game shows is missing (`--refresh` for everything) |
| `tools/build-abilities.js` | Builds `js/abilities.js` |
| `tools/build-learn.js` | Builds `js/learn.js` |
| `tools/build-art.py` | Builds the images in `img/` from the downloaded packs |
| `tools/build-stage.cjs` | Takes the menu's map pictures (`img/stage-*.webp`, `img/maps.webp`) from the running game |
| `tools/music.js` | Builds `music/` from the downloaded music pack |
| `tools/build-mdfx.py` | Builds the table in `js/mdfx.js` from a copy of the PMD Origins archive, with the picks made by hand for moves it has nothing for |
| `tools/build-moveanims.js` | Builds `js/moveanims.js` and `img/fx/` from the Pokémon Showdown client |
| `tools/cross/` | Builds `cross/` and `js/cross.js` from the sheets in `assets/roster/`: `python3 tools/cross/build.py --js js/cross.js` (Python 3 with numpy and Pillow). `cross.json` holds each fighter's types, stats, moves, Ultimate and the sheet frames of each animation; `python3 tools/cross/contact.py <sheet> <out.png>` draws a sheet's frames numbered, for picking them |
| `tools/sim.js` | Runs CPU-only matches in Node for balance checks (Pokémon only: it leaves `js/cross.js` out, like the tests other than `tests/cross.test.js`) |
| `tools/metrics.js` | The measures behind `tools/sim.js --metrics`: how the CPUs played, per team, without changing play |
| `tools/ab.js` | Compares two CPU settings (a difficulty, optionally with values of its table replaced, such as a rule's switch) in side-swapped pairs of CPU matches, with an interval and an early stop |
| `tools/stamp.js` | Stamps a release: versions in `index.html` and `version.json`, and the release number shown in Settings, raised by one whenever the game's files change (run it before each commit that changes the game) |
| `tests/` | The test suite (`npm test`), run on every push by `.github/workflows/test.yml` |
| `docs/adr/` | Decision records for the full map |
| `docs/research/` | Research notes on League of Legends and Wild Rift systems: waves and objectives, gold, XP and respawns, bots and surrender, controls and HUD |
| `version.json` | The current release (number, build and date), which the page checks to reload itself after an update and Settings checks to show whether you have the latest |

There is no build step for the game itself: any static web server works. For example, run `python3 -m http.server` and open http://localhost:8000.

### Releasing

Run `node tools/stamp.js` before each commit that changes the game (`node tools/stamp.js --check` says whether it is needed). GitHub Pages lets browsers and its CDN keep each file for ten minutes, so right after a release a phone could load an old `index.html` with new scripts, or a mix of both, and the match would not draw. The stamp gives each script, the stylesheet and the map art a version from its contents (`js/main.js?v=1a2b3c4d`), so a page always loads the files it was made with, and writes the release into `index.html` and `version.json`. The page compares the two when it opens and when it comes back into view, and outside a match it reloads once into the newer release. Errors that stop the game are shown on screen with a Reload button, since a phone has no console.

### Rebuilding the data

`js/data.js` is built from Pokémon Arena's data, PokéAPI's CSV files and the PMD Sprite Collab's `tracker.json`. PokéAPI gives the evolution levels and the evolutions Pokémon Arena lacks (types, stats and the moves they learn). The tracker says which of those have sprites of their own, have them under a form, or must borrow their previous stage's.

```
node tools/build-data.js path/to/pokemon-arena/index.html path/to/pokeapi/data/v2/csv path/to/SpriteCollab/tracker.json
```

`js/abilities.js` comes from the same CSV folder's `pokemon_abilities` and `ability_names`:

```
node tools/build-abilities.js path/to/pokeapi/data/v2/csv
```

`js/learn.js` comes from three of its files, `moves`, `pokemon` and `pokemon_moves`, and needs `js/data.js` built first (it keeps only the moves the game has, and none a Pokémon already starts with or is offered):

```
node tools/build-learn.js path/to/pokeapi/data/v2/csv/moves.csv path/to/pokeapi/data/v2/csv/pokemon.csv path/to/pokeapi/data/v2/csv/pokemon_moves.csv
```

The CSV folder is `data/v2/csv` in https://github.com/PokeAPI/pokeapi and needs `pokemon`, `pokemon_species`, `pokemon_species_names`, `pokemon_evolution`, `pokemon_types`, `pokemon_stats`, `pokemon_moves` and `moves`. `tracker.json` is at the root of https://github.com/PMDCollab/SpriteCollab.

### Rebuilding the art

The images in `img/` are cut from the packs listed in [img/CREDITS.md](img/CREDITS.md). Download them, unzip each into a folder named after its itch.io page (for example `packs/blazing-arsenal-fire-vfx-icon-pack/`), then run `python3 tools/build-art.py packs` and `python3 tools/build-vfx.py packs`. It needs Python 3 with Pillow and numpy. The five `img/pixelfx*.png` and `js/pixelfx.js` are baked from a clone of [pixelfx](https://github.com/patch-gg/pixelfx) with `node tools/build-pixelfx.mjs ../pixelfx`.

### Rebuilding the music

The files in `music/` come from xDeviruchi's [16-bit Fantasy & Adventure](https://xdeviruchi.itch.io/16-bit-fantasy-adventure-music-pack) pack (free on itch.io). Download it, unzip it, then run `node tools/music.js "<pack>/Loopable + one shots/wav"`. It needs ffmpeg. The tracks and their loop points are listed in `js/music.js` (`TRACKS`); each file is the track's intro and loop plus half a second of the loop again, at -14 LUFS, as a 128 kbit/s MP3.

### Rebuilding the move effects' table

`git clone --depth 1 --filter=blob:none --sparse https://github.com/audinowho/DumpAsset` somewhere outside this repository, `git sparse-checkout set Data/Skill Content/Particle Content/Beam` in it, then `python3 -I tools/build-mdfx.py path/to/DumpAsset`. It reads which pictures each move plays and how big their frames are, and writes only that table into `js/mdfx.js`; `--check` prints the counts without writing. Moves the archive has nothing for are in `PICKS` at the top of the script.

### Rebuilding the move animations

`js/moveanims.js` and `img/fx/` come from a checkout of the [Pokémon Showdown client](https://github.com/smogon/pokemon-showdown-client). The script needs esbuild to turn Showdown's TypeScript into plain JavaScript:

```
npm install esbuild
node tools/build-moveanims.js path/to/pokemon-showdown-client
```

### Tests

```
npm test
```

No dependencies: it uses Node's own test runner (Node 20 or later). It takes about 25 s and covers:

- **The Skirmish golden master** (`tests/golden.test.js`): 14 CPU matches with fixed seeds, each reduced to a hash of every event and the final state. Any change to how Skirmish plays fails it. When a change is meant, record it again with `node tests/golden/digest.js --write` and say so in the commit.
- **The map data and lane geometry** (`tests/maps.test.js`): lanes join the bases, structures stand on their lanes in the order they fall, camps are off the lanes, and the two sides match.
- **Trainer progress and styles** (`tests/progress.test.js`): XP for a match, the level curve, what each level unlocks, a line's games and wins, and that a look is only used while unlocked.
- **Whole matches and rules** (`tests/sim.test.js`): CPU matches end with no bad numbers and nobody stuck, plus the shop and coin catch-up.
- **The Rift's rules** (`tests/rift.test.js`): gating per lane and the nexus, inhibitors rebuilding and super minions, no energy, the tie-break at the cap, roles, team calls, tall grass, fog of war, Rayquaza and the map events, buff camps, pings, the jungle (packs, Smite, the companion, crabs and shrines, laners leaving camps to the jungler), and 3 v 3 and 5 v 5 CPU matches. `tests/maps.test.js` also checks the jungle walls (symmetry, every open cell reachable, collision, paths).

- **How the CPUs decide** (`tests/cpu.test.js`, since v57): each test stages a moment on the map, lets one CPU think once and reads the input it gives: whether it fights by the strength of everyone there, what it does outnumbered, when it dives or leaves an enemy tower, whom it hits, kiting, where it aims, what it does while retreating, that its path goes round an enemy tower's reach, (v58) which move it uses and when its Ultimate or a heal goes, (v59) which battle item it carries, when it uses it and which upgrade it takes, (v60) the Rift's team play: enemies out of sight, plans dropped after a lost fight or at a den the other team holds, defending while pushing, the split-pusher's and the 2 v 1's rules, gathering for Rayquaza, supports leaving last hits, and trips to the shop, and (v61) King of the hill (holding the ring, fighting from it, enemies on it first) and Duel (no walking home to heal unless the other Pokémon does).
- **Pokémon, moves and objectives** (`tests/roster.test.js`, `tests/kits.test.js`, `tests/status.test.js`, `tests/objectives.test.js`): the roster's data, abilities and move kinds, statuses, and Terrakion, berry bushes and launch pads; and (v62) the CPU teams' draft (a line first, then a fitting branch; Brawl's reroll of another class) and how they hand out roles.
- **Survival, Duel and King of the hill** (`tests/modes.test.js`): each mode's waves, rounds or ring, how it ends, and a whole CPU match of each.
- **Saving a match and surrendering** (`tests/save.test.js`): a match saved mid-way and restored in a fresh copy of the game plays on exactly as it would have, on both maps and in every mode; and when a team surrenders.
- **Music** (`tests/music.test.js`): every track has its file and a loop that fits it, and which music a moment gets: the opening, the battle, the last two minutes or a core under siege, a boss fight near you (and only near), each mode's own moments, and victory, defeat or a draw.
- **Smooth play** (`tests/swift.test.js`): nothing in a match gains a field while it is played, in any mode (that made the browser throw away its compiled code mid-fight), and the quick versions of the geometry agree with the plain ones to the last bit.
- **What the drawing code paints** (`tests/ground.test.js`, `tests/crowd.test.js`, `tests/weight.test.js`, `tests/legible.test.js`, `tests/grains.test.js`): the ground, towers, guardians, dens and nests come out whole and on whole pixels; tall grass is rooted where you can hide, a bridge's floor has few holes and none where you walk most, the Stadium's wave goes round once in order and a side cheers for itself, the groves stand on the right team's half, the evening's shadows are made a little at a time and its light is gold, not brown, the Stadium's floodlights come on once and in order, and no track in the Rift's jungle breaks off; attack warnings show their true reach, loud where you stand in them and quiet where you don't; damage numbers never cover each other or a health bar; smoke is one body of cloud.
- **The hosted art and installing** (`tests/art.test.js`): every Pokémon the game shows has its sheets, portrait and credits in `sc/`, the art keeps its licence, the manifest's icons exist, and what the service worker keeps and passes through.

GitHub Actions runs the suite and `node tools/stamp.js --check` on every push. Browser checks (Playwright, phone and computer layouts) are run by hand before a release.

### Balance runs

```
node tools/sim.js [--map skirmish|rift] [--mode survival|duel|hill] [--lineups draft|random] [--metrics] [matches] [team size] [minutes] [easy|normal|hard] [red's difficulty]
node tools/sim.js 20 3 10 normal
node tools/sim.js --map rift 6        # 5 v 5, 15 minutes, line-ups drafted by role (--lineups random for the old way)
node tools/sim.js --metrics 12        # also how the CPUs played, per team with a spread (tools/metrics.js): where they were knocked out, fights with an Ultimate left unused, shopping against instant buying, the hill's ring, how one-sided
node tools/ab.js hard normal          # Hard against Normal: each line-up and seed played twice, sides swapped; A's score with a 95% interval
node tools/ab.js --map rift --metrics normal:think=13 normal   # a tuned setting against the plain one, and how each played
```

The sim prints each match's result (on the Rift, KOs, structures destroyed and what decided it) and when each structure fell, then how fast Pokémon reached levels 5, 9 and 15. With 6 matches or fewer it also prints every Pokémon's line and per-class totals.

## Credits

- **Sprites and portraits:** from the [PMD Sprite Collab](https://sprites.pmdcollab.org) ([GitHub](https://github.com/PMDCollab/SpriteCollab)), CC BY-NC 4.0, hosted with the game in `sc/` (losslessly recompressed, otherwise unchanged; [sc/README.md](sc/README.md)). Each Pokémon's page in the game names its sprite artists.
- **Map, towers and effects:** the ground, trees, towers, banners and props are painted in code or drawn for the game with [sprite-gen](https://github.com/aldegad/sprite-gen) (Apache-2.0); the rest is from free itch.io packs by King Master (Blazing and Tidal Arsenal fire and water spells) and IceMaan (Pixel VFX Essentials: hit sparks, flames and pickups). [img/CREDITS.md](img/CREDITS.md) has the links and which file came from where. These images are part of the game only and are not licensed for reuse; get them from their own pages.
- **The Pokémon's and crossover fighters' attacks, crits, respawn beams, heals, level-ups and sleep:** baked from [pixelfx](https://github.com/patch-gg/pixelfx) by Patch (with effects adapted from Hugo Duprez's Sprite Fusion VFX), MIT licence, a picture an effect in `img/pfx/`; the licence text is in [img/CREDITS.md](img/CREDITS.md).
- **Move animations:** from [Pokémon Showdown](https://pokemonshowdown.com)'s client ([GitHub](https://github.com/smogon/pokemon-showdown-client)), by Guangcong Luo and Showdown's contributors. The animations and the pictures in `img/fx/` are CC0; the effect table is MIT. A few pictures under GPL or CC BY-SA (by Clint Bellanger and Gilad) are not in this repository; the game downloads them from Showdown's.
- **Crossover fighters:** cut from fan-ripped sheets in `assets/roster/` ([its README](assets/roster/README.md) lists each source): 71 characters from Jump Ultimate Stars (Ganbarion / Nintendo), 11 from Sonic Battle (Sonic Team / SEGA) and 28 from Street Fighter Alpha 3 (Capcom), all from [The Spriters Resource](https://www.spriters-resource.com); Mega Man, Proto Man, Bass and Duo (Mega Man: The Power Fighters) and Zero (Mega Man Zero) from [Sprites INC](https://sprites-inc.com). No licence covers these rips; the Jump characters belong to their creators, Shueisha and the studios that adapted them, the others to SEGA and Capcom.
- **Data:** names, types, stats, moves, abilities, evolutions and level-up learnsets from [PokéAPI](https://pokeapi.co).
- **Music:** original music by Marllon Silva (xDeviruchi), from [16-bit Fantasy & Adventure](https://xdeviruchi.itch.io/16-bit-fantasy-adventure-music-pack) ([YouTube](https://www.youtube.com/xdeviruchi)), used under the pack's license, which allows games. The tracks in `music/` are part of the game only and may not be passed on as music; get the pack from its own page.
- **Cries:** from the [PokéAPI cries archive](https://github.com/PokeAPI/cries).
- **Held item icons:** the item sprites of [PokéAPI's sprites](https://github.com/PokeAPI/sprites) (`sprites/items/`), downloaded while playing and not kept in this repository.
- **Move sounds and move effects:** from the [PMD Origins asset archive](https://github.com/audinowho/DumpAsset), downloaded while playing and not kept in this repository. The effects are Pokémon Mystery Dungeon's own, and which move plays which is mostly PMD Origins' data (an idea taken from [IsleMon](https://github.com/stev3n47/IsleMon)). Without them a move plays its pixelfx effect.
- **Rights:** cries and move sounds are official game audio, and the item icons and move effects official game art. Pokémon and all related names © Nintendo, Creatures Inc. and GAME FREAK inc.

This is an unofficial, non-commercial fan project and is not affiliated with them.
