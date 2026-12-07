# An evaluation and tuning harness for the CPUs: what is practical here, and how strong the existing evidence is

Status: first full write-up (2026-12-07). Every number is marked as **measured here** (with the command), **read from an
earlier result file** (with its path) or **inference**. The machine was shared and loaded while I measured (load average
3 to 11 on 4 cores), so wall-clock times are upper bounds; I give CPU seconds as well. All scratch scripts and outputs are in
`/tmp/claude-0/s/211508069339/scratchpad/dr/harness/`. Simulation time used: about 7.5 minutes in total.

## Throughput: how fast do CPU-only matches run in Node?

### Takeaway
One core plays about 800 Skirmish matches, 130 Rift matches, 1,800 King of the hill matches or 30,000 duels an hour. Cost
is close to proportional to game minutes: about 0.45 to 0.5 CPU seconds per game minute on the Skirmish map and 2.6 on the Rift.

### Cited Findings
- Skirmish 3 v 3, 10 minutes, Normal: 6 matches took 26.6 s of CPU (31.3 s wall under load), 4.4 s a match, 0.49 s per
  game minute (the 6 matches lasted 54.1 game minutes; one ended at 4.3 minutes by the core). A second run of 14 matches
  with per-match metrics took 57.9 s wall, 4.1 s a match. — measured here: `node tools/sim.js 6 3 10 normal` and
  `node /tmp/claude-0/s/211508069339/scratchpad/dr/harness/permatch.js 14 normal`
- The Rift 5 v 5, 15 minutes, Normal: 2 matches took 62.2 s of CPU (99.9 s wall under a load of 6 to 11): 31 s a match,
  2.6 s per game minute (the two lasted 15.0 and 9.0 game minutes). — measured here: `node tools/sim.js --map rift 2 5 15 normal`
- The same two Rift matches took 44.1 s and 23.2 s wall in the earlier session, and the 10-match set averaged 26.4 s a match
  on Normal (mean length 10.2 game minutes, so again about 2.6 s per game minute) and 29.5 s on Hard. — read from
  `/tmp/claude-0/s/211508069339/scratchpad/final/rift_normal.txt` and `/tmp/claude-0/s/211508069339/scratchpad/final/rift_hard.txt`
- King of the hill 3 v 3: 6 matches took 12.4 s of CPU, 2.1 s a match (they lasted 2.8 to 7.8 game minutes, 28.2 in all,
  0.44 s per game minute). Earlier: 1.9 s a match over 12. — measured here: `node tools/sim.js --mode hill 6`; earlier figure
  from `/tmp/claude-0/s/211508069339/scratchpad/final/hill.txt`
- Duel 1 v 1: 30 duels took 3.0 s of CPU including loading the engine, about 0.1 s each (sim.js's own per-match wall time
  averaged 161 ms under load; mean length 1.04 game minutes). Earlier: 116 ms a duel over 24. — measured here:
  `node tools/sim.js --mode duel 30`; earlier figure from `/tmp/claude-0/s/211508069339/scratchpad/final/duel.txt`
- Earlier Skirmish logs agree: Normal 4.85 s a match (12 matches), Easy 5.06 s, Hard 6.00 s (Hard thinks two to three times
  as often and costs about a quarter more). — read from `/tmp/claude-0/s/211508069339/scratchpad/final/sk_normal.txt`,
  `sk_easy.txt`, `sk_hard.txt` in the same folder
- Loading the four engine scripts into a fresh `vm` context costs 49 to 64 ms of CPU. — measured here:
  `node /tmp/claude-0/s/211508069339/scratchpad/dr/harness/facts.js` (check 1)
- A match gives the same result whether its context is fresh or has already played another match, so matches can be run
  in any order and split over worker processes. — measured here: same script, check 3 (the second match's hash equals the
  hash from a fresh context; the first equals the recorded golden-master hash)

| Mode (CPU-only) | Seconds a match (one core) | Matches an hour, one core | Matches an hour, 4 free cores |
|---|---|---|---|
| Skirmish 3 v 3, 10 min | 4.1 to 4.9 | about 800 | about 3,200 |
| The Rift 5 v 5, 15 min | 26 to 31 | about 130 | about 520 |
| King of the hill 3 v 3 | 1.9 to 2.1 | about 1,800 | about 7,200 |
| Duel 1 v 1 | 0.10 to 0.16 | about 30,000 | about 120,000 |

### Inferences
- The "4 free cores" column assumes one worker process per core and no other load; `tools/sim.js` is single-process, so
  today only one core is used. Node's built-in `child_process.fork` is enough to use four (no dependency needed), because
  matches are independent (check 3 above).
- Rift matches end early often (core falls at 6.5 to 12.6 minutes in 9 of the 10 earlier matches), which is why the average
  Rift match costs 26 s and not the 39 s a full 15 minutes would.
- A shorter clock scales cost down linearly (the golden master uses 6-minute Skirmish matches: about 2.7 s each), but level
  and Ultimate timing scale with the clock (`xpK` in `newMatch`), so short matches are the same game compressed, not a
  prefix of the long one.

### Gaps
- No timing on an idle machine: all my runs shared the 4 cores with other processes. CPU seconds under contention are
  inflated too (shared caches), so an idle core is probably somewhat faster than the table says.
- Survival was not timed (budget).

## Statistics: how many matches are needed to trust a result?

