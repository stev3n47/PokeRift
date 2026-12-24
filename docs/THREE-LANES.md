# Three lanes and a jungle, 5 v 5

The plan for phase 2 of [DESIGN.md](DESIGN.md): a full map with top, middle and bottom lanes, jungle between them, and five Pokémon a side. The one-lane map stays, as a quick mode for 1 v 1 to 3 v 3.

## The map

Decided in [ADR-0001](adr/0001-rift-map-and-structures.md): a square 3600 x 3600 map, diagonal like League of Legends.

- **Bases:** blue at the bottom left, red at the top right.
- **Lanes:** mid on the diagonal between them; top and bottom along the edges.
- **River and dens:** the river on the other diagonal, with a boss den in each half of it.
- **Jungle:** four triangles between the lanes and the river.
- **Structures:** Wild Rift's, with an outer tower, an inner tower, an inhibitor tower and an inhibitor in each lane, and a nexus that shoots.

On the Rift, coins work as gold and there is no energy ([ADR-0002](adr/0002-energy-on-the-rift.md)). The one-lane map stays as Skirmish, with energy scoring. Both run on one engine that reads the map as data, with a golden-master test guarding Skirmish ([ADR-0003](adr/0003-map-as-data.md)).

The sections below are the first plan. Where they differ from the ADRs (a horizontal layout, two towers a lane, energy scoring on every lane), the ADRs win.

## Rules that change

- **Lanes as paths.** A lane is a polyline of points from the blue base to the red base. Minions walk it point by point, and "ahead" and "behind" become distance along the path instead of x.
- **Towers per lane.** Each tower has a lane and an order (0 outer, 1 inner). `frontOf(S, team)` becomes `frontOf(S, team, lane)`.
- **Scoring:** at the front tower of any lane, so every lane has a goal ring. Points still damage that tower.
- **The core:** exposed once any lane's inner tower has fallen, like League of Legends' nexus behind an inhibitor. Its ring scores too.
- **Minion waves:** one wave per lane, with each lane's big minions coming from its own breaches.
- **Bosses:**
  - Boss A (top river) is today's Snorlax and its team buff: scoring twice as fast and impossible to stop.
  - Boss B (bottom river) gives a different buff, for example a stronger wave in every lane for 60 s. Legendary objectives stay for phase 5.
- **Jungle buffs:** in each quadrant the big wild Pokémon gives its killer a buff, as the blue and red buffs do in League of Legends. One shortens cooldowns and one adds a slow to basic attacks.
- **Economy:** energy, XP and coins are tuned again for 5 v 5. Last hits are split across more teammates, and a jungler earns from camps, not minions. The CPU sim decides the numbers, as it did for the comeback rules and the shop.
- **Match length:** 15 minutes by default (10 and 20 also offered), since the map is bigger.

## Rendering and screens

- (Done, and replaced in v134 by `js/ground.js`.) `bakeTiles`: draw each lane as a dirt road along its polyline (corner tiles at the turns), the river with a bridge wherever a lane crosses it, two boss dens, and four jungle quadrants with their camps. Today the lane, river, bridge and forest edges are placed from `MAP.LY` and `MAP.RX`. They need to come from the map data.
- `drawRiver` and `scars.js` use `MAP.LY` and `MAP.RX`. They need to read the map data too.
- **Minimap:**
  - shaped to the map (8 : 5 instead of 18 : 5);
  - three lanes, the river, the camps and the towers;
  - tap or drag it to look elsewhere, and release to snap the camera back.
- **Edge arrow:** the arrow added for scoring points to the nearest ring you can score at.
- **Pings:** "on my way", "danger" and "attack here" from a long press on the minimap. CPU teammates react to them.
- **Scoreboard and pick screen:** ten rows. A pick screen with lane roles (top, mid, bottom, jungle, support) and the CPU picking the rest.

## CPU Pokémon

The biggest piece of work. Today every CPU plays the one lane with a little jungling (`aiInput`: modes `lane` and `back`, `nearestCamp` within 1100).

- **Roles:** each Pokémon gets a role from its class. Defenders and All-Rounders take top, Attackers mid, an Attacker and a Supporter bottom, and a Speedster or All-Rounder jungle. Your pick takes the role you choose.
  - Since v44 the CPUs on a side take the open roles in the way that fits their classes best overall (a score per class and role, `ROLE_FIT`, summed over the team), and the menu drafts CPU teams one Pokémon per role, of a class that fits it.
- **Laners:** today's lane logic, with "my lane" in place of "the lane".
- **Jungler:**
  - clears camps on a route, then helps (ganks) the lane where an enemy is low or pushed far;
  - takes a boss with the team when it is up and enough allies are near.
