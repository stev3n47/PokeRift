# Image credits

Every image in this folder, except `fx/`, comes from a free asset pack on itch.io. The files here are trimmed, scaled or recoloured copies, cut by `tools/build-art.py`, and they are here only as part of PokeRift.

They are not open for reuse. To use any of this art in something else, download the pack from its own page and follow that pack's licence.

| File | Pack | Author | What it is in the game |
|---|---|---|---|
| `serene-village.png` | [Serene Village (revamped)](https://limezu.itch.io/serenevillagerevamped) | LimeZu | Grass, the lane, river, bridge, camps, the boss's den, trees, bushes, rocks and flowers (the 16×16 sheet without the houses) |
| `serene-waves.png` | [Serene Village (revamped)](https://limezu.itch.io/serenevillagerevamped) | LimeZu | The river's moving water |
| `cainos-props.png` | [Pixel Art Top Down - Basic](https://cainos.itch.io/pixel-art-top-down-basic) | Cainos | The spawn altars, lanterns, standing stones, boulders and tower rubble |
| `cainos-stone.png` | [Pixel Art Top Down - Basic](https://cainos.itch.io/pixel-art-top-down-basic) | Cainos | The stone floor of each base |
| `towers.webp` | [Stylized 2D Pre-Rendered Tower Defense Pack](https://darlingames.itch.io/stylized-2d-pre-rendered-tower-defense-pack-3d-quality-sprite-sheets-json) | Darlingames | The towers and cores: the three mage towers, recoloured blue and red, half size |
| `orbs.webp` | [Stylized 2D Pre-Rendered Tower Defense Pack](https://darlingames.itch.io/stylized-2d-pre-rendered-tower-defense-pack-3d-quality-sprite-sheets-json) | Darlingames | Tower shots (the magic orb, recoloured blue and red) |
| `fx.webp` | [Bastion Road (HD isometric tower defense tileset)](https://dotplays.itch.io/bastion-road-hd-isometric-tower-defense-tileset) | dotPLAYS | Effects: a tower falling, tower-shot hits (recoloured per team), level-up sparkle, coins when scoring, dust on respawn and recall, smoke over ruins |
| `totems.png` | [Fire Totem (free)](https://creativekind.itch.io/fire-totem-free) | CreativeKind | The fire totems at each base's gate (blue flames for blue, the normal ones for red) |
| `banners.png` | [Free Fields Tileset for Tower Defense](https://free-game-assets.itch.io/free-fields-tileset-pixel-art-for-tower-defense) | Free Game Assets (craftpix.net) | The waving team banners behind each base (recoloured) |
| `ambient.png` | [Spire - Tileset 1](https://foozlecc.itch.io/spire-tileset-1) | Foozle (CC0) | Gusts of wind and falling leaves drifting across the map |
| `slashes.webp` | [Free Elemental Attack Effects 2D Pack](https://free-game-assets.itch.io/free-elemental-attack-effects-2d-pack) | Free Game Assets (craftpix.net) | The slash when a Pokémon uses a melee move: fire, water, lightning, poison, wind and gold slashes, tinted for the other types |
| `arsenal.png` | [Blazing Arsenal](https://tiny-world-king-master.itch.io/blazing-arsenal-fire-vfx-icon-pack) and [Tidal Arsenal](https://tiny-world-king-master.itch.io/tidal-arsenal-water-vfx-icon-pack) (free samples) | King Master | Fire and Water moves: the pillar of fire and the water geyser where an area move lands, and the bursts when a big shot hits |
| `vfx.png` | [Pixel VFX Essentials](https://icemaan.itch.io/pixel-vfx-essentials) | IceMaan | Pixel-art hit sparks for each type (some recoloured), flames and smoke on burning towers, burning ground after big fire blasts, falling rocks, level-up arrows, heal crosses, KO stars, the recall flash and the orb pickup ring. Cut by `tools/build-vfx.py` |

## fx/

The pictures in `fx/` are copied unchanged from Pokémon Showdown's client (`play.pokemonshowdown.com/fx/` in https://github.com/smogon/pokemon-showdown-client) by `tools/build-moveanims.js`. Showdown releases them as CC0 (public domain), so these can be reused freely. The move animations use them.

Showdown's `icicle.png`, `lightning.png` (Clint Bellanger, GPL or CC BY-SA 3.0), `rocks.png`, `rock1.png`, `rock2.png` (Gilad, GPLv3), `bone.png` and `icicle-pink.png` are not CC0 or not clearly so. They are not in this folder; the game downloads them from Showdown's repository when a move uses them.

## Rebuilding

To rebuild these files, unzip each pack into a folder named after its itch.io page (for example `packs/serenevillagerevamped/`) and run:

```
python3 tools/build-art.py packs
python3 tools/build-vfx.py packs
```