### Takeaway
A win rate near 50% needs about 385 matches for plus or minus 5 points and about 1,070 for plus or minus 3 (95%). Pairing
(the same line-ups and seed, sides swapped) saves about a quarter in Skirmish between equal teams and almost nothing between
unequal ones; a sequential test (SPRT) halves the expected number when the truth is at or beyond either hypothesis. The
project's usual 40 to 200 matches give plus or minus 15 to 7 points.

### Cited Findings
- In 100 pairs of Skirmish matches under identical rules (the same seed and line-ups, the line-ups swapped between the
  sides), the same line-up won both matches in 63 pairs and each won once in 36 (1 pair had a draw). The correlation between
  the two matches of a pair is 0.27 (line-up strength carries over), so a design that gives each version both line-ups
  has 0.73 times the variance of independent matches. — computed here from
  `/tmp/claude-0/s/211508069339/scratchpad/p3a/base100.txt` and `base100_swap.txt` in the same folder with
  `python3 /tmp/claude-0/s/211508069339/scratchpad/dr/harness/pairs.py`
- The same computation on the difficulty runs: variance ratio paired to unpaired 0.79 for Hard against Normal (40 pairs),
  0.98 and 0.91 for Normal against Easy (120 and 40 pairs), 0.93 for Hard against Easy (120 pairs). — same script, on
  `/tmp/claude-0/s/211508069339/scratchpad/p7/*.txt`
- Blue won 96.5 of 200 (48.2%, 95% interval 41.4 to 55.1) under identical rules, so no side advantage is visible at
  this sample. — same script, same files
- A small change reshuffles a match as much as replaying it: with the same 14 line-ups and seeds, raising one team's
  nerve for a fight (`DIFF.normal.engage`) from 1.00 to 1.02 left no match with the same score, and the winner changed
  in 5, 7 and 6 of 14 matches in three variants (red on 1.02, blue on 1.02, red on 0.98): 18 of 42, 43%, against the 37%
  of pairs above in which the two line-ups each won once. — measured here:
  `TUNE1='{"engage":1.02}' TUNE_TEAM=1 node /tmp/claude-0/s/211508069339/scratchpad/dr/harness/permatch_tune2.js 14 normal`
  (and `TUNE_TEAM=0`, and `0.98`), against `permatch.js 14 normal`
- The same experiment as a warning about small samples: the baseline split 7 to 7. With red on 1.02 red won 2 of 14;
  with blue on 1.02 blue won 10 of 14; with red on 0.98 red won 3 of 14. Read one at a time, 2 of 14 "proves"
  (p about 0.01) that 2% more nerve loses, and 10 of 14 suggests that it wins. Together the 1.02 side won 12 of 28. —
  measured here: same commands; outputs `permatch_sk_*.jsonl` in the harness scratch folder

Formulas (standard; the web sources are listed in the last section):
- 95% interval of a win rate p from n independent matches: p ± 1.96·√(p(1−p)/n). Matches for a half-width h:
  n = 3.84·p(1−p)/h². Wilson's interval, better for small n or p near 0 or 1:
  (p + z²/2n ± z·√(p(1−p)/n + z²/4n²)) / (1 + z²/n), z = 1.96.
- Difference between two separately measured rates (before and after, or A-against-A beside B-against-B):
  SE = √(p₁q₁/n₁ + p₂q₂/n₂), so each arm needs twice the matches of a single rate for the same half-width.
- Paired design (each pair of line-ups and seed played twice, versions swapped): variance of the mean score
  = p(1−p)(1+ρ)/(2·pairs), ρ the correlation between a version's two results in a pair (measured −0.27 in Skirmish between
  equal teams). In practice: compute each pair's score (0, ½ or 1 per version) and take the standard error of the pair
  scores, which is what chess engine testing calls the pentanomial model.
- McNemar's test, for two versions measured on the same matched units: with b pairs where only A won and c where only B
  won, z = (b − c)/√(b + c); pairs with the same result for both carry no information.
- SPRT (Wald) for H0: p = p0 against H1: p = p1: after w wins and l losses the log likelihood ratio is
  LLR = w·ln(p1/p0) + l·ln((1−p1)/(1−p0)); stop for H1 at LLR ≥ ln((1−β)/α) and for H0 at LLR ≤ ln(β/(1−α)); with
  α = β = 0.05 the bounds are ±2.94. Expected matches ≈ (L·lower + (1−L)·upper)/E[step], L the chance of accepting H0.

| What is wanted | Independent matches | Paired, ρ = −0.27 (Skirmish, equal teams) |
|---|---|---|
| 95% interval ± 10 points at 50% | 96 | 70 |
| ± 7 points (what 200 matches give) | 196 | 143 |
| ± 5 points | 384 | 280 |
| ± 3 points | 1,067 | 779 |
| ± 2 points | 2,401 | 1,753 |
| ± 5 points at 90% (Normal against Easy) | 138 | about the same |
| Tell 55% from 50% (5% two-sided, 80% power) | 782 | about 570 |
| Tell 58% from 50% | 304 | about 220 |
| Tell 60% from 50% | 194 | about 140 |
| Difference between two separate runs to ± 5 points | 768 in each | — |

| SPRT, α = β = 5% | Expected matches if p = p0 or p = p1 | Worst case (truth in between) | Fixed sample with the same error rates |
|---|---|---|---|
| H0 50% against H1 55% | about 530 | about 860 | about 1,080 |
| H0 50% against H1 60% | about 130 | about 210 | about 265 |
| H0 50% against H1 55%, truth 31% (the Duel result) | about 70 | | (400 were played) |
| H0 50% against H1 55%, truth 10% (the rejected hill rule) | about 35 | | (40 were played) |

