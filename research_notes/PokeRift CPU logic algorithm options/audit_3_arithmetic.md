# Audit 3: arithmetic, statistics and feasibility figures

Scope: every calculated number in `reports/PokeRift CPU logic algorithm options.md`, recomputed from the inputs in the report and notes 07, 10, 11, 12, 13, 14 and 15. Scripts: `/tmp/claude-0/s/211508069339/scratchpad/dr/audit3/calc1.py`, `calc2.py`, `calc3.py`. Methods: Wilson interval for proportions; n = z²p(1-p)/d² for win-rate precision; two-sample normal / Newcombe for differences; Wald approximations for the sequential test; exact binomial for the chance floor; Poisson counts for mechanism tallies. The report has no Elo figures, so there is nothing to check there. No game simulation was run.

## Verdict
1. The arithmetic is mostly sound: about 90 derived figures reproduce (intervals, sample sizes, sequential-test sizes, run times, tuning-run hours, rubric totals, ceilings and floors, lookahead frames); most stated intervals, run times and ceilings are right.
2. Worst problem: the match counts that the plan relies on to judge a step are, in several places, sized for a different question than the one the step asks (step 6 "about 90 matches" gives ±5 on one version but ±7 on the comparison, and its smallest detectable fall is about 10 points), and the 0.73 pairing saving (measured in Skirmish between equal teams only) is applied to Rift, hill and Hard-against-Normal runs without saying so.
3. One interval is wrong (hill "gain over the blue-side control", stated 0 to 15, should be about -3 to +17), and the sequential-test saving is shown against a fixed test with different error rates. Both writer-flagged items check out: note 14's "matches a side" run times imply about 100 matches in total, and the report's two "this report" figures are right for what they measure (see findings 1 and 5).

## Findings

### MUST FIX

**1. Step 6 sample size gives ±5 on one version, but the step compares two versions.**
- Where: "The recommended path", step 6, "*Matches:*": "about 45 Rift matches a version for ±5 points on the winner's share (this report: 17 points between matches in [N14], and (1.96 × 17 / 5)² ≈ 44), so about 90 matches, roughly 40 min on one core".
- Report's figure: 45 a version, 90 in all, 40 min on one core, "±5 points".
- My figure: (1.96×17/5)² = 44.4 is right for the mean of one version (half-width 4.97). The *Worked if* compares the new version against itself with the old version against itself, a difference of two means: SE = 17·√(2/45) = 3.58, half-width ±7.0, and the smallest fall it can show at 80% power (two-sided 5%) is 2.8×3.58 = 10.0 points. ±5 on the difference needs 2×44.4 = 89 a version, 178 in all: 178 × 26.4 s = 78 min on one core (82 min at 130 an hour), 20 min on four. The 17 points is itself the spread of only 10 matches (95% interval for the true spread about 11.7 to 31), so the matches needed lie between about 21 and 150 a version. The step also states no expected size of the fall, so the reader cannot tell whether 10 points is enough; the one-sidedness moved only about 16 points after allowing for the chance floor (finding 10), and all seven levers are "untested inferences".
- Proposed wording: "*Matches:* about 45 Rift matches a version put each version's winner's share within ±5 points (17 points between matches in [N14], from 10 matches, so uncertain by about a factor of two either way; this report). The difference between the new and the old version is then known only to ±7, and the smallest fall it could show with 80% power is about 10 points. ±5 on the difference takes about 90 matches a version, 180 in all, about 80 min on one core or 20 min on four. Choose the size once the owner says how far the share should fall; then the 280-match side-swapped run for the win rate."

**2. Hill "gain over the blue-side control" interval is wrong.**
- Where: "The large effects are solid; the small ones were inside the noise" table, row "Hill, holding the ring down to 28%: 59% of 200": "Likely real; gain over the blue-side control about 7 points (0 to 15)".
- Report's figure: 7 points, interval 0 to 15.
- My figure: 118 of 200 (59.0%) against the control 104 of 200 (52.0%). Difference 7.0, SE = √(.59×.41/200 + .52×.48/200) = 4.96, 95% interval 7.0 ± 9.7 = **-2.7 to +16.7** (z = 1.4). The interval for 59% alone (52.1% to 65.6%) and the 2.5 standard errors above 50% (z = 2.55) are right; the gain over the control is not distinguishable from zero. [N14] has the same "roughly 0 to 15".
- Proposed wording: "Likely above 50% (118 of 200, 52% to 66%); the gain over the blue-side control is about 7 points with an interval of about -3 to +17, so win rate alone does not show it. The higher time on the ring in both halves is the stronger evidence."

