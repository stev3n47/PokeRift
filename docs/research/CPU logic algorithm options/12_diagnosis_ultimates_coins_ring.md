# Diagnosis of three measured weak spots: unused Ultimates, unspent coins, time off the ring

Everything marked "measured" was measured here on version 62, in CPU-only matches on Normal; nothing comes from the web. Estimates of a ceiling are marked as mine.

**How it was measured**

- Scratch folder (scripts, traces, result files): `/tmp/claude-0/s/211508069339/scratchpad/dr/ucr/`. The repository was not changed.
- `hooks.js` runs inside the game's `vm` context after `js/game.js` and wraps `hurt`, `fightMoves`, `finisher` and `aiInput0` to record what a CPU decided. It calls no `rnd()` and writes nothing to the match.
- `trace.js <rift|skirmish|hill> <from> <to> normal` plays matches with the picks and seeds of `tools/sim.js` (pick stream seeded 7, match seed 1000+n) and writes `out/<kind>_<n>.json`: every Pokémon every 30 ticks (the ticks `watch` in `tools/sim.js` samples), the events, and every think of a CPU holding a full Ultimate.
- The hooks change nothing: all 23 traced matches ended exactly as in the version 62 result files in `/tmp/claude-0/s/211508069339/scratchpad/final/` (same winner, length and score), and the traces reproduce the published figures (King of the hill 51.1% on the ring over the same 12 matches).
- Samples: Rift #0 to #4 (5 v 5; 52.0 match-minutes, 50 Pokémon), Skirmish #0 to #5 (3 v 3; 54.1 match-minutes, 36 Pokémon), King of the hill #0 to #11 (3 v 3; 46.1 match-minutes, 72 Pokémon), plus four patched King of the hill runs of 12 matches each. Simulation time used: about 5.6 of the 8 minutes allowed.
- Analysis scripts (they read the traces): `an_ult.js`, `an_ult2.js`, `an_ult3.js`, `an_coin.js`, `an_hill.js`; `hill_ab.js` plays King of the hill with a rule patched in memory. Result files: `res_ult_rift5.txt`, `res_ult2_rift5.txt`, `res_ult_sk.txt`, `res_ult2_sk.txt`, `res_ult3.txt`, `res_coin.txt`, `res_hill_12.txt`, `res_hill_ab.txt`.

## Ultimates: what is a Pokémon with a full Ultimate doing, why did `ultNow` say no, and what is the floor?

### Takeaway
On the Rift the figure is mostly structural: an Ultimate recharges in about 34 s and then waits a mean 17 s, mostly while its owner farms or walks with no enemy near; used in the first fight after it was full, the same matches would show 27% instead of 33%, so 15% is out of reach of a better use rule. On Skirmish the same replay gives 9% against 17%, so there 15% is within reach of decisions.

### Cited Findings
Measured. Rift: `node an_ult.js rift 0,1,2,3,4` (20,758 half-second samples alive with the Ultimate unlocked). Skirmish: `node an_ult.js skirmish 0,1,2,3,4,5` (19,551 samples). Details: `an_ult2.js`, `an_ult3.js`.

- Ready and unused by `watch`'s definition: Rift 33.0% (per match 33.6%, 27.5%, 31.7%, 46.2%, 34.6%; published 34% over 10 matches), Skirmish 17.1% (published 18% over 12). No Pokémon in these matches had the team-heal Ultimate.
- Recharge is about half a minute, not a minute: `stepMon` adds 1.2 a second (83 s from empty), and `hurt` adds 5% of damage dealt to Pokémon and 1.2% of other damage (game.js lines 1387 and 583). From cast to full again: median 34 s on the Rift (n 156), 32 s on Skirmish (n 200).
- Wait from full to cast, while alive: Rift mean 16.6 s, median 10.0 s, upper quartile 24 s, 90th percentile 36.5 s (165 finished episodes of 194; 29 still full at the end). Skirmish mean 8.1 s, median 3.5 s, upper quartile 12.5 s (212 of 222).
- What a Pokémon with a full Ultimate is doing, share of ready time:

| | Rift (6,852 samples) | Skirmish (3,348 samples) |
|---|---|---|
| A visible enemy Pokémon within the Ultimate's reach | 18.3% | 34.9% |
| An enemy Pokémon within 600 but out of its reach | 7.7% | 4.5% |
| Retreating, no enemy in reach | 6.5% | 25.8% |
| In its base | 3.1% | 11.7% |
| Walking from its base, nothing hit yet | 13.8% | 9.5% |
| Farming minions, no enemy within 600 | 11.4% | 1.0% |
| Farming a camp, no enemy within 600 | 12.1% | 3.7% |
| Hitting a tower or other, no enemy within 600 | 5.2% | 1.7% |
| By minions or a camp, not hitting | 9.9% | 1.7% |
| At a boss or on its way | 4.7% | 3.1% |
| Walking or waiting elsewhere | 7.2% | 2.3% |

- No visible enemy Pokémon within 600 for 70.4% of ready time on the Rift (68.8% counting unseen ones; published 78%) and 50.7% on Skirmish (published 58%).
- Why it was not used, at thinks with a full Ultimate and a visible enemy Pokémon in its reach, classified by replaying `ultNow`'s tests in order at each call of `fightMoves` and `finisher`:

| | Rift (2,654 thinks) | Skirmish (2,517 thinks) |
|---|---|---|
| Used (cast started) | 6.0% | 10.2% |
| Asked for, but the cast did not start (mid-move) | 1.5% | 3.0% |
| Fighting it: enemy too healthy (above 70%, Ultimate under 30% of what is left) | 26.0% | 17.9% |
| Fighting it: enemy below 70% but Ultimate under a fifth of what is left | 5.1% | 5.4% |
| Fighting it: rule said yes, difficulty's chance `D.ult` said no | 2.5% | 3.8% |
| Fighting it: other (its target out of reach, shield, in the air) | 2.9% | 1.5% |
| Not committed to the fight (only `finisher` runs, which needs a knock-out) | 16.4% | 15.1% |
| Backing away (`hold`): enemy too healthy or Ultimate too weak | 5.0% | 8.7% |
| Backing away: the Ultimate is a dash, leap or burrow (`CARRY`), never used then | 2.8% | 6.6% |
| Backing away: other (chance, kept, shield, air) | 1.4% | 2.1% |
| Retreating with nobody in its basic-attack reach: no move is considered | 8.9% | 17.1% |
| Other branch | 21.5% | 8.5% |

- "Other branch" on the Rift (570 thinks) is mostly a team push: 52% on a `lane+push` call (by an enemy tower, where neither `fight` nor `finisher` runs), 12% with the nearest enemy 520 or more away (beyond the range in which targets are weighed; beams reach 540, shots 560).
- "Enemy too healthy" is the threshold against what an Ultimate does: at those thinks it would take a median 18% of what the enemy has left on the Rift (quartiles 14% to 23%, n 689) and 16% on Skirmish (13% to 22%, n 451), against the 30% asked. A threshold of 20% would pass 47% of those thinks on the Rift and 31% on Skirmish; 15% would pass 70% and 57%.
- At 33% of the in-reach thinks on the Rift (881) and 32% on Skirmish (806), `ultNow` would have said yes for some enemy in reach had it been asked without `hold`. What stood in the way on the Rift: another branch 31%, not committed 26%, retreating 13%, another target 12%, backing away 10%, the difficulty's chance 8%.
- Lost requests: 42 of 228 thinks that asked for the Ultimate on the Rift and 75 of 351 on Skirmish (about a fifth) did not start it, because the Pokémon was in the middle of another move (one was stunned). `aiInput0` clears `cast` between thinks, so the request is dropped and the next think rolls the chance again.
- Knocked out holding a full Ultimate: Rift 6 of 35 knock-outs of Pokémon with it unlocked (17%; 7% of all 85); Skirmish 12 of 63 (19%; 14% of all 88). All 18 were retreating. 8 of the 18 held a dash, leap or burrow Ultimate; 14 had a visible enemy in its reach at some think in the last 3 s.
- Fights (for one Pokémon, 5-second windows with an enemy Pokémon within 600 and damage exchanged between Pokémon, joined when consecutive): Rift 302 with the Ultimate unlocked (one per 34 s alive, mean length 11 s), a full Ultimate for 2 s or more in 128, unused in 41 (32%). Skirmish 452, full in 138, unused in 42 (30%).
- How those fights ended. Unused, Rift (41): it retreated 44%, both walked away 32%, an enemy was knocked out 15%, it was knocked out 10%. Used, Rift (87): 32%, 22%, 34%, 11%. Unused, Skirmish (42): 57%, 10%, 17%, 17%. Used, Skirmish (96): 44%, 9%, 27%, 20%. Used fights are longer and deal twice the damage, so the difference is not the Ultimate's effect alone.
- The floor: each Pokémon's charge replayed along its real path (0.6 per half second alive, plus its real damage and goals) with another rule for when to cast. With the real casts the model gives 33.2% on the Rift (measured 33.0%) and 16.3% on Skirmish (17.1%).