(These tables are my arithmetic from the formulas above: inference, not a citation.)

### Inferences
- The engine is chaotic in the practical sense: one changed constant changes who draws which random number, and the match
  diverges. So "the same seed" does not make two versions' matches comparable move for move; what pairing buys is only the
  line-up effect (ρ about 0.27 in Skirmish). Common random numbers, which optimisers such as SPSA like to use to cut noise
  between the plus and the minus candidate, will therefore give little here beyond using the same line-ups.
- Line-ups matter more in King of the hill than in Skirmish: under identical (old) rules the first-drawn line-ups won 61 of
  100 as blue and 57 of 100 as red (`/tmp/claude-0/s/211508069339/scratchpad/p5a/side_old.txt`, `side_old_swap.txt`), 59%
  in all. Pairing should save more there, but those files hold no per-match lines, so ρ cannot be computed.
- SPRT saves most where the answer is clear (the duel and the rejected hill rule above) and least where the versions are
  nearly equal: an "it makes no difference" result (battle items, upgrade picks) is exactly the expensive case, about 500
  to 900 Skirmish matches, 40 to 70 minutes on one core.
- Draws are rare here (0 to 4% of matches in every file I read), so the win/loss form is enough; count a draw as half.

### Gaps
- ρ for the Rift, King of the hill and Duel could not be measured: the earlier Rift files have too few pairs and the hill and
  duel helpers printed only totals.
- The SPRT expected-length figures use Wald's approximation, not simulation.

## How strong are the published comparisons in DESIGN.md "What was measured"?

### Takeaway
The large effects are solid (knock-outs under towers, knock-outs a match, the Duel trade, the rejected hill rule, Normal and
Hard against Easy, Survival Ultimates on Hard). The win-rate comparisons near 50% and every knock-out share that moved by
less than about 8 points are within noise: battle items (47% of 200), upgrade picks (52% of 60), Hard against Normal (46 of
80), "caught alone" 21% against 18% and 25% to 18%.

### Cited Findings
- Where the published numbers come from: battle items 47% of 200 = 50 + 44 wins in `p3a/ab2_items100.txt` and
  `ab2_items100_swap.txt`; identical teams 48% to 52% = `p3a/base100.txt` (50/49/1) and `base100_swap.txt` (46/54/0); upgrade
  picks 52% of 60 = `p3a/ab_pick.txt` and `ab_pick_swap.txt` (13 + 18 of 60); hill 59% of 200 = `p5a/abL7.txt` (68 of 100)
  and `abL7s.txt` (50 of 100); 4 wins in 40 = `p5a/ab_hill.txt` (3 of 20) and `ab_hill_swap.txt` (1 of 20); Duel 31% of 400 =
  `p5a/duel_ab.txt` (66/129/5) and `duel_ab_swap.txt` (58/130/12); difficulty = `p7/hard_v_normal.txt` (28 of 40) and
  `normal_v_hard.txt` (18 of 40), `p7/ne120.txt`/`en120.txt` (108 + 108 of 240), `p7/he120.txt`/`eh120.txt` (116 + 107 of 240).
  — read from those files under `/tmp/claude-0/s/211508069339/scratchpad/`
- An earlier battle-item run of 200 gave 45.5% (51 + 40) and one of 60 gave 45% (16 + 11). — read from
  `p3a/ab_items100.txt`, `ab_items100_swap.txt`, `ab_items.txt`, `ab_items_swap.txt` in the same scratchpad
- Hill, controls: under identical rules blue won 104 of 200 with the old rules (61 + 43) and 104 of 200 with the new (60 + 44).
  Time on the ring in the A/B: new 57% against old 36%, and with line-ups swapped 50% against 42%. — read from
  `p5a/side_old.txt`, `side_old_swap.txt`, `hill_final.txt`, `side_new_swap.txt`, `abL7.txt`, `abL7s.txt`
- Rift "caught alone" over 10-match blocks on Normal, v59 to v60 and their ablations: 38 of 208 (18%), 51 of 226 (23%),
  39 of 200 (20%), 32 of 182 (18%), 34 of 216 (16%), 32 of 181 (18%), 48 of 183 (26%), 37 of 206 (18%). — read from
  `p4b/a_v59.txt`, `a_v60.txt`, `a_v60b.txt`, `abl_noDown2_normal_0.txt`, `abl_noDown2_normal_10.txt`,
  `abl_onlyDropRule_normal_0.txt`, `abl_noShop_normal_10.txt`, `b_v60.txt`
- Knock-outs a match in my 14 Skirmish matches: mean 17.5, standard deviation 6.0 (7 to 26). — measured here:
  `permatch.js 14 normal`
- The winner's share of knock-outs in the 10 published Rift matches: mean 78%, standard deviation between matches 17
  points (50% to 100%). — computed from the per-match lines of
  `/tmp/claude-0/s/211508069339/scratchpad/final/rift_normal.txt`
- "Before v57 the figures were about 80%, 60% and 85%" has no sample size in the old text. — read from
  `/tmp/claude-0/s/211508069339/scratchpad/cpu_section_old.md` line 96

