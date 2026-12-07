# Offline tuning of hand-written CPU parameters by self-play, and how to test whether a change is better

How to read the source tags in these notes:

- **[read]** — I read the primary text in this session (public documentation repositories fetched with `git clone`; a PDF inside one of them).
- **[search summary]** — the claim comes from the search tool's summary of the page. The page itself could not be opened: page fetching was blocked in this session for `official-stockfish.github.io`, `www.remi-coulom.fr` and `www.chessprogramming.org` (the hosts did not resolve), so I stopped trying other sites. Treat exact figures with this tag as unverified against the full text.
- **Measured here** — run on this machine (4 cores shared with other jobs), command given. Scratch scripts are in `/tmp/claude-0/s/211508069339/scratchpad/dr/07_offline_tuning/` (`paired.js`, `stats.py`).
- **Own calculation / Inference** — mine, not a published finding.
- The web search budget ran out before the last query (GitHub runner limits), so a few items sit under Gaps as "from memory, not verified".

Simulation time used: about 4.7 minutes in three runs (34 s, 150 s, 98 s), one `node` process at a time.

## 1. For 20 to 100 parameters and a noisy win rate, which optimisers are reported to work, with how many evaluations, and what do chess and Go engine developers use?

### Takeaway
Chess engines tune many constants at once with SPSA (two games per step whatever the number of parameters) and then make the tuned set pass an ordinary sequential test; for a handful of parameters they use model-based methods (CLOP, Gaussian-process Bayesian optimisation), and for small discrete spaces game-AI researchers use NTBEA. Published budgets are enormous only because chess looks for gains of a few Elo (a fraction of a point of win rate); this game's open questions are 5 to 20 points wide, so the same methods need thousands of matches, not millions (inference).

### Cited Findings

