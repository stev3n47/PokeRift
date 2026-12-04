# Three lanes and a jungle, 5 v 5

The plan for phase 2 of [DESIGN.md](DESIGN.md): a full map with top, middle and bottom lanes, jungle between them, and five Pokémon a side. The one-lane map stays, as a quick mode for 1 v 1 to 3 v 3.

## The map

Horizontal, like the one-lane map, so it still reads well on a phone held either way. Bases sit at the middle of the left and right edges. Mid runs straight between them. Top and bottom leave the base, turn, run along the edge and turn back into the enemy base, like League of Legends' side lanes laid flat. A river runs top to bottom through the middle, with a boss den in it between each pair of lanes.

```
 0                              x                              4800
 0 +------------------------------------------------------------+
   |  /=========== top lane ======|=======================\     |
   | //  T1                       ~                     T1 \\   |
   | ||      NW jungle            ~        NE jungle       ||   |
   | ||  T2       (camps)     [ Boss A ]     (camps)    T2 ||   |
 y |[B]==T2====T1============ mid ~ lane ============T1====T2==[R]|
   | ||  T2       (camps)     [ Boss B ]     (camps)    T2 ||   |
   | ||      SW jungle            ~        SE jungle       ||   |
   | \\  T1                       ~                     T1 //   |
   |  \=========== bottom lane ===|=======================/     |
3000 +------------------------------------------------------------+
   B, R: bases with the cores.  T1: outer towers.  T2: inner towers.  ~: river.
```

| | One lane (now) | Three lanes |
|---|---|---|
| World size | 3600 x 1000 | 4800 x 3000 |
| Baked art | 1800 x 500 px, 0.9 MP | 2400 x 1500 px, 3.6 MP (14 MB). Safari's limit is 16.7 MP per canvas, so this fits. It could be cut into 512 px tiles if memory is short on older phones |
| Lanes | 1, straight | mid straight (about 4200 long); top and bottom about 5400, with two turns each |
| Structures a side | outer, inner, core | an outer and inner tower in each lane, and one core |
| Camps | 2 small, 2 big, 1 boss | in each of the 4 quadrants: 2 small and 1 big; 2 river bosses |
| Pokémon | 2 to 6 | 10 |
| Units alive at once | about 20, at most 31 (measured in 3 v 3 CPU matches) | about 60, at most about 90 (estimate: 10 Pokémon, 18 towers, 14 wild Pokémon, and minion waves in 3 lanes) |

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

- `bakeTiles`: draw each lane as a dirt road along its polyline (corner tiles at the turns), the river with a bridge wherever a lane crosses it, two boss dens, and four jungle quadrants with their camps. Today the lane, river, bridge and forest edges are placed from `MAP.LY` and `MAP.RX`. They need to come from the map data.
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
- **Laners:** today's lane logic, with "my lane" in place of "the lane".
- **Jungler:**
  - clears camps on a route, then helps (ganks) the lane where an enemy is low or pushed far;
  - takes a boss with the team when it is up and enough allies are near.
- **Roaming:** a laner whose lane is pushed in, or whose outer tower is down, goes where the team needs it: a fight, a boss or a weak lane.
- **Team decisions:** a few shared calls each second. Group for a boss, defend a tower under attack, push with the boss buff. This replaces each CPU deciding alone.
- **Vision (later):** today every Pokémon sees everything. Fog of war and tall grass that hides Pokémon are planned (DESIGN.md, phase 2), but the CPU then has to play fair with what it sees. That is a step of its own after the map works.

## Performance

- The sim's hot loops (`separate`, `enemiesIn`, `pickTarget`) check every unit against every other. At about 90 units that is about 4,000 pairs a tick, against about 500 today, still small. If the sim's ms per match grows more than 3 times, add a coarse grid (256-unit cells) for neighbour lookups.
- Drawing: only what is on screen (the `seen` checks), and that is no more than today.
- Budget: 5 ms per frame on a mid-range phone with 10 Pokémon in one fight. Check with the soak test, and in WebKit for iOS.

## Phases

Each phase ships on its own and leaves the game playable.

1. **The map as data.** Move the lane, towers, bases, camps and river into a map description (`MAPS.one`). Lanes become polylines, and minions, towers, scoring, the AI, the art bake, the minimap and arena damage all read from it. The one-lane map plays exactly as before. Check: `tools/sim.js` gives the same results with the same seeds.
2. **The three-lane map.**
   - Geometry, art, minimap and camera.
   - Towers, waves and scoring per lane, and the core opening once an inner tower falls.
   - A map choice in Settings, and 5 v 5.
   - Simple CPU lane assignment, so it is playable.
3. **CPU roles:** laners, a jungler with ganks, roaming and shared team decisions. Check with sim runs: matches end in time about as often as today, no lane is left empty for long, and both bosses get fought.
4. **Jungle content:** quadrant camps with buffs, the second boss and tall grass. Pings.
5. **Balance and polish:**
   - energy, XP and coins for 10 Pokémon, and the match length;
   - phone frame time;
   - the pick screen with roles, and a ten-row scoreboard.

## Questions to settle

- Keep the map horizontal (recommended for phones), or diagonal like League of Legends?
- Two towers per lane plus the core (recommended, shorter matches), or three plus an inhibitor?
- Should energy scoring stay at every lane's front tower (recommended: it is what makes this game different), or move to the core only?
- 15 minutes by default for the full map?
