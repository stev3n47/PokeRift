# ADR-0003: The map as data, and a golden-master test

**Status:** Accepted
**Date:** 2026-12-04
**Deciders:** Claude (engineering)

## Context

The map is spread through the code as constants and assumptions:

- `MAP`, `SPAWN`, `STRUCTS`, `CAMPS`;
- minions march toward `x` at `MAP.LY + lane`, and `frontOf` looks for one front structure a team;
- the AI thinks in "ahead is +x";
- the art bake places a road at `MAP.LY` and a river at `MAP.RX`;
- the minimap is 18 : 5, and `scars.js` and `drawRiver` know where the water is.

That makes about 60 references in `game.js`, `main.js` and `scars.js`. A second map (ADR-0001), with its own rules (ADR-0002), can't be added by editing constants.

The game has no automated tests. `tools/sim.js` plays CPU matches and prints results, and browser checks have been run by hand with Playwright.

## Decision

1. **A map description, `js/maps.js`.** It loads before `game.js` and has no DOM.
   - `MAPS.skirmish` and `MAPS.rift`, each with: size; bases (fountain and nexus); lanes as polylines from blue to red; structures (kind, lane, order, health, position along the lane or a point); camps; river and dens; `rules`.
   - Shared geometry helpers: polyline length, the point at a distance along a lane, and projecting a point onto a lane (distance along it and to the side).
2. **`game.js` reads the active map from the match**, `S.map`, never from globals.
   - Minions follow their lane's polyline: walk along the tangent, steer back toward their offset from it.
   - `frontOf(S, team, lane)`, and gating rules per map rules.
   - The AI's "ahead" and "behind" become distance along a lane.
3. **The renderer reads the same data:** art bake, river, minimap, arena damage and the HUD.
4. **A golden-master test.** Before the refactor, record what `tools/sim.js` prints for fixed seeds. After it, Skirmish must print exactly the same. Small floating-point differences count as failures, so the refactor is written to do the same arithmetic in the same order on a straight lane.
5. **A test suite with `node:test`** (no new dependencies), run by `npm test` and by GitHub Actions on every push:
   - the golden master;
   - checks that each map's data is sound: lanes join the bases, structures sit on their lanes in order, camps are off the lanes, and the map is symmetric;
   - rule tests for both modes: gating, inhibitor rebuild, win and tie-break, and the economy;
   - a sim smoke test: CPU matches of every mode and size end without errors or Pokémon stuck in one place.
   Browser smoke tests (Playwright) stay a manual step in the README, since the CI runner has no browser cache.

## Options considered

### A: a second copy of the game logic for the Rift

No risk to Skirmish. But every fix would need making twice, and the two copies would drift apart. Rejected.

### B: map data with rules flags, and one engine (chosen)

One engine and one set of tests, and new maps are data. It risks changing Skirmish by accident, which the golden master guards against.

### C: an entity-component rewrite

The most general option, but it touches everything with no gain for players. Rejected.

## Consequences

- Easier: new maps, tests, balance runs per map (`tools/sim.js --map`).
- Harder: path following costs more than "walk toward x". The cost is tiny next to the sim's checks of each unit against every other.
- The script order in `index.html` changes (`maps.js` before `game.js`), and `tools/sim.js` and the tests load it too. `tools/stamp.js` already versions every script.

## Action items

1. [x] Record the golden master from the current `game.js`.
2. [x] `js/maps.js` with `MAPS.skirmish`, and the refactor, until the golden master matches.
3. [x] `package.json` (no dependencies), `tests/`, and `.github/workflows/test.yml`.
4. [x] `MAPS.rift` (ADR-0001) and its rules (ADR-0002).
5. [x] The renderer reads the map: the Rift is painted from its lane and river polylines (`mapTer` and `landRift` in `js/ground.js` since v134; `bakeRift` before), and `waterAt` and `inJungle` in `js/maps.js` tell the art where water and jungle are.

## Performance

With about 140 units late in a 5 v 5 Rift match, checking every pair in `separate` cost a quarter of the simulation. It now visits only pairs in neighbouring cells of a 96-unit grid, still in the same order as the double loop, so Skirmish's golden master did not change. `moveUnit` and tower targeting skip far structures and units with a box test before the square root. A 15-minute 5 v 5 CPU match simulates in about 14 s in Node, down from 30 s. In the browser that is about 0.15 ms a tick, and drawing a frame about 1.4 ms (Chromium, desktop).