| Rule in the replay | Rift | Skirmish |
|---|---|---|
| Measured | 33.0% | 17.1% |
| Used in the first fight after it is full (a visible enemy in its reach, damage exchanged within 2.5 s) | 27.4% | 9.2% |
| Same, a fight meaning an enemy within 600 and damage exchanged | 24.7% | 8.0% |
| Used the moment any visible enemy is in reach, fight or not (a lower bound that would waste them) | 24.1% | 7.9% |

### Inferences
- My estimate of the ceiling: with ideal use and the Pokémon going where they go now, the Rift figure falls from 33% to about 27% (from the published 34% to about 28%), and Skirmish from 17% to about 9% to 12%. About five sixths of the Rift figure is structural under the rule that an Ultimate is never used on minions or small camps.
- For 15% on the Rift with a 34 s recharge, the mean wait would have to be 6 s; it is 17 s, and about 13 s in the first-fight replay. Only a Pokémon that looks for a fight when its Ultimate is full could go lower, and that changes how the game is played, not only the figure.
- The decision part is of three kinds. A parameter: the 30% threshold for a healthy enemy is above what an Ultimate does (median 16% to 18%), the largest single reason in a fight it has taken up. Missing decisions: a retreating Pokémon about to go down considers no move unless a chaser is in its basic-attack reach and never a dash, leap or burrow Ultimate (all 18 knock-outs with a full Ultimate); a Pokémon on a push by a tower or not committed uses it only for a knock-out. Plumbing: a fifth of requests are dropped mid-move.
- The difficulty's chance costs almost nothing in ready time on Normal: it delays a use by one think (a quarter of a second) one time in four.
- "Ready and unused, of the time alive" mostly counts farming and walking on the Rift. "Share of fights with a full Ultimate in which it went unused" (32% and 30%) and "knocked out holding one" (17% and 19%) measure the decision.

### Gaps
- No patched run tested a lower threshold or a fight-seeking rule; the floors are replays along fixed paths and ignore that an earlier Ultimate changes the fight.
- Easy and Hard were not traced. The team-heal Ultimate did not occur in these 86 Pokémon.

## Coins: why are 485 unspent at the end, what blocks the shop trip, and is it the right measure?

### Takeaway
Half of the unspent coins could not be spent by any policy (254 of 500 are short of a price), and another 41% only became spendable in the last minute of a match that ends in a push; trips allowed during lane and push calls would bring the figure to about 400, not to 300. The trip is blocked mostly by being on a call (60% of the time a Pokémon holds the coins for one), above all a team push.