- **Roaming:** a laner whose lane is pushed in, or whose outer tower is down, goes where the team needs it: a fight, a boss or a weak lane.
- **Team decisions:** a few shared calls each second. Group for a boss, defend a tower under attack, push with the boss buff. This replaces each CPU deciding alone.
- **Vision:** fog of war and tall grass (phase 4 and 7). The CPU plays fair: it only counts the enemies its team can see.

## Performance

- The sim's hot loops (`separate`, `enemiesIn`, `pickTarget`) check every unit against every other. At about 90 units that is about 4,000 pairs a tick, against about 500 today, still small. If the sim's ms per match grows more than 3 times, add a coarse grid (256-unit cells) for neighbour lookups.
- Drawing: only what is on screen (the `seen` checks), and that is no more than today.
- Budget: 5 ms per frame on a mid-range phone with 10 Pokémon in one fight. Check with the soak test, and in WebKit for iOS.

## Phases

Each phase ships on its own and leaves the game playable.

1. **The map as data.** Move the lane, towers, bases, camps and river into a map description (`MAPS.one`). Lanes become polylines, and minions, towers, scoring, the AI, the art bake, the minimap and arena damage all read from it. The one-lane map plays exactly as before. Check: `tools/sim.js` gives the same results with the same seeds.
2. **The three-lane map** (done):
   - Geometry, art, minimap and camera.
   - Structures and waves per lane, inhibitors, the nexus, super minions and the final push (ADR-0001). No energy scoring (ADR-0002).
   - A map choice in the menu (Skirmish or the Rift), 3 v 3 to 5 v 5, 10 to 20 minutes, and your role.
   - Simple CPU lane assignment by role, so it is playable.
   - Rule tests (`tests/rift.test.js`) and balance runs (ADR-0001).
3. **CPU roles** (done): laners hold their lane; team calls (`teamCalls` in `js/game.js`, twice a second a team) send the jungler and up to three teammates to a boss, group the team on its best lane with Snorlax's buff, in the final push or two Pokémon up from minute 7, pull one teammate (or, against three attackers, the whole team) to a structure under siege, and send the jungler to gank a hurt or overextended laner near it. Since v54 the plan is the best-scoring candidate, weighed by the team's personality (docs/DESIGN.md, CPU Pokémon). Check, 12 CPU matches of 5 v 5 over 15 minutes:

   | | Without calls | With calls |
   |---|---|---|
   | Matches ending at a nexus | 0 of 12 | 6 of 12 (minutes 8 to 14.5) |
   | Both bosses fought | every match | every match |
   | Share of time a team has nobody on a lane (top / mid / bottom) | 19% / 9% / 15% | 34% / 20% / 27% |

   Lanes are emptier because the team groups, as in League of Legends' middle game; no lane stays empty once a call ends, since its laner goes back. Tests: the `calls:` tests in `tests/rift.test.js`.
4. **Jungle content** (done):
   - **Walls:** thickets on a 60-unit grid (`buildWalls` in `js/maps.js`), made from value noise, so the same in every browser, and mirrored across the diagonal. Lanes, the river, bases and camps stay open, and pockets that can't be reached from a base are filled. Units slide along them (`wallPush`). CPU Pokémon find paths with A* (`findPath`, `route`), kept for a second and a half. Narrow strips along the map's edge and dead ends one cell wide are filled in, the river's corner pockets are forest, and the river itself is shallow: Pokémon wade through it (drawn with ripples at their feet). Pushing apart a crowd, a leap's landing and dropped orbs never end inside a wall: a leap aimed into a thicket lands at the last open ground short of it, worked out when it is cast so the warning circle shows the real spot (leaping over a thin thicket or the deep river is allowed). Minions keep to their lane: they never chase anything more than 220 off it, and walk back to it around the thickets. Wild Pokémon walk home around them too, and one held in place while chasing (shot at from across a thicket or the river) gives up after a second and a half, then heals on the way home and ignores hits for three seconds.
   - **Tall grass:** seven patches a side (`brushDefs`). A Pokémon inside one can't be seen or targeted from outside it, by an enemy Pokémon, a tower, a minion or a wild Pokémon, unless an enemy Pokémon is in the same patch (or a tower or minion stands in it). Attacking shows you for a second (`hidden`). Until v58 an enemy within 160 units saw in, and towers, minions and wild Pokémon ignored the grass altogether. Areas still hit whoever is in them. Your own Pokémon looks see-through while it is hidden, and an open eye over it means the other team can see it. Check (v58, 12 CPU 5 v 5 matches before and after): matches end a little sooner, median 10.3 minutes against 11.9, every one at a nexus but one.
   - **Buff camps:** blue (Ludicolo's camp) and red (Magmar's), one of each in each jungle (`RIFT.camp`). The killer gets 90 s: blue, move cooldowns run a third faster; red, basic attacks burn for 3 s (3 + 1.1 × level twice a second) and slow by 18%. A KO passes it on, for what was left and at least 30 s. They come back 3 minutes after they fall.
   - **Pings:** tap the minimap, or press G at the cursor (`ping`). On an enemy structure it means attack; on your own, defend; on a boss that is up, take it; anywhere else, "on my way". CPU teammates take the first three as the team's plan; for the player's "on my way" the two nearest come to the spot for 15 s (when the team has no plan of its own, other than a push).

   Check, the same 12 matches as phase 3:

   | | Phase 3 | Phase 4 |
   |---|---|---|
   | Matches ending at a nexus | 6 of 12 | 7 of 12 (minutes 9.7 to 14.7) |
   | Buffs taken, each colour, per match | none | 9 to 19 (with hand-overs) |

   Tests: `maps.test.js` (wall symmetry, reachability, collision, paths) and the `tall grass:`, `buff camps:` and `pings:` tests in `tests/rift.test.js`. Performance: about 20 s of CPU for a 15-minute 5 v 5 match in Node, against 14 s before the walls; `wallPush` is 9% of it.
