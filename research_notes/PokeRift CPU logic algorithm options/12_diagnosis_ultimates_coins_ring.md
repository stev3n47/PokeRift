# Diagnosis of three measured weak spots: unused Ultimates, unspent coins, time off the ring

Status: FIRST DRAFT (Ultimates measured; coins and ring traced but not yet analysed, see each section).

How everything here was measured (all "measured" figures come from these, none from the web):

- Scratch folder: `/tmp/claude-0/s/211508069339/scratchpad/dr/ucr/`
- `hooks.js` runs inside the game's `vm` context after `js/game.js` and wraps `hurt`, `fightMoves`, `finisher` and `aiInput0` to record what a CPU decided. It calls no `rnd()` and writes nothing to the match, and the repository is untouched.
- `trace.js <rift|skirmish|hill> <from> <to> normal` plays CPU-only matches with the same picks and seeds as `tools/sim.js` (pick stream seeded 7, match seed 1000+n) and writes `out/<kind>_<n>.json`: a snapshot of every Pokémon every 30 ticks (the same ticks as `watch` in `tools/sim.js`), the events (knock-outs, Ultimates, purchases, recalls, spawns) and every think of a CPU that held a full Ultimate.
- Check that the hooks change nothing: every traced match ended exactly as in the version 62 result files (`/tmp/claude-0/s/211508069339/scratchpad/final/hill.txt`, `sk_normal.txt`, `rift_normal.txt`): same winner, same length, same score, for hill #0 to #5, Skirmish #0 to #5 and Rift #0 to #4.
- Matches traced (all Normal): Rift #0 to #4 (5 v 5, 15 minutes; 52.0 match-minutes, 50 Pokémon), Skirmish #0 to #5 (3 v 3; 54.1 match-minutes, 36 Pokémon), King of the hill #0 to #5 (3 v 3; 28.2 match-minutes, 36 Pokémon). Simulation time used: about 4.3 minutes of the 8 allowed.
- Analysis scripts (read the traces, no simulation): `an_ult.js`, `an_ult2.js` (Ultimates); results in `res_ult_rift.txt`, `res_ult_sk.txt`, `res_ult2_rift.txt`, `res_ult2_sk.txt`.

## Ultimates: what is a Pokémon with a full Ultimate doing, why did `ultNow` say no, and what is the floor?

### Takeaway
On the Rift the figure is mostly structural: an Ultimate recharges in about 35 s (not a minute, because damage dealt charges it) and then waits a mean 17 s for something to use it on; if every Ultimate were used in the first fight after it was full, the same matches would show 26% instead of 32%, so the 15% aim cannot be reached by a better use rule alone. On Skirmish the same replay gives 9% against 17% measured, so there the aim is within reach of decisions.

### Cited Findings
All measured here. Rift = matches #0, #1, #2 (36.2 match-minutes, 30 Pokémon, 17,026 half-second samples alive with the Ultimate unlocked); Skirmish = matches #0 to #5 (36 Pokémon, 19,551 samples). Commands: `node an_ult.js rift 0,1,2`, `node an_ult.js skirmish 0,1,2,3,4,5`, `node an_ult2.js ...`. (Rift #3 and #4 are traced and will be added.)

- Ready and unused, by the definition of `watch` in `tools/sim.js` (`m.ultOn && m.ult >= 100`, over living Pokémon with it unlocked): Rift 32.0% (per match 33.6%, 27.5%, 31.7%; published 34% over 10 matches), Skirmish 17.1% (published 18% over 12). No Pokémon in these matches had the team-heal Ultimate, so it plays no part in the figures.
- Recharge is faster than "a minute or so": `stepMon` adds 1.2 a second (83 s from empty), but `hurt` also adds 5% of damage dealt to Pokémon and 1.2% of damage to anything else (game.js lines 583 and 1387). Measured from cast to full again: median 35 s on the Rift (n 132), 32 s on Skirmish (n 200).
- Wait from full to cast, while alive: Rift mean 16.9 s, median 9.5 s, upper quartile 24 s, 90th percentile 38 s (138 finished episodes of 156); Skirmish mean 8.1 s, median 3.5 s, upper quartile 12.5 s (212 of 222). The cycle "35 s to charge, 17 s to wait" is the 32%.
- What a Pokémon with a full Ultimate is doing, share of ready time:

| | Rift (5,453 samples) | Skirmish (3,348 samples) |
|---|---|---|
| A visible enemy Pokémon within the Ultimate's reach | 19.1% | 34.9% |
| An enemy Pokémon within 600 but out of its reach | 4.7% | 4.5% |
| Retreating, no enemy in reach | 7.5% | 25.8% |
| In its base | 3.7% | 11.7% |
| Walking from its base, nothing hit yet | 14.7% | 9.5% |
| Farming minions, no enemy within 600 | 11.9% | 1.0% |
| Farming a camp, no enemy within 600 | 13.1% | 3.7% |
| Hitting a tower or other, no enemy within 600 | 4.7% | 1.7% |
| By minions or a camp, not hitting | 8.9% | 1.7% |
| At a boss or on its way | 4.3% | 3.1% |
| Walking or waiting elsewhere | 7.4% | 2.3% |

- No visible enemy Pokémon within 600 for 72.0% of ready time on the Rift (70.4% counting unseen ones; published 78%) and 50.7% on Skirmish (published 58%).
- Why it was not used, at thinks with a full Ultimate and a visible enemy Pokémon in its reach (Rift 2,211 thinks, Skirmish 2,517). Classified by replaying `ultNow`'s tests in order at each call of `fightMoves` and `finisher`:

| | Rift | Skirmish |
|---|---|---|
| Used (cast started) | 6.2% | 10.2% |
| Asked for, but the cast did not start: the Pokémon was mid-move | 1.6% | 3.0% |
| Fighting it, enemy too healthy (above 70%, Ultimate under 30% of what is left) | 27.8% | 17.9% |
| Fighting it, enemy below 70% but Ultimate under a fifth of what is left | 6.0% | 5.4% |
| Fighting it, rule said yes, difficulty's chance `D.ult` said no | 2.2% | 3.8% |
| Fighting it, other (target out of reach, shield, in the air) | 2.9% | 1.5% |
| Not committed to the fight (only `finisher` runs, which needs a knock-out) | 13.3% | 15.1% |
| Backing away (`hold`): enemy too healthy or Ultimate too weak | 6.0% | 8.8% |
| Backing away: the Ultimate is a dash, leap or burrow (`CARRY`) and is never used then | 3.4% | 6.6% |
| Backing away: other (chance, kept, shield, air) | 1.6% | 2.1% |
| Retreating with nobody in its basic-attack reach: no move is considered at all | 10.5% | 17.1% |
| Other branch (Rift: mostly on a team push by a tower; Skirmish: mostly about its lane, scoring) | 18.5% | 8.5% |

