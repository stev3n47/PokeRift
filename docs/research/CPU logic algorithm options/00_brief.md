# Brief for every researcher (read this first)

## The question
What are the best options for the CPU (bot) decision algorithm of this game, and where is the sweet spot between how well the
CPUs play, how fun and fair they are to play with and against, what it costs to run on a phone, and what it costs one
developer to build, test and keep readable? The owner wants a recommendation they can act on, not a survey.

## The game (facts, checked against the code on 2026-12-06, version 62)
- A Pokémon-themed MOBA in the browser, aimed at phones. A static site in plain JavaScript with no build step and no
  dependencies; all scripts share one global scope. Repository root: /home/user/PokeRift
- `js/game.js` (about 2,500 long lines) is the whole rules engine and the CPU logic. It has no DOM, runs 60 ticks a second
  from one seeded random stream (`rnd()`), and a match can be saved and restored exactly (`snapshot(S)` / `restore(json)`,
  JSON; tests/save.test.js replays six modes tick for tick). `js/main.js` is the UI. `js/data.js`, `js/abilities.js`,
  `js/maps.js` are data.
- In Node the engine is loaded with `vm`: see `tests/load.js` (`load()`, `G.get(name)`) and `tools/sim.js`, which plays
  CPU-only matches and with `--metrics` prints how the CPUs played. Examples:
  `node tools/sim.js --metrics 6 3 10 normal` (6 Skirmish matches, 3 v 3, 10 minutes),
  `node tools/sim.js --map rift --metrics 4 5 15 hard`, `node tools/sim.js --mode hill --metrics 6`, `--mode duel`, `--mode survival`.
  `npm test` runs 200 tests (about two minutes); `tests/cpu.test.js` stages one moment, lets one CPU think once and reads its input.
- Maps and modes: Skirmish (3 v 3, one lane, goals to score in, 10 minutes), the Rift (5 v 5, three lanes, jungle, towers,
  inhibitors, nexus, bosses, fog of war, shop with items, 15 minutes), and on the Skirmish map King of the hill (a ring to
  hold), Duel (1 v 1) and Survival (a team against ten waves).
- The CPU today is hand-written rules. Each CPU Pokémon thinks every 5 to 27 ticks depending on difficulty
  (`aiInput` → `aiInput0`), in a fixed order of checks with early returns (dodge, go home, fight or not by summed strength
  `fightPow`, target scoring, kiting, `fightMoves`/`ultNow` for moves and the Ultimate by estimated damage `estDmg`,
  `cpuItem` for battle items, shop). On the Rift a team layer (`teamCalls`, `bestPlan`, twice a second) scores plans (bosses,
  pushes, trades, defending) and hands calls to Pokémon; four team personalities (`PERS`) weight it. Difficulty (`DIFF`) is
  think interval, aim error, nerve, score threshold, Ultimate chance, dodge chance, Easy's 15% damage cut.
- The full description, with a difficulty table and a part "What was measured (v56 to v62)", is `docs/DESIGN.md`,
  section "## CPU Pokémon" (about lines 223 to 358). Read it before judging anything about the current CPUs.

## What was measured after the last rework (CPU-only matches, Normal unless marked)
- Knock-outs under an enemy tower: fixed (Rift 32% → 6%).
- Still weak:
  1. Knocked out alone against two or more: Rift 18% (Hard 21%); aim was 15% or less. About half are already retreating.
  2. An unlocked Ultimate ready but unused: Rift 34% of time alive, Skirmish 18%; 78% of that time on the Rift no enemy
     Pokémon is within 600. Aim was 15%.
  3. Coins unspent at the end: Rift 485 a Pokémon (243 held on average while standing); aim was 300.
  4. King of the hill: on the ring 51% of the time; aim was 60%.
  5. Rift matches became one-sided: the side with more knock-outs has 78% of them (58% before the rework) and ends 2.1
     levels ahead (0.5 before).
  6. Difficulty gaps (3 v 3 Skirmish): Normal beats Easy 90%, Hard beats Normal 58%, Hard beats Easy 93%.
  7. Duel: a CPU that fights on loses about two in three to one that walks home to heal (the base heals 24% of health a second).
  8. Survival: CPUs never use an Ultimate (the horde counts as minions).

## Decisions the owner has already made (do not argue against them; work within them)
- Documented balance rules stay: surrender thresholds, bounties and XP catch-up limits, Easy not using battle items,
  30%/70% dodge chances, pings overriding the plan, Ultimates never on minions or small camps.
- CPU teammates play at the difficulty the player picked, like the enemy team.
- New smart behaviour applies on Easy, Normal and Hard alike; Easy stays easy through slow thinking, aim error and its
  15% damage cut.
- Determinism and saves must survive: any new CPU state is plain data in `u.ai` or `S`; randomness only through `rnd()`.

## Rules for you
- The repository is read-only for you: do not edit, create or delete anything under /home/user/PokeRift except your
  own notes file in the research_notes folder you were given. No git commits, no pushes, no installs into the repo.
- Scratch scripts and outputs go only in /tmp/claude-0/s/211508069339/scratchpad/dr/<your-topic>/ (create it).
- The machine has 4 cores shared with 14 other researchers. Run at most one `node` process at a time, keep any single run
  under 3 minutes, and your total simulation time under about 8 minutes. Do not run `npm test`.
- Privacy: in web searches, fetched URLs and any request to an outside service, never use this project's name, its
  repository or owner, or anything about its owner. Search in generic terms (for example "MOBA bot AI utility system").
- Say for every claim whether it is a published fact (give the URL), something you measured here (give the command), or
  your own inference. Do not present a guess as a finding. If a source could not be opened, say so.
- Judge every technique against this game, not in general: one developer, plain JavaScript on a phone, 6 to 10 CPUs
  thinking a few times a second inside a 16 ms frame, and rules the owner wants to be able to read and explain.