5. **Balance and polish** (done):
   - **Sides:** 24 seeds, each played twice with the teams swapped (48 matches). At first, when a match's result followed the side rather than the lineup, blue won 7 of 10 such pairs; blue's units always acted first in a tick. On the Rift each side now goes first every other tick (`step`). After that change, the lineup decides 16 of 24 pairs, the side 8 (blue 2, red 6), and over all 48 matches blue wins 20 and red 28, within chance (p ≈ 0.3). 26 of 48 end at a nexus, median minute 9.7.
   - **Phone frame time** (Chromium, CPU slowed 4 times, minute 6 of a 5 v 5 match, about 90 units): render 6.9 ms on average and 9.3 ms at the 95th percentile, after copying only the part of the painted map in view (it was 7.1 and 13.8); frames over 34 ms fell from 15 in 400 to 1. Unslowed: 1.5 ms. Headless Chromium draws in software, so a phone's GPU does better.
   - **Screens:** the role row on the pick screen, and the ten-row scoreboard, checked in portrait at 390 × 844. On narrow screens the level sits under the name, so names show in full.
   - **Review fixes:** enemies in tall grass can't be picked by tap, by the weakest-target option or by a CPU's gank; the see-through look in tall grass now shows; a pinged defence takes the nearest four and ends when the structure falls; a KO puts out the red buff's burn.
6. **More to do in the jungle** (after play-testing: clearing was too easy, and the shop button did nothing on phones):
   - **Shop on phones:** the battle screen's touch handler swallowed taps on the coin bag; it now lets them through, and the first coins earned show a hint ("Tap ₽ to open the shop").
   - **Tougher camps** (`RWILD`): the Rift's wild Pokémon have their own health, attack and defence, growing each minute, and pay in coins. Camps are packs (three Bunnelby, three Spearow, two Toxicroak that attack from range), a big one alone (Graveler), the buff camps, and Krabby as the river crabs. Hitting one brings the whole pack (`hurt`). Laners leave camps to their jungler (`aiInput`) unless the team has none, since laners helping had made clears trivial.
   - **Smite** (`SMITE`, `smite`, `smiteTarget`; the bolt button or V): the jungler's alone. 420 + 30 × level to a wild Pokémon or minion within 520, healing 8% on a wild one, every 40 s. The CPU keeps it to finish a boss, buff, crab or big camp, or to steal one.
   - **Companion** (`PET`): grows by one for each wild Pokémon its jungler defeats (a buff 2, a crab 3). From the start the jungler deals 1.3 times damage to wild Pokémon and takes 0.8 times from them; at 12 and 30, more, and Smite's wait shortens. Fully grown, Smite can hit an enemy Pokémon (110 + 14 × level) and slows it by 30% for 2 s.
   - **River crabs:** two in the river from minute 1:30, back 2:30 after they fall. They wander and never fight back. The team that takes one gets a shrine there for 60 s (`SHRINE`) that speeds teammates within 380 and sees into tall grass within 700.

   Check, 6 CPU matches: at minute 5 junglers are level 6 to 10 against laners' 7.4, with about as many coins; 13 to 22 Smites a match (a boss 1 to 4 times, Pokémon 1 to 5); 2 to 6 crabs taken; junglers finish clears before minute 6 at 0.59 to 0.87 of their health on average (lowest 0.11), and none fell to wild Pokémon. Sides, the 48 matches of phase 5 again: the lineup decides 18 of 24 pairs, the side 6 (blue 1, red 5); blue wins 20 and red 28; 19 of 48 end at a nexus. Tests: the `jungle:` tests in `tests/rift.test.js`.
