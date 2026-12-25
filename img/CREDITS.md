# Image credits

Every image in this folder, except `fx/`, `pfx/` and `moveicons.webp`, comes from a free asset pack on itch.io. The files here are trimmed, scaled or recoloured copies, cut by `tools/build-art.py`, and they are here only as part of PokeRift.

They are not open for reuse. To use any of this art in something else, download the pack from its own page and follow that pack's licence.

| File | Pack | Author | What it is in the game |
|---|---|---|---|
| `serene-village.png` | [Serene Village (revamped)](https://limezu.itch.io/serenevillagerevamped) | LimeZu | Grass, the lane, river, bridge, camps, the boss's den, trees, bushes, rocks and flowers (the 16×16 sheet without the houses). Not used since v134 |
| `serene-waves.png` | [Serene Village (revamped)](https://limezu.itch.io/serenevillagerevamped) | LimeZu | The river's moving water. Not used since v134 |
| `cainos-props.png` | [Pixel Art Top Down - Basic](https://cainos.itch.io/pixel-art-top-down-basic) | Cainos | The spawn altars, lanterns, standing stones, boulders and tower rubble. Not used since v134 |
| `cainos-stone.png` | [Pixel Art Top Down - Basic](https://cainos.itch.io/pixel-art-top-down-basic) | Cainos | The stone floor of each base. Not used since v134 |
| `towers.webp` | [Stylized 2D Pre-Rendered Tower Defense Pack](https://darlingames.itch.io/stylized-2d-pre-rendered-tower-defense-pack-3d-quality-sprite-sheets-json) | Darlingames | The towers and cores: the three mage towers, recoloured blue and red, half size |
| `towers-px.webp` | The same | Darlingames | The same towers and cores as the game draws them: shrunk to pixel art by `tools/build-towers.cjs`, from `towers.webp`, which the game itself no longer loads (v137) |
| `fx.webp` | [Bastion Road (HD isometric tower defense tileset)](https://dotplays.itch.io/bastion-road-hd-isometric-tower-defense-tileset) | dotPLAYS | Effects: a tower falling, tower-shot hits (recoloured per team), level-up sparkle, coins when scoring, dust on respawn and recall, smoke over ruins. Not used since v135 (drawn in code) |
| `totems.webp` | [Fire Totem (free)](https://creativekind.itch.io/fire-totem-free) | CreativeKind | The fire totems at each base's gate (blue flames for blue, the normal ones for red) |
| `banners.webp` | [Free Fields Tileset for Tower Defense](https://free-game-assets.itch.io/free-fields-tileset-pixel-art-for-tower-defense) | Free Game Assets (craftpix.net) | The waving team banners behind each base (recoloured) |
| `ambient.webp` | [Spire - Tileset 1](https://foozlecc.itch.io/spire-tileset-1) | Foozle (CC0) | Gusts of wind and falling leaves drifting across the map |
| `arsenal.webp` | [Blazing Arsenal](https://tiny-world-king-master.itch.io/blazing-arsenal-fire-vfx-icon-pack) and [Tidal Arsenal](https://tiny-world-king-master.itch.io/tidal-arsenal-water-vfx-icon-pack) (free samples) | King Master | Fire and Water moves: the pillar of fire and the water geyser where an area move lands, and the bursts when a big shot hits |
| `vfx.webp` | [Pixel VFX Essentials](https://icemaan.itch.io/pixel-vfx-essentials) | IceMaan | Pixel-art hit sparks for each type (some recoloured), flames and smoke on burning towers, burning ground after big fire blasts, falling rocks, level-up arrows, heal crosses, KO stars, the recall flash and the orb pickup ring. Cut by `tools/build-vfx.py` |

The PNG copies of `totems`, `banners`, `ambient`, `arsenal`, `vfx` and `moveicons` are the same pictures in the older, larger format; the game has not loaded them since v137.

## The maps (not pictures)

Since v134 Skirmish and the Rift are painted in code (`js/ground.js`, after IsleMon's), and their trees and stones are built in code (`js/stack.js`). The small props and the river's crests (`js/props.js`) were drawn for this game with [sprite-gen](https://github.com/aldegad/sprite-gen) by Alex Kim (Apache License 2.0), from the specs in `tools/props/` and `tools/crests/`. `stage-*.webp` and `maps.webp` are pictures of the maps taken from the game (`tools/build-stage.cjs`).

## fx/

The pictures in `fx/` are copied unchanged from Pokémon Showdown's client (`play.pokemonshowdown.com/fx/` in https://github.com/smogon/pokemon-showdown-client) by `tools/build-moveanims.js`. Showdown releases them as CC0 (public domain), so these can be reused freely. The move animations use them.

Showdown's `icicle.png`, `lightning.png` (Clint Bellanger, GPL or CC BY-SA 3.0), `rocks.png`, `rock1.png`, `rock2.png` (Gilad, GPLv3), `bone.png` and `icicle-pink.png` are not CC0 or not clearly so. They are not in this folder; the game downloads them from Showdown's repository when a move uses them.

## pfx/: the attacks' and effects' pictures

Baked by `tools/build-pixelfx.mjs` from [pixelfx](https://github.com/patch-gg/pixelfx) (commit 5294518, v0.3.1), whose effects are code that draws each frame; the tool renders the ones the game uses, recoloured where it says, without pixelfx's stand-in character. Each effect is a picture of its own (`pfx/frost.webp`), and a match fetches only those its Pokémon's moves use. They are:

- **Every match's own**, in colour: a critical hit's burst, the dust and cracks of a landing off a launch pad, the beam of a respawn or a recall home (blue and red) and the puff where a recall left from, the heal of a berry or a potion, the pillar of light of your level-ups, and the z's of a sleeping Pokémon.
- **The crossover fighters' attacks**: shots, beams, flames, slashes, blows, blasts, lightning, tornadoes, warps and auras, baked in greys so the game can paint each fighter's moves in their own colours.
- **The Pokémon's moves** (`js/movefx.js` says which effect each part of each move plays). In colour: water splashes, jets, crashing waves and geysers; frost breath, ice that shatters, snowflake bursts and ice spikes; electric zaps and thunderclaps, recoloured from pixelfx's blue to yellow; fire breath, flamethrowers and rings of fire; vine whips, leaf storms, healing blooms, thorns, acid, poison clouds, quakes, earth spikes, dirt bursts, shadow tendrils, feather bursts, blessings, and the stars and anger marks of status. In greys, painted in each move's type colours as the attacks are: hammer smashes, cleaves, whip cracks, scythe and spear sweeps, life drain, rune circles, shields, smites, falling stars and spore bursts.

No text and none of pixelfx's own font (`gallery/fonts`, not under this licence) is used. Several of the effects adapt Sprite Fusion's open-source pixel art VFX (https://www.spritefusion.com/pixel-art-vfx), by Hugo Duprez, under the same licence. Unlike the packs above, this one may be reused under its licence:

`moveicons.webp` holds the 64 effects a move's button can show, one frame of each at 32 by 32 pixels, cut from the pictures above by `tools/build-moveicons.cjs` (so under the same licence); the fist over the punch is drawn by the tool.

```
MIT License

Copyright (c) 2026 Patch
Copyright (c) 2026 Hugo Duprez

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Held item icons

The shop's and the Pokémon pages' held item icons are not in this folder. They are the item sprites of PokéAPI's sprite repository (`sprites/items/<item>.png` in https://github.com/PokeAPI/sprites), official game art, downloaded from it while playing and kept in Cache Storage like the cries (`js/main.js`, `itemIcoLoad`). Covert Cloak's is a larger render there, so the game shrinks it to the others' 30×30 and gives it a 1-pixel outline. Where a picture can't be downloaded, its two-letter code shows instead.

## Rebuilding

To rebuild these files, unzip each pack into a folder named after its itch.io page (for example `packs/serenevillagerevamped/`) and run:

```
python3 tools/build-art.py packs
python3 tools/build-vfx.py packs
node tools/build-towers.cjs   # towers-px.webp, from towers.webp
```

and for the `pixelfx*.png` (and `js/pixelfx.js`, which says where each frame is), from a clone of pixelfx:

```
node tools/build-pixelfx.mjs ../pixelfx
oxipng -o 2 --strip safe img/pixelfx*.png
node tools/build-moveicons.cjs   # moveicons.webp, from those, through the game served on port 8788
```