### Cited Findings
Measured: `node an_coin.js 0,1,2,3,4` (Rift #0 to #4, 50 Pokémon, 60,318 half-second samples alive; result in `res_coin.txt`).

- Unspent at the end: 500 a Pokémon (per match 418, 443, 582, 514, 544; published 485 over 10 matches); held while standing 248 (published 243); item tiers 5.3 of 9.
- Prices (`ITEM_COST = [200, 400, 650]`, `cpuShop`): three items at 200, then 400 each, then 650 each, 3,750 in all.
- A Pokémon earns a mean 284 coins in the last 60 s and 505 in the last 120 s of a match.
- What the 500 are:

| | Coins a Pokémon | Share |
|---|---|---|
| Short of the next price (could buy nothing) | 171 | 34% |
| The rest after buying all it could | 73 | 15% |
| Nothing left to buy (all nine tiers) | 10 | 2% |
| Spendable, affordable only in the last 60 s or less | 206 | 41% |
| Spendable, affordable for the last 60 to 120 s | 24 | 5% |
| Spendable, affordable for more than 120 s (2 to 4 minutes) | 16 | 3% |

- In that last affordable stretch a Pokémon outside its base was on a `lane+push` call 82% of the time, a `lane` call 9%, a boss call 4%, with an enemy in sight 3%.
- A Pokémon can afford its next item 24.4% of its time alive; 45% of that time it holds under 400 coins (one first tier, which the rule does not go home for). It holds the coins for a trip (the next price and 400 or more) 13.5% of its time alive.
- What blocks the trip, as the first failing condition of the branch in `aiInput0`, over the 8,156 samples where it holds the coins for a trip outside its base: on a call 60% (`lane+push` 41%, `lane` 7%, boss 5%, gank 4%, others 3%), retreating home anyway 14%, an enemy in sight 11%, already recalling 10%, hit in the last 3 s 2%, the 10 s wait after a stopped recall 1.5%, an enemy tower 0.6%, the boss's buff 0.2%, the last 45 s 0%.
- Each condition on its own (they overlap): on a call 60.5%, an enemy in sight within 700 57.0%, hit in the last 3 s 36.5%, retreating 21.1%, buffed 12.8%, enemy tower 9.1%, the 10 s wait 6.7%, the last 45 s 0.5%. The call is the only failing condition 14% of the time; two or more fail 71%.
- From holding the coins for a trip to having spent them: median 22 s, mean 28 s (n 146); over 60 s in 11%, over 120 s in 0.7%.
- Purchases (267): 71% after a recall while retreating, 13.5% while knocked out, 12.4% after a recall on a shop trip, 3% after walking home or at the start.
- Item tiers against shopping the instant it can afford, with the same coins earned: minute 5, 3.04 against 3.14 (n 50); minute 10, 5.45 against 5.65 (n 20); at the end 5.34 against 5.88.
- Replays of each Pokémon's real coin stream along its real path (a trip costs nothing in the replay, and real visits to the base still happen):

| Rule in the replay | Unspent at the end | Held while standing | Trips a match |
|---|---|---|---|
| The rule as it is (reproduces the measured figures) | 500 | 245 | 9.8 |
| Trips also while on a lane or push call | 397 | 227 | 19.0 |
| Trips on any call | 389 | 223 | 21.4 |
| Shopping anywhere, at once (the floor) | 254 | 167 | none |

(The floor of 254 is computed from each Pokémon's final coins earned; the half-second replay itself prints 270, because it cannot spend what is earned in the last half second, when the nexus falls.)

### Inferences
- My estimate of the ceiling: an ideal policy leaves about 390 to 400 at the end, and less only by sending Pokémon home in the middle of the push that ends the match. The aim of 300 is below that and close to the floor of 254 that free shopping anywhere would leave.
- The decision part is about 100 of the 500 coins, all of it trips not made while on a lane or push call. The replay doubles the trips (10 to 19 a match) and does not count what a Pokémon missing from a push costs, so the real gain is smaller.
- The missing decision is planning: a Pokémon holding the coins for its next item going home before the team's call for a push or a boss is made, not during it. The conditions of the branch are otherwise not the problem: outside calls the coins are spent in a median 22 s.
- "Unspent at the end" is the wrong measure: it is 51% price remainders and 41% income of the last minute. "Item tiers at minute 5 and 10 against instant shopping" (0.1 and 0.2 tiers behind) says the CPUs are nearly on time; "held while standing" (248 against a floor of 167, and 227 with trips on push calls) is the fairer running measure.

### Gaps
- What a trip costs a push (time away, the fight lost without it) was not measured; no patched Rift run was made, for lack of simulation time.
- Only 5 of the 10 published matches, and one that ended by time. The earlier helper `coin4.js` was not rerun; the traces replace it.

## King of the hill: where does the 49% of time off the ring go, and is 60% reachable?

### Takeaway
The walk back after a knock-out is only 3% of living time; 38 of the 49 points are the trip home to heal (turn away at 28%, get home, heal, come back: 11 s away after a mean 14 s on the ring). Changing the thresholds moves the figure by 1 to 3 points, and the only rule that passes 60% is never leaving the ring, which quadruples knock-outs: 60% is not reachable by sound play for both teams at once.

### Cited Findings
Measured: `node an_hill.js 0,1,...,11` (12 matches, 139 knock-outs; `res_hill_12.txt`) and `hill_ab.js` (`res_hill_ab.txt`).

- `watch` in `tools/sim.js` skips knocked-out Pokémon (`if (m.dead) continue;` before `M.alive++` and the ring test): "on the ring 51%" is of living time. Knocked-out time is 3.9% of all Pokémon time and is not in the 49%.
- On the ring 51.1% of living time (per match 41% to 57%), retreating 27.6%, in its base 10.5%; 49.1% of all Pokémon time. Winners stand on it 65.9% of all their time, losers 32.2%.
- Where the 48.9% of living time off the ring goes:

| | Share of living time |
|---|---|
| Retreat: on its way home (walking or recalling) | 18.4% |
| Retreat: in its base, healing | 8.8% |
| Retreat: walking back to the ring, healed | 10.7% |
| After a knock-out: back in its base and walking to the ring | 3.3% |
| Start of the match: first walk to the ring | 3.0% |
| Stood on the ring, now off it with an enemy within 520 (fighting, giving ground) | 4.4% |
| Stood on the ring, now off it with no enemy near | 0.1% |

- The walk no decision avoids: from respawn to standing on the ring takes a median 4.5 s (quartiles 4 to 5 s, n 85), after a mean 4.8 s knocked out. Together with the first walk that is 6.3% of living time.
- Retreats: 530 (44 a match), begun at a median 25% health. One that comes back takes a median 14.5 s from turning away to standing on the ring again (n 399); time away per retreat begun is 11.4 s. A knock-out costs 4.7 s knocked out (not counted in the figure) plus 3.8 s walking (counted). A stint on the ring lasts a mean 14.2 s, median 7.5 s (n 523).
- 19.6% of retreats (104) end in a knock-out before the Pokémon stands on the ring again, and 93.5% of all knock-outs are of a Pokémon already retreating; 53% of knock-outs happen on the ring and 45% within 420 of its middle.
- The ring second by second: one team alone on it 52.8% (it scores), both teams 44.4%, nobody 2.8%. A team has nobody on it 29.2% of the time; in 73% of that time the other team scores while at least one of its own Pokémon is above half health and not retreating, that is, on its way.
- A Pokémon stepping onto the ring finds two or more enemies on it in 67% of arrivals, and in 25% of arrivals it has no teammate there. When a team scores it has all three on the ring 55% of the time, two 37%, one 9%.
- Both teams on a patched rule (12 matches each, the same line-ups):

| Rule | On the ring, of living time | Of all time | Knock-outs a match | Knocked out, of all time |
|---|---|---|---|---|
| As it is | 51.1% | 49.0% | 11.6 | 3.9% |
| Comes back at 80% health instead of 95% | 52.1% | 49.8% | 12.7 | 4.4% |
| Comes back at 60% | 50.5% | 48.0% | 13.8 | 4.9% |
| Leaves the ring at 20% instead of 28% | 53.8% | 50.6% | 16.3 | 6.0% |
| Never leaves the ring | 65.5% | 53.7% | 47.6 | 18.1% |

- docs/DESIGN.md records that staying down to 15% and taking every fight won 4 of 40 against the old rules, and says the walk home and back takes 20 s or more; measured here it is 14.5 s.

### Inferences
- My estimate of the ceiling: about 52% to 55% of living time for two equal CPU teams. The figure is set by a cycle (lose 72% of health on the ring in about 14 s, be away 11 s to get it back), and what one team gains in the fight the other pays in trips. A side that wins already stands at 66%.
- The measure rewards being knocked out: a knock-out costs 3.8 s of counted time against 11.4 s for a retreat, so "never leaves" scores 65.5% while playing far worse. Of all Pokémon time it gains under 5 points.
- The behaviours named in the question change who scores, not this figure. Staggering and waiting for a teammate address the 29% of the time a team has nobody on the ring and the 25% of arrivals alone against two or more. Trading when to go home addresses the knock-outs: nearly all are of Pokémon that turned away at 28% too late, so a rule that leaves by what the enemies there can do to it (their burst), not at a flat 28%, is the missing decision.
- Better measures: points a minute, the share of time a team has nobody on the ring while a fit teammate is on its way, or ring time of all Pokémon time against a fixed reference team.

### Gaps
- The patched runs change both teams, so they show how the figure moves, not who wins; differences of 1 to 3 points are inside the spread between matches.
- No staggering or burst-based retreat rule was built and played. Why the walk from the base takes only 4.5 s was not checked (probably the launch pad and the speed-up after respawning). The earlier helper `hill5.js` was not rerun.

## For each of the three: parameters, a missing decision, or structural?

### Takeaway
Ultimates on the Rift and the ring figure are mostly structural and partly artefacts of how they are measured; coins are half structural, with one missing decision worth about 100 coins. The decision work worth doing is small and specific in each case.

### Cited Findings
- Ultimates, Rift: measured 33.0%, first-fight replay 27.4%; Skirmish 17.1% and 9.2% (`an_ult.js`).
- Coins: measured 500, floor 254, replay with trips on lane and push calls 397 (`an_coin.js`).
- Ring: measured 51.1%; unavoidable walks 6.3% of living time; retreat cycle 38.0%; patched thresholds 50.5% to 53.8%; never leaving 65.5% with 47.6 knock-outs a match (`an_hill.js`, `hill_ab.js`).

### Inferences
| | Parameters | Missing decision | Structural or the measure |
|---|---|---|---|
| Ultimates | The 30% threshold against Ultimates that take a median 16% to 18%; requests dropped mid-move | Use when going down while retreating (also dash, leap and burrow ones); use on a push or when not committed; look for a fight when full | About five sixths of the Rift figure; on Skirmish about half |
| Coins | The 400 floor matters little (those coins are too few for a trip anyway) | Go home before a push or boss call when holding the next price | About 250 of 500 as price remainders, about 200 as the last minute's income; the measure itself |
| Ring | 1 to 3 points from the thresholds | Leave by what the enemies can do, stagger, come on together: fewer knock-outs and more points, not more ring time | Nearly all of the gap to 60%; the measure skips knocked-out time and so rewards knock-outs |

- Suggested aims that a better algorithm can be judged by (mine): fights with a full Ultimate left unused under 15% (now 30% to 32%) and knock-outs holding one under 5% (now 17% to 19%); item tiers within 0.1 of instant shopping at minutes 5 and 10 and about 400 unspent at the end; on the hill, knock-outs while retreating and time with nobody on the ring while a fit teammate walks.

### Gaps
- None of the missing decisions was implemented and played, so their effect on win rates is unknown.
