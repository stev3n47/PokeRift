# Diagnosis: one-sided Rift matches and uneven difficulty levels (code reading and instrumented matches, version 62)

Status: written 2026-12-07. Everything marked "measured here" was run by me with scratch harnesses in
`/tmp/claude-0/s/211508069339/scratchpad/dr/snow/`; nothing in the repository was edited. Simulation time used: about 7
of the 8 minutes allowed (7 instrumented Rift matches, 42 Skirmish matches). Sample sizes are small and are stated with
every number; treat frequencies from 7 matches as indications.

How to read the sources: "code" means `/home/user/PokeRift/js/game.js` at the line given; "design" means
`/home/user/PokeRift/docs/DESIGN.md`; "earlier result" means a file under `/tmp/claude-0/s/211508069339/scratchpad/` that I
only read; "measured here" gives the command, run in the scratch folder above.

Harnesses:
- `rift_trace.js <minutes> <match index...>`: plays the Rift matches of `node tools/sim.js --map rift --metrics 10 5 15 normal`
  (same line-ups, seed 1000+n) and writes `trace_15m_<n>.json`: every 30 s each team's levels, coins earned, item tiers,
  knock-outs, towers, bosses, plan and "behind" flag; every knock-out with where it happened; twice a second what every CPU
  is doing. It wraps `hurt` and `koBounty` inside the vm context to record damage between Pokémon and bounties. The end
  results of all seven traced matches are identical to the earlier result `final/rift_normal.txt`, so the instrumentation
  does not disturb a match.
- `analyze1.js` (timelines), `analyze2.js` (behaviour by lead): read the traces, no simulation.
- `diff_ab.js <X> <Y> <first line-up> <line-ups>`: Skirmish 3 v 3, 10 minutes, difficulty X against Y, every line-up from
  both sides, with the line-ups and seeds of `tools/sim.js`. Variants are extra entries added to `DIFF` in the vm context
  only. Outputs: `ab_easyD_0-5.txt`, `ab_easyD_6-11.txt`, `ab_normT_0-5.txt`, `ab_hard_0-2.txt`.

Which Rift matches: #0 to #3 (the first four of the earlier ten, not chosen by outcome), then #6, #7 and #9, chosen
because they were the shortest of the rest and fitted the budget. Short matches are the decisive ones, so the set of seven
leans towards one-sided matches; #4, #5 and #8 were not traced.

## 1. Snowball timeline: when is the lead established, and does the side that is ahead early win?

### Takeaway
The lead is there by minute 2 to 3.5: the winner's level lead first passed 0.5 a Pokémon between minute 1.5 and 3.5 in all
seven matches: in four of them in the half minute in which it took the first dragon, in one through a fight won seconds
before that dragon, and in two before it from the lanes, with no knock-out yet. The side ahead on levels at minute 3 won 6 of 6 (one match was level), at minute 5 7 of 7, at
minute 8 6 of 6. A lead of about 1 level was held for minutes without deciding anything; the matches that reached 2
levels (five of seven, between minute 3.5 and 8.2) were over at most 5.7 minutes later.

### Cited Findings
- Measured here: `node rift_trace.js 15 0 1`, `... 15 2 3`, `... 15 6 7 9`, then `node analyze1.js 0 1 2 3 6 7 9`. W is the
  eventual winner, L the loser; levels are per Pokémon; "KO" is a knock-out credited to a Pokémon.

| Match | Result | Lead ≥ 0.5 | ≥ 1 | ≥ 2 | First dragon | First credited KO | First tower |
|---|---|---|---|---|---|---|---|
| #0 | blue on time, KOs 13-10, structures 4-4 | 3.5 | 5.5 | never (peak 1.4 at 8.0, gone at 9.0, L ahead by 1.0 at 11.0) | 3.28, W | 4.63 | 5.75, W takes it |
| #1 | blue, nexus at 9.0, KOs 14-2, structures 7-0 | 1.5 | 2.5 | 3.5 | 2.38, W | 3.51 | 2.95, W |
| #2 | red, nexus at 12.2, KOs 1-12 for the winner, structures 6-2 | 3.0 | 3.0 | never (within 1 level all match) | 2.55, W | 1.01 | 5.42, W |
| #3 | blue, nexus at 6.5, KOs 13-2, structures 5-0 | 3.0 | 3.0 | 4.0 | 3.02, W | 0.74 | 4.51, W |
| #6 | blue, nexus at 8.2, KOs 10-3, structures 5-1 | 3.0 | 4.0 | 8.2 (the end; 0.6 to 1.6 before) | 2.80, W | 1.97 | 5.13, L |
| #7 | blue, nexus at 9.4, KOs 5-3, structures 6-2 | 2.5 | 2.5 (then 0.2 to 0.8 until minute 6) | 7.5 | 2.46, W | 2.95 | 5.80, L |
| #9 | red, nexus at 10.7, KOs 27-0, structures 8-0 | 2.0 | 2.0 | 5.0 | 2.37, W | 4.55 | 3.50, W |

