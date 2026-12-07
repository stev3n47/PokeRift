# Crossover roster assets

Non-Pokémon fighters, sound effects and League of Legends UI art for the
multiverse crossover roster. The same folder is kept in both **pokemon-arena**
and **PokeRift**. Neither game loads anything from here directly.

The sheets still have their source's solid background colour and text labels
(Sonic Battle is on teal with "Idle", "Running" and so on).
`tools/cross/build.py` keys the background out, cuts the frames and writes the
playable crossover fighters to `cross/`, which is what the games draw (115 in
all): 71 from `anime/jump-ultimate-stars/` (every playable sheet except Dragon
Shiryū and Phoenix Ikki, whose assist-only sheets do not cut into frames); all
eleven `sega/sonic-battle/` characters (Emerl from `Emerl/`); Mega Man, Proto
Man, Bass and Duo from the Power Fighters sheets in `capcom/megaman/Classic/`
and Zero from `capcom/megaman/Zero/`; and the 28 `capcom/street-fighter-alpha-3/`
fighters (all but the Chun-Li X-ism, Cody knife and Sodom X-Ism variants).
Several Street Fighter sheets face left, and the build mirrors them.
`tools/cross/cross.json` says which sheet and frames each fighter uses.
Everything else here is still unused.

## What's here

### `lol/`: League of Legends icons (CommunityDragon)

From `raw.communitydragon.org`.

- `icons/`: 173 champion square portraits, 128×128 PNG, named by alias (`Ahri.png`).
- `spells/`: 9 Summoner's Rift summoner-spell icons, 64×64 PNG.
- `items/`: 691 in-store item icons, 64×64 PNG, named by item ID.
- `roster.json`: champion manifest (id, name, alias, title, roles).
- `champions.json`, `items/items.json`, `spells/summoner-spells.json`: raw
  CommunityDragon metadata.

### `capcom/`

- `megaman/`: 358 Mega Man sheets from Sprites INC (`sprites-inc.com`).
  The layout mirrors the site's `/files/` paths, so
  `megaman/EXE/EXE6/Navis/Aquaman_exe6.png` is
  `https://sprites-inc.com/files/EXE/EXE6/Navis/Aquaman_exe6.png`.
  - `Classic/`: Mega Man, Bass, Treble, Proto Man and Duo from Power
    Battles / Power Fighters, Mega Man from Marvel vs. Capcom, and the
    Robot Master boss and weapon sheets from `PowerB`, `PowerF` and
    `PowerBF`. 2-dir-flip.
  - `EXE/`: Battle Network 6. MegaMan.EXE (base, Beast Out, both Beast
    Overs, Full Synchro, battle effects), Proto Man and Bass (BN4–6), BN6
    Navis, Beast Out, Cross forms, chip attacks and mugshots. 4-dir top-down.
  - `Zero/`: Zero (all four Zero games), Omega, Copy X, X, the Four
    Guardians, plus Zero 3 bosses and mugshots. 2-dir-flip.
  - `*/MainCharacters/*.png`: one portrait per character.
- `street-fighter-alpha-3/`: all 31 fighters, from
  https://www.spriters-resource.com/arcade/streetfighteralpha3/. 2-dir-flip;
  the asset list suggests drawing them at about 0.55×.

### `anime/`

- `jump-ultimate-stars/`: 127 sheets from
  https://www.spriters-resource.com/ds_dsi/jus/: the playable cast (Luffy,
  Zoro, Sanji, Naruto, Sasuke, Kakashi, Ichigo, Rukia, Goku, Vegeta, Gohan,
  Piccolo, Gon, Killua, Yusuke and more), support Koma sheets, and each
  series' intro screen. 2-dir-flip. A few file names use long vowels
  (`Cygnus Hyōga.png`, `Tōshirō Hitsugaya.png`).
- `luffy-gear5/luffy_gear5_thecube513.png`: an 820×6864 custom sheet by
  **TheCube513**, from
  https://www.deviantart.com/thecube513/art/Luffy-Gear-5-Sprite-Sheet-957334150.
  The page asks for credit as "TheCube513 on DeviantArt" and states no other
  terms. Green background, Spanish labels (Parado = idle, Agache = crouch,
  Camina = walk, Salto = jump, Correr = run, Cubrirse = guard,
  Especial Rayo = lightning special).

### `sega/`: Sonic (Spriters Resource)

- `sonic-battle/`: 10 sheets (Sonic, Tails, Knuckles, Amy, Cream, Rouge,
  Shadow, Chaos 0, Chaos Gamma, Dr. Eggman), plus `Emerl/`, 9 sheets of
  Emerl copying each fighter. From
  https://www.spriters-resource.com/game_boy_advance/sonicbattle/.
- `sonic-advance-3/`: 18 sheets, including Super Sonic, Gemerl and the
  bosses. From https://www.spriters-resource.com/game_boy_advance/sonicadv3/.
- `sonic-mania/`: 35 sheets, including Super Sonic, Mighty, Ray, Metal
  Sonic, the Hard-Boiled Heavies and the bosses. From
  https://www.spriters-resource.com/pc_computer/sonicmania/.

### `indie/undertale/`: Undertale (Spriters Resource)

28 battle sheets (Sans, Papyrus, Undyne, Toriel, Asgore, Alphys, Mettaton,
Muffet, Flowey, Asriel, the monsters of each area, attack effects and the
battle menu), from https://www.spriters-resource.com/pc_computer/undertale/,
and `customs/`, 22 fan-made Deltarune-style battle sheets, from
https://www.spriters-resource.com/custom_edited/undertalecustoms/.

### `sounds/`: sound effects (sounds.spriters-resource.com)

Each folder keeps its ripper's readme.

| Folder | Pack | Ripper | Credit |
| --- | --- | --- | --- |
| `jus/` | 52 Jump Ultimate Stars battle sounds (hits, dashes, clashes) | MamonFighter761 | not required |
| `mega-man/` | 34 Mega Man (NES) effects (buster, warp, explosions) | Nai255 | not needed |
| `sonic-advance/` | 117 Sonic effects (rings, spin dash, homing attack), 18 MB of WAV | Mr Lange | not required, but appreciated |

## Licensing

Everything except `lol/` is fan-ripped or fan-made art and sound from
commercial games and series: Mega Man and Street Fighter (Capcom), Sonic
(SEGA), the Jump Ultimate Stars cast (Shueisha, Nintendo, Ganbarion and each
series' rights holders), One Piece (Eiichiro Oda / Shueisha / Toei
Animation) and Undertale (Toby Fox). None of it carries a redistribution
licence. `lol/` is Riot's art, usable for free non-commercial fan projects
under Riot's Legal Jibber Jabber policy, which asks for its notice on the
credits screen of any game that uses it.

That is a change from the CC0 / CC-BY art the rest of each repository uses
(listed in `docs/HOSTING.md` in pokemon-arena, and in `img/CREDITS.md` and
`sc/README.md` in PokeRift). The credits and READMEs of both games name the
sheets the crossover fighters use; update them when adding a fighter from
another sheet.