- "Enemy too healthy" is a matter of the threshold against what an Ultimate does: at those thinks the Ultimate would take a median 18% of what the enemy has left on the Rift (quartiles 12% to 23%, n 614) and 16% on Skirmish (13% to 22%, n 451), against the 30% the rule asks for.
- At 26% of those thinks on the Rift (581) and 32% on Skirmish (806), `ultNow` would have said yes for some enemy in reach had it been asked without `hold`; what stood in the way was another branch (25% / 14%), not being committed (21% / 21%), retreating (20% / 18%), backing away (15% / 22%), fighting another target (11% / 13%), and the difficulty's chance (8% / 12%).
- A lost request: of the thinks that asked for the Ultimate, 36 of 195 on the Rift and 75 of 351 on Skirmish (about a fifth) did not start it, every time because the Pokémon was in the middle of another move. `aiInput0` clears `cast` on the ticks between thinks, so the request is dropped and the next think rolls the difficulty's chance again.
- Knocked out holding a full Ultimate: Rift 6 of 32 knock-outs of Pokémon with it unlocked (19%; 11% of all 55 knock-outs); Skirmish 12 of 63 (19%; 14% of all 88). All 18 were retreating at the time.
- Fights (for one Pokémon, 5-second windows with an enemy Pokémon within 600 and damage exchanged between Pokémon, joined when consecutive): Rift 249 with the Ultimate unlocked, a full Ultimate for 2 s or more in 109 of them, unused in 33 (30%). Skirmish 452, full in 138, unused in 42 (30%).
- How those fights ended. Unused, Rift (33): it retreated 52%, both walked away 27%, it was knocked out 12%, an enemy was knocked out 9%. Used, Rift (76): 34%, 21%, 13%, 32%. Unused, Skirmish (42): retreated 57%, walked away 10%, knocked out 17%, enemy knocked out 17%. Used, Skirmish (96): 44%, 9%, 20%, 27%. (Used and unused fights differ in length and damage, so this is not the Ultimate's effect.)
- The floor, by replaying each Pokémon's charge along its real path (0.6 per half second alive, plus the real damage and goals) with a different rule for when to cast. The model with the real casts gives 32.1% on the Rift against 32.0% measured, and 16.3% against 17.1% on Skirmish.

| Rule in the replay | Rift | Skirmish |
|---|---|---|
| Measured | 32.0% | 17.1% |
| Used in the first fight after it is full (a visible enemy in its reach, damage exchanged within 2.5 s) | 26.2% | 9.2% |
| Same, fight meaning an enemy within 600 and damage exchanged (reach not asked) | 24.3% | 8.0% |
| Used the moment any visible enemy is in reach, fight or not (a lower bound that would waste them) | 23.8% | 7.9% |

### Inferences
- Estimate of the ceiling (mine, from the replay): with ideal use and the Pokémon going where they go now, the Rift figure can fall from 32% to about 26% to 28% on these matches (from the published 34% to about 28% to 30%), and Skirmish from 17% to about 9% to 12%. The aim of 15% is reachable on Skirmish and not on the Rift.
- On the Rift about four fifths of the figure is structural under the owner's rule (never on minions or small camps): 72% of ready time has no enemy Pokémon in sight within 600, and 15% of it is the walk out of the base, where a full Ultimate is the normal state (it charged on the way home).
- The part that is a decision problem is of three kinds. Parameters: the 30% threshold for a healthy enemy is above what an Ultimate does (median 16% to 18%), so in a fight it has taken up the CPU holds the Ultimate until the enemy is below 70%; this is the largest single class. A missing decision: a retreating Pokémon about to go down considers no move unless a chaser is in its basic-attack reach, and never a dash, leap or burrow Ultimate, which is where all 18 knock-outs with a full Ultimate happened; and nothing makes a Pokémon with a full Ultimate look for a fight. Plumbing: a fifth of requests are dropped mid-move.
- The difficulty's chance (`D.ult` 0.75 on Normal) costs almost nothing in ready time: it delays a use by one think (a quarter of a second) one time in four.
- "Ready and unused, of the time alive" is a weak measure on the Rift: it mostly counts farming and walking. "Share of fights with a full Ultimate in which it went unused" (30% on both maps) and "knocked out holding one" (19%) measure the decision itself.

### Gaps
- No patched run was made to confirm what a lower threshold or a fight-seeking rule does to the figure and to win rates; the floors are replays along fixed paths, which ignore that an earlier Ultimate changes the fight.
- Easy and Hard were not traced.

## Coins: why are 485 unspent at the end, and what blocks the shop trip?

### Takeaway
Not yet analysed (traces of Rift #0 to #4 hold each Pokémon's coins, next price, purchases, recalls and every condition of the shop-trip branch twice a second). To be filled in.

### Cited Findings
- From reading the code (game.js `cpuShop`, `cpuNext`, `ITEM_COST = [200, 400, 650]`): a CPU buys three items at tier 1 (200 each), then raises the lowest tier (400 each, then 650 each), 3,750 coins for all nine tiers. So a Pokémon that shopped the instant it could would still hold, on average, about half the next price: up to 200, 400 or 650 coins short. An aim of 300 unspent is close to that limit once the next step costs 650.

### Inferences
- To come.

### Gaps
- To come.

## King of the hill: where does the 49% of time off the ring go?

### Takeaway
Not yet analysed (traces of hill #0 to #5 are written). To be filled in.

### Cited Findings
- `watch` in `tools/sim.js` skips knocked-out Pokémon (`if (m.dead) continue;` before `M.alive++` and before the ring test), so "on the ring 51%" is of living Pokémon time; time knocked out is not in the 49%.

### Inferences
- To come.

### Gaps
- To come.
