# Pokémon sprites and portraits

A copy of the files PokeRift uses from the **PMD Sprite Collab** (https://sprites.pmdcollab.org,
https://github.com/PMDCollab/SpriteCollab), by its many artists, shared under the Creative Commons
Attribution-NonCommercial 4.0 licence ([LICENSE.md](LICENSE.md)). Entries credited to CHUNSOFT are official
Pokémon Mystery Dungeon sprites.

- `sprite/<dex>/`: each Pokémon's `AnimData.xml` and the six sheets the game draws (Walk, Idle, Attack, Shoot, Charge,
  Hurt, or the ones they copy), the extra ones it has of Sleep, Faint, Pose, Nod and Eat (Sleep nearly every Pokémon, the
  others about one in five), with `credits.txt` naming the artists; `sprite/<dex>/0000/0001/` (or the form's `0001`)
  holds the shiny sheets.
- `portrait/<dex>/Normal.png`: the portrait; `portrait/<dex>/Ult.png`, where there is one, is the fiercer face the
  Ultimate cut-in shows: the Sprite Collab's `Determined.png`, else its `Shouting.png` or `Angry.png`, renamed.
- `credit_names.txt`: artists' names, which the game shows on each Pokémon's page.

The PNGs were losslessly recompressed (oxipng); the pictures are unchanged. Rebuild or add Pokémon with
`node tools/build-sc.js` (see the main README). Pokémon and all related names © Nintendo, Creatures Inc. and GAME FREAK inc.
