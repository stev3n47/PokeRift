# Diagnosis: why CPU Pokémon are still knocked out alone against two or more on the Rift

STATUS: PRELIMINARY (first save; the classification table with shares, the warning/escape figures, the fog figures and the
signal comparison are being added in a second pass). Everything below is measured here unless marked as inference.

How it was measured (all scratch files are in /tmp/claude-0/s/211508069339/scratchpad/dr/alone/):
- `trace.js` plays CPU-only Rift matches exactly as `node tools/sim.js --map rift --metrics N 5 15 normal` does (same line-up
  generator, seeds 1000 + n) and writes every Pokémon's state every 15 ticks (0.25 s) plus every knock-out with the game's own
  10 s damage log (`u.log`), and saves engine snapshots (`snapshot(S)`) from 2 to 16 s before each lone knock-out.
  Commands: `node trace.js 0 1 normal`, `2 2`, `3 3`, `4 5`, `6 7` (Normal, matches 0 to 7) and `node trace.js 0 1 hard`.
- `analyze.py` reads the traces (no simulation). `cf.js` and `cf2.js` restore the snapshots and replay the seconds before
  a knock-out with a change (a what-if). The repository was not changed; the what-if patches one line of game.js in memory.
- Sample: 8 Normal matches = 127 knock-out events, of which 24 "alone against two or more" (19%), 20 "outnumbered by two or
  more" (16%), 12 both, 8 under an enemy tower (6%). 2 Hard matches = 45 knock-out events, 7 alone (16%), 10 outnumbered (22%).
  The per-match results equal the published file line for line (match 0: 13-10, match 1: 14-2, match 2: 12-1, match 3: 13-2 ...),
  so this is the same sample as the first 8 of the 10 matches behind the published 18% / 16% / 6%.
- With 24 knock-outs, one case is 4 points: every share below is a rough figure.
- Simulation time used: about 7 minutes of wall clock (about 5.5 minutes of processor time), one node process at a time.

## What-if: would leaving earlier have saved it? (measured, 24 lone knock-outs, Normal)

### Takeaway
Leaving 5 to 8 s before the knock-out saves about 7 in 10 of the victims that were not yet retreating, but so does pure
chance for about 1 in 3: these knock-outs are close calls. And 6 of 24 were lost even when forced to leave 7 to 9 s before.

### Cited Findings
- A replay from the latest snapshot with no change reproduced the knock-out at the same tick in 12 of 12 cases, so the
  what-if harness is exact. Source: `node cf.js normal 0 3`.
- For each lone knock-out, from the snapshots nearest 3, 5 and 8 s before: (1) the victim is forced into the game's own
  retreat (`u.ai.mode = 'back'`, kept on), (2) a placebo: one extra random number is drawn and nothing else changes.
  "Saved" = not knocked out up to 6 s after the real knock-out, or reached its base. Source: `node cf2.js normal 0 3`, `node cf2.js normal 4 7`.

| Snapshot | Already retreating then (forcing changes nothing) | Not yet retreating: saved by forced retreat | Not yet retreating: saved by placebo | Already retreating: saved by placebo |
|---|---|---|---|---|
| about 3 s before (2.0 to 4.0) | 10 of 24 | 7 of 14 (50%) | 2 of 14 (14%) | 3 of 10 |
| about 5 s before (4.0 to 6.0) | 9 of 24 | 11 of 15 (73%) | 5 of 15 (33%) | 6 of 9 |
| about 8 s before (7.2 to 9.0) | 5 of 24 (2 of them were still knocked out from the time before, 3 were healing or walking home) | 13 of 19 (68%) | 7 of 19 (37%) | 5 of 5 |

- 6 of 24 were knocked out even when forced to retreat 7 to 9 s before, at 63% to 82% health at that moment (matches 1,
  1, 4, 6, 6, 7): they already had two enemies on them, or enemies several levels above them.
