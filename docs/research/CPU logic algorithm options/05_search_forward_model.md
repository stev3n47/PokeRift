# Decision-time search with the game as a forward model (MCTS, script and portfolio search, rolling horizon evolution, rollouts)

How to read the labels: **[read]** = I extracted and read the text of the source itself. **[summary]** = known only from a
search engine's summary of the page; the page itself could not be opened (www.cs.mun.ca and other hosts are refused by the
proxy, ojs.aaai.org answers with a bot check, GitHub repositories are not enabled). **[code]** = read in this repository.
Everything under "Inferences" is my own reasoning. Nothing here was measured: engine speed and snapshot cost belong to
another researcher, so costs are written with two unknowns: **C** = one full state copy (`snapshot` + `restore`) and
**c** = one full-match `step()` tick.

## 1. What do the RTS combat papers show? At what budgets did search beat the scripts it was built from, and by how much?

### Takeaway
Search held real-time budgets (5 to 100 ms per decision on a desktop core) only when it chose among scripts and ran on a simulator built to be far faster than the game. In the tables I could read, choosing among four scripts by look-ahead beat each of those scripts 67 to 93% of the time at 100 ms a frame, while Monte Carlo tree search over raw unit actions at the same budget lost to them.

### Cited Findings
- [read] The authors of Puppet Search state the requirement plainly: look-ahead "has to be several orders of magnitude faster than the real game's speed", and in RTS games copying the state is preferable to undoing actions — [Barriga, Stanescu, Buro, Game AI Pro 3 ch. 14](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter14_Combining_Scripted_Behavior_with_Game_Tree_Search_for_Stronger_More_Robust_Game_AI.pdf)
- [read] "Most RTS games do not have a dedicated forward model or simulator other than the game itself. This is usually too slow to be used in a search algorithm" — [Barriga et al. 2017, arXiv 1709.03480](https://arxiv.org/abs/1709.03480)
- [read] Puppet Search: a script is a function from state to actions; it exposes a few choice points, and a search (alpha-beta or MCTS) picks among them by running the scripts forward. Fewer choice points give "a faster but more predictable AI, suitable for beginner players". The last answer is kept as a "standing plan" while the next search is "split across multiple frames" — [Game AI Pro 3 ch. 14](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter14_Combining_Scripted_Behavior_with_Game_Tree_Search_for_Stronger_More_Robust_Game_AI.pdf)
- [read] Puppet Search in microRTS, 100 ms per frame, one choice point with four options (WorkerRush, LightRush, RangedRush, HeavyRush), 128×128 maps, 60 starting positions per pairing: it won 87.5% against LightRush, 66.7% against HeavyRush, 91.7% against RangedRush and 93.3% against WorkerRush — [arXiv 1709.03480, Table 3](https://arxiv.org/abs/1709.03480)
- [read] In the same round-robin, NaïveMCTS (tree search over raw unit actions, 100 ms) averaged 13.3% and won 3.3% against LightRush and 25.8% against HeavyRush; Puppet Search alone averaged 68.6%; Puppet Search for strategy (20% of the time) plus NaïveMCTS for units near the enemy (80%) averaged 84.0%; a policy network trained on Puppet Search's choices (about 3 ms) plus NaïveMCTS averaged 88.3% — [arXiv 1709.03480, Table 4](https://arxiv.org/abs/1709.03480)
- [read] That tactical search runs on "a limited view of the game state only considering units close to opponent units", and gets no time at all when no units are in contact — [arXiv 1709.03480, Algorithm 1](https://arxiv.org/abs/1709.03480)
- [read] Puppet Search's stated weakness is "its rigid scripted tactical micromanagement, which led to modest results on small sized scenarios" — [arXiv 1709.03480](https://arxiv.org/abs/1709.03480)
- [read] In StarCraft, "a script with a single choice point that selects a particular type of rush" was "more robust than any of the individual strategies on its own" — [Game AI Pro 3 ch. 14](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter14_Combining_Scripted_Behavior_with_Game_Tree_Search_for_Stronger_More_Robust_Game_AI.pdf). [summary] The 2015 paper's own table is reported as: Puppet Search "defeats three of the fixed scripts by a wide margin, while the difference with S1 is not statistically significant" — [AAAI page](https://ojs.aaai.org/index.php/AIIDE/article/view/12779)
- [read] Portfolio Greedy Search (PGS), as restated by later authors: give every unit the default script (NOKAV: attack without overkill), then for each unit in turn try each script in the portfolio (NOKAV, Kiter), evaluate the resulting joint action, keep the best, and repeat until time runs out. It stops early at a local maximum. The enemy's moves are fixed to NOKAV. Evaluation uses LTD2. SparCraft, the simulator, "does not implement fog of war, collisions, and unit acceleration" — [Moraes and Lelis, arXiv 1711.08101](https://arxiv.org/abs/1711.08101)
- [summary] PGS "outperforms state of the art Alpha-Beta and UCT search methods for large StarCraft combat scenarios of up to 50 vs. 50 units under real-time search constraints of 40 ms per search episode"; a thesis summary says it was "a clear winner" above 16 v 16 — [Semantic Scholar entry](https://www.semanticscholar.org/paper/Portfolio-greedy-search-and-simulation-for-combat-Churchill-Buro/f78a522c99cd3056dbfbbeae9d3410f08ab12027), [Churchill thesis](https://davechurchill.ca/publications/pdf/DavidChurchill_phd_thesis.pdf)
- [summary] Alpha-beta for durative moves "can defeat commonly used AI scripts in RTS game combat scenarios of up to 8 vs. 8 units running on a single core in under 5ms per search episode", and "commonly used combat scripts are highly exploitable" — [Churchill, Saffidine, Buro 2012](https://ojs.aaai.org/index.php/AIIDE/article/view/12527)
- Later rankings conflict. [read] "Wang et al. showed that POE is able to outperform Justesen's algorithms, and Lelis (2017) showed that PGS and SSS are able to outperform POE" — [arXiv 1711.08101](https://arxiv.org/abs/1711.08101); [summary] the Portfolio Online Evolution paper reports the UCT-based methods beating PGS at all combat sizes — [Wang et al. 2016](https://ojs.aaai.org/index.php/AIIDE/article/download/12862/12709/16378)
- [read] Shipped example, turn-based: Prismata's Hierarchical Portfolio Search. Hand-written "partial players" propose moves per phase, a search picks among combinations, and a state is scored by playing the game out with one deterministic rule-based policy for both sides. Expert bot: 2-ply alpha-beta, "typical execution times are under 100 ms"; Master bot: 3,000 ms of MCTS, which reached the top 25% of the ranked human ladder in about 200 games. Difficulty levels were made by changing the portfolio or the search — [Churchill and Buro, Game AI Pro 3 ch. 30](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter30_Hierarchical_Portfolio_Search_in_Prismata.pdf)

### Inferences
- What search over scripts buys is "pick the right script for this situation". A one-step comparison of two or three candidate behaviours is the smallest version of that idea and costs a small fraction of a tree.
- The scripts beaten in these papers are simple (a rush, attack-closest). This game's bot is a tuned rule set with many checks, so the published margins are an upper bound on what to expect, not a forecast.
- Every budget above is for one player commanding all its units, on a desktop core, on a stripped simulator. Here 6 to 10 bots each decide, on a phone, on the full engine.

### Gaps
- Not opened: the PGS paper's score tables (PGS against alpha-beta and UCT by army size, and PGS against its own portfolio scripts), the 2012 alpha-beta paper's win rates, the script-based UCT paper's numbers, the 2015 Puppet Search tables, and the Ontañón et al. survey.

## 2. What do the General Video Game AI and Ludii results show about RHEA and MCTS at 40 ms or less? Which tricks matter?

### Takeaway
At 40 ms (about 1,000 forward-model calls of a small arcade game), plain MCTS wins about 31% of games and a heavily enhanced one 48%; rolling horizon evolution is level with it and better in some games. The tricks that carry the result are cutting playouts short and scoring with a heuristic, keeping the previous plan between ticks, and tuning per game.

### Cited Findings
- [read] GVGAI gives 1 s to initialise and 40 ms per game tick — [Perez-Liebana et al., arXiv 1802.10363](https://arxiv.org/abs/1802.10363). [read] 1,000 forward-model calls "averages as the equivalent of 40ms in our tests" — [Gaina et al. 2020, arXiv 2003.12331](https://arxiv.org/abs/2003.12331)
- [read] Eight MCTS enhancements together "increase the average win percentage over sixty different games from 31.0% to 48.4% in comparison to a vanilla MCTS implementation". Playouts are cut at a maximum depth, and a knowledge-based evaluation is needed because "it is often infeasible to find any terminal states, or even states with a change in game score" — [Soemers et al., arXiv 2407.03049](https://arxiv.org/abs/2407.03049)
- [read] RHEA evolves a sequence of actions each tick and plays the first one. In an automatic search over its options on 20 games, 17 games preferred the shift buffer (keep last tick's plan, shifted by one) and 17 preferred Monte Carlo rollouts after the evolved sequence; Sea Quest rose from 65% to 84% and Camel Race from 11% to 41%, while "there are many games in which the win rate remains at or very close to 0%". The best configuration differs from game to game — [arXiv 2003.12331](https://arxiv.org/abs/2003.12331)
- [read] Earlier work found "the higher the parameter values (even reaching the extreme of Random Search), the better RHEA performs" — [arXiv 2003.12331](https://arxiv.org/abs/2003.12331)
- [read] Macro-actions (repeat one action M ticks): "MCTS performed better without macro-actions on average across games, but there are particular games where MCTS needs macro-actions to avoid losing at every attempt"; shorter ones did better. The first competition was won by an open-loop tree search with no rollouts (OLETS). The sample One Step Lookahead agent is described as the weak baseline — [arXiv 1802.10363](https://arxiv.org/abs/1802.10363)
- [read] At 16.67 ms per frame with 56 actions and information delayed by 15 frames, "MCTS-based agents have dominated" the fighting-game competition since 2016, using the platform's built-in simulator; an RHEA with a learned opponent model came second in 2019 — [Tang et al., arXiv 2003.13949](https://arxiv.org/abs/2003.13949)
- [read] From a shipped tactical game: "In Xenonauts using the actual game logic was infeasible as it was tied to too many systems outside the AI and performance-wise was never intended to be used in simulations", so the playout used an abstraction; guided playouts beat random ones; an evaluation that returns a margin is preferred to win/loss — [Roelofs, Game AI Pro 3 ch. 28](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter28_Pitfalls_and_Solutions_When_Using_Monte_Carlo_Tree_Search_for_Strategy_and_Tactical_Games.pdf)
- [summary] Total War: Rome II's campaign (turn-based) used MCTS with a task system; at launch the campaign AI took several minutes a turn and needed weeks of patches, and pathfinding inside playouts was the expensive part — [Game Developer, "Revolutionary Warfare"](https://www.gamedeveloper.com/design/revolutionary-warfare-the-ai-of-total-war-part-3-). [read] Wikipedia lists it and a Fable Legends talk on real-time MCTS as examples — [Wikipedia](https://en.wikipedia.org/wiki/Monte_Carlo_tree_search)

### Inferences
- 1,000 forward-model calls is 1,000 simulated ticks for one avatar's one decision. In this game that is 17 seconds of full-match simulation per decision per bot. General tree search or evolution over raw inputs is out of reach by orders of magnitude, whatever the measured C and c turn out to be.
- The 31% and 48% figures say that even with a fast model, search without game knowledge is mediocre; the knowledge (evaluation, cut-offs) does the work.

### Gaps
- I found nothing on Ludii at small real-time budgets. Not read: the first RHEA paper (Perez et al. 2013), the macro-action work on the Physical Travelling Salesman Problem, and Browne et al.'s survey. What Fable Legends actually ran, and whether it shipped, is unverified.

## 3. How do these methods cope with simultaneous moves and fog of war? How wrong is "they play my own script"?

### Takeaway
Nearly all published real-time results assume full information, and handle the opponent by fixing it to a script. That is a best response to the script, and where it was checked against human play the scripted simulator predicted fight winners 6 to 9 points worse than a formula did.

### Cited Findings
- [read] Simultaneous moves are serialised for tree search, alternating who moves first to limit bias; for the opponent, "for simplicity, we will assume that the opponents use the same scripts and evaluate states the same way we do"; "the more imprecise our opponent model is, the riskier it is to play a best response strategy" — [Game AI Pro 3 ch. 14](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter14_Combining_Scripted_Behavior_with_Game_Tree_Search_for_Stronger_More_Robust_Game_AI.pdf)
- [read] Fog: "The described framework assumes it has access to the complete game state", "the easiest one is to let the AI cheat", and "a better option is to implement an inference system", such as a particle filter on last-seen positions — [Game AI Pro 3 ch. 14](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter14_Combining_Scripted_Behavior_with_Game_Tree_Search_for_Stronger_More_Robust_Game_AI.pdf)
- [read] "By fixing the opponent's moves to NOKAV we are computing a best response to NOKAV, and in theory, this could make our player exploitable. However, likely due to the real-time constraints, in practice one tends to derive more effective strategies by fixing the opponent"; doing better "is an open research question" — [arXiv 1711.08101](https://arxiv.org/abs/1711.08101)
- [read] On 4,558 fights taken from human replays, SparCraft predicted the winner 88.0%, 84.7% or 84.8% of the time depending on which script both sides were given, against 93.6 to 94.1% for the analytic "Sustained" model. The authors' explanation: the simulator makes "players follow a set of predefined scripts, which might differ from the way in which human players control the units" — [Uriarte and Ontañón, arXiv 1605.05305, Table II](https://arxiv.org/abs/1605.05305)
- [read] In the fighting game, a learned opponent model lets RHEA "make more realistic plans based on what the opponent is likely to do", while a simple frequency table added to MCTS "does not lead to a significant improvement" — [arXiv 2003.13949](https://arxiv.org/abs/2003.13949)
- [read] GVGAI's two-player forward model "requires the agents to also supply an action for the other player" — [arXiv 1802.10363](https://arxiv.org/abs/1802.10363). [read] Regret matching gives randomised strategies for simultaneous choices — [Sturtevant, Game AI Pro 2 ch. 25](https://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter25_Monte_Carlo_Tree_Search_and_Related_Algorithms_for_Games.pdf)
- [summary] Determinization (sample the hidden state, search it as if known) suffers from "strategy fusion"; information set MCTS reduces it by sharing one tree across samples — [Cowling, Powley, Whitehouse 2012](https://eprints.whiterose.ac.uk/75048/1/CowlingPowleyWhitehouse2012.pdf)
- [summary] A known failure of script rollouts: SparCraft "assumes the forward and rear forces will wait for each other" and so misjudges retreats — [blog post on SparCraft's limits](http://satirist.org/ai/starcraft/blog/archives/306-SparCraft-and-overcoming-its-limitations.html)

### Inferences
- In this game the model "everyone plays the bot's rules" is exact in kind against CPUs and wrong against the player in known ways: a player walks home when a fight turns (the design document records that this beats the Duel CPU two times in three), dodges, and waits in the fog. A rollout would overrate kills on a fleeing player (harmless) and miss an ambush (harmful).
- A rollout that respects the fog sees only visible enemies, so it cannot fix weak spot 1 (alone against two or more), whose cause is enemies not yet seen or not yet arrived. Sampling hidden positions multiplies the cost by the number of samples.

### Gaps
- No source measured how often a script-versus-script rollout picks the wrong side of a fight-or-flee choice against humans in a MOBA.

## 4. When the existing bot is itself the script: is "simulate each candidate for a few seconds and compare" a known technique? What horizon and evaluation?

### Takeaway
Yes. It is the standard StarCraft-bot practice for attack or retreat and the standard evaluation inside script search. But where it was compared for exactly that decision, a formula did at least as well as one simulation.

### Cited Findings
- [read] UAlbertaBot "runs combat simulations to decide if it should attack the opponent with the currently available units if a win is predicted or retreat otherwise"; it "ran one simulation with each side using an attack closest policy". Replacing the simulation with a Lanchester formula changed the bot's average win rate against six bots from 60.8% (simulation) to 63.9% (formula, fixed unit strengths) and 69.7% (strengths learned from games). The authors expected little more, "as the only decision they affect is whether to attack or to retreat" — [Stanescu, Barriga, Buro, Game AI Pro 3 ch. 25](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter25_Combat_Outcome_Prediction_for_Real-Time_Strategy_Games.pdf)
- [read] "If from 100 mock battles we win 73, we can estimate that the chance of winning the engagement is close to 73%"; a playout "for a limited number of simulation frames is faster, but because there will often not be a clear winner, we need a way of evaluating" the end state; simulation "uses significant computational resources and needs explicit opponent modeling" — [Game AI Pro 3 ch. 25](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter25_Combat_Outcome_Prediction_for_Real-Time_Strategy_Games.pdf)
- [read] The rationale for same-script playouts: "even if the scripts are not of high quality, as both players are using the same policy, it is likely that whoever wins more simulations is the one who was ahead in the first place". The hybrid: a limited playout, then an evaluation function — [Game AI Pro 3 ch. 14](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter14_Combining_Scripted_Behavior_with_Game_Tree_Search_for_Stronger_More_Robust_Game_AI.pdf)
- [read] Prismata's "symmetric game playout" with one deterministic rule policy outperformed formula evaluations there — [Game AI Pro 3 ch. 30](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter30_Hierarchical_Portfolio_Search_in_Prismata.pdf)
- [read] Evaluations used for fights: LTD ("the amount of damage a unit could deal to the enemy during its lifetime") and LTD2 — [Game AI Pro 3 ch. 14](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter14_Combining_Scripted_Behavior_with_Game_Tree_Search_for_Stronger_More_Robust_Game_AI.pdf), [arXiv 1711.08101](https://arxiv.org/abs/1711.08101)
- [read] Offline search can teach a cheap runtime policy: states were labelled "with the outcome of a 10 second Puppet Search" and a network trained on them ran in about 3 ms — [arXiv 1709.03480](https://arxiv.org/abs/1709.03480)

### Inferences
- Today's `fightPow` counts health, shield, level, items and readiness but not damage rate. The published fight evaluations all multiply staying power by damage rate. Adding a time-to-kill comparison from `estDmg` is the cheapest step in the direction the literature points.
- A short rollout cannot value waiting. "Use the Ultimate now" always looks at least as good as "hold" inside three seconds, because the cost of a minute's recharge lies beyond the horizon. That decision needs a threshold either way.

### Gaps
- I found no published horizon for fight rollouts in a MOBA. The LTD2 formula itself (square root of health times damage rate, summed) is from memory, not re-read. The classical name "rollout algorithm" for one-step lookahead over a base policy is also from memory.

## 5. Cost: what budgets do published systems assume, and what cheaper abstractions exist?

### Takeaway
Published search assumes hundreds to thousands of simulated steps per decision on a simulator stripped for speed. The cheap alternatives are a formula (microseconds) or a simulation of only the units in contact.

### Cited Findings
- [read] A Lanchester evaluation takes 2.7 µs; a network evaluation 2,574 µs — [arXiv 1709.03480](https://arxiv.org/abs/1709.03480)
- [read] Analytic combat models were "between 19 to 145 times faster than SparCraft" and predicted outcomes more accurately on replay data — [arXiv 1605.05305](https://arxiv.org/abs/1605.05305)
- [read] Budgets: 100 ms per frame (microRTS), 40 ms ≈ 1,000 model calls (GVGAI), 16.67 ms (fighting game), under 100 ms to 3,000 ms per turn (Prismata) — sources in sections 1 and 2.
- [read] "Increasing the time in simulation reduces the number of iterations of MCTS, in turn reducing performance" — [Game AI Pro 3 ch. 28](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter28_Pitfalls_and_Solutions_When_Using_Monte_Carlo_Tree_Search_for_Strategy_and_Tactical_Games.pdf)

### Inferences (budgets for this game, to combine with the measured C and c)
- **Formula lookahead** (time to kill both ways, tower damage, time to reach safety): 0 copies, 0 ticks, arithmetic over allies × enemies. Fits every think of every bot.
- **One-step rollout, K candidates, H ticks**: K·C + K·H·c. For fight or flee with K = 2 and H = 180 (3 s): 2 copies and 360 full-match ticks per decision. One such decision a second for the whole match is 6 times the game's own tick work; each of 8 bots once every 2 s is 24 times.
- **Portfolio greedy over {fight, flee} for 3 allies**: 6 playouts per pass, so 6 copies and about 1,080 ticks at H = 180.
- **RHEA or MCTS at GVGAI's level**: about 1,000 ticks per decision per bot, plus a copy per sequence (roughly 70 to 100 if sequences are 10 to 15 ticks; my arithmetic).
- A rollout done inside one think must satisfy 2·C + 360·c ≤ the slice of the 16 ms frame the bots may use.

### Gaps
- Whether `step()` runs correctly on a cut-down state holding only nearby units is untested.

## 6. Determinism and replays: how is search kept from disturbing the game's random stream and saves?

### Takeaway
The documented practice is to keep everything that must not change the simulation off the simulation's random stream, by saving and re-seeding the generator around it.

### Cited Findings
- [read] Age of Empires: programmers had to learn "to write code that used the same number of calls to random within the simulation"; for things that "needed to be random but not change the simulation", "saving and re-seeding the pseudo-random number generator with the last random number took care of" it — [Game Developer, "1500 Archers on a 28.8"](https://www.gamedeveloper.com/programming/1500-archers-on-a-28-8-network-programming-in-age-of-empires-and-beyond)
- [code] `rnd()` advances a module-level `seed`, not a field of `S` (js/game.js line 21). `snapshot(S)` stores `seed` and `UID` beside `S` (line 2476). `step(S, inputs)` takes the state as an argument (line 1234).

### Inferences
- Any rollout that calls `step()` advances the live `seed`, and `restore()` presumably overwrites `seed` and `UID` (I read only `snapshot`). A rollout must save both before and put them back after.
- A rollout run on the live seed would foresee the match's real damage rolls and aim errors. It should use a seed derived from the state, or no randomness.
- A rollout spread over several frames is CPU state in flight. Under the owner's rule it would have to live in `S` and be saved, which means a state copy inside every snapshot. Lookahead that finishes within one think avoids this, and only the formula or a tiny local simulation can be that cheap.

### Gaps
- I found no published account of a shipped engine running search on copies beside a deterministic replay system.

## 7. Verdict for this game

### Takeaway
Tree search, portfolio search and rolling horizon evolution at decision time are a poor fit here. One narrow use is defensible: a formula lookahead (time to kill against time to safety) inside the existing rules, with full-state rollouts used offline in Node to find where the rules choose wrongly.

### Cited Findings
- [read] The strongest published evidence for the narrow use: for attack or retreat, a formula matched or beat one simulation (63.9% and 69.7% against 60.8%) — [Game AI Pro 3 ch. 25](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter25_Combat_Outcome_Prediction_for_Real-Time_Strategy_Games.pdf)
- [read] The strongest evidence against general search: raw-action MCTS at 100 ms lost to simple scripts (13.3% average) — [arXiv 1709.03480](https://arxiv.org/abs/1709.03480)

### Inferences (by decision)
| Decision | Horizon | Verdict |
|---|---|---|
| Fight or flee, close call (weak spot 1 in part) | 2 to 4 s | Formula first. A rollout only when `fightPow` is near its threshold, and only if 2·C + 360·c fits. |
| Leave now or stay (half of those caught alone are already retreating) | 3 to 6 s | Formula: can they reach and finish me before I reach safety. Rollouts are blind to unseen enemies. |
| Ultimate now (weak spot 2) | wind-up + 2 s | Poor fit. 78% of the idle time has no enemy near, and a short rollout cannot price holding. |
| Dive under a tower | 2 to 3 s, all visible | Best technical fit for a rollout; little left to gain at 6%. |
| Go home to shop (weak spot 3) | 20 to 40 s | Poor fit: too long, too noisy. |
| King of the hill, one-sided matches, difficulty gaps, Survival (4, 5, 6, 8) | — | Not search problems. |
| Duel: fight on or heal (weak spot 7) | 10 to 20 s | Cheapest place to try rollouts (two Pokémon), but the owner has decided this trade. |

- Offline, the same rollout is free of phone limits: from saved states, play both branches with many seeds, compare with what the rule chose, and tune the thresholds. This keeps the rules readable.
- Giving only Hard a rollout would break the owner's rule that smart behaviour applies to all three difficulties.

### Gaps
- Whether any of this helps is untested here; the offline comparison above is the test that would tell.
