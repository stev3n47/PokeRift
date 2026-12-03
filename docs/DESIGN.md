# PokeRift design

PokeRift is a 5 v 5 Pokémon battle arena in the style of a MOBA: three lanes and a jungle, towers that fall in order, and a core at the back of each base. You pick a base-form Pokémon, it levels up and evolves during the match, and its moves get stronger as it grows.

This document describes the whole game and what the first playable version (phase 1) already does. Numbers marked *(phase 1)* are what the code uses today; expect them to move with testing.

## The match

- **Teams:** 5 v 5 in the full game. Phase 1 plays 1 v 1, 2 v 2 or 3 v 3 on one lane against CPU Pokémon.
- **Length:** 10 to 15 minutes. Phase 1 offers 5, 10 or 15.
- **Win:** destroy the enemy core, or have more points when time runs out, whichever comes first. Equal points is a draw.
- **Final stretch:** in the last 2 minutes every point counts double (only in matches of 4 minutes or more).

## Map

*(phase 1)* One lane, 3600 × 1000 units, running left to right.

- **Bases:** blue spawns at x 170, red at x 3430, each with a radius of 175. Your base heals you; the enemy base hurts you.
- **Structures per side, front to back:** outer tower (x 1350, 3000 HP), inner tower (x 860, 3500 HP), core (x 430, 4500 HP). Red's are mirrored.
- **Order:** only a team's front structure can be damaged or scored at. The rest are shielded until the one in front falls.
- **River:** crosses the middle at x 1800, with a bridge on the lane.
- **Jungle:** above and below the lane.

Full game: three lanes (top, middle, bottom) each with an outer and inner tower, a shared core per team, and a larger jungle between the lanes.

## Points and energy

- Defeating things gives **energy** (◆), up to 50:
  - minion: 2;
  - small wild Pokémon: 3;
  - big wild Pokémon: 10;
  - the boss: 15 to every Pokémon on the team;
  - an enemy Pokémon: 4 plus half the energy it carried. The rest of what it carried is lost.
- **Scoring:** stand in the ring (radius 150) around the enemy's front structure.
  - It takes 0.5 s plus 2 ticks per energy carried, so a full 50 takes about 2.2 s.
  - A hit from an enemy Pokémon restarts it. Minion and tower hits do not.
- Each point also deals 40 damage to that structure, so scoring is the main way to push.

## Lane, minions and towers

- **Waves:** the first wave at 0:12, then one every 25 s.
- **Wave size:** 4 minions (2 melee, 2 ranged), plus 1 big minion for every enemy structure already destroyed.
  - Blue minions: Poliwag, Wingull, Poliwhirl (big).
  - Red minions: Rattata, Slugma, Raticate (big).
- **Towers** shoot the nearest target, minions first. They switch to an enemy Pokémon that hits one of their team's Pokémon while in range. Tower shots get stronger over the match.
- **Recall:** stand still for 3 seconds to return to base.
- **Respawn:** 4 s + 0.9 s per level.

## Wild Pokémon (the jungle)

*(phase 1)*

| Camp | Pokémon | Where | First spawn | Respawn | Reward |
|---|---|---|---|---|---|
| Small (2 per side) | Bunnelby ×2 | upper jungle | 0:30 | 60 s | 55 XP, 3 ◆ |
| Big (1 per side) | Ludicolo | lower jungle | 0:30 | 60 s | 160 XP, 10 ◆ |
| Boss | Snorlax | top of the river | 2:00 | 2 min | 320 XP and 15 ◆ to the whole team |

The boss slams the ground every fourth attack. Wild Pokémon return to their camp and heal if pulled too far.

Full game: legendary Pokémon as timed objectives (for example a mid-game legendary that buffs the team that defeats it, and a late-game one that pushes a lane), instead of being playable.

## Growing during the match

- **Levels 1 to 15.** XP to reach the next level grows by 60 each level: 100, 160, 220 and so on.
- **XP sources:** minions near you, wild Pokémon, enemy Pokémon (110 + 22 × their level, with 60% to helpers), and 1 per second while knocked out.
- **Evolution:** at the levels shown on each line's page. They come from the real evolution levels, scaled to the match:
  - second stage: level 3 to 7;
  - third stage: level 8 to 11;
  - lines that evolve without a level (stones, trade, friendship) get level 5 and 9.
  - When a line can branch (Eevee, Oddish, Poliwag, Slowpoke, Ralts and others), you choose the branch before the match.
- **Single-stage Pokémon** start at 85% strength and reach full strength by level 9.
- **Stats** come from the Pokémon's real base stats, scaled so lines of different total strength stay playable (a weak line gets up to +40%, a very strong one down to −20%), and grow 7.5% per level.

## Moves (the kit)

Each Pokémon has a basic attack, two moves and an Ultimate.

| Level | Unlock |
|---|---|
| 1 | Move 1 |
| 2 | Move 2 |
| 5 | Upgrade move 1: choose 1 of 2 stronger moves |
| 7 | Upgrade move 2: choose 1 of 2 |
| 9 | Ultimate |
| 11 | Move 1 + (20% more power, 15% shorter cooldown) |
| 13 | Move 2 + |

- The kit is built from the evolution line's real move pool, sorted by power.
  - You start with the two weakest.
  - The upgrade choices are the four strongest, paired so each pair has one strong and one stronger option.
- The **Ultimate** is the line's strongest move of its own type, turned into a big area attack (barrage, eruption, beam, blast, spray, charge, combo, fly, leap, burrow), or a team heal for support moves.
  - It charges from damage dealt and needs a full gauge.
- Every move has a shape: strike, combo, charge, shot, volley, beam, spray, blast, fly, leap, burrow, status, heal, shield, speed up or power up.
  - On a phone, moves aim at the nearest enemy Pokémon by themselves. On a computer, the mouse aims.