- The side ahead on total levels was the eventual winner: at minute 3 in 6 of 6 (by 8, 5, 5, 3, 1 and 5 levels; #0 was
  level); at minute 5 in 7 of 7 (by 4, 10, 2, 17, 6, 4, 13); at minute 8 in 6 of 6 (by 7, 22, 1, 8, 8, 18; #3 was over).
  On coins earned at minute 3 the winner was ahead in 7 of 7 (by 68 to 686). On knock-outs at minute 5 the winner was
  ahead in 5, level in 1 and four behind in 1 (#2). Measured here.
- In the ten Normal matches of the earlier result (`final/rift_normal.txt`, the "fell:" lists) the team that took the first
  tower won 7 of 10; #5, #6 and #7 were won by the team that lost the first tower.
- The first dragon went to the eventual winner in 7 of 7, between minute 2.37 and 3.28. In the half minute of that dragon
  the winner's lead grew by 0.8, 0.8, 1.0, 0.8, 0.4, 0.6 and 0.0 level a Pokémon (#0, #1, #2, #3, #6, #7, #9). In four
  matches (#0, #2, #6, #7) that is when the lead first passed 0.5. In #3 it passed 0.5 half a minute earlier, through three
  knock-outs at 2.76 to 2.93 (one of them a 4 v 4), and the dragon at 3.02 added 0.8. In #1 (0.6 at minute 1.5) and #9 (1.0
  at minute 2.0) the lead was there before the dragon, with no credited knock-out by either team until 3.51 and 4.55.
  Measured here.
- Why one dragon is worth that much, from the code: the dragon uses `WILD.boss` (xp 320, line 27), and `riftBoss` (line
  1442 to 1456) gives that XP to all five Pokémon, 70 coins each (`RIFT.coin.dragon`, line 41) and a lasting 5% damage
  stack (`RIFT.dragonK`, line 39; applied in `hurt`, line 560). With the 15-minute XP pace (`xpK` = 1.3 × (10/15)^1.05 ≈
  0.85, line 413; × about 1.13 at minute 2.5, `gainXp` line 832) that is about 308 XP each, where level 3 to 4 costs 220
  and 4 to 5 costs 280 (`XP_AT`, line 154): 1.1 to 1.4 levels for each of five Pokémon. A knock-out of a level-4 Pokémon is
  worth 110 + 22 × 4 = 198 before the same factors (line 1015), to the one who lands it and 60% of that to each helper.
- At the 30-second sample nearest the first dragon the loser's team plan was a trade push (`push` with `trade: true`) in 7
  of 7 matches; in #0, #3 and #6 both teams were on a trade push at minute 2.0. Measured here (plans are sampled every 30
  s, so this is a snapshot, not a trace of the den). The rule is in `bestPlan` (line 1980 to 1997): a team that sees two or
  more enemies within 900 of a den, and more of them than its healthy Pokémon minus two, takes something else; a trade
  push scores 0.9 × the personality's trade weight. No tower fell before minute 2.95 in any of the seven.
- Line-ups: `tools/sim.js` picks ten random Pokémon (its `pick`), it does not draft by role as the game does for CPU
  teams (`draftPicks`; design, "Teams on the Rift"). Summing `ROLE_FIT` (line 453) over each team's assigned roles, the
  winner had the higher sum in 6 of 7 (9-10, 10-9, 12-10, 13-11, 12-11, 12-10, 13-10). The two matches whose lead came
  from the lanes before any dragon or knock-out were three or four Attackers against a line-up of All-Rounders and
  Defenders (#1, #9). Measured here.
- Knock-outs and the win are different things: in #2 blue made 12 knock-outs to 1 and lost; red took three dragons and
  Rayquaza (minute 11.06) and then a tower, an inhibitor, a tower and the nexus between 11.81 and 12.21. `tools/sim.js`
  (its `M.share`) scores this match as one-sided for blue in "the side with more knock-outs had 78% of them".

### Inferences
- The first lead is the first dragon in four of seven matches, a fight won just before that dragon in one, and the
  line-up in the lanes in two. It is not the first knock-out: in four of seven matches the first credited knock-out came
  after the lead had passed 0.5, and in two more the loser made it.
- Which team gets the first dragon seems to be the team that is not sitting on a "trade" push that cannot take anything at
  minute 2 to 3. This rests on plans sampled every 30 s in seven matches; I did not trace who stood at the den.
- Part of the one-sidedness measured with `tools/sim.js` may come from its random line-ups, which leave Pokémon in roles
  their class does not fit more often than a drafted team would. Seven matches cannot settle this.
- About 1 level of lead is not decisive (#0 came back, #2 stayed level, #6 and #7 sat at 0.6 to 1.6 for four to five
  minutes); 1.5 to 2 levels is. Section 2 shows what changes there.

### Gaps
- Frequencies from 7 matches, three of them picked for being short. A real figure for "ahead at minute 3, 5, 8 wins"
  needs the 30-second sampling over 30 or more matches (the harness exists; about 30 s a match).
- Who was at the den, in what numbers and health, when the first dragon was started.
- The same timeline with drafted line-ups.

## 2. What the trailing CPUs do: refuse fights, or take fights they lose?

### Takeaway
They keep fighting, at their own towers, and lose. A team 1.5 or more levels behind has enemy Pokémon in sight as often as
any other team (40% of its time), the strength rule still says "fight" in 44% of those moments (68% when level), it is in
a taken-up fight for 35% of them (44% when level), 93% of those fights are in its own half and 38% in its own tower's
reach, and it makes 1 knock-out for every 10.5 it suffers. "Playing safe when behind" fires on time but changes almost
nothing about this.

### Cited Findings
- Method (measured here: `node analyze2.js 0 1 2 3 6 7 9`): each 30-second stretch of the seven matches is classed by the
  team's level difference at its start; CPUs are sampled twice a second. "Contact": an enemy Pokémon in sight within 600.
  "Rule says fight": my recomputation of `aiInput0`'s sums (line 2095 to 2101: own `fightPow` plus 0.75 of each teammate
  within 600 that is not retreating, × 1.4 in its own tower's reach, × nerve, against 0.85 of the enemies' sum; the 20%
  weight on the chosen foe in line 2160 is left out). "In a taken-up fight": `fight()` was called on an enemy Pokémon in the
  last half second (`u.ai.fT`, line 2295).

| Class (levels a Pokémon) | Team-minutes | In own half | In own tower's reach | Contact | Rule says fight / neither / outnumbered | In a taken-up fight (of contact) | Damage to enemy Pokémon a minute | KOs made / suffered a minute | Coins a minute | Levels a minute (team) | Structures taken a minute |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ahead by 1.5+ | 19 | 35% | 16% | 41% | 85 / 9 / 6% | 45% | 5,642 | 2.74 / 0.26 | 1,277 | 5.6 | 1.16 |
| ahead by 0.5 to 1.5 | 21.5 | 57% | 27% | 39% | 74 / 17 / 10% | 44% | 3,922 | 0.74 / 0.51 | 1,116 | 5.0 | 0.60 |
| level (within 0.5) | 56 | 73% | 35% | 40% | 68 / 22 / 11% | 44% | 3,091 | 0.55 / 0.55 | 945 | 6.0 | 0.18 |
| behind by 0.5 to 1.5 | 21.5 | 74% | 36% | 38% | 61 / 25 / 14% | 42% | 2,487 | 0.51 / 0.74 | 1,043 | 5.2 | 0.23 |
| behind by 1.5+ | 19 | 93% | 45% | 40% | 44 / 31 / 25% | 35% | 1,745 | 0.26 / 2.74 | 964 | 3.8 | 0 |

- The "1.5+" rows come from #1, #3 and #9 and the last minutes of #6 and #7.
- A team 1.5+ behind: 95% of its contact is in its own half and 43% in its own tower's reach; the CPUs' own sums give a
  mean strength ratio of 1.08 (mine over theirs) at contact; it deals 0.31 of the damage it takes (1,745 against 5,642 a
  minute); its Pokémon are standing 86% of the time (95 to 98% in the other classes). Measured here.
- Of the damage a team 1.5+ ahead deals to Pokémon, 94% lands on one standing in its own half and 30% on one standing in
  its own tower's reach; the leaders spend 9% of their time in an enemy tower's reach (4% when level). Measured here.
- Of the 69 knock-outs suffered by the losers of the five decided matches (#1, #3, #6, #7, #9), 28 were in their own
  tower's reach, 38 elsewhere in their own half and 3 in the enemy half. In #1 and #9 the Pokémon credited was 2 to 6 levels
  above the victim in nearly every one after minute 4 (level 10 on 6, 13 on 8, 14 on 8; once 15 on 8). Measured here (`analyze1.js`).
- A team behind by 0.5 to 1.5 levels loses only a little: 0.51 knock-outs made to 0.74 suffered, and it gains levels as
  fast as the team ahead of it (5.2 against 5.0 a minute). The break is at about 1.5 levels. Measured here.
- Coins hold up for the trailing side: 964 a minute against the leaders' 1,277 (75%), because `coinK` (line 236 to 240)
  stood at 1.2 to 1.31 for the trailing team and 0.70 to 0.78 for the leaders in the stomps. Levels do not: 3.8 against
  5.6 a minute. Measured here.
- What `fightPow` counts (line 2049 to 2054): health and shield × (1 + 0.1 × level) × (1 + 0.03 × item tiers), × 1.2 with the
  Ultimate ready, × 0.85 with both moves recharging. Stats grow 7.5% a level (design, "Growing during the match"), so at
  equal health shares a 3-level gap (10 against 7) is 1.075³ × 2.0/1.7 ≈ 1.46 in `fightPow`.
- The own-tower factor (line 2097 and 2100): `myAll *= 1.4` whenever the CPU itself stands in its own tower's reach,
  wherever the enemies stand. A tower turns on an enemy Pokémon only when that one hits a defender from inside the tower's
  reach (`hurt`, line 588 to 589: `dist(w, src) < rr`), and it shoots minions first (design, "Lane, minions and towers").
- `diver` (line 2159): an enemy inside the CPU's own tower's reach is fought whenever the enemies are not more than twice
  as strong, without the 0.85 test.
- "Playing safe when behind" (`behindNow` line 1855, `PERS_BEHIND` line 1853 to 1854) fired in all seven matches: for the
  losers at 2.96, 3.02, 3.89, 6.15 and 6.33 (each 1.6 to 1.8 levels down) and 6.79 (#0, three structures down); in #2 it
  fired for the eventual winner at 10.84 (ten knock-outs down while level on levels and ahead on structures), 1.4 minutes
  before it won. In the stomps (#1, #3, #9) it came on 0.5 to 1.1 minutes before the lead reached 2 levels. Measured here.
- What the flag changes, from the code: nerve capped at 1 (only Aggressive is above 1), pushing needs two Pokémon up (only
  Aggressive needed one; Patient needs two late instead of one), defending sends two instead of one, the jungler ganks only
  below 55% health, trades weigh 20% more. It does not change the per-Pokémon fight rule for the other three
  personalities, the 1.4 tower factor, the value of bosses or where laners stand.
- With the flag on and 1.5+ behind the team had no plan 75% of the time (49% when level). In the first four matches the
  calls in that class were: none 56% of Pokémon-time, defending a lane 20% (4% when level), push 9%, gank 8%, boss 7%.
  Measured here.
- The design document records that "starting no plan at all while two Pokémon down" was tried and removed because the
  survivors "went back to their lanes one by one and more of them were knocked out alone" (design, "What was measured").

### Inferences
- `fightPow` understates a level gap. My own reckoning, not measured: a level multiplies attack, defence and health by
  1.075, so damage dealt rises, damage taken falls and health rises by that factor, about 1.075^(3L) in fighting strength:
  1.9 at three levels, before evolutions, the Ultimate at level 9 and stronger basic attacks. `fightPow` says 1.46. With
  the 1.4 tower factor a CPU three levels down by its tower rates itself at 1.4/1.46 ≈ 0.96 of a like-for-like attacker,
  and the bar is 0.85. The CPUs' own mean ratio of 1.08 while losing 10.5 to 1 fits this.
- The tower factor is counted where the tower often cannot help: against attackers outside its reach, and while enemy
  minions hold its aim. How often that was the case I did not measure.
- So the trailing side's part in the snowball is not timidity. It is a strength estimate too kind to the weaker side at
  its own tower, which hands the leaders knock-outs (XP, 80 coins and a Pokémon gone for 10 s or more each) exactly where
  the rules tell a weaker CPU to make its stand ("as far as its own tower, where it makes its stand", line 2178 to 2181).
- The "behind" flag is close to a no-op for three of four personalities, and its ten-knock-outs test can mark a team that
  is winning on structures and bosses (#2).

### Gaps
- No direct check of `fightPow` against outcomes (of fights taken at a ratio of 0.85 to 1.2, how many were won, by level
  gap and by whether a tower was near). That is the measurement to make before changing the formula.
- Lane XP was not separated from knock-out and boss XP, so "giving up farm" is only seen through levels a minute.
- Where the attacker stood relative to the defender's tower when the damage landed.

## 3. What the leading CPUs do: do they convert?

### Takeaway
Yes. A team 1.5+ levels ahead takes 1.16 structures and 2.7 knock-outs a minute, spends two thirds of its time in the
enemy half, and the nexus fell 1.9 to 5.7 minutes after the lead reached 2 levels. Half of this happens without any team
plan. I found no mistake in it to correct.

### Cited Findings
- Ahead by 1.5+ (19 team-minutes): team plan `push` 40% of the time, `boss` 7%, none 51%; structures taken 1.16 a minute
  against 0.18 when level; 65% of the time outside its own half. Measured here (`analyze2.js`).
- From a 2-level lead to the nexus: #1 5.5 minutes (3.5 to 9.0), #3 2.5 (4.0 to 6.5), #9 5.7 (5.0 to 10.7), #7 1.9 (7.5
  to 9.4). Measured here.
- The earlier result has 2 of 10 Normal matches over in under 55% of the time (#3 at 6.5 and #6 at 8.2 minutes) and nine
  of ten ending at the nexus (`final/rift_normal.txt`).
- Without a plan a CPU still pushes: `pushTower` (line 2422 to 2431) walks in and hits the tower whenever its own minions
  hold the tower's aim. A team push needs numbers (two Pokémon up, one for Aggressive), a buff or a power spike (`bestPlan`
  line 1993 to 1996), and knock-outs supply the numbers.
- Knock-outs under an enemy tower are 6% of all on the Rift at version 62 (design, "What was measured"), so the time
  leaders spend under enemy towers is not costing them.

### Inferences
- The short matches are leaders converting as a good team would, plus the trailing side dying in front of them (section
  2). A lever that made leaders convert less would make them play worse, which is not what the owner asked for.

### Gaps
- Whether leaders should take Snorlax or Rayquaza before the last push was not examined.

## 4. Comeback rules in the engine, and whether the CPUs use them

### Takeaway
On the Rift the comeback rules are a coin bounty on leaders, coin catch-up, a shorter respawn, more boss XP and more XP
for a Pokémon far behind. The CPUs read none of them when deciding: targets and ganks ignore bounties, and the team plan
values a boss less, not more, when the team is behind. The one rule that visibly turned matches was boss XP.

### Cited Findings
- The rules, from the code (they stay as they are): `koBounty` (line 166 to 170): 30 coins per knock-out of a streak beyond
  the first plus 5% of the team's lead in coins earned, up to 250, on top of 80 for the knock-out; `coinK` (line 236 to
  240): up to 60% more coins for the team behind on coins earned, 30% less for the one ahead; respawn up to 15% shorter or
  longer by the coin lead (line 1010 to 1011); knock-out XP by level gap, `gapXp` (line 174): 20% more per level the victim
  is above past the first, up to 80%; `xpCatchUp` (line 828): 10% more XP per level a Pokémon is behind the enemy average
  past the first, up to 20%; boss XP × min(2, 1 + 0.25 × levels behind) (`riftBoss`, line 1443). Skirmish's `shutdown`,
  `bossBounty` and `goalBounty` (line 160 to 164) return 0 on the Rift.
- `koBounty` is called in one place, when a Pokémon is knocked out (line 1010). No CPU code reads it: the target score in
  `aiInput0` (line 2142 to 2145) is distance, health share, "can be finished", class, a tower over it and the current
  target; the jungler's gank score (line 1957 to 1964) is distance, health share and position; the 2 v 1 rotation (line
  1945 to 1950) takes the nearest.
- The boss score in `bestPlan` is multiplied by `(1 + 0.08 × lead)`, the level lead clamped to ±2 (line 1973 and 1988):
  16% more for a team two levels ahead, 16% less for a team two levels behind, the team the engine would pay up to double
  XP.
- Bounties on the leaders grew and were rarely collected: in #1 the highest bounty on a winner's Pokémon reached the cap
  of 250 and the losers collected one twice (55 and 156 coins); in #3 it reached 232 and was collected once (46); in #9
  the losers made no knock-out. Measured here.
- Bosses and the trailing side: in #0 the trailing team took the second dragon (6.72), Snorlax (8.34) and Rayquaza
  (10.65) and went from 1.4 levels down at minute 8.0 to level at 9.0; in #2 the team 12 knock-outs down won through three
  dragons and Rayquaza. In #6 and #7 the trailing team took one boss (a dragon at 7.12, Snorlax at 8.29) about a minute
  before losing; in #1 and #9 none; in #3 one dragon in the last second. Measured here.
- Defending where the tower helps: the trailing side does stand at its towers (45% of its time in a tower's reach) and is
  knocked out there (28 of 69), see section 2.

### Inferences
- A trailing team that takes bosses early enough comes back (#0, #2); the plan score makes that less likely the further
  behind it is. The bounty plays no part in what CPUs do.

### Gaps
- How much XP the catch-up rules actually paid was not measured.

## 5. Difficulty: which `DIFF` entries carry the gaps

### Takeaway
By the code, the Ultimate chance is nearly inert (it is rolled again at every decision), aim error is small between Normal
and Hard, and counter items barely matter in ten minutes. In small experiments, giving Easy back Normal's nerve, scoring
threshold and Ultimate chance did not change its results (it lost 20 of 24 either way), and giving Normal Hard's think
interval alone won nothing (5 of 12). What visibly differs between Hard and Normal in play is dodging, the share of
contact spent fighting and how often they score. All of it is weak evidence, and the blue side's advantage on Skirmish
(62% in 116 earlier matches) is as large as the Normal to Hard gap.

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
    needs to be 13% stronger, Normal accepts 85% of the enemy's strength, Hard 74%.
  - `scoreAt`: each CPU's own threshold is `scoreAt` + 0 to 11 (line 378), so 30 to 41 on Easy, 20 to 31 on Normal, 14 to
    25 on Hard, then scaled by health and other things (line 2202 to 2205).
  - `ult`: `rnd() < D.ult` inside `fightMoves` and `finisher` (line 2374 and 2397), at every decision in which the rule
    would use the Ultimate. A Normal CPU that fails the roll rolls again about 14 ticks later, so 0.75 delays an Ultimate
    by about 5 ticks on average, and Easy's 0.4 by about 37 ticks (0.6 s). The dodge chance, in contrast, is judged once per
    wind-up (`A.dseen`, `z.dg`, line 2273 to 2285).
  - `dodge`: line 2102 and `dodge()` (line 2268 to 2289).
  - `dmg`: in `hurt` (line 542) and in the CPU's own estimate `estDmg` (line 2035), so Easy also judges "I can finish it"
    less often.
  - `resp`: respawn time (line 1011). `item`: battle items off (line 790). `counter`: `cpuBuild` (line 267).
  - Tests for Easy by identity: no plan noise (line 1860), no 2 v 1 rotations (line 1937), no trades and no power-spike
    pushes (line 1973 to 1994). All are in the Rift's team code; Skirmish's `skCalls` (line 1479) has no difficulty test.
- Earlier results (3 v 3 Skirmish, each line-up from both sides): Normal beat Easy 216 of 240, Hard beat Normal 46 of 80,
  Hard beat Easy 223 of 240 (design, "Difficulty"; `p7/*.txt`). 46 of 80 is 58% with a 95% interval of about 47% to 68%:
  the Normal to Hard gap is itself not firmly different from even.
- Side: in the earlier Skirmish files blue won 22 of 40 as Normal against Hard and 28 of 40 as Hard against Normal
  (`p7/normal_v_hard.txt`, `p7/hard_v_normal.txt`), and 7, 7 and 8 of 12 in matches between equal difficulties
  (`final/sk_normal.txt`, `sk_hard.txt`, `sk_easy.txt`): 72 of 116, 62%, 95% interval about 53% to 70%. On the Rift blue
  won 7 of 10 on Normal and 3 of 10 on Hard (`final/rift_normal.txt`, `rift_hard.txt`).
- Experiment A, Easy's decision thresholds restored (measured here: `node diff_ab.js normal easyD 0 6` and `node diff_ab.js
  normal easyD 6 6`; 24 matches, 12 line-ups from both sides). `easyD` is Easy with `engage 1, scoreAt 20, ult 0.75` and
  the rest Easy's (think 22, err 0.35, dodge 0, dmg 0.85, resp 1.25, no battle item, counter 0). Normal won 20 of 24 (83%,
  95% interval about 64% to 93%). On the same 12 line-ups and seeds, real Easy also lost 20 of 24 (`p7/normal_v_easy.txt`
  and `p7/easy_v_normal.txt`, matches #0 to #11). Points a match: the variant 58 against Normal's 144 (29% of the points);
  real Easy 48 against 180 (21%). Weak evidence (24 matches) that these three entries do not carry the Easy gap.
- What differed in play in experiment A (per match): aimed moves that hit: Normal 74% (its target never dodges), the Easy
  variant 65 to 66% (its target dodged about 45 of its 151 aimed moves); damage to Pokémon 32,800 against 24,000 (0.73,
  where the damage cut alone gives 0.85); knock-outs 10.5 against 4.4; energy carried when knocked out 112 against 204 a
  match; in a taken-up fight 39 to 40% of contact against 35 to 37%; Ultimate ready 20% of unlocked time against 20 to 23%.
- Experiment B, Hard's think interval alone (measured here: `node diff_ab.js normT normal 0 6`; 12 matches, 6 line-ups from
  both sides). `normT` is Normal with `think 5`. It won 5 of 12 (42%, 95% interval about 19% to 68%); points 94 against
  103, knock-outs 7.8 against 7.3, damage to Pokémon 35,100 against 34,500, aimed moves that hit 69% against 67%. It dodged
  more with the same 30% chance (69 against 53 a match). Weak evidence (12 matches) that deciding faster alone does not
  win.
- Profile of Hard against Normal (measured here: `node diff_ab.js hard normal 0 3`; 6 matches, the first three line-ups of
  the earlier 80, so no new evidence on the win rate; Hard won 4). Per match: dodges 128 against 51; aimed moves that hit:
  Hard's 72%, Normal's 60% (67 to 69% in Normal against Normal, experiment B); damage from moves 18,200 against 12,400;
  rule says fight in 77% of contact against 60%, in a taken-up fight 46% against 39%; scores 4.8 of 23 points each against
  2.0 of 37; Ultimate ready 14% against 16% of unlocked time; Ultimates used 27 against 21.
- The design document says "Hard's dodging matters more against a player, whose moves it sees wind up, than in these
  CPU-only matches" (design, "Difficulty"). The counts do not support the second half: CPU moves wind up too, Hard dodged
  about 0.8 times per move aimed at one of its Pokémon, and Normal's moves hit 60% of the time against Hard and 67 to 69%
  against Normal.

### Inferences
- Normal to Hard: dodging (0.3 to 0.7) is the entry with the largest visible effect on a fight (the other side's hit rate
  and move damage). Nerve (1 to 1.15) and the scoring threshold (20 to 14) change how often Hard fights and scores;
  whether either wins matches is not shown. The think interval alone showed nothing; it may matter only together with
  dodging, since a dodge can start only at a decision. Aim error (4.3° to 0.9°) is worth a few points of hit rate. The
  Ultimate chance is close to inert as coded. Counter items need coins and time a 10-minute Skirmish hardly gives. None of
  this was isolated field by field, and a 12- or 24-match experiment cannot split a gap of 8 points.
- Easy to Normal: the gap is not in Easy's decision thresholds (experiment A). It is in what remains: the 15% damage cut
  (also in its own estimates), the 25% longer respawn, the think interval (22 to 27 ticks), the aim error (with Normal's
  dodging it costs about 9 points of hit rate), no dodging and no battle item. Which weighs most I did not separate. By
  reasoning the damage cut compounds: every even exchange is lost, and a knock-out costs energy (Easy lost about twice the
  energy to knock-outs), XP and a longer wait.
- "Simpler team play" cannot explain the Skirmish figure: the tests for Easy are all in the Rift's team code.
- A side advantage of this size means any difficulty measurement must keep playing every line-up from both sides, and it
  is worth finding its cause (my guess, unchecked: the order in which units are updated or towers and minions resolve).

### Gaps
- Not run (budget): Normal with only Easy's damage cut and respawn (`normS`, already defined in `diff_ab.js`) against
  Normal, which would say how much of the Easy gap the two stat entries carry; Hard with Normal's dodge chance; any Rift
  match between difficulties.
- 12 and 24 matches give intervals 30 to 50 points wide. Read every difficulty result here as a direction, not a size.
- The cause of the blue side's advantage.

## 6. Decision-side levers (mechanism and risk), within the fixed rules

### Takeaway
On the Rift the levers with a measured mechanism behind them are all on the trailing side: a fight estimate that stops
overrating the weaker side at its own tower, a grouped defence one tower back, a boss valuation that agrees with the
catch-up rule, a first-dragon decision that does not trade it for a push that can take nothing, and bounty-aware targets.
For difficulty, the existing decision entries do not carry the Easy gap, so they cannot narrow it; Normal to Hard can be
widened through behaviour a player sees, first of all Ultimates.

### Cited Findings
- Every lever below rests on findings cited in sections 1 to 5. The mechanism and risk statements are my own reasoning;
  none of the levers was tested.

### Inferences
Rift, when behind:
1. **Count a level gap for what it is in the fight estimate.** Mechanism: teams 1.5+ behind take up fights in 35% of
   contact and lose 10.5 to 1; `fightPow` rates a 3-level gap at 1.46 where the stats suggest about 1.9. A steeper level
   term, or a comparison built on `estDmg` and `burst` (time to knock out, each way), would make them decline. Risk: a CPU
   that declines needs something better to do; the removed v60 rule shows that scattering gets them picked off, so this
   needs lever 3 with it. It also changes fights in every mode, so Skirmish and the difficulty figures move.
2. **Give the own-tower factor only where the tower will shoot.** Mechanism: 1.4 is applied to any CPU in its tower's
   reach; 28 of 69 of the losers' knock-outs were in their own tower's reach. Count it only for enemies inside the tower's
   reach (or who must come in to hit), and not while enemy minions hold the tower's aim. Risk: towers are given up sooner,
   and structures decide the Rift; test it on structures lost, not only on knock-outs.
3. **Defend together, one tower back.** Mechanism: 1.5+ behind, the team has no plan 75% of the time and its Pokémon are
   knocked out one or two at a time by two to five. A "hold" call that gathers the team at the threatened inner tower or
   inhibitor before three enemies are already there (today's siege rule needs three in reach, line 1928) lets the sum of
   teammates and the tower work for them. Risk: gives up outer towers and jungle on purpose; could make stomps slower
   without making them closer; pings must still override it.
4. **Value a boss more when behind, as the engine does.** Mechanism: `(1 + 0.08 × lead)` discounts bosses for the team
   that would get up to double XP; bosses are how the trailing side came back in #0 and #2, and came too late in #6 and
   #7. Flip the sign for a trailing team, or score the XP it would really get. Risk: a weak team walking into a den the
   leaders hold; the existing guards (den guarded, enemies out of sight, den lost) limit that.
5. **Do not trade the first dragon for a push that can take nothing.** Mechanism: in 7 of 7 matches the loser was on a
   trade push at the first dragon, which is worth 1.1 to 1.4 levels to five Pokémon; no tower fell before 2.95. Let a
   trade count only what it can take in its 30 s (the tower's health against the team's damage), and otherwise contest
   when numbers allow, or farm. Risk: more early fights at the den, which can themselves start a snowball (#3's three
   knock-outs at 2.76 to 2.93 came just before its dragon).
6. **Read the bounty.** Mechanism: bounties reached 250 coins, three times a knock-out, and were collected three times in
   two stomps; no CPU code reads them. Add the bounty and the level-gap XP as a tie-break among fights the strength rule
   already accepts, and to the jungler's and the 2 v 1 rotation's choice of target, favouring leaders deep in the trailing
   team's half (leaders spend 65% of their time outside their own). Risk: steering weak Pokémon at the strongest enemy;
   keep it a tie-break, never a reason to take a fight.
7. **Make the "behind" flag mean behind.** Mechanism: it fired for the eventual winner of #2 on knock-outs alone, and for
   three of four personalities it changes almost nothing. Soften the knock-out test when levels and structures are even,
   and hang levers 1 to 4 on the flag. Risk: small; it changes what the scoreboard says.

Rift, when ahead: no decision error found to remove (section 3). A lever that evens matches from this side makes leaders
play worse.

Measurement before any of these: rerun the Rift metrics with drafted line-ups (section 1), since some of the
one-sidedness may belong to `tools/sim.js`'s random teams, and add the 30-second level timeline to `--metrics`.

Difficulty:
8. **Roll the Ultimate chance once per chance, not at every decision** (as dodging is). Mechanism: today 0.75 and 0.4 delay
   an Ultimate by fractions of a second. Rolled once per fight, or as a hesitation of a second or two, Normal would
   visibly hold some Ultimates that Hard uses: a wider Normal to Hard gap that a player recognises as sharper play. Risk:
   it widens Easy to Normal too unless Easy's value is raised, and it adds to "ready but unused" time, already above its
   aim.
9. **No plan noise for Hard on the Rift.** Mechanism: Normal and Hard both add ±0.08 to plan scores and Easy adds none
   (line 1860), so Easy has the steadiest plans. Noise for Normal only would make Hard's calls the most consistent. Risk:
   Rift only; effect unmeasured.
10. **Nerve and the scoring threshold are not levers for the Easy gap.** Mechanism: experiment A. Raising Easy's nerve or
    lowering its scoring threshold changes how Easy looks (less timid, scoring sooner) without changing how often it wins;
    they can be used for exactly that.
11. **For a narrower Easy to Normal, the entries left are stat-like**: think interval, aim error, respawn (the damage
    cut, no dodging and no battle items are fixed). Mechanism: by elimination (experiment A). Risk: unmeasured; which of
    them carries the gap is the first thing to measure (`normS` and one-field variants in `diff_ab.js`, about 40 matches
    each for a usable interval).

### Gaps
- None of the levers was tested. The removed v60 rule is a warning that a plausible "play safe" rule can make things
  worse; each needs its own before-and-after run with `tools/sim.js --map rift --metrics`, on knock-out share, level gap
  and match length together.
