# Audit dispositions for "PokeRift CPU logic algorithm options.md"

One row for every finding of the five audits (73 in all). "Applied" means the finding is in the revised report in substance; "applied differently" means the report fixes the problem another way, with the reason; "not applied" always has a reason. Step numbers are those of the revised report (steps 0 to 9). Where audits disagreed, the notes were checked and the decision is recorded in the row and in the list of conflicts at the end.

## Audit 1: published sources (12 findings)

| Finding | Severity | Disposition | Reason or place in the revised report |
|---|---|---|---|
| 1-1 StarCraft 93.6% to 94.1% against 84.69% to 88.02% paired two test sets | SHOULD | Applied | Ranking row 3 now says the simulator was not run on the 6,066 fights and the two figures come from different test sets |
| 1-2 "the one shipped MOBAs describe" | SHOULD | Applied | Replaced by the narrower claim that the design resembles the Heroes of the Storm pairing (summary only); no generalisation to shipped MOBAs |
| 1-3 "what shipped games converged on" | SHOULD | Applied | "What to leave alone" and the ranking say that convergence is the researcher's reading, not a finding, and that shipped games also used planners |
| 1-4 Fishtest wording (SPSA then sequential test) | SHOULD | Applied | Row 1 evidence reworded to what the page says: tunes with SPSA and advises a two-stage sequential test to confirm |
| 1-5 microRTS 13.3% average for tree search | SHOULD | Applied | Row 6 now gives the range 3.3% to 28.3% and the 84.0% against 68.6% result for the mixed agent |
| 1-6 Paragon influence-map wording | NOTE | Applied | Row 3 says Paragon scored standing spots on a stored influence grid (chapter 32) |
| 1-7 Riot behaviour tree wording | NOTE | Applied | Row 2 says the new bot logic is a behaviour tree evaluating the highest-priority actions first |
| 1-8 OpenAI Five 128,000 cores | NOTE | Applied | Kept, labelled "2018 system" and summary only (row 5) |
| 1-9 Killzone 3 quote | NOTE | Applied | Quote now carries both halves ("relatively easy to express" but "deciding between strategies is harder") in row 7 |
| 1-10 78% as "the published figure" | NOTE | Applied | The 78% is described as the record over 10 matches against 70.4% over 5 traced matches, in the Ultimates paragraph; the separate "Where the notes disagree" section was removed and its content folded in |
| 1-11 "No practitioner report ... found" | NOTE | Applied | Kept as a statement about what was searched (note 15), not about the world |
| 1-12 Empire: Total War label | NOTE | Applied | Label changed to "third-party" opened page, with its wording |

## Audit 2: code facts and measured numbers (8 findings)

| Finding | Severity | Disposition | Reason or place in the revised report |
|---|---|---|---|
| 2-1 "Playing safe when behind" flag is not tied to difficulty; it already applies to Easy | MUST | Applied | Decision 4 states the code fact (flag applies to Easy; only DESIGN.md says Normal and Hard) so the owner decides on the true premise |
| 2-2 Step 3 lists three identity tests, there are four (line 1937 missing) | SHOULD | Applied | Step 3 lists lines 1535, 1860, 1937, 1973 |
| 2-3 "Every trigger is a health threshold" overlooks the outnumbered branch | SHOULD | Applied | Reworded in the lone-knock-out paragraph to include the outnumbered branch |
| 2-4 One knock-out for 10.5 suffered stated without its sample | SHOULD | Applied | Quoted as 0.26 against 2.74 a minute over 19 team-minutes, about 5 against 52 knock-outs, three short stomps; the "one for every 10.5" form is gone |
| 2-5 "Share of time alive" wording of the Ultimate measure | NOTE | Applied | Measures renamed to the quantities actually counted (steps 1 and 5, aims table) |
| 2-6 AUC 0.785 against 0.676 and 0.717 against 0.696 | NOTE | Applied | Both pairs given, with the reconstruction caveat, in row 5 |
| 2-7 Fight estimate 1.46 for a three-level gap against about 1.9 | NOTE | Applied | Stated as "about 1.46 (code, 7.5% stat growth) where the researcher's own reckoning gives about 1.9" and as an inference |
| 2-8 Normal beats Easy 90%, Hard beats Easy 93% | NOTE | Applied | Table row gives 216.5 and 223 of 240, draw counted as half, DESIGN.md says 216, with intervals |

