# Audit 4: fit to the owner's decisions and actionability

Report audited: `/home/user/PokeRift/reports/PokeRift CPU logic algorithm options.md` (175 lines). Checked against 00_brief.md, docs/DESIGN.md ("CPU Pokémon", "Difficulty", "What was measured", "Comebacks"), README.md (Tests, Releases), js/game.js and the notes (mainly N12, N13, N14).

## Verdict

1. **Fit to the owner's decisions:** no step directly breaks one of the seven listed fixed rules, and the report asks the owner about the places where it comes near one (respawn, "behind" on Easy, deliberate error). But its blanket claims ("Every step stays inside the owner's fixed decisions", "Duel and Survival are untouched") are not true of steps 5 and 6, which change code that Duel and every mode share, and several documented CPU rules are changed without being named.
2. **Actionability:** steps 1, 2 and 5 can be started as written; steps 4, 5, 6 and 8 compare "the new version against the old" but the report never says how an old and a new rule meet in one match, and steps 6 and 7 cannot be finished because their pass marks depend on owner answers that are listed after them. The README rules (golden master re-record, release stamp, staged tests, DESIGN.md) are mostly missing from the steps. No step says what to do when it fails.
3. **Worst problem:** the old-versus-new mechanism is missing (finding 1); then the false "untouched" claim (finding 2) and steps with no pass mark (finding 3).

## Findings

### MUST FIX

