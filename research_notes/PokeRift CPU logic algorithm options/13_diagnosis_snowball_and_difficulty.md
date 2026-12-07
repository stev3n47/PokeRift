# Diagnosis: one-sided Rift matches and uneven difficulty levels (code reading and instrumented matches, version 62)

Status of this file: written on 2026-12-07 from work done on 2026-12-06/07. Everything marked "measured here" was run by me with
scratch harnesses in `/tmp/claude-0/s/211508069339/scratchpad/dr/snow/` (nothing in the repository was edited). Simulation
time used: about 6 minutes of the 8 allowed. Sample sizes are small and are stated with every number.

How to read the sources: "code" means `/home/user/PokeRift/js/game.js` at the line given; "design" means
`/home/user/PokeRift/docs/DESIGN.md`; "earlier result" means a file under `/tmp/claude-0/s/211508069339/scratchpad/` that I
only read; "measured here" gives the command.

Harnesses (all in `/tmp/claude-0/s/211508069339/scratchpad/dr/snow/`):
- `rift_trace.js <minutes> <match index...>`: plays the Rift matches of `node tools/sim.js --map rift --metrics 10 5 15 normal`
  (same line-ups, seed 1000+n) and writes `trace_15m_<n>.json`: every 30 s each team's levels, coins earned, item tiers,
  knock-outs, towers, bosses, plan, "behind" flag; every knock-out with where it happened; twice a second what every CPU is
  doing. It wraps `hurt` and `koBounty` inside the vm context to record damage between Pokémon and bounties. The end results
  of matches #0 to #3 are identical to the earlier result file `final/rift_normal.txt`, so the instrumentation does not
  disturb the match.
- `analyze1.js`, `analyze2.js`: read the traces (no simulation).
- `diff_ab.js <X> <Y> <first line-up> <line-ups>`: Skirmish 3 v 3, 10 minutes, difficulty X against Y, every line-up from
  both sides, with the line-ups and seeds of `tools/sim.js`. Variants are extra entries added to `DIFF` in the vm context
  only. Outputs: `ab_easyD_0-5.txt`, `ab_easyD_6-11.txt`, `ab_normT_0-5.txt`, `ab_hard_0-2.txt`.

## 1. Snowball timeline: when is the lead established, and does the side that is ahead early win?

### Takeaway
In the four traced matches the winner's level lead first passed 0.5 a Pokémon between minute 1.5 and 3.5, in every case in or
right after the 30 seconds in which it took the first dragon (minute 2.4 to 3.3), and before knock-outs had separated the
teams. Only the two stomps went on to a 2-level lead (minute 3.5 and 4.0) and were over 2.5 and 5.5 minutes later; in the two
close matches the lead never reached 2 levels and the trailing side came back through bosses.

### Cited Findings
- Sample: Rift matches #0 to #3 (5 v 5, 15 minutes, Normal), the first four of the ten in the earlier result. Measured here:
  `node rift_trace.js 15 0 1` and `node rift_trace.js 15 2 3`, then `node analyze1.js 0 1 2 3`. Not chosen by outcome.
- The four matches (winner W, loser L; levels are per Pokémon; "KO" means a knock-out credited to a Pokémon):

| Match | Result | Lead ≥ 0.5 | ≥ 1 | ≥ 2 | First dragon | First credited KO | First tower |
|---|---|---|---|---|---|---|---|
| #0 | blue on time, KOs 13-10, structures 4-4 | 3.5 | 5.5 | never (peak 1.4 at 8.0, gone at 9.0, L ahead by 1.0 at 11.0) | 3.28 to W | 4.63 | 5.75 to W |
| #1 | blue, core at 9.0, KOs 14-2, structures 7-0 | 1.5 | 2.5 | 3.5 | 2.38 to W | 3.51 | 2.95 to W |
| #2 | red, core at 12.2, KOs 1-12 (the winner had one KO), structures 6-2 | 3.0 | 3.0 | never (within 1 level all match) | 2.55 to W | 1.01 (L's) | 5.42 to W |
| #3 | blue, core at 6.5, KOs 13-2, structures 5-0 | 3.0 | 3.0 | 4.0 | 3.02 to W | 0.74 (L's) | 4.51 to W |

