# PokeRift

A Pokémon battle arena in the style of a MOBA, played in the browser on a phone or a computer. Pick a base-form Pokémon, push down the lane with your minions, level up and evolve during the match, and win by destroying the enemy core or by leading on points when time runs out.

This is the first playable test: one lane, 1 v 1 to 3 v 3 against CPU Pokémon. The full plan (three lanes and jungle, 5 v 5, Styles, held items) is in [docs/DESIGN.md](docs/DESIGN.md).

**Play:** https://stev3n47.github.io/PokeRift/ (once GitHub Pages is turned on for this repository)

## Controls

| | Phone | Computer |
|---|---|---|
| Move | Left thumb on the stick | WASD or arrow keys |
| Basic attack | Hold ATTACK | Hold left click or Space |
| Moves | Tap the move buttons (they aim by themselves) | Q and E (or 1 and 2), aimed with the mouse |
| Ultimate | The yellow button | R (or 3) |
| Recall | RECALL | B |
| Pause | II, or the phone's Back button | P or Esc |
| Scoreboard | Tap the points | Hold Tab |

Left-handed controls are in Settings and in the pause menu. Forfeit, in the pause menu, counts as a loss.

## Files

| Path | What it is |
|---|---|
| `index.html`, `css/style.css` | The page |
| `js/data.js` | Pokémon, moves, types and evolution levels (generated, see below) |
| `js/game.js` | The rules engine. No page code, so it also runs in Node |
| `js/assets.js` | Downloads and the 30-day cache; sprites and portraits from the PMD Sprite Collab |
| `js/audio.js` | Cries, move sounds and synthesized effects |
| `js/fx.js` | Particles, projectiles, beams and blasts |
| `js/moveanims.js` | Pokémon Showdown's move animations (generated, see below) |
| `js/moveanim.js` | Plays those animations on the map |
| `js/main.js` | Pick screen, controls, drawing and the HUD |
| `img/` | Map, tower and effect art, cut from free itch.io packs. [img/CREDITS.md](img/CREDITS.md) lists each file's pack and author |
| `img/fx/` | Pokémon Showdown's effect pictures for the move animations (CC0) |
| `tools/build-data.js` | Builds `js/data.js` |
| `tools/build-art.py` | Builds the images in `img/` from the downloaded packs |
| `tools/build-moveanims.js` | Builds `js/moveanims.js` and `img/fx/` from the Pokémon Showdown client |
| `tools/sim.js` | Runs CPU-only matches in Node for balance checks |

There is no build step for the game itself: any static web server works. For example, run `python3 -m http.server` and open http://localhost:8000.

### Rebuilding the data

`js/data.js` is taken from Pokémon Arena's data, plus evolution levels from PokéAPI's CSV files (`pokemon_species.csv` and `pokemon_evolution.csv` from https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv):

```
node tools/build-data.js path/to/pokemon-arena/index.html pokemon_species.csv pokemon_evolution.csv
```

### Rebuilding the art

The images in `img/` are cut from the packs listed in [img/CREDITS.md](img/CREDITS.md). Download them, unzip each into a folder named after its itch.io page (for example `packs/serenevillagerevamped/`), then run `python3 tools/build-art.py packs`. It needs Python 3 with Pillow and numpy.

### Rebuilding the move animations

`js/moveanims.js` and `img/fx/` come from a checkout of the [Pokémon Showdown client](https://github.com/smogon/pokemon-showdown-client). The script needs esbuild to turn Showdown's TypeScript into plain JavaScript:

```
npm install esbuild
node tools/build-moveanims.js path/to/pokemon-showdown-client
```

### Balance runs

```
node tools/sim.js [matches] [team size] [minutes] [easy|normal|hard]
node tools/sim.js 20 3 10 normal
```

The sim prints each match's result and when each structure fell, then how fast Pokémon reached levels 5, 9 and 15. With 6 matches or fewer it also prints every Pokémon's line and per-class totals.

## Credits

- **Sprites and portraits:** load live from the [PMD Sprite Collab](https://sprites.pmdcollab.org) ([GitHub](https://github.com/PMDCollab/SpriteCollab)), CC BY-NC 4.0. Each Pokémon's page in the game names its sprite artists.
- **Map, towers and effects:** free itch.io packs by LimeZu (Serene Village), Cainos (Pixel Art Top Down - Basic), Darlingames (the mage towers), dotPLAYS (Bastion Road effects), CreativeKind (Fire Totem), Free Game Assets (banners and move slashes), King Master (Blazing and Tidal Arsenal fire and water spells) and Foozle (Spire wind and leaves). [img/CREDITS.md](img/CREDITS.md) has the links and which file came from where. These images are part of the game only and are not licensed for reuse; get them from their own pages.
- **Move animations:** from [Pokémon Showdown](https://pokemonshowdown.com)'s client ([GitHub](https://github.com/smogon/pokemon-showdown-client)), by Guangcong Luo and Showdown's contributors. The animations and the pictures in `img/fx/` are CC0; the effect table is MIT. A few pictures under GPL or CC BY-SA (by Clint Bellanger and Gilad) are not in this repository; the game downloads them from Showdown's.
- **Data:** names, types, stats, moves and evolutions from [PokéAPI](https://pokeapi.co).
- **Cries:** from the [PokéAPI cries archive](https://github.com/PokeAPI/cries).
- **Move sounds:** from the [PMD Origins asset archive](https://github.com/audinowho/DumpAsset).
- **Rights:** cries and move sounds are official game audio. Pokémon and all related names © Nintendo, Creatures Inc. and GAME FREAK inc.

This is an unofficial, non-commercial fan project and is not affiliated with them.
