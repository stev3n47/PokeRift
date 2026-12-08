# Diagnosis: why CPU Pokémon are still knocked out alone against two or more on the Rift

Everything here was measured in this session by instrumenting CPU-only matches (no web sources), unless a line is marked
"inference". Scratch files: /tmp/claude-0/s/211508069339/scratchpad/dr/alone/ (called `dr/alone/` below).

Method, once, for all sections:
- `dr/alone/trace.js` plays Rift matches exactly as `node tools/sim.js --map rift --metrics N 5 15 <difficulty>` does (same
  line-up generator, seeds 1000 + n). Every 15 ticks (0.25 s) it writes every Pokémon's state, and for every knock-out the
  game's own 10 s damage log (`u.log`). For lone knock-outs it saves `snapshot(S)` from 2 to 16 s before.
  Runs: `node trace.js 0 1 normal`, `2 2`, `3 3`, `4 5`, `6 7` (Normal matches 0 to 7), `node trace.js 0 1 hard`.
- `dr/alone/analyze.py`, `agg.py`, `sig.py` read the traces (no simulation). `dr/alone/cf.js`, `cf2.js` restore snapshots and
  replay with one change. Nothing in the repository was changed (the what-if patches one line of game.js in memory).
- Sample. Normal, 8 matches: 127 knock-out events, 24 "alone against two or more" (19%), 20 "outnumbered by two or more"
  (16%), 12 both, 8 under an enemy tower (6%). Hard, 2 matches: 45 knock-outs, 7 alone (16%), 10 outnumbered (22%).
  Each match's result equals the published file line for line (/tmp/claude-0/s/211508069339/scratchpad/final/rift_normal.txt),
  so the Normal sample is the first 8 of the 10 matches behind the published 18% / 16% / 6%.
- With 24 knock-outs one case is 4 points, so every share is rough. The Hard figures (7 cases) only show whether the
  same pattern appears. Normal matches 8 and 9 (the two most one-sided of the published ten) were not traced.
- Simulation used: about 6.9 minutes of wall clock (5.4 minutes of processor time), one node process at a time.
- "In sight" means the victim's team can see the enemy (`hidden(S, team, m)` false). "Safety" means the reach of its own
  nearest standing tower or nexus. Seconds are counted back from the knock-out.

## 1. What was the victim doing, and what could it see, 8, 5, 3 and 1 s before?

### Takeaway
It was mostly healthy, in its own half, with the enemies in plain sight: 8 s before, 14 of 22 already had two enemies in
sight within 1,200 and the median health was 100%. It turned home late: 5 of 22 were retreating at 8 s, 9 of 24 at 3 s, 17 of 24 at 1 s.

### Cited Findings
Normal, 24 lone knock-outs (22 at 8 s: two victims were still knocked out from the time before). Source: `python3 dr/alone/agg.py`.

| | 8 s before | 5 s | 3 s | 1 s |
|---|---|---|---|---|
| Retreating (`u.ai.mode === 'back'`) | 5 of 22 | 9 of 24 | 9 | 17 |
| Health, median | 100% | 85% | 80% | 41% |
| On a team call (`u.ai.call`: boss, gank, push, defend, split) | 11 | 9 | 11 | 6 |
| In the enemy half of the map | 6 | 7 | 6 | 5 |
| Inside its own tower's reach | 3 | 3 | 6 | 5 |
| Two or more enemies in sight within 600 | 8 | 11 | 15 | 22 |
| Two or more enemies in sight within 1,200 | 14 | 15 | 17 | 22 |
| Two or more living enemies out of sight (anywhere) | 11 | 8 | 6 | 4 |
| The game's own "missing" state (3 unseen for 10 s, `missing`) | 0 | 0 | 0 | 0 |
| No teammate within 600 | 12 | 18 | 18 | 23 |
| No teammate within 1,200 | 6 | 7 | 7 | 8 |
| Enemies in sight within 600 more than twice its side's strength (the game's "outnumbered" test, game.js line 2168) | 3 | 8 | 14 | 22 |