- 17 of 24 were saved by the forced retreat from at least one of the three snapshots; 15 of 24 were saved by the placebo from
  at least one of the three.

### Inferences
- A knock-out "alone against two or more" is mostly the unlucky end of a risky situation, not a certain outcome: a change of
  one random number 5 s earlier undoes a third to a half of them. A fix has to lower the risk of the situation (being alone
  near two enemies), and its effect must be measured over many matches, not on these cases.
- The net effect of leaving earlier, over chance, is about +35 to +40 points among victims not yet retreating at that moment
  (50% against 14%, 73% against 33%, 68% against 37%). Applied to the whole class this is roughly a third of lone knock-outs
  at best for a perfectly timed retreat, less for a real rule that also fires when nothing would have happened.
- For the victims already retreating, the placebo saves 3 of 10, 6 of 9 and 5 of 5: their retreat nearly worked. A slightly
  earlier or faster retreat, not a different kind of decision, is what they lack.

### Gaps
- One placebo per snapshot is a thin estimate of chance (n = 14 to 19 per row).
- The forced retreat is the game's own walk home; a retreat towards teammates or a tower was not tried.

## Traced examples so far (Normal; seconds are before the knock-out)

- Match 0, 4:38, Cacnea (support, level 6). Farming its lane with one teammate, 3 enemies in sight within 1,200. The teammate
  leaves at -7 s; it walks on into the enemy half (0.47 → 0.68 of the lane). At -3 s four enemies are in sight within 600
  (their strength 4,405 against its 549) and it is still in lane mode; it turns home at -2.5 s at 52% health and is knocked
  out by the jungler and the mid laner. The signal "two or more enemies in sight within 1,200 and no teammate within 600" was
  on from -7 s.
- Match 0, 8:17, Cacnea (support, level 8), on the team call to the Snorlax den (`boss`), walking there alone at full health
  with no teammate within 1,200 and 3 of 5 enemies out of sight. Two enemies come into sight within 1,200 at -5.0 s, four are
  within 600 by -2 s, all four nearer to its base than it is. It turns home at -1.2 s at 100% health. Forced retreat 5 s and
  7 s before saves it; 3 s before does not; the placebo never does.
- Match 0, 9:47, Passimian (support, level 11), own half, 80% health. Two enemies in sight within 1,200 from -10.5 s and
  within 600 from -7.5 s, teammates 600 to 1,200 away. It stays and fights 1 v 2 (its side 2,502 against 4,484 at -5 s,
  which is under the "twice as strong" bar) until 61% at -2.5 s. At -5 s its tower's reach was 593 away (3.8 s) and neither
  attacker could cut it off.
- Match 1, 5:15, Spinarak (mid, level 6, its team 2.6 levels behind). Two enemies of level 9 within 600 from -10 s. It
  turns home at -7 s at 72% health, is inside its own tower's reach from -3 s, and is knocked out there. A forced retreat
  7 s before did not save it.
- Match 1, 6:48, Cyclizar (bot, level 7, team 3.4 levels behind). Leaves its base at full health, takes a launch pad, and
  lands 2.8 s later beside two enemies that its team had in sight for 5 s. Turned home at 75%, knocked out 1.5 s later.
- Match 2, 3:52, Tropius (top, level 6). An even 1 v 1 just past the middle of its lane for 18 s (66% → 43% health). The
  enemy jungler comes out of the fog already within 600 at -4.5 s (3 of 5 enemies were out of sight at -5 s); it turns home at
  once, 622 from its tower's reach (4.4 s), and both can cut it off. Forced retreat 4.7 s before fails, 8.7 s before works.
- Match 2, 10:16, Drifloon (bot, level 11), the split-pusher (`lane:2+push+split`), 0.63 to 0.75 down the enemy's side with
  no teammate within 1,200 for over 30 s and 3 of 5 enemies out of sight. It fights one enemy from -7 s; two more appear in
  sight and within 600 at the same moment, -1.8 s, with safety 1,272 away.