- The side ahead on levels: at minute 3 it was the eventual winner in 3 of 3 matches (the fourth was level); at minute 5 in 4
  of 4 (by 4, 10, 2 and 17 levels in total); at minute 8 in 3 of 3 (by 7, 22 and 1; match #3 was over). On coins earned at
  minute 3 the winner was ahead in 4 of 4 (by 68, 686, 72 and 519). On knock-outs at minute 5 the winner was ahead in 3 and
  4 behind in one (#2). Measured here, same commands. Four matches: weak evidence for a frequency.
- In the ten Normal Rift matches of the earlier result (`final/rift_normal.txt`) the team that took the first tower won 7
  of 10 (#5, #6 and #7 were won by the team that lost the first tower). Read from the "fell:" lists in that file.
- The first dragon went to the eventual winner in all four matches, and the winner's lead grew by 0.8 to 1.0 level a
  Pokémon in the half minute around it (for example #1: 3.4 against 3.0 at 2.0, then 5.0 against 3.8 at 2.5, with no
  credited knock-out on either side). Measured here.
- Why one dragon is worth that much, from the code: the dragon uses `WILD.boss` (xp 320, line 27), and `riftBoss` (line
  1441 to 1456) gives that XP to all five Pokémon of the team, 70 coins each (`RIFT.coin.dragon`, line 41) and a lasting 5%
  damage stack (`RIFT.dragonK`, line 39, applied in `hurt` line 560). With the 15-minute XP pace (`xpK` = 1.3 × (10/15)^1.05
  ≈ 0.85, line 413; × about 1.13 at minute 2.5, `gainXp` line 832) that is about 308 XP each, where level 3 to 4 costs 220
  and 4 to 5 costs 280 (`XP_AT`, line 154): 1.1 to 1.4 levels for each of five Pokémon. A knock-out of a level-4 Pokémon is
  110 + 22 × 4 = 198 before the same factors (line 1016), to the one who lands it and 60% to helpers.
- At the samples just before the first dragon fell (minute 2.0 to 3.0) the winner's team plan was `boss` and the loser's
  was a trade push (`push` with `trade: true`) in all four matches; in #0 and #3 both teams were on a trade push at minute
  2.0. Measured here (the `plan W / L` column of `analyze1.js`). The trade rule is `bestPlan` line 1980 to 1997: a team that
  sees two or more enemies within 900 of a den, and more of them than its healthy Pokémon minus two, takes "something
  else"; a trade push scores 0.9 × the personality's trade weight.
- The line-up did not obviously decide it: the sum of role fit (`ROLE_FIT`, line 453) was winner 9 against 10, 10 against
  9, 12 against 10 and 13 against 11. Measured here; four matches cannot show a line-up effect either way.
- Match #2 shows that knock-outs and the win are different things: blue made 12 knock-outs to 1 and lost. Red took three
  dragons and Rayquaza (minute 11.06) and then a tower, an inhibitor, a tower and the nexus between 11.81 and 12.21.
  `sim.js`'s "the side with more knock-outs had 78% of them" counts this match as one-sided for blue. Measured here and
  `tools/sim.js` line 52.

### Inferences
- The first lead on the Rift is mostly the first dragon, not the first knock-outs: it is worth about one level to five
  Pokémon at once, at the point where levels are cheapest. Which team gets it seems to be decided by which team starts it
  while the other is on a "trade" push that cannot take a full outer tower at minute 2 to 3 (the first towers fell at 2.95
  at the earliest, to the dragon's taker). This is an inference from four matches and from plans sampled every 30 s; I did
  not trace the den fights themselves.
- A lead of about 1 level is not yet decisive (#0 and #2 came back or stayed level); a lead of 1.5 to 2 levels at minute 3
  to 4 was (#1 and #3). See section 2 for what changes at that point.

### Gaps
- How often the side ahead at minute 3, 5 and 8 wins needs tens of matches; I have four (three more are being added, see
  the addendum at the end if present).
- I did not record who was at the den, in what numbers and health, when the first dragon was started.

## 2. What the trailing CPUs do: refuse fights, or take fights they lose?

### Takeaway
They keep fighting and lose. A team 1.5 or more levels behind is in contact with enemy Pokémon as much as any other team
(42% of its time), the strength rule still says "fight" in 46% of those moments (66% when level), it is in a taken-up
fight 36% of that time (44% when level), almost always in its own half and about half the time in its own tower's reach,
and it loses those exchanges 1 knock-out to 7.7 and deals 0.3 of the damage it takes.

### Cited Findings
- Method: every 30-second stretch of the four traced matches is put in a class by the team's level difference at its
  start; CPUs are sampled twice a second. "Contact": an enemy Pokémon in sight within 600. "Rule says fight": my
  recomputation of `aiInput0`'s sums (line 2095 to 2101: own `fightPow` plus 0.75 of each teammate within 600 that is not
  retreating, × 1.4 in its own tower's reach, × nerve, against 0.85 of the enemies' sum; the 20% weight on the chosen foe in
  line 2160 is left out). "In a taken-up fight": `fight()` was called for an enemy Pokémon in the last half second
  (`u.ai.fT`, line 2295). Measured here: `node analyze2.js 0 1 2 3`.

| Class (levels a Pokémon) | Team-minutes | In own half | In own tower's reach | Contact | Rule says fight / neither / outnumbered | In a taken-up fight (of contact) | Damage to enemy Pokémon a minute | KOs made / suffered a minute | Coins a minute | Levels a minute (team) | Structures taken a minute |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ahead by 1.5+ | 9 | 30% | 15% | 45% | 84 / 9 / 7% | 39% | 5,249 | 2.56 / 0.33 | 1,253 | 6.3 | 1.22 |
| ahead by 0.5 to 1.5 | 11 | 58% | 27% | 40% | 68 / 20 / 12% | 43% | 3,639 | 0.45 / 0.64 | 1,008 | 4.0 | 0.45 |
| level (within 0.5) | 42 | 69% | 31% | 41% | 66 / 23 / 11% | 44% | 3,436 | 0.69 / 0.69 | 992 | 5.4 | 0.24 |
| behind by 0.5 to 1.5 | 11 | 77% | 36% | 42% | 62 / 26 / 11% | 46% | 2,984 | 0.64 / 0.45 | 1,108 | 5.5 | 0.18 |
| behind by 1.5+ | 9 | 94% | 48% | 42% | 46 / 30 / 23% | 36% | 1,559 | 0.33 / 2.56 | 990 | 4.8 | 0 |

- The "1.5+" rows come only from matches #1 and #3 (the two stomps); the middle rows mostly from #0 and #2.
- Where the fights of a team 1.5+ behind happen: 95% of its taken-up fights are in its own half and 45% in its own tower's
  reach; 53% of its contact is in its own tower's reach. Of the damage the leading side deals, 98% lands on Pokémon standing
  in their own half and 31% on Pokémon standing in their own tower's reach. The leaders spend 12% of their time in an enemy
  tower's reach (4% when level). Measured here.
- All 27 knock-outs suffered by the losers of #1 and #3 were in their own half: 11 in their own tower's reach, 16
  elsewhere in their half, none in the enemy half. In #1 the killer was 2 to 5 levels above the victim in every one from
  minute 3.5 on (for example level 10 on 6, 13 on 8). Measured here (`analyze1.js`, the KO list).
- A team behind by 0.5 to 1.5 levels is not losing: 0.64 knock-outs made to 0.45 suffered, and it gains levels faster than
  the team ahead by that much (5.5 against 4.0 a minute). The break is at about 1.5 levels. Measured here; 11 team-minutes.
- Income does not collapse for the trailing side: 990 coins a minute against the leader's 1,253 (79%), because `coinK`
  (line 236 to 240) reached 1.2 to 1.31 for the trailing team and 0.70 to 0.78 for the leader. What separates them is
  levels (4.8 against 6.3 a minute), knock-outs and structures. Measured here.
- What `fightPow` counts (line 2049 to 2054): health and shield × (1 + 0.1 × level) × (1 + 0.03 × item tiers), × 1.2 with the
  Ultimate ready, × 0.85 with both moves recharging. Stats grow 7.5% a level (design, "Growing during the match"), so a
  3-level gap (10 against 7) is 1.075³ × 2.0/1.7 ≈ 1.46 in `fightPow` at equal health shares.
- The own-tower factor (line 2097 and 2100): `myAll *= 1.4` whenever the CPU itself stands in its own tower's reach,
  wherever the enemies stand. But a tower only turns on an enemy Pokémon that hits one of its team's Pokémon from inside
  the tower's reach (`hurt`, line 588: `dist(w, src) < rr`), and it shoots minions first (design, "Lane, minions and
  towers").
- `diver` (line 2159): an enemy inside the CPU's own tower's reach is fought whenever the enemies are not more than twice
  as strong, without the 0.85 test.
- "Playing safe when behind" (`behindNow` line 1855, `PERS_BEHIND` line 1853 to 1854) fired in all four matches: for the
  loser of #1 at 2.96 (1.8 levels down), of #3 at 3.02 (1.8 levels down), of #0 at 6.79 (three structures down), and in #2
  for the eventual winner at 10.84 (ten knock-outs down while level on levels and ahead on structures), 1.4 minutes before
  it won. Measured here (`behind first on` in `analyze1.js`).
- What the flag changes, from the code: nerve is capped at 1 (only the Aggressive personality is above 1), pushing needs
  two Pokémon up (only Aggressive needed one; Patient needs two late instead of one), defending sends two instead of one,
  the jungler ganks only below 55% health, trades weigh 20% more. It does not change the per-Pokémon fight rule for the
  other three personalities, the 1.4 tower factor, the value of bosses, or where laners stand. Both stomped teams (#1, #3)
  were Objective-hungry, whose nerve is already 1.
- With the flag on and 1.5+ levels behind, the calls were: none 56% of Pokémon-time, defending a lane 20% (4% when level),
  push 9%, gank 8%, boss 7%; the team had no plan 80% of the time. Measured here.
- The design document records that "starting no plan at all while two Pokémon down" was tried and removed because the
  survivors "went back to their lanes one by one and more of them were knocked out alone" (design, "What was measured",
  the list of things tried).

### Inferences
- `fightPow` understates a level gap. My own reckoning, not measured: a level multiplies attack, defence and health by
  1.075, so damage dealt rises and damage taken falls by that factor and health rises by it, which is about 1.075^(3L) in
  fighting strength: 1.9 at three levels, before evolutions, the Ultimate at level 9 and stronger basic attacks. `fightPow`
  says 1.46. With the 1.4 tower factor a CPU three levels down standing by its tower rates itself at 1.4/1.46 ≈ 0.96 of a
  like-for-like attacker and fights (the bar is 0.85). The measured mean ratio at contact for teams 1.5+ behind is 1.11 by
  the CPUs' own sums while they lose 7.7 to 1, which fits this.
- The tower factor is applied where the tower often cannot help: against ranged attackers standing outside its reach and
  while enemy minions hold its aim. I did not measure how often the attacker stood outside the tower's reach.
- So the snowball's amplifier on the trailing side is not timidity. It is a strength estimate that is too kind to the
  weaker side by its own tower, which feeds the leaders knock-outs (XP, 80 coins and a longer absence each) at the place
  the trailing team is told to make its stand.
- The "behind" flag is close to a no-op for three of the four personalities, and its ten-knock-outs test can mark a team
  that is winning on structures and bosses (#2).

### Gaps
- No direct check of `fightPow` against fight outcomes (for example: of fights taken at a ratio of 0.85 to 1.2, how many
  were won, by level gap). That would be the measurement to make before changing the formula.
- Whether the trailing side gives up farm: its coins hold up (catch-up), its levels do not; I did not separate lane XP
  from knock-out and boss XP.

## 3. What the leading CPUs do: do they convert?

### Takeaway
Yes. A team 1.5+ levels ahead takes 1.2 structures a minute and 2.6 knock-outs a minute, spends 70% of its time in the
enemy half and fights at the enemy's towers; the two stomps ended 2.5 and 5.5 minutes after the lead reached 2 levels.
Most of it happens without a team plan.

### Cited Findings
- Ahead by 1.5+ (9 team-minutes, matches #1 and #3): plan `push` 37% of the time, `boss` 4%, none 59%; calls: none 58% of
  Pokémon-time, push 34%. Structures taken 1.22 a minute against 0.24 when level. Measured here (`analyze2.js`).
- From a 2-level lead to the nexus: #1 minute 3.5 to 9.0, #3 minute 4.0 to 6.5. From the first tower to the nexus: #1
  2.95 to 8.98, #3 4.51 to 6.50. Measured here.
- The earlier result has 2 of 10 Normal matches over in under 55% of the time (#3 at 6.5 and #6 at 8.2 minutes) and a mean
  of about 10 minutes (`final/rift_normal.txt`).
- Without a plan a CPU still pushes: `pushTower` (line 2422 to 2431) walks in and hits the tower whenever its own minions
  are under it and hold its aim; a team push needs numbers (two Pokémon up, one for Aggressive), a buff, or a power spike
  (`bestPlan` line 1993 to 1996).
- Knock-outs under an enemy tower are 6% of all on the Rift at version 62 (design, "What was measured"), so the leaders'
  time under enemy towers is not costing them.

### Inferences
- The short matches are the leaders converting efficiently plus the trailing side dying in front of them (section 2).
  Nothing in the leaders' play looks like an error that a decision change should remove; making leaders convert less
  would be making them play worse.

### Gaps
- Whether leaders take Snorlax and Rayquaza before pushing was not examined beyond the boss lists (in #1 the leader took
  Snorlax at 8.2 and the nexus at 9.0).

## 4. Comeback rules in the engine, and whether the CPUs use them

### Takeaway
The Rift's comeback rules are a coin bounty on leaders, coin catch-up, a shorter respawn, more boss XP and more XP for the
far-behind Pokémon. The CPUs read none of them when they decide: targets and ganks ignore bounties, and the team plan
values a boss less, not more, when the team is behind.

### Cited Findings
- Rules on the Rift, from the code (they stay as they are): `koBounty` (line 166 to 170): 30 coins per knock-out of a
  streak beyond the first plus 5% of the team's lead in coins earned, up to 250, on top of 80 for the knock-out; `coinK`
  (line 236 to 240): up to 60% more coins for the team behind on coins earned, 30% less for the one ahead; respawn up to
  15% shorter or longer by the coin lead (line 1010 to 1011); knock-out XP by level gap, `gapXp` (line 174): 20% more per
  level the victim is above past the first, up to 80%; `xpCatchUp` (line 828): 10% more XP per level a Pokémon is behind
  the enemy average past the first, up to 20%; boss XP × min(2, 1 + 0.25 × levels behind) (`riftBoss`, line 1443). The
  Skirmish rules (`shutdown`, `bossBounty`, `goalBounty`, line 160 to 164) return 0 on the Rift.
- `koBounty` is called in one place, when a Pokémon is knocked out (line 1010). No CPU code reads it: the target score in
  `aiInput0` (line 2142 to 2145) is distance, health share, "can be finished", class, a tower over it and the current
  target; the jungler's gank score (line 1957 to 1964) is distance, health share and position.
- The boss score in `bestPlan` is multiplied by `(1 + 0.08 × lead)` with the level lead clamped to ±2 (line 1973 and
  1988): 16% more for a team two levels ahead, 16% less for a team two levels behind, which is the team the engine would
  pay up to double XP.
- Bounties on the leaders grew to the cap and were rarely collected: in #1 the highest bounty on a winner's Pokémon was
  250 at the end and the losers collected one twice (55 and 156 coins); in #3 it reached 232 and was collected once (46).
  Measured here.
- Bosses and the trailing side: in #0 the trailing team took the second dragon (6.72), Snorlax (8.34) and Rayquaza (10.65)
  and went from 1.4 levels down at minute 8.0 to level at 9.0; in #2 the team that was 12 knock-outs down won through three
  dragons and Rayquaza. In #1 the losers took no boss; in #3 one dragon in the last second. Measured here.
- Defending where the tower helps: the trailing side does stand at its towers (48% of its time in a tower's reach) and
  dies there (11 of 27 knock-outs), see section 2.

### Inferences
- The comeback rule that visibly worked in these matches is boss XP; the CPUs' plan score works against it for a team
  behind. The bounty is not used at all.

### Gaps
- I did not measure how much XP the catch-up rules actually paid.

## 5. Difficulty: which `DIFF` entries carry the gaps

### Takeaway
By the code, the Ultimate chance is nearly inert (it is rolled again at every decision), aim error is small between Normal
and Hard, and counter items barely matter in ten minutes. In small experiments, giving Easy back Normal's nerve, scoring
threshold and Ultimate chance did not change its results (it lost 20 of 24 either way), and giving Normal Hard's think
interval alone won nothing (5 of 12). What visibly differs in play between Hard and Normal is dodging, the share of
contact spent fighting and how often they score. All of this is weak evidence.

### Cited Findings
- `DIFF` (line 334 to 338): easy `{ think 22, err 0.35, engage 0.75, scoreAt 30, ult 0.4, dodge 0, dmg 0.85, resp 1.25,
  item false, counter 0 }`, normal `{ 12, 0.15, 1, 20, 0.75, 0.3, 1, 1, counter 1 }`, hard `{ 5, 0.03, 1.15, 14, 1, 0.7, 1,
  1, counter 2 }`.
- Where each field is used:
  - `think`: the next decision comes `think` + 0 to 5 ticks later (line 2070 to 2071); a CPU hit while below half health
    decides at once whatever its difficulty (`urgent`, line 2069).
  - `err`: in `startCast` (line 1133 to 1135) the aim is turned by a uniform angle within ±err/2: ±0.175 rad (10°) on Easy,
    ±0.075 (4.3°) on Normal, ±0.015 (0.9°) on Hard. At 400 units that is up to 70, 30 and 6 units to the side.
  - `engage`: the nerve in the fight test `myAll × nerve > (0.8 × theirAll + 0.2 × foe) × 0.85` (line 2101 and 2160). Easy
    needs to be 13% stronger, Normal accepts 85%, Hard 74%.
  - `scoreAt`: each CPU's own threshold is `scoreAt` + 0 to 11 (line 378), so 30 to 41 on Easy, 20 to 31 on Normal, 14 to
    25 on Hard, then scaled by health and other things (line 2202 to 2205).
  - `ult`: `rnd() < D.ult` inside `fightMoves` and `finisher` (line 2374 and 2397), that is at every decision in which the
    rule would use the Ultimate. A Normal CPU that fails the roll rolls again about 14 ticks later, so 0.75 delays an
    Ultimate by about 5 ticks on average; Easy's 0.4 by about 37 ticks (0.6 s). The dodge chance, in contrast, is judged
    once per wind-up (`A.dseen`, `z.dg`, line 2273 to 2285).
  - `dodge`: line 2102 and `dodge()` (line 2268 to 2289).
  - `dmg`: in `hurt` (line 542) and in the CPU's own estimate `estDmg` (line 2035), so Easy also judges "I can finish it"
    less often.
  - `resp`: respawn time (line 1011). `item`: battle items off (line 790). `counter`: `cpuBuild` (line 267).
  - Checks for Easy by identity: no plan noise (line 1860), no 2 v 1 rotations (line 1937), no trades and no power-spike
    pushes (line 1973 to 1994). These are Rift only; Skirmish's `skCalls` (line 1479) has no difficulty test.
- Earlier results (3 v 3 Skirmish, each line-up from both sides): Normal beat Easy 216 of 240, Hard beat Normal 46 of 80,
  Hard beat Easy 223 of 240 (design, "Difficulty"; files `p7/*.txt`). 46 of 80 is 58% with a 95% interval of about 47% to
  68%: the Normal to Hard gap is itself not firmly different from even.
- In those Hard and Normal files the blue side won 50 of 80 (Normal as blue 22 of 40, Hard as blue 28 of 40; `p7/
  normal_v_hard.txt`, `p7/hard_v_normal.txt`). The side effect is as large as the difficulty effect in that sample.
- Experiment A, Easy's decision thresholds restored (measured here: `node diff_ab.js normal easyD 0 6` and `... 6 6`; 24
  matches, 12 line-ups from both sides). `easyD` is Easy with `engage 1, scoreAt 20, ult 0.75` and everything else Easy's
  (think 22, err 0.35, dodge 0, dmg 0.85, resp 1.25, no battle item, counter 0). Normal won 20 of 24 (83%, 95% interval
  about 64% to 93%). On the same 12 line-ups and seeds, real Easy also lost 20 of 24 (`p7/normal_v_easy.txt` and `p7/
  easy_v_normal.txt`, matches #0 to #11). Points a match: the variant 58 against Normal's 144 (29% of the points); real
  Easy 48 against 180 (21%). Weak evidence (24 matches) that these three entries do not carry the Easy gap.
- What differed in play in experiment A (per match, 24 matches): moves aimed at a Pokémon that hit: Normal 74% (its target
  never dodges), the Easy variant 65 to 66% (its target dodged about 45 of its 151 aimed moves); damage to Pokémon 32,800
  against 24,000 (0.73, where the damage cut alone gives 0.85); knock-outs 10.5 against 4.4; energy carried when knocked
  out 112 against 204 a match; in a taken-up fight 39 to 40% of contact against 35 to 37%; Ultimate ready 20% of unlocked
  time for both.
- Experiment B, Hard's think interval alone (measured here: `node diff_ab.js normT normal 0 6`; 12 matches, 6 line-ups
  from both sides). `normT` is Normal with `think 5`. It won 5 of 12 (42%, 95% interval about 19% to 68%); points 94
  against 103, knock-outs 7.8 against 7.3, damage to Pokémon 35,100 against 34,500, aimed moves that hit 69% against 67%.
  It dodged more with the same 30% chance (69 against 53 a match). Weak evidence (12 matches) that thinking faster alone
  does not win.
- Profile of Hard against Normal (measured here: `node diff_ab.js hard normal 0 3`; 6 matches, the first three line-ups
  of the earlier 80, so not new evidence on the win rate: Hard won 4). Per match: dodges 128 against 51; aimed moves that
  hit: Hard's 72%, Normal's 60% (67 to 69% in Normal against Normal above); damage from moves 18,200 against 12,400; rule
  says fight in 77% of contact against 60%, in a taken-up fight 46% against 39%; scores 4.8 of 23 points against 2.0 of 37
  points; Ultimate ready 14% against 16% of unlocked time; Ultimates used 27 against 21.
- The design document says of dodging: "Hard's dodging matters more against a player, whose moves it sees wind up, than
  in these CPU-only matches" (design, "Difficulty"). The counts above do not support the second half: CPU moves wind up
  too, Hard dodged about 0.8 times per move aimed at it, and Normal's moves landed 60% of the time against Hard and 67 to
  69% against Normal.

### Inferences
- Normal to Hard, by reasoning plus the profile: dodging (0.3 to 0.7) is the entry with the largest visible effect on what
  happens in a fight (hit rate and move damage of the other side). Nerve (1 to 1.15) and the scoring threshold (20 to 14)
  change how often Hard fights and scores; whether either wins matches is not shown. The think interval alone showed
  nothing in 12 matches; it may only matter together with dodging, since a dodge can start only at a decision. Aim error
  (4.3° to 0.9°) is worth a few points of hit rate at most. The Ultimate chance is close to inert as coded. Counter items
  need coins and time a 10-minute Skirmish hardly gives. None of this was isolated field by field; a 12- or 24-match
  experiment cannot split a gap that is 8 points in total.
- Easy to Normal: the gap is not in Easy's decision thresholds (experiment A). It is in what remains: the 15% damage cut
  (also in its own estimates), the 25% longer respawn, the think interval (22 to 27 ticks), the aim error (it costs about
  9 points of hit rate together with Normal's dodging), no dodging and no battle item. Which of these weighs most I did not
  separate. By reasoning the damage cut compounds: every even exchange is lost, a knock-out costs energy (Easy lost about
  twice the energy to knock-outs), XP and a longer wait.
- "Simpler team play" cannot explain the Skirmish figure: the checks for Easy are all in the Rift's team code.

### Gaps
- Not run (budget): Normal with only Easy's damage cut and respawn (`normS` in `diff_ab.js`) against Normal, which would
  say how much of the Easy gap the two stat entries carry; Hard with Normal's dodge chance; any Rift difficulty match.
- 12 and 24 matches give intervals 40 to 50 points wide. Read every difficulty result above as a direction, not a size.

## 6. Decision-side levers (mechanism and risk), within the fixed rules

### Takeaway
On the Rift the levers with a measured mechanism behind them are on the trailing side: a fight estimate that stops
overrating the weaker side at its own tower, a boss valuation that agrees with the catch-up rule, a first-dragon decision
that does not trade it for a push that cannot succeed, and bounty-aware targets. For difficulty, the existing decision
entries do not carry the Easy gap, so they cannot narrow it; Normal to Hard can be widened through behaviour a player
sees (Ultimates, dodging already, plan quality).

### Cited Findings
- Every lever below rests on findings cited in sections 1 to 5; the mechanism and risk statements are my own reasoning.

### Inferences
Rift, when behind:
1. **Count a level gap for what it is in the fight estimate.** Mechanism: teams 1.5+ behind take up fights in 36% of
   contact and lose 7.7 to 1; `fightPow` rates a 3-level gap at 1.46 where the stats suggest about 1.9. A steeper level
   term, or a comparison built on `estDmg` and `burst` (time to knock out each way), would make them decline. Risk: a
   CPU that declines needs something better to do; the removed v60 rule shows that scattering gets them picked off, so
   this needs lever 3 with it. Also changes fights in every mode, so the Skirmish and difficulty figures move.
2. **Give the own-tower factor only where the tower will shoot.** Mechanism: 1.4 is applied to any CPU in its tower's
   reach; 11 of 27 of the stomped teams' knock-outs were in their own tower's reach. Count it only for enemies inside the
   tower's reach (or about to be), and not while enemy minions hold the tower's aim. Risk: towers are given up sooner;
   a team that never stands at its tower loses structures faster, and structures decide the Rift.
3. **Defend together one tower back.** Mechanism: with the flag on, 56% of Pokémon-time is on no call and the team has no
   plan 80% of the time; deaths come one or two at a time against two to five. A "hold" call that gathers the team at the
   threatened inner tower or inhibitor before three enemies are already there (today's siege rule, line 1928) lets the
   0.75-per-teammate sum and the tower work for them. Risk: gives up the outer towers and jungle farm on purpose; could
   make stomps slower without making them closer; pings must still override it.
4. **Value a boss more when behind, as the engine does.** Mechanism: `(1 + 0.08 × lead)` discounts bosses for the team
   that would get up to double XP; in #0 and #2 bosses were how the trailing side came back. Flip the sign for the
   trailing team or use the XP it would really get. Risk: a weak team walking into a den the leaders hold; the existing
   guards (den guarded, enemies out of sight, den lost) limit that, and the leaders are usually seen pushing.
5. **Do not trade the first dragon for a push that cannot take anything.** Mechanism: in all four matches the loser was
   on a trade push while the winner took the first dragon, worth 1.1 to 1.4 levels to five Pokémon; no tower fell before
   2.95. Make a trade count only what it can take in its 30 s (the tower's health against the team's damage), and
   otherwise contest when numbers allow or farm. Risk: more early 4 v 4 fights at the den, which can themselves start a
   snowball (#3's three knock-outs at 2.76 to 2.93 came just before the dragon).
6. **Read the bounty.** Mechanism: bounties reached 250 coins (three times a knock-out) and were collected three times in
   two stomps; no CPU code reads them. Add the bounty and the level-gap XP as a tie-break among fights the strength rule
   already accepts, and to the jungler's and the 2 v 1 rotation's choice of target, favouring leaders deep in the trailing
   team's half (they spend 70% of their time there). Risk: steering weak Pokémon at the strongest enemy; keep it a
   tie-break, never a reason to take a fight.
7. **Make the "behind" flag mean behind.** Mechanism: it fired for the eventual winner of #2 on knock-outs alone, and for
   three of four personalities it changes almost nothing. Drop or soften the knock-out test when levels and structures
   are even, and attach levers 1 to 4 to the flag. Risk: small; it changes what the scoreboard says.

Rift, when ahead: I found no decision error by the leaders to remove (section 3). Any lever here that evens matches
makes leaders play worse, which a player would see as the opposite of smart.

Difficulty:
8. **Make the Ultimate chance a roll per chance, not per decision** (as dodging is). Mechanism: today 0.75 and 0.4 delay
   an Ultimate by fractions of a second. Rolled once per fight (or as a hesitation of a second or two), Normal would
   visibly hold some Ultimates that Hard uses, which widens Normal to Hard in a way a player recognises. Risk: it also
   widens Easy to Normal unless Easy's value is raised; it raises "ready but unused" time, which is already above its aim.
9. **Hard without plan noise on the Rift.** Mechanism: Normal and Hard both add ±0.08 to plan scores and Easy adds none
   (line 1860), so Easy has the cleanest plans. Noise for Normal only would make Hard's team calls the most consistent.
   Risk: Rift only; effect unmeasured.
10. **Nerve and scoring threshold are not levers for the Easy gap.** Mechanism: experiment A. Raising Easy's nerve or
    lowering its scoring threshold would change how Easy looks (less timid) without changing how often it wins. Risk:
    none for balance; it could be used for exactly that, to make Easy look less passive.
11. **For a narrower Easy to Normal, the entries left are stat-like**: think interval, aim error, respawn (the damage
    cut, no dodging and no battle items are fixed). Mechanism: by elimination (experiment A). Risk: unmeasured; which of
    them carries the gap is the first thing to measure (`normS` and one-field variants in `diff_ab.js`, about 40 matches
    each for a usable interval).

### Gaps
- None of the levers was tested. The removed v60 rule is a warning that a plausible "play safe" rule can make things
  worse; each needs its own before-and-after run with `tools/sim.js --map rift --metrics`.
