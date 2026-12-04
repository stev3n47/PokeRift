# ADR-0002: Energy and points on the Rift

**Status:** Accepted (the owner asked for a recommendation; open to change after play-testing)
**Date:** 2026-12-04
**Deciders:** Claude, recommending; the owner, confirming after play-testing

## Context

On the one-lane map the game is won in a way that comes from Pokémon Unite. Defeating things gives energy (◆, up to 50). You carry it into the ring around the enemy's front structure to score points, and each point also damages that structure. The match is decided by points at time-up, unless a core falls first. Coins (₽), added recently, buy held items.

On the Rift (ADR-0001) the owner wants to be "closer to League of Legends", where the game is won by destroying the nexus, and gold (last hits, KOs, objectives) buys items. They weren't sure what should happen to energy and asked for it to be looked at.

Problems with carrying energy scoring over to the Rift:

1. **Two currencies.** Energy and coins come from the same actions and do different things. The owner already found points confusing ("we gain points but no way to use them").
2. **Too much pushing.** With 12 towers a side, scoring at every lane's front tower makes energy the fastest way to take towers, and matches go to whoever carries most, not to lane control.
3. **Two win conditions that pull apart.** Points at time-up and the nexus. In League of Legends terms, points make the nexus optional.
4. **Most AI is about energy.** The scoring decisions are a big part of the AI. A League of Legends-style AI needs lane, gank and objective decisions instead.

## Decision

The two modes keep their own rules.

- **Skirmish** (the one-lane map, 1 v 1 to 3 v 3): unchanged. Energy, scoring rings, points and coins. It is the quick, Pokémon Unite-flavoured mode.
- **Rift** (the three-lane map, up to 5 v 5): no energy.
  - **Coins work as gold:** last hits, KOs, assists, wild Pokémon, bosses and structures, plus the trickle. Coin catch-up is kept: a team behind earns more.
  - **The top bar** shows each team's KOs and structures destroyed instead of points.
  - **Comebacks** use coins instead of points. A Pokémon on a KO streak, or on a team ahead on coins, carries a coin bounty, paid to whoever knocks it out. Boss bounties pay coins.
  - **Win:** the nexus, or the tie-break at the cap (ADR-0001).
- **Kept in common:** the code for scoring and energy stays, switched on by the mode's rules, not deleted (ADR-0003).

## Options considered

### A: energy scoring at each lane's front tower

| Dimension | Assessment |
|---|---|
| Complexity | Low: it reuses today's rules |
| Familiarity | The Pokémon Unite flavour. Unlike League of Legends |
| Balance risk | High: 12 rings to score at. Towers fall to carried energy, not to lane pressure |
| Clarity | Low: two currencies and two win conditions |

### B: League of Legends economy: coins are gold, the nexus wins (chosen)

| Dimension | Assessment |
|---|---|
| Complexity | Medium: per-mode rules, a new top bar, coin bounties |
| Familiarity | Matches the owner's request: last hits, ganks, objectives and pushing |
| Balance risk | Medium: tuned with the CPU sim (structure health, coin values) |
| Clarity | High: one currency and one goal |

### C: energy as siege charge (carry it to a tower to damage it, with no points)

| Dimension | Assessment |
|---|---|
| Complexity | Medium |
| Familiarity | Neither game's |
| Balance risk | High: the same tower-rushing as A |
| Clarity | Medium: energy is still a second thing to explain |

## Trade-off analysis

B gives up the Unite-style scoring on the Rift. It keeps that scoring where it works, on a short single lane with few towers. A and C keep the game's own mechanic on the big map, but there it competes with lanes and towers instead of adding to them. B also fixes the confusion the owner reported by having one currency that obviously buys things.

## Consequences

- Easier:
  - The Rift AI is about lanes, last hits, ganks and objectives, as in League of Legends.
  - The shop matters more, because coins are the whole economy.
- Harder:
  - Two rule sets to test. The test suite covers both modes, and Skirmish has a golden-master test (ADR-0003).
  - The HUD changes with the mode: the top bar, the edge arrow (on the Rift it points to the boss or the lane in trouble, not a scoring ring) and the scoreboard.
- To revisit after play-testing:
  - whether energy should come back on the Rift in some form, for example a team charge spent at a boss;
  - whether Skirmish should take League of Legends' gold rules too.

## Action items

1. [x] Mode rules in the map data (`rules: 'skirmish' | 'rift'`), and the energy and scoring code switched off on the Rift.
2. [x] Rift economy: coin values, KO-streak and coin-lead bounties, boss bounties in coins (`RIFT.coin` in `js/game.js`).
3. [x] The top bar and scoreboard on the Rift: KOs, structures (a column of pips a lane), coins and roles.
4. [x] Help text per mode. The coach screen (controls) is the same for both.