## Audit 3: arithmetic (22 findings)

| Finding | Severity | Disposition | Reason or place in the revised report |
|---|---|---|---|
| 3-1 Step 6 sizes a version, not the comparison | MUST | Applied | Step 6 now sizes the difference: about 90 Rift matches a version, 180 in all, to ±5; 45 a version shows only 10 |
| 3-2 Hill "gain over the blue-side control" interval wrong | MUST | Applied | Now "about 7 points, interval about -3 to +17" |
| 3-3 Sequential-test saving compared with a fixed test of different error rates | SHOULD | Applied | Sample-size paragraph compares like with like: 527 to 529 expected, 863 at worst, against 1,077 for the same error rates |
| 3-4 Pairing saving is a Skirmish figure for equal teams, uncertainty not shown | SHOULD | Applied | Correlation 0.27 with plausible range 0.1 to 0.45; 0.79 for Hard against Normal; "not measured on the Rift or hill" stated |
| 3-5 Step 4 "±2" per version, "100 matches a side" | SHOULD | Applied | Step 4 sizes the difference and gives the match count for the comparison |
| 3-6 Step 4 "10 to 20 matches a rule" for mechanism counts not derived | SHOULD | Applied | Replaced by a Poisson-based count tied to the size of the cut; the small-cut case is said to need more |
| 3-7 Step 7 one-field variants: what 280 paired matches show, 840 a ceiling | SHOULD | Applied | Step 7: about 300 matches a variant, shows 7 points or more (10 against a separate baseline); the 40 matches of note 13 give ±15 |
| 3-8 Step 1 hill ±2 has no hill spread behind it | SHOULD | Applied | Step 1 gives about ±3 for hill from the 41% to 57% range, ±2 for Skirmish |
| 3-9 Step 8: can 100 Rift matches resolve a 0.1-tier move | SHOULD | Applied | Step 8 states what its match count can and cannot show and that only some matches reach minute 10 |
| 3-10 Chance floor for the winner's share of knock-outs | SHOULD | Applied | About 59% floor stated; the available fall is "at most about 19 points" (78% to 59%) in step 6 and the table |
| 3-11 Tuning-run cost: placeholder iteration counts not stated | SHOULD | Applied | Row 5 says "40 matches a candidate and placeholder budgets" before the 40,000 to 56,000 matches |
| 3-12 Step 9: sweep resolves only about 10-point effects | SHOULD | Applied | Step 9 states that the 16,000-match sweep resolves a constant only to about 10 points of win rate, so the ranking must rest on behaviour measures; step 9 now also has a pass mark, match count and fallback |
| 3-13 "47% of the refused thinks" wrong denominator | SHOULD | Applied | Now "47% of the thinks refused as too healthy (689 thinks, 26% of in-reach thinks)" and 31% (451, 18%) in Skirmish |
| 3-14 "A forced retreat nets 35 to 40 points" no interval, omitted row | SHOULD | Applied | Now "saved 32 to 40 points more than a placebo at three snapshots (14 to 19 cases a cell, intervals from about 0 to 56)", with the caveat that only cases that ended in a knock-out were replayed, in the lone-knock-out paragraph |
| 3-15 Skirmish run times use Normal-against-Normal cost for runs with Hard | SHOULD | Applied | Cost guard +25% for Hard stated in the sample-size paragraph; run times say which cost they use |
| 3-16 "1.6 to 1.9 standard errors" for Rift caught alone | NOTE | Applied | Reworded to about 1.5 to 1.8 with the clustering allowance |
| 3-17 Hill patched runs inside the noise of the baseline | NOTE | Applied | The three runs (52.1, 50.5, 53.8 against 51.1) are called inside the noise; only "never leaves" (65.5%) is called distinct |
| 3-18 Rift ceilings rest on 5 matches | NOTE | Applied | Ceilings carry "5 matches" and the 2.9 standard errors figure for the 24.1% case |
| 3-19 Step 5 baselines carry no intervals | NOTE | Applied | Intervals given for 41 of 128 (32%, 25% to 41%), 42 of 138 (30%, 23% to 39%) and 12 of 63 (11% to 30%); 6 of 35 is quoted as a count only because 35 is too few for a percentage |
| 3-20 Step 5 "Rift check of 100 matches" not tied to a measure | NOTE | Applied | Step 5 says the Rift run is for shares and counts, not win rate (a Rift win rate from 100 matches is good to about ±10) |
| 3-21 A version against itself cannot test the interval | NOTE | Applied | Step 2 pass mark is now a version against a copy that differs in one harmless constant; identical code is said to prove nothing |
| 3-22 Lookahead frames | NOTE | Applied differently | The report gives "34 to 48 ms for one second, over two 16.7 ms frames" and drops the 9-second rollout figure rather than adding the derivation; the audit judged the old figure within rounding |

