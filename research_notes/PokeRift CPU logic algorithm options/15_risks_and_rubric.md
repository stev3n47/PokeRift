# Risks, failure reports and a selection rubric for the CPU decision approaches

**Evidence labels used in these notes.**

- **[Published; summary only]**: a published source found by web search. No page could be opened in this session (see "Access limits"), so what is reported is what the search tool's summary quoted or paraphrased from the page. Words in quotation marks are words the summary presented as the source's own. Each of these needs checking against the page before it is quoted in a final report.
- **[Repository]**: read from a file or the git history of the project. These are the project's own recorded measurements; I did not re-measure them.
- **[Measured here]**: counted in the repository with the command given.
- **[Arithmetic]**: computed by me from repository numbers; the formula is given.
- **[Inference]** and **[Opinion]**: mine.

**Access limits.** Every attempt to open a page failed because the host is outside this session's allowed network: `www.gamedeveloper.com`, `gamedeveloper.com`, `probablydance.com`, `ar5iv.labs.arxiv.org`, `www.gameaipro.com`, `gamedev.net` and `takinginitiative.net`. After 17 web searches the search budget shared by all researchers ran out, and nine planned searches were not performed (listed under "Gaps" in the sections they belong to). I ran no simulations, as instructed. The consequence: the external evidence below is thinner and less direct than the brief asked for, and the judgement about this project rests mainly on the repository.

Abbreviations: GOAP is goal-oriented action planning; HTN is a hierarchical task network planner; MCTS is Monte Carlo tree search. "Rule cascade" means the project's present design: checks in a fixed order with early returns.

## 1. What developers report about over-engineering, and what actually determines bot quality

### Takeaway
The sources I could reach agree on one point: what players experience depends on whether the behaviour is the one the game needs and whether players can read it, and neither follows from the decision architecture. The documented cases of an architecture change making things worse at first (Empire: Total War's planner, Total War: Rome II's tree search) are from large teams; I found no account of a solo developer's rewrite paying off.