7. **Fog of war** (`VISION`, `updateVision`, `hidden` in `js/game.js`; `drawFog` in `js/main.js`):
   - A team sees within 700 of its Pokémon, 450 of its minions, 800 of its towers and inhibitors, 1000 of its nexus, and 700 of a crab shrine it holds. Worked out every 3 ticks. Walls don't block sight; tall grass still hides as before.
   - Enemy Pokémon, minions and wild Pokémon out of sight are hidden and can't be targeted, by a player or a CPU: `hidden()` is the one check that targeting, team calls and ganks already used. A Pokémon that hits a unit is shown to that unit's team for a second.
   - On screen: a dark veil outside your team's sight (skipped when one source sees the whole view, which is usual, since a Pokémon sees about a screen's width), and effects, shots and areas from unseen enemies are not drawn. The minimap dims the fog ten times a second and marks where an enemy was last seen for five seconds.
   - Render cost (Chromium, minute 3 of a 5 v 5): 1.4 ms a frame against 1.0 ms without fog.
   - Check, the 48 side-swapped matches of phase 5 again: blue 24, red 24; the lineup decides 22 of 24 pairs; 27 of 48 end at a nexus (19 before), the CPU no longer reacting to enemies it can't see. Tests: the `fog:` tests in `tests/rift.test.js`.
8. **Rayquaza and map events** (`LEGENDARY`, `legendTick`, `EVENTS`, `mapEvents` in `js/game.js`; `drawWeather`, `drawLoot` in `js/main.js`):
   - **Rayquaza:** two thirds of the way through a match (minute 10 of 15), after a minute's warning, Snorlax leaves its den for good and Rayquaza comes down there: 8000 health and 420 a minute, the toughest fight on the map. The team that takes it gets 160 coins each and its blessing for 2:30: its minions hit 1.6 times as hard and take 0.6 times the damage, and its Pokémon hit structures 1.4 times as hard. It comes back 5 minutes later. CPU teams call it before Snorlax and the dragon, with at least four fit Pokémon (or the whole team, if smaller), and push with the blessing. On screen: blessed units have a green ring, and the boss bar and minimap show its timer.
   - **Map events:** from minute 3, every 2:30, one of five, never the same twice in a row, announced ten seconds before and not started in the last 30 seconds of a match. Rain (a minute): Water moves 30% stronger, Fire 30% weaker; harsh sunlight, the reverse. Sandstorm: Pokémon that aren't Rock, Ground or Steel lose 0.6% of their health a second, not below 30%, and see 0.8 times as far. Thick fog: everyone sees 0.55 times as far. Pay Day (45 s): ten piles of 30 coins along the river, for whoever walks over them first; CPU Pokémon go for a pile within 650 when no enemy they see is nearer. Each has its own look: rain streaks, a warm or sandy tint, a haze.
   - Check, 6 CPU matches: Rayquaza taken in 5, between minutes 10.6 and 12.3; Pay Day piles taken 9 or 10 of 10 from minute 5.5, but 1 of 10 at minute 3, when laners hold their lanes. The 48 side-swapped matches again: the lineup decides 16 of 24 pairs, the side 8 (blue 2, red 6); blue wins 20, red 28; 33 of 48 end at a nexus (27 before), median minute 10.6; of the 35 still going at minute 10, 30 took Rayquaza. Tests: the `legendary:` and `events:` tests in `tests/rift.test.js`. Options `legend: false` and `events: false` turn them off.

9. **Berries and launch pads** (v47; `BERRY`, `berries`, `PAD`, `pads`, `padFor` in `js/game.js`; `berryDefs`, `padDefs` in `js/maps.js`; `drawBerries`, `drawPads` in `js/main.js`):
   - Berry bushes: two in the river, at the jungle entrances halfway between the dens and the middle (1300, 1300 and 2300, 2300), and two in each jungle. They work as on Skirmish ([DESIGN.md](DESIGN.md)): 15% of max HP to a hurt Pokémon that walks over a ripe one, a new berry 75 s later.
   - Launch pads: three in each base, one toward each lane, each landing just behind that lane's outer tower (blue's at 330, 1300 on top, 1300, 2300 in mid and 2300, 3270 at the bottom; red's turned to match). The flight takes 0.9 s and you can't be hit on the way.
   - Check (v47, CPU 5 v 5, 4 matches of 15 minutes and the 39-match balance run): about 16 berries eaten and 120 pad jumps a match. KOs a match went from 44 to 54, while matches lasted about as long (12.2 minutes against 11.9) and 72% still ended on a nexus.

## Questions settled

- **Layout:** diagonal, like League of Legends (the owner).
- **Structures:** Wild Rift's: three towers and an inhibitor a lane, and a nexus that shoots (delegated, ADR-0001).
- **Energy:** none on the Rift; coins are gold (recommended, ADR-0002; to revisit after play-testing).
- **Length:** 15 minutes by default (the owner).