## Audit 4: fit to the owner's decisions and actionability (18 findings)

| Finding | Severity | Disposition | Reason or place in the revised report |
|---|---|---|---|
| 4-1 Old-versus-new mechanism missing | MUST | Applied | Step 3 builds the per-team rule switch (`opts.tune` kept in `S.tune`, a 0/1 entry per rule); both branches stay until the result is in (note 14), then the flag and the losing branch are deleted |
| 4-2 "Duel and Survival untouched" and "every step stays inside the fixed decisions" false as written | MUST | Applied | "Which steps reach which modes" section; the ring rule and the player's pings are named with what protects them; the blanket claim now lists what is fixed |
| 4-3 Steps 6 and 7 cannot be finished: pass mark depends on later owner answers or is not a number | MUST | Applied | Owner decisions precede the steps; steps 6 and 7 have numeric pass marks and say they do not start until decisions 2 and 3 are answered |
| 4-4 Steps break README rules without saying so | MUST | Applied | Golden master (defined at first use), staged tests, `tools/stamp.js` and DESIGN.md updates named in the steps they concern and in "How every step ends" |
| 4-5 No step says what to do if it fails | SHOULD | Applied | Every step has an "If it fails" line; "How every step ends" gives the shared guards |
| 4-6 Step 3 is the largest early step and omits what later steps need | SHOULD | Applied | Split: step 2 (A/B tool, difficulties only) and step 3 (rule switch and seams), so the tool can be used before the large step |
| 4-7 Step 5 changes unnamed documented rules; pass marks cannot be shown at the stated size | SHOULD | Applied differently | The documented rules are named in step 5; the Duel check is sized at 400 matches (decided after about 70 in a sequential test) rather than the 24 the audit suggested, because the notes' trade of 31% (27% to 36%) cannot be resolved with 24 |
| 4-8 Step 4(b) and 4(c) do not protect the player's pings | SHOULD | Applied | Step 4(b) applies to the team's own calls only and a `ping: true` plan is walked to as before; the 4(c) leash does not hold one back; a staged test with a player's ping is named in "Which steps reach which modes" |
| 4-9 "Unreachable" claims overreach; replacement targets not held to the same standard | SHOULD | Applied | Opening and aims section reworded to what was tested (fixed-path replays, no fight-seeking rule); the same standard is applied to the retreat rule and the learned component (see 5-1) |
| 4-10 First screen buries what to do first | SHOULD | Applied | The first paragraph gives the sweet spot, the first action (steps 0 to 2 change no play) and the main uncertainty |
| 4-11 Ranking gives a position but not a reason | SHOULD | Applied | "Order and reasons" gives one reason per position |
| 4-12 Step 7 does not exclude the fixed dodge chances | SHOULD | Applied | Step 7: "dodge chances and the damage cut are fixed" |
| 4-13 Step 8's hill rule near a variant that lost; pass mark untestable at the stated size | SHOULD | Applied | Step 8 names the variant that lost and gives a testable pass mark and match count |
| 4-14 The phone is not checked in any step | SHOULD | Applied | Step 0: an hour of play at each difficulty on a phone with one think timed there; also in the cost guard |
| 4-15 Decisions list: non-choices, non-neutral wording, missing choices | SHOULD | Applied differently | Table cut to seven real decisions with Blocks and Default columns; items that were not choices (code facts, steps 0 to 2) moved into the steps; one missing choice (whether a second human session gates steps 6 to 8) added |
| 4-16 Step 6 can quietly shift the comeback balance | NOTE | Applied | Guard in step 6: the half-time leader's win rate stays inside 65% to 84% |
| 4-17 Step 1 pass mark conflicts with `draftPicks` line-ups | NOTE | Applied | Step 1 keeps the old random line-up option for the check |
| 4-18 "No source of randomness" needs a sentence for step 8; saves dropped across releases | NOTE | Applied | Sentence before the steps: step 8's stagger is a function of unit id and `S.t`; saves from another release are dropped, so no migration |