### SHOULD FIX

**3. Sequential-test saving is compared with a fixed test of different error rates.**
- Where: "The large effects..." section, last paragraph: "Telling 55% from 50% takes 783 matches fixed, or an expected 527 to 529 with a sequential test whose worst-case mean is 863." Also "Decisions that are the owner's to make", "How strict the win-rate guard is": "'not below 47%' costs an expected 1,470 or so ... up to ... 2,405 ... half an hour and about three hours on four cores".
- Report's figure: 783 fixed against 527 to 529 expected, 863 worst case (a saving of one third; a worst case above the fixed size).
- My figure: 783 is a two-sided 5% test with 80% power ((1.96×0.5+0.8416×0.4975)²/0.05² = 782.6). The sequential test has 5% error each way (one-sided 5%, 95% power); its fixed-sample equivalent is (1.645×0.5+1.645×0.4975)²/0.05² = **1,077** (the [N14] table value). Like for like: 527/1,077 = 49% of the fixed size on average, and the worst case 863/1,077 = 80%. I reproduced 527 / 529 / 863, 130 / 132 / 213, 1,471 / 1,470 / 2,405 and, for truths 31%, 10%, 59%, 68 / 35 / 226 under Wald's approximation. The 1,470 and 2,405 are for independent matches; with the 0.73 pairing factor (if it holds, finding 4) they are about 1,070 and 1,760, so on the Rift about 2.1 h and 3.4 h on four cores, not 2.8 h and 4.6 h. The Wald approximation is not labelled in the report.
- Proposed wording: "Telling 55% from 50% takes 783 matches fixed (5% two-sided, 80% power). A sequential test with 5% error each way, for which a fixed test would need 1,077, takes an expected 527 to 529 and at worst a mean of 863: about half the fixed size on average and never more than four fifths of it (Wald approximation, this report's reading of [N14])." And, in the owner's decision: "'not below 47%' costs an expected 1,470 or so independent matches (about 1,070 if paired as in Skirmish), up to a worst-case mean of 2,405; on the Rift that is the difference between half an hour and two to three hours on four cores (this report)."

**4. The pairing saving (0.73) is a Skirmish figure for equal teams, used for runs where it was not measured, and its own uncertainty is not shown.**
- Where: sample-size paragraph: "playing each line-up from both sides with the versions swapped cuts that to about 280 and 780 between equal teams, because a line-up's two results correlate 0.27 (100 pairs), and saves almost nothing between unequal teams"; weak spot 6 text: "about 380 independent or 280 paired matches"; step 2: "Hard against Normal to ±5 points, 280 paired Skirmish matches"; step 4: "one side-swapped Rift run of 280 matches, 32 min on four cores"; step 8: "280 paired King of the hill matches".
- Report's figure: 280 paired in every case.
- My figure: (a) 0.27 comes from 63 of 99 pairs in which the same line-up won both matches under identical rules (agreement 0.636, Wilson 54% to 72%), so the correlation is 0.08 to 0.45 and the paired size 212 to 354, not 280. (b) [N14] "Gaps": the correlation "for the Rift, King of the hill and Duel could not be measured"; the report's Rift and hill 280s assume the Skirmish saving; with no saving the Rift run is 384 matches, 44 min on four cores, 3.0 h on one. (c) For Hard against Normal [N14] measured 0.79 (40 pairs): 375 × 0.79 = 297 (303 at p = 50%), so "280 paired" should read about 300; the report's own sentence says unequal teams save almost nothing.
- Proposed wording: sample-size paragraph: "...cuts that to about 280 and 780 between equal teams in Skirmish (100 pairs, correlation 0.27, plausible range 0.1 to 0.45), and to about 300 for Hard against Normal (0.79 from 40 pairs); the saving was not measured on the Rift or the hill, so the Rift figures below assume it, and without it the 280-match Rift run is 384 matches, 44 min on four cores." Weak spot 6: "about 375 independent or about 300 paired matches". Step 2: "280 to 300 paired Skirmish matches".

