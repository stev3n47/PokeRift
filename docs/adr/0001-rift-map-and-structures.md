# ADR-0001: The Rift: a diagonal three-lane map with Wild Rift structures

**Status:** Accepted
**Date:** 2026-12-04
**Deciders:** the owner (map shape, match length, "closer to League of Legends"), Claude (structure details, delegated)

## Context

The game has one horizontal lane (3600 x 1000) with an outer tower, an inner tower and a core a side, for 1 v 1 to 3 v 3. The owner wants a full map: top, middle and bottom lanes with jungle between them, 5 v 5, laid out like League of Legends. Matches should last 15 minutes by default.

Forces at play:

- **Phones first.** The screen shows about 1560 x 940 world units in landscape, or about 780 x 1700 in portrait. Long walks feel slow on a phone, and the minimap has to read at 200 px wide.
- **Match length.** League of Legends on PC lasts about 30 minutes. Wild Rift, its phone version, lasts about 15 to 18. It gets there with fewer structures and a nexus that shoots.
- **Existing code.** Towers, minions, scoring and the AI assume one straight lane at `MAP.LY` (see ADR-0003).

## Decision

### Layout

A square map, 3600 x 3600 world units, the same for both teams reflected across the river (the diagonal from the top-left corner: (x, y) to (y, x)). Each team's top lane is the other's top lane, as on League of Legends' map. (The first draft of this record said point symmetry, which would make one team's top the other's bottom; reflection was chosen when the map was built.)

- **Bases:** blue at the bottom left, red at the top right. Each base is a fountain, where Pokémon appear and heal, in the corner, with the nexus in front of it.
- **Lanes:**
  - Mid runs diagonally between the nexuses, about 3600 long.
  - Top leaves the blue base upward, runs along the left edge, turns along the top edge and enters the red base, about 5400 long. Bottom mirrors it through the bottom-right corner.
  - The turns are cut at 45 degrees, so minions take them smoothly.