- **Damage:** power × 0.7 × attack ÷ defense × same-type bonus (1.2) × type effectiveness^0.6. Effectiveness is softened, and an immunity becomes ×0.5 instead of 0.
- **Status:** paralysis, sleep, freeze, burn and poison, all short.

## Classes

A line's class comes from its final form's stats and moves:

| Class | Strength |
|---|---|
| Attacker | Long-range damage, fragile up close |
| Defender | Very sturdy, holds the line |
| Speedster | Fast, hits hard, and hunts weakened foes |
| All-Rounder | Strong up close and hard to put down |
| Supporter | Heals, shields and slows to keep the team alive |

Classes change HP, defense, speed, basic-attack range and healing.

## CPU Pokémon

CPU Pokémon:
- retreat or recall when hurt;
- fight when they are stronger;
- score when they carry enough energy and the goal is clear;
- push towers while their minions tank;
- farm behind their wave and take jungle camps when the lane is quiet.

| Difficulty | Changes |
|---|---|
| Easy | Thinks slowly, misses often, scores at 30 ◆ |
| Normal | Scores at 20 ◆ |
| Hard | Reacts every few frames, rarely misses, always uses its Ultimate when ready, scores at 14 ◆ |

Dodging telegraphed moves is planned for Hard (the setting exists but the CPU does not use it yet).

## Cosmetics and items (later)

- **Styles:** cosmetic looks for your Pokémon.
  - First, the shiny sprites and alternate forms in the PMD Sprite Collab.
  - Then colour tints and effect trails (score, KO and recall effects).
  - Unlocked by playing. No stat changes.
- **Held items:** up to three per match, chosen before it starts.
  - Small stat bonuses or effects, such as more energy carried, faster scoring, or healing after a KO.
  - Icons from PokéAPI's item sprites.

## Phases

1. **One-lane test** *(this version)*:
   - towers, minions, scoring, the jungle and the boss;
   - levels, evolution, kits and Ultimates;
   - CPU teams;
   - phone and computer controls.
2. **Full map:** three lanes and jungle, 5 v 5, lane roles for CPU teammates, a bigger minimap, and pings. Tall grass that hides Pokémon inside it from the other team.
3. **Pick screen:** pick order with the CPU team, bans, and a class balance check.
4. **Styles and held items:** unlocks, a loadout screen, and saved progress.
5. **Legendary objectives** and map events.
6. **Online play.** The rules engine (`js/game.js`) is DOM-free and deterministic given a seed, so lockstep multiplayer and replays are possible. An authoritative server is the safer option against cheating.

## Engineering notes

- **Static site:** plain HTML, CSS and JavaScript files with no build step, served from GitHub Pages.
- **Scripts:** load in order and share globals: `data.js`, `game.js`, `assets.js`, `audio.js`, `fx.js`, `main.js`.
- **`js/game.js`:** the whole rules engine, at 60 ticks per second with a seeded random number generator. It touches no page elements, so `tools/sim.js` can run hundreds of CPU matches in Node to check balance.
- **Events:** the engine reports what happened (`S.ev`) as plain events (sounds, hits, level-ups, KOs). The page turns those into effects and sound.
- **Map art:** the map is built once per match from LimeZu's Serene Village 16×16 tiles (ground, lane, river, bridge, trees) and Cainos's Top Down Basic (base floors, spawn altars, standing stones). One tile pixel is two world units, close to the Pokémon sprites' pixel size. The river's open water, the fire totems at each base's gate and the team banners are animated live. Gusts of wind and falling leaves (from Foozle's Spire tileset) drift across whatever is on screen; they are cosmetic and use `Math.random`, so they never touch the simulation.
- **Towers:** Darlingames's pre-rendered mage towers (outer, inner, core), recoloured blue or red, with a six-frame crystal loop. Effects (a tower falling, tower-shot hits, level-ups, scoring coins, respawn dust, smoke over ruins) are dotPLAYS's Bastion Road sprite strips.
- **Move effects:** most of a move's look is drawn in code from its type (particles, trails, beams). On top of that, melee moves show a slash from Craftpix's elemental effects pack, turned to face the swing; Fire, Water, Ice, Poison and Flying use a slash in their own colours and the other types get one tinted to their colour as it is drawn. Fire and Water area moves raise a pillar of fire or a water geyser where each target lands, and big Fire and Water shots burst on hitting (King Master's Blazing and Tidal Arsenal samples, pixel art at the map's scale).
- **Fallback:** if the map sheets fail to load, the map is painted by hand; if the tower sheet fails, towers are drawn as shapes; without the slash sheet, melee moves draw their old arc. Each is swapped for the art once it arrives.
- **Art licences:** the repository is public, so every image in it can be downloaded by anyone. The itch.io packs in `img/` allow use in games but not passing the files on by themselves, so `img/CREDITS.md` says they are part of the game only, and `tools/build-art.py` keeps just the pieces the game draws. Check each new pack's page before adding it.
- **Staged for later:** the item icons (Cainos's RPG icon pack, LimeZu's RPG Arsenal), LimeZu's headgear and battlers were downloaded for held items and Styles (phase 4) but are not in the repository yet. So were ArslanEren-Dev's dungeon item sheets (CC0: potions, gems, berries, rings and amulets, four frames each), PonkPixels's growing grass tuft for phase 2's tall grass, and Foozle's Spire towers (CC0 pixel-art towers in three levels) in case the towers should match the pixel-art map.
- **Assets:** sprites, portraits, cries and move sounds are downloaded live. They are kept 30 days in the browser's Cache Storage, under the same cache name as Pokémon Arena, so the two games share downloads.
- **Downloads:** a rate limit or dropped connection pauses all downloads with a growing wait.