## Audit 5: adversarial review (13 findings)

| Finding | Severity | Disposition | Reason or place in the revised report |
|---|---|---|---|
| 5-1 Learned component rejected on a precision test the retreat rule also fails | MUST | Applied | Section "The learned component and the arrival-time retreat meet the same bar" |
| 5-2 "Cannot be reached by better decisions at all" stronger than the replays | MUST | Applied | Opening, aims section and conclusion say what was tested (fixed-path replays, no fight-seeking rule), above all for the Rift Ultimate figure |
| 5-3 Effect estimate ignores the project's track record; reopen triggers omit the warning that applied | MUST | Applied | Opening: 19% to 10%-13% labelled an estimate beside the weak record of "one more rule" (note 15); stop rule in step 4; "new rules stop moving their measures" in the conclusion's reopen triggers |
| 5-4 Largest unknown scheduled last; CPU-only conclusions not flagged where made | SHOULD | Applied | Human-play check moved to step 0; CPU-against-CPU stated in step 7 and the opening |
| 5-5 Learned above lookahead justified by a reason that applies to both | SHOULD | Applied | Rubric departure is now stated as a judgement, with the same-bar reasoning |
| 5-6 Ranking mixes categories, no "do nothing more" baseline, path longer than evidence supports | SHOULD | Applied differently | Row 0 (do nothing more) added with step 4's stop rule as its landing point; the table was not split into "adopt" and "not adopted" and the pad check was not moved ahead of the harness, because audit 4 #1 shows a rule cannot be judged without the per-team switch of step 3, and steps 0 to 2 change no play; steps 5 to 8 are judged only on the new measures and each has a fallback |
| 5-7 "Fun and fair" half of the question is not in the ranking | SHOULD | Applied | "Fun and fairness" subsection after the ranking |
| 5-8 Untested mechanism of the one-sided Rift stated as fact | SHOULD | Applied | Opening and aims table say the one-sidedness is partly the measure and the mechanism is an inference |
| 5-9 Cheap levers from the notes not reaching the recommendations | SHOULD | Applied | Count exponent near 1.5, the graded leash and the fight-gate flicker (note 09) carried into steps 1, 4 and 9 |
| 5-10 "No measured mechanism" for utility scoring too absolute | SHOULD | Applied | Row 4 narrowed to "one and a half of the eight" and names the shop-trip and flicker uses |
| 5-11 Length, order, undefined terms for a cold reader | SHOULD | Applied differently | Cut from 8,258 to about 7,600 words (the target of 6,750 was not reached because the MUST FIX and SHOULD FIX content, pass marks, match counts and fallbacks for ten steps, and the new baseline, same-bar and fun-and-fairness text add about 900 words); "Where the notes disagree" removed with its three number-changing rows folded inline; golden master, paired and side-swapped defined at first use; the appendix was not added because the audit trail stays in git and the notes |
| 5-12 Step 6 bundles seven untested levers | NOTE | Applied | Step 6 tests the bundle first, then one lever at a time only if the bundle leaves the winner's share high; all seven labelled untested inferences |
| 5-13 Title | NOTE | Applied differently | Title is now "Keep the CPU rules, fix the yardstick": it names the CPU and states the recommendation; the longer wording the audit proposed was not used because the file name already carries the game and the topic |

## Conflicts between audits and how they were settled

- Audit 4 #6 (split step 3) against audit 5 #6 (path too long): split step 3 in two, because the tool is useful before the switch; the path stays at ten steps (0 to 9) with steps 0 to 2 changing no play.
- Audit 4 #14 (phone) against audit 5 #4 (human play last): both put at step 0, the cheapest place; the larger human gate stays an owner decision (decision 7).
- Audit 4 #7 (24-match Duel re-run) against audit 3 #4 and note 14 (the Duel trade needs about 400 or a sequential stop): note 14 followed.
- Audit 4 #9 and audit 5 #1 and #2 (same standard for the learned component and the retreat rule): one subsection, one bar.