| Published claim | Data | 95% interval (Wilson unless said) | Verdict (inference) |
|---|---|---|---|
| New battle-item rules "don't show in the win rate": 47% of 200 | 94 of 200; control (blue, same rules) 48.2% | 40 to 54 | No effect detected, but an effect of up to about 7 points either way is not excluded. The earlier run (45.5%) leans the same way. Not evidence that the rules are as strong as the old ones. |
| New upgrade picks: 52% of 60 | 31 of 60 | 39 to 64 | Noise. Sixty matches cannot show anything under about 13 points. |
| Hill: holding the ring down to 28% won 59% of 200 | 118 of 200; control 52% | 52 to 66 | Likely real (2.5 standard errors from 50%), but the gain over the blue-side control is about 7 points with an interval of roughly 0 to 15. The time on the ring (53% against 40%, the same direction in both halves) is the stronger evidence. |
| Hill: every fight and staying to 15%: 4 wins in 40 | 4 of 40 | 4 to 23 | Solid: it loses. |
| Hill: turning round at 80%: "no gain" | abL files, 100 to 200 matches each | about ± 7 | "No gain larger than about 7 points". |
| Duel: 31% of 400 won, 4% drawn | 124 of 400, 17 draws | 27 to 36 | Solid. |
| Normal beats Easy 90% (216 of 240) | 216.5 of 240 | 86 to 93 | Solid. |
| Hard beats Easy 93% (223 of 240) | 223 of 240 | 89 to 96 | Solid. |
| Hard beats Normal 58% (46 of 80) | 28 of 40 as blue, 18 of 40 as red | 47 to 68; paired 48 to 67 | Within noise of 50% (p about 0.13 to 0.18). Neither "Hard is stronger than Normal in CPU matches" nor "the gap is unchanged from 60%" is established. About 380 matches (280 paired) are needed for ± 5. |
| "None of the three moved by more than ten points" | before: "about 80/60/85", n unknown | — | Cannot be checked: the before sample is not recorded. 80 to 90 and 85 to 93 would be real moves if the before samples were a few hundred matches. |
| Rift knock-outs a match 54.2 → 18.1; under a tower 32% → 6% | 6 and 10 matches; about 104 of 325 against 11 of 181 | — | Solid (a 26-point drop against a noise of about 4 points). |
| Rift caught alone 25% → 18% | about 81 of 325 against 33 of 181 | each ± 5 to 6 | Suggestive only (about 1.6 to 1.9 standard errors), and the two versions differ in everything else too. |
| "No plan while two down": 21% against 18% | 10-match blocks, about 180 to 220 knock-outs each | each ± 6 to 7 | Within noise: 10-match blocks under nearly the same rules ranged from 16% to 26% (standard deviation 3.4 points). The decision to take the rule out may still be right, but this number does not show it. |
| Caught alone "19% before the v60 rules, 18% after, in 30 matches" | about 600 knock-outs each | each ± 3 to 4 | Fair as "no change larger than about 5 points". |
| Skirmish caught alone 15% → 11% (12 matches each) | about 44 of 295 against 22 of 203 | each ± 4 to 5 | Within noise (1.3 standard errors). |
| Skirmish under a tower 13% → 7% | about 38 of 295 against 14 of 203 | each ± 4 | Borderline (about 2 standard errors before allowing for clustering). |
| Skirmish knock-outs a match 24.6 → 16.9 | 12 matches each; SD 6 a match | each ± 3.4 | Solid (about 3 standard errors). |
| Rift one-sidedness: winner's share 58% → 78% | 6 and 10 matches; SD 17 points a match | v62: 78 ± 11 | Probably real (a 20-point move, about 2.5 standard errors); "2 of 10 short matches against 0 of 6" alone shows nothing. |
| Unused Ultimate 35% → 34%, coins 302 → 243 and so on | 6 to 12 matches | see next row | Time and coin averages over 6 to 12 matches: the direction of large moves (retreating 37% → 4% in Duel) is safe, small moves (48% → 51% on the ring over 6 and 12 matches) are not. |
| Survival: Ultimates on the two bosses, Hard 14 of 16 against 2 of 16 | | | Solid. Normal 16 of 16 against 12 of 16 is borderline (one-sided p about 0.05). |

### Inferences
- A share of knock-outs is not a binomial sample of independent events: knock-outs come in fights and whole matches go
  one way. For "18% of about 180 knock-outs in 10 matches" the plain binomial interval is 18 ± 5.6 points (Wilson 13 to
  24); the spread between real 10-match blocks (standard deviation 3.4 points against a binomial 2.9) suggests about ± 6.5.
  To get a knock-out share on the Rift to ± 3 points takes about 50 matches (about 900 knock-outs), 25 minutes on one core;
  to compare two versions to ± 3 points about 100 matches each.
- The A/B runs put the new rules on blue in every match and swapped only the line-ups, so the side is confounded with
  the version; the "identical teams" runs were the control for that. This works but doubles the cost and adds the control's
  own noise. Swapping the versions between the sides removes the need for it.
- The sample sizes were spent backwards: 240 matches each on the two difficulty pairs whose answer is obvious at 60
  (90% ± 8), and 80 on the one that is close and needs 400.
- The decisions themselves mostly do not depend on the weak numbers: battle items and upgrade picks were justified as
  "sounder choices", not by win rate, and the rejected hill rule and the Duel trade are clear. The two conclusions I would
  not rely on are "Hard beats Normal 58%" as a measured gap and "no plan while two down made it worse".

### Gaps
- Per-match values for the Rift metrics (caught alone, unused Ultimate, coins) were not measured: a Rift match costs 30 s
  and my budget allowed only two. The clustering allowance above comes from block-to-block spread across slightly
  different rule variants, which overstates it a little.