- **River:** the other diagonal, from the top-left corner to the bottom-right corner. It crosses mid at the centre and each side lane at its corner.
- **Bosses:** one den on the river in each half. Top half: the boss that buffs the whole team (today's Snorlax), as Baron does. Bottom half: a second boss whose buff stacks for the rest of the match, as the dragon does.
- **Jungle:** the four triangles between the lanes and the river. Each has a buff camp (a big wild Pokémon) and two small camps.

### Structures

Each lane has an **outer tower, an inner tower, an inhibitor tower and an inhibitor**, which fall in that order. The **nexus** is the base structure: it shoots like a tower and has no towers of its own (as in Wild Rift).

- **Gating:** only the front standing structure of each lane can be damaged. The nexus can be damaged once any of its team's inhibitors is down.
- **Inhibitors** don't attack. One rebuilds 3 minutes after it falls, with half its health. While it is down, every wave in that lane has a super minion in place of a melee minion.
- **Towers** keep their current targeting: minions first, then a Pokémon that hits an enemy Pokémon in range. Tower shots at the same Pokémon grow 25% stronger each time, up to double, and reset when the target changes.
- **Win:** destroy the nexus. At the 15-minute cap (the default; 10 and 20 can be chosen), the team with more structures destroyed wins, then more KOs, then more coins earned. Otherwise it is a draw.
- **Last two minutes:** every lane gets a super minion each wave, so a close match leans toward a nexus kill instead of a tie-break.

## Options considered

### Layout A: horizontal, three lanes (the first plan)

| Dimension | Assessment |
|---|---|
| Complexity | Medium: lanes are straight lines, and the art keeps its horizontal tiles |
| Phones | Good in landscape. Portrait shows a lot of jungle above and below |
| Familiarity | Unlike League of Legends: lanes are parallel and top and bottom are as short as mid |
| Fairness | Mirror symmetry, simple |

### Layout B: diagonal, like League of Legends (chosen)

| Dimension | Assessment |
|---|---|
| Complexity | High: lanes are polylines, and the art needs diagonal roads and a diagonal river painted by code, not laid as tiles |
| Phones | Works either way up: the camera follows you and the map is square |
| Familiarity | The layout League of Legends players know: long side lanes, short mid, a river between two dens |
| Fairness | Reflection across the river: both sides share the same top lane and the same bottom lane, as in League of Legends |

### Structures 1: two towers a lane plus the core

Fewest structures (7 a side), so matches are short. Unlike League of Legends, which the owner asked to get closer to.

### Structures 2: League of Legends on PC: three towers and an inhibitor a lane, two nexus towers

16 structures a side. With our tower health, matches would run well past 15 minutes, and nexus towers add a stage nobody misses on a phone.

### Structures 3: Wild Rift: three towers and an inhibitor a lane, and a nexus that shoots (chosen)

13 structures a side, with the same order of play as League of Legends. Built for matches of about 15 minutes on a phone.

## Trade-off analysis

The diagonal layout costs more up front in art and path following than the horizontal one. In return it gives what the owner asked for, and the path following is needed anyway: a horizontal three-lane map would still need bent lanes into the bases. Wild Rift's structures keep League of Legends' order of play while fitting a 15-minute match.

## Consequences

- Easier: adding maps later. Lanes, structures and camps become data (ADR-0003).
- Harder:
  - The art is painted by code, so its quality depends on the painter (dithered pixel edges in the style of `scars.js`).
  - With 10 Pokémon, three lanes and 26 structures, roughly three times as many units are active. The sim and drawing must stay inside the performance budget in [THREE-LANES.md](../THREE-LANES.md).
- To revisit after balance runs:
  - the inhibitor rebuild time;
  - structure health, tuned so a 15-minute match ends at a nexus in about half of CPU matches;
  - the tie-break order.

## Balance runs (phase 2)

Structure health was swept with `tools/sim.js --map rift` and scratch runs, 5 v 5 CPU matches over 15 minutes, 6 seeds each:

| Structure health | Tower damage to minions | Nexus endings | Structures destroyed a match (both sides) |
|---|---|---|---|
| 100% | 42% of a minion's health | 0 of 6 | 6 to 11 |
| 70% | 42% | 1 of 6 | 6 to 10 |
| 50% | 42% | 1 of 6 | 11 to 14 |
| 80% | 30% or 22% | 0 of 6 | 7 to 12 |

Health and tower damage move the result very little. Matches stall because CPU Pokémon each play their own lane and never group to push, not because structures are too tough. Shipped: 80% of the first numbers (outer 2700, inner 3000, inhibitor tower 3400, inhibitor 2400, nexus 4400), so a grouped push by players can finish a lane. Reaching nexus endings in about half of CPU matches moves to phase 3 (CPU roles and team calls: group after a boss, push with the buff, defend a lane under siege), where it is the check for that phase.

### After phase 3 (CPU team calls)

With the CPU grouping for bosses and pushes, the same structure health gives 6 nexus endings in 12 matches. Two more changes came out of those runs:

- **Snorlax first appears at minute 8** (was 5), as Wild Rift's Baron comes at 10 of a 15 to 18 minute match. At minute 5 its buff decided matches by minute 8.
- **Pushing on numbers waits until minute 7.** Before that, winning a fight sends the team back to its lanes.

A 6500-health nexus (instead of 4400) changed no result: once a team reaches the nexus with a lead it falls either way, so the nexus kept its health.

## Action items

1. [x] Map data for the Rift (ADR-0003), with the geometry above.
2. [x] Lanes as paths, so minions follow polylines; structures per lane; inhibitors with rebuild and super minions; a shooting nexus; tower shots that grow stronger.
3. [x] Win rules: nexus, cap, tie-break, last two minutes.
4. [x] Art, minimap and camera for a square map.
5. [x] Balance runs in `tools/sim.js --map rift` (above). Nexus endings: phase 3.
