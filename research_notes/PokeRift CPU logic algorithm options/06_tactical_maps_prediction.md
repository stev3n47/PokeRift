# Spatial and predictive reasoning for the CPUs: influence and threat maps, unseen enemies, fight prediction (analytic and map-based models only)

How to read the labels. **[opened]** = I read the source itself in this session. **[summary]** = known only from a web-search result summary; the page itself was not opened, so wording and numbers are less certain. **[measured]** = measured here; the command is given. **[code]** = read in the repository. **Inference** = my own reasoning.

What could and could not be opened. Opened (downloaded with curl and read as text): three Game AI Pro chapters on gameaipro.com, two arXiv papers, the Wikipedia article on Lanchester's laws. Not opened: ojs.aaai.org and developer.valvesoftware.com answered with an automated-client check page, which I did not try to get past; the raw file of a community Dota API reference on GitHub was refused (403); cdn.aaai.org, ieeexplore, diva-portal, ifaamas.org, satirist.org, mid.gg, dignitas.gg and the other hosts are refused by the session's network. The shared web-search budget ran out part-way, so some planned searches (Dota retreat code, Heroes of Newerth bot code, Isla's update rule) were never run.

What was measured here, in one place (below: "the lone-knock-out measurement"). Nothing in the repository was changed; the scripts are copied at the end of this file and live in `/tmp/claude-0/s/211508069339/scratchpad/dr/06_tactical_maps/`. Nine CPU-only Rift matches (5 v 5, 15 minutes): six on Normal (seeds 1000 to 1005, the same line-ups as `node tools/sim.js --map rift --metrics 6 5 15 normal`) and three on Hard (seeds 1000 to 1002). Commands, run in the scratch folder: `node dump.js 0 3 normal <folder>/n`, `node dump.js 3 3 normal <folder>/n`, `node dump.js 0 3 hard <folder>/h`, then `node analyse.js . n,h`, `node analyse2.js . n,h`, `node analyse3.js . n,h`, `node analyse4.js . n,h`. `dump.js` records every half second where each Pokémon stood, whether the other team could see it (`m.vis`), its mode, walking speed and `fightPow`. Result: 169 knock-outs, of which 32 (19%) were "alone against two or more" at the last half-second sample before the knock-out (Normal 19 of 105 = 18%, Hard 13 of 64 = 20%; the brief's figures are 18% and 21%). Limits: 9 matches and 32 events is a small sample; distances are straight lines (walls and dashes ignored); "arrives" means within a nominal 300; "safe spot" means within 250 of the nearest own tower, core or base; CPU against CPU only, so nothing here says how a human ganking from the fog changes the shares; a rule that "would have fired" is not a knock-out avoided.

## 1. How are influence and threat maps built and used in shipped or published game AI, and what decisions do they drive?

### Takeaway
The published recipe is the same everywhere: a coarse grid (or a graph of places) per side, each unit stamps a precomputed fall-off shape, separate layers are kept (where a side can get to, what it can hit, structures) and combined only when a question is asked, the map is rebuilt from scratch about once a second, and it only informs a separate decision layer. The one shipped MOBA described in print (Paragon) dropped propagation altogether and used the map only to score candidate standing spots. With ten Pokémon this game can compute the same sums at a point on demand and needs no stored grid.

### Cited Findings
- Dave Mark's architecture was built for the prototypes of two large online role-playing games; the results he lists are positioning tanks between enemies and vulnerable allies, "determining the relative threat that an agent was under at a given moment", "determining safe locations to evade to or withdraw to", finding enemy clusters for area attacks, placing blocking spells, and keeping spacing from allies. **[opened]** — [Game AI Pro 2, ch. 30, "Modular Tactical Influence Maps"](https://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter30_Modular_Tactical_Influence_Maps.pdf)
- Resolution: each map is a regular square grid whose cells should be about "the minimum granularity that you would want characters to position at, target at" (1 m cells if characters should think in metres); a small change in cell size changes memory and time massively, and "there is no 'right answer'". **[opened]** — [Game AI Pro 2, ch. 30](https://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter30_Modular_Tactical_Influence_Maps.pdf)
- Layers: two base maps per faction. A "proximity map" shows not only where agents are but "where that agent could get to in a short period of time"; a "threat map" shows "what it could potentially threaten", shaped like the proximity map for melee and as "a ring of influence" for ranged units; threat from several agents adds up. **[opened]** — [Game AI Pro 2, ch. 30](https://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter30_Modular_Tactical_Influence_Maps.pdf)
- Cheap computation: influence is not propagated at run time; each agent stamps a precomputed, normalised template. The proximity template is a linear fall-off whose radius is how far the agent can move between updates (10 m/s and a 1 s refresh at 1 m cells gives a 21 by 21 template; one template per speed). The threat template uses a fourth-power curve so that threat is nearly flat over the range and drops only at its edge. A stronger agent's template is multiplied by its strength (three times as powerful stamps 3). **[opened]** — [Game AI Pro 2, ch. 30](https://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter30_Modular_Tactical_Influence_Maps.pdf)
- Update rate: "we updated tactical influence maps once per second"; not faster than every 0.5 s ("game characters will not need data much faster than that") and not slower than every 2 s; on each update the map is zeroed and re-stamped, nothing is carried over. **[opened]** — [Game AI Pro 2, ch. 30](https://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter30_Modular_Tactical_Influence_Maps.pdf)
- Decisions fed: the total enemy threat at the agent's own cell "can be used in decisions such as when to relocate to a safer position"; "movement to safer spot" takes the inverse of the enemy proximity (or threat) map around the agent, multiplies it by a template of how far the agent can move, and goes to the highest cell; "nearest battlefront location" multiplies the enemy and ally threat maps. These use a small temporary "working map" centred on the agent. **[opened]** — [Game AI Pro 2, ch. 30](https://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter30_Modular_Tactical_Influence_Maps.pdf)
- Alex Champandard's tutorial, in contrast, carries values over between updates: momentum (how much of the old value is kept; high keeps history and suits strategic maps), decay with distance, and an update rate of about 0.5 to 1 Hz for strategic maps; no influence map needs 30 updates a second. **[summary]** — [The Mechanics of Influence Mapping](http://aigamedev.com/open/tutorial/influence-map-mechanics/); [The Core Mechanics of Influence Mapping](https://www.gamedev.net/articles/programming/artificial-intelligence/the-core-mechanics-of-influence-mapping-r2799/)
- Shipped MOBA (Epic's Paragon), tactical layer: a "one-step influence map" on a 2D grid of 5 by 5 m cells (320 kB for the whole map), rebuilt from scratch regularly, with **no propagation** because of server cost: each hero's influence is applied to all cells within its primary ability's range, minions to their own cell only. "Propagated data would give us some knowledge regarding how the tactical situation may change, but in Paragon it changes all the time, so we went for a cheaper solution." **[opened]** — [Game AI Pro 3, ch. 32, "Paragon Bots: A Bag of Tricks"](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter32_Paragon_Bots_A_Bag_of_Tricks.pdf)
- Paragon, what the map drives: bot positioning in combat only. Ranged heroes keep away from enemy influence, melee heroes keep close, friendly influence marks safer spots. It enters as one more test in the engine's spatial query system, which scores and filters candidate destinations: "bots gained the power to avoid entering enemy towers' fire or running into groups of enemies and to pick locations close to friends". **[opened]** — [Game AI Pro 3, ch. 32](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter32_Paragon_Bots_A_Bag_of_Tricks.pdf)
- Paragon, towers: an enemy tower's influence is written into the map only while the tower has no minions to shoot, because a hero is safe in its range while minions are there; the cells a tower covers are computed once at the start. Long-lasting area attacks are stamped too; short ones are not, since a bot could not react. **[opened]** — [Game AI Pro 3, ch. 32](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter32_Paragon_Bots_A_Bag_of_Tricks.pdf)
- Paragon, strategic layer: "enemy presence" lives on a graph of lane and jungle places (the Objective Graph). What matters there is "what the 'combat potential' is or how 'in danger' a given area is"; each hero's and each minion wave's influence is applied at its nearest node and along edges by path cost; minion influence stays on lane nodes. Paths can then avoid nodes with high enemy influence, and each objective weighs enemy influence its own way (a tower defence takes it very seriously, an experience well ignores it). **[opened]** — [Game AI Pro 3, ch. 24, "Being Where It Counts"](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter24_Being_Where_It_Counts_Telling_Paragon_Bots_Where_to_Go.pdf)
- MOBA, academic: Silva and Chaimowicz built a League of Legends agent on a grid influence map (through a third-party bot interface). Enemy towers get two states (idle or aggressive), with positive influence while the tower is shooting something else and a tolerance that lets the agent step into tower range for a kill; they report trouble from low grid resolution and say kiting emerged from the map. I read the model sections, not the experiments in full. **[opened, in part]** — [On the Development of Intelligent Agents for MOBA Games](https://arxiv.org/pdf/1706.02789)
- Hagelbäck and Johansson's potential-field bots for a real-time strategy engine use three kinds of field (navigation, strategic, tactical). Their own conclusion in the first paper is that the bot did not reach the traditional bots' level in that test; a later full-game bot is reported to have done well in an open tournament without path-finding. Results not seen. **[summary]** — [AAMAS 2008 paper](https://www.ifaamas.org/Proceedings/aamas08/proceedings/pdf/paper/AAMAS08_0269.pdf); [The Rise of Potential Fields in Real Time Strategy Bots](https://www.diva-portal.org/smash/get/diva2:835991/FULLTEXT01.pdf)
- Killzone: destination and path are computed from dynamic information, including cover from several threats and lines of fire; "position evaluation" folds many inputs into one score over nearby waypoints; in the later games each bot has a primary and secondary threats and candidates are scored on nearness, cover from secondary threats and line of fire to the primary. **[summary]** — [Killzone's AI: dynamic procedural combat tactics](http://cse.unl.edu/~choueiry/Documents/straatman_remco_killzone_ai.pdf); [Verweij, MSc thesis](https://www.guerrilla-games.com/media/News/Files/VUA07_Verweij_Hierarchically-Layered-MP-Bot_System.pdf)
- StarCraft: influence maps were used to produce kiting in the Nova bot. **[summary]** — [Kiting in RTS Games Using Influence Maps](https://ojs.aaai.org/index.php/AIIDE/article/view/12544)
- This game already has two hand-made layers: paths go round the reach of enemy towers (`route` with `shy`), and standing in its own tower's reach counts 40% more in the fight sum. **[code]** — `docs/DESIGN.md`, "The way there" and "Fights"; `js/game.js` line 2100

### Inferences
- Size, if a grid were wanted: the Rift is 3,600 by 3,600 and Skirmish 3,600 by 1,000 (`js/maps.js`, **[code]**). At 100 a cell that is 1,296 and 360 cells. A radius-600 stamp covers about 113 cells, so ten Pokémon cost about 1,100 cell writes per layer per update; at one update a second this is far below a millisecond. Cost is not the obstacle. A second representation to keep readable, and to rebuild exactly after `restore`, is.
- Mark's proximity map is the important idea for this game, more than the grid: it stretches each unit's presence by how far it can move before the next update. `fightPow`'s fixed 600 radius is a threat map with no proximity part.
- With five enemy Pokémon, "danger at point p" is a sum of five terms. Evaluating it directly at 16 to 24 candidate points, as Paragon's spatial queries and Killzone's position evaluation do, costs a few hundred distance computations per think and stores nothing, so saves and determinism are untouched.
- Paragon's tower rule (a tower is dangerous only when it has no minions to shoot) is what this game already encodes by hand in "Enemy towers".
- Decisions these maps would feed here: how far forward a lone CPU may stand, which safe spot to run to, where to wait before a boss. The fight decision itself is a prediction question (section 4).

### Gaps
- No published timing for a MOBA bot's influence map beyond Paragon's memory figure.
- Hagelbäck's and Killzone's details were seen only as search summaries (hosts refused).
- The MOBA paper's experiment results were not read in full.

## 2. How do MOBA bots and human coaching material define "overextended", and is there a standard way to turn "enemies missing" into a danger number?

### Takeaway
No standard formula was found. Coaching material defines overextension by three things together: the wave pushed towards the enemy tower, enemies (above all the jungler) not visible, and no escape tool or teammate near. Paragon's bots define the right place to stand relative to a computed front line. In this game's CPU matches the knock-out risk of the same "alone against two visible enemies" state rises three- to four-fold with the walk to the nearest own tower, while the CPUs' retreat rate does not respond to that distance at all.

### Cited Findings
- Paragon computes "where the lane's combat is" per lane and team from living minions and standing towers (a Front-Line Manager fed by the influence-map build); ranged heroes stay a little behind the minion line, melee heroes at it. **[opened]** — [Game AI Pro 3, ch. 32](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter32_Paragon_Bots_A_Bag_of_Tricks.pdf)
- Coaching material (labelled as such, not research): overextending without knowing where the enemy jungler is "accounts for many early deaths"; when the jungler is unseen and the river ward is gone, "stop walking forward", last-hit from a safer position, let the wave come to you, and step up again once the jungler shows elsewhere. **[summary]** — [mid.gg minimap awareness guide](https://mid.gg/guides/minimap-awareness); [mid.gg wave management guide](https://mid.gg/guides/wave-management)
- Coaching material: a wave pushed far towards the enemy tower leaves the laner open to ganks; lacking an escape spell makes it worse; it is worst when your own jungler is on the other side of the map; giving up five minions is better than giving a knock-out. **[summary]** — [Dignitas, "A Fundamental Guide On Overextending and Cooldowns In Lane"](https://dignitas.gg/articles/blogs/League-of-Legends/14022/a-fundamental-guide-on-overextending-and-cooldowns-in-lane); [Mobalytics, playing from behind](https://mobalytics.gg/lol/guides/how-to-play-from-behind-as-a-mid-laner)
- Dota 2's bot interface gives a script, for each enemy hero, the last seen location and the seconds since it was seen (`GetHeroLastSeenInfo`); units in the fog cannot be queried. **[summary]** — [community API reference](https://github.com/shikyo13/Dota2AI/blob/main/docs/BOT_API_REFERENCE.md); [Valve wiki, Dota Bot Scripting](https://developer.valvesoftware.com/wiki/Dota_Bot_Scripting)
- This game's version: a team remembers the tick it last saw each enemy (`m.ls`) but not where; three or more standing enemies unseen for 10 s count as "missing", and then no boss is started, the split-pusher returns and a lone Pokémon on no call keeps to its own half. **[code]** — `js/game.js` lines 1087 to 1095, 1834 (`mia: 3, miaT: 10 * 60`), 2223; `docs/DESIGN.md`, "Out of sight"
- **[measured]** Where lone knock-outs happen: 25 of 32 on the victim's own half of the map; median distance to the nearest own tower, core or base 768 (a tower reaches 310). "Keeps to its own half" does not protect: the victims are on their own side but four to five seconds' walk from a tower. (`node analyse.js . n,h`)
- **[measured]** Same state, different distance to safety. Over 51,007 living samples (one a second, away from base), a CPU that is alone with two or more visible enemies within 600 is knocked out within 10 s in 6% of samples when under 2 s' walk from its own tower or base (n = 970), 16% at 2 to 4 s (n = 424), 23% at 4 to 6 s (n = 226) and 15% at 6 s or more (n = 186); the base rate is 3%. The share of those samples in which it is retreating is flat: 24%, 28%, 30%, 25%. (`node analyse2.js . n,h`)
- **[measured]** Median walking speed is 152 a second, so an enemy unseen for 10 s could have walked about 1,500, over 40% of the Rift's width. (`node analyse2.js . n,h`)

### Inferences
- A definition of "overextended" for this game from things the engine already has: *escape margin = (time until two enemies can be on me) minus (my walk to my nearest safe spot)*; negative means overextended. This is the coaching rule ("could they arrive before I am safe") made numeric, and it is Mark's proximity map read at one point. The measurement supports the walk-to-safety half of it directly.
- "Missing" as a number: no published standard. The nearest published building block is Dota's last seen place and time. The simplest fair number is, per unseen enemy, whether its last seen place is within (speed times seconds unseen) of me; measured here that is too blunt on its own (section 3).
- A front line per lane (Paragon) is a second cheap reference: "how far past the front line am I, and who could reach me there". The CPUs already farm behind their wave; what they lack is tying how far up they stand to who could arrive.

### Gaps
- No bot source code was read that computes an overextension or "missing" number; the Dota page is behind a bot check and the search for community retreat code never ran.
- The coaching sites are third-party guides seen only as summaries; their thresholds are rules of thumb.

## 3. What is known about tracking unseen enemies, and what is cheap enough for a phone?

### Takeaway
Three levels exist: last known position with time since seen; a probability spread over a grid or graph that diffuses with time and is cleared where you can see (Isla's occupancy maps); and particle or hidden-Markov models that move the guess along likely routes (StarCraft and Counter-Strike research, where they matched average human experts). The shipped MOBA in print did none of these: its bot commander saw every hero, and the occupancy idea was listed as future work. For this game, last seen place plus time is nearly free and save-safe; in CPU matches unseen attackers account for about one lone knock-out in six, so this is not where most of the 18% comes from.

### Cited Findings
- Paragon: "the Paragon AI Commander has perfect knowledge of all heroes' locations. Human players only know about enemy heroes that they have seen themselves or that have been sighted by the team. Although this is not completely fair, it helps compensate for other shortcomings". **[opened]** — [Game AI Pro 3, ch. 24](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter24_Being_Where_It_Counts_Telling_Paragon_Bots_Where_to_Go.pdf)
- The same chapter's proposed fix, not shipped: a visible hero marks its nearest graph node with probability 1; for an unseen hero, start from its last known node and, by the time since the sighting, spread to neighbouring nodes, with probability depending on graph distance and time passed, optionally biased by "currently hot locations" and where a hero would want to be, plus a diffusion step. "This whole idea is a variation of Occupancy Maps (Isla 2006)." **[opened]** — [Game AI Pro 3, ch. 24](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter24_Being_Where_It_Counts_Telling_Paragon_Bots_Where_to_Go.pdf)
- Isla's occupancy maps represent a target's position "not as a vector but as a discrete probability distribution over space"; searchers look in the likeliest cells first. Another paper describes the method as a grid of probabilities with diffusion, used in at least one shipped game. **[summary]** — [Third Eye Crime: Building a Stealth Game Around Occupancy Maps](https://cdn.aaai.org/ojs/12663/12663-52-16180-1-2-20201228.pdf); [Campbell and Verbrugge, Exploration in NetHack](https://arxiv.org/pdf/1711.03087)
- Weber, Mateas and Jhala track each previously seen StarCraft unit with a particle model whose parameters are learned from expert replays ("based on its trajectory and nearby chokepoints"); the learned model improved their bot's results over the default one. Margins not seen. **[summary]** — [A Particle Model for State Estimation in Real-Time Strategy Games](https://ojs.aaai.org/index.php/AIIDE/article/view/12424)
- Hladky and Bulitko evaluated hidden semi-Markov models and particle filters for predicting unseen opponents in Counter-Strike: Source: similar or better accuracy than the average human expert, with more human-like mistakes than a perfect predictor. **[summary]** — [IEEE CIG 2008](https://ieeexplore.ieee.org/document/5035619/)
- Dota 2 gives bot scripts the last seen location and time per enemy hero and nothing else about heroes in the fog. **[summary]** — [community API reference](https://github.com/shikyo13/Dota2AI/blob/main/docs/BOT_API_REFERENCE.md)
- **[measured]** How much of the problem is unseen enemies. For each of the 32 lone knock-outs, looking back: 4 s before, 19 victims already had two or more visible enemies within 600; in 8 more the attackers it lacked were visible to its team elsewhere on the map; in 5 a needed attacker was unseen. At 6 s before: 17, 10 and 5. At 8 s before (n = 29): 13, 8 and 8. At 2 s: 27, 3 and 2. (`node analyse.js . n,h`)
- **[measured]** Reachability alone is blunt. The test "two enemies could arrive before I reach safety and no teammate before them", counting only visible enemies, is true in 7.2% of living samples (a knock-out within 10 s follows in 12% of them). Counting unseen enemies too, by how far each could have walked from where it was last seen (a respawn counts as seen at its base), it is true in 19.2% of samples and only 7% of those end in a knock-out. It does warn earlier: true at some point in the 12 s before all 32 lone knock-outs, a median 8.5 s ahead, and early enough to walk to safety in 24 of 32 (against 18 of 32 for visible enemies only). (`node analyse2.js . n,h`)
- The v60 team rule on missing enemies hardly moved the lone-knock-out share (19% before, 18% after, in 30 matches). **[code]** — `docs/DESIGN.md`, "What the numbers say"

### Inferences
- Cheapest useful step: store where each enemy was last seen, next to the tick the engine already stores (`ls`). Two numbers per Pokémon per team, plain data in `S`, set in `updateVision`. Reach radius and "could be here in N seconds" are derived on demand, so saves stay small and exact. This is exactly the information Dota hands its bots.
- An occupancy grid is affordable in time (five enemies times 1,296 cells once a second) but it is history-dependent state: it must be saved (about 13,000 numbers for both teams) or made exactly recomputable. Paragon's graph version would be far smaller (a few dozen nodes per enemy) and is the form that would fit here if one were ever wanted. A particle filter must save its particles and draw from `rnd()`, which changes the random stream. All are a subsystem to explain, and on the measured shares they address at most about a sixth of lone knock-outs between CPUs.
- Against a human who ganks from the fog the unseen share is probably higher than between CPUs, which walk in the open and gank by a call. That is a guess; it was not measured.
- To make reachability less blunt without a filter, weight each unseen enemy by slack: one that would have had to walk straight at me for all of its unseen time counts for little, one that could be here with time to spare counts for more, none for as much as a visible one. This is my own construction, close in spirit to the Paragon proposal, not a published formula.
- The Paragon passage is also a fairness reference: a shipped MOBA let bots see through the fog and said so. This game's CPUs already play by what their team sees, which is the stricter choice; nothing here suggests relaxing it.

### Gaps
- Isla's update rule (spread to neighbours, clear the cells in view, renormalise; collapse to one cell on a sighting) is how I remember the method; neither his 2006 chapter nor the 2013 paper could be opened.
- Weber's margin (I recall about 10% over baselines) and Hladky's numbers were not confirmed.
- I recall Valve's bot interface also offering a "potential location" value for unseen heroes and avoidance zones; not confirmed (bot check on the wiki).
- No published MOBA bot that ships a particle filter or occupancy map for heroes was found.

## 4. Fight prediction: how good are Lanchester-type and time-to-kill models, how are burst, healing, towers and unequal arrival handled, and what do MOBA bot scripts use?

### Takeaway
On StarCraft replays, closed-form models predicted the winner of a fight in 93.6 to 94.1% of cases, against 84.7 to 88.0% for a hand-written unit-by-unit simulator and 90.4 to 93.2% for a one-line health-times-damage evaluation, at about one twentieth to one hundredth of the simulator's time. Those figures cover only fights that ran until one side was destroyed; most recorded fights ended because reinforcements arrived, and those were left out. Position, arrival time, casters and healing are outside the models; bot authors add them by hand. This game's `fightPow` is a linear sum of health-like strength within 600: no damage term, no extra weight for numbers, no arrival time.

### Cited Findings
- Lanchester's linear law holds when each fighter can engage only one opponent at a time (or for unaimed fire); the square law holds for aimed fire where everyone can shoot at anyone, and there "it requires an N-squared-fold increase in quality to compensate for an N-fold decrease in quantity"; "to take into account that to some extent both linear and the square apply often, an exponent of 1.5 is used". **[opened]** — [Wikipedia, Lanchester's laws](https://en.wikipedia.org/wiki/Lanchester%27s_laws)
- Uriarte and Ontañón, three closed-form models. TS-Lanchester²: the square law with a target ordering, survivors from the square-root formula. Sustained: each side's time to destroy the other is the other's total health divided by its own total damage per frame, t(A,B) = HP(A) / DPF(B), assuming damage does not drop as units die. Decreasing: units are killed one at a time in the order a target selection policy gives, and the killed side's damage drops each time. **[opened]** — [Combat Models for RTS Games (arXiv 1605.05305)](https://arxiv.org/pdf/1605.05305)
- Their test set: 600 replays gave 140,797 combats, of which "99,598 combats ended by reinforcement", 40,820 "in peace", 11,454 "with one army destroyed" and 653 by the game ending (as printed; the four add up to more than the total). "We only used the subset of combats that ended with one army destroyed": after filtering, 6,066 combats, 9.4 units on average, 170 frames long on average. **[opened]** — [Combat Models for RTS Games](https://arxiv.org/pdf/1605.05305)
- Winner prediction on those 6,066 combats (and on the 4,558 the simulator supports): TS-Lanchester² 94.10% (94.45%), Sustained 93.60% (94.12%), Decreasing 93.55% (93.92%), with damage figures taken from the game's data; with damage figures learned from replays, 90.4 to 91.2% (91.1 to 92.3%). Static evaluations of the starting position: LTD 90.37% (91.82%), LTD2 92.09% (93.22%). The simulator SparCraft with six scripted behaviours: 84.69 to 88.02%. "All our models achieved a higher winner prediction accuracy than SparCraft." **[opened]** — [Combat Models for RTS Games, Table II](https://arxiv.org/pdf/1605.05305)
- Predicting what is left: similarity to the real end state 0.90 to 0.92 for the three models (game-data damage figures) against 0.85 to 0.87 for SparCraft; time to run every combat in the set 0.0055 to 0.0096 s against 0.19 to 0.77 s. Target selection only matters for the Decreasing model when predicting the winner; the best overall was TS-Lanchester² with a learned target order. **[opened]** — [Combat Models for RTS Games, Table III](https://arxiv.org/pdf/1605.05305)
- The same paper notes that an earlier square-law model (Soemers) was reformulated "in order to support army reinforcements", and that SparCraft does not support spell casters or transports. **[opened]** — [Combat Models for RTS Games](https://arxiv.org/pdf/1605.05305)
- Stanescu, Barriga and Buro replaced a StarCraft bot's simulation-based attack-or-retreat decision with a Lanchester model whose unit strengths are fitted by maximum likelihood from up to 500 simulated battles; an exponent of about 1.56 fitted best. The bot is reported to win 60% against the original simulation-based bot; another summary reads the 60% as against top competition bots, a 6-point gain. The summaries conflict on that. **[summary]** — [Using Lanchester Attrition Laws for Combat Prediction in StarCraft](https://ojs.aaai.org/index.php/AIIDE/article/view/12780); [ResearchGate copy](https://www.researchgate.net/publication/285588866_Using_Lanchester_Attrition_Laws_for_Combat_Prediction_in_StarCraft)
- Arrival time in practice: the combat estimator of a strong StarCraft bot (MCRS) sizes up a fight from one seed unit's point of view and factors in damage per second, health, armour, **time to reach engagement range** and high ground, and decides itself which units belong to the fight. **[summary]** — [bot author's blog, "MCRS and TorchCraftAI"](http://satirist.org/ai/starcraft/blog/archives/707-MCRS-and-TorchCraftAI.html)
- Separate thresholds in practice: one bot lowers the bar for continuing a fight for a few seconds after choosing to attack and raises it after retreating ("good results but a bit magical"); another uses engage and retreat thresholds per match-up (1.4 and 1.0, 1.4 and 0.8, 1.3 and 0.7). **[summary]** — [blog discussion](http://satirist.org/ai/starcraft/blog/archives/1069-movement-simulation.html); [bot pull request](https://github.com/BradEwing/InfestedArtosis/pull/394)
- Dota 2 bot interface: `GetEstimatedDamageToTarget` estimates the damage one unit can do to another over a given time; for allies it respects mana and cooldowns, for enemies it assumes everything is available, and it "uses no positional/situation info". **[summary]** — [ModDota bot documentation](https://docs.moddota.com/lua_bots/)
- This game's rule: a side's strength is the sum of `fightPow` (health and shield, times 1 + 0.1 a level, times 1 + 0.03 an item tier, times 1.2 with the Ultimate ready, times 0.85 with moves on cooldown) over itself, 0.75 of each teammate within 600 that is not retreating, and every visible enemy within 600; times 1.4 in its own tower's reach; it fights at about 85% of theirs times nerve, and gives ground when they are more than twice as strong. **[code]** — `js/game.js` lines 2049 to 2052, 2092 to 2100, 2160; `docs/DESIGN.md`, "Fights"
- **[measured]** How well the current quantities predict a knock-out within 10 s (51,007 living samples; base rate 3%). Strength ratio theirs to ours within 600, samples with an enemy near: under 0.85, 3% (n = 19,683); 0.85 to 1.18, 4% (n = 3,306); 1.18 to 2, 6% (n = 4,592); over 2, 14% (n = 3,410). Plain head count within 600 (visible enemies minus own side): one fewer or less, 2% (77.2% of samples); equal, 5% (16.9%); one more, 10% (4.4%); two or more extra, 20% (1.5%). (`node analyse.js . n,h`)
- **[measured]** Counting who arrives within 4 s instead of who is within 600 (visible enemies only) does not sharpen that table (two or more extra: 13%, 2.5% of samples; strength version over 2: 10%, n = 4,693) but it sees trouble sooner: before the 32 lone knock-outs, "alone against two visible within 600" was true 4 s ahead in 11 cases and 6 s ahead in 7, while "two visible enemies arrive before I reach safety, no teammate before them" was true in 17 and 13; median earliest warning 5.5 s against 3.0 s. (`node analyse.js . n,h`, `node analyse2.js . n,h`)
- **[measured]** The strength sum usually already knew. In the lone knock-outs the theirs-to-ours ratio within 600 was over 2 in 17 of 32 cases 4 s before and in 9 of 32 6 s before; between 1.18 and 2 in 4 and 8; no visible enemy within 600 in 6 and 9. Health was still above 45% in 28 of 32 at 4 s. (`node analyse3.js . n,h`)
- **[measured]** Half of "alone" is the end of a group fight: 8 s before, 15 of 29 victims had a teammate within 600; in 7 a teammate was knocked out first and in 11 one walked away alive (both can be true). At 4 s before, 11 of 32 still had one. 14 of the 32 were knocked out by exactly two enemies, 18 by three or more. (`node analyse3.js . n,h`)

### Inferences
- `fightPow` is a linear law: two equal enemies count twice one. Moves and ranged attacks here are aimed fire, the square-law case. With the published exponents, two equal enemies are worth about 2^1.5 = 2.8 to 2^1.56 = 2.9 times one (4 times under the pure square law). Worked example: a lone CPU with twice the health of each of two attackers and the same damage scores "even" in `fightPow`, yet while it knocks out the first, both hit it, and it falls at the same moment with one attacker untouched.
- The smallest analytic repair is the Sustained comparison: (their summed health ÷ our summed damage rate) against (our summed health ÷ their summed damage rate). It is two sums the game nearly has (`fightPow` is the health side, `estDmg` gives damage), it rewards numbers by itself, and in the published test it was within half a point of the best model. Cruder still: raise each side's head count to a power of about 0.5 as a multiplier.
- The published accuracy does not transfer as a number: it is for fights to destruction with no reinforcements, about one recorded combat in twelve. In a MOBA, as in that dataset, most fights are changed by who arrives. That is the strongest published argument for adding arrival time before refining the who-wins formula.
- Applied to the lone knock-outs: the cases in the "1.18 to 2" band (8 of 32 six seconds before, 4 of 32 four seconds before) are the ones a superlinear count would move into "more than twice as strong", where the CPU leaves instead of backing off while hitting back. That bounds what a better who-wins formula can do for this metric at about a quarter of the cases. The larger part is leaving in time (section 5).
- Burst and crowd control: the closed-form models have no answer (the paper's simulator baseline does not even support casters); practice is to fold them into unit strength, which is what "Ultimate ready counts a fifth more" does. A time-to-kill check makes burst explicit: if their ready moves plus two basic attacks exceed my health, the sums do not matter. The CPUs compute this for their own finishing; the mirror image, "can they finish me before I reach safety", is missing.
- Healing: in a duration model healing is negative damage on the healed side. The Duel problem in the brief (the base heals 24% a second) is a case where the place decides the fight, not the strength.
- Towers: the game multiplies its own side by 1.4 under its tower. In a duration model the tower is a unit with a damage rate and no health to lose; Paragon's rule adds that it only counts when it has no minions to shoot. No published number for a tower's weight was found.
- Unequal arrival: weight each Pokémon's strength by max(0, 1 − arrival time ÷ expected fight length), both sides, visible enemies only. This is the MCRS idea in one line; the weight's shape is my choice.
- A fitted predictor needs no learning at run time: the calibration tables above are one already. Fitting `fightPow`'s weights and a count exponent to knock-outs logged from `tools/sim.js`, as Stanescu fitted unit strengths from simulated battles, would give a short table the owner can read. Risk: it learns the current CPUs' habits and must be refitted when they change. In the published test, learned damage figures did 3 points worse than the game's own data, so fit only what the data files do not already say.

### Gaps
- Stanescu's paper could not be opened (bot check), so its accuracy table and the meaning of the 60% remain unconfirmed.
- No analytic fight predictor for a MOBA was found in print, and no Dota or League bot code for "can I win this fight" was read; the Dota items are API descriptions from summaries.
- Nothing published was found on how defensive structures change Lanchester-type predictions in games.
- Not measured here: whether a superlinear or damage-based `fightPow` changes who wins matches. That needs the engine changed, which the read-only rule excludes.

## 5. Retreat decisions: is there published guidance on leaving early enough?

### Takeaway
No formula was found in print. What exists: Mark's maps answer "when to relocate" from threat at the agent's cell and pick the safest reachable cell; Paragon's paths avoid nodes with high enemy presence; StarCraft bot authors estimate the retreat itself and keep a lower threshold for leaving than for engaging, and report the failure mode (a retreat that looks hopeless makes the bot fight on). The measurement says the CPUs' health thresholds fire about two seconds before the knock-out with a five-second walk ahead, so the missing rule compares time to safety with time left, before the damage starts.

### Cited Findings
- Total enemy threat at the agent's own cell "can be used in decisions such as when to relocate to a safer position", and the destination is the highest cell of (inverse enemy threat) times (how far I can move). **[opened]** — [Game AI Pro 2, ch. 30](https://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter30_Modular_Tactical_Influence_Maps.pdf)
- Paragon: with danger on the graph, "strategically smart paths can be found", for instance by a search heuristic that avoids "bad" nodes "such as those with high enemy influence". **[opened]** — [Game AI Pro 3, ch. 24](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter24_Being_Where_It_Counts_Telling_Paragon_Bots_Where_to_Go.pdf)
- StarCraft bot authors describe running a short retreat estimate beside the combat estimate, counting a retreat as successful if the fleeing units lose less than a set share; one warns that a fixed time horizon "would make the bot retreat far too soon", another that armies "would see a retreat simulation where everyone dies and decide it was better to suicide into fights". Blog and comments, not a paper. **[summary]** — [blog, "movement simulation"](http://satirist.org/ai/starcraft/blog/archives/1069-movement-simulation.html)
- Separate engage and leave thresholds (for example engage above 1.4, leave below 0.8) stop a unit flipping between the two. **[summary]** — [bot pull request](https://github.com/BradEwing/InfestedArtosis/pull/394)
- Coaching material: step back before the gank, not during it. **[summary]** — [mid.gg minimap awareness guide](https://mid.gg/guides/minimap-awareness)
- This game's retreat triggers are health thresholds: below 28%; below 45% with two or more enemies in sight; below 60% with an enemy tower aiming; below half beside a much stronger side; 30% lost in two seconds while below 70%. **[code]** — `docs/DESIGN.md`, "Going home"
- **[measured]** When the fatal retreat begins. 30 of the 32 lone victims were in retreat mode at the last sample, but only 17 were 2 s before, 9 at 4 s and 8 at 6 s. (The design document's "about half are already on their way home" matches the 2 s figure.) Those 30 retreats began a median 2.0 s before the knock-out (Normal 1.5 s, Hard 3.0 s), at a median 49% health, with a median 3 visible enemies within 600 (Normal 2), and a median 5.3 s walk from the nearest own tower or base. (`node analyse.js . n,h`)
- **[measured]** How fast it goes: median health 97% at 6 s before, 87% at 4 s, 60% at 2 s; over the last 2 s the median victim loses 30% of full health a second. A threshold at 45% therefore leaves about a second and a half. (`node analyse.js . n,h`, `node analyse4.js . n,h`)
- **[measured]** They do not get nearer to safety while it builds: the median walk to the nearest own tower or base is 4.8 s at 8 s before, 4.5 s at 6 s, 4.3 s at 4 s and 4.2 s at 2 s. (`node analyse.js . n,h`)
- **[measured]** Cut off. An eventual attacker stood nearer to the victim's nearest safe spot than the victim itself in 12 of 32 cases 6 s before, 14 at 4 s and 21 at 2 s; another safe spot at most 1.5 times as far with no attacker nearer existed in only 4 or 5 of those. An attacker walked more than 5% faster than the victim in 18 to 22 of 32. (`node analyse4.js . n,h`)
- **[measured]** How early simple tests would have warned, and what they cost. "Alone against two visible within 600": true at some point in the last 12 s in 31 of 32, median earliest 3.0 s ahead, early enough for the walk in 15; true in 3.5% of all living samples, of which 11% end in a knock-out within 10 s. "Two visible enemies arrive before I reach safety, no teammate before them": 31 of 32, median 5.5 s ahead, early enough in 18; true in 7.0 to 7.2% of samples, 12% knocked out. The same with a 1.5 s margin: 30 of 32, 4.5 s, early enough in 16; 4.6% of samples, 14%. (`node analyse2.js . n,h`)

### Inferences
- Health thresholds are the wrong kind of trigger against two or more attackers: at 30% of health a second, any threshold near half is reached with under two seconds left, and the median walk is over four. A trigger on position and arrival (the escape margin of section 2) fires 2.5 s sooner at the median with about the same precision.
- No simple trigger is precise: about seven in eight firings are not followed by a knock-out. So the response should be cheap and graded, not "go home": while the margin is negative, a lone CPU stands no further forward than where the margin would be zero (a leash towards its tower), keeps its dash for leaving, and runs outright only when the strength sum is also against it. A leash costs seconds of farming; a walk home costs twenty. The StarCraft authors' warning ("retreat far too soon") is the same point.
- Since attackers are often already between the victim and its nearest tower, the safe spot should be chosen by margin too (the tower I can reach before they can), not by distance. Such an alternative rarely existed once the attackers were close, which again says the decision has to come earlier. A danger-weighted path search is not needed for this; choosing among the few towers is enough.
- Hysteresis belongs with it: once it has left on a negative margin, it does not turn round until the margin is clearly positive.
- "Leave when the teammate leaves": half the lone victims had company eight seconds earlier. The fight sum already drops a retreating teammate; what is missing is that the partner's leaving also restarts the victim's own margin, now computed alone. This fits the owner's earlier finding that survivors going back one by one were knocked out alone more often.

### Gaps
- No published source states escape-time reasoning for a MOBA or shooter bot as a rule; calling it "published guidance" would be too strong. It is coaching advice and bot-author practice.
- Whether a leash lowers lone knock-outs without costing farm, levels or wins was not tested (read-only repository). Its cost side is measured (about 7% of living time on a shorter leash); its benefit is an upper bound, 18 of 32 lone knock-outs "warned in time", not a result.
- Why the CPUs do not close the distance to their tower while "giving ground" (slows, kiting steps, stopping to shoot, faster chasers) was not examined.

## 6. For this game: what do these techniques add to `fightPow`, and which additions are small?

### Takeaway
Ranked by what the measurement supports: (1) escape time, used as a leash and as part of the retreat trigger, is the largest lever and a small change; (2) arrival times for visible enemies beyond 600 give earlier warning in a quarter to a third of cases and are a small change; (3) letting numbers count more than linearly is a few lines and addresses about a quarter; (4) remembering where enemies were last seen is small but addresses about a sixth between CPUs. Stored grids, occupancy maps and particle filters are not worth their cost here.

### Cited Findings
- **[measured]** What the CPU could know before the 32 lone knock-outs (4 s and 6 s before): two or more visible enemies already within 600, 19 and 17; the missing attackers visible elsewhere, 8 and 10; an attacker unseen, 5 and 5. (`node analyse.js . n,h`)
- **[measured]** What it did with it: retreating in 9 and 8 of 32; strength sum already more than twice against it in 17 and 9; a median 4.3 to 4.5 s walk from safety and not closing. (`node analyse.js . n,h`, `node analyse3.js . n,h`)
- **[measured]** Risk in the same state triples to quadruples with the walk to safety (6% under 2 s; 16% at 2 to 4 s; 23% at 4 to 6 s) while the retreat rate stays at 24 to 30%. (`node analyse2.js . n,h`)
- Published support for each addition: presence stretched by how far a unit can move before the next update **[opened]** — [Game AI Pro 2, ch. 30](https://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter30_Modular_Tactical_Influence_Maps.pdf); candidate spots scored by enemy and friendly influence, no propagation, in a shipped MOBA **[opened]** — [Game AI Pro 3, ch. 32](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter32_Paragon_Bots_A_Bag_of_Tricks.pdf); health-over-damage duration models at 93.6% against a simulator's 84.7 to 88.0%, and most fights ending by reinforcement **[opened]** — [Combat Models for RTS Games](https://arxiv.org/pdf/1605.05305); exponents of 1.5 on numbers **[opened]** — [Wikipedia, Lanchester's laws](https://en.wikipedia.org/wiki/Lanchester%27s_laws); time to reach the fight inside the strength estimate **[summary]** — [blog](http://satirist.org/ai/starcraft/blog/archives/707-MCRS-and-TorchCraftAI.html); last seen place and time as the fog primitive, with spreading by time as future work in a shipped MOBA **[opened]** — [Game AI Pro 3, ch. 24](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter24_Being_Where_It_Counts_Telling_Paragon_Bots_Where_to_Go.pdf)

### Inferences
What each technique adds that `fightPow` lacks, its size, and my judgement. Sizes are estimates from reading `aiInput0`; none was built.

| Addition | What it adds | Size and state | Evidence here | Judgement |
|---|---|---|---|---|
| Escape margin (walk to a safe spot against the time two enemies need to arrive, or against health ÷ their damage rate) | When to leave, how far forward to stand, which tower to run to | One function of distances and `walkSpeed`; no stored state; one sentence to explain | Risk 6% → 23% with distance at equal numbers; retreats start 2 s before the knock-out with a 5 s walk; warned in time 18 of 32 against 15 | Do first. A leash for a lone CPU; a retreat trigger only together with the strength sum |
| Arrival-time weighting in the strength sums (both sides, visible enemies) | Enemies outside 600 who will be there in seconds; teammates who will not | A weight in the existing loop; no state | The missing attackers were visible elsewhere in 8 to 10 of 32; warning 5.5 s ahead against 3.0 s; not sharper as a predictor | Small; do with the first |
| Numbers count more than linearly (head count to a power, or health-sum ÷ damage-sum durations) | Focus fire: one against two is not "twice" | A line for the exponent; the duration form needs a damage rate per Pokémon from `estDmg` | 4 to 8 of 32 sat in the "1.18 to 2" band | Small; try the exponent first; check King of the hill and Duel, where bolder or shyer fighting has cost wins before |
| Leave threshold apart from engage threshold; leave with the teammate | No flip-flop; no last one out | A remembered decision tick in `u.ai` | 15 of 29 had a teammate 8 s before | Small |
| Last seen place per enemy (beside `ls`) and a slack-weighted "could be here" count | The unseen jungler; walking into three missing enemies | Two numbers per Pokémon per team in `S`; danger derived | Unseen attackers in 5 of 32; reachability alone true 19% of the time at 7% precision | Small to add, modest gain between CPUs, probably more against a human; use it only to shorten the leash, never to send a CPU home |
| Scoring 16 to 24 candidate spots by a danger sum at a point | Where to stand, wait, farm; which spot to retreat to | A scoring function and a candidate generator; no state | Not measured; it is how Paragon used its map | Medium; only if the leash proves too crude |
| Stored grid influence maps, potential-field movement | The same, plus paths by danger | New subsystem; rebuild after restore | Not measured | Not now: ten Pokémon do not need a grid, and field-following movement is hard to explain and to test one moment at a time |
| Occupancy grid, graph spreading or particle filter for the fog | Probable positions of unseen enemies | History-dependent state to save; particles would draw from `rnd()` | Bounded by the unseen share above | No. If ever, the graph form over lane and jungle places |
| Fitted fight predictor (weights from logged simulator matches) | A better-calibrated chance of losing a fight | An offline script; a short weight table in the code | The current ratio only separates above 2 (14% against 3 to 6%) | Medium; later, once the rules above settle, since it must be refitted when behaviour changes |

- Fairness and fun: every small addition uses only what a human on that team could see (visible enemies, own team, last seen places), so the CPUs still do not see through the fog. They become harder to catch alone, not stronger in a straight fight. A CPU that is never caught is less fun to hunt; difficulty still differs through think interval, and the leash length can take the difficulty's and the team personality's nerve, as the fight threshold does.
- Cost on a phone: the first five rows are loops over at most ten Pokémon and about twenty structures per think, the same order as the existing `fightPow` sums.
- The measured bounds are not additive, and "warned in time" is not "saved". Reaching the owner's 15% from 18% needs about one lone knock-out in five avoided, which is inside what the first two rows could plausibly deliver. That is a judgement, to be settled with `node tools/sim.js --map rift --metrics`.
- Side effect to watch: a leash applies to both teams alike, so it may slow matches without easing the one-sidedness in the brief (the side ahead takes 78% of knock-outs). Not measured.

### Gaps
- None of the additions was implemented or tested; each judgement is an inference from a look-back measurement on 32 events and from published practice, mostly in other genres.
- Skirmish, King of the hill and Duel were not measured; the escape margin depends on towers and distance, which Skirmish has less of.
- Primary sources still unopened: Stanescu et al. (Lanchester in StarCraft), Isla (occupancy maps), Weber et al. (particle model), Hladky and Bulitko, Hagelbäck, Killzone, the Valve bot scripting page and all coaching pages. What is said about them above rests on search summaries.

### Measurement scripts (copies of the scratch files, so the numbers can be reproduced)

Run from any folder outside the repository; they read the engine from `/home/user/PokeRift/js` and write only where told. `dump.js` plays the matches (about 40 s each); the `analyse*.js` files only read its JSON output.

`dump.js`

```js
// Scratch measurement (research only, nothing in the repository is changed): plays CPU-only Rift matches exactly as
// tools/sim.js does (same seeds, same picks) and writes, twice a second, where every Pokémon stood, whether the other
// team could see it, its mode and strength, plus every knock-out. analyse.js reads the files.
//   node dump.js <firstMatch> <count> <difficulty> <outPrefix>
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = '/home/user/PokeRift';
const ctx = { console: console, Math: Math, Object: Object, JSON: JSON, Set: Set, Map: Map, module: { exports: {} } };
vm.createContext(ctx);
['data.js', 'abilities.js', 'maps.js', 'game.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'), ctx, { filename: f }));
const G = ctx.module.exports, get = name => vm.runInContext(name, ctx);
const first = +process.argv[2] || 0, count = +process.argv[3] || 1, diff = process.argv[4] || 'normal', out = process.argv[5] || 'run';
const size = 5, minutes = 15;
const pick = r => { const b = G.BASES[Math.floor(r() * G.BASES.length)]; return { base: b.dex, path: Math.floor(r() * G.linePaths(b.dex).length) }; };
let s0 = 7; const r = () => { s0 = (s0 * 16807) % 2147483647; return s0 / 2147483647; };
const fightPow = get('fightPow'), walkSpeed = get('walkSpeed');
const rd = v => Math.round(v);
for (let n = 0; n < first + count; n++) {
  const blue = [], red = []; for (let i = 0; i < size; i++) { blue.push(pick(r)); red.push(pick(r)); } // the picks advance as in sim.js even for skipped matches
  if (n < first) continue;
  const S = G.newMatch({ blue, red, human: -1, diff, minutes, map: 'rift', mode: '', seed: 1000 + n });
  const MAP = get('MAP'), t0 = Date.now();
  const rec = { n, diff, bases: MAP.bases.map(b => ({ x: b.x, y: b.y })), baseR: MAP.baseR, structs: S.structs.map(s => ({ team: s.team, k: s.k, x: rd(s.x), y: rd(s.y), deadAt: -1 })), snaps: [], kos: [], ids: S.mons.map(m => ({ id: m.id, team: m.team, cls: m.cls, role: m.role || '' })) };
  while (!S.over) {
    G.step(S, {});
    for (let i = 0; i < S.ev.length; i++) { const e = S.ev[i]; if (e.t === 'ko' && S.mons.some(m => m.id === e.id)) rec.kos.push({ t: S.t, id: e.id, by: e.by, x: rd(e.x), y: rd(e.y) }); }
    S.ev.length = 0;
    S.structs.forEach((s, i) => { if (s.dead && rec.structs[i].deadAt < 0) rec.structs[i].deadAt = S.t; });
    if (S.t % 30 === 0) rec.snaps.push({ t: S.t, m: S.mons.map(m => [rd(m.x), rd(m.y), m.dead ? 1 : 0, +(m.hp / m.mhp).toFixed(3), m.vis ? m.vis[1 - m.team] : 1, m.ai && m.ai.mode === 'back' ? 1 : 0, +walkSpeed(S, m).toFixed(3), m.dead ? 0 : rd(fightPow(S, m)), m.lvl]) });
  }
  fs.writeFileSync(out + '_' + n + '.json', JSON.stringify(rec));
  console.log('#' + n, diff, 'KOs', S.kills.join('-'), 't', (S.t / 3600).toFixed(1), 'ms', Date.now() - t0);
}
```

`analyse.js`

```js
// Scratch analysis of the dumps written by dump.js (no simulation here, it only reads the JSON files).
//   node analyse.js <dir> [prefixes, e.g. n,h]
'use strict';
const fs = require('fs'), path = require('path');
const dir = process.argv[2] || '.', pre = (process.argv[3] || 'n,h').split(',');
const files = fs.readdirSync(dir).filter(f => /\.json$/.test(f) && pre.some(p => f.startsWith(p + '_'))).sort();
const X = 0, Y = 1, DEAD = 2, HP = 3, VIS = 4, BACK = 5, SPD = 6, POW = 7;
const D = (a, b) => Math.hypot(a[X] - b[X], a[Y] - b[Y]);
const REACH = 300;          // nominal distance at which an arriving Pokémon is "in the fight"
const med = a => { if (!a.length) return NaN; const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
const pc = (a, b) => b ? (100 * a / b).toFixed(0) + '%' : '-';
const LAGS = [2, 4, 6, 8];
const T = { matches: 0, ko: 0, alone: 0, aloneBack: 0 };
const lag = {}; LAGS.forEach(L => lag[L] = { n: 0, seen2: 0, visFar: 0, unseen: 0, back: 0, hp: [], d2: [], tSafe: [], tHit2: [], p600: 0, pArr4: 0, pArr4u: 0, pArr6u: 0 });
const allKoLag4 = { n: 0, r600bad: 0, rArrBad: 0, flip: 0 };
const backStart = { n: 0, hp: [], foes600: [], lead: [], dSafe: [] };
const where = { ownHalf: 0, n: 0, dTower: [] };
// base rates and "danger number" calibration over all living samples (one a second)
const buckets = () => ({ '-1': [0, 0], '0': [0, 0], '1': [0, 0], '2': [0, 0] });
const cal = { n600: buckets(), arr4: buckets(), arr4u: buckets(), arr6u: buckets() };
const pred = { n: 0, ko10: 0, p600: [0, 0], pArr4: [0, 0], pArr4u: [0, 0], pArr6u: [0, 0], powNow: {}, powArr: {} };
const powB = r => r < 0.85 ? 'a <0.85' : r < 1.18 ? 'b 0.85-1.18' : r < 2 ? 'c 1.18-2' : 'd >2';

files.forEach(f => {
  const R = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); T.matches++;
  const N = R.ids.length, team = R.ids.map(o => o.team), snapAt = {}; R.snaps.forEach((s, i) => snapAt[s.t] = i);
  // last-seen bookkeeping per snapshot index: where and when the other team last saw each Pokémon (a respawn counts as seen at base)
  const ls = []; let cur = R.ids.map(() => null);
  R.snaps.forEach((s, i) => { const prev = i ? R.snaps[i - 1] : null;
    cur = cur.map((c, j) => { const m = s.m[j]; if (m[DEAD]) return null; if (m[VIS] || !c || (prev && prev.m[j][DEAD])) return { x: m[X], y: m[Y], t: s.t }; return c; }); ls.push(cur); });
  const koTimes = R.ids.map(() => []); R.kos.forEach(k => { const j = R.ids.findIndex(o => o.id === k.id); if (j >= 0) koTimes[j].push(k.t); });
  const safeSpots = (tm, t) => R.structs.filter(s => s.team === tm && s.k !== 'inhib' && (s.deadAt < 0 || s.deadAt > t)).map(s => [s.x, s.y]).concat([[R.bases[tm].x, R.bases[tm].y]]);
  // counts around Pokémon j in snapshot i
  function view(i, j) {
    const s = R.snaps[i], v = s.m[j], o = { vis600: 0, all600: 0, mates600: 0, e4: 0, e4u: 0, e6u: 0, a4: 0, a6: 0, pow600: 0, myPow600: v[POW], powE4: 0, powA4: v[POW] };
    for (let k = 0; k < N; k++) { if (k === j) continue; const m = s.m[k]; if (m[DEAD]) continue; const d = D(m, v), sp = Math.max(m[SPD], 0.5) * 60, arr = Math.max(0, d - REACH) / sp;
      if (team[k] === team[j]) { if (d < 600) { o.mates600++; if (!m[BACK]) o.myPow600 += 0.75 * m[POW]; } if (arr <= 4) { o.a4++; if (!m[BACK]) o.powA4 += 0.75 * m[POW]; } if (arr <= 6) o.a6++; }
      else { if (d < 600) { o.all600++; if (m[VIS]) { o.vis600++; o.pow600 += m[POW]; } }
        if (m[VIS]) { if (arr <= 4) { o.e4++; o.e4u++; o.powE4 += m[POW]; } if (arr <= 6) o.e6u++; }
        else { const c = ls[i][k]; if (c) { const pot = Math.max(0, Math.hypot(c.x - v[X], c.y - v[Y]) - sp * (s.t - c.t) / 60), a2 = Math.max(0, pot - REACH) / sp; if (a2 <= 4) o.e4u++; if (a2 <= 6) o.e6u++; } } } }
    return o;
  }
  const bk = d => String(Math.max(-1, Math.min(2, d)));
  // all living samples, one a second
  R.snaps.forEach((s, i) => { if (s.t % 60) return;
    for (let j = 0; j < N; j++) { const v = s.m[j]; if (v[DEAD]) continue; const b = R.bases[team[j]]; if (Math.hypot(v[X] - b.x, v[Y] - b.y) < R.baseR + 200) continue;
      const o = view(i, j), ko = koTimes[j].some(t => t > s.t && t <= s.t + 600) ? 1 : 0; pred.n++; pred.ko10 += ko;
      const add = (c, d) => { const q = c[bk(d)]; q[0]++; q[1] += ko; };
      add(cal.n600, o.vis600 - o.mates600 - 1); add(cal.arr4, o.e4 - o.a4 - 1); add(cal.arr4u, o.e4u - o.a4 - 1); add(cal.arr6u, o.e6u - o.a6 - 1);
      const P = (q, on) => { if (on) { q[0]++; q[1] += ko; } };
      P(pred.p600, o.vis600 >= 2 && !o.mates600); P(pred.pArr4, o.e4 >= 2 && !o.a4); P(pred.pArr4u, o.e4u >= 2 && !o.a4); P(pred.pArr6u, o.e6u >= 2 && !o.a6);
      if (o.vis600 || o.e4) { const a = powB(o.pow600 / o.myPow600), c = powB(o.powE4 / o.powA4); (pred.powNow[a] = pred.powNow[a] || [0, 0])[0]++; pred.powNow[a][1] += ko; (pred.powArr[c] = pred.powArr[c] || [0, 0])[0]++; pred.powArr[c][1] += ko; } } });
  // knock-outs
  R.kos.forEach(k => { const j = R.ids.findIndex(o => o.id === k.id); if (j < 0) return; T.ko++;
    const tK = Math.floor((k.t - 1) / 30) * 30, iK = snapAt[tK]; if (iK === undefined) return; const sK = R.snaps[iK], v = sK.m[j]; if (v[DEAD]) return;
    { const i4 = snapAt[tK - 240]; if (i4 !== undefined && !R.snaps[i4].m[j][DEAD]) { const o = view(i4, j); allKoLag4.n++; const a = o.pow600 / o.myPow600 > 1.18, c = o.powE4 / o.powA4 > 1.18; if (a) allKoLag4.r600bad++; if (c) allKoLag4.rArrBad++; if (!a && c) allKoLag4.flip++; } }
    const killers = [], mates = []; for (let q = 0; q < N; q++) { if (q === j || sK.m[q][DEAD]) continue; if (D(sK.m[q], v) < 600) (team[q] === team[j] ? mates : killers).push(q); }
    if (mates.length || killers.length < 2) return; T.alone++; if (v[BACK]) T.aloneBack++;
    const ob = R.bases[team[j]], eb = R.bases[1 - team[j]]; where.n++; if (Math.hypot(v[X] - ob.x, v[Y] - ob.y) <= Math.hypot(v[X] - eb.x, v[Y] - eb.y)) where.ownHalf++;
    where.dTower.push(Math.min.apply(null, safeSpots(team[j], tK).map(p => Math.hypot(p[0] - v[X], p[1] - v[Y]))));
    LAGS.forEach(L => { const i = snapAt[tK - L * 60]; if (i === undefined) return; const s = R.snaps[i], w = s.m[j]; if (w[DEAD]) return; const g = lag[L], o = view(i, j); g.n++;
      const kd = killers.filter(q => !s.m[q][DEAD]).map(q => ({ d: D(s.m[q], w), vis: s.m[q][VIS], sp: Math.max(s.m[q][SPD], 0.5) * 60 })).sort((a, b) => a.d - b.d);
      if (o.vis600 >= 2) g.seen2++; else { const need = 2 - o.vis600, far = kd.filter(q => !(q.d < 600 && q.vis)), farVis = far.filter(q => q.vis).length; if (farVis >= need) g.visFar++; else g.unseen++; }
      if (w[BACK]) g.back++; g.hp.push(w[HP]); if (kd.length >= 2) { g.d2.push(kd[1].d); g.tHit2.push(Math.max(0, kd[1].d - REACH) / kd[1].sp); }
      g.tSafe.push(Math.max(0, Math.min.apply(null, safeSpots(team[j], s.t).map(p => Math.hypot(p[0] - w[X], p[1] - w[Y]))) - 250) / (Math.max(w[SPD], 0.5) * 60));
      if (o.vis600 >= 2 && !o.mates600) g.p600++; if (o.e4 >= 2 && !o.a4) g.pArr4++; if (o.e4u >= 2 && !o.a4) g.pArr4u++; if (o.e6u >= 2 && !o.a6) g.pArr6u++; });
    // when did the retreat it died on begin?
    if (v[BACK]) { let i = iK; while (i > 0 && !R.snaps[i - 1].m[j][DEAD] && R.snaps[i - 1].m[j][BACK]) i--; const s = R.snaps[i], w = s.m[j], o = view(i, j); backStart.n++; backStart.hp.push(w[HP]); backStart.foes600.push(o.vis600); backStart.lead.push((tK - s.t) / 60);
      backStart.dSafe.push(Math.max(0, Math.min.apply(null, safeSpots(team[j], s.t).map(p => Math.hypot(p[0] - w[X], p[1] - w[Y]))) - 250) / (Math.max(w[SPD], 0.5) * 60)); }
  });
});
console.log('files', files.join(' '));
console.log(`matches ${T.matches}, knock-outs ${T.ko}, alone against two or more at the last half-second sample ${T.alone} (${pc(T.alone, T.ko)}), of which retreating ${T.aloneBack}`);
console.log(`alone knock-outs on own half ${where.ownHalf}/${where.n}; median distance to nearest own tower or base at the knock-out ${med(where.dTower).toFixed(0)}`);
LAGS.forEach(L => { const g = lag[L]; console.log(`${L}s before (n=${g.n}): two or more visible within 600 already ${g.seen2}; fewer, but the killers it lacked were visible elsewhere ${g.visFar}; a needed killer unseen ${g.unseen} | retreating ${g.back}, median health ${med(g.hp).toFixed(2)}, median distance of 2nd killer ${med(g.d2).toFixed(0)}, median time for 2nd killer to arrive ${med(g.tHit2).toFixed(1)}s, median time to own tower/base ${med(g.tSafe).toFixed(1)}s | predicate true: alone&2vis600 ${g.p600}, arrive<=4s visible ${g.pArr4}, arrive<=4s incl. unseen-reachable ${g.pArr4u}, arrive<=6s incl. unseen ${g.pArr6u}`); });
console.log(`fatal retreats (alone KOs while retreating, n=${backStart.n}): median health when the retreat began ${med(backStart.hp).toFixed(2)}, median visible enemies within 600 then ${med(backStart.foes600)}, median seconds from retreat start to knock-out ${med(backStart.lead).toFixed(1)}, median walk to own tower/base then ${med(backStart.dSafe).toFixed(1)}s`);
console.log(`all knock-outs, 4s before (n=${allKoLag4.n}): strength within 600 already against it (>1.18) ${allKoLag4.r600bad}; strength arriving within 4s against it ${allKoLag4.rArrBad}; fine within 600 but against it by arrival ${allKoLag4.flip}`);
console.log(`living samples away from base, one a second: ${pred.n}; knocked out within the next 10s: ${pc(pred.ko10, pred.n)}`);
['p600', 'pArr4', 'pArr4u', 'pArr6u'].forEach(k => console.log(`  predicate ${k}: true in ${(100 * pred[k][0] / pred.n).toFixed(1)}% of samples; knocked out within 10s when true ${pc(pred[k][1], pred[k][0])}`));
Object.keys(cal).forEach(k => console.log(`  enemies minus own side (${k}):`, Object.keys(cal[k]).sort((a, b) => a - b).map(b => `${b === '-1' ? '<=-1' : b === '2' ? '>=2' : b}: ${(100 * cal[k][b][0] / pred.n).toFixed(1)}% of samples, KO in 10s ${pc(cal[k][b][1], cal[k][b][0])}`).join(' | ')));
['powNow', 'powArr'].forEach(k => console.log(`  strength ratio theirs/ours (${k}, samples with an enemy near):`, Object.keys(pred[k]).sort().map(b => `${b}: n=${pred[k][b][0]}, KO in 10s ${pc(pred[k][b][1], pred[k][b][0])}`).join(' | ')));
```

`analyse2.js`

```js
// Second scratch analysis of the same dumps (reads JSON only): does "time to safety against time for two enemies to
// arrive" separate fatal moments better than a count within 600?  node analyse2.js <dir> [prefixes]
'use strict';
const fs = require('fs'), path = require('path');
const dir = process.argv[2] || '.', pre = (process.argv[3] || 'n,h').split(',');
const files = fs.readdirSync(dir).filter(f => /\.json$/.test(f) && pre.some(p => f.startsWith(p + '_'))).sort();
const X = 0, Y = 1, DEAD = 2, HP = 3, VIS = 4, BACK = 5, SPD = 6;
const REACH = 300, med = a => { if (!a.length) return NaN; const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; }, pc = (a, b) => b ? (100 * a / b).toFixed(0) + '%' : '-';
const spds = [];
// predicates: name -> fn(o) ; o from view()
const PRED = {
  'A alone & >=2 visible within 600 (information the fight rule has)': o => o.vis600 >= 2 && !o.mates600,
  'B A and more than 3 s from own tower/base': o => o.vis600 >= 2 && !o.mates600 && o.tSafe > 3,
  'C two visible enemies arrive before it can reach safety, no mate arrives before them (horizon 6 s)': o => o.tE2 < 6 && o.tE2 < o.tSafe && o.tMate > o.tE2,
  'D as C, horizon 8 s': o => o.tE2 < 8 && o.tE2 < o.tSafe && o.tMate > o.tE2,
  'E as C, but safety must be more than 1.5 s further than their arrival': o => o.tE2 < 6 && o.tE2 + 1.5 < o.tSafe && o.tMate > o.tE2,
  'F as D, counting unseen enemies by how far they could have walked': o => o.tE2u < 8 && o.tE2u < o.tSafe && o.tMate > o.tE2u,
};
const names = Object.keys(PRED), st = {}; names.forEach(n => st[n] = { on: 0, ko: 0, koAlone: 0, lead: [], inTime: 0, hit: 0, lag: { 2: 0, 4: 0, 6: 0, 8: 0 } });
let samples = 0, ko10 = 0, alone = 0, kos = 0;
const grid = {}; // A-samples by time to safety
files.forEach(f => {
  const R = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), N = R.ids.length, team = R.ids.map(o => o.team), snapAt = {}; R.snaps.forEach((s, i) => snapAt[s.t] = i);
  const ls = []; let cur = R.ids.map(() => null);
  R.snaps.forEach((s, i) => { const prev = i ? R.snaps[i - 1] : null; cur = cur.map((c, j) => { const m = s.m[j]; if (m[DEAD]) return null; if (m[VIS] || !c || (prev && prev.m[j][DEAD])) return { x: m[X], y: m[Y], t: s.t }; return c; }); ls.push(cur); });
  const koT = R.ids.map(() => []); R.kos.forEach(k => { const j = R.ids.findIndex(o => o.id === k.id); if (j >= 0) koT[j].push(k.t); });
  const safe = (tm, t) => R.structs.filter(s => s.team === tm && s.k !== 'inhib' && (s.deadAt < 0 || s.deadAt > t)).map(s => [s.x, s.y]).concat([[R.bases[tm].x, R.bases[tm].y]]);
  function view(i, j) { const s = R.snaps[i], v = s.m[j], o = { vis600: 0, mates600: 0, tMate: 99 }, eT = [], eTu = [];
    for (let k = 0; k < N; k++) { if (k === j) continue; const m = s.m[k]; if (m[DEAD]) continue; const d = Math.hypot(m[X] - v[X], m[Y] - v[Y]), sp = Math.max(m[SPD], 0.5) * 60, arr = Math.max(0, d - REACH) / sp;
      if (team[k] === team[j]) { if (d < 600) o.mates600++; if (!m[BACK]) o.tMate = Math.min(o.tMate, arr); }
      else if (m[VIS]) { if (d < 600) o.vis600++; eT.push(arr); eTu.push(arr); }
      else { const c = ls[i][k]; if (c) eTu.push(Math.max(0, Math.max(0, Math.hypot(c.x - v[X], c.y - v[Y]) - sp * (s.t - c.t) / 60) - REACH) / sp); } }
    eT.sort((a, b) => a - b); eTu.sort((a, b) => a - b); o.tE2 = eT.length > 1 ? eT[1] : 99; o.tE2u = eTu.length > 1 ? eTu[1] : 99;
    o.tSafe = Math.max(0, Math.min.apply(null, safe(team[j], s.t).map(p => Math.hypot(p[0] - v[X], p[1] - v[Y]))) - 250) / (Math.max(v[SPD], 0.5) * 60); return o; }
  // which knock-outs were "alone against two or more"
  const aloneKo = R.ids.map(() => []);
  R.kos.forEach(k => { const j = R.ids.findIndex(o => o.id === k.id); if (j < 0) return; kos++; const tK = Math.floor((k.t - 1) / 30) * 30, iK = snapAt[tK]; if (iK === undefined) return; const v = R.snaps[iK].m[j]; if (v[DEAD]) return;
    let foes = 0, mates = 0; for (let q = 0; q < N; q++) { if (q === j || R.snaps[iK].m[q][DEAD]) continue; if (Math.hypot(R.snaps[iK].m[q][X] - v[X], R.snaps[iK].m[q][Y] - v[Y]) < 600) team[q] === team[j] ? mates++ : foes++; }
    if (mates || foes < 2) return; alone++; aloneKo[j].push(k.t);
    names.forEach(n => { const q = st[n]; [2, 4, 6, 8].forEach(L => { const i = snapAt[tK - L * 60]; if (i !== undefined && !R.snaps[i].m[j][DEAD] && PRED[n](view(i, j))) q.lag[L]++; });
      // the earliest moment in the 12 s before at which the predicate was true: how much warning, and was that enough to walk to safety?
      let first = -1, ts = 0; for (let L = 12; L >= 0.5; L -= 0.5) { const i = snapAt[tK - L * 60]; if (i === undefined || R.snaps[i].m[j][DEAD]) continue; const o = view(i, j); if (PRED[n](o)) { first = L; ts = o.tSafe; break; } }
      if (first > 0) { q.hit++; q.lead.push(first); if (first >= ts) q.inTime++; } }); });
  R.snaps.forEach((s, i) => { if (s.t % 60) return; for (let j = 0; j < N; j++) { const v = s.m[j]; if (v[DEAD]) continue; spds.push(v[SPD] * 60); const b = R.bases[team[j]]; if (Math.hypot(v[X] - b.x, v[Y] - b.y) < R.baseR + 200) continue;
    const o = view(i, j), ko = koT[j].some(t => t > s.t && t <= s.t + 600) ? 1 : 0, ka = aloneKo[j].some(t => t > s.t && t <= s.t + 600) ? 1 : 0; samples++; ko10 += ko;
    names.forEach(n => { if (PRED[n](o)) { st[n].on++; st[n].ko += ko; st[n].koAlone += ka; } });
    if (o.vis600 >= 2 && !o.mates600) { const b2 = o.tSafe < 2 ? 'a <2s' : o.tSafe < 4 ? 'b 2-4s' : o.tSafe < 6 ? 'c 4-6s' : 'd >=6s', g = grid[b2] || (grid[b2] = [0, 0, 0]); g[0]++; g[1] += ko; g[2] += v[BACK]; } } });
});
console.log('files', files.join(' '));
console.log(`median walking speed ${med(spds).toFixed(0)} a second; knock-outs ${kos}, alone against two or more ${alone}; living samples away from base ${samples}, knocked out within 10 s ${pc(ko10, samples)}`);
names.forEach(n => { const q = st[n]; console.log(`${n}\n   true in ${(100 * q.on / samples).toFixed(1)}% of samples; then knocked out within 10 s ${pc(q.ko, q.on)} (alone against two or more ${pc(q.koAlone, q.on)})\n   before the ${alone} alone knock-outs: true 2 s before ${q.lag[2]}, 4 s ${q.lag[4]}, 6 s ${q.lag[6]}, 8 s ${q.lag[8]}; true at some point in the 12 s before ${q.hit}, median earliest warning ${med(q.lead).toFixed(1)} s, warning at least as long as the walk to safety ${q.inTime}`); });
console.log('alone with two or more visible within 600, by walk to own tower/base:', Object.keys(grid).sort().map(k => `${k}: n=${grid[k][0]}, KO in 10 s ${pc(grid[k][1], grid[k][0])}, retreating ${pc(grid[k][2], grid[k][0])}`).join(' | '));
```

`analyse3.js`

```js
// Third scratch analysis (reads JSON only): before the alone knock-outs, was a teammate there, and what did the strength sum say?
'use strict';
const fs = require('fs'), path = require('path');
const dir = process.argv[2] || '.', pre = (process.argv[3] || 'n,h').split(',');
const files = fs.readdirSync(dir).filter(f => /\.json$/.test(f) && pre.some(p => f.startsWith(p + '_'))).sort();
const X = 0, Y = 1, DEAD = 2, HP = 3, VIS = 4, BACK = 5, SPD = 6, POW = 7;
const out = { n: 0, k2: 0, k3: 0 }, lag = {}; [2, 4, 6, 8].forEach(L => lag[L] = { n: 0, mate: 0, mateDied: 0, mateLeft: 0, mateBack: 0, fightOK: 0, even: 0, bad: 0, vbad: 0, noFoe: 0, hpAbove45: 0 });
files.forEach(f => { const R = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), N = R.ids.length, team = R.ids.map(o => o.team), snapAt = {}; R.snaps.forEach((s, i) => snapAt[s.t] = i);
  R.kos.forEach(k => { const j = R.ids.findIndex(o => o.id === k.id); if (j < 0) return; const tK = Math.floor((k.t - 1) / 30) * 30, iK = snapAt[tK]; if (iK === undefined) return; const sK = R.snaps[iK], v = sK.m[j]; if (v[DEAD]) return;
    let foes = 0, mates = 0; for (let q = 0; q < N; q++) { if (q === j || sK.m[q][DEAD]) continue; if (Math.hypot(sK.m[q][X] - v[X], sK.m[q][Y] - v[Y]) < 600) team[q] === team[j] ? mates++ : foes++; }
    if (mates || foes < 2) return; out.n++; if (foes === 2) out.k2++; else out.k3++;
    [2, 4, 6, 8].forEach(L => { const i = snapAt[tK - L * 60]; if (i === undefined) return; const s = R.snaps[i], w = s.m[j]; if (w[DEAD]) return; const g = lag[L]; g.n++; if (w[HP] > 0.45) g.hpAbove45++;
      let my = w[POW], their = 0, hadMate = 0, died = 0, left = 0, back = 0;
      for (let q = 0; q < N; q++) { if (q === j || s.m[q][DEAD]) continue; const d = Math.hypot(s.m[q][X] - w[X], s.m[q][Y] - w[Y]); if (d >= 600) continue;
        if (team[q] === team[j]) { hadMate = 1; if (s.m[q][BACK]) back = 1; else my += 0.75 * s.m[q][POW]; if (sK.m[q][DEAD]) died = 1; else left = 1; } else if (s.m[q][VIS]) their += s.m[q][POW]; }
      if (hadMate) { g.mate++; if (died) g.mateDied++; if (left) g.mateLeft++; if (back) g.mateBack++; }
      const r = their / my; if (!their) g.noFoe++; else if (r < 0.85) g.fightOK++; else if (r < 1.18) g.even++; else if (r < 2) g.bad++; else g.vbad++; }); }); });
console.log(`alone knock-outs ${out.n}: by exactly two ${out.k2}, by three or more ${out.k3}`);
[2, 4, 6, 8].forEach(L => { const g = lag[L]; console.log(`${L} s before (n=${g.n}): a teammate within 600 ${g.mate} (one of them knocked out before the victim ${g.mateDied}, one walked away alive ${g.mateLeft}, one already retreating ${g.mateBack}); health above 45% ${g.hpAbove45}; strength within 600, theirs/ours: no enemy visible ${g.noFoe}, <0.85 ${g.fightOK}, 0.85-1.18 ${g.even}, 1.18-2 ${g.bad}, >2 ${g.vbad}`); });
```

`analyse4.js`

```js
// Fourth scratch analysis (reads JSON only): were the killers between the victim and its nearest safe spot (a cut-off retreat)?
'use strict';
const fs = require('fs'), path = require('path');
const dir = process.argv[2] || '.', pre = (process.argv[3] || 'n,h').split(',');
const files = fs.readdirSync(dir).filter(f => /\.json$/.test(f) && pre.some(p => f.startsWith(p + '_'))).sort();
const X = 0, Y = 1, DEAD = 2, HP = 3, VIS = 4, BACK = 5, SPD = 6;
const res = {}; [0.5, 2, 4, 6].forEach(L => res[L] = { n: 0, cut1: 0, cut2: 0, faster: 0, alt: 0 }); let n = 0; const hpRate = [];
files.forEach(f => { const R = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), N = R.ids.length, team = R.ids.map(o => o.team), snapAt = {}; R.snaps.forEach((s, i) => snapAt[s.t] = i);
  const safe = (tm, t) => R.structs.filter(s => s.team === tm && s.k !== 'inhib' && (s.deadAt < 0 || s.deadAt > t)).map(s => [s.x, s.y]).concat([[R.bases[tm].x, R.bases[tm].y]]);
  R.kos.forEach(k => { const j = R.ids.findIndex(o => o.id === k.id); if (j < 0) return; const tK = Math.floor((k.t - 1) / 30) * 30, iK = snapAt[tK]; if (iK === undefined) return; const sK = R.snaps[iK], v = sK.m[j]; if (v[DEAD]) return;
    const killers = []; let mates = 0; for (let q = 0; q < N; q++) { if (q === j || sK.m[q][DEAD]) continue; if (Math.hypot(sK.m[q][X] - v[X], sK.m[q][Y] - v[Y]) < 600) team[q] === team[j] ? mates++ : killers.push(q); }
    if (mates || killers.length < 2) return; n++;
    { const i2 = snapAt[tK - 120]; if (i2 !== undefined && !R.snaps[i2].m[j][DEAD]) hpRate.push((R.snaps[i2].m[j][HP]) / 2); }
    [0.5, 2, 4, 6].forEach(L => { const i = snapAt[tK - L * 60]; if (i === undefined) return; const s = R.snaps[i], w = s.m[j]; if (w[DEAD]) return; const g = res[L]; g.n++;
      const spots = safe(team[j], s.t).map(p => ({ p, d: Math.hypot(p[0] - w[X], p[1] - w[Y]) })).sort((a, b) => a.d - b.d), near = spots[0];
      const ahead = killers.filter(q => !s.m[q][DEAD] && Math.hypot(s.m[q][X] - near.p[0], s.m[q][Y] - near.p[1]) < near.d).length; if (ahead >= 1) g.cut1++; if (ahead >= 2) g.cut2++;
      if (killers.some(q => !s.m[q][DEAD] && s.m[q][SPD] > w[SPD] * 1.05)) g.faster++;
      // is there another safe spot, at most 1.5 times as far, that no killer is nearer to than the victim?
      if (ahead >= 1 && spots.slice(1).some(o => o.d <= near.d * 1.5 && !killers.some(q => !s.m[q][DEAD] && Math.hypot(s.m[q][X] - o.p[0], s.m[q][Y] - o.p[1]) < o.d))) g.alt++; }); }); });
const med = a => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
console.log(`alone knock-outs ${n}; median health lost a second over the last 2 s ${(100 * med(hpRate)).toFixed(0)}% of full health`);
Object.keys(res).sort((a, b) => a - b).forEach(L => { const g = res[L]; console.log(`${L} s before (n=${g.n}): a killer nearer to the victim's nearest own tower/base than the victim ${g.cut1} (two or more ${g.cut2}); of those, another safe spot within 1.5x the distance with no killer nearer ${g.alt}; a killer walking faster than the victim ${g.faster}`); });
```