- I did not find the per-match data behind the v56 column of the table (only totals in
  `/tmp/claude-0/s/211508069339/scratchpad/v56/*.txt`), so its intervals are from counts reconstructed as share × total.

## How were A/B comparisons made so far, and what are the weaknesses?

### Takeaway
Each comparison was a throwaway script that loads `js/game.js` as text, replaces exact strings so that team 0 (blue) plays
the new rule and team 1 the old one, and plays 20 to 200 fixed-seed matches, optionally again with the line-ups swapped.
It isolates one rule well, but it is fragile, unrepeatable (the scripts live in /tmp), always puts the new rule on blue,
prints no interval and has no stopping rule.

### Cited Findings
- `ab_items.js` reads `js/game.js`, takes the old `cpuItem` source from a patch list (`p3.js[2].a`), renames it
  `cpuItemOld`, and string-replaces the head of `cpuBi` and `cpuItem` with `if (u.team === 1) return …Old(…)`; a replace whose
  anchor does not occur exactly once throws. Line-ups come from the same generator as `tools/sim.js` (`s0 = 7`, seed
  `1000 + n`); `SWAP=1` swaps the line-ups, not the versions. It prints totals only. — read from
  `/tmp/claude-0/s/211508069339/scratchpad/ab_items.js`
- `hill5.js`, `duel5.js` and `alone4.js` take inline patches on the command line (`@old text=>new text`), again guarded by
  "occurs exactly once", and can load another engine file through `GAME=`; they print totals per team, no per-match lines
  (so no paired analysis afterwards). `abl4.sh` runs `alone4.js` for one ablation and writes one file. — read from those
  files in `/tmp/claude-0/s/211508069339/scratchpad/`
- `p5.js` and `p6m.js` are lists of `{ a: old text, b: new text }` pairs, the release patches themselves, reused in
  reverse to get the old behaviour back. — read from the same folder
- Whole-version comparisons (v56 against v62) were made by running each version's own `sim.js --metrics` on the same
  seeds and setting the totals side by side (`v56/js`, `v56/tools`, `game_v56.js`, `game_v59.js`). — read from the same folder
  and DESIGN.md "What was measured"
- Sample sizes varied from 20 to 400 without a stated rule, and the same 100 to 200 line-ups (seeds 1000 to 1199) were used
  for every experiment. — read from the result files listed in the previous section

### Inferences
- Weaknesses, in order of how much they cost:
  1. No interval and no stopping rule, so 60-match and 400-match results read alike in the text.
  2. The new version is always blue; a separate identical-rules run is needed to control for the side.
  3. String patches break whenever the anchored line is edited, and the "old" side is a re-pasted old function running
     on today's helpers (`fightPow`, `route`, `estDmg`), which is right for ablating one rule and wrong for "is v62 stronger
     than v56".
  4. A check on `u.team` only splits rules that are evaluated per Pokémon. Rules decided per team or per match (`hillCalls`,
     `teamCalls`, `cpuBi` at the start) and anything read from a shared constant need a different patch each time.
  5. Both teams draw from one random stream, so a patch on one team changes the other team's numbers too (the 2% test
     above). Unavoidable, but it means the pairing is by line-up only.
  6. Nothing is kept: /tmp is cleared, so no published number can be reproduced from the repository.
  7. The line-ups are drawn uniformly from all base Pokémon and branches, not through the game's own draft
     (`draftPicks`), and are the same few hundred every time, so repeated tuning against them can fit those line-ups.
- A clean permanent version is described under "What should be built first".

### Gaps
- I did not read every helper (p1 to p4 series); the pattern above is from the seven named in the task.

## Can two versions of the engine play each other, and what fits tuning best?

### Takeaway
Not in one match: one engine instance steps the whole match and its CPU code reads that version's own state. The option
that fits tuning is the one the engine already uses for difficulty: per-team tables looked up through `S`. `DIFF` can
already be overridden per team from outside with no engine change (measured); the other constants need a small, neutral
refactor.

### Cited Findings
- `newMatch(opts)` sets `S.dif = [DIFF[opts.diff], DIFF[opts.diffRed] || the same]` and each CPU gets `u.ai.D = S.dif[team]`
  when it is made (`scoreAt` is derived from `D.scoreAt` at that moment). Every later read goes through `u.ai.D` or
  `S.dif[team]` (think interval, aim error, nerve, Ultimate chance, dodge, damage, respawn, battle item, counter items). —
  read from `/home/user/PokeRift/js/game.js` lines 378, 404 to 409, 542, 790, 1011, 1133, 2035, 2071, 2101, 2274, 2374
- Three places compare the table by identity: `S.dif[1] === DIFF.easy / DIFF.hard` for the Survival horde's strength (line
  1535), `S.dif[team] === DIFF.easy` in `planNoise` (line 1860) and in `bestPlan` (line 1973). — read from the same file
- `PERS` is read through `persOf(S, team)`, keyed by the name in `S.pers[team]` (which `opts.pers` can set), with a second
  table `PERS_BEHIND` built once at load. `CALL` (39 reads), `HILLCPU` (hold, back, first), `SHY` (pad, cost) and `TGT_CLS`
  are module constants read directly, the same for both teams. Many more thresholds are literals inside `aiInput0` (for
  example 0.28, 0.45, 0.6, 0.95 for going home, 600 and 0.85 for the fight sum). — read from the same file, lines 1348,
  1603, 1832 to 1858, 2056, 2079 to 2183, and DESIGN.md "Going home", "Fights"
