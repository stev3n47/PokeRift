# An evaluation and tuning harness for the CPUs: what is practical here, and how strong the existing evidence is

How to read this: every number is marked **measured here** (with the command), **read from** a file (with its path) or
**inference**. No web page could be opened from this session (www.chessprogramming.org, docs.github.com, en.wikipedia.org
and www.jhuapl.edu all failed to resolve: they are outside the session's allowed network), so the statistics formulas are
from my own knowledge and were checked numerically by script, not against a published page. The machine was shared and
loaded while I measured (load average 3 to 11 on 4 cores), so wall-clock times are upper bounds; CPU seconds are given too.
My scripts and outputs are in the folder `/tmp/claude-0/s/211508069339/scratchpad/dr/harness/`. Simulation time used: about
7.5 minutes. Nothing in the repository was changed.

## Throughput: how fast do CPU-only matches run in Node?

### Takeaway
One core plays about 800 Skirmish matches, 130 Rift matches, 1,800 King of the hill matches or 30,000 duels an hour. Cost
is close to proportional to game minutes: about 0.45 to 0.5 CPU seconds per game minute on the Skirmish map, 2.6 on the Rift.

### Cited Findings
- Skirmish 3 v 3, 10 minutes, Normal: 6 matches took 26.6 s of CPU (31.3 s wall under load), 4.4 s a match, 0.49 s per
  game minute (they lasted 54.1 game minutes; one ended at 4.3 minutes by the core). — measured here:
  `node tools/sim.js 6 3 10 normal`
- A second run of 14 such matches, with the metrics counted per match, took 57.9 s wall (4.1 s a match) and 4.7 s of CPU
  a match (process CPU, which includes the garbage collector's threads). — measured here:
  `node /tmp/claude-0/s/211508069339/scratchpad/dr/harness/permatch.js 14 normal`
- The Rift 5 v 5, 15 minutes, Normal: 2 matches took 62.2 s of CPU (99.9 s wall under a load of 6 to 11): 31 s a match,
  2.6 s per game minute (they lasted 15.0 and 9.0 game minutes). — measured here:
  `node tools/sim.js --map rift 2 5 15 normal`
- The same two Rift matches took 44.1 s and 23.2 s wall in the earlier session; that 10-match set averaged 26.4 s a match
  on Normal (mean length 10.2 game minutes, so again about 2.6 s per game minute). — read from
  `/tmp/claude-0/s/211508069339/scratchpad/final/rift_normal.txt`
- The Rift on Hard averaged 29.5 s a match over 10. — read from
  `/tmp/claude-0/s/211508069339/scratchpad/final/rift_hard.txt`
- King of the hill 3 v 3: 6 matches took 12.4 s of CPU, 2.1 s a match (2.8 to 7.8 game minutes each, 28.2 in all, 0.44 s
  per game minute). — measured here: `node tools/sim.js --mode hill 6`
- King of the hill earlier: 1.9 s a match over 12. — read from `/tmp/claude-0/s/211508069339/scratchpad/final/hill.txt`
- Duel 1 v 1: 30 duels took 3.0 s of CPU including loading the engine, about 0.1 s each (the per-match wall time printed
  by sim.js averaged 161 ms under load; mean length 1.04 game minutes). — measured here: `node tools/sim.js --mode duel 30`
- Duel earlier: 116 ms a duel over 24. — read from `/tmp/claude-0/s/211508069339/scratchpad/final/duel.txt`
- Earlier Skirmish logs: Normal 4.85 s a match (12 matches). — read from
  `/tmp/claude-0/s/211508069339/scratchpad/final/sk_normal.txt`
- Hard costs about a quarter more than Normal in Skirmish: 6.00 s a match (12 matches). — read from
  `/tmp/claude-0/s/211508069339/scratchpad/final/sk_hard.txt`
- Loading the four engine scripts into a fresh `vm` context costs 49 to 64 ms of CPU. — measured here:
  `node /tmp/claude-0/s/211508069339/scratchpad/dr/harness/facts.js` (check 1)
- A match gives the same result whether its context is fresh or has already played another match (the second match's
  hash equals the one from a fresh context, the first equals the recorded golden-master hash). — measured here: the same
  script, check 3

| Mode (CPU-only) | Seconds a match, one core | Matches an hour, one core | Matches an hour, 4 free cores |
|---|---|---|---|
| Skirmish 3 v 3, 10 min | 4.1 to 4.9 | about 800 | about 3,200 |
| The Rift 5 v 5, 15 min | 26 to 31 | about 130 | about 520 |
| King of the hill 3 v 3 | 1.9 to 2.1 | about 1,800 | about 7,200 |
| Duel 1 v 1 | 0.10 to 0.16 | about 30,000 | about 120,000 |

### Inferences
- The "4 free cores" column assumes one worker process per core and no other load. `tools/sim.js` is single-process, so
  today one core is used. Node's built-in `child_process.fork` is enough to use four, with no dependency, because matches
  do not depend on what the context played before (check 3).
- Rift matches often end early (the core fell between minute 6.5 and 12.6 in 9 of the 10 earlier matches), which is why
  the average is 26 s and not the 39 s a full 15 minutes would cost.
- A shorter clock cuts cost in proportion (the golden master's 6-minute Skirmish matches cost under 3 s), but levels and
  the Ultimate are scaled to the clock (`xpK` in `newMatch`), so a short match is the game compressed, not its first part.

### Gaps
- No timing on an idle machine. CPU seconds are inflated a little by contention as well, so an idle core is probably
  somewhat faster than the table.
- Survival was not timed (budget).

## Statistics: how many matches are needed to trust a result?

### Takeaway
A win rate near 50% needs about 385 matches for plus or minus 5 points and about 1,070 for plus or minus 3 (95%). Pairing
(the same line-ups and seed, versions swapped) saves about a quarter in Skirmish between equal teams and almost nothing
between unequal ones. A sequential test (SPRT) halves the expected number when the truth is at or beyond a hypothesis.
The project's usual 40 to 200 matches give plus or minus 15 to 7 points.

### Cited Findings
- In 100 pairs of Skirmish matches under identical rules (the same seed and line-ups, with the line-ups swapped between
  the sides in the second match), the same line-up won both matches in 63 pairs and each won once in 36 (one pair had a
  draw). The correlation between a line-up's two results is 0.27, so a design that gives each version both line-ups has
  0.73 times the variance of independent matches. — computed with
  `python3 /tmp/claude-0/s/211508069339/scratchpad/dr/harness/pairs.py` from
  `/tmp/claude-0/s/211508069339/scratchpad/p3a/base100.txt` and
  `/tmp/claude-0/s/211508069339/scratchpad/p3a/base100_swap.txt`
- The same computation on the difficulty runs gives a variance ratio (paired to unpaired) of 0.79 for Hard against
  Normal (40 pairs), 0.98 for Normal against Easy (120 pairs) and 0.93 for Hard against Easy (120 pairs). — same script,
  from `/tmp/claude-0/s/211508069339/scratchpad/p7/hard_v_normal.txt`,
  `/tmp/claude-0/s/211508069339/scratchpad/p7/normal_v_hard.txt`, `/tmp/claude-0/s/211508069339/scratchpad/p7/ne120.txt`,
  `/tmp/claude-0/s/211508069339/scratchpad/p7/en120.txt`, `/tmp/claude-0/s/211508069339/scratchpad/p7/he120.txt` and
  `/tmp/claude-0/s/211508069339/scratchpad/p7/eh120.txt`
- Blue won 96.5 of 200 (48.2%, 95% interval 41.4 to 55.1) under identical rules: no side advantage is visible at this
  sample. — same script, from the two `base100` files above
- A small change reshuffles a match about as much as replaying it. With the same 14 line-ups and seeds, changing one
  team's nerve for a fight (`engage` in its difficulty table) from 1.00 to 1.02 or 0.98 left no match with the same score
  and knock-outs, and changed the winner in 5, 7 and 6 of 14 matches in three variants: 18 of 42, 43%, against 37% of the
  identical-rules pairs above in which the two line-ups each won once. — measured here:
  `TUNE1='{"engage":1.02}' TUNE_TEAM=1 node /tmp/claude-0/s/211508069339/scratchpad/dr/harness/permatch_tune2.js 14 normal`,
  the same with `TUNE_TEAM=0`, and with `0.98` for team 1, each compared with the unchanged run of `permatch.js`
- The same experiment as a warning about 14-match samples: unchanged, the teams split 7 to 7. With red on 1.02, red won 2
  of 14; with blue on 1.02, blue won 10 of 14; with red on 0.98, red won 3 of 14. Read one at a time, the first "shows"
  (p about 0.01) that 2% more nerve loses and the second suggests it wins; together the 1.02 side won 12 of 28. — measured
  here: the same commands (outputs `permatch_sk_normal.jsonl`, `permatch_sk_engage102.jsonl`,
  `permatch_sk_engage102_blue.jsonl` and `permatch_sk_engage098_red.jsonl` in the harness scratch folder)
- Score margins of the unchanged and the changed runs correlate 0.80, 0.36 and 0.21 (14 matches each); a line-up's margins
  in the 100 identical-rules pairs correlate 0.29. — computed with
  `python3 /tmp/claude-0/s/211508069339/scratchpad/dr/harness/verify.py`
- How much the behaviour metrics vary from match to match in Skirmish (14 matches, Normal; standard deviation between
  matches, and the matches needed for a 95% interval of ± 3 points or ± 10% of the mean). — measured here: `permatch.js 14
  normal`, analysed by `verify.py`:

| Metric (Skirmish) | Mean | SD between matches | Standard error at 12 matches | Matches needed |
|---|---|---|---|---|
| Knock-outs a match | 17.5 | 6.0 | 1.7 | 45 for ± 10% |
| Caught alone, share of knock-outs | 10.6% | 8.7 points | 2.5 | 32 for ± 3 points |
| Under an enemy tower, share | 6.5% | 5.9 points | 1.7 | 15 for ± 3 points |
| Outnumbered by two, share | 3.7% | 6.7 points | 1.9 | 19 for ± 3 points |
| Ultimate ready and unused, share of time | 18.4% | 3.3 points | 0.9 | 5 for ± 3 points |
| Retreating, share of time | 36.9% | 2.4 points | 0.7 | 2 for ± 3 points |
| Coins held while standing | 217 | 16 | 4.7 | 2 for ± 10% |
| Coins unspent at the end | 362 | 117 | 34 | 40 for ± 10% |
| Winner's share of knock-outs | 66.8% | 9.2 points | 2.7 | 7 for ± 10% |
| Level gap at the end | 1.2 | 1.0 | 0.3 | 270 for ± 10% |

- For knock-out shares the spread between matches is 1.0 to 2.2 times what a plain binomial count of knock-outs gives
  (variance ratio 1.4 for "caught alone", 1.0 under a tower, 2.2 outnumbered); for shares of time it is 8 to 25 times,
  because samples within a match are not independent. — measured here: the same analysis
- A chess-engine testing guide states that with a standard 95% threshold the SPRT bounds on the log likelihood ratio are
  (−2.94, 2.94) and describes a pentanomial model for paired openings. — read from a local copy another researcher
  downloaded under `/tmp/claude-0/s/211508069339/scratchpad/dr/07_offline_tuning/` (I did not identify its URL; see that
  researcher's notes)

Formulas (standard results, from my own knowledge; evaluated by `verify.py`):
- 95% interval of a win rate p from n independent matches: p ± 1.96·√(p(1−p)/n); matches for a half-width h:
  n = 3.84·p(1−p)/h². Wilson's interval, better for small n or p near 0 or 1:
  (p + z²/2n ± z·√(p(1−p)/n + z²/4n²)) / (1 + z²/n), z = 1.96.
- Difference between two separately measured rates (before and after, or A-against-A beside B-against-B):
  SE = √(p₁q₁/n₁ + p₂q₂/n₂); each arm needs twice the matches of a single rate for the same half-width.
- Paired design (each pair of line-ups and seed played twice with the versions swapped): variance of the mean score =
  p(1−p)(1+ρ)/(2·pairs), ρ being the correlation between a version's two results in a pair (−0.27 in Skirmish between
  equal teams, from the 0.27 above). In practice: take each pair's score for version A (0, ½, 1, 1½ or 2 of 2) and use the
  standard error of those pair scores; this is what chess engine testing calls the pentanomial model.
- McNemar's test, for two versions on the same matched units: with b units where only A won and c where only B won,
  z = (b − c)/√(b + c). Units where both did the same carry no information.
- SPRT (Wald) for H0: p = p0 against H1: p = p1. After w wins and l losses the log likelihood ratio is
  LLR = w·ln(p1/p0) + l·ln((1−p1)/(1−p0)); stop for H1 at LLR ≥ ln((1−β)/α), for H0 at LLR ≤ ln(β/(1−α)); with
  α = β = 0.05 the bounds are ±2.94. Expected matches ≈ (L·lower + (1−L)·upper)/E[step], L the chance of accepting H0.
- A metric per match (a share, a count, an average): mean ± 1.96·SD/√matches, with SD taken between matches, never
  from the number of knock-outs or samples.

| What is wanted (win rate) | Independent matches | Paired, ρ = −0.27 |
|---|---|---|
| 95% interval ± 10 points at 50% | 96 | 70 |
| ± 7 points (what 200 matches give) | 196 | 143 |
| ± 5 points | 384 | 280 |
| ± 3 points | 1,067 | 779 |
| ± 2 points | 2,401 | 1,753 |
| ± 5 points at 90% (Normal against Easy) | 138 | about the same |
| Tell 53% from 50% (5% two-sided, 80% power) | 2,178 | about 1,600 |
| Tell 55% from 50% | 783 | about 570 |
| Tell 58% from 50% | 304 | about 220 |
| Tell 60% from 50% | 194 | about 140 |
| Difference between two separate runs to ± 5 points | 768 in each | — |

| SPRT, α = β = 5% | Expected matches if the truth is p0 or p1 | Worst case (truth between) | Fixed sample, same error rates |
|---|---|---|---|
| H0 50% against H1 55% | 527 / 529 | 863 | 1,077 |
| H0 50% against H1 60% | 130 / 132 | 213 | 265 |
| H0 47% against H1 50% (a "not worse" check) | 1,471 / 1,470 | 2,405 | 3,001 |
| H0 50% against H1 55% when the truth is 31% (the Duel result) | 68 | | 400 were played |
| The same when the truth is 10% (the rejected hill rule) | 35 | | 40 were played |
| The same when the truth is 59% (the kept hill rule) | 226 | | 200 were played |

(Both tables are my arithmetic from the formulas: inference, not citations.)

### Inferences
- The engine is chaotic in the practical sense: one changed constant changes who draws which random number and the match
  diverges. So "the same seed" does not make two versions' matches comparable move for move; what pairing buys is the
  line-up effect only. Common random numbers, which optimisers such as SPSA use to cut the noise between their plus and
  minus candidates, will give little here beyond using the same line-ups.
- Line-ups matter more in King of the hill than in Skirmish: under identical old rules the first-drawn line-ups won 61 of
  100 as blue and 57 of 100 as red (read from `/tmp/claude-0/s/211508069339/scratchpad/p5a/side_old.txt` and
  `/tmp/claude-0/s/211508069339/scratchpad/p5a/side_old_swap.txt`). Pairing should save more there; those files have no
  per-match lines, so ρ cannot be computed from them.
- SPRT saves most where the answer is clear and least where the versions are nearly equal. "It makes no difference"
  (battle items, upgrade picks) is the expensive case: 500 to 900 Skirmish matches, 40 to 70 minutes on one core.
- Shares of time (unused Ultimate, retreating, coins held) are stable from match to match, so 12 matches do measure them
  to about ± 2 points in Skirmish. Shares of knock-outs and anything counted once a match (level gap, coins at the end) are
  not: they need 30 to 50 matches for ± 3 points or ± 10%.
- Draws are rare (0 to 4% of matches in every file read), so the win/loss form is enough; count a draw as half.

### Gaps
- No published page could be opened to cite the formulas (hosts blocked, see the top). The optimiser researcher's notes
  hold local copies of chess-testing documentation that cover SPRT and the pentanomial model.
- ρ for the Rift, King of the hill and Duel could not be measured (too few Rift pairs; the hill and duel helpers printed
  totals only). Per-match spread of the metrics was measured for Skirmish only; a Rift match costs 30 s.
- In the three changed-nerve runs blue won 12, 10 and 11 of 14, against 7 of 14 unchanged. No consistent story about
  nerve fits (more nerve "lost" on red and "won" on blue), and by reading the code the only effect of the change is the
  nerve product at game.js line 2101, so I take it as noise plus line-ups that lean to blue; I could not run more matches
  to settle it. It is exactly the question a side-swapped run of a few hundred matches would answer in minutes.
- The SPRT expected lengths use Wald's approximation, not simulation.

## How strong are the published comparisons in DESIGN.md "What was measured"?

### Takeaway
The large effects are solid: knock-outs a match and under towers, the Duel trade, the rejected hill rule, Normal and Hard
against Easy, Survival Ultimates on Hard. Within noise: battle items (47% of 200), upgrade picks (52% of 60), Hard against
Normal (46 of 80), and every knock-out share that moved by less than about 8 points ("caught alone" 21% against 18%, 25%
to 18%, 15% to 11%).

### Cited Findings
- Battle items "47% of 200" is 50 + 44 wins for the new rules (3 draws). — read from
  `/tmp/claude-0/s/211508069339/scratchpad/p3a/ab2_items100.txt` and
  `/tmp/claude-0/s/211508069339/scratchpad/p3a/ab2_items100_swap.txt`
- An earlier battle-item run of 200 gave 45.5% (51 + 40). — read from
  `/tmp/claude-0/s/211508069339/scratchpad/p3a/ab_items100.txt` and
  `/tmp/claude-0/s/211508069339/scratchpad/p3a/ab_items100_swap.txt`
- "Two identical teams split 48% to 52%" is blue 50 + 46 wins and red 49 + 54 of 200. — read from the two `base100` files
  named in the previous section
- Upgrade picks "52% of 60" is 13 + 18 wins. — read from `/tmp/claude-0/s/211508069339/scratchpad/p3a/ab_pick.txt` and
  `/tmp/claude-0/s/211508069339/scratchpad/p3a/ab_pick_swap.txt`
- King of the hill "59% of 200" is 68 of 100 with the line-ups as drawn and 50 of 100 with them swapped; time on the ring
  57% against 36%, and 50% against 42%. — read from `/tmp/claude-0/s/211508069339/scratchpad/p5a/abL7.txt` and
  `/tmp/claude-0/s/211508069339/scratchpad/p5a/abL7s.txt`
- Hill controls: under identical rules blue won 61 + 43 of 200 with the old rules and 60 + 44 of 200 with the new, 52% both
  times. — read from the two `side_old` files named above, `/tmp/claude-0/s/211508069339/scratchpad/p5a/hill_final.txt`
  and `/tmp/claude-0/s/211508069339/scratchpad/p5a/side_new_swap.txt`
- "4 wins in 40" is 3 of 20 and 1 of 20. — read from `/tmp/claude-0/s/211508069339/scratchpad/p5a/ab_hill.txt` and
  `/tmp/claude-0/s/211508069339/scratchpad/p5a/ab_hill_swap.txt`
- Duel "31% of 400" is 66 + 58 wins, 129 + 130 losses, 5 + 12 draws. — read from
  `/tmp/claude-0/s/211508069339/scratchpad/p5a/duel_ab.txt` and
  `/tmp/claude-0/s/211508069339/scratchpad/p5a/duel_ab_swap.txt`
- Hard against Normal "46 of 80" is 28 of 40 with Hard on blue and 18 of 40 with Hard on red; in the 40 pairs Hard won
  both matches 11 times, one of them 24 times and neither 5 times. Normal against Easy is 108 + 108 (and a draw) of 240,
  Hard against Easy 116 + 107 of 240. — read from the six `p7` files named in the previous section, pair counts by `pairs.py`
- Rift "caught alone" in 10-match blocks on Normal across v59, v60 and single-rule ablations of v60: 38 of 208 (18%),
  51 of 226 (23%), 39 of 200 (20%), 32 of 182 (18%), 34 of 216 (16%), 32 of 181 (18%), 48 of 183 (26%), 37 of 206 (18%):
  mean 19.5%, standard deviation 3.4 points. — read from `/tmp/claude-0/s/211508069339/scratchpad/p4b/a_v59.txt`,
  `/tmp/claude-0/s/211508069339/scratchpad/p4b/a_v60.txt`, `/tmp/claude-0/s/211508069339/scratchpad/p4b/a_v60b.txt`,
  `/tmp/claude-0/s/211508069339/scratchpad/p4b/abl_noDown2_normal_0.txt`,
  `/tmp/claude-0/s/211508069339/scratchpad/p4b/abl_noDown2_normal_10.txt`,
  `/tmp/claude-0/s/211508069339/scratchpad/p4b/abl_onlyDropRule_normal_0.txt`,
  `/tmp/claude-0/s/211508069339/scratchpad/p4b/abl_noShop_normal_10.txt` and
  `/tmp/claude-0/s/211508069339/scratchpad/p4b/b_v60.txt`
- The winner's share of knock-outs in the 10 published Rift matches: mean 78%, standard deviation between matches 17
  points (50% to 100%). — computed by hand from the per-match lines of
  `/tmp/claude-0/s/211508069339/scratchpad/final/rift_normal.txt`
- "Before v57 the figures were about 80%, 60% and 85%" carries no sample size in the old text. — read from
  `/tmp/claude-0/s/211508069339/scratchpad/cpu_section_old.md` (line 96)
- Match-to-match spread of the Skirmish metrics: the table in the previous section (measured here).

| Published claim | Data | 95% interval (Wilson unless said) | Verdict (inference) |
|---|---|---|---|
| New battle-item rules "don't show in the win rate": 47% of 200 | 94 of 200; control (blue, identical rules) 48.2% | 40 to 54 | No effect detected; an effect of up to about 7 points either way is not excluded. The earlier run (45.5%, 39 to 52) leans slightly negative. This is not evidence that the new rules are as strong as the old. |
| New upgrade picks: 52% of 60 | 31 of 60 | 39 to 64 | Noise. Sixty matches cannot show anything under about 13 points. |
| Hill, holding the ring down to 28%: 59% of 200 | 118 of 200; control 52% (45 to 59) | 52 to 66 | Likely real (2.5 standard errors above 50%), but the gain over the blue-side control is about 7 points with an interval of roughly 0 to 15. The time on the ring, higher in both halves, is the stronger evidence. |
| Hill, every fight and staying to 15%: 4 wins in 40 | 4 of 40 | 4 to 23 | Solid: it loses. |
| Duel: 31% of 400 won, 4% drawn | 124 of 400, 17 draws | 27 to 36 | Solid. |
| Normal beats Easy 90% (216 of 240) | 216.5 of 240 | 86 to 93 | Solid. |
| Hard beats Easy 93% (223 of 240) | 223 of 240 | 89 to 96 | Solid. |
| Hard beats Normal 58% (46 of 80) | 70% as blue, 45% as red | 47 to 68; paired 48 to 67 | Within noise of 50% (p about 0.13 to 0.18). Neither "Hard is stronger than Normal in CPU matches" nor "the gap stayed near 60%" is established. About 380 matches (280 paired) give ± 5. |
| "None of the three moved by more than ten points" since v56 | before: "about 80, 60, 85", n not recorded | — | Cannot be checked. 80 to 90 and 85 to 93 are real moves if the before samples were a few hundred matches, and not shown if they were 40. |
| Rift knock-outs a match 54.2 → 18.1; under a tower 32% → 6% | 6 and 10 matches; about 104 of 325 against 11 of 181 | — | Solid (a 26-point drop against a noise of about 4). |
| Rift caught alone 25% → 18% | about 81 of 325 against 33 of 181 | 21 to 30 against 13 to 25, before allowing for clustering | Suggestive only (1.6 to 1.9 standard errors). |
| "No plan while two down": 21% against 18% | 10-match blocks of 180 to 220 knock-outs | each about ± 6.5 | Within noise: blocks under nearly the same rules ranged from 16% to 26%. Taking the rule out may be right, but this number does not show it. |
| Caught alone "19% before the v60 rules, 18% after, in 30 matches" | about 600 knock-outs each | each about ± 4 | Fair as "no change larger than about 5 points". |
| Skirmish caught alone 15% → 11% (12 matches each) | SD 8.7 points a match | each ± 5 | Within noise. |
| Skirmish under a tower 13% → 7% | SD 5.9 points a match | each ± 3.3 | Borderline (about 2 standard errors of the difference, taking the v56 spread as somewhat larger than the v62 one I measured). |
| Skirmish knock-outs a match 24.6 → 16.9 | SD 6.0 a match | each ± 3.4 | Solid (about 3 standard errors). |
| Skirmish unused Ultimate 19% → 18%, coins held 215 → 220 | SD 3.3 points and 16 coins a match | ± 1.9 points, ± 9 coins | Sound as "no change": 12 matches measure these well. |
| Skirmish coins unspent 378 → 361, level gap 1.5 → 1.2 | SD 117 coins and 1.0 level a match | ± 66 coins, ± 0.6 level | Noise. |
| Skirmish team heals wasted 6 of 10 → 0 of 6 | | one-sided p about 0.03 | Probably real, on few events. |
| Rift one-sidedness: winner's share 58% → 78%, levels 0.5 → 2.1 | 6 and 10 matches; SD 17 points a match at v62 | 78 ± 11 | Probably real (a 20-point move, about 2.5 standard errors). "2 of 10 short matches against 0 of 6" alone shows nothing. |
| Hill on the ring 48% → 51% (6 and 12 matches); Duel retreating 37% → 4% | | not computable (no per-match values) | The Duel change is far beyond any noise. The 3-point hill move is unproven; the 200-match A/B (53% against 40%) is the evidence that counts. |
| Survival, Ultimates on the two bosses: Hard 14 of 16 against 2 of 16; Normal 16 of 16 against 12 of 16 | | | Hard: solid. Normal: borderline (one-sided p about 0.05). |

### Inferences
- A share of knock-outs is not a sample of independent events: knock-outs come in fights and matches go one way. For
  "18% of about 180 knock-outs in 10 matches" the plain binomial interval is ± 5.6 points (Wilson 13 to 24). Allowing for
  clustering (variance about 1.4 times binomial, measured in Skirmish, and consistent with the 3.4-point spread between
  Rift blocks against a binomial 2.9) it is about ± 6.5. To get such a share to ± 3 points on the Rift takes about 50
  matches (25 minutes on one core); to compare two versions to ± 3 points, about 100 matches each.
- The A/B runs put the new rules on blue in every match and swapped only the line-ups, so the side is confounded with the
  version, and the "identical teams" runs were the control. That works, but it doubles the cost and adds the control's own
  ± 7 points. Swapping the versions between the sides removes the need for a control.
- The matches were spent backwards: 240 each on the two difficulty pairs whose answer is clear at 60 (90% ± 8) and 80 on
  the one that is close and needs about 400.
- Most decisions do not rest on the weak numbers: battle items and upgrade picks were justified as sounder choices, not by
  win rate, and the rejected hill rule and the Duel trade are clear. The two statements I would not rely on are "Hard beats
  Normal 58%" as a measured gap and "no plan while two down made it worse".

### Gaps
- Per-match values of the Rift metrics were not measured (budget), so the Rift rows use reconstructed counts (share times
  total) and the clustering allowance from Skirmish and from block-to-block spread across slightly different rule variants.
- I did not find per-match data for the v56 column (only totals in `/tmp/claude-0/s/211508069339/scratchpad/v56/`).

## How were A/B comparisons made so far, and what are the weaknesses?

### Takeaway
Each comparison was a throwaway script that reads `js/game.js` as text, replaces exact strings so that team 0 (blue)
plays the new rule and team 1 the old, and plays 20 to 200 fixed-seed matches, then again with the line-ups swapped. It
isolates one rule well. It is also fragile, kept only in /tmp, always puts the new rule on blue, prints no interval and
has no stopping rule.

### Cited Findings
- The battle-item script takes the old `cpuItem` source from a patch list, renames it `cpuItemOld` and string-replaces the
  heads of `cpuBi` and `cpuItem` with `if (u.team === 1) return …Old(…)`; a replacement whose anchor does not occur exactly
  once throws. Line-ups come from the same generator as `tools/sim.js` (`s0 = 7`, match seed `1000 + n`); `SWAP=1` swaps
  the line-ups, not the versions. It prints totals only. — read from
  `/tmp/claude-0/s/211508069339/scratchpad/ab_items.js`
- The hill, duel and "caught alone" scripts take patches on the command line (`@old text=>new text`) with the same
  "exactly once" guard, can load another engine file through `GAME=`, and print totals for each team with no per-match
  lines. — read from `/tmp/claude-0/s/211508069339/scratchpad/hill5.js`,
  `/tmp/claude-0/s/211508069339/scratchpad/duel5.js` and `/tmp/claude-0/s/211508069339/scratchpad/alone4.js`
- One ablation is one call of a four-line shell script that writes one result file. — read from
  `/tmp/claude-0/s/211508069339/scratchpad/abl4.sh`
- The release patches themselves are lists of `{ a: old text, b: new text }`, applied in reverse to get old behaviour
  back. — read from `/tmp/claude-0/s/211508069339/scratchpad/p5.js` and
  `/tmp/claude-0/s/211508069339/scratchpad/p6m.js`
- Whole versions (v56 against v62) were compared by running each version's own `sim.js --metrics` on the same seeds and
  setting the totals side by side; old engine files are kept as whole files. — read from the folder
  `/tmp/claude-0/s/211508069339/scratchpad/v56/`, `/tmp/claude-0/s/211508069339/scratchpad/game_v56.js`,
  `/tmp/claude-0/s/211508069339/scratchpad/game_v59.js` and DESIGN.md "What was measured"
- Sample sizes ran from 20 to 400 with no stated rule, and the same 100 to 200 line-ups (seeds 1000 to 1199) served every
  experiment. — read from the result files cited in the previous section

### Inferences
- Weaknesses, by how much they cost:
  1. No interval and no stopping rule, so 60-match and 400-match results read alike in the text.
  2. The new version is always blue; a separate identical-rules run is needed to control for the side.
  3. String patches break whenever the anchored line is edited. The "old" side is an old function pasted back and running
     on today's helpers (`fightPow`, `route`, `estDmg`): right for switching one rule off, wrong for "is v62 stronger than
     v56".
  4. A test on `u.team` splits only rules evaluated per Pokémon. Rules decided per team or per match (`hillCalls`,
     `teamCalls`, `cpuBi` at the start) and anything read from a shared constant need a new patch each time.
  5. Both teams draw from one random stream, so a patch on one team changes the other team's numbers too. Unavoidable;
     it means matches are paired by line-up only.
  6. Nothing is kept in the repository, so no published number can be reproduced once /tmp is cleared.
  7. Line-ups are drawn uniformly from all base Pokémon and branches, not through the game's draft (`draftPicks`), and
     are the same few hundred every time, so rules tuned against them can fit those line-ups.
  8. One process, one core.
- A clean permanent version is outlined under "What should be built first".

### Gaps
- I read the seven helpers named in the task, not every script of the p1 to p4 series.

## Can two versions of the engine play each other, and which design fits tuning?

### Takeaway
Not in one match: one engine instance steps the whole match and its CPU code reads that version's own state. What fits
tuning is what the engine already does for difficulty: tables looked up per team through `S`. The difficulty values can
already be overridden per team from outside with no engine change (measured); the other constants need a small refactor
that leaves saves and the golden master untouched when no override is given.

### Cited Findings
- `newMatch(opts)` sets `S.dif = [DIFF[opts.diff], DIFF[opts.diffRed] or the same]`, and each CPU gets
  `u.ai.D = S.dif[team]` when it is made (its `scoreAt` is derived from `D.scoreAt` at that moment). Later reads go through
  `u.ai.D` or `S.dif[team]`: think interval, aim error, nerve, Ultimate chance, dodge, damage, respawn, battle item,
  counter items. — read from `/home/user/PokeRift/js/game.js` lines 267, 378, 404 to 409, 542, 790, 1011, 1133, 2035,
  2071, 2101, 2274, 2374
- Three places compare the table by identity rather than read a field: the Survival horde's strength
  (`S.dif[1] === DIFF.easy / DIFF.hard`, line 1535), `planNoise` (line 1860) and `bestPlan` (line 1973), both for Easy. —
  read from the same file
- `PERS` is read through `persOf(S, team)` by the name in `S.pers[team]`, which `opts.pers` can set; a second table,
  `PERS_BEHIND`, is derived from it once at load. `CALL` (39 reads), `HILLCPU` (`hold`, `back`, `first`), `SHY` (`pad`,
  `cost`) and `TGT_CLS` are module constants, the same for both teams. — read from the same file, lines 1348, 1603, 1832
  to 1858, 2056, 2079 to 2183
- Most thresholds are literals in the code: the CPU code holds roughly 970 numeric literals (491 from `aiInput` to the
  end of the CPU code, 348 in the team layer, 134 around `cpuItem`), counting indexes and tick counts as well as real
  thresholds. — measured here: a `grep -o` count of numeric tokens over game.js lines 2057 to 2440, 1832 to 2056 and 760
  to 830
- Putting team 1 on a copy of its difficulty table after `newMatch` (`S.dif[1] = copy`, and `m.ai.D = copy` for its
  Pokémon) reproduces the recorded golden-master hash exactly when the values are the same, and changes the match when
  `engage` is changed. — measured here: `facts.js` check 4
- Top-level functions of game.js are properties of the context's global object: wrapping `aiInput` from outside
  intercepted 28,798 calls a team in a 4-minute 2 v 2 and left the match identical. Top-level `const` tables are not on
  the global object, but are reachable by name (`G.get('CALL')`) and not frozen; two contexts do not share them. —
  measured here: `facts.js` checks 5 and 7
- An overridden table kept as plain data in `S` survives a save: the match saved at minute 1 and restored in a fresh
  context ends with the same hash as the unsaved one. Its snapshot is 20,053 bytes against 17,038, because a copy is
  written by value where the built-in table is written as a pointer into `DIFF`. — measured here: `facts.js` check 6;
  the pointer mechanism read from `snapRoots` and `snapshot` in game.js lines 2440 to 2477
- The golden master hashes each tick's events and the final state of 14 Skirmish matches (1 v 1 to 3 v 3, 4 or 6
  minutes). It does not hash the snapshot and has no Rift or mode case, though its digest function passes a `map` through
  when a case has one. — read from `/home/user/PokeRift/tests/golden/digest.js` and
  `/home/user/PokeRift/tests/golden/skirmish.json`
- The save test replays six modes after a save and asserts that `S.diff` is the difficulty table itself after a restore. —
  read from `/home/user/PokeRift/tests/save.test.js`
- A change to the game's files needs `node tools/stamp.js` before the commit, and the golden master is recorded again
  only when a change to Skirmish is meant. — read from `/home/user/PokeRift/README.md` lines 74 and 113

### Inferences
- Why not two engines in one match: `step(S)` calls `aiInput(S, u)` for every CPU inside one context, and an old version's
  `aiInput0` expects its own `u.ai` and `S` fields and its own helpers. Carrying an old `aiInput` along as a second policy
  means a renamed copy of several hundred long lines plus every helper it calls, for each old version.
- The options, judged for this repository:
  1. **Per-team parameter tables: the fit for tuning.** Name the 30 to 40 constants worth tuning in one table (the
     `DIFF` fields, `HILLCPU`, `SHY`, the `CALL` thresholds and boss weights, the going-home and fight thresholds that are
     literals today) and read them through one accessor, for example `const T = S.tune ? S.tune[u.team] : TUNE`. `newMatch`
     sets `S.tune` only when `opts.tune` (two objects, each merged over the defaults) is given.
  2. **A per-team rule switch, for changes that are not a number.** The new rule gets a 0/1 entry in the same table and
     the code keeps both branches until the comparison is decided; then the flag and the losing branch are deleted. This
     is the permanent form of the `u.team === 1` patches.
  3. **A-against-A beside B-against-B, for whole versions.** Each engine file in its own context, `--metrics` totals on the
     same line-ups, as the v56 → v62 table did. It shows how play changed, never which is stronger, and costs twice the
     matches for the same precision.
- Why option 1 leaves saves and the golden master alone when no override is given: `S.tune` is then absent, so `S`, the
  snapshot's bytes and `SNAP_V` are as today; the values and the order of the arithmetic are unchanged, so every hash is
  unchanged, and the golden master is the proof that the refactor is neutral. With an override, `S.tune` is plain data,
  which `snapshot` already handles (check 6), so the owner's rule "new CPU state is plain data in `S`" holds.
- What the refactor must watch: (a) the three identity checks on `DIFF.easy` and `DIFF.hard` should become fields, or an
  overridden Easy team silently gets plan noise and trades; (b) `PERS_BEHIND` is derived at load, so a per-team
  personality override needs it derived per match; (c) the golden master covers Skirmish only, so before touching `CALL`,
  `PERS` or `HILLCPU`, record temporary hashes of a few Rift, hill, duel and survival seeds with the same digest function
  and compare afterwards; (d) the commit needs a stamp even though play is unchanged.
- With no engine change at all, a harness can already give each team its own difficulty values (check 4), force each
  team's personality (`opts.pers`), and swap a whole top-level function per team by wrapping it from outside (check 5),
  which replaces string patching for function-sized changes. That is enough for a first version.

### Gaps
- The "30 to 40 constants worth tuning" is my estimate from DESIGN.md and the tables; nobody has gone through the
  roughly 970 literals to say which are real thresholds.
- Whether reading constants through a table slows `aiInput0` measurably was not measured (a property read per use; I
  expect no visible cost).

## Opponent pool: how can older CPUs serve as opponents, and what is the cheapest guard against overfitting to self-play?

### Takeaway
Old engine files cannot sit on one side of a match, but old or deliberately different parameter sets can, once the
constants are in a per-team table. The cheapest guard is a small fixed pool of such sets plus line-ups and seeds that the
tuner never sees.

### Cited Findings
- Old versions exist as whole files (206 kB for v56, 231 kB for v59), and the helpers load one through `GAME=`. — read
  from `/tmp/claude-0/s/211508069339/scratchpad/game_v56.js`, `/tmp/claude-0/s/211508069339/scratchpad/game_v59.js` and
  `/tmp/claude-0/s/211508069339/scratchpad/hill5.js`
- The four personalities and the three difficulties are already alternative parameter sets inside one engine, selectable
  per team (`opts.pers`, `diff` and `diffRed`). — read from `/home/user/PokeRift/js/game.js` (`newMatch`, `PERS`, `DIFF`)
- `tests/cpu.test.js` (611 lines) stages one moment, lets one CPU think once and reads its input. — read from the brief
  (`00_brief.md`) and the repository listing

### Inferences
- A pool that costs almost nothing to keep: a JSON file of named parameter sets, holding the shipped defaults of each
  release from now on (one entry added per release), each personality forced, the three difficulties, and three or four
  deliberately odd styles (high nerve, low nerve, early scorer, goes home late). A candidate is scored against all of
  them, not only against the current defaults. Old behaviour that was a rule and not a number is available only while its
  switch is still in the code.
- Other cheap guards, by value for effort: (1) hold out line-ups and seeds (tune on one range, confirm once on another,
  and draw Rift teams through `draftPicks` as the game does); (2) confirm on every mode, because a constant tuned on
  Skirmish also acts on the Rift, the hill and in duels; (3) keep the scripted moments of `tests/cpu.test.js` and the
  behaviour metrics as constraints, so a set that wins through a quirk of the other CPU is rejected (the Duel walk-home
  result is the known example of a "stronger" behaviour nobody wants); (4) a few minutes of human play before release,
  since CPU-only matches do not exercise dodging a player's moves or pings.
- Old engine files stay useful for option 3 of the previous section and as a regression reference, not as opponents.

### Gaps
- How well a set tuned against the defaults carries over to other opponents is unknown until the harness exists.

## Objective: how to combine win rate with the behaviour metrics, and how to express targets?

### Takeaway
Use constraints and targets, not one weighted sum: strength must not fall, the named behaviour metrics must move towards
their aims, and difficulty gaps are targets with a band. Each term is scaled by its own noise, or the optimiser fits noise.

### Cited Findings
- `tools/sim.js --metrics` prints, summed over both teams: knock-outs a match and the shares under an enemy tower, alone
  against two or more and outnumbered by two or more; the share of time an unlocked Ultimate is ready; Ultimates used;
  team heals and how many were wasted; coins held and unspent and item tiers; time retreating, in base and on the ring;
  the winner's share of knock-outs, the level gap and the number of short matches. — read from
  `/home/user/PokeRift/tools/sim.js` lines 26 to 69
- The aims already written down: caught alone 15% or less, an unused Ultimate 15%, 300 coins unspent, 60% of the time on
  the ring; difficulty gaps measured at 90%, 58% and 93%. — read from the brief (`00_brief.md`) and DESIGN.md "Difficulty"
- Noise of each metric in Skirmish: the table under "Statistics" (measured here).

### Inferences
- A workable form: minimise J = Σ wₖ · max(0, (mₖ − aimₖ)/sₖ)² over the metrics that have an aim (caught alone, unused
  Ultimate, coins unspent, time on the ring, the winner's share of knock-outs on the Rift), subject to: win rate against
  the pool at the same difficulty not below about 47% (an SPRT of 47% against 50%, about 1,500 matches expected); no
  scripted test failing; no other metric worse than the baseline by more than two of its standard errors. sₖ is the
  metric's standard error at the planned sample, so one unit means "one standard error off".
- Which metrics can steer a tuner at 40 matches a candidate and which cannot (Skirmish figures): shares of time and coins
  held can (standard error 0.2 to 0.5 points, 2.5 coins); knock-out shares barely (1.4 points on a 10% share); win rate
  cannot on its own (8 points). So the behaviour terms are the usable signal during tuning, and win rate belongs in the
  confirmation step. This is the opposite of chess-engine tuning, where the result is the only signal.
- Difficulty targets are best written as log-odds, so that 90% and 60% are comparable: gap = ln(p/(1−p)). "Hard beats
  Normal about 60%" becomes a band, for example 55% to 65%, with the loss (ln(p̂/(1−p̂)) − ln(0.6/0.4))² outside it.
  Measuring 60% to ± 5 points needs about 370 matches (280 paired), 25 minutes on one core in Skirmish, so a difficulty
  term belongs in the confirmation step or every few iterations, not in every candidate.
- sim.js sums the metrics over both teams. An A/B needs them per team, as the hill helper printed them; otherwise a
  change on one side shows at half size.
- Shares of rare events (team heals, knock-outs under a tower at 6%) are pass or fail checks for the confirmation run,
  not steering terms.

### Gaps
- The weights wₖ are the owner's judgement; nothing in the repository fixes them.
- Noise figures for the Rift metrics are missing (see "Statistics").

## Cost: what would a tuning run cost on 4 cores or in CI?

### Takeaway
At 40 matches a candidate, a 30-parameter run of a few hundred iterations is 40,000 to 60,000 matches: half a day to a
day on 4 free cores in Skirmish, three to five days on the Rift, under an hour for duels. CI as configured (a 15-minute
limit, about 2 minutes of tests) can hold a smoke gate only.

### Cited Findings
- CI today: one job on `ubuntu-latest` with Node 22 and `timeout-minutes: 15`, on every push and pull request; it runs
  `npm test` and `node tools/stamp.js --check`. — read from `/home/user/PokeRift/.github/workflows/test.yml`
- `npm test` runs about 200 tests in about two minutes. — read from the brief (`00_brief.md`); not run by me
- Throughput per mode: the table in the first section (measured here).

### Inferences
- SPSA changes all parameters at once and needs two evaluations an iteration whatever their number; an evolution
  strategy evaluates a population each generation (about 14 by CMA-ES's default for 30 parameters). Both figures are from
  my own knowledge of the methods, not checked against a source here; the optimiser researcher's notes are the reference.

| Run (30 parameters, 40 matches a candidate; 4 free cores) | Matches | Skirmish | Hill | Duel | The Rift |
|---|---|---|---|---|---|
| SPSA, 500 iterations × 2 candidates | 40,000 | 12.5 h | 5.5 h | 20 min | 77 h |
| Evolution strategy, 14 candidates × 100 generations | 56,000 | 17.5 h | 8 h | 30 min | 108 h |
| Confirming the result to ± 3 points, paired | about 800 | 15 min | 7 min | under 1 min | 1.5 h |
| Confirming against a pool of 6 opponents × 400 | 2,400 | 45 min | 20 min | 1 min | 4.6 h |
| One A/B to ± 5 points, paired | about 280 | 5 min | 2.5 min | seconds | 32 min |
| One behaviour-metric comparison (50 matches a side) | 100 | 2 min | 1 min | seconds | 12 min |

- At 40 matches a candidate one win rate has a standard error of 8 points (95% ± 15). Both methods average over
  iterations, so the total number of matches is what counts; but an improvement of 2 or 3 points, which is what tuning a
  hand-made rule set usually yields, is far below what 40 matches show and must be confirmed with about 800 at the end.
- Cost follows game minutes, and Skirmish, hill and duel run the same `aiInput0`. The economical order is to tune fight,
  retreat and move constants on Skirmish, hill and duel (hours), confirm on the Rift (1.5 h), and tune on the Rift only
  the team layer (`CALL`, `PERS`), with about ten parameters and fewer iterations.
- On one core, as the tools run today, every figure in the table is four times as long: an A/B to ± 5 points is 20
  minutes in Skirmish and 2 hours on the Rift. That is the realistic cost of a release decision without a parallel runner.
- In CI: a fixed-seed smoke gate (say 40 paired Skirmish matches, about 3 minutes on one core) fits in the 15-minute job
  beside the tests and catches only gross regressions (± 15 points). An A/B to ± 5 points (5 to 20 minutes) needs the limit
  raised or a separate workflow started by hand. A tuning run does not belong on push: it needs a scheduled or manual
  workflow with a long limit, and the Rift runs would have to be split over several jobs.

### Gaps
- GitHub's runner size, job time limit and free allowance could not be looked up (docs.github.com is blocked in this
  session), so "what fits in CI" uses only the 15-minute limit in the workflow file. The core count of the runner
  decides whether a parallel harness helps there.
- How many iterations either method needs on this game is unknown until tried; 500 and 100 are placeholders of the
  usual order.

## What should be built first?

### Takeaway
One file, `tools/ab.js`: paired, side-swapped matches between two per-team settings in one engine, metrics per team, an
interval, a sequential stop, four worker processes and a results file. It needs no engine change to start, and it would
have turned each comparison of the last releases into one command with an honest error bar.

### Cited Findings
- Everything the first version needs is reachable from outside the engine: per-team difficulty values, per-team
  personality, wrapping top-level functions, matches that do not depend on order, 50 ms context loads. — measured here:
  `facts.js` checks 1, 3, 4, 5
- `tests/load.js` provides `load()` and a seeded `picker`; `tools/sim.js` has the metric counters. — read from
  `/home/user/PokeRift/tests/load.js` and `/home/user/PokeRift/tools/sim.js`

### Inferences
- Outline of `tools/ab.js` (plain Node, no dependencies, about 200 lines):
  1. **Inputs:** two specs A and B, each `{ diff, pers, tune: {…}, swap: a file of replacement functions }`; map, mode,
     team size, minutes; a seed range; `--jobs`.
  2. **Design:** for each seed draw the two line-ups once (uniformly, and on the Rift also through `draftPicks`), then
     play two matches: A on blue with line-up 1 against B on red with line-up 2, and B on blue with line-up 1 against A on
     red with line-up 2. The version changes sides; the line-ups and the seed stay.
  3. **Per match, one JSON line:** seed, line-ups, which version was blue, winner, score, length, and the `--metrics`
     counters kept per team, so per version.
  4. **Report:** A's score with a Wilson interval; the paired standard error from the pair scores; each metric as A
     against B with a standard error taken between matches; the SPRT log likelihood ratio.
  5. **Stopping:** `--sprt 0.5 0.55` stops at a bound; `--n` is a cap.
  6. **Parallel:** `child_process.fork` workers, each with its own context, fed seeds.
  7. **Determinism:** the harness draws nothing from the engine's `rnd()`; its own line-up generator is seeded; a result
     file is reproducible from the command line and the commit.
- Second step: the neutral refactor that adds `opts.tune` and the constants table, checked by the golden master and by
  temporary Rift and mode hashes. Third: a pool file of parameter sets and a confirm command. Only then a tuner, which is
  a loop around the same match runner.
- What it would have changed in v57 to v62, by my reading of the result files: the battle-item and upgrade-pick runs
  would have been reported as "no difference within ± 7" and "within ± 13" instead of as percentages; the Duel trade would
  have stopped after about 70 matches instead of 400; the difficulty check would have spent its matches on Hard against
  Normal; and the Rift ablations ("21% against 18%") would have shown as within noise at 10 matches, needing about 100
  matches a side (50 minutes on one core, 13 on four) to decide.

### Gaps
- Not built or tried, by instruction; the line count is an estimate.