### Cited Findings
- Halo's AI designers titled their 2002 talk "The Illusion of Intelligence" deliberately in preference to "The Reality of Intelligence", and stated the rule that an AI may have an ability the player lacks "as long as the ability is recognizable and the limits of that ability can be easily predicted". They describe playtesting as "the final tool we used", and warn that players "will see flaws even where there aren't any". **[Published; summary only]** — [halo.bungie.org transcript](https://halo.bungie.org/misc/gdc.2002.haloai/talk.html?page=2)
- A secondary summary of the same talk says the speakers found players had more fun when they could see which state the AI was in. **[Published; summary only; secondary source]** — [blog summary](https://henryfinalproject.blogspot.com/2019/04/the-illusion-of-intelligence-talk-by.html)
- A former game AI programmer argues that hand-written AI stays in use because of "developer control" and "making an understandable game for the player", and that good games often have AI "with clear rules that's understandable". **[Published; summary only; opinion of a practitioner]** — [Probably Dance, 2020](https://probablydance.com/2020/01/29/why-video-game-ai-does-not-use-machine-learning/)
- A researcher quoted in a trade article: "It's not that we can't get good behavior out of machine learning techniques... it's that it may not be the behavior we want for the game experience we are looking for." **[Published; summary only]** — [Game Developer](https://gamedeveloper.com/programming/when-artificial-intelligence-in-video-games-becomes-artificially-intelligent)
- Empire: Total War rebuilt both its campaign and its battle AI on a goal-oriented planner to get away from "purely reactive and state-driven behaviour". The third-party analysis says the implementation "was ambitious but struggled on launch with Empire, requiring patching and updating both post-launch as well as in the following year's Napoleon". **[Published; summary only; third-party analysis, not a developer statement]** — [The AI of Total War, part 3](https://www.gamedeveloper.com/design/revolutionary-warfare-the-ai-of-total-war-part-3-), [part 2](https://gamedeveloper.com/design/evolution-of-war-the-ai-of-total-war-part-2-)
- The studio's community manager said, before the next game, "AI really has been a bit of an issue for us in the past" and "even Napoleon was better than Empire". The search found no developer statement that names the planner as the cause. **[Published; summary only]** — [PC Gamer](https://pcgamer.com/creative-assembly-say-shogun-2-wont-ship-until-the-ai-is-perfect)
- The same series says of the tree search in Total War: Rome II that "giving it a massive amount of CPU resource won't result in godlike AI, given the knowledge accrued from repeatedly running playouts eventually levels out", and that the search was later "updated to address some notable issues in performance and results". **[Published; summary only]** — [part 3](https://www.gamedeveloper.com/design/revolutionary-warfare-the-ai-of-total-war-part-3-), [part 4](https://www.gamedeveloper.com/design/make-peace-not-war-the-ai-of-total-war-part-4-)
- The F.E.A.R. team moved from state machines to a planner because "it is the complexity of the combination and interaction of all of the behaviors that becomes unmanageable". This is the stated reason for a change of architecture: interaction complexity, not elegance. **[Published; summary only]** — [Orkin, GDC 2006](https://pages.cs.wisc.edu/~dyer/cs540/handouts/gdc2006_orkin_jeff_fear.pdf)
- A 2016 article argued that behaviour trees were being replaced by utility scoring. Later sources still describe behaviour trees as among the most widely used techniques (2024, 2026). The prediction of replacement was overstated. **[Published; summary only]** — [2016 article](https://gamedeveloper.com/programming/are-behavior-trees-a-thing-of-the-past-), [2024 paper](https://arxiv.org/pdf/2408.13333), [2026 paper](https://arxiv.org/pdf/2606.20210)
- An article on moving from behaviour trees to utility scoring says of trees that "even though the technique better organises behaviors, it does not provide a model for improving decision-making". **[Published; summary only; opinion]** — [Game Developer](https://gamedeveloper.com/programming/indie-ai-programming-from-behaviour-trees-to-utility-ai)
- An interview study of seventeen people who build game agents (large studios, independent studios, industrial research labs) found the studios used state machines, behaviour trees, utility systems and planners, while machine learning was used mainly by researchers. The paper's title quotes a participant: "It's unwieldy and it takes a lot of time." **[Published; summary only]** — [Jacob, Devlin and Hofmann, AIIDE 2020](https://ojs.aaai.org/index.php/AIIDE/article/view/7415), [arXiv](https://arxiv.org/abs/2009.00541v1)
- In this project, the single largest measured gain of the v57 to v62 rework (knock-outs under an enemy tower on the Rift, 32% to 6%) is attributed in the design document to one change of information and pathing, "paths go round the reach of enemy towers", made inside the existing rule cascade. **[Repository]** — `docs/DESIGN.md` lines 234 and 343
- In this project, the v59 rules for battle items and upgrade picks are described as "sounder choices that don't show in the win rate": 47% of 200 matches against the old rules, where two identical teams split 48% to 52%. **[Repository]** — `docs/DESIGN.md` line 348

### Inferences
- **[Inference]** Bot quality as players see it is set by four things, in this order: what the decision knows (its inputs), the specific rule and threshold for each decision, whether the player can read why it happened, and how quickly the developer can try a change and see its effect. The way decisions are arranged (cascade, tree, scores, plans) affects the developer's cost, not the player's experience.
- **[Inference]** The project's own record matches this. Its biggest gain came from a new input (tower reach in path-finding), and a release of better-reasoned choices (v59) changed nothing measurable.
- **[Opinion]** The published cases are a warning about timing more than about technique: both Total War changes were large rewrites that shipped worse before they got better. A solo developer has no second year of patches to spend on that.

### Gaps
- I could not open the Game AI Pro chapters ("What is Game AI?", "Behavior Selection Algorithms: An Overview"), so their advice on what determines quality is not quoted. The site is [gameaipro.com](https://www.gameaipro.com/).
- Recalled from memory and not verified here: the Halo talk reports that playtesters rated the enemies as more intelligent when the enemies had more health and so lived longer. The search summary did not confirm it; check the transcript linked above before using it.
- Not searched (budget ran out): Soren Johnson's "Playing to Lose" talk on Civilization's AI, and Dave Mark's "AI Architectures: A Culinary Guide". Both are well-known practitioner sources on this question; I have no verified URL or quotation for either.
- I found no post-mortem by a solo developer or small team on adopting and then removing a game AI architecture.

## 2. Failure reports for each approach

### Takeaway
I found documented trouble for planners (Empire: Total War), for tree search without domain knowledge and at small time budgets, for learned bots (control, difficulty, constant retraining) and for self-play strength that does not transfer to other opponents. For utility scoring I found tuning complaints from practitioners but no post-mortem of a removed system, and for behaviour trees a recognised pattern of misuse. I found no failure report about automated parameter tuning in a shipped game, and none about any of these in a browser game.

### Cited Findings

**Utility scoring**
- A forum reply in a practitioner thread: adding factors is easy; the hard part is "balancing them together, and then balancing them against other potential actions". **[Published; summary only; forum opinion]** — [gamedev.net thread](https://gamedev.net/forums/topic/686840-help-me-understand-utility-ai/5334222/)
- A write-up of a shipped utility AI advises that the numbers "should make sense to the casual observer and be easy to explain", that a function which is hard to explain may be doing too much, and that the author reported pre-normalised values as integers to stop data sources being mixed wrongly. This is a report of the discipline needed to keep such a system explainable. **[Published; summary only]** — [Game Developer](https://www.gamedeveloper.com/programming/artificial-intelligence-utility-builds-character)
- A poster recalls that the hidden motives in The Sims grew over time, "at the end of The Sims 3 I seem to recall into the hundreds". **[Published; summary only; a recollection in a forum; which page of the result set it came from is uncertain]** — [gamedev.net thread](https://gamedev.net/forums/topic/686840-help-me-understand-utility-ai/5334222/)
- XCOM: Enemy Unknown is described as one of the first large games to use utility scoring; a modders' note says unit behaviour in XCOM 2 is governed by trees. The search found no statement from the studio on why, so this is not evidence of a regretted utility system. **[Published; summary only]** — [Game Developer](https://gamedeveloper.com/programming/indie-ai-programming-from-behaviour-trees-to-utility-ai), [modders' note](https://steamcommunity.com/workshop/filedetails/discussion/793861140/282992646973104300)
- I found no post-mortem of a utility system that was removed from a game.

**Planners (GOAP, HTN)**
- Empire: Total War, as in section 1: an ambitious planner that "struggled on launch" and needed patching into the next year's game. One analysis says the AI "was simply incapable of coordinating its land and naval forces together to launch a coherent and effective invasion of an overseas target". **[Published; summary only; third-party analysis; which page the second quotation is from is uncertain]** — [The AI of Total War, part 3](https://www.gamedeveloper.com/design/revolutionary-warfare-the-ai-of-total-war-part-3-), [analysis](https://gamedeveloper.com/game-platforms/analysis-ai-fallibility-and-the-chick-parabola)
- Transformers: War for Cybertron used GOAP and its sequel, Fall of Cybertron, used an HTN planner. The switch is confirmed; the team's reasons were not in anything I could read. The HTN planner is reported as the fastest AI component in that game. **[Published; summary only]** — [Humphreys, "Exploring HTN Planners through Example"](https://www.academia.edu/71145534/Exploring_HTN_Planners_through_Example), [community note](https://hackmd.io/@metalgearsloth/S1LZLWwZI)
- A forum poster recalls reading that plans in F.E.A.R. changed so often that deeper plans were rarely carried out. **[Published; summary only; anecdote with no source]** — [gamedev.net thread](https://gamedev.net/forums/topic/704077-which-video-game-have-you-seen-with-the-most-advanced-piece-of-ai-recently)
- Counter-evidence: GOAP was still chosen for Assassin's Creed Odyssey and Immortals Fenyx Rising, and a 2015 conference session was titled "Goal-Oriented Action Planning: Ten Years Old and No Fear!". The claim that studios abandoned GOAP is not supported by what I found. **[Published; summary only]** — [Ubisoft post-mortem](https://www.gamedeveloper.com/programming/postmortem-AI-action-planning-on-Assassins-Creed-Odyssey-and-Immortals-Fenyx-Rising-), [GDC Vault](https://gdcvault.com/play/1022020/Goal-Oriented-Action-Planning-Ten)

**Behaviour trees**
- An academic analysis cites a practitioner (Anguelov) on the "widespread misuse" of behaviour trees, which produces oversized trees that are hard to extend or refactor. **[Published; summary only]** — [Biggar, Zamani and Shames, 2020](https://ar5iv.labs.arxiv.org/html/2008.11906)
- A 2024 paper describes behaviour trees as popular for clarity and modularity but liable to be "overly deterministic" and "cumbersome to maintain at scale". **[Published; summary only]** — [arXiv 2408.13333](https://arxiv.org/pdf/2408.13333)
- The 2016 article argues that comparing many options, such as tactical positions, is awkward in a tree. The article advocates utility scoring, so its framing is one-sided. **[Published; summary only; advocacy]** — [Game Developer](https://gamedeveloper.com/programming/are-behavior-trees-a-thing-of-the-past-), [repost](https://www.jikguard.com/news/are-behavior-trees-a-thing-of-the-past)
- A Game AI Pro 3 chapter exists on exactly this subject, "Overcoming Pitfalls in Behavior Tree Design". I could not read it. **[Published; existence only]** — [publication page](https://research.google/pubs/overcoming-pitfalls-in-behavior-tree-design/)

**Tree search and other lookahead**
- In large simulated StarCraft battles (up to 50 against 50) with 40 ms for each search, a method that searches over a small set of scripts beat both alpha-beta and tree search over individual unit actions. A 2017 follow-up calls it "the top performing heuristic search based method for RTS game combat". The result shows that searching raw actions scales badly at real-time budgets; it does not show scripts alone beating search, since the winning method is itself a search over scripts. **[Published; summary only]** — [Churchill and Buro, 2013](https://www.cs.mun.ca/~dchurchill/publications/pdf/combat13.pdf), [follow-up](https://ojs.aaai.org/index.php/AIIDE/article/view/12962)
- Total War: Rome II's campaign search (turn-based, not real-time): returns level out with more computing; an implementation article stresses that "domain knowledge is important" in guiding the search; a later talk by the studio describes the search space as "huge" and to be explored "with limited memory and time". **[Published; summary only]** — [The AI of Total War, part 3](https://www.gamedeveloper.com/design/revolutionary-warfare-the-ai-of-total-war-part-3-), [Champandard, 2014 (bibliographic note)](https://stafforini.com/works/champandard-2014-monte-carlo-tree/), [Cakmak and Davidson, 2018](https://accu.org/video/spring-2018-day-4/cakmak-davidson)
- I found no report, good or bad, of lookahead by simulation in a shipped real-time action game or MOBA with hand-written opponents, and none in a browser game.

**Learned bots**
- A game AI consultant on what happens when a designer asks a trained agent to do one thing a little more often in one situation: "you're kind of hosed". **[Published; summary only; which page of the result set it came from is uncertain]** — [Game Developer](https://gamedeveloper.com/programming/when-artificial-intelligence-in-video-games-becomes-artificially-intelligent)
- On difficulty: "Can you train a machine learning algorithm to not be too difficult? Yes, but it's actually harder to do that than to just make it really good." The author adds that landing in a middle ground is hard to tune and that this problem is not unique to learning. **[Published; summary only; opinion of a practitioner]** — [Probably Dance, 2020](https://probablydance.com/2020/01/29/why-video-game-ai-does-not-use-machine-learning/)
- OpenAI Five trained for about ten months and needed "approximately one surgery per two weeks" to carry the model across changes to the game, the model and the features; it played with 17 of 117 heroes. **[Published; summary only]** — [OpenAI, "Dota 2 with Large Scale Deep Reinforcement Learning"](https://cdn.openai.com/dota-2.pdf)
- The search found no published cost of retraining a learned bot after a balance patch in a small game. The OpenAI figure is the nearest, and it is from the opposite end of the scale.

**Self-play and automated tuning**
- An adversary trained against the superhuman Go program KataGo wins more than 97% of games against it, yet the same adversary "lose[s] to most amateur Go players"; human experts can carry out the exploit unaided; the weakness persisted after KataGo was trained against the attack. Strength reached by self-play did not mean soundness against a different kind of opponent. **[Published; summary only]** — [Wang, Gleave and others, 2023](https://arxiv.org/pdf/2211.00241), [follow-up](https://www.arxiv.org/pdf/2406.12843v1)
- In this project, three measured cases show that win rate between CPUs is the wrong thing to maximise. A Duel CPU that walks home to heal beats one that fights on about two times in three, but duels then take 2.7 minutes in place of 1.0 and 30 in 200 run out the clock. Letting CPUs use an Ultimate on Survival bosses took wins from 12 to 16 of 16 on Normal, which the document calls "a change to how hard Survival is, not to how the CPUs think". And the document notes that Hard's dodging "matters more against a player ... than in these CPU-only matches". **[Repository]** — `docs/DESIGN.md` lines 320, 339, 356 and 358
- I found no practitioner report on automated parameter tuning in a shipped action game, for or against.

**Growing piles of if-rules**
- The F.E.A.R. quotation in section 1 is the clearest statement of the failure: the interaction of behaviours becomes unmanageable. **[Published; summary only]** — [Orkin, GDC 2006](https://pages.cs.wisc.edu/~dyer/cs540/handouts/gdc2006_orkin_jeff_fear.pdf)
- The Game AI Pro overview chapter says of state machines that adding behaviours can cause an explosion of states and of graph complexity, making the existing machine harder to understand. **[Published; summary only]** — [Behavior Selection Algorithms: An Overview](https://www.academia.edu/71145504/Behavior_Selection_Algorithms_An_Overview)

### Inferences
- **[Inference]** The reported failures fall into three kinds, and each maps onto a property this project depends on. Loss of control (learned bots, planners): the developer cannot make one situation behave differently without side effects. Loss of budget (search): good answers need more time than a frame has, or hand-written knowledge that would have served as rules anyway. Loss of the yardstick (self-play, tuning): the number being maximised stops meaning what the developer wanted.
- **[Inference]** The utility-scoring complaints are about balancing weights against each other. The project already scores options where they are comparable (targets, moves, team plans, upgrade picks). What remains as a cascade is a list of safety overrides (dodge, finish a score, go home, give ground), which is the part a scoring system handles least naturally.
- **[Opinion]** The Churchill and Buro result is the most useful external finding for this project: at a real-time budget, lookahead only paid off when it chose among scripts. Here that would mean simulating "stay" against "leave", never individual inputs, and it presupposes the scripts.

### Gaps
- Not searched (budget ran out): the Ubisoft GOAP post-mortem's own list of problems; the lessons in the "Ten Years Old and No Fear!" session; any developer account of rewriting a MOBA's bots; the Supreme Commander 2 chapter on neural networks for fight-or-flee decisions; the City Conquest account of balancing with a genetic algorithm; how chess-engine projects size their test matches when tuning parameters; further reports of utility systems that could not be tuned.
- Recalled from memory and not verified here: Dota 2's built-in bots choose among hand-written modes by a "desire" value from 0 to 1, which is utility-style arbitration over scripts in a shipped MOBA; and OpenAI Five lost 42 of 7,257 public games, some to one team that found a repeatable exploit. Both need a source before use.
- The reasons for the GOAP-to-HTN switch in the Transformers games and for trees in XCOM 2 are not established.
- All quotations above come from search summaries. None was checked against its page.

## 3. When a rule cascade is the right long-term answer, the signs that it has reached its limit, and whether this project shows them

### Takeaway
The project shows early signs of ordering and readability debt (mode exemptions inside the main function, hundreds of bare numbers) but not the functional signs of a cascade at its limit: releases stayed small, experiments were removed cleanly, and the staged tests pin behaviour. The weak spots that did not move are, on inspection, mostly problems of measurement, of missing information or of balance rules the owner has fixed, and a different architecture would not move them either.

### Cited Findings

**How the last six releases went**
- Size of each release in the engine and in the CPU tests (added/removed lines): v57 +171/−39 and +249 test lines; v58 +104/−17 and +104; v59 +47/−11 and +60; v60 +76/−15 and +150; v61 +30/−8 and +49; v62 +29/−3 (its tests went to the roster file). **[Measured here]** — `git -C /home/user/PokeRift show --numstat --format= <commit> -- js/game.js tests/cpu.test.js`
- The exact-replay record for Skirmish (`tests/golden/skirmish.json`) was recorded again in v57, v58, v59 and v60 and left alone in v61 and v62. **[Measured here]** — same command with `tests/golden/skirmish.json`; the commit messages say "recorded again (CPU play changed on purpose)"
- Three experiments were tried, measured, and taken out: no plan at all while two down (alone knock-outs 21% against 18%), taking every fight by the ring down to 15% health (4 wins in 40), and turning round at 80% on the way home (no gain). **[Repository]** — `docs/DESIGN.md` lines 350 to 354
- Movement of each release's target: v57 moved its targets strongly (tower knock-outs 32% to 6%); v58 stopped wasted team heals (6 of 10 to 0 of 6) but left the unused-Ultimate figure where it was (35% to 34%); v59 moved nothing measurable; v60 lowered coins held (268 to 254) and raised item tiers (5.2 to 5.7) but left alone-knock-outs at 19% to 18%; v61 raised ring time from 42% to 51%. **[Repository]** — commit messages (`git -C /home/user/PokeRift log -8 --format='%h %s%n%b'`) and `docs/DESIGN.md` lines 326 to 348
- Side effects on things that were not targets: matches on the Rift became one-sided (58% to 78% of knock-outs to the leading side), Normal's win rate over Easy rose from about 80% to 90%, and item tiers at the end fell (7.2 to 5.5 of 9) because there are a third as many knock-outs to earn coins from. **[Repository]** — `docs/DESIGN.md` lines 320, 346 and 347
- One oscillation bug from an earlier release was found and fixed: a laner making a 2 v 1 chose its target afresh every half second "so a laner could turn back and forth between two fights". **[Repository]** — `docs/DESIGN.md` line 285

**The shape of the code and tests today**
- `aiInput` and `aiInput0` together are 189 lines and 20,207 characters, the longest line 298 characters. `aiInput0` has 25 `return inp` exits and 241 numeric literals, and 10 references to mode switches for King of the hill, Duel and Survival. **[Measured here]** — `awk 'NR>=2057 && NR<=2245' js/game.js` piped to counts with `grep -o`
- The behaviour part of the design document's CPU section (lines 223 to 301) contains 23 exception phrases: "unless" 6, "never" 5, "only when" 3, "only if" 2, "but not" 2, "no longer" 2, and three others once each. **[Measured here]** — `sed -n '223,301p' docs/DESIGN.md | grep -o "unless\|except\|only if\|only when\|only while\|never\|but not\|not within\|no longer" | sort | uniq -c`
- `tests/cpu.test.js` has 36 tests in 611 lines. They stage a moment and assert direction, target or mode (for example `inp.mx < -0.5`, `inp.target === a.id`, `u.ai.mode === 'back'`), which is behaviour. Some sit close to a threshold (a Pokémon at 31% health stays, and goes once a poison will take 10%), so a change to the 28% threshold would break them. **[Measured here]** — read `tests/cpu.test.js` lines 1 to 125
- The King of the hill rule needed the general reasons for going home to be switched off near the ring ("the other reasons under 'Going home' don't count there"), and the Duel rule is a mode exception at the top of the retreat logic. **[Repository]** — `docs/DESIGN.md` lines 298 and 299; `js/game.js` lines 2075 to 2079 and 2110
- There is no switch in the engine or in `tools/sim.js` to give one team a rule variant. The simulator's options are the map, the mode, `--metrics`, and a difficulty for each side. Comparisons of new rules against old must have used temporary code. **[Measured here]** — `grep -n "argv\|--" tools/sim.js`; `grep -n "variant\|legacy\|oldRules" js/game.js` returns nothing

**How much the measurements can tell apart**
- A win rate near 50% measured over n matches has a 95% interval of about ±15.5 points at n = 40, ±11.0 at 80, ±6.9 at 200, ±4.9 at 400 and ±3.5 at 800. **[Arithmetic]** — 1.96 × √(0.25 / n)
- "Hard beats Normal 58% (46 of 80)" therefore has an interval of about 47% to 68%, and is not distinguishable from an even match (z = 1.34). "Normal beats Easy 90% (216 of 240)" is ±3.8 points. **[Arithmetic]** — from the counts in `docs/DESIGN.md` line 320
- "Knocked out alone" at 18% is a share of roughly 181 knock-outs in 10 Rift matches, an interval of about ±5.6 points; over 30 matches, ±3.2 points. The v60 comparison of 19% against 18% in 30 matches cannot tell no change from a three-point gain. To tell 18% from the 15% aim with the usual 80% chance needs about 2,400 knock-outs for each side of the comparison, about 133 Rift matches each, and more than that in practice because knock-outs within a match are not independent. **[Arithmetic]** — two-sample test of proportions, 18.1 knock-outs a match from `docs/DESIGN.md` line 328
- The project's own control shows the noise: two identical teams split 48% to 52% over 200 matches. **[Repository]** — `docs/DESIGN.md` line 348

**What the eight weak spots are made of**
- "Knocked out alone" is counted at the moment of the knock-out as no living teammate within 600 and two or more living enemies within 600. The last survivor of a lost team fight therefore counts as caught alone. **[Measured here]** — `tools/sim.js`, function `watch`
- A ready Ultimate is unused 34% of the time alive on the Rift, and for 78% of that time no enemy Pokémon is within 600 (Skirmish: 18% and 58%). **[Repository]** — `docs/DESIGN.md` line 345. The time with an Ultimate ready and an enemy within 600 is therefore about 7.5% on the Rift and 7.6% on Skirmish, half the 15% aim. **[Arithmetic]** — 34 × (1 − 0.78) and 18 × (1 − 0.58)
- Easy takes 40% of its chances to use an Ultimate and Normal 75%, by design. **[Repository]** — `docs/DESIGN.md` line 312
- Item steps cost 200, 400 and 650 coins, and a CPU on the Rift recalls to shop only with at least 400 and not in the last 45 seconds. **[Measured here]** — `js/game.js` lines 227, 2217 and 2219. A shopper with steady income who bought the instant it could afford each step would hold, averaged over time, between about 160 coins (three first tiers and two or three second tiers, the 5.5 tiers the CPUs reach) and about 250 (all nine tiers). **[Arithmetic]** — Σ price² ÷ (2 × Σ price). The CPUs hold 243 on the Rift and 220 on Skirmish while standing. **[Repository]** — `docs/DESIGN.md` line 334
- The design document itself says coins at the end stay high "because a match ends in the middle of a push, when nobody goes home". **[Repository]** — `docs/DESIGN.md` line 346
- The one-sidedness is attributed in the document to CPUs "that no longer throw a lead away under a tower", and "the comeback rules ... were left as they are". The brief lists those rules as fixed. **[Repository]** — `docs/DESIGN.md` line 347; brief, "Decisions the owner has already made"

### Inferences
- **[Inference] A rule cascade with good measurements is the right long-term answer when** the decisions are mostly reactive and single-step (fight or not, whom, which move, go home), the rules must be explainable in prose, one person maintains them, and a test can stage each rule. All four hold here.
- **[Inference] Signs that a cascade has reached its limit, and the verdict for this project:**

| Sign | Present here? | Evidence |
|---|---|---|
| A fix in one rule breaks unrelated behaviour, found late | Not seen | No release in v57 to v62 records an unintended behaviour break that a later release had to repair; the one oscillation bug fixed (2 v 1 targets) dated from v55 |
| Every fix needs a special case | Partly | King of the hill and Duel needed exemptions inside the general retreat logic; 23 exception phrases in the rules text |
| Changes get bigger or slower for the same gain | No | Releases shrank from 171 to about 30 added lines; three experiments were removed without residue |
| Tests pin numbers, not behaviour | Mostly no | The 36 staged tests assert behaviour. The exact-replay record pins numbers and was re-recorded in four of six releases, so it guards against accidental change only |
| The author can no longer say why a bot did something | Not seen | The design document was rewritten as one account by subject at v62 |
| New rules stop moving the measures | Yes, for some | v58, v59 and v60 left their headline numbers where they were |

- **[Inference] The last row is not evidence against the cascade.** Sorting the eight weak spots by cause: two are largely artefacts of how they are measured (the unused Ultimate is ready with an enemy near only about 7.5% of the time; coins held are already near what an instant shopper would hold); three are consequences of balance rules or choices the owner has fixed (one-sided matches, the Duel trade, Ultimates in Survival); one is a matter of a few numbers in `DIFF` and is measured too loosely to act on (difficulty gaps); and two are real decision problems (knocked out alone, and time on the ring). A tree, a planner or a scoring system would have the same inputs and face the same eight.
- **[Inference]** The real limit the project has reached is in its measuring, not its rules. With 10 to 30 matches a comparison, only effects of five to ten points can be seen, and the remaining gains are smaller than that.
- **[Opinion]** The readability debt is worth paying down inside the present design: name the bare numbers (as `DIFF`, `HILLCPU` and `SHY` already do), and move the mode exemptions into a small table of per-mode settings. That is a day's tidy-up, not a new architecture.
- **[Inference] What would change this verdict:** a fix that breaks two or more unrelated staged tests; a rule whose removal changes the measures in a mode it was not written for; a new mode needing more than a handful of exemptions in `aiInput0`; or the owner being unable to explain a replayed decision from the design document.

### Gaps
- I did not measure how long a simulated match takes, so I cannot say how many matches a day the larger comparisons above would cost. `tools/sim.js` prints the milliseconds for each match.
- How "no enemy within 600" was measured is not in the `tools/sim.js` counters I read; it appears to come from a one-off run. Whether 600 is the right distance for every Ultimate's reach is unknown.
- The floor for coins held assumes steady income and instant shopping. It is a rough model, not a measurement.
- Whether 60% ring time is reachable when both teams play the same rules is unknown; time walking back after a knock-out is unavoidable and has not been separated out.
- Whether one-sided CPU-only matches are a problem a player ever sees is not something the simulator can show.

## 4. Which approaches keep "no build step, staged tests, explainable rules", and which destroy them

### Takeaway
Targeted rules, a measuring and tuning harness, and predictive signals written as plain functions keep all three properties. Utility scoring keeps them at a cost in explanation. Lookahead by simulation and an opaque learned policy each break at least one, and a rewrite as a tree or planner puts the existing tests and replay record at risk while adding no information.

### Cited Findings
- The engine is one file in a shared global scope, with one seeded random stream, state saved and restored as JSON, and tests that replay six modes tick for tick. New CPU state must be plain data in `u.ai` or `S`, and randomness must come only from `rnd()`. **[Repository]** — brief (`00_brief.md`), "The game" and "Decisions the owner has already made"
- A CPU's think already draws from the shared random stream (`A.think = D.think + ((rnd() * 6) | 0)`), so anything that calls the decision code an extra time shifts every later random number in the match. **[Measured here]** — `js/game.js` line 2071
- The plan noise and personalities on the Rift come "from the match's seed through a hash, not the game's random numbers, so a seed still replays exactly". The project has already met and solved this problem once. **[Repository]** — `docs/DESIGN.md` line 280
- The project already scores options in four places: targets, moves by purpose, team plans (`bestPlan`), and upgrade picks (`moveWorth`). **[Repository]** — `docs/DESIGN.md` lines 247, 254, 264 and 280
- The design document already contains fog-fair information: each team keeps when it last saw each enemy. **[Repository]** — `docs/DESIGN.md` line 287; `js/game.js` line 1095 (`missing`)
- External reports that bear on the properties: utility numbers must be kept explainable by deliberate discipline; learned behaviour cannot be adjusted for one situation; search needs hand-written domain knowledge and a time budget. **[Published; summary only]** — sources as in section 2

### Inferences
**[Inference]** Property by property, for each candidate (A to G as defined in the brief):

| Candidate | No build step, no dependencies | Determinism and saves | Staged tests (one think, read the input) | Explainable in the design document |
|---|---|---|---|---|
| A. Targeted rules | Kept | Kept | Kept; one test for each rule | Kept; each rule is a sentence |
| B. Tuning and evaluation harness | Kept; it is a Node tool outside the game | Kept, provided any per-team override is plain data and is absent from shipped matches | Kept, but tests that sit near a threshold break when a tuned number moves | Kept for the rules; weakened for the numbers ("why 0.83?") unless tuned values are rounded and few |
| C. Utility scoring | Kept | Kept if ties are broken in a fixed order | Kept, but a failing test needs the scores printed to be understood | Weakened: "it goes home below 28%" becomes "it weighs health against..." |
| D. Predictive signals | Kept | Kept if each signal is a pure function of `S`, or cached in `S` as plain data; it must use last-seen positions to stay fair under fog | Kept and improved: a signal is a function that can be tested alone, as `fightPow` is | Kept if the signal is arithmetic a reader can follow (arrival time = distance ÷ speed); weaker for a grid of influence values |
| E. Lookahead by simulation | Kept in principle | At risk: a rollout must copy the whole state and must not draw from the match's random stream or leave any trace; the engine was not written to be run inside itself | Weakened: the answer depends on the whole engine, so any balance change moves CPU decisions everywhere and the replay record with them | Weakened: "it tries both and keeps the better" explains the method but predicts nothing |
| F. Tree or planner rewrite | Kept (an interpreter in plain JavaScript) | Kept if running state is plain data | At risk during the rewrite: all 36 tests and the replay record must be re-proved at once | Tree: about as now. Planner: weakened; "why" needs a plan trace |
| G. Learned component | Kept for running it (weights as a data file); training needs a pipeline that does not exist | Kept if the arithmetic avoids functions that differ between browsers | Weakened: tests can check outputs, not reasons | Destroyed for an opaque policy; kept only if it is a handful of fitted weights a reader can interpret |

- **[Inference]** Run-time cost on a phone is a real constraint only for E. A, C, D and G add arithmetic on at most ten units; F adds an interpreter; B adds nothing to the game.
- **[Inference]** A learned model small enough to explain (a few fitted weights for "who wins this fight") is not a separate architecture. It is candidate D's fight forecast with its numbers set by candidate B's harness.

### Gaps
- Recalled from memory and not verified here: the JavaScript standard leaves the results of several mathematical functions (powers, exponentials, and others) to the implementation, so they can differ between browser engines. If so, new curves built on them would be a risk to replays across devices that the engine may already carry elsewhere. Another researcher should check this against the standard and against what the engine uses now.
- I did not measure the time or size of a state snapshot, or the time of one engine tick, so the cost side of E is unquantified here.

## 5. The rubric, with weights, first-pass scores and what would change them

### Takeaway
On a rubric that weights the solo developer's costs and the project's working properties above raw expected effect, the order is: targeted rules with a proper measuring harness (B, 81 of 100), targeted rules alone (A, 78), predictive signals (D, 71), then a long gap to utility restructuring (C, 49), lookahead (E, 39), a learned component (G, 37) and a rewrite (F, 29). The order of the top three and the gap below them survive large changes to the weights.

### Cited Findings
- The facts the scores rest on are those cited in sections 1 to 4: the release history, the sorting of the eight weak spots by cause, the property table, and the external failure reports. Nothing new is cited in this section; everything below is my proposal and my judgement.
- The owner's fixed decisions, which act as constraints on every candidate: documented balance rules stay; CPU teammates play at the chosen difficulty; new smart behaviour applies on all three levels, with Easy kept easy by slow thinking, aim error and its damage cut; determinism and saves must survive. **[Repository]** — brief (`00_brief.md`)

### Inferences

**[Inference] Gates.** A candidate that fails any of these is out, whatever it scores:
1. `tests/save.test.js` still replays every mode tick for tick.
2. A think stays well inside the frame on the target phone. I propose one millisecond for a think as the working limit; it is unmeasured.
3. Each new rule can be stated in one or two sentences in the design document and staged in `tests/cpu.test.js`.
4. None of the owner's fixed decisions is touched.

On present knowledge E has not passed gate 2 and an opaque form of G fails gate 3.

**[Inference] Criteria and weights (100 in all).** Each is scored 0 to 5, where 5 is best (largest effect, lowest cost, least risk).

| Criterion | Weight | Why this weight |
|---|---|---|
| Expected effect on the measured weak spots | 25 | The largest single weight, but under a third, because only two of the eight weak spots are decision problems and the rest cannot be moved by any decision algorithm |
| Cost to build | 15 | One developer; a week spent on machinery is a week without a release |
| Cost to keep | 15 | Every balance patch, new Pokémon and new mode will pass through this code for years |
| Explainability and testability | 15 | A stated requirement of the owner, and the basis of the project's working method (measure, rule, test, document) |
| Risk to determinism and saves | 10 | Also a gate; the weight covers the remaining risk of subtle breaks |
| Reversibility | 10 | The record shows it is used: three experiments were taken out in two releases |
| Run-time cost on a phone | 5 | Low because all but one candidate are cheap; the gate handles the exception |
| Fit with the difficulty levels and the owner's decisions | 5 | Low because the decisions are constraints all candidates must meet; the weight covers side effects on the gaps between levels |

Build and keep together (30) outweigh effect (25) on purpose. That is the sceptic's position, and the sensitivity check below shows how far it matters.

**[Inference] First-pass scores.**

| Candidate | Effect (25) | Build (15) | Keep (15) | Explain, test (15) | Determinism (10) | Reversible (10) | Run time (5) | Difficulty fit (5) | Total of 100 |
|---|---|---|---|---|---|---|---|---|---|
| A. Keep the cascade, add targeted rules | 2 | 5 | 3 | 5 | 5 | 5 | 5 | 4 | **78** |
| B. A plus a tuning and evaluation harness | 3 | 4 | 4 | 4 | 5 | 5 | 5 | 5 | **81** |
| C. Utility scoring for individual decisions | 1 | 2 | 3 | 3 | 4 | 2 | 4 | 4 | **49** |
| D. Spatial and predictive signals | 3 | 3 | 4 | 4 | 4 | 4 | 4 | 3 | **71** |
| E. Lookahead by simulation for a few decisions | 2 | 1 | 2 | 2 | 2 | 3 | 1 | 3 | **39** |
| F. Behaviour tree, GOAP or HTN rewrite | 1 | 0 | 2 | 2 | 3 | 0 | 3 | 3 | **29** |
| G. A learned component | 2 | 1 | 1 | 1 | 3 | 3 | 4 | 2 | **37** |

**[Inference] Reasons for each score, and the evidence that would change it.**

- **A, effect 2.** Targeted rules moved their targets in v57 and v61 and failed to in v58 to v60. For the weak spots that remain, the recent record of "one more rule" is poor. Keep 3, not 5, because each rule adds an ordering dependency and the function already has 25 exits. Difficulty fit 4 because the v57 rules widened Normal's lead over Easy from about 80% to 90%. *Would rise* if a breakdown of the alone-knock-outs (section 6) points to a threshold or path error that one rule fixes. *Would fall* if the next two rules each break an unrelated staged test.
- **B, effect 3.** The harness itself fixes nothing in play, but it is the only candidate that addresses the difficulty gaps directly (a few numbers in `DIFF`, a clear target), it would settle whether weak spots 2 and 3 are real, and without it no other candidate's effect can be seen: the remaining gains are smaller than the present noise. Explainability 4 because tuned numbers lose their story. *Would fall* if an automated tuner is let loose on win rate: the Duel, ring and Survival results show it would rediscover exactly the behaviours the owner removed. The measuring half of B (paired comparisons, intervals, corrected measures) carries nearly all the value; the automatic search half is optional and is where the risk lies.
- **C, effect 1.** Re-expressing the same knowledge as scores adds no information, and nothing in the eight weak spots is traced to how options are arbitrated. The project already scores where options are comparable. Reversibility 2 because a restructure cannot be lifted out the way a rule can. *Would rise to about 64* if a count shows CPUs flip between going home and coming back often enough to explain knock-outs (about half of those knocked out alone "are already on their way home"), since smoother trade-offs are what scoring is for; or if the roster's growth calls for many per-Pokémon behaviours.
- **D, effect 3, with the widest uncertainty.** It aims at the one clear decision problem (caught alone), and possibly at ring time and at the "opens a fight" use of an Ultimate. Against it: the v60 fog rules were a first signal of this kind and moved the alone figure from 19% to 18%, which is nothing. Difficulty fit 3 because signals reward frequent thinking, as the v57 rules did. *Would rise to about 76* if an offline check shows an arrival-time signal would have warned of most alone-knock-outs a few seconds ahead at a tolerable rate of false alarms. *Would fall to A's level or below* if the signal fires as often in ordinary moments as before knock-outs, or if most alone-knock-outs turn out to be the last survivor of a lost team fight.
- **E, effect 2.** In principle it addresses fight-or-not, Ultimate timing and the Duel. Against it: the only strong external result says search pays at real-time budgets when it chooses among scripts; the rollouts would model enemies with the project's own scripts, which is the self-play trap; and the knock-out and damage estimates are already computed in closed form (`estDmg`, `fightPow`). Build 1 and run time 1 because the engine is not built to run inside itself. *Would rise to about 56* if an offline test with unlimited time shows that simulating "stay" against "leave" beats the present rule by a clear margin, and a tick costs little enough for a phone. *Would fall to nothing* if the unlimited version does not beat the rule: a budgeted version cannot do better.
- **F, effect 1, build 0, reversibility 0.** A rewrite gives the same inputs a new shape. I found no mechanism by which it moves any of the eight weak spots, and it puts the 36 tests and the replay record at risk all at once. A planner answers multi-step problems; the game's CPU decisions are almost all single-step, and the few sequences (a trip to the shop, gathering for a boss) are already handled by team calls. *Would rise* only if the verdict in section 3 changes, that is, if the cascade starts to show the functional signs of its limit.
- **G, effect 2.** There is no player data, only CPU-against-CPU matches, so anything learned is learned from the project's own scripts. Keep 1 because every balance change invalidates the training data. Explainability 1. *Would rise to about 55* if confined to fitting a handful of readable weights for the fight forecast, at which point it is B applied to D and no longer a separate candidate.

**[Inference] Sensitivity.** Raising the weight of effect from 25 to 45 (the others scaled down in proportion) gives B 75, A 68, D 68, C 41, E 39, G 38, F 27. Lowering it to 10 gives A 86, B 85, D 73, C 55, E 39, G 36, F 31. The top three and the gap below them hold in both; only the order within the top three moves. **[Arithmetic]** — weighted sums of the scores above.

**[Inference] Each candidate against each measured weak spot.** `++` likely to help, `+` may help, `0` no mechanism, `−` likely to make it worse, `?` unknown until measured.

| Weak spot | Kind of problem | A | B | C | D | E | F | G | Evidence that would change the row |
|---|---|---|---|---|---|---|---|---|---|
| 1. Knocked out alone against two or more (Rift 18%) | Decision; possibly missing information | + | 0 (needed to see any effect) | 0 or + | + to ++ | + | 0 | + | A breakdown of these knock-outs: last survivor of a lost fight, enemies arrived from out of sight, retreat started too late, or retreat started in time and failed |
| 2. Ultimate ready and unused (Rift 34%) | Mostly the measure: ready with an enemy within 600 is about 7.5% | 0 | ++ (correct the measure) | 0 | + | + | 0 | 0 | A count of moments when an Ultimate was ready, an enemy was in its reach, the rule said no, and a knock-out was then missed |
| 3. Coins unspent at the end (Rift 485) | Mostly the measure and the end of the match | 0 or + | ++ (correct the measure) | 0 | 0 | 0 | 0 | 0 | Coins held above the next step's price while safe; item tiers by a fixed minute |
| 4. Time on the ring (51%, aim 60%) | Decision, with an unknown ceiling | + | + (two thresholds to tune) | 0 | + | 0 | 0 | 0 | The share of living time spent walking back to the ring, which no rule can remove |
| 5. One-sided Rift matches (78%) | Balance rules, which are fixed | 0 or + (rules for the side behind) | 0 | 0 | − | − | 0 | − | Whether it shows in matches with a player at all; stronger play of any kind has so far made it worse |
| 6. Difficulty gaps (Hard over Normal 58%) | A few numbers; measured too loosely (47% to 68%) | 0 | ++ | 0 | − | − | 0 | − | More matches first; then whether the gap matters against a player, where Hard's dodging counts for more |
| 7. Duel: fighting on loses to walking home | A game rule (the base heals 24% a second); a trade the owner accepted | + | − if tuned on win rate | 0 | 0 | − | 0 | − | Only a change of the owner's mind or of the healing rule |
| 8. No Ultimates in Survival | The owner's difficulty decision | 0 | 0 | 0 | 0 | 0 | 0 | 0 | Only a change of the owner's mind; it was tried and it works |

**[Inference] Which are complementary and which are alternatives.**
- A is the base that everything else feeds. B's measuring half is a precondition for judging any of the others, including more of A.
- D is complementary to A and B: a signal is an input that a rule consumes and that the harness can calibrate.
- C is an alternative to A for the same code (two ways to arrange the same decisions), though it would combine with D, since signals can be considerations.
- E and D's closed-form forecast are alternatives for the same decisions (fight or not, when to leave). Choose one for each decision; D is the cheap one and should be tried first.
- F is an alternative to both A and C for the top-level flow, and excludes them.
- G is an alternative to hand-set numbers within A, C or D. In its only form that passes the gates, it merges into B and D.

**[Opinion] The cheapest thing that would work.** First mend the yardstick: correct the measures for weak spots 2 and 3, add paired comparisons with intervals, and break down weak spot 1. Then sweep `DIFF` for weak spot 6. Then build one predictive signal only if the breakdown of weak spot 1 says it would have helped. Leave weak spots 5, 7 and 8 as the decisions they are. On present evidence nothing justifies C, E, F or G.

### Gaps
- The scores are one sceptic's first pass. The effect scores for D and E have the least support and are the ones the experiments in section 6 are designed to settle.
- I have no measurement of a think's cost today, so the one-millisecond gate is a proposal and not a finding.
- I found no published rubric for choosing a game AI architecture to compare this one with; the Game AI Pro overview chapter may contain one and could not be opened.

## 6. The cheapest experiment for each candidate (a day or two each, with the existing simulator and measures)

### Takeaway
Every candidate has a test that needs no change to how the CPUs play: a breakdown, an offline check on recorded moments, or a one-parameter sweep. Three of them (for C, E and G) are designed so that the likely result is "stop", cheaply.

### Cited Findings
- The simulator runs CPU-only matches in Node with a difficulty for each side, counts events by reading the event list and sampling every 30 ticks, and prints the time each match took. **[Measured here]** — `tools/sim.js` lines 1 to 70
- State can be saved and restored exactly as JSON, and a single decision can be run on a staged state (`aiInput0(S, m)` with `m.ai.think = 0`). **[Repository]** — brief (`00_brief.md`); `tests/cpu.test.js` line 21
- Earlier comparisons in this project used 40 to 200 matches of new rules against old, and each line-up played from both sides for the difficulty check. **[Repository]** — commit messages for v59 and v61; `docs/DESIGN.md` line 320

### Inferences
**[Inference]** All of these are proposals. None was run. Researchers may not edit the repository, so each would be done by the owner or the main session, or in a scratch copy of `tools/sim.js`.

**Before any candidate: three corrections to the yardstick (half a day).**
1. Report the Ultimate measure as "ready with an enemy Pokémon within the Ultimate's reach", next to the present figure.
2. Report coins as "held above the price of the next step while out of danger", and item tiers at a fixed minute, next to the present figures.
3. Print a 95% interval beside every share and win rate. Run two identical teams over 200 matches in each mode once, to record how far each measure moves by chance alone.

| Candidate | Cheapest experiment | Time | The result that says stop | The result that says go on |
|---|---|---|---|---|
| A. Targeted rules | In the simulator's `watch`, split each alone-knock-out into: a teammate was knocked out within the last 5 seconds (a lost fight); the enemies were out of sight 3 seconds before; the victim was already retreating, and for how long; distance to its own tower. No change to play | 2 to 4 hours | Most are the last survivor of a lost fight: the 15% aim is not a decision problem | One class dominates and has an obvious rule (for example, retreat began under one second before the knock-out) |
| B. Harness | A per-team override of one named number, readable only by the simulator, and a paired comparison that plays each line-up from both sides and prints an interval. First use: sweep one `DIFF` value for Hard (its nerve, or its think interval) over three settings, 200 or more paired matches each | 1 to 2 days | The gap does not respond to the number, or its interval still spans 50% | A setting gives a Hard-over-Normal rate whose interval excludes 50% and sits where the owner wants it |
| C. Utility scoring | Rewrite one decision only, "going home", as a score over the same inputs, behind the per-team override. Check that the 36 staged tests pass, then compare over 200 or more paired matches: win rate, alone-knock-outs, and switches between retreating and returning each minute | 1 to 2 days | No measure moves beyond its interval, which is what the v59 precedent predicts; the restructure is then cosmetic | Fewer switches and fewer knock-outs while retreating, beyond the interval |
| D. Predictive signals | Offline, before touching the CPUs: in `watch`, compute the candidate signal (enemy strength that could reach this Pokémon sooner than it could reach its own tower, from last-seen positions) at 1, 2, 3 and 5 seconds before each alone-knock-out, and at the same number of random moments | Half a day to a day | The signal is as high at random moments as before knock-outs: it would not have warned | It separates the two clearly; then one rule that consumes it, behind the override, and a paired comparison |
| E. Lookahead | First the cost: milliseconds for one engine tick (from the simulator's own timing) and for one save and restore. Then an oracle with unlimited time, in Node only: at a few hundred recorded "fight or not" moments, restore the state twice, force "stay" in one and "leave" in the other, run 5 seconds, and compare who was knocked out | 1 to 2 days | The oracle agrees with the present rule nearly always, or disagrees without a better outcome; or a tick costs too much for a phone | The oracle beats the rule clearly and often, and the cost fits; only then consider a budgeted version for that one decision |
| F. Tree or planner rewrite | A paper test, since a rewrite adds no information and so cannot move a measure: write the "Going home" and "Fights" rules as a tree, and let the owner judge whether it reads better than the prose. If code is wanted, port only the King of the hill rules, the smallest self-contained piece, and compare line count and tests | 2 hours on paper; a day in code | The tree is no shorter or clearer, and behaviour is identical by construction | The owner finds the tree form clearly easier to read and extend |
| G. Learned component | Offline: log each fight's inputs to `fightPow` and who won, fit a logistic regression in plain JavaScript (about 30 lines, no dependencies), and compare its predictions with the present ratio on fights it was not fitted on | 1 to 2 days | It predicts no better than `fightPow` | It predicts clearly better; the result is then a set of corrected, readable weights for `fightPow`, shipped as numbers, not as a model |

- **[Inference]** For any comparison of win rates, about 200 paired matches detect a ten-point effect and about 800 a five-point effect (section 3). An experiment that cannot afford that many should be judged on a measure with more events for each match, such as knock-outs by class, and still with an interval.
- **[Inference]** After any tuned or new rule, re-run the three removed experiments' measures as a guard (duel length and time-outs, knock-outs fed at the ring, alone-knock-outs while two down), so that a later change does not bring back what was taken out.

### Gaps
- I did not measure how long a match takes to simulate, so I cannot turn "200 paired matches" into minutes. The brief's limits on computing meant no simulations were run for these notes.
- Whether a per-team override can be added without touching saved state needs a look at how `newMatch` and `snapshot` treat extra fields; I did not check.
- The oracle test for E assumes a restored state can be stepped with one unit's decision forced; the staged tests suggest so, but I did not try it.