- Putting team 1 on a copy of its difficulty table after `newMatch` (`S.dif[1] = copy; m.ai.D = copy` for its Pokémon) with
  the same values reproduces the recorded golden-master hash exactly; with `engage` changed the match differs. — measured
  here: `facts.js` check 4
- Top-level functions of game.js are properties of the context's global object: wrapping `aiInput` from outside
  (`G.get('this').aiInput = …`) intercepted 28,798 calls a team in a 4-minute 2 v 2 and left the match identical. Top-level
  `const` tables are not on the global object but can be reached by name (`G.get('CALL')`) and are not frozen. Two contexts
  do not share them. — measured here: `facts.js` checks 5 and 7
- An overridden table kept as plain data in `S` survives a save: the overridden match saved at minute 1 and restored in a
  fresh context ends with the same hash as the unsaved one. The snapshot is 20,053 bytes against 17,038, because a copy is
  written out by value where the built-in table is written as a pointer (`{$s: ['DIFF','hard']}`). — measured here:
  `facts.js` check 6; the pointer mechanism read from `snapshot`/`snapRoots` in game.js lines 2440 to 2477
- The golden master hashes each tick's events and the final state of 14 Skirmish matches (1 v 1 to 3 v 3, 4 to 6 minutes);
  it does not hash the snapshot and has no Rift or mode case, though `digest.js` passes a `map` through if a case has one.
  `tests/save.test.js` checks that six modes replay identically after a save, and that `S.diff` is the table itself after a
  restore. — read from `/home/user/PokeRift/tests/golden/digest.js`, `tests/golden/skirmish.json`, `tests/save.test.js`

### Inferences
- Why not two engines in one match: `step(S)` calls `aiInput(S, u)` for every CPU inside one context; an old version's
  `aiInput0` expects its own `u.ai` and `S` fields and its own helpers. Feeding today's state to v56's code would need a
  translation layer per version. Porting an old `aiInput` in as a second policy means carrying a renamed copy of several
  hundred long lines and every helper it calls; nobody would maintain it.
- The three options, judged for this repository:
  1. **Per-team parameter tables (best for tuning).** Add one table of the constants worth tuning (start with `DIFF`'s
     fields, `HILLCPU`, `SHY`, the `CALL` thresholds and boss weights, the going-home and fight thresholds now inline: about
     30 to 40 numbers), and read them through one accessor, for example `const T = S.tune ? S.tune[u.team] : TUNE`.
     `newMatch` copies `opts.tune` (an array of two objects, each merged over the defaults) into `S.tune` only when given.
     With no override `S.tune` is absent, so `S`, the snapshot bytes, `SNAP_V` and every hash stay exactly as they are; with
     an override it is plain data in `S`, which `snapshot` already handles (check 6). The values and the order of
     arithmetic do not change, so the golden master is the proof that the refactor is neutral.
  2. **A per-team rule switch (for structural changes).** A new rule that is not a number gets a 0/1 entry in the same
     table (`T.holdRing`), and the code keeps both branches until the comparison is decided, then the flag and the losing
     branch are deleted. This is the permanent form of the `u.team === 1` string patches.
  3. **A-against-A beside B-against-B (for whole versions).** Load each engine file in its own context and compare
     `--metrics` totals on the same line-ups, as the v56 → v62 table did. It says how play changed, never who is stronger,
     and costs twice the matches for the same precision.
- What the refactor has to watch: (a) the three identity checks on `DIFF.easy`/`DIFF.hard` must become a field
  (`T.easyTeam`, `T.horde`) or stay on `S.dif`, otherwise an overridden Easy team stops being "easy" for plan noise;
  (b) `PERS_BEHIND` is derived at load, so overriding a personality per team means deriving it per match; (c) the golden
  master covers Skirmish only, so before touching `CALL`, `PERS` or `HILLCPU` record temporary hashes for a few Rift, hill,
  duel and survival seeds with the same digest function and compare after; (d) a table that is added to `snapRoots` changes
  nothing for saves either way, since defaults are not stored in `S`.
- With no engine change at all, a harness can already (i) give each team its own difficulty values (check 4), (ii) force
  each team's personality through `opts.pers`, and (iii) swap whole top-level functions per team by wrapping them from
  outside (check 5), which replaces string patching for function-sized changes. That is enough for a first harness.

### Gaps
- I did not count exactly how many inline literals in `aiInput0`, `fight`, `fightMoves`, `ultNow` and `cpuItem` are worth
  naming; "30 to 40" is an estimate from reading DESIGN.md and the table definitions.
- Whether reading constants through a table slows `aiInput0` measurably was not measured (it is a property read per use;
  I expect no visible cost).

## Opponent pool: how can older CPUs serve as opponents, and what is the cheapest guard against overfitting to self-play?

### Takeaway
Old engine files cannot sit on one side of a match, but old or deliberately different parameter sets can once the
constants are in a per-team table. The cheapest guard is a small fixed pool of such sets plus line-ups and seeds that the
tuner never sees.

### Cited Findings
- Old engine files exist as whole files (`game_v56.js` 206 kB, `game_v59.js` 231 kB, `game_p6.js` 243 kB, and `v56/js`,
  `v56/tools`), and the helpers can load one through `GAME=`. — read from `/tmp/claude-0/s/211508069339/scratchpad/`
- The four team personalities are already alternative parameter sets inside one engine, selectable per team with
  `opts.pers`, and the three difficulties likewise with `diff`/`diffRed`. — read from `js/game.js` `newMatch`, `PERS`, `DIFF`