- Hard, 7 lone knock-outs: retreating 1 / 2 / 4 / 6 of 7; median health 85% / 59% / 48% / 18%; two or more enemies in sight
  within 1,200 in 7 of 7 at every look; no teammate within 600 in 3 / 4 / 4 / 6. Source: same command.
- At the knock-out, 12 of 24 victims had exactly 2 enemies within 600, 2 had 3 and 10 had 4 or more. In its last 10 s the
  victim was hit by one enemy Pokémon in 2 cases, by two in 12, by three or more in 10. Towers, minions and wild Pokémon
  did more than a quarter of the damage in 1 case. Source: `agg.py` from `u.log`.
- `u.ai.mode` has only two values, `lane` and `back`; what the Pokémon is doing otherwise is in `u.ai.call`, `u.ai.jungle`
  and its role. Source: /home/user/PokeRift/js/game.js lines 378, 2107 to 2115.

### Inferences
- The victims are not blind and not hurt. In 18 of 24 no teammate was within 600 five seconds before, but in 17 of 24 one
  was within 1,200: they are near their team, not with it.
- The game's own tests look too near and fire too late: its enemy list stops at 700 (`foes`, game.js line 2083), its
  strength comparison at 600, and the "outnumbered" test was true for only 8 of 24 at 5 s.

### Gaps
- The exact branch of `aiInput0` taken each think was not recorded (it would need a patched engine); activity is derived
  from mode, call, role and position.

## 2. Classes of lone knock-outs, with shares and traced examples

### Takeaway
Half are a team call that leaves one Pokémon alone (sent alone, or a group that breaks up), a quarter are a launch-pad jump
from the base into enemies in sight, and only 3 of 24 are the textbook "1 v 1, then a second enemy arrives".

### Cited Findings
Normal, 24 lone knock-outs. Classes by the state when the second enemy came within 600 for good (rules in `agg.py`,
then each case read; the launch-pad class was confirmed from positions with `sig.py`).

| Class | Count | Retreating at the knock-out | What would have prevented it |
|---|---|---|---|
| I. Sent somewhere alone by a team call: walking to a boss den (3), a gank (3), the split push (1) | 7 (29%) | 3 of 7 | Arrival times and staying with teammates: don't walk to a den or a gank target ahead of the team when enemies in sight there outnumber those of yours there |
| II. Jumped from its base by launch pad and landed beside two or more enemies | 6 (25%) | 3 of 6 | Not taking a dangerous path: look at the landing spot before jumping |
| III. In a group when the second enemy came (1 to 3 teammates within 600), alone at the end because they fell or left first | 5 (21%) | 5 of 5 | A team decision: leave together, or don't start; one Pokémon's own rule cannot fix it |
| IV. Alone in its lane against one enemy when a second arrived | 3 (12%) | 3 of 3 | Earlier retreat on a wider look (2 cases); enemies missing from view (1 case) |
| V. Already walking home hurt when the second enemy came | 3 (12%) | 3 of 3 | A safer way home (towards teammates or a tower, not past the enemies) |

- In the brief's letters: (a) already retreating when caught: 17 of 24 (71%) at the knock-out, 9 of 24 three and five
  seconds before. (b) farming or pushing in the enemy half with enemies out of sight: 3 of 24 at most (the split-pusher,
  one top laner, one support). (c) on a team call the others had not reached or had left: 12 of 24 (classes I and III),
  16 if the four pad jumps made on a call are added. (d) an even fight turned by a second arrival: 3 of 24 (4 with one
  1 v 1 gank). (e) other: the 6 launch-pad jumps.
- (a) in detail, 17 victims retreating at the knock-out: they turned a median 3.2 s before, at a median 69% health; 1 of
  17 was below 45% when it turned. When it turned, two enemies were already within 600 in 14 of 17, an eventual attacker
  was nearer to its base than it was in 10 of 17, and by straight-line speeds two or more attackers could cut it off from
  safety in 14 of 17, one in 3, none in 0. Safety was a median 642 away. Source: `agg.py`.
- Hard, 7 cases: class I 2 (both a support called to defend a lane alone), class III 3, class V 2, no pad jump; 6 of 7
  retreating at the knock-out, turned a median 4.0 s before at a median 65% health.