**1. The path never says how "the new version" plays "the old version" (steps 2, 3, 4, 5, 6, 8).**
- Where: Step 2 "Two versions play each seed twice with the sides swapped"; the "Worked if" of steps 4, 5, 6, 8 ("the win rate against the old version", "the old version against itself"); Step 3 lists the seams.
- What is wrong: one engine run cannot hold two code versions. N14 says so ("Why not two engines in one match: `step(S)` calls `aiInput(S, u)` for every CPU inside one context") and gives the design: a per-team rule switch, "the new rule gets a 0/1 entry in the same table and the code keeps both branches until the comparison is decided; then the flag and the losing branch are deleted" (N14, section "Can two versions of the engine play each other", options 1 and 2). The report keeps the table half (step 3's `opts.tune`) and drops the switch half, which is what every rule in steps 4 to 8 needs. Without it, a reader will do what the old A/B runs did (new rule on blue every time) or compare two checkouts across separate runs, which pairing cannot fix (N14: "the same seed does not make two versions' matches comparable move for move").
- Proposed wording. In step 3 add: "Add the per-team rule switch: each new rule from steps 4 to 8 is written behind a 0/1 entry in the per-team table (`opts.tune`, kept in `S.tune`, absent when nothing is overridden), both branches stay until the comparison is decided, then the flag and the losing branch are deleted in the same commit that records the result. A staged test covers each branch." In step 2 replace "Two versions" with "Two per-team settings (a difficulty table, or a rule switch from step 3) in one engine". Add to the dependency line: "Step 2's version-against-version runs need step 3's switch; until then it can only compare difficulties (`diffRed`)."

**2. "Duel and Survival are untouched" and "every step stays inside the owner's fixed decisions" are not true as written (the opening of "The recommended path"; steps 3, 4, 5, 6).**
- Where: "Duel and Survival are untouched." (line 88); "What to leave alone": "Leave Duel and Survival as decided".
- What is wrong:
  - Step 5 lowers the `est >= left * 0.3` test in `ultNow` (game.js 2347 to 2358) and changes when `fightMoves` asks it. The Duel branch (game.js 2185) calls `fightMoves`, which rolls `D.ult` and calls `ultNow` (2374), so Duel play changes. DESIGN.md records the Duel trade ("31% of 400 won") as kept knowingly, and the report calls it "decided".
  - Step 6 says itself that "the level term changes fights in every mode". DESIGN.md says the hill's fight decision is "decided as anywhere else".
  - Step 3 touches the Survival line (game.js 1535, `S.dif[1] === DIFF.easy ? 0.8 : ...`). That is a no-play-change edit, but it is still Survival code.
  - Step 4(c) is a new retreat trigger. DESIGN.md's King of the hill rule says that within 420 of the ring "a CPU goes home only below 28% of its health: the other reasons under 'Going home' don't count there". The step does not say it is Rift-only or exempt on the ring.
- Proposed wording. Replace "Duel and Survival are untouched" with: "Steps 4, 7 and 8 are limited to the Rift or the hill as named; no new retreat or call rule runs on the hill's ring or in Duel or Survival. Steps 5 and 6 change code that Duel, the hill and Skirmish share: after each, re-run Duel (24 matches, compare with 31% of 400), the hill and Survival and report the change, or gate the new test to `rift(S)`." Add to step 4(c): "Rift only; the hill ring's 28% rule is unchanged."

**3. Steps 6 and 7 cannot be finished as written: the pass mark is an owner decision that comes later, or is not a number.**
- Where: Step 7 "*Worked if:* each pair's win rate sits inside the band the owner sets"; Step 6 "move toward parity ... fall in matches of the new version against itself"; the owner's decisions "The difficulty gaps" and "One-sided Rift matches". Step 8: "points a minute rise", "item tiers ... toward 0.1".
- What is wrong:
  - No band exists until the owner answers, and the report puts the question after the steps. "Whether they are a problem to solve at all" (one-sided matches) is also open, yet step 6 is a numbered step.
  - "Toward parity", "fall", "rise" and "toward 0.1" are not pass marks.
  - Step 4's per-rule marks "toward none" (dangerous pad jumps from 4.8 a match) and "falls" are the same.
- Proposed wording:
  - Step 6 opens "Start only after the owner has answered 'One-sided Rift matches' (below)."
  - Step 7 opens "Blocked until the owner sets the three bands; if the owner does not choose, use N08's 70% to 80% for each adjacent pair as the default to propose."
  - Give every step a number: step 4 "dangerous pad jumps below 1 a match; lone share at least 4 points below the old version's, interval excluding 0"; step 6 "winner's share of knock-outs in new against new at least 8 points below old against old (the ±5 resolution of 90 matches is the limit)"; step 8 "tiers within 0.1 of instant shopping at minute 10; hill points a minute at least 5% above the old rule". Mark these as proposals for the owner to change.

**4. Steps would break README rules without saying so (steps 4, 6, 8; all steps for DESIGN.md, staged tests and the stamp).**
- Where: only step 5 says "All 14 golden hashes are re-recorded". Step 6 ends "The level term changes fights in every mode, so Skirmish and the difficulty figures must be re-measured". `stamp`, `tests/cpu.test.js` and DESIGN.md appear nowhere in the steps (the report text has no "stamp"; "staged" appears only as a safety net).
- What is wrong: README.md says "Any change to how Skirmish plays fails [the golden master]. When a change is meant, record it again with `node tests/golden/digest.js --write` and say so in the commit"; "Run `node tools/stamp.js` before each commit that changes the game" (CI runs `node tools/stamp.js --check`); every CPU rule since v57 has a staged test in `tests/cpu.test.js`; DESIGN.md "CPU Pokémon" is the owner's record of the rules and the table "What was measured". A Skirmish-visible change in step 6 (the level term, the own-tower factor) fails the golden test and CI, and a reader following step 6 will find that out only at the push. The same may hold for 4(c) and 8 unless they are Rift-only.
- Proposed addition, one paragraph under "The recommended path" after the intro: "Every step that changes play ends the same way: a staged test in `tests/cpu.test.js` for each new branch; the sentences it changes in DESIGN.md 'CPU Pokémon' and a line in 'What was measured'; `node tools/stamp.js`; and, for any change visible in a Skirmish match, `node tests/golden/digest.js --write` with the commit saying so. Steps 5 and 6 re-record the golden master; steps 4, 7 and 8 do not if they are gated to the Rift or the hill (the digest of those modes is checked with the temporary digests of step 3)."

### SHOULD FIX

**5. No step says what to do if it fails.**
- Where: all of "The recommended path"; the report only says in "The first three ranks..." that a rule "is accepted or dropped on a number with an error bar", and the Conclusion lists what would reopen the architecture question.
- What is wrong: the question asked for something the owner can act on. Missing: what happens to the rule when it misses its mark, whether the next step still goes ahead, and what the ±5 guard means in practice (a result of 46% against the old version is "inside ±5 of 50%" and passes).
- Proposed addition (path intro): "A rule that misses its pass mark is removed with its switch and recorded in 'What was measured' as tried and dropped, like 'no plan while two down'; the next step does not depend on it unless it says so. A rule whose win rate against the old version is below 50% at the interval's lower end is not shipped, however good its mechanism count, until the owner has seen the numbers." Add per step the dependency: steps 4, 5, 6, 8 need 2 and 3 (the switch); 6 needs the owner's answer; 7 needs the owner's bands.

**6. Step 3 is the largest and least useful early step, and it omits the part later steps need.**
- Where: Step 3 "Make the numbers addressable without changing play"; order "1, 2, 3, then 4".
- What is wrong: "lift the sensing preamble into one record; move the top 40 or so inline numbers into a table; put the fight balance in one named function" rewrites most of `aiInput0` (the report's own count: 180 lines, 28 exits) before any benefit, while the best-evidenced, lowest-risk changes (4a, 4b, 5) do not need it. What 4 to 8 need is the switch (finding 1) and the `=== DIFF` fields. The report names three tests (lines 1535, 1860, 1973); `grep` finds four (also 1937, `!== DIFF.easy`).
- Proposed wording: split into 3a (the per-team rule switch, `opts.tune`/`S.tune`, the four `DIFF` identity tests as fields, `u.ai.why`) before step 4, and 3b (preamble, numbers table, fight function) "only before step 9 or step 7, when the constants are about to be swept or tuned". Say that `u.ai.why` is read only by tools and never by a decision (it is not in the golden hash, which covers events and `S.mons` fields only, but it is saved by `snapshot`).

**7. Step 5 changes documented CPU rules that are not named, and its pass marks cannot be shown with the stated matches.**
- Where: Step 5 "ask `ultNow` about every enemy in reach from the branches that never ask, including a retreating Pokémon about to go down and one holding a dash, leap or burrow Ultimate"; "*Matches:* 12 Skirmish matches a version".
- What is wrong:
  - DESIGN.md says "While it backs away it keeps it, unless it is about to go down anyway (below a quarter)" and "While it backs away it uses nothing that would carry it to the enemy". `ultNow` implements this as `hold && CARRY[mv.k]`. Using a dash, leap or burrow Ultimate while retreating changes the second rule. The 30% test is a documented rule too ("takes 30% of what a healthier enemy has left"). None is on the owner's protected list, so they may change, but the owner should be told which sentences change.
  - The text does not repeat that the protected rule (never on minions or small camps) holds: say "enemy Pokémon only".
  - "Under 5% of knock-outs holding one": the baseline is 12 of 63 knock-outs in 6 Skirmish matches, about 10 a match. 12 matches give about 125 such knock-outs, so a 5% share is known to about ±4 points, and 5% cannot be told from 9%. About 45 Skirmish matches are needed for ±2 (this audit's arithmetic). "From 30% to 32% toward under 15%" is not a pass mark either.
- Proposed wording: "Documented rules this step changes (DESIGN.md 'Moves and Ultimates'): the 30% test, and 'while it backs away it keeps it'. Never on minions or small camps stays. Pass marks: fights with a full Ultimate left unused below 20% in Skirmish (about 280 fights, 12 matches); knock-outs holding one reported with its interval, and the 'under 5%' mark checked on 45 matches, or dropped."

**8. Step 4(b) and 4(c) do not protect the player's pings.**
- Where: Step 4 "(b) Do not walk to a call's target, or a boss den, ahead of the team".
- What is wrong: "Pings overriding the plan" is a fixed decision. In code a plan from a ping carries `ping: true` and is kept "against the odds" (game.js 1893 to 1905; the drop rules test `!P.ping`). A rule that holds a CPU back from a call's target would hold it back from the player's "On my way" or "boss" ping too unless it says otherwise.
- Proposed wording: "(b) applies to the team's own calls only; a plan with `ping: true` is walked to as before. The walk-in-company check for a `ping` plan is not added." Also add a staged test with a player ping.

**9. The "unreachable" claims overreach, and the replacement targets are not held to the same standard.**
- Where: heading "Three earlier aims are out of reach of any decision rule"; opening "cannot be reached by better decisions at all"; "What to leave alone" "Leave the three unreachable aims as targets"; decision 1.
- What is wrong:
  - The evidence is replays along fixed paths (the report's own caveat in "How to read the evidence"). They show the aims cannot be met without changing where Pokémon walk. The report itself says so ("means Pokémon that go looking for fights ... never leaving the ring"). That is a design choice for the owner, not an impossibility, so "out of reach of any decision rule" is too strong.
  - "Leave the three unreachable aims as targets" reads as "keep them as targets", the opposite of the intent and a pre-emption of decision 1.
  - The replacement values ("under 15% of fights", "under 5% of knock-outs", "within 0.1") are N12's suggestions with no argument that they are reachable, which is the test the report applied to the old aims. The hill has no value at all (N12 line 179 names measures: points a minute, time with nobody on the ring while a fit teammate walks).
- Proposed wording: heading "Three earlier aims cannot be reached without changing where the Pokémon walk"; "What to leave alone" first sentence "Do not chase the three earlier aims as written: ... (whether to retire them is the owner's decision below)"; in decision 1 add: "Replacement values are first guesses; step 1's baseline sets them. For the hill no value is proposed: the baseline of 29.2% with nobody on the ring is the number to beat."

**10. The first screen gives the sweet spot but buries what to do first.**
- Where: the opening paragraph (about 330 words in one block; the order of work is its last sentence, and half of it is statistics).
- What is wrong: a reader of the first screen learns "keep the cascade" and a list of numbers, but not that step 1 is a change to `tools/sim.js` only, that nothing in play changes until step 4, or which owner questions block which steps.
- Proposed wording: put before the paragraph a five-line summary: "Sweet spot: keep the rule cascade, add a measuring harness and a few distance-and-time rules. First (this week, no change to play): fix the measures in `tools/sim.js` (step 1), then build `tools/ab.js` (step 2). Then the Rift's lone knock-outs and the Ultimate rule (steps 4, 5). Needs your answer first: the three aims and the difficulty bands (decisions 1 and 2). Not recommended: a rewrite, lookahead, a learned policy."

**11. The ranking of the seven approaches gives a position but not a reason for each position.**
- Where: the ranking table and the paragraph above it.
- What is wrong: the rubric totals are quoted (81, 78, 71, 49, 39, 37, 29) but not per criterion, only one departure from them is argued (5 above 6), and the table cells say what each approach would and would not fix, not why it sits above the next one. Ranks 1 and 3 are not alternatives to rank 2 (the report says so afterwards). A reader asking "why is signals below rules, why is lookahead above a rewrite" has to infer it.
- Proposed addition: one sentence under the table: "Order and reasons: 1 above 2 because nothing else can be judged without it; 2 above 3 because rules are where the effect is and signals only feed them; 3 above 4 because it has measured mechanisms for the largest decision weak spot and utility scoring has none; 4 above 5 because it has a narrow use in the shipped game and a learned part has none; 5 above 6 because its offline use costs minutes and lookahead's costs 18 to 25 frames; 6 above 7 because it can be kept offline and used as an oracle, while a rewrite has no use and touches every mode."

**12. Step 7 does not exclude the fixed dodge chances from its search.**
- Where: Step 7 evidence "Hard dodges 128 times a match to Normal's 51"; "giving one team one field from the next level at a time".
- What is wrong: the Normal-to-Hard fields include `dodge` (30% and 70%, fixed by the owner). The report excludes the fixed fields for Easy to Normal ("the damage cut, no dodging and no battle items are fixed") but not for Normal to Hard, and quotes the dodge count as evidence of what carries the gap. DESIGN.md also says "Hard's dodging matters more against a player ... than in these CPU-only matches", a reason the CPU-only gap cannot be the target for that field. The Easy "respawn 25% slower" is correctly left to decision 2.
- Proposed wording: "The dodge chances (30% and 70%) and the damage cut are measured as part of the gap but are not levers; the variants use nerve, think interval, aim error, score threshold and Ultimate chance only."

**13. Step 8's hill rule is near a variant that lost, and its pass mark cannot be tested at the stated size.**
- Where: Step 8 "leave by what the enemies on the ring can deal, not at a flat 28%"; "*Worked if:* ... the win rate against the old rule above 50%"; line 114 "The hill thresholds are not worth tuning: they move the ring figure by 1 to 3 points".
- What is wrong:
  - DESIGN.md "Tried ... and taken out" records that staying on the ring down to 15% won 4 of 40. A leave-by-damage rule can drift toward that. The step does not mention it or add knock-outs as a guard.
  - The mark "above 50%" with 280 paired matches resolves ±5 points, so it can only be shown at 55% or more; the other steps use "inside ±5 points of 50% or above".
  - Line 114 says thresholds move ring time 1 to 3 points, yet step 8 expects a visible gain in points a minute from the same lever.
- Proposed wording: "Guard: knock-outs a match and winner's share of knock-outs not above the old rule's (DESIGN.md: staying to 15% won 4 of 40). Pass: points a minute at least 5% above, win rate not below 45% (280 paired matches); if the gain is smaller than the interval, drop the step."

**14. The phone, the stated cost axis of the question, is not checked in any step.**
- Where: Steps 4 to 8; decision "People and phones": "Human play sessions before any of this ships, and a timing test on two real phones".
- What is wrong: the brief names the 16 ms frame and "what it costs to run on a phone" as a constraint. Step 4(c) adds arrival-time loops to every think of 6 to 10 CPUs, step 6 a new fight estimate. No step has a pass mark for think time, and "before any of this ships" is a gate that is not in the path (the opening paragraph says the sessions "can still reorder the list"). N01 measured a mean think of 81 µs.
- Proposed wording: add to every play-changing step: "Mean think time in `tools/sim.js` within +25% of the version before the step (v62 mean about 81 µs per think); if over, the rule is simplified before it is kept." Add as a numbered gate after step 5: "Two human sessions and the phone timing test on two phones before step 6; the owner decides whether this gate exists."

**15. Decisions list: some entries are not choices, a few are not neutral, and some choices are missing.**
- Where: "Decisions that are the owner's to make".
- What is wrong:
  - "Tidy-up for its own sake" and "People and phones" are not decisions between options: the first is a recommendation to leave alone (already in "What to leave alone"), the second a gate (finding 14).
  - Decision 1 states the proposals but not what each option costs (retire: lose the old yardstick; keep: the walking-to-fights behaviours above).
  - "One-sided Rift matches" contains "so that lever makes leaders play worse on purpose", a verdict, not neutral wording; N13 (line 203) says the same and attributes it to the owner, so it is better quoted as a consequence ("leaders would convert fewer leads").
  - Missing: (a) which documented CPU rules the steps may edit (30% Ultimate test, "keeps it while backing away", the 40% own-tower factor, boss weights, the v55 trades; none is on the protected list, all are in DESIGN.md); (b) whether steps 5 and 6 may change Duel and the hill, or are to be gated to Skirmish and the Rift (finding 2); (c) whether the temporary dual-branch code of the rule switch is acceptable in `aiInput0` (it adds code until each result is in); (d) the owner's hardware: all throughput is from a shared four-core server, and the owner's own machine may differ by a large factor; one timed run (`node tools/sim.js --map rift 2 5 15 normal`) rescales every "min on four cores" figure.
- Proposed wording: drop the two non-choices from the list (move them to "What to leave alone" and the path), and add the four entries above, each with its options and consequences.

### NOTE

**16. Step 6 can quietly shift the comeback balance, which is a fixed rule.** DESIGN.md "Comebacks" says the rules were tuned so that the half-time leader wins "about 70% of the time in every mode (65 to 84% across runs)", and "What was measured" says the comeback rules "were left as they are". Step 6 raises boss value for the trailing team on top of the +25% boss XP and 10% boss energy the trailing team already gets, and uses the bounty as a tie-break. Add a guard to step 6's "Worked if": "the half-time leader's win rate stays inside 65% to 84% (DESIGN.md), and the report does not claim that the comeback rules are changed."

**17. Step 1's pass mark conflicts with one of its own changes.** "Rift line-ups made by `draftPicks`" changes the line-ups, but the pass mark is "reproduce the traced figures on the same seeds" (32%, 30%, tiers 3.04 and 5.45), which came from the simulator's random line-ups. Say "keep the old line-up option for the check; draftPicks is the default after it".

**18. "No step adds a source of randomness" needs a sentence for step 8.** "Stagger the trips" on the hill needs an offset. Say: "the stagger is a fixed function of unit id and `S.t`, or a hash like `planNoise`, not a new `rnd()` call in a branch whose draw order matters". Also, saves from another release are dropped on resume (`js/main.js` `savedMatch`: `J.ver !== PR_VERSION`), so new `u.ai` fields need no migration; a one-line statement would settle the "exact replay of saves" question for step 3 and step 5. `tests/save.test.js` replays within one version and still covers them.