- `tests/cpu.test.js` (611 lines) stages single moments and reads one CPU's input. — read from the repository listing and
  the brief

### Inferences
- A pool that costs almost nothing to keep: a JSON file of named parameter sets, namely the shipped defaults of each
  release from now on (one line added per release), each personality forced, the three difficulties, and three or four
  deliberately odd styles (high nerve, low nerve, early scorer, stays home longer). A candidate is scored against all of
  them, not only against the current defaults. Structural old behaviour is available only while its flag is still in the
  code.
- Other cheap guards, in order of value for effort: (1) hold out line-ups and seeds (tune on seeds 1000 to 1999, confirm
  once on 5000 and up, and draw teams through the game's own `draftPicks` as well as uniformly); (2) confirm on every mode,
  since a constant tuned on Skirmish also acts on the Rift, the hill and duels; (3) keep the scripted moments in
  `tests/cpu.test.js` and the behaviour metrics as constraints, so a set that wins by an exploit of the other CPU (the Duel
  walk-home trick is the known example) is rejected; (4) a few minutes of human play before release, because CPU-only
  matches do not exercise dodging or pings.
- Old engine files remain useful for option 3 above (behaviour metrics version against version) and as a regression
  reference, not as opponents.

### Gaps
- No measurement of how far a set tuned against the defaults transfers to other opponents; that needs the harness.

## Objective: how to combine win rate with the behaviour metrics, and how to express targets?

### Takeaway
Use constraints and targets rather than one weighted sum: strength must not fall, named behaviour metrics must reach or
move towards their aims, and difficulty gaps are targets with a band. Every term needs its own noise band, or the
optimiser fits noise.

### Cited Findings
- `tools/sim.js --metrics` prints, summed over both teams: knock-outs a match and the shares under an enemy tower, alone
  against two or more and outnumbered by two or more; the share of time an unlocked Ultimate is ready; Ultimates used;
  team heals and how many were wasted; coins held and unspent, item tiers; time retreating, in base and on the ring; the
  winner's share of knock-outs, the level gap and the count of short matches. — read from
  `/home/user/PokeRift/tools/sim.js` lines 26 to 69
- The aims already written down: caught alone 15% or less, an unused Ultimate 15%, 300 coins unspent, 60% on the ring; and
  difficulty gaps measured at 90%, 58% and 93%. — read from the brief (`00_brief.md`) and DESIGN.md "Difficulty"

### Inferences
- A workable form: minimise J = Σ wₖ · max(0, (mₖ − aimₖ)/scaleₖ)² over the behaviour metrics that have an aim (caught
  alone, unused Ultimate with an enemy within 600, coins unspent, time on the ring, winner's share of knock-outs on the
  Rift), subject to: win rate against the reference pool at the same difficulty not below 48% (an SPRT with H0 "below 47%"
  against H1 "50% or more"), no scripted test failing, and no other metric worse than the baseline by more than its noise
  band. scaleₖ is the metric's standard error at the planned sample, so one unit means "one standard error off".
- Difficulty targets are best written on the log-odds scale so that 90% and 60% are comparable:
  gap = ln(p/(1−p)). "Hard beats Normal about 60%" becomes a band, for example 55% to 65%, with the loss
  (ln(p̂/(1−p̂)) − ln(0.6/0.4))² outside it; "Normal beats Easy 75% to 85%" likewise. Measuring 60% to ± 5 points needs about
  370 matches (280 paired), 25 minutes on one core in Skirmish, so a difficulty term belongs in the confirmation step
  or every few iterations, not in every candidate evaluation.
- Sim.js sums the metrics over both teams. An A/B needs them per team (as `hill5.js` did), otherwise a change on one side
  shows at half size.
- A metric that is a share of rare events (team heals, knock-outs under a tower at 6%) is too noisy to steer a tuner at 40
  matches; keep those as pass/fail checks on the confirmation run.

### Gaps
- Weights wₖ are the owner's judgement; nothing in the repository fixes them.
- Per-match spread of each metric (needed for scaleₖ) is computed only for Skirmish from 14 matches; see the next section's
  note.

## Cost: what would a tuning run cost on 4 cores or in CI?

### Takeaway
At 40 matches a candidate, a 30-parameter run of a few hundred iterations is 40,000 to 60,000 matches: half a day to a day
on 4 free cores in Skirmish, three to five days on the Rift. Hill and Duel are cheap enough to tune in an hour. CI as
configured (15-minute limit, about 2 minutes of tests) can hold only a smoke gate.

### Cited Findings
- CI today: one job on `ubuntu-latest`, Node 22, `timeout-minutes: 15`, on every push and pull request; it runs `npm test`
  and `node tools/stamp.js --check`. — read from `/home/user/PokeRift/.github/workflows/test.yml`
- `npm test` runs about 200 tests in about two minutes. — read from the brief (`00_brief.md`); not run by me (forbidden)
- Throughput per mode: see the first section (measured here).

### Inferences
- SPSA perturbs all parameters at once and needs two evaluations an iteration whatever the number of parameters; an
  evolution strategy needs a population each generation (for 30 parameters a default of about 14 in CMA-ES). Both figures
  are from my own knowledge of the methods, not checked against a source here; the optimiser researcher's notes are the
  reference.

| Run (30 parameters, 40 matches a candidate) | Matches | Skirmish, 4 free cores | Hill | Duel | The Rift |
|---|---|---|---|---|---|
| SPSA, 500 iterations × 2 candidates | 40,000 | 12.5 h | 5.5 h | 20 min | 77 h |
| Evolution strategy, 14 candidates × 100 generations | 56,000 | 17.5 h | 8 h | 30 min | 108 h |
| Confirmation of the result to ± 3 points, paired | about 800 | 15 min | 7 min | under 1 min | 1.5 h |
| Confirmation on the pool (6 opponents × 400) | 2,400 | 45 min | 20 min | 1 min | 4.6 h |
| One A/B to ± 5 points, paired | about 280 | 5 min | 2.5 min | seconds | 32 min |

- At 40 matches a candidate, one candidate's win rate has a standard error of 8 points (95% ± 15). Neither method reads
  single candidates that precisely; they average over iterations, so the total number of matches is what counts. But an
  improvement of 2 or 3 points, which is what tuning a hand-made rule set usually yields, sits far below what 40 matches
  can see, and needs the 800-match confirmation at the end to be believed.
- Because cost is proportional to game minutes and Skirmish, hill and duel run the same `aiInput0`, the economical order is:
  tune fight, retreat and move constants on Skirmish, hill and duel (hours), then confirm on the Rift (1.5 h); tune only
  the Rift team layer (`CALL`, `PERS`) on the Rift, with fewer parameters (10 or so) and fewer iterations.
- In CI: a fixed-seed smoke gate (for example 40 paired Skirmish matches, about 3 minutes on one core) fits inside the
  15-minute job beside the tests, and catches only gross regressions (± 15 points). An A/B to ± 5 points (5 to 20 minutes)
  would need the limit raised or a separate manually started workflow. A tuning run does not belong on push; it would
  need a scheduled or manual workflow with a long limit, and the Rift runs would need splitting over several jobs.

### Gaps
- GitHub's runner size and job time limit were not looked up in this version of the notes; "what fits" above uses only
  the 15-minute limit in the workflow file.
- How many iterations either method really needs on this game is unknown until tried; 500 and 100 are placeholders of the
  usual order of magnitude.

## What should be built first?

### Takeaway
One file, `tools/ab.js`: paired, side-swapped matches between two per-team settings in one engine, per-team metrics, an
interval and a sequential stop, and a results file. It needs no engine change to start (difficulty values, personalities
and whole-function swaps are reachable today), and it would have turned each of the last releases' comparisons into one
command with an honest error bar.

### Cited Findings
- Everything the first version needs is reachable from outside the engine: per-team difficulty values, per-team
  personality, wrapping top-level functions, order-independent matches, 50 ms context loads. — measured here: `facts.js`
  checks 1, 3, 4, 5
- `tests/load.js` already provides `load()` and a seeded `picker`, and `tools/sim.js` the metric counters. — read from the
  repository

### Inferences
- Outline of `tools/ab.js` (plain Node, no dependencies, about 200 lines):
  1. **Inputs:** two specs A and B, each `{ diff, pers, tune: {...}, swap: 'file with replacement functions' }`; map, mode,
     team size, minutes; a seed range; `--jobs`.
  2. **Design:** for each seed draw the two line-ups once (uniformly and, on the Rift, through `draftPicks`), then play two
     matches: A blue with line-up 1 against B red with line-up 2, and B blue with line-up 1 against A red with line-up 2.
     The version changes sides; the line-ups and the seed stay.
  3. **Per match, one JSON line:** seed, line-ups, which version was blue, winner, score, length, and the `--metrics`
     counters kept per team (so per version).
  4. **Report:** A's score with a Wilson interval, the paired standard error from the pair scores, each metric as A against
     B with a standard error computed over matches (not over knock-outs), and the SPRT log likelihood ratio.
  5. **Stopping:** `--sprt 0.5 0.55` stops when a bound is reached; `--n` sets a cap.
  6. **Parallel:** `child_process.fork` workers, each with its own context, fed seeds; results are order-independent.
  7. **Determinism:** the harness draws nothing from the engine's `rnd()`; its own line-up generator is seeded; the file
     written is reproducible from the command line and the commit.
- Second step: the neutral refactor that adds `opts.tune` and the constants table (previous sections), checked by the
  golden master and by temporary Rift and mode hashes. Third step: a `pool.json` of parameter sets and a confirmation
  command. Only then a tuner (`tools/tune.js`), which is a loop around the same match runner.
- What it would have changed in v57 to v62, by my reading of the result files: the battle-item and upgrade-pick runs
  would have been reported as "no difference within ± 7" and "± 13" rather than as percentages; the Duel trade and the
  rejected hill rule would have stopped after about 70 and 35 matches instead of 400 and 40; the difficulty check would
  have spent its matches on Hard against Normal; and the Rift ablations ("21% against 18%") would have been shown as
  within noise at 10 matches, needing about 100 matches a side (50 minutes on one core, 13 on four) to decide.

### Gaps
- Not built or tried, by instruction; the line count is an estimate.

## Sources for the statistics (web)

### Takeaway
The formulas used are textbook material; the web references were not opened in this first version of the notes.

### Cited Findings
- None yet: no web page was fetched for this version. The formulas above are from my own knowledge (binomial normal and
  Wilson intervals, McNemar's test, Wald's SPRT, the pentanomial pair-score variance used in chess engine testing).

### Inferences
- Compact references the report writer can point to, to be confirmed: the chess programming wiki's pages "Match Statistics"
  and "Sequential Probability Ratio Test"; Wikipedia's "Binomial proportion confidence interval" (Wilson) and "McNemar's test".

### Gaps
- URLs not verified in this version.