- The 8 Normal knock-outs that are "outnumbered by two or more" but not "alone" all had 1 or 2 teammates within 600
  against 4 or 5 enemies: lost team fights. 6 of 8 were retreating; 4 of 8 were on a push, defend or boss call 5 s before.

Traced examples (Normal; match number, clock time):
- Class I, boss. Match 0, 8:17, Cacnea (support, level 8). On the Snorlax call, walking to the den alone at full health,
  no teammate within 1,200, 3 of 5 enemies out of sight. Two enemies in sight within 1,200 at -5.0 s, four within 600 by
  -2 s, all four nearer to its base than it was. It turned home at -1.2 s at 100% health.
- Class I, gank. Match 3, 5:39, Tympole (jungler, level 6, team 3.0 levels behind). On a gank call with five enemies in
  sight within 1,200 and no teammate within 600. At 100% health until -1 s, then hit by three; it turned home 0.2 s before.
- Class I, split push. Match 2, 10:16, Drifloon (bot, level 11), 0.63 to 0.75 down the enemy's side, no teammate within
  1,200 for 30 s, 3 of 5 enemies out of sight. It fought one enemy from -7 s; two more appeared in sight and within 600
  at the same moment, -1.8 s, with safety 1,272 away.
- Class II. Match 1, 6:48, Cyclizar (bot, level 7, team 3.4 levels behind): recalled, left its base at full health, jumped
  from (3266, 705) to (3285, 2139) and landed beside two enemies its team had had in sight for 5 s; out 2.5 s later.
  Match 5, 6:37 and 7:00, Pheromosa (jungler): healed at base from 33%, jumped on a gank call, out 1.5 s after two enemies
  were within 600; respawned, jumped again, out 6 s after respawning.
- Class III. Match 4, 8:33, Skiddo (top, level 9, team 2.4 levels behind): on a push call with 3 teammates within 600
  and 4 enemies in sight; 100% at -3 s, 33% at -1 s, hit by four. Match 7, 7:35, Sprigatito (support, level 10, team 2.4
  levels ahead): pushing 0.87 down the lane with two teammates; turned home at 73% 7 s before, safety 1,640 away (8 s).
- Class IV. Match 2, 3:52, Tropius (top, level 6): an even 1 v 1 just past the middle for 18 s (66% to 43%); the enemy
  jungler came out of the fog already within 600 at -4.5 s; it turned at once, 622 from safety (4.4 s), both could cut
  it off. Match 0, 9:47, Passimian (support, level 11): two enemies in sight within 1,200 from -10.5 s and within 600
  from -7.5 s; it fought 1 v 2 (its side 2,502 against 4,484, under the "twice as strong" bar) down to 61% at -2.5 s; at
  -5 s safety was 593 away (3.8 s) and neither could cut it off.
- Class V. Match 6, 6:16, Alomomola (support, level 7): turned home at 70% 8.8 s before; the second enemy was within 600
  1.6 s later and both could cut it off; health 70%, 55%, 20%, 9%.
- Code facts behind classes I and II. `padFor` (game.js lines 1510 to 1515) picks a pad only by the distance it saves and
  never looks at the landing spot. The jungler's gank target (lines 1953 to 1965) is scored by distance, health and lane
  side, without counting other enemies near it. `bossJob` (lines 2135 to 2138) walks to the den alone and waits 420 short
  of it only when fewer than two teammates are there.

### Inferences
- "About half are already retreating" (docs/DESIGN.md) understates it at the last second (71%) and misreads the cause:
  the retreat is not late in health (median 69% when it turns) but late in position. The triggers at game.js lines 2113
  to 2115 are all health thresholds, so a healthy Pokémon stands among two enemies until one of them hurts it.
- Classes I and III together (12 of 24) are a team-layer problem: `teamCalls` hands out calls by health and distance to
  the target, not by who can arrive together.

### Gaps
- The classes are rules plus reading 24 cases; another reader could move 2 or 3 cases between I, III and IV.
- The Hard sample had no pad case in 7; whether class II is as large on Hard is unknown.

## 3. How much warning was there, and was escape still possible?