**5. Step 4 "±2" is per version, the decision uses the difference; "100 matches a side" in note 14 (writer's two checks).**
- Where: step 4 "*Matches:*": "one side-swapped Rift run of 280 matches ... gives the win rate to ±5 and each version's lone share to about ±2 points (this report, scaling [N14]'s '100 matches a version for ±3')". Note 14: "needing about 100 matches a side (50 minutes on one core, 13 on four)".
- Checked: a side-swapped match gives each version about 9.05 knock-outs (18.1 split between the teams). 280 matches give each version 2,534 knock-outs; with variance 1.4 times binomial (N14), one version's 18% share is good to ±1.77 (±1.5 without clustering): "about ±2" is right. The comparison the step makes (new lone share below old by more than the interval) has half-width ±2.50 and a smallest detectable gap of 3.6 points at 80% power, against the expected fall of 6 to 9 points (19% to 10-13%: z of 5 to 8): the run is large enough for the step. It is not a scaling of N14's "100 matches a version": N14's 100 are separate-run matches giving 18.1 knock-outs to the version; 280 side-swapped matches equal 140 of those. The report's later remark (104 to 133 matches an arm, so 208 to 266 side-swapped) reproduces (104.4 and 132.6; 209 and 265); with the 1.4 clustering it is 292 to 371, so 280 would tell 18% from 15% with only 68% power (two-sided), as the report implies by "and more with clustering".
- Note 14's run times: 100 matches × 26.4 s = 44 min (46 min at 130 an hour) and 100/520 an hour = 11.5 min, so "50 minutes on one core, 13 on four" are the times of about **100 matches in total**; 200 would be 92 and 23 min. The writer is right. Moreover 100 side-swapped matches give each version's lone share only ±3.0 and the difference ±4.2; ±3 on the difference needs about 200 side-swapped matches (92 min on one core, 23 on four). The report does not copy the 50 and 13 minutes, so only wording is affected.
- Proposed wording for step 4: "...gives the win rate to ±5 and each version's lone share to about ±2 points, the difference between the versions to about ±2.5 (this report: 280 matches give each version about 2,500 knock-outs; variance 1.4 times binomial, [N14])." And in the sample-size paragraph: "about 100 matches a version, 200 in all, to compare two versions to ±3 points".

**6. Step 4 "10 to 20 matches a rule" for mechanism counts is not derived and holds only for large cuts.**
- Where: step 4: "mechanism counts need about 10 to 20 Rift matches a rule (this report, from the counts in 8 matches in [N11])".
- Report's figure: 10 to 20 matches.
- My figure: per match in [N11]'s 8 matches: dangerous pad jumps 4.75; lone knock-outs sent by a call 7/8 = 0.875; all lone knock-outs 3.0; lone knock-outs not yet retreating at 5 s 15/8 = 1.9. Poisson comparison of old and new, N matches a version, 80% power, 5% two-sided: pad jumps: a halving shows at 10 (cut of 50%), a 37% cut at 20; call-sent lone knock-outs: at 10 only a 96% cut, at 20 a 75% cut, at 50 a 52% cut; not-yet-retreating: 73% cut at 10, 55% at 20. Counts clustered in matches would need more.
- Proposed wording: "mechanism counts need about 10 Rift matches a version for the pad jumps (a halving shows), but 20 or more for lone knock-outs sent by a call, and then only if the rule removes about three quarters of them (this report, Poisson counts from the 8 matches in [N11])."

**7. Step 7: what 280 paired matches can show for one-field variants is not stated, and 840 is a ceiling.**
- Where: step 7 "*Matches:*": "280 paired Skirmish matches a pair, 840 for the three ... the same 280 for each one-field variant, not the 40 that [N13] suggests, which give ±15 points ([N14])".
- My figure: 280 paired matches give ±5.0 on one win rate near 50% (±5.9 unpaired). A field's effect is the difference between two win rates: against a separate baseline run it is ±7.1 and the smallest effect shown with 80% power is 10 points (7.1 points if the variant plays the base directly). The step expects the 90%, 60% and 93% gaps to be carried by about six fields, so single-field effects of a few points will read as "carries nothing". 840 assumes ±5 for each pair at its own win rate; at the current 90% and 93% the ±5 sizes are 138 and 100 independent (0.98 and 0.93 pairing factors), at about 58% 300, so about 540 for the three. Hard matches cost more (finding 15).
- Proposed wording: "*Matches:* about 300 paired Skirmish matches for Hard against Normal, about 140 and 100 for the two pairs with Easy at today's 90% and 93% (about 540 in all, more if the owner's bands are nearer 50%); each one-field variant needs the same size to show a field that carries 7 points or more of win rate (10 if compared with a separate baseline run); a field that carries less will not show."

**8. Step 1: ±2 for King of the hill shares of time has no hill spread behind it.**
- Where: step 1 "*Matches:*": "12 Skirmish and 12 King of the hill matches give the shares of time to about ±2 ([N14])".
- My figure: [N14] measured a between-match spread only for Skirmish (unused Ultimate share SD 3.3 points, ±1.9 at 12 matches) and says hill spread was not measured. [N12] gives ring time per match as 41% to 57% over the 12 hill matches; the expected range of 12 normal values is 3.26 SD, so SD about 4.9 and ±2.8 for 12 matches (±3.9 between two runs of 12).
- Proposed wording: "12 Skirmish matches give shares of time to about ±2 points (measured, [N14]); 12 King of the hill matches to about ±3 (this report, from the 41% to 57% range of ring time in [N12]; [N14] has no hill spread)."

**9. Step 8: whether 100 Rift matches can resolve a 0.1-tier move is not computed, and only some matches reach minute 10.**
- Where: step 8: "*Worked if:* item tiers at minute 10 move from 0.2 behind instant shopping toward 0.1 ... *Matches:* 100 Rift matches for the coin measures, 12 min on four cores".
- My figure: 0.2 = 5.65 - 5.45 on n = 20 Pokémon, which is 2 of the 5 traced matches (40%); minute 5 has gap 0.10 on n = 50. No note gives a spread for the tier gap, so the resolving power is unknown. Coins unspent can be resolved: per-match values 418, 443, 582, 514, 544 give SD 69 (5 matches); 100 matches a version resolve about 27 coins at 80% power against a ceiling of about 100.
- Proposed wording: "*Matches:* 100 Rift matches a version resolve coins unspent to about 30 (spread between matches about 70, from 5 matches in [N12]); the minute-10 tier gap is reported, but its spread was not measured and only about 40% of Rift matches reach minute 10."

**10. Winner's share of knock-outs has a chance floor that rises as knock-outs fall; 58% to 78% overstates the change.**
- Where: the table row "Rift one-sidedness: winner's share 58% to 78% | 6 and 10 matches; 17 points between matches | 78 ± 11 | Probably real (about 2.5 standard errors)"; weak spot 5 row.
- My figure: the "winner" is the side with more knock-outs, so its share is at least 50% by construction. If knock-outs fell evenly to either side (a lower bound; real matches snowball), the expected share is 55.4% at 54 knock-outs a match and 59.3% at 18 (exact binomial). So even teams would show about 4 points more now than before the rework; the excess over chance went from about 3 to about 19 points, a change of 16, not 20. With 17 points spread in both samples (the v56 spread is not in the notes) the difference is 20/8.8 = 2.3 standard errors, not 2.5. The effect is still real; step 6 should also know that the share cannot fall below about 59% at today's knock-out count.
- Proposed wording: "Probably real (about 2.3 standard errors if the v56 spread equals v62's). About 4 of the 20 points are what even teams would show at 18 knock-outs a match instead of 54 (about 59% against 55% if knock-outs fell evenly; this report)."

**11. Tuning-run cost: the iteration counts behind 40,000 and 56,000 are placeholders and not stated.**
- Where: ranking table row 1: "A 30-parameter tuning run is 40,000 to 56,000 matches: 12.5 to 17.5 h in Skirmish, 77 to 108 h on the Rift (inference from measured throughput, [N14])".
- My figure: the hours follow from the matches (40,000/3,200 = 12.5; 56,000/3,200 = 17.5; 40,000/520 = 76.9; 56,000/520 = 107.7). The matches are 500 SPSA iterations × 2 candidates × 40 matches and 14 candidates × 100 generations × 40 matches; [N14] calls 500 and 100 "placeholders of the usual order", and 30 parameters and 40 matches a candidate are choices. These cannot be read as a measured cost.
- Proposed wording: "Assuming 30 parameters, 40 matches a candidate and placeholder budgets (500 SPSA iterations of two candidates, or 100 generations of 14), a tuning run is 40,000 to 56,000 matches ... (cost scales in proportion to the budget; four free cores)."

**12. Step 9: the sensitivity sweep resolves only about 10-point effects, which the report omits.**
- Where: step 9: "a sensitivity sweep of about 40 constants, 16,000 Skirmish matches or 5 to 7 h on four cores (inference, [N07])".
- My figure: 40 × 2 settings × 200 matches = 16,000 (5.0 h at [N14]'s 3,200 an hour; [N07]'s 5 to 7 h uses its slower throughput). Two settings of 200 matches differ by ±9.8 points of win rate (80% power for 14 points) ([N07]: "resolve effects of roughly 10 points"), while [N14] expects tuning gains of 2 to 3 points. A win-rate ranking of the 40 constants would be mostly noise.
- Proposed wording: "...16,000 Skirmish matches (5 h on four cores; [N07] says 5 to 7), which resolve win-rate effects between the two settings of a constant of only about 10 points, so the ranking would have to rest on the behaviour measures (inference, [N07], [N14])."

**13. "47% of the refused thinks" has the wrong denominator.**
- Where: step 5 "*Evidence:*": "a threshold of 20% would pass 47% of the refused thinks on the Rift and 31% in Skirmish".
- My figure: [N12] gives 47% and 31% of the thinks refused because the enemy was "too healthy" (689 on the Rift, 26.0% of 2,654 in-reach thinks; 451 in Skirmish, 17.9% of 2,517), not of all refused thinks. As a share of all in-reach thinks the extra passes are 12.2% (Rift) and 5.5% (Skirmish), against 7.5% and 13.2% that today ask for the Ultimate.
- Proposed wording: "a threshold of 20% would pass 47% of the thinks refused because the enemy was too healthy on the Rift (689 thinks, 26% of in-reach thinks) and 31% in Skirmish (451, 18%)".

**14. "A forced retreat nets 35 to 40 points" has no interval and omits one row.**
- Where: step 4 *Evidence* "a forced retreat nets 35 to 40 points over a placebo"; weak-spot paragraph "saved 11 of 15 against 5 of 15 for a placebo".
- My figure: three snapshots ([N11]): 3 s 7/14 against 2/14 = 35.7 points (Newcombe 1 to 61); 5 s 11/15 against 5/15 = 40.0 (5 to 64; Fisher one-sided p = 0.033); 8 s 13/19 against 7/19 = 31.6 (0 to 56). Range 32 to 40, cells of 14 to 19 cases, [N11] itself calls one placebo per snapshot "a thin estimate of chance".
- Proposed wording: "a forced retreat saved 32 to 40 points more than a placebo at the three snapshots (14 to 19 cases a cell; the 95% intervals run from about 0 to 56, and from 5 to 64 at 5 s)".

**15. Skirmish run times use Normal-against-Normal cost for runs that involve Hard.**
- Where: step 2 "5 min on four cores or 20 min on one"; step 7 "about an hour on one core or 16 min on four".
- My figure: [N14] 800 an hour is Normal (4.85 s a match); Hard costs 6.00 s (24% more). A Hard-against-Normal match is about 5.4 s if cost splits by team: 280 matches 25 min on one core, 6.3 min on four; 840 mixed matches 76 min and 19 min.
- Proposed wording: "...5 to 6 min on four cores or 20 to 25 min on one (Hard matches cost a quarter more than Normal, [N14])"; step 7 "about 70 to 75 min on one core or 18 min on four".

### NOTE

**16. "1.6 to 1.9 standard errors" (Rift caught alone, 25% to 18%).** Table row "Rift caught alone 25% to 18%". 81/325 against 33/181: difference 6.7 points, SE 3.74, z = 1.79 as binomial and 1.51 with [N14]'s 1.4 clustering allowance. Proposed: "(1.5 to 1.8 standard errors)". Intervals 21% to 30% and 13% to 25% are right (20.5 to 29.9; 13.3 to 24.5).

**17. Hill patched runs 52.1, 50.5, 53.8 are inside the noise of the 51.1 baseline.** "Sixty per cent on the ring" paragraph. 12 matches a run, spread about 4.9 points, so each run is ±2.8 and two runs differ by ±3.9; only "never leaves" (65.5%) is distinguishable. "52% to 55%" is an estimate. Proposed: add "(each run of 12 matches is good to about ±3 points, so the first three cannot be told from 51.1%)".

**18. Rift ceilings rest on 5 matches.** Per-match unused-Ultimate share 33.6, 27.5, 31.7, 46.2, 34.6 (SD 7.0, mean ±6.1) and coins 418 to 582 (SD 69). The conclusion that 15% is out of reach survives (even the wasteful 24.1% is 2.9 standard errors above 15%), but "about 27%" and "about 390 to 400" carry about ±6 points and ±60 coins. Proposed: state "5 traced matches" next to the ceilings.

**19. Step-5 baselines carry no intervals.** 41/128 (32%): 24.6% to 40.5%; 42/138 (30%): 23.4% to 38.6%; 6/35 (17%): 8.1% to 32.7%; 12/63 (19%): 11.2% to 30.4% (fights and knock-outs from 5 and 6 matches, so wider with clustering). The aims (under 15%, under 5%) are far enough away for the step to work; add the intervals. Also 42/228 (18.4%, 13.9% to 24.0%) and 75/351 (21.4%, 17.4% to 26.0%) match "about a fifth".

**20. Step 5 "a Rift check of 100 matches" is not tied to a measure.** A 100-match Rift run gives a win rate only to ±9.8 (±8.4 paired), so it cannot serve the "inside ±5 points of 50% or above" guard; say it is for the Rift shares and counts, and that the Rift win-rate guard needs the 280 of step 4.

**21. A version against itself cannot test the interval as written.** Step 2 "*Worked if:* a run of a version against itself returns 50% inside its interval". If the two versions are the same code, the same seed and line-ups on the same sides (note 14's outline), the two matches of every pair are identical and the pair splits 1 to 1 with zero spread, so the check passes by construction. A useful null needs a harmless difference (note 14 shows a nerve change of 2% already changes the winner in 43% of matches). Proposed: "a run of a version against a copy differing in one harmless constant returns 50% inside its interval".

**22. Lookahead frames.** 9 s of rollout × 34 to 48 ms = 306 to 432 ms = 18.3 to 25.9 frames of 16.7 ms; the report's "0.3 to 0.4 s, 18 to 25 whole frames" is within rounding ([N10]'s own 96 to 139 ms × 3 gives 17.2 to 25.0). "Two or more whole frames" for one second (34/16.7 = 2.04) is right. The phone factor of 1.5 to 3 is labelled as the note's assumption; the report omits that [N10] also assumes 4 to 8 times for a low-end phone and a 4 to 8 ms logic budget (its own guess); the lookahead conclusion does not depend on them.

## Figures recomputed and found correct

| Figure (report) | Recomputed | Status |
|---|---|---|
| Hard beats Normal 46/80 = 57.5%, 47% to 68% | Wilson 46.6 to 67.7; paired SE from pair counts 5/24/11: 47.9 to 67.1 ("48 to 67"); variance ratio 0.79 | correct |
| Items 94/200: 40% to 54%; earlier 45.5% | Wilson 40.2 to 53.9; 38.7 to 52.4 | correct |
| Upgrade picks 31/60: 39% to 64% | 39.3 to 63.8 | correct |
| Hill 118/200 (52% to 66%); control 104/200 (45% to 59%) | 52.1 to 65.6; 45.1 to 58.8; z against 50% = 2.55 | correct (the gain interval is finding 2) |
| Hill 4/40: 4% to 23% | 4.0 to 23.1 | correct |
| Duel 124/400: 27% to 36% | 26.7 to 35.7 | correct |
| Normal beats Easy 216.5/240: 86% to 93%; Hard beats Easy 223/240: 89% to 96% | 85.8 to 93.4; 89.0 to 95.5 | correct |
| Identical rules: blue 96.5/200, 41.4% to 55.1% | 48.2%, 41.4 to 55.1 | correct |
| Rift caught alone 81/325 and 33/181: 21 to 30, 13 to 25 | 20.5 to 29.9; 13.3 to 24.5 | correct (the standard errors are finding 16) |
| Eight blocks: range 16% to 26%, mean 19.5%, SD 3.4, SE 1.2, "probably above the aim" | shares 18.3, 22.6, 19.5, 17.6, 15.7, 17.7, 26.2, 18.0; mean 19.45, SD 3.37, SE 1.19; pooled 311/1,602 = 19.4%; (19.5 - 15)/1.2 = 3.75 SE; binomial block SD 2.8 so variance ratio 1.45 | correct |
| "18% of about 180 knock-outs ... ±6.5" | ±5.61 binomial, ±6.64 with 1.4 | correct |
| Skirmish ±5 (SD 8.7), ±3.3 (5.9), ±3.4 (6.0), ±66 coins (117), ±0.6 level (1.0), ±1.9 (3.3) | ±4.92, 3.34, 3.39, 66.2, 0.57, 1.87 | correct |
| Skirmish knock-outs 24.6 to 16.9 "about 3 standard errors" | z = 3.14 | correct |
| Rift knock-outs 54.2 to 18.1; under tower 32% to 6% | 54.2×6 = 325, 18.1×10 = 181; 104/325 = 32.0%, 11/181 = 6.1%; difference 25.9, SE 3.1 | correct |
| Rift one-sidedness "78 ± 11" | 1.96×17/√10 = 10.5 | correct (the 2.5 SE is finding 10) |
| Survival 16/16 against 12/16, "p about 0.05"; 14/16 against 2/16 | Fisher one-sided 0.051; 2.4e-5 | correct |
| Sample sizes: 96, 196, 384, 1,067, 2,401; paired 70, 143, 280, 779, 1,753; ±5 at 90%: 138; 53%/55%/58%/60% from 50%: 2,178 / 783 / 304 / 194; paired about 1,600 / 570 / 220 / 140 | identical (n = z²p(1-p)/d²; two-sided 5%, 80% power; ×0.73) | correct |
| Report "about 385 for ±5, about 1,070 for ±3; 280 and 780 paired" | 384.2 / 1,067 / 280.4 / 779 | correct |
| Sequential tests: 527/529, 863; 130/132, 213; 1,471/1,470, 2,405; Duel 68, hill 35, kept 226; fixed 1,077 / 265 / 3,001 | all reproduced with Wald's formulas | correct (comparison in finding 3) |
| Duel "about 70 matches instead of 400" | 68 expected | correct |
| Skirmish/Rift/hill/duel throughput: about 800 / 130 / 1,800 / 30,000 an hour | 3,600 / (4.1 to 4.9 s) = 735 to 878; 26.4 to 31 s = 116 to 136; 1.9 to 2.1 s = 1,714 to 1,895; 0.10 to 0.16 s = 22,500 to 36,000 | correct |
| A/B ±5: 5 min Skirmish, 32 min Rift on four cores; four times on one | 280/3,200 h = 5.2 min; 280/520 h = 32.3 min; 21 and 129 min on one core (Rift "about 2 h") | correct |
| Confirmation 800 paired: 15 min Skirmish, 1.5 h Rift on four | 15.0 min; 1.54 h | correct |
| Step 1 baseline 50 Rift matches (25 min on one core) and ±3 | 22 to 26 min (26.4 to 31 s a match; 23.1 min at 130 an hour); ±2.96 | correct |
| Rift knock-out share: 50 matches for ±3; 100 a version to compare two versions to ±3 | ±2.96 single at 50 (905 knock-outs); ±2.96 difference at 100 each | correct |
| Step 5: 100 Rift matches 12 min on four | 11.5 min | correct |
| Step 7: 840 matches about an hour on one core, 16 min on four | 63 min; 15.8 min (sizes: finding 7) | correct as arithmetic |
| Step 8: 280 hill matches 2.5 min on four | 2.3 min | correct |
| Step 6: "(1.96 × 17 / 5)² ≈ 44", 90 matches about 40 min on one core | 44.4; 41.5 min | correct arithmetic (use: finding 1) |
| Step 9: 40 matches, SE 8 points; 16,000 matches | 7.9; 40×2×200 | correct (resolution: finding 12) |
| Tuning runs 40,000 to 56,000 matches: 12.5 to 17.5 h, 77 to 108 h | 12.5, 17.5, 76.9, 107.7 | correct (assumptions: finding 11) |
| Step 4: 104 to 133 matches an arm, 208 to 266 side-swapped | 104.4, 132.6; 209, 265 | correct |
| 19% reduced by a third to a half gives about 10% to 13% | 12.7 to 9.5 | correct |
| Pad jumps 38 of 939 (4.8 a match); 8 of 38 against 13 of 901 | 4.75; 21.1% (11.1 to 36.3) against 1.4% (0.8 to 2.5) | correct |
| 24 lone knock-outs by class 7 + 6 + 5 + 3 + 3; 3 + 3 + 1 = 7 | 24; 7 | correct |
| 1 knock-out to 10.5 suffered | 2.74/0.26 = 10.5 | correct |
| `fightPow` rates a three-level gap 1.46 | 1.075³ × 2.0/1.7 = 1.462 | correct |
| Rubric totals harness 81, rules 78, signals 71, utility 49, lookahead 39, learned 37, rewrite 29; weights sum 100; shifts to effect weight 45 and 10 | B 81, A 78, D 71, C 49, E 39, G 37, F 29; 45: B 75, A 68, D 68, C 41, E 39, G 38, F 27; 10: A 86, B 85, D 73, C 55, E 39, G 36, F 31 | correct (all as in [N15]) |
| Ultimate cycle: 34 s recharge, 16.6 s wait, 15% needs 6 s | 16.6/(34 + 16.6) = 32.8% (measured 33.0%); 0.15×34/0.85 = 6.0 s | correct |
| Coins: 171 + 73 + 10 = 254; 206 + 24 + 16 = 246; 500; decision part about 100 | 254; 246; 500; 500 - 397 = 103 | correct |
| Ring: 18.4 + 8.8 + 10.7 = 38; 49% off; "four times the knock-outs" | 37.9; 48.9; 47.6/11.6 = 4.1 | correct |
| Tiers 0.1 and 0.2 behind | 3.14 - 3.04, 5.65 - 5.45 | correct |
| Utility run time: 4.2 µs against a mean think of 81 µs | 5.2% of a think | correct |
| Lookahead: 34 to 48 ms a second is two or more 16.7 ms frames; 3.3 to 3.9 ms for save plus restore | 2.04 to 2.87 frames; 2.3 to 2.8 + 0.9 to 1.1 | correct |
| Hill "one core 1,800 matches an hour; four cores four times" | 4× | correct |
| Nerve reshuffle: 5 + 7 + 6 = 18 of 42 | 42.9%; red 2 of 14 binomial p = 0.013 two-sided | correct |
| Forced retreat 11/15 against 5/15 | 73.3% against 33.3% | correct (interval: finding 14) |
| Share figures from counts: 41/128 = 32%, 42/138 = 30%, 6/35 = 17%, 12/63 = 19%, 42/228, 75/351 "about a fifth", 124/400 = 31%, 28/40 = 70%, 18/40 = 45% | 32.0, 30.4, 17.1, 19.0, 18.4, 21.4, 31.0, 70.0, 45.0 | correct |