**SPSA as Stockfish uses it**
- Stockfish's testing framework "uses the Simultaneous Perturbation Stochastic Approximation (SPSA) algorithm for parameter tuning"; users choose a per-parameter step `c_i` so that `θ_i ± c_i` "gives a small, measurable Elo gap (≈ a few Elo)"; the signal is `wins − losses` of the mini-match; many workers apply updates in parallel and out of order. [read] — [Fishtest wiki, Fishtest Mathematics](https://github.com/official-stockfish/fishtest/wiki/Fishtest-Mathematics)
- The loop, as documented: play a mini-match between `value − ck` and `value + ck`; then `value += (ck · rk) · (wins − losses)`. Schedules: `ck = c0 / (1 + k)^gamma`, `ak = a0 / (A + 1 + k)^alpha`, `rk = ak / ck²`; one iteration is two games. Each parameter needs a start value, clipping min and max, and final `ck` and `rk`. [read] — [Fishtest wiki, Creating my first test](https://github.com/official-stockfish/fishtest/wiki/Creating-my-first-test)
- Practical guidance from the same page: "A good tune run exhibits a significant change in the tuned values while minimizing random change. As a general rule, tuning many values at once (like a PSQT table) generates random change; while values that are only rarely used to score a position can have a hard time moving at all." "If after a few thousand games the values are barely changing at all, the tuning run is useless and should be stopped. This usually happens when the ck value is too low." The number of games cannot be changed after the start because the schedule depends on it. By default a variable may only move within `[0, 2·v]` of its initial value `v`. [read] — [Fishtest wiki, Creating my first test](https://github.com/official-stockfish/fishtest/wiki/Creating-my-first-test)
- Tuned values are not trusted on their own: "You can use the NumGames stop rule, with 20000 games TC 10+0.1, and schedule a few tests around the direction you want to tune in. If you find a tuning that looks good, you can then schedule a two-stage SPRT test." [read] — [Fishtest wiki, FAQ](https://github.com/official-stockfish/fishtest/wiki/Fishtest-FAQ)
- The original Stockfish SPSA tuner replaces SPSA's two loss evaluations by one game between the two perturbed engines: `ghat = match(thetaplus, thetaminus) / (ck * delta)`, where `match` returns 1, −1 or 0, and defines the "relative apply factor" `Rk = ak / ck²`, because "instead of trying to find ideal values for ak, we can try to find an ideal value for Rk". [read] — [zamar/spsa README](https://github.com/zamar/spsa)
- The author of that tuner described the method as practical rather than mathematically sound, and the README says ideal coefficient values are in most cases impossible to determine. [search summary] — [talkchess thread](https://talkchess.com/viewtopic.php?p=427401), [zamar/spsa](https://github.com/zamar/spsa)
- An academic treatment of SPSA for game programs (poker) notes that when evaluations are expensive, "small sample behavior of the algorithm becomes important" and tuning SPSA's own coefficients "becomes critical". [search summary] — [Kocsis and Szepesvári, Machine Learning 2006](https://www.jhuapl.edu/spsa/PDF-SPSA/Kocsis_Szepesvari_MachineLearning06.pdf)

**CLOP (Rémi Coulom, 2011)**
- CLOP is a local-regression method for very noisy win/loss outputs: it stops sampling regions that are confidently worse than the average of all samples; the paper reports that "when the function to be optimized is smooth, this method outperforms all other tested algorithms"; it does local optimisation only and works better "the more quadratic the function". The slides compare it with UCT and the cross-entropy method on test functions. [search summary] — [CLOP paper (HAL)](https://hal.archives-ouvertes.fr/hal-00750326), [CLOP page](https://www.remi-coulom.fr/CLOP/), [slides](https://www.remi-coulom.fr/CLOP/CLOPSlides.pdf)
- CLOP's interface is one game per sample: "A connection script takes parameter values as input, plays one game, and returns the game outcome as output." [read] — [CLOP source mirror, README](https://github.com/jromang/clop)
- Coulom's own use was tuning coefficients of the UCT-like formula of his Go program Crazy Stone; forum users consider CLOP practical only for a few parameters (one estimate: not more than about three) and prefer SPSA for many. [search summary; forum opinion, not a study] — [talkchess](https://talkchess.com/viewtopic.php?p=431881), [talkchess](https://talkchess.com/viewtopic.php?p=421951)

**Bayesian optimisation**
- A current open-source tuner for chess engines fits a Gaussian process to match results, scores matches with "a Bayesian-pentanomial model for paired openings", and plays each round as two games, one opening from both sides. [read] — [chess-tuning-tools docs](https://github.com/kiudee/chess-tuning-tools/blob/master/docs/index.myst)
- Its budget advice: "A rough rule of thumb is that you should run at least `30000 * n_params` games. The volume of the search space blows up exponentially with the number of parameters, which is why you likely need slightly more with more parameters." Fewer if "your parameters are not very optimized, expect them to have a large impact on the Elo performance and only want a ballpark estimate"; more if "the potential Elo gain is in the single digits". Aim for "1000 to 1500 iterations in total". Ranges should put the suspected optimum in the centre and err slightly large; zooming in late "can actually destabilize the model". [read] — [chess-tuning-tools FAQ](https://github.com/kiudee/chess-tuning-tools/blob/master/docs/faq.myst)
- AlphaGo's search hyperparameters were tuned by Gaussian-process Bayesian optimisation against a fixed baseline: "prior to the match with Lee Sedol, we tuned the latest AlphaGo agent and this improved its win-rate from 50% to 66.5% in self-play games"; grid search had needed about 6.7 hours on 400 GPUs per hyperparameter value. [search summary] — [Chen et al., Bayesian Optimization in AlphaGo](https://arxiv.org/abs/1812.06855v1)

**NTBEA (N-tuple bandit evolutionary algorithm)**
- "NTBEA was developed to handle noisy optimisation problems in a sample-efficient way." It models each parameter value and combinations of values (N-tuples) and uses a UCB-style bandit rule; "currently the algorithm works only in discrete search spaces. Continuous parameters can be handled by discretising them"; it also reports statistics for every parameter choice. [read] — [NTBEA repository README](https://github.com/SimonLucas/ntbea)
- Head-to-head on tuning a game agent (5 parameters of a rolling-horizon agent, a search space of 288 settings, fitness from games against a fixed hand-tuned agent, budget 288 games unless marked): random-mutation hill climber −0.29 (no resampling) and 0.01 (5 resamples), simple GA 0.03, CMA-ES −0.12, CMA-ES with 5× the budget 0.29, CMA-ES with 10× the budget (2,880 games) 0.48, SMAC 0.49, NTBEA 0.50 to 0.51 (higher is better; the best setting found by evaluating all 288 a hundred times each scores 0.6). "All model based approaches greatly outperformed the non-model based alternatives in this study." CMA-ES with uncertainty handling "did not improve on standard CMA-ES, perhaps due to the low sampling budget". [read; PDF in the repository] — [Lucas et al. 2019, Efficient Evolutionary Methods for Game Agent Optimisation: Model-Based is Best](https://arxiv.org/abs/1901.00723)
- Earlier, NTBEA "significantly outperformed" a hill climber and a univariate bandit EA when tuning game parameters. [search summary] — [Kunanusont et al. 2017](https://arxiv.org/pdf/1705.01080)

**CMA-ES and other evolution strategies**
- Default population size is `λ = 4 + ⌊3 ln n⌋` (n the number of parameters); on noisy functions the tutorial's main suggested change is a larger population. [search summary] — [Hansen, The CMA Evolution Strategy: A Tutorial](https://arxiv.org/pdf/1604.00772)
- Noise handling for evolution strategies falls into three families: re-evaluating candidates, adapting the population size, adapting the learning rate; Hansen et al.'s method detects harmful noise from rank changes on re-evaluation. [search summary] — [CMA-ES with Adaptive Reevaluation](https://arxiv.org/html/2405.11471v1), [Adaptive Re-evaluation under Additive Noise](https://arxiv.org/html/2409.16757v3)

**Population-based training**
- PBT keeps a population training in parallel; an under-performer copies a better member (exploit) and perturbs its hyperparameters (explore). In the Capture the Flag work a population of 30 agents used it to adapt internal reward weights and hyperparameters. [search summary] — [PBT paper](https://ar5iv.labs.arxiv.org/html/1711.09846), [Jaderberg et al.](https://arxiv.org/html/1807.01281)

**Texel-style tuning (not from match results)**
- Texel's method fits evaluation parameters by logistic regression against the results of the games the positions came from (one recipe: positions from 64,000 fast games), minimising the prediction error by local search; it "can simultaneously optimize several hundreds of evaluation function parameters in a reasonable amount of time". The author reported 99.6 Elo gained in total, with the caveat that his evaluation may simply have been bad before. [search summary] — [Texel's Tuning Method](https://www.chessprogramming.org/Texel%27s_Tuning_Method)

### Inferences
- Method by size of problem (inference from the findings above): up to about 6 parameters, a model-based method (grid plus regression, NTBEA on discretised values, or Gaussian-process optimisation); 10 to 100 at once, SPSA or an evolution strategy with resampling, because their cost per step does not grow with the number of parameters; hundreds only where each decision can be labelled with an outcome, as in Texel's method.
- Scale of budgets. Noise-limited sample sizes grow with 1/effect² (the Fishtest FAQ gives test cost as proportional to 1/(normalized Elo)², see question 2). The 30,000-games-per-parameter rule is for engines hunting single-digit Elo; 2 Elo is 0.3 points of win rate, 5 points of win rate is 35 Elo, so the same rule scaled by (35/2)² ≈ 300 gives on the order of 100 matches per parameter here, that is 2,000 to 10,000 matches for 20 to 100 parameters as a ballpark for a first pass. This is my scaling, not a published figure.
- CMA-ES for 30 parameters has a default population of 14 (own calculation from the formula); with win-rate noise I would expect to need several times that and 16 to 40 matches per candidate, so 500 to 1,100 matches a generation and tens of generations. The NTBEA paper's result (CMA-ES needed 10× the games of the model-based methods on a 5-parameter problem) says not to start with it for small blocks.
- SPSA's weak point for one developer is that every parameter needs a sensible `ck`, and constants that hardly matter drift at random; a one-at-a-time sensitivity sweep first (question 7) both supplies the `ck` values and removes the constants that do nothing.
- A Texel-style fit is possible for exactly one part of this game's CPU: `fightPow` (the strength sum that decides fight or not) could be fitted by logistic regression to logged fights and who won them, without playing extra matches. It tunes prediction accuracy, not win rate, so it still needs an A/B test afterwards.
- PBT as published trains networks and is out of scope; its transferable idea is a population playing each other, which is the opponent pool of question 3.

### Gaps
- I could not open the CLOP paper, so I have no verified figures for its experiments (dimensions, numbers of games, the win-rate gains on Crazy Stone).
- I found no documented typical number of games for a Stockfish SPSA run; the wiki points to an issue (fishtest #535) that this session could not read. From memory, not verified: runs of tens to hundreds of thousands of games.
- I found no published comparison of optimisers on game win rates at 20 to 100 continuous parameters; the one comparison I could read has 5 parameters.
- What Go engines use today (beyond CLOP's origin and AlphaGo's Bayesian optimisation) was not found. From memory, not verified: the neural-network chess engine community uses the Gaussian-process tuner cited above.
- A search result pointed to an arXiv paper on SPSA tuning of Stockfish (2205.15602); not read.

## 2. How many matches are needed to tell 55% from 50%, and how do SPRT and paired line-ups reduce that? Formulas and worked numbers

### Takeaway
A fixed-size test needs about 620 decisive matches to detect 55% against 50% (one-sided 5%, 80% power) and about 1,080 for 5% errors both ways; a sequential probability ratio test with the same 5% errors needs about 530 on average at either hypothesis and under 200 when the truth is 60% or 45%, at the price of an occasional long run (95th percentile about 1,300, worst-case mean about 860). Playing each line-up and seed from both sides removes the line-up's share of the noise; a first small measurement here suggests a modest saving on win/loss (about 15%) and that line-ups decide as many pairs as the difficulty does.

### Cited Findings

**How chess projects test**
- "In SPRT, we have a null hypothesis that the two engines are equal in strength, while an alternative hypothesis is that one of the engines is stronger. With SPRT, we can test the hypothesis with the least expected number of games, that is, we don't attempt to fix the number of games to be played." [read] — [Fishtest wiki, FAQ](https://github.com/official-stockfish/fishtest/wiki/Fishtest-FAQ)
- Fishtest uses a generalised SPRT with unknown parameters replaced by maximum-likelihood estimates, and a pentanomial model: results are counted per game pair in five classes (two losses, loss and draw, two draws or win and loss, win and draw, two wins), which "leads to a substantial saving of testing resources compared to the trinomial model". Bounds are given in "normalized Elo" so that the expected duration depends only on the bounds, not on the draw rate or the opening book. [read] — [Fishtest wiki, Fishtest Mathematics](https://github.com/official-stockfish/fishtest/wiki/Fishtest-Mathematics)
- Cost law: "the amount of resources used by a test is ~ (game duration)/(normalized Elo)^2". [read] — [Fishtest wiki, FAQ](https://github.com/official-stockfish/fishtest/wiki/Fishtest-FAQ)
- A hobby-engine guide gives the working parameters: hypotheses `elo0` and `elo1`, error rates `alpha` and `beta`; "gainer" bounds `[0, 10]` for weaker engines and `[0, 5]` for stronger ones; non-regression bounds `[-10, 0]` or `[-5, 0]`; "with a standard 95% confidence threshold, the LLR bounds will be (-2.94, 2.94)"; and the warning that SPRT "does not tell you the exact Elo difference". Its example: a change measured at 13.87 ± 7.58 Elo passed `[0, 5]` after 4,186 games. [read] — [Engine Testing Guide, SPRT](https://github.com/dannyhammer/engine-testing-guide/blob/main/src/sprt.md)
- Stockfish's non-regression bounds appear in an example commit message as `<-1.75,0.25>` with LLR limits `(-2.94,2.94)`; the two example runs took 38,008 and 91,232 games. [read] — [Fishtest wiki, Creating my first test](https://github.com/official-stockfish/fishtest/wiki/Creating-my-first-test)
- Limits on retries and on trusting the estimate: "Generally, four or five tries is the limit ... not giving lucky tries too much of a chance to pass"; "Elo's estimates of passing patches are biased. The SPRT Elo estimates are only unbiased if one takes all patches into account, both passed and non-passed ones"; error bars "are designed to be right 95% of the time. So, conversely, 1 in 20 tests will be an outlier". [read] — [Fishtest wiki, FAQ](https://github.com/official-stockfish/fishtest/wiki/Fishtest-FAQ)
- Expected SPRT length is largest when the true difference lies midway between the two bounds, and scales as 1/(elo1 − elo0)². [search summary; forum posts] — [talkchess](https://talkchess.com/viewtopic.php?p=539098), [talkchess](https://www.talkchess.com/forum3/viewtopic.php?p=637223)

**Paired designs and common random numbers**
- In the chess tuner cited in question 1, "each round consists of two games (one random opening played from both sides)". [read] — [chess-tuning-tools docs](https://github.com/kiudee/chess-tuning-tools/blob/master/docs/usage.myst)
- Common random numbers drive both systems with the same random streams; since Var(X − Y) = Var(X) + Var(Y) − 2 Cov(X, Y), positive correlation shrinks the variance of the difference. It is "the simplest and most widely used" variance-reduction method for comparisons but is not guaranteed to help. [search summary] — [Glasserman and Yao, Some Guidelines and Guarantees for Common Random Numbers](https://business.columbia.edu/sites/default/files-efs/pubfiles/4261/glasserman_yao_guidelines.pdf), [lecture notes, TU Eindhoven](https://www.win.tue.nl/~iadan/2S540/lecture7.pdf)
- The same seed is not enough if the two systems consume random numbers differently: once one run draws a number the other does not, later events diverge. [search summary] — [Noise-free comparison of stochastic agent-based simulations using common random numbers](https://arxiv.org/html/2409.02086v2)

**Measured here**
- Speed: 8 CPU-only Skirmish matches (3 v 3, 10 minutes) took 34.0 s wall-clock, 4.3 s a match (`node tools/sim.js 8 3 10 normal`); a second run of 25 such matches took 150 s, 6.0 s a match (`node paired.js 11`). Two Rift matches (5 v 5): 69 s for one that ran the full 15 minutes, 29 s for one over in 9 minutes (`node tools/sim.js --map rift 2 5 15 normal`). The machine was shared, so a quiet machine will be faster.
- Pairing, Hard against Normal on 11 random line-ups, each played twice with the same seed and the difficulties swapped (`node paired.js 11`): Hard won 14 of 22. Pairs: both games to Hard 4, split 6, both to Normal 1. In 6 of the 11 pairs the same side (the same line-up) won both games whoever played it. Variance of a pair's score 0.1045 against 0.1212 for two independent games (a factor of 0.86); for the score margin the pair's standard deviation was 81 against 101 for independent games (variance factor 0.64). Eleven pairs is a small sample: read these as direction, not size.
- The same line-up and seed replay to the identical result (margin 187 twice), and one changed constant changes the match (margin 116 with `DIFF.normal.engage` set to 0.7 from outside the engine) (`node paired.js 11`, last line).

**Formulas and own calculations** (script `stats.py`; standard results, checked by simulation where noted)

```
Elo from a win rate p:        D = -400 * log10(1/p - 1)          55% = 35 Elo, 58% = 56, 60% = 70, 90% = 382
Standard error of a win rate: sqrt(p(1-p)/n)                     95% half-width near 50%: n=80 -> 11 points,
                                                                 200 -> 6.9, 400 -> 4.9, 1,000 -> 3.1, 2,500 -> 2.0
Fixed sample size:            n = ((z_a*sqrt(p0 q0) + z_b*sqrt(p1 q1)) / (p1 - p0))^2
SPRT (wins W, losses L):      LLR = W*ln(p1/p0) + L*ln((1-p1)/(1-p0))
                              accept H1 when LLR >= ln((1-beta)/alpha), accept H0 when LLR <= ln(beta/(1-alpha))
SPRT on pair scores x_i:      LLR ~ N*(m1 - m0)*(2*mean(x) - m0 - m1) / (2*var(x))     (normal approximation)
Pairing:                      variance factor = 1 - 4*Var(q), q = chance the blue line-up wins between equal bots
```

| True win rate | Fixed test, one-sided 5%, power 80% | Fixed test, 5% and power 95% | SPRT 50% v 55%, 5% and 5%: mean games (simulated) | 95th percentile |
|---|---|---|---|---|
| 45% | | | 196 | 371 |
| 50% | | | 535 | 1,272 |
| 52.5% | | | 888 | 2,322 |
| 55% | 616 | 1,077 | 546 | 1,316 |
| 58% | | | 270 | 554 |
| 60% | 152 (if testing 50% v 60%) | 265 | 201 | 377 |
| 65% | 67 (if testing 50% v 65%) | 115 | 119 | 198 |

- To detect 52% against 50% the fixed test needs 3,862 matches (5%, 80%) and the SPRT about 3,300 on average: differences of two points are out of reach on the Rift and a long job on Skirmish.
- For the SPRT of 50% against 55% a win adds 0.0953 to the LLR and a loss subtracts 0.1054; the limits are ±2.944. Wald's approximation gives 527 and 529 expected games at the two hypotheses; simulation (4,000 runs each) gives 535 and 546 and error rates of 4.5%.
- Pairing factor examples: if line-ups split evenly between 65% and 35% for blue, the factor is 0.91; 80% and 20% gives 0.64; 90% and 10% gives 0.36 (derivation assumes the two games of a pair are independent given the line-up).
- Figures already in the design document, with 95% intervals: Hard beat Normal 46 of 80 = 57.5%, interval 46.6% to 67.7%, one-sided p = 0.09 against 50%; new battle-item rules 94 of 200 = 47%, interval 40% to 54%; new upgrade picks 31 of 60, interval 39% to 64%; King of the hill holding to 28%, 118 of 200 = 59%, interval 52% to 66%, p = 0.005. Normal over Easy (216 of 240) and Hard over Easy (223 of 240) are beyond doubt.
- Behaviour metrics need sample sizes too: to tell 18% of knock-outs "alone against two or more" from 15% takes about 1,890 knock-outs per arm (one-sided 5%, 80%), about 104 Rift matches per arm at 18.1 knock-outs a match, more in practice because knock-outs within a match are not independent. The current figure rests on about 181 knock-outs, a half-width of 5.6 points.

### Inferences
- The project's own A/B runs of 40 to 400 matches can only see differences of roughly 7 to 15 points. "Hard beats Normal 58%" is compatible with anything from 47% to 68%; before tuning the difficulty gaps they need 1,000 matches each (±3 points), about 20 to 25 minutes on four free cores at the speeds measured here.
- An SPRT of 50% against 55% on Skirmish costs about 530 matches on average, 9 to 13 minutes on four cores at 4.3 to 6 s a match, and up to about 20 minutes in the bad case. On the Rift at roughly a minute a match the same test is 2 to 4 hours on four cores, so Rift changes should be tested with wider hypotheses (50% against 60%: about 130 matches on average at either hypothesis) or on behaviour metrics.
- Pairing here is free (the simulator already takes a seed and both line-ups; swap `diff` and `diffRed` or the candidate constants) and should be the default. Whether it saves 15% or 50% needs a proper estimate of how strongly line-ups decide matches: a few hundred pairs between identical bots, about a quarter of an hour.
- Same-seed runs of two different parameter sets will diverge at the first differing decision, because every CPU draws from the one stream `rnd()`; so common random numbers buy correlation through the line-up, the map and the early game only. That is what the source on synchronisation predicts; I did not measure how fast the divergence happens.
- On the 22 measured matches the win/loss signal was stronger per match than the score margin (mean margin 24 against a standard deviation of 143, because of blow-outs), so there is no evidence yet that the margin is a better outcome variable than the win.
- Stop rules matter as much as the test: fix the hypotheses, error rates and a cap before the run, and limit re-tries of the same idea (the Stockfish rule is four or five), or the false-positive rate is no longer 5%.

### Gaps
- The chessprogramming.org page on match statistics could not be opened, so the Elo and error formulas above are the standard ones from my own derivation, not quoted from it.
- Stockfish's standard bounds for ordinary patches are shown only as images in the wiki I could read. From memory, not verified: 0 to 2 normalized Elo at short time control and 0.5 to 2.5 at long.
- The size of the pairing gain in this game is not established (11 pairs). The match-to-match spread of the time-share metrics (Ultimate unused, time on the ring) was not measured, so no sample size is given for them.

## 3. What goes wrong when tuning against yourself, and which remedies are standard?

### Takeaway
The documented failures are overfitting to the one opponent and to the test conditions, cycles without real progress, estimates inflated by selection, and optimisers that find degenerate play (perfect aim, or in this game walking home to heal). The standard remedies are a pool of past versions and differently styled opponents, held-out test conditions, a cap on retries, and constraints or penalties that keep parameters near sane values; CPU-only testing still cannot show what people will exploit.

### Cited Findings
- Selection bias from the test conditions: "patches are more likely to be selected if they perform well with the testing book. When they are retested with a different book their Elo score may be adversely affected." And: "Do not run tests of master vs an earlier version. This may give misleading results as it favors the current book. This effect (selection bias) has been shown to exist several times." [read] — [Fishtest wiki, FAQ](https://github.com/official-stockfish/fishtest/wiki/Fishtest-FAQ)
- Summed gains shrink on re-measurement: "the Elo gain measured by a regression test will typically be less than the sum of the estimated Elo gains of the individual patches." [read] — [Fishtest wiki, FAQ](https://github.com/official-stockfish/fishtest/wiki/Fishtest-FAQ)
- Engine authors report that self-play overstates gains ("+20 in self-play ... always much less than that against other opponents"; one tester counts on about 70% of a self-test claim), that the reverse also happens, and that "self-testing might lead to narrow strategies that only work against your own engine"; the common practice is self-play to decide whether a change helps and a varied gauntlet to size it. [search summary; forum anecdotes, no controlled study] — [talkchess, Self testing vs Gauntlets](https://talkchess.com/viewtopic.php?p=959498)
- Cycles: self-play algorithms "may chase cycles indefinitely without making progress" in games with non-transitive structure; fictitious self-play avoids them by responding to "a uniform mixture of all previous policies"; league training mixes current agents, past versions and exploiters, and exploiters can yield specialists that are not robust. [search summary] — [Balduzzi et al., Open-ended learning in symmetric zero-sum games](https://discovery.ucl.ac.uk/10091504/1/balduzzi19a.pdf), [A Survey on Self-Play Methods in Reinforcement Learning](https://arxiv.org/html/2408.01072v4), [Real World Games Look Like Spinning Tops](https://arxiv.org/pdf/2004.09468)
- Dependence on the opponent in scripted-bot tuning: a genetic algorithm "can evolve good micro to beat a given opponent, but that micro performance depends on having a good opponent to play against", and a good opponent is "non-trivial to hard-code"; the authors moved to co-evolution and to multi-objective co-evolution "to make the behavior robust against a range of opposing micro". [search summary] — [Co-evolving Real-Time Strategy Game Micro](https://arxiv.org/pdf/1803.10314), [Multi-objective evolution for 3D RTS Micro](https://arxiv.org/pdf/1803.02943)
- A fixed opponent turns the problem into a single-player game "the difficulty of which depends on the strength of the fixed opponent", and "small changes to the game can have significant effects on the agents". [read] — [Lucas et al. 2019](https://arxiv.org/abs/1901.00723)
- Pool by co-evolution: with no other agents to test against, a Hearthstone agent's weights were scored by playing the other members of the population across deck pairings; the result was robust enough to finish second of 33 in a competition. [search summary] — [García-Sánchez et al., Optimizing Hearthstone Agents using an Evolutionary Algorithm](https://arxiv.org/html/2410.19681v1)
- Noise mistaken for progress: with fitness from non-deterministic combats, an evolutionary bot designer needed repeated combats and re-evaluation of survivors for the algorithm to be effective. [search summary] — [Mora et al., JCST 2012](https://jcst.ict.ac.cn/EN/Y2012/V27/I5/1007)
- Degenerate optima: "If we just set the goal as eliminating one's enemies, a bot will evolve toward having perfect aim", so the builders of a human-like shooter bot constrained aim before optimising skill. [search summary] — [UT^2, University of Texas news](https://cs.utexas.edu/news/2012/ut2-game-bot-judged-more-human-humans)
- This game already has two such optima on record: a Duel CPU that walks home to heal beats one that fights on about two times in three (31% of 400 won by the one that stays), and taking every fight by the ring won 4 of 40. [read; project file] — `/home/user/PokeRift/docs/DESIGN.md`, "What was measured (v56 to v62)"
- Measured here: in Hard against Normal the same line-up won both games of a pair in 6 of 11 pairs (`node paired.js 11`), so the line-up weighs about as much as the difference between two difficulty levels.

### Inferences
- A tuner told to maximise Duel win rate would rediscover the walk-home loop the owner removed on purpose; pure win rate is not a safe objective in this game. Modes with a known degenerate optimum should be excluded from the objective or carry the owner's rule as a fixed constraint.
- Remedies translated to this project (my proposal, built from the practices cited): (a) opponents: the frozen current constants at each difficulty, each of the four team personalities, and two or three deliberately odd sparring variants made by shifting constants (very eager, very cautious, early to retreat), since no third-party bots exist; (b) line-ups and seeds split into a tuning set and a held-out set, the held-out set used once per candidate; (c) at most a handful of retries per idea; (d) parameters bounded to a band around the hand-set values (Fishtest's default is 0 to twice the start value) or penalised for distance from them, and rounded to two digits before the final test so they stay readable; (e) guard metrics checked with a non-regression test (see question 4).
- Because the line-up decides so much, a tuning run on a small fixed set of line-ups would fit those line-ups; draw fresh ones each generation or use several hundred.
- CPU-only matches cannot reveal weaknesses that only people exploit. The design document says so for dodging ("Hard's dodging matters more against a player"). Scripted "player-like" opponents (one that retreats to heal whenever a fight goes badly, one that dives, one that kites) are a partial stand-in; a human play-test of the final candidate remains necessary.

### Gaps
- No controlled study quantifying the self-play bias was found, only forum reports.
- No source was found on scripted MOBA bots tuned by self-play that then lost to people.
- From memory, not verified in this session: the "hall of fame" of past champions in competitive co-evolution (Rosin and Belew), and large self-play systems that play a fixed share of games against past versions.

## 4. How can objectives other than winning be included, and are there published examples of tuning for a target difficulty or believable play?

### Takeaway
Published work uses three devices: several objectives optimised together (fairness and excitement, skill and human-likeness), hard constraints that encode what a human could do, and a target outcome instead of a maximum (an even game, a calibrated strength level). I found no published case of a scripted MOBA bot tuned to a target win rate between difficulty tiers, but the statistics for doing it are simple: it is a root-finding problem in a few constants, not an optimisation.

### Cited Findings
- Game balance as multi-objective optimisation by simulation: for the card game Top Trumps, a multi-objective evolutionary algorithm found decks optimising objectives such as win rate and average number of tricks, "developed to express the fairness and the excitement" of the game; the authors expect the approach to carry to real-time strategy games. [search summary] — [Volz, Rudolph and Naujoks, Demonstrating the Feasibility of Automatic Game Balancing](https://arxiv.org/abs/1603.03795v1)
- A three-objective balance test with NSGA-II on a commercial RTS, where each loop "only takes about ten minutes by a tailored game simulator". [search summary] — [Lamarckian platform](https://arxiv.org/pdf/2209.10055)
- Believable play by constraint: the UT^2 bot evolved combat behaviour with multi-objective neuroevolution inside human-like limits (aim that gets worse with fast movement and distance; filters on the available actions) and replayed recorded human traces to get unstuck; it was rated 27% human in the 2010 contest and shared first place in 2012. [search summary; figures vary slightly between sources] — [Schrum, Karpov and Miikkulainen, CIG 2011](https://nn.cs.utexas.edu/downloads/papers/schrum.cig11competition.pdf), [University of Texas news](https://cs.utexas.edu/news/2012/ut2-game-bot-judged-more-human-humans)
- Difficulty by target, adaptive scripted AI: three additions to dynamic scripting aim at "an even game" instead of a win: high-fitness penalising, weight clipping (a cap on rule weights) and top culling (rules above a cap are left out of the script); "top culling is particularly successful in creating an even game". [search summary; experimental figures not seen] — [Spronck et al., Adaptive game AI with dynamic scripting](https://link.springer.com/article/10.1007/s10994-006-6205-6)
- Difficulty by target, search-based AI: agents that change Monte Carlo tree search's action selection to match the player in real time, "by targeting a zero health difference as the outcome of the fighting game". [search summary] — [Demediuk et al., CIG 2017](https://opus.lib.uts.edu.au/handle/10453/127485)
- An even game (50%) as the adaptation target in a learned difficulty adjuster, and a "game master" that holds win rates near 50% across skill levels. [search summary] — [Dynamic Difficulty Adjustment via Fast User Adaptation](https://arxiv.org/pdf/2006.15545), [Game Adaptation by Using Reinforcement Learning Over Meta Games](https://www.academia.edu/109840438/Game_Adaptation_by_Using_Reinforcement_Learning_Over_Meta_Games)
- Calibrated strength levels in a chess engine: "Skill Level and UCI_Elo make Stockfish play weaker by intentionally choosing suboptimal moves": it finds at least four candidate moves and "applies a randomized bias to the scores of the slightly worse moves"; a requested Elo is converted to an internal skill level through a measured curve (the published chart runs from 1347 at level 0 to 3212 at level 19). [read] — [Stockfish wiki, FAQ](https://github.com/official-stockfish/Stockfish/wiki/Stockfish-FAQ)
- A non-regression test is the chess form of a constraint: Stockfish accepts simplifications when a loss of strength is rejected within bounds `<-1.75,0.25>`, without requiring a gain. [read] — [Fishtest wiki, Creating my first test](https://github.com/official-stockfish/fishtest/wiki/Creating-my-first-test)
- The NTBEA authors list "optimising the game parameters to meet specified design criteria" as a use of the same machinery. [read] — [Lucas et al. 2019](https://arxiv.org/abs/1901.00723)

### Inferences
- A workable objective for this game (my formulation): maximise `win rate against the pool − Σ penalty_k · max(0, metric_k − target_k) / scale_k − λ · distance from the hand-set values`, with the owner's documented rules held as fixed parameters outside the search. Simpler and easier to explain: optimise one behaviour metric at a time and treat win rate as a guard, accepting a change when the metric improves and a non-regression test rejects a loss of, say, more than 3 points of win rate.
- Metric gaming is the specific risk. "Ultimate ready and unused" can be driven down by wasting Ultimates, which is the fault the v58 rule removed; any metric used as an objective needs its counter-metric as a guard (Ultimates that hit nobody, team heals with fewer than two hurt). The simulator already counts wasted team heals.
- "Hard beats Normal 60%" is a target, so the loss is `(measured win rate − 0.60)²` over one to three `DIFF` constants; with a monotone response this is bisection or a stochastic-approximation step, and each measurement needs about 370 matches for ±5 points or about 1,000 for ±3 (own calculation). With three gaps (Normal over Easy, Hard over Normal, Hard over Easy) and one Skirmish match at about 5 s, a full calibration is an evening on four cores.
- The owner's decision that Easy stays easy only through slow thinking, aim error and its damage cut defines the search space for the Easy gap: those three numbers and nothing else.
- A gap measured between CPUs is not the difficulty a person feels: think interval and dodge chance matter differently against human timing. The CPU-versus-CPU targets are a proxy to be checked by play.
- Human-likeness in this game is already carried by fixed limits (think interval, aim error, hesitation on Ultimates). Following the UT^2 example, those stay constraints and the tuner only moves decision thresholds.

### Gaps
- No published example was found of tuning a scripted MOBA or RTS bot to set win rates between difficulty tiers.
- The figures of the dynamic-scripting difficulty experiments were not seen. A paper on tree-search difficulty adjustment with believable behaviour in a fighting game (Ishihara et al., CIG 2018) appeared only as a title.
- I found nothing published on measuring whether tuned scripted bots are more fun to play against.

## 5. Quality-diversity: has MAP-Elites or similar produced bot personalities or play styles from one parameterised script?

### Takeaway
Yes, in research: MAP-Elites has generated sets of rule-based or parameterised agents spread over behaviour dimensions such as risk aversion and communicativeness, and play styles for a strategy game, while keeping each one competitive. None of the examples is a MOBA or a shipped game, and on this game's Rift the cost per evaluation makes it a weekend job for a result the owner could largely get by measuring the four hand-made personalities.

### Cited Findings
- MAP-Elites divides a space of behaviour measures into cells and keeps only the best individual found in each, so the result is a map of diverse, locally best solutions. [search summary] — [Generating Diverse and Competitive Play-Styles for Strategy Games](https://arxiv.org/abs/2104.08641v2)
- Rule-based agents: a MAP-Elites generator of rule-based Hanabi agents over two behaviour dimensions, communicativeness and risk aversion, filled 326 of 400 niches; the best agents sat at intermediate communicativeness and high but not extreme risk aversion. [search summary] — [Canaan, Togelius and Nealen, Diverse Agents for Ad-Hoc Cooperation in Hanabi](https://arxiv.org/abs/1907.03840)
- Parameterised search agents: for the strategy game Tribes, MAP-Elites over the parameters of a tree-search agent produced agents with different play styles that stayed competitive, and the styles held on levels not used in training. [search summary] — [Perez-Liebana et al. 2021](https://arxiv.org/abs/2104.08641v2)
- Agent hyperparameters mapped to a behaviour space for play-testing in the board game Splendor. [search summary] — [Rinascimento: searching the behaviour space of Splendor](https://ar5iv.labs.arxiv.org/html/2106.08371)
- A team of agents with distinct behaviours for automated testing, generated with MAP-Elites and tried on three games in 33 configurations. [search summary] — [Guerrero-Romero et al.](https://core.ac.uk/download/492541442.pdf)
- A variant with sliding cell boundaries, used to map ways of playing Hearthstone decks well. [search summary] — [Fontaine et al., Mapping Hearthstone Deck Spaces through MAP-Elites with Sliding Boundaries](https://arxiv.org/pdf/1904.10656)
- In this game the personalities are one table of about a dozen weights each (`PERS` in `js/game.js`: boss, push, lead, pushFrom, engage, gankR, gankHp, def, trade, spike, rot and a few flags). [read; project file] — `/home/user/PokeRift/js/game.js`, line 1843

### Inferences
- The method fits the shape of `PERS`: one script, a dozen weights, behaviour measurable from the simulator (knock-outs a match as eagerness, share of bosses against towers, how grouped a team stands, time in its own half).
- Cost is the obstacle. Personalities act only on the Rift, where a match took 29 to 69 s here. A small run of 300 candidates at 12 matches each is 3,600 Rift matches, about 15 hours on four cores at a minute a match, and 12 matches per candidate is too few to place a candidate in a cell reliably (own estimate).
- A cheaper use of the same idea: measure the four existing personalities on those behaviour axes and in a round robin (6 pairings at 100 matches is about 2.5 to 3 hours on four cores). If two personalities land in the same place or one wins far more than the others, adjust by hand. That keeps personalities the owner can name and explain, which a filled 5 by 5 grid would not.

### Gaps
- No published use of quality-diversity for MOBA bot personalities or in a shipped game was found.
- The original MAP-Elites paper (Mouret and Clune) was not opened; the description above is from papers that apply it.

## 6. Published examples of tuned scripted bots in RTS, MOBA or fighting games, and the gains over hand tuning

### Takeaway
Tuning the numeric thresholds of rule-based bots by evolution is an established, modest technique: reported outcomes range from parity with an expert's hand tuning to clear wins over specific reference bots, and gains are largest where the starting values were poor. I found nothing for Dota-style scripted bots.

### Cited Findings
- First-person shooter: a genetic algorithm tuned the parameters that "act as thresholds in the bot's rule-based logic" of Counter-Strike bots (weapon preferences, aggressiveness and similar) and produced bots "playing as well as bots whose parameters have been tuned by a human with expert knowledge". [search summary] — [Cole, Louis and Miles, CEC 2004](https://www.cse.unr.edu/~miles/papers/cec2004fps.pdf)
- StarCraft micro: a bot with 14 parameters (influence maps and potential fields) tuned by a genetic algorithm did better than two established bots at kiting, target selection and knowing when to flee in the tested skirmishes; in a comparison on the same scenarios, hill climbers "found good solutions quickly" next to genetic algorithms. [search summary; one research group, specific scenarios] — [Liu, Louis and Ballinger, CIG 2014](https://www.cse.unr.edu/~simingl/papers/publish/CIG2014IMPFMicro.pdf), [CEC 2013 comparison](https://www.cse.unr.edu/~simingl/papers/publish/CEC2013%20Comparing%20Heuristic%20Search%20Methods%20for%20Finding%20Effective%20Group%20Behaviors%20in%20RTS%20Game.pdf)
- Card game: an evolution strategy tuned the weights of a hand-coded Hearthstone agent by co-evolution; the best agent came second of 33 in the 2018 competition and beat tree-search entries. [search summary] — [García-Sánchez et al. 2020](https://arxiv.org/html/2410.19681v1)
- Planet Wars: an evolutionary algorithm tuned the decision engine of a bot under noisy fitness, with re-evaluation as the key to making it work. [search summary] — [Mora et al., JCST 2012](https://jcst.ict.ac.cn/EN/Y2012/V27/I5/1007)
- Planet Wars, agent parameters: the best tuned setting scored 0.6 against a hand-tuned version of the same agent, where most of the 288 possible settings scored below zero. [read] — [Lucas et al. 2019](https://arxiv.org/abs/1901.00723)
- Fighting games: a (1+1) evolution strategy with the one-fifth rule tuned a dynamic-scripting bot that then beat the original; a fuzzy controller depending on 10 values (distances and health levels) was tuned with genetic algorithms. [search summary] — [FightingICE studies](https://ceur-ws.org/Vol-3305/short6.pdf), [Evo* 2022 late-breaking abstracts](https://arxiv.org/pdf/2208.00555)
- Ms Pac-Man: an evolution strategy on the parameters of a rule-based controller gave "an improvement of 17% in performance for the first game level". [search summary] — [Evolution Strategy for Optimizing Parameters in Ms Pac-Man Controller, CIG 2010](https://www.ice.ci.ritsumei.ac.jp/~ruck/PAP/cig10.pdf)
- Board-game engines for scale: 50% to 66.5% for AlphaGo's search settings; 99.6 Elo for one chess engine's evaluation weights (the author's own caveat applies). [search summary] — [Chen et al.](https://arxiv.org/abs/1812.06855v1), [Texel's Tuning Method](https://www.chessprogramming.org/Texel%27s_Tuning_Method)

### Inferences
- The realistic expectation for constants that one careful developer has already adjusted against measurements over six versions is parity to a few points of win rate, plus knowledge of which constants matter. The large published gains start from untuned or badly tuned values.
- The 2013 result that hill climbers kept up with genetic algorithms, and the NTBEA table in question 1, both point the same way: for a few parameters and a noisy objective, simple or model-based search with careful statistics beats a heavy evolutionary run.
- All the cited gains are against fixed reference opponents or in competitions, not against people.

### Gaps
- No published parameter tuning of scripted Dota or other MOBA bots was found, and nothing specific to microRTS scripted-bot constants (one search each).
- For most of these papers only summaries were available, so population sizes, numbers of matches and the exact size of the gains are not recorded here.

## 7. For this game: a realistic tuning loop on a 4-core machine or in CI, and which weak spots are parameter problems

### Takeaway
A useful loop is affordable on Skirmish-sized matches (about 5 s each here, 20,000 or more a night on four cores) and expensive on the Rift (about a minute each, under 2,000 a night). The best first step is not an optimiser but a paired sequential A/B tester; after that, the difficulty gaps and the three King of the hill constants are genuine parameter problems, while the unused Ultimates, the one-sided Rift matches, Duel and Survival are structural or the owner's design decisions, and "caught alone" is mixed.

### Cited Findings
- Measured here, speed: Skirmish 3 v 3 ten-minute match 4.3 s (8 matches, `node tools/sim.js 8 3 10 normal`) and 6.0 s (25 matches, `node paired.js 11`); Rift 5 v 5 fifteen-minute match 69 s, a nine-minute one 29 s (`node tools/sim.js --map rift 2 5 15 normal`). Shared machine, single process. Own calculation from these: 600 to 840 Skirmish matches a core-hour, 19,000 to 27,000 in eight hours on four free cores; roughly 60 Rift matches a core-hour, about 1,900 in eight hours on four cores.
- Measured here, access to the constants: `DIFF`, `PERS` and `HILLCPU` are plain tables that a Node harness can change from outside the engine (`G.get('DIFF').normal.engage = 0.7` changed a match's margin from 187 to 116; the unchanged match replayed to 187). Most other CPU constants are literals inside functions, for example `fightPow`'s 0.1 a level, 0.03 an item tier, 1.2 with the Ultimate ready, 0.85 on cooldown. A crude count finds about 260 numeric literals in lines 2049 to 2500 of `js/game.js` (the per-Pokémon CPU code), of which 62 have the form 0.xx (`sed -n '2049,2500p' js/game.js | grep -o -E ...`); not all are tunable.
- [read; project files] The weak spots and what is known about their causes are in `/home/user/PokeRift/docs/DESIGN.md`, "What was measured (v56 to v62)": about half of those knocked out alone are already retreating; 78% of the time an Ultimate is ready on the Rift no enemy is within 600 and it is never used on minions by design; coins stay unspent because matches end mid-push; holding the ring to 15% lost and to 28% won 59%; the Duel trade was kept knowingly; Survival Ultimates were left out as a difficulty change.
- Published practice this loop copies: tune, then confirm with a sequential test; paired openings; limits on retries; no trust in the estimate of a passing change. [read] — [Fishtest wiki, FAQ](https://github.com/official-stockfish/fishtest/wiki/Fishtest-FAQ), [Fishtest Mathematics](https://github.com/official-stockfish/fishtest/wiki/Fishtest-Mathematics)

### Inferences

**Which weak spots are parameter problems (my judgement)**

| Weak spot | Kind | Why | What tuning could do |
|---|---|---|---|
| 6. Difficulty gaps (90%, 58%, 93%) | Parameters | The gaps are set by the `DIFF` table and nothing else | Calibrate to chosen targets; first measure Hard over Normal properly (46 of 80 has an interval of 47% to 68%) |
| 4. King of the hill, 51% on the ring | Parameters, with a trade-off | Three constants (`hold` 420, `back` 0.28, `first` 200) on a fast map; the owner's two hand tests already show ring time and winning pull apart | A grid of about 60 points at 100 matches is 6,000 matches, 2 to 2.5 hours on four cores; report win rate and ring time side by side and let the owner pick |
| 1. Knocked out alone, 18% | Mixed, mostly structural | Go-home thresholds and the 600 radius are constants, but half the victims are already retreating and the v60 team rules did not move it: the missing piece is anticipating enemies who are not yet in range | Tune 5 to 8 retreat thresholds with this share as objective and win rate as guard; expect a few points at most. About 104 Rift matches per arm to see 18% against 15%, so an optimiser run is a weekend, not a night |
| 2. Ultimate unused, 34% | Structural, partly by design | No threshold helps while nobody is in range; "never on minions or small camps" is fixed | Only the 1.2 weight of a ready Ultimate in `fightPow` and the two share thresholds are tunable; the metric would be more useful counted only while an enemy is within reach |
| 3. Coins unspent | Structural (how matches end) | Explained in the design document; the 400-coin and 45-second constants are a small lever | Low value |
| 5. One-sided Rift matches | Structural and balance | A consequence of CPUs that keep a lead, with the comeback rules fixed by the owner | The "behind" thresholds could be swept, but making leaders play worse is not a tuning goal |
| 7. Duel | Design decision | The base's healing makes walking home the winning policy; any win-rate optimiser would bring it back | Exclude from the objective |
| 8. Survival Ultimates | Design decision | A difficulty setting of the mode | None |

**A realistic loop (my proposal)**
1. Make the constants addressable: one plain table of named CPU constants in `js/game.js`, like `DIFF`, read where the literals are now. Constants do not touch `rnd()`, `u.ai` or `S`, so determinism and saves are unaffected, and the phone pays nothing: tuning happens offline and ships as numbers.
2. Build the A/B tester before any optimiser, as a development-only Node script next to `tools/sim.js` with no dependencies: random line-ups, each played from both sides with the same seed, candidate against baseline; an SPRT of 50% against 55% on pair scores with 5% errors and a cap; the behaviour metrics of both arms printed with intervals. Cost on Skirmish: about 530 matches on average, 9 to 13 minutes on four cores. This replaces the hand-run comparisons of 40 to 400 matches whose intervals are 7 to 15 points wide.
3. Sensitivity sweep, one constant at a time, at two points each (for example −30% and +30%). At 200 matches a point, 40 constants cost 16,000 Skirmish matches (5 to 7 hours on four cores) but only resolve effects of roughly 10 points; at 600 a point it is a weekend. The output is a ranked list of constants that matter, which is itself documentation the owner can read.
4. Optimise only the few that matter (5 to 15): SPSA with per-constant steps taken from the sweep, or a small evolution strategy with resampling; objective against the opponent pool of question 3 with guard metrics; bounds around the hand-set values. An overnight Skirmish budget of about 20,000 matches is 10,000 SPSA steps.
5. Confirm on held-out line-ups and seeds with the tester of step 2, run the metrics for every mode, round the values, write the evidence next to the constant, and play it.
6. Difficulty calibration is a separate small job: three pairings at about 1,000 matches each per iteration, a few iterations.

**CI and cost**
- A full tuning run does not belong in CI. A nightly non-regression check does: for example 200 pairs on Skirmish (400 matches, 30 to 40 minutes on one core at the measured speed) with a test that only rejects a clear loss. The existing test suite takes about two minutes, so this would be a separate scheduled job.
- Rift work is the bottleneck: at about a minute a match, an SPRT of 50% against 55% is 2 to 4 hours on four cores. Rift tuning should use wide hypotheses, behaviour metrics with pre-computed sample sizes, or shorter matches if the behaviour of interest shows early.

**Overall judgement**
- Offline tuning is a cheap complement to whatever decision algorithm is chosen, not a substitute for it: it costs nothing at run time, keeps the rules readable if tuned values are rounded and recorded, and its main dependable benefits here are trustworthy A/B testing and calibrated difficulty gaps. Most of the listed weak spots need a new rule or a design choice, which no amount of tuning supplies.
- The largest risks are specific and known: metric gaming, fitting the CPU-only meta, and rediscovering play the owner removed on purpose.

### Gaps
- Simulator speed on a quiet machine and across modes is being measured by another researcher; my figures are from a shared machine and three short runs.
- CI limits (cores and maximum job time on hosted runners) were not verified because the search budget ran out. From memory, not verified: hosted runners have 2 to 4 cores and a job limit of several hours.
- I did not measure the match-to-match spread of the behaviour metrics, how many of the inline literals are meaningful tuning candidates, or the real size of any gain; no tuning run was attempted (the repository is read-only and the simulation budget was 8 minutes).
- Whether short Rift matches (for example 6 minutes) show the same behaviour metrics as full ones is untested.