### Takeaway
The warning is long and escape is possible when it comes: two enemies were in sight within 1,200 more than 8 s before the
knock-out in 16 of 24, and at that first sight 21 of 24 could reach safety without being cut off. By the time the victim
turned on its own, none could.

### Cited Findings
Normal, 24 cases. Source: `agg.py`. The cut-off test is straight-line: an attacker "can cut it off" if it reaches any point
of the victim's straight path to safety, within its own attack range, before the victim does (walls, dashes and slows ignored).
- The second enemy was within 600 for good a median 4.6 s before the knock-out.
- Two enemies were first in sight within 1,200 (looking back at most 15 s): under 2 s before in 1 of 24, 2 to 4 s in 3,
  4 to 8 s in 4, more than 8 s in 16.
- Notice between "two in sight within 1,200" and "the second within 600": under 0.5 s in 5 of 24 (three of them pad
  landings), 0.5 to 2 s in 3, 2 to 5 s in 6, over 5 s in 10.
- At that first sight: safety a median 271 away (1.9 s walk), 7 already inside their tower's reach, health median 100%,
  19 of 24 with a teammate within 1,200; cut off by none / one / two or more attackers: 21 / 1 / 2.
- Five seconds before: safety a median 413 away (3.0 s); cut off by none / one / two or more: 10 / 6 / 8. Three seconds
  before: 364 away (2.6 s); 6 / 8 / 10. When it turned (17 that did): 642 away; 0 / 3 / 14.
- The 17 that turned had stayed a median 5.5 s after two enemies were in sight within 1,200.
- Class IV (the brief's d), three cases: second enemy within 600 at 3.5 s, 7.5 s and 4.5 s before the knock-out; in sight
  within 1,200 11.7 s, 3.0 s and 0 s earlier than that. Class I split-pusher (the brief's b): 0 s notice, safety 904 away.
- Hard, 7 cases: two in sight within 1,200 more than 8 s before in 7 of 7; notice 2 to 5 s in 4, over 5 s in 3; safety
  at first sight a median 802 away (5.7 s); five seconds before, all 7 could be cut off by two or more.

What-if replays (Normal, 24 cases). Source: `node cf.js normal 0 3` (a replay with no change reproduced the knock-out at
the same tick in 12 of 12), `node cf2.js normal 0 3`, `node cf2.js normal 4 7`. From the snapshot nearest 3, 5 and 8 s
before: (1) the victim is forced into the game's own retreat; (2) a placebo: one extra random number is drawn, nothing else.
"Saved" = not knocked out up to 6 s after the real knock-out, or back in its base.

| Snapshot | Already retreating (forcing changes nothing) | Not yet retreating: saved by forced retreat | Not yet retreating: saved by placebo | Already retreating: saved by placebo |
|---|---|---|---|---|
| about 3 s before | 10 of 24 | 7 of 14 (50%) | 2 of 14 (14%) | 3 of 10 |
| about 5 s before | 9 of 24 | 11 of 15 (73%) | 5 of 15 (33%) | 6 of 9 |
| about 8 s before | 5 of 24 (2 still knocked out, 3 healing at base) | 13 of 19 (68%) | 7 of 19 (37%) | 5 of 5 |

- 6 of 24 were knocked out even when forced to retreat 7 to 9 s before, at 63% to 82% health then: two enemies were
  already on them, or the enemies were 2 to 3 levels above (matches 1, 1, 4, 6, 6, 7).

### Inferences
- An "escape time against arrival time" check can work: the information exists in sight early enough in about two thirds
  of the cases, and the window closes between the first sight (21 of 24 free) and 3 s before (6 of 24 free).
- These knock-outs are close calls. One random number changed 5 s earlier undoes a third of them, and among victims
  already retreating it undoes most. So the net gain of leaving earlier over chance is about 35 to 40 points among those
  not yet retreating (50% against 14%, 73% against 33%, 68% against 37%), and any fix must be judged over many matches.
- The situation became unwinnable, for the retreat as written, between 5 and 3 s before in the typical case, and 7 s or
  more before in the 6 cases where the team was levels behind.

### Gaps
- One placebo per snapshot is a thin estimate of chance (14 to 19 cases per row). No what-if was run on Hard.
- The forced retreat walks home; a retreat towards teammates or the nearest tower was not tried.

## 4. How much does the fog matter?

### Takeaway
Little. In no case of 24 was the second attacker unseen until under 2 s before the knock-out, and the game's "missing"
state was never on. Only 2 of 24 were true ambushes from the fog.

### Cited Findings
- Second attacker first seen at all (looking back 15 s) under 2 s before the knock-out: 0 of 24; under 4 s: 1 of 24.
  Second attacker first in sight within 1,200 under 2 s before: 2 of 24. Hard: 0 of 7 on all three. Source: `agg.py`.
- Second attacker in sight no more than 0.5 s before it was within 600: 5 of 24; three of these are pad landings, the
  other two are the jungler out of the fog (match 2, 3:52) and the split-pusher (match 2, 10:16).
- Two or more living enemies were out of sight somewhere in 11 of 22 at 8 s and 8 of 24 at 5 s, but the `missing` count
  (3 unseen for 10 s, `CALL.mia`, `CALL.miaT`, game.js lines 1832 to 1834) was below 3 at every look in all 24 and all 7.
- A signal "alone in the enemy half with two or more enemies out of sight" was on 5.0% of the time and flagged 6 of 24
  lone knock-outs on Normal and 0 of 7 on Hard. Source: `python3 dr/alone/sig.py`.

### Inferences
- A threat map built from last-seen positions would address 2 of 24 cases (8%, rough). The v60 "out of sight" rules did
  not move the metric (19% to 18%, docs/DESIGN.md) for this reason: the attackers are usually in sight.

### Gaps
- Enemies in tall grass count as out of sight here, as in the game; grass and fog were not separated.

## 5. Team behind in levels, and which roles?

### Takeaway
Two thirds of the victims' teams were behind in levels, nearly half by 1.5 levels or more, and supports and junglers are
16 of 24 victims.

### Cited Findings
- Normal, team's mean level against the other team's at the knock-out: behind by 1.5 or more in 11 of 24 (46%), behind by
  more than 0.5 in 16 (67%), ahead by more than 0.5 in 2 (8%); median gap -1.3. The victim was 2 or more levels under the
  mean of the enemies within 600 in 13 of 24. The game's own "behind" state (`S.behind`) was on in 12 of 24.
  Hard: 3 of 7, 5 of 7, 1 of 7. Source: `agg.py`.
- Roles, Normal: support 9, jungler 7, top 3, mid 3, bot 2. Of all 127 knock-outs: support 28, bot 33, jungler 28, mid 23,
  top 15. So a lone knock-out is 32% of a support's knock-outs, 25% of a jungler's, 20% of top's, 13% of mid's, 6% of
  bot's. Hard: support 3, jungler 2, top 1, mid 1 of 7. Source: `sig.py`.

### Inferences
- Supports and junglers are the roles the calls move about alone (boss walks, ganks) and that return from base by pad
  into fights. Being behind makes each such mistake fatal: the six cases a forced retreat could not save were all on
  teams behind, bar one.
- Lone knock-outs feed the one-sidedness already measured (78% of knock-outs to one side): the side behind supplies them.

### Gaps
- Whether being behind causes the lone knock-outs or the other way round cannot be told from 8 matches.

## 6. What could each fix remove, and which single signal is cheapest?

### Takeaway
The cheapest single check is the launch-pad landing spot: one condition, about 5 jumps a match affected, a quarter of
Normal's lone knock-outs. The most general signal is "enemies in sight within 1,200 against its own group within 600";
the most selective is arrival time against escape time.

### Cited Findings
Signals measured over whole matches (Normal: 35,294 Pokémon-seconds outside the base and not retreating; a knock-out
follows within 8 s after 1.9% of them, a lone one after 0.3%). "Flagged" = on at some second between 10 and 3 s before
a lone knock-out while the victim was not yet retreating. Source: `python3 dr/alone/sig.py`.

| Signal | On, share of time | Knock-out within 8 s when on (lone) | Episodes a match (followed by its knock-out within 10 s) | Lone knock-outs flagged, Normal (5 s or more before) | Hard |
|---|---|---|---|---|---|
| Today's test: enemies in sight within 600 more than twice its side's strength | 3.3% | 7.2% (2.6%) | 51 (10%) | 10 of 24 (5) | 4 of 7 |
| Alone (no teammate within 600) and two or more enemies in sight within 1,200 | 9.7% | 3.7% (1.6%) | 98 (5%) | 12 of 24 (10) | 4 of 7 |
| The same, outside its own tower's reach | 7.1% | 4.7% (2.0%) | 82 (6%) | 11 of 24 (9) | 4 of 7 |
| Enemies in sight within 1,200 outnumber it plus its teammates within 600, outside tower reach | 12.9% | 5.7% (1.3%) | 129 (7%) | 15 of 24 (13) | 7 of 7 |
| Arrival time: alone, and two enemies in sight could each reach it sooner than it could reach safety plus 1 s | 3.7% | 7.3% (3.7%) | 47 (10%) | 11 of 24 (9) | 4 of 7 |
| Today's strength test with the look widened from 600 to 1,200 | 7.3% | 6.7% (1.9%) | 94 (8%) | 12 of 24 (10) | 5 of 7 |
| Alone in the enemy half with two or more enemies out of sight | 5.0% | 4.1% (1.0%) | 49 (4%) | 6 of 24 (6) | 0 of 7 |

- Launch pads, Normal: 939 jumps from the base in 8 matches (117 a match). In 38 of them (4.8 a match) the landing spot
  had, at take-off, two or more enemies in sight within 700 and more than the jumper plus its teammates there: 8 of those
  38 were knocked out within 8 s of landing (0.4 to 5.9 s after), 6 of them lone. Of the other 901 jumps, 13 were knocked
  out within 8 s (2 lone). Hard: 11 such jumps of 250, 3 knocked out (none counted as lone). Source: pad count in this
  session from the traces (inline script, same data as `sig.py`).

### Inferences
Honest ranges for the share of lone knock-outs each fix could remove (Normal, from 24 cases; the lone share is 19% of all
knock-outs, so 25% of lone ones is about 5 points of that metric):
- Check the pad's landing spot before jumping (not a dangerous path): 10% to 25%. All 6 class II cases, less those that
  would walk into the same fight anyway; none seen in the 7 Hard cases.
- Don't send or follow a call alone (arrival times at the target, staying with teammates): 10% to 20%. Class I is 29%;
  perhaps half are avoidable without giving up the objective.
- Retreat on arrival time rather than on health (earlier retreat): 15% to 25%. The signal flags 11 of 24 in time, and a
  forced retreat nets about 35 to 40 points over chance; the upper bound is 46%. Cost: it is on 3.7% of the time
  (16 s a Pokémon a match, 47 episodes a match of which 10% end in a knock-out).
- A team rule for group fights that break up (class III and the 8 outnumbered-only knock-outs): 5% to 10% of lone ones,
  and it is the only lever on "outnumbered by two or more".
- A safer way home for those already retreating (towards teammates, not past the attackers): 5% to 15%.
- A threat map or "enemies missing" reasoning: 0% to 10%.
- These overlap; together a realistic aim is a third to a half of lone knock-outs, taking 19% to roughly 10% to 13%.
  That is my estimate, not a measurement.
- The single cheapest signal that covers the most cases is one count used in three places: enemies in sight within about
  1,200 of where the Pokémon is about to be, against its own teammates within 600 of that spot. Where it stands, it
  flags 15 of 24 (Hard 7 of 7); at the pad's landing spot it covers 6 more (overlap not computed exactly, at most 2);
  at a call's target it is class I's missing check. Its cost if used as a blunt "leave" rule is high (on 13% of the
  time), so it should gate walking forward, jumping and taking a call, and the arrival-time version should decide retreats.
- All of these are per-Pokémon reads of positions already in memory (10 Pokémon, a few distances each think); none needs
  search or a map grid.

### Gaps
- None of the fixes was implemented or tested; the ranges come from class sizes, the what-if and the signal counts.
- Signal thresholds (1,200, 600, the 1 s margin) were chosen once and not tuned; the cost is time on, not lost farm or objectives.
- Hard has 7 lone cases from 2 matches; the published Hard figure is 21% over 10 matches.
