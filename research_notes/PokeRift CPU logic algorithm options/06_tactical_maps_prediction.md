# Spatial and predictive reasoning for the CPUs: influence and threat maps, unseen enemies, fight prediction (analytic and map-based models only)

How to read the labels. **[opened]** = I read the page itself in this session. **[summary]** = known only from a web-search result summary in this session; the page itself could not be opened (network refused the host, or the search budget ran out), so wording and numbers are less certain. **[measured]** = measured here; the command is given. **[code]** = read in the repository. **Inference** = my own reasoning. Nothing in the repository was changed; scratch scripts are in `/tmp/claude-0/s/211508069339/scratchpad/dr/06_tactical_maps/` and copied at the end of this file.

What was measured here, in one place (referred to below as "the lone-knock-out measurement"). Nine CPU-only Rift matches (5 v 5, 15 minutes): six on Normal (seeds 1000 to 1005, the same line-ups as `node tools/sim.js --map rift --metrics 6 5 15 normal`) and three on Hard (seeds 1000 to 1002). Commands, run from the scratch folder: `node dump.js 0 3 normal <folder>/n`, `node dump.js 3 3 normal <folder>/n`, `node dump.js 0 3 hard <folder>/h`, then `node analyse.js . n,h`, `node analyse2.js . n,h`, `node analyse3.js . n,h`, `node analyse4.js . n,h`. `dump.js` records every half second where each Pokémon stood, whether the other team could see it (`m.vis`), its mode, walking speed and `fightPow`. 169 knock-outs, of which 32 (19%) were "alone against two or more" at the last half-second sample before the knock-out (Normal 19 of 105 = 18%, Hard 13 of 64 = 20%; the brief's figures are 18% and 21%). Limits: 9 matches and 32 events is a small sample; straight-line distances (walls and dashes ignored); "arrives" means within a nominal 300; CPU against CPU only, so nothing here says how a human ganking from the fog changes the shares; a rule that "would have fired" is not a knock-out avoided.

## 1. How are influence and threat maps built and used in shipped or published game AI, and what decisions do they drive?

### Takeaway
The published pattern is the same everywhere: a coarse grid (or graph) per side, each unit "stamps" a falloff shape, layers are kept separate (own strength, enemy threat, structures) and combined only at query time, updates run at about 1 Hz and not per frame, and the map only informs a separate decision layer. With ten Pokémon and about twenty structures this game does not need a stored grid: the same quantity can be computed at a point on demand, and scored over a handful of candidate spots.

### Cited Findings
- Dave Mark's "Modular Tactical Influence Maps" (Game AI Pro 2, ch. 30) describes an architecture for creating and combining influence maps so that agents can extract situation analysis, tactical positioning and spell targeting; the map only supplies information and the agents' decision structures choose the action. Its sections are base maps, templates, working maps, information retrieval, usage. **[summary]** — [Game AI Pro 2, ch. 30 (PDF)](https://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter30_Modular_Tactical_Influence_Maps.pdf)
- In that chapter a "working map" is a "temporary, small map centered on an agent used to assemble and process information from multiple maps in the local area" (quoted by a secondary write-up citing p. 353), and several working maps are combined with weights, for example for targeting. **[summary]** — [secondary write-up](https://adamgameprogramming.wordpress.com/2021/04/01/advanced-ai-for-games-influence-maps/)
- A practitioner on a game-AI forum reports that nearly all of the behaviours built on Mark's architecture rely on threat maps, and that threat maps for ranged units are inaccurate unless line of sight is factored in. Informal forum post. **[summary]** — [r/gameai thread (mirror)](https://libredd.it/r/gameai/comments/nn7n71/using_dave_marks_imap_influence_map_architecture/)
- Alex Champandard's tutorial names the three tuning parameters. Momentum: how much an update keeps of the old value against the newly computed one (low = faster propagation and more accurate now; high = keeps history, suits strategic maps). Decay: fall-off with distance, lower on large strategic maps and higher on local tactical ones. Update frequency: "strategic maps usually need only about 0.5 Hz to 1 Hz", and no influence map really needs updating at 30 frames a second. **[summary]** — [The Mechanics of Influence Mapping](http://aigamedev.com/open/tutorial/influence-map-mechanics/); [The Core Mechanics of Influence Mapping](https://www.gamedev.net/articles/programming/artificial-intelligence/the-core-mechanics-of-influence-mapping-r2799/)
- Hagelbäck and Johansson's multi-agent potential-field bots for the ORTS real-time strategy engine use three kinds of field (navigation, strategic, tactical). Their own conclusion in the first paper (AAMAS 2008) is that the bot did not reach the level of the traditional bots in that test; a later full-game bot is reported to have done well in an open tournament without any path-finding. Exact results not seen. **[summary]** — [AAMAS 2008 paper](https://www.ifaamas.org/Proceedings/aamas08/proceedings/pdf/paper/AAMAS08_0269.pdf); [full RTS scenario paper](https://cdn.aaai.org/ojs/12365/12365-52-15893-1-2-20201228.pdf); [The Rise of Potential Fields in RTS Bots](https://www.diva-portal.org/smash/get/diva2:835991/FULLTEXT01.pdf)
- Killzone (GDC 2005): the AI computes destination and path from dynamic information, including cover from multiple threats and lines of fire; "position evaluation" folds many static and dynamic inputs into one score over nearby waypoints (waypoints about every 2 m, evaluation ranges of roughly 5 to 15 m). A slide deck gives example weights (40 for line of fire with partial cover, 20 without, 20 for cover from secondary threats); those come from garbled slide text. **[summary]** — [Killzone's AI: dynamic procedural combat tactics](http://cse.unl.edu/~choueiry/Documents/straatman_remco_killzone_ai.pdf); [slides](https://www.slideshare.net/slideshow/killzones-ai-dynamic-procedural-tactics-9885496/9885496)
- Killzone 2 and 3 bots: each bot has a primary threat and secondary threats and keeps re-picking a position as they move; candidates are scored on nearness to the current position, cover from secondary threats and line of fire to the primary threat; cover data per waypoint is generated offline. **[summary]** — [Verweij, MSc thesis, Guerrilla Games](https://www.guerrilla-games.com/media/News/Files/VUA07_Verweij_Hierarchically-Layered-MP-Bot_System.pdf); [Game AI Pro, ch. 29](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter29_Hierarchical_AI_for_Multiplayer_Bots_in_Killzone_3.pdf)
- MOBA, academic: Silva and Chaimowicz built a two-layer League of Legends agent (navigation and game mechanics) on a grid influence map in which every agent and tower places influence, with hand-identified patterns for enemy towers. No results seen. **[summary]** — [On the Development of Intelligent Agents for MOBA Games](https://arxiv.org/abs/1706.02789)
- MOBA, shipped: Epic's Paragon bots read "enemy presence" (influence) from an "Objective Graph" of lane and jungle nodes, not from a grid; minion influence is confined to lane nodes so it does not leak through the jungle; all bots share one behaviour tree for lack of time. **[summary]** — [Game AI Pro 3, ch. 24](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter24_Being_Where_It_Counts_Telling_Paragon_Bots_Where_to_Go.pdf); [Game AI Pro 3, ch. 32](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter32_Paragon_Bots_A_Bag_of_Tricks.pdf)
- StarCraft: Uriarte and Ontañón used influence maps to produce kiting ("attack and flee") in the Nova bot. A later paper by other authors reports beating Nova and UAlbertaBot at kiting with evolved influence-map and potential-field parameters (their own tests). **[summary]** — [Kiting in RTS Games Using Influence Maps](https://ojs.aaai.org/index.php/AIIDE/article/view/12544); [Liu et al., CIG 2014](https://www.cse.unr.edu/~simingl/papers/publish/CIG2014IMPFMicro.pdf)
- This game already has two hand-made "layers": paths go round the reach of enemy towers (`route` with `shy`), and standing in its own tower's reach counts 40% more in the fight sum. **[code]** — `docs/DESIGN.md`, "The way there" and "Fights"; `js/game.js` line 2100

### Inferences
- Size if a grid were wanted: the Rift is 3,600 by 3,600 and Skirmish 3,600 by 1,000 (`js/maps.js`, **[code]**). At 100 a cell that is 1,296 and 360 cells. A radius-600 stamp covers about 113 cells, so ten Pokémon cost about 1,100 cell writes per layer per update; at 1 to 2 updates a second this is far below a millisecond a frame in plain JavaScript typed arrays. Cost is not the obstacle; a second representation to keep readable, and to rebuild after `restore`, is.
- With at most five enemy Pokémon, "danger at point p" is a sum of five terms. Evaluating it directly at 16 to 24 candidate points (Killzone-style position evaluation) costs a few hundred distance computations per think, and needs no stored state, so saves and determinism are untouched.
- Decisions these maps would feed here: how far forward a lone CPU may stand, which safe spot to retreat to, where to wait before a boss, where to farm. The fight decision itself is a prediction question (section 4), not a map question.
- Line of sight matters less here than in a shooter (few walls block attacks), so the forum warning about ranged threat maps applies weakly.

### Gaps
- Mark's chapter was not opened in the first pass: cell size, the proximity-map and threat-map definitions and his update scheme are not confirmed here (see the update at the end of this file if present).
- No published resolution or timing figures for a MOBA bot's influence map were found.
- Hagelbäck's tournament numbers were not seen (hosts refused).

## 2. How do MOBA bots and human coaching material define "overextended", and is there a standard way to turn "enemies missing" into a danger number?

### Takeaway
No standard formula was found. Coaching material defines overextension by three things together: the wave pushed past the middle towards the enemy tower, enemies (above all the jungler) not visible, and no escape tool or teammate near; the practical test is whether the enemies who could be coming arrive before you reach safety. In this game's CPU matches the risk of the same "alone against two visible enemies" state does rise three- to four-fold with the walk to safety, and the CPUs' retreat rate does not respond to it.

### Cited Findings
- Coaching material (labelled as such, not research): overextending without knowing where the enemy jungler is "accounts for many early deaths"; when the jungler is unseen and the river ward is gone, "stop walking forward", last-hit from a safer position, let the wave come to you, and step up again once the jungler shows elsewhere. **[summary]** — [mid.gg minimap awareness guide](https://mid.gg/guides/minimap-awareness); [mid.gg wave management guide](https://mid.gg/guides/wave-management)
- Coaching material: a wave pushed far towards the enemy tower leaves the laner open to ganks; lacking an escape spell makes it worse; it is worst when your own jungler is on the other side of the map, because the enemy jungler is then most probably on yours; giving up five minions is better than giving a knock-out. **[summary]** — [Dignitas, "A Fundamental Guide On Overextending and Cooldowns In Lane"](https://dignitas.gg/articles/blogs/League-of-Legends/14022/a-fundamental-guide-on-overextending-and-cooldowns-in-lane); [Mobalytics, playing from behind](https://mobalytics.gg/lol/guides/how-to-play-from-behind-as-a-mid-laner)
- Dota 2's bot interface gives scripts, for each enemy hero, the last seen location and the seconds since it was seen (`GetHeroLastSeenInfo`), and scripts cannot query units in the fog. Community bot code loops over enemy player ids with this call. **[summary]** — [community API reference](https://github.com/shikyo13/Dota2AI/blob/main/docs/BOT_API_REFERENCE.md); [adam3q/dota2ai utility.lua](https://github.com/adam3q/dota2ai/blob/master/utility.lua); [Valve wiki, Dota Bot Scripting](https://developer.valvesoftware.com/wiki/Dota_Bot_Scripting)
- This game's version: a team remembers the tick it last saw each enemy (`m.ls`), not where; three or more standing enemies unseen for 10 s count as "missing", and then no boss is started, the split-pusher returns and a lone Pokémon on no call keeps to its own half. **[code]** — `js/game.js` lines 1087 to 1095, 1834 (`mia: 3, miaT: 10 * 60`), 2223; `docs/DESIGN.md`, "Out of sight"
- **[measured]** Where lone knock-outs happen: 25 of 32 on the victim's own half of the map; median distance to the nearest own tower, core or base 768 (a tower reaches 310). So "keeps to its own half" does not protect: the victims are on their own side but four to five seconds' walk from a tower. (`node analyse.js . n,h`)
- **[measured]** Same state, different distance to safety. Over 51,007 living samples (one a second, away from base), a CPU that is alone with two or more visible enemies within 600 is knocked out within 10 s in 6% of samples when under 2 s' walk from its own tower or base (n = 970), 16% at 2 to 4 s (n = 424), 23% at 4 to 6 s (n = 226) and 15% at 6 s or more (n = 186); the base rate is 3%. The share of those samples in which it is retreating is flat: 24%, 28%, 30%, 25%. (`node analyse2.js . n,h`)
- **[measured]** Median walking speed is 152 a second, so an enemy unseen for 10 s could have walked about 1,500, over 40% of the Rift's width. (`node analyse2.js . n,h`)

### Inferences
- A workable definition of "overextended" for this game, built only from things the engine already has: *escape margin = (time until two enemies can be on me) minus (my walk to my nearest safe spot)*; negative means overextended. This is the coaching rule ("who could arrive before I am safe") made numeric. The measurement supports the walk-to-safety half of it directly.
- "Missing" as a number: no published standard; the nearest published building block is Dota's last-seen place and time. The simplest fair number is, per unseen enemy, whether its last seen place is within (speed times seconds unseen) of me. Measured here, that is too blunt on its own (section 3): after a few seconds everyone could be nearly anywhere.
- Wave position is a second, cheap proxy the coaching material uses (how far past the lane's middle the fight is). The CPUs already "farm behind the wave"; what they lack is tying how far up they stand to who could reach them.

### Gaps
- No bot source was read that computes an overextension or "missing" danger number; the Dota community code was seen only as a search summary.
- The coaching sites are third-party guides; their thresholds are rules of thumb, not measurements.

## 3. What is known about tracking unseen enemies, and what is cheap enough for a phone?

### Takeaway
Three levels exist: last known position (with time since seen), a probability spread over a grid that diffuses and is wiped where you can see (Isla's occupancy maps), and particle or hidden-Markov models that move the guess along likely routes (StarCraft, Counter-Strike research; these matched average human experts). A shipped MOBA (Paragon) did none of this and let its bot commander see everything. For this game, last seen place plus time is nearly free and save-safe; in CPU matches unseen attackers explain only about one in six lone knock-outs, so this is not where the 18% comes from.

### Cited Findings
- Isla's occupancy maps represent a target's position "not as a vector but as a discrete probability distribution over space"; the map becomes a heat map and searchers look in the likeliest cells first. Another paper describes the method as a grid of probabilities with diffusion, used in at least one shipped game (Third Eye Crime), and found the approach significantly more efficient than greedy search for its own exploration problem. **[summary]** — [Third Eye Crime: Building a Stealth Game Around Occupancy Maps (AIIDE 2013)](https://cdn.aaai.org/ojs/12663/12663-52-16180-1-2-20201228.pdf); [Campbell and Verbrugge, Exploration in NetHack](https://arxiv.org/pdf/1711.03087)
- Weber, Mateas and Jhala track each previously seen StarCraft unit with a particle model whose parameters are learned from expert replays; in their bot it tracks "the location of an encountered unit based on its trajectory and nearby chokepoints", and the learned model improved the bot's results over the default model, noticeably after minute 12. Exact margins not seen. **[summary]** — [A Particle Model for State Estimation in Real-Time Strategy Games (AIIDE 2011)](https://ojs.aaai.org/index.php/AIIDE/article/view/12424)
- Hladky and Bulitko evaluated hidden semi-Markov models and particle filters for predicting unseen opponents' positions in Counter-Strike: Source: accuracy similar to or better than the average human expert, with more human-like mistakes than a perfect predictor. **[summary]** — [IEEE CIG 2008](https://ieeexplore.ieee.org/document/5035619/)
- Paragon: the AI commander "has perfect knowledge of all heroes' locations", whereas human players know only heroes they or their team have seen; the chapter names probabilistic "presence" propagation as a possible fix, not as something shipped. **[summary]** — [Game AI Pro 3, ch. 24](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter24_Being_Where_It_Counts_Telling_Paragon_Bots_Where_to_Go.pdf)
- Dota 2 gives bot scripts last seen location and time per enemy hero, and nothing else about heroes in the fog. **[summary]** — [community API reference](https://github.com/shikyo13/Dota2AI/blob/main/docs/BOT_API_REFERENCE.md)
- A learned alternative exists for StarCraft ("defogger" forward models); it is a neural network trained on replays, outside what this game can carry. **[summary]** — [Forward Modeling for Partial Observation Strategy Games](https://arxiv.org/pdf/1812.00054)
- **[measured]** How much of the problem is unseen enemies. For each of the 32 lone knock-outs, looking back: 4 s before, 19 victims already had two or more visible enemies within 600; in 8 more the attackers it lacked were visible to its team elsewhere on the map; in 5 a needed attacker was unseen. At 6 s before: 17, 10 and 5. At 8 s before (n = 29): 13, 8 and 8. At 2 s: 27, 3 and 2. (`node analyse.js . n,h`)
- **[measured]** Reachability alone is blunt. The test "two enemies could arrive before I reach safety and no teammate before them", counting only visible enemies, is true in 7.2% of living samples (knock-out within 10 s in 12% of them). Counting unseen enemies too, by how far each could have walked from where it was last seen (a respawn counts as seen at its base), it is true in 19.2% of samples and only 7% of those end in a knock-out. It does warn earlier: true at some point in the 12 s before all 32 lone knock-outs, median 8.5 s ahead, and early enough to walk to safety in 24 of 32 (against 18 of 32 for visible enemies only). (`node analyse2.js . n,h`)
- The v60 team rule on missing enemies hardly moved the lone-knock-out share (19% before, 18% after, in 30 matches). **[code]** — `docs/DESIGN.md`, "What the numbers say"

### Inferences
- Cheapest useful step: store where each enemy was last seen, next to the tick the engine already stores (`ls`). Two numbers per Pokémon per team, plain data in `S`, set in `updateVision`. Everything else (reach radius, "could be here in N seconds") is derived on demand, so saves stay small and exact.
- An occupancy grid is affordable in time (five enemies times 1,296 cells, diffused once or twice a second) but it is history-dependent state: it would have to be saved (about 13,000 numbers for both teams) or made exactly recomputable. A particle filter needs its particles saved and must draw from `rnd()`, which changes the random stream. Both add a subsystem the owner must be able to explain. On the measured shares they would address at most about a sixth of lone knock-outs in CPU matches.
- Against a human who ganks from the fog the unseen share is probably higher than between CPUs (CPUs gank by a call, with a jungler, and walk in the open). That is a guess; it was not measured.
- To make reachability less blunt without a filter, weight each unseen enemy by slack: an enemy that would have had to walk straight at me for all of its unseen time counts for little, one that could be here with time to spare counts for more, and none counts as much as a visible one. This is my own construction, not a published formula; it would need the same before-and-after test as any rule.

### Gaps
- Isla's update rule (diffuse to neighbours, zero the cells in view, renormalise; collapse to one cell on sighting) is how I remember the method, but neither his 2006 chapter nor the 2013 paper was opened in the first pass.
- Weber's reported margin (I recall about 10% over baselines) was not confirmed.
- Valve's bot interface also has, as I recall, a "potential location" value for unseen heroes (`GetUnitPotentialValue`) and avoidance zones; not confirmed in the first pass.
- No published MOBA bot using a particle filter or occupancy map for heroes was found.

## 4. Fight prediction: how good are Lanchester-type and time-to-kill models, how are burst, healing, towers and unequal arrival handled, and what do MOBA bot scripts use?

### Takeaway
Published tests on StarCraft say closed-form models (Lanchester with a fitted exponent near 1.56; "sustained damage" models that divide one side's health by the other's damage per frame) predict winners about as well as, or better than, hand-written simulators at a fraction of the cost, and that they depend most on the assumed order in which targets are attacked. They ignore position, arrival time, casters and healing, and bot authors patch those in by hand: strength weighted by time to reach the fight, separate thresholds for starting and for leaving a fight, and structures counted as units. This game's `fightPow` is a linear sum of health-like strength within 600: it has no damage term, no superlinear effect of numbers and no arrival time.

### Cited Findings
- Stanescu, Barriga and Buro (AIIDE 2015) replace a StarCraft bot's simulation-based attack-or-retreat decision with a Lanchester attrition model: faster than simulation, accurate on simulator-generated battles; unit strengths are learned by maximum likelihood (gradient ascent) from up to 500 simulated battles, and an attrition order of about 1.56 fitted StarCraft best. **[summary]** — [Using Lanchester Attrition Laws for Combat Prediction in StarCraft](https://ojs.aaai.org/index.php/AIIDE/article/view/12780)
- The bot using the Lanchester model is reported to win 60% of matches against the original bot that used simulation; another summary says 60% against top 2014 competition bots, a 6-point improvement. The two summaries conflict on what the 60% was against. **[summary]** — [ResearchGate copy](https://www.researchgate.net/publication/285588866_Using_Lanchester_Attrition_Laws_for_Combat_Prediction_in_StarCraft); [Academia copy](https://www.academia.edu/28051781/Using_Lanchester_Attrition_Laws_for_Combat_Prediction_in_StarCraft)
- The same group's earlier model (2013) predicted only the winner of an army fight; the Lanchester model also predicts what is left. **[summary]** — [Predicting Army Combat Outcomes in StarCraft](https://ojs.aaai.org/index.php/AIIDE/article/view/12683)
- Uriarte and Ontañón propose three closed-form combat models that predict survivors, duration and partial fights: a Lanchester square-law variant, a "Sustained" model whose inputs are a damage-per-frame figure per unit type and a target selection policy, and a "Decreasing" model in which an army's damage per frame drops each time a unit is killed. They report better predictions and much faster running than the hand-written simulator SparCraft, and that "all the combat models are very sensitive to the target selection policy", which can be learned from replays (a learned ordering clearly beats random). **[summary]** — [Combat Models for RTS Games](https://arxiv.org/pdf/1605.05305)
- The usual static evaluation in that literature, LTD2, combines each unit's health and damage per frame (a square root of health times damage rate) summed per side; the paper above says LTD and LTD2 do well, but below its models. **[summary]** — [Combat Models for RTS Games](https://arxiv.org/pdf/1605.05305); [Fast Heuristic Search for RTS Game Combat Scenarios](https://ojs.aaai.org/index.php/AIIDE/article/view/12527)
- Arrival time in practice: the combat estimator of a strong StarCraft bot (MCRS, from McRave) sizes up a fight from one seed unit's point of view and factors in damage per second, health, armour, **time to reach engagement range**, and high or low ground; it decides itself which units belong to the fight. **[summary]** — [bot author's blog, "MCRS and TorchCraftAI"](http://satirist.org/ai/starcraft/blog/archives/707-MCRS-and-TorchCraftAI.html)
- Hysteresis in practice: one bot shifts its attack threshold for a few seconds after deciding, so that having attacked lowers the bar for continuing and having retreated raises it ("good results but a bit magical"); another uses separate engage and retreat thresholds per match-up (1.4 and 1.0, 1.4 and 0.8, 1.3 and 0.7). **[summary]** — [blog discussion](http://satirist.org/ai/starcraft/blog/archives/1069-movement-simulation.html); [bot pull request](https://github.com/BradEwing/InfestedArtosis/pull/394)
- Dota 2 bot interface: `GetEstimatedDamageToTarget` estimates the damage one unit can do to another over a given time; for allies it respects mana and cooldowns, for enemies it assumes everything is available, and it "uses no positional/situation info". **[summary]** — [ModDota bot documentation](https://docs.moddota.com/lua_bots/)
- Learned predictors: classifiers on small StarCraft battles (the authors distrusted their own early-battle accuracy because recorded strategies lacked variety), and a later model that predicts the winner from influence-map features. **[summary]** — [Sánchez-Ruiz, CEUR Vol-1520](https://ceur-ws.org/Vol-1520/agents_proc.pdf); [Sánchez-Ruiz and Miranda, Entertainment Computing 2017](https://www.sciencedirect.com/science/article/abs/pii/S1875952116300647)
- This game's rule: a side's strength is the sum of `fightPow` (health and shield, times 1 + 0.1 a level, times 1 + 0.03 an item tier, times 1.2 with the Ultimate ready, times 0.85 with moves on cooldown) over itself, 0.75 of each teammate within 600 that is not retreating, and every visible enemy within 600; times 1.4 in its own tower's reach; it fights at about 85% of theirs times nerve, gives ground when they are more than twice as strong. **[code]** — `js/game.js` lines 2049 to 2052, 2092 to 2100, 2160; `docs/DESIGN.md`, "Fights"
- **[measured]** How well the current quantities predict a knock-out within 10 s (51,007 living samples; base rate 3%). Strength ratio theirs to ours within 600, samples with an enemy near: under 0.85, 3% (n = 19,683); 0.85 to 1.18, 4% (n = 3,306); 1.18 to 2, 6% (n = 4,592); over 2, 14% (n = 3,410). Plain head count within 600 (visible enemies minus own side): one fewer or less, 2% (77.2% of samples); equal, 5% (16.9%); one more, 10% (4.4%); two or more extra, 20% (1.5%). (`node analyse.js . n,h`)
- **[measured]** Counting who arrives within 4 s instead of who is within 600 (visible enemies only) does not sharpen that table (two or more extra: 13%, 2.5% of samples; the strength version over 2: 10%, n = 4,693) but it sees trouble sooner: before the 32 lone knock-outs, "alone against two visible within 600" was true 4 s ahead in 11 cases and 6 s ahead in 7, while "two visible enemies arrive before I reach safety, no teammate before them" was true in 17 and 13; median earliest warning 5.5 s against 3.0 s. (`node analyse.js . n,h`, `node analyse2.js . n,h`)
- **[measured]** The strength sum usually already knew. In the lone knock-outs the theirs-to-ours ratio within 600 was over 2 in 17 of 32 cases 4 s before and in 9 of 32 6 s before; between 1.18 and 2 in 4 and 8; no visible enemy within 600 in 6 and 9. Health was still above 45% in 28 of 32 at 4 s. (`node analyse3.js . n,h`)
- **[measured]** Half of "alone" is the end of a group fight: 8 s before, 15 of 29 victims had a teammate within 600; in 7 a teammate was knocked out first and in 11 one walked away alive (both can be true). At 4 s before, 11 of 32 still had one. 14 of the 32 were knocked out by exactly two enemies, 18 by three or more. (`node analyse3.js . n,h`)

### Inferences
- `fightPow` is a "linear law": two equal enemies count twice one. Under focused fire numbers count more than linearly: the fitted StarCraft exponent of about 1.56 makes two equal units worth about 2^1.56, roughly 3 times one, and the square law 4 times. A lone CPU with twice the health of each of two attackers scores "even" in `fightPow` and loses: while it kills the first, both hit it. The smallest analytic repair is to compare (their summed health) divided by (our summed damage rate) with (our summed health) divided by (their summed damage rate), which is the Sustained model with no target ordering, or simply to raise each side's count to a power above 1. The game's `estDmg` already gives a damage estimate per move.
- Applied to the lone knock-outs: the cases at "1.18 to 2" (8 of 32 six seconds before, 4 of 32 four seconds before) are the ones a superlinear count would move into "more than twice as strong", where the CPU leaves instead of backing off while hitting back. That bounds what a better who-wins formula can do for this metric at roughly a quarter of the cases; the larger part is leaving in time (section 5).
- Burst and crowd control: the closed-form models have no answer; published practice is to fold them into unit strength (the game's "Ultimate ready counts a fifth more" is exactly this). A time-to-kill view makes burst explicit: if their ready moves plus two basic attacks exceed my health, the fight is lost whatever the sums say. The CPUs already compute this for their own finishing ("one it can finish with two basic attacks and its ready moves"); the mirror image, "can they finish me before I reach safety", is missing.
- Healing and base heal: in a duration model, healing is negative damage per second on the healed side; the Duel problem in the brief (base heals 24% a second) is a case where the fight's location decides it, not strength.
- Towers: the game multiplies its own side by 1.4 under its tower. The closed-form equivalent is to add the tower as a unit with its own damage rate and no health to lose. No published number for this was found.
- Reinforcements and unequal arrival: neither Lanchester nor the Sustained model handles them; MCRS-style weighting by time to reach the fight is the published practice. A cheap form here: weight each Pokémon's strength by max(0, 1 − arrival time ÷ expected fight length), for both sides, visible enemies only.
- A fitted predictor is within reach without any learning at run time: the calibration tables above are already one. Fitting the weights of `fightPow` (and a count exponent) to knock-outs logged from `tools/sim.js`, as Stanescu fitted unit strengths from simulated battles, would give a short table of numbers the owner can read. Risk: it learns from the current CPUs' habits and must be refitted after they change.

### Gaps
- Exact accuracy figures for the Lanchester and Sustained models against simulation were not seen in the first pass (see the update at the end if present).
- I found no published fight predictor for a MOBA that is analytic; what Dota or League bot scripts compute for "can I win this" was seen only as API descriptions, not as code.
- Nothing published was found on how defensive structures or staggered reinforcements change Lanchester-type predictions in games.
- Not measured here: whether a superlinear or damage-based `fightPow` changes who wins matches; that needs a before-and-after run with the engine changed, which the read-only rule excludes.

## 5. Retreat decisions: is there published guidance on leaving early enough?

### Takeaway
I found no published formula. The nearest published practice is from StarCraft bots: simulate or estimate the retreat itself, and use a separate, lower threshold for leaving than for engaging; their authors also report the failure mode (a retreat that looks hopeless makes the bot fight on). The measurement here says the CPUs' health thresholds fire about two seconds before the knock-out with a five-second walk ahead, so the rule that is missing is a comparison of time to safety with time left, made before the damage starts.

### Cited Findings
- StarCraft bot authors describe running a short retreat estimate beside the combat estimate, counting a retreat as successful if the fleeing units lose less than a set share; one warns that a fixed time horizon "would make the bot retreat far too soon", another that armies "would see a retreat simulation where everyone dies and decide it was better to suicide into fights". Blog and comments, not a paper. **[summary]** — [blog, "movement simulation"](http://satirist.org/ai/starcraft/blog/archives/1069-movement-simulation.html)
- Separate thresholds for engaging and for leaving (for example engage above 1.4, leave below 0.8) are used so that a unit does not flip between the two. **[summary]** — [bot pull request](https://github.com/BradEwing/InfestedArtosis/pull/394)
- Killzone's path planning takes threats into account (cover from several threats and lines of fire shape both the destination and the path). **[summary]** — [Killzone's AI: dynamic procedural combat tactics](http://cse.unl.edu/~choueiry/Documents/straatman_remco_killzone_ai.pdf)
- Coaching material: step back before the gank, not during it (stop walking forward when the jungler is unseen; play from where the wave comes to you). **[summary]** — [mid.gg minimap awareness guide](https://mid.gg/guides/minimap-awareness)
- This game's retreat triggers are health thresholds: below 28%; below 45% with two or more enemies in sight; below 60% with an enemy tower aiming; below half beside a much stronger side; 30% lost in two seconds while below 70%. **[code]** — `docs/DESIGN.md`, "Going home"
- **[measured]** When the fatal retreat begins. 30 of the 32 lone victims were in retreat mode at the last sample, but only 17 were 2 s before, 9 at 4 s and 8 at 6 s. Those 30 retreats began a median 2.0 s before the knock-out (Normal 1.5 s, Hard 3.0 s), at a median 49% health, with a median 3 visible enemies within 600 (Normal 2), and a median 5.3 s walk from the nearest own tower or base. (`node analyse.js . n,h`)
- **[measured]** How fast it goes: median health 97% at 6 s before, 87% at 4 s, 60% at 2 s; over the last 2 s the median victim loses 30% of full health a second. A threshold at 45% therefore leaves about a second and a half. (`node analyse.js . n,h`, `node analyse4.js . n,h`)
- **[measured]** They do not get nearer to safety while it builds: median walk to the nearest own tower or base is 4.8 s at 8 s before, 4.5 s at 6 s, 4.3 s at 4 s and 4.2 s at 2 s. (`node analyse.js . n,h`)
- **[measured]** Cut off. An eventual attacker stood nearer to the victim's nearest safe spot than the victim itself in 12 of 32 cases 6 s before, 14 at 4 s and 21 at 2 s; another safe spot at most 1.5 times as far with no attacker nearer existed in only 4 or 5 of those. An attacker walked more than 5% faster than the victim in 18 to 22 of 32. (`node analyse4.js . n,h`)
- **[measured]** How early simple tests would have warned, and their cost. "Alone against two visible within 600": true at some point in the last 12 s in 31 of 32, median earliest 3.0 s ahead, early enough for the walk in 15; true in 3.5% of all living samples, of which 11% end in a knock-out within 10 s. "Two visible enemies arrive before I reach safety, no teammate before them": 31 of 32, median 5.5 s ahead, early enough in 18; true in 7.0 to 7.2% of samples, 12% knocked out. The same with a 1.5 s margin: 30 of 32, 4.5 s, early enough in 16; 4.6% of samples, 14%. (`node analyse2.js . n,h`)

### Inferences
- The health thresholds are the wrong kind of trigger against two or more attackers: at 30% of health a second, any threshold near half is reached with under two seconds left, and the median walk is over four. A trigger on position and arrival (the escape margin of section 2) fires 2.5 s sooner at the median and at about the same precision.
- No simple trigger is precise: about seven in eight firings are not followed by a knock-out. So the response should be cheap and graded, not "go home": while the margin is negative, a lone CPU stands no further forward than where it would be zero (a leash towards its tower), keeps its dash for leaving, and only runs outright when the strength sum is also against it. A leash costs a few seconds of farming; a walk home costs twenty.
- Since attackers are often already between the victim and its nearest tower, the safe spot should be chosen by margin too (the tower I can reach before they can), not by distance. In the measurement such an alternative rarely existed once the attackers were close, which again says the decision has to come earlier.
- Hysteresis belongs with this: once it has left on a negative margin, it should not turn round until the margin is clearly positive, in the way the bots above keep separate thresholds.
- "Leave when the teammate leaves": half the lone victims had company eight seconds earlier. The fight sum already drops a retreating teammate, so a victim's side shrinks the moment its partner turns; what is missing is that the partner's leaving also starts the victim's own clock (its margin is now computed alone). This fits the owner's earlier finding that survivors going back one by one were knocked out alone more often.

### Gaps
- No published source was found that states escape-time reasoning for a MOBA or shooter bot as a rule; the claim that it is "published guidance" would be too strong. It is common coaching advice and bot-author practice.
- Whether a leash rule lowers lone knock-outs without costing farm, levels or win rate was not tested (read-only repository). The predicate's cost side (7% of living time on a shorter leash) is measured; its benefit is an upper bound of 18 of 32 lone knock-outs "warned in time", not a result.
- Why the CPUs do not close the distance to their tower in the "giving ground" state (slows, kiting steps, stopping to shoot, being faster-chased) was not examined.

## 6. For this game: what do these techniques add to `fightPow`, and which additions are small?

### Takeaway
Ranked by what the measurement supports: (1) escape time, used as a leash and as the retreat trigger, is the largest and a small change; (2) arrival times for visible enemies beyond 600 add earlier warning for a quarter to a third of cases and are a small change; (3) numbers counting more than linearly is a one-line change that addresses about a quarter; (4) remembering where enemies were last seen is small but addresses about a sixth in CPU matches; grids, occupancy maps and particle filters are not worth their cost here.

### Cited Findings
- **[measured]** What the CPU could know before the 32 lone knock-outs (4 s and 6 s before): two or more visible enemies already within 600, 19 and 17; the missing attackers visible elsewhere, 8 and 10; an attacker unseen, 5 and 5. (`node analyse.js . n,h`)
- **[measured]** What it did with it: retreating in 9 and 8 of 32; strength sum already more than twice against it in 17 and 9; a median 4.3 to 4.5 s walk from safety and not closing. (`node analyse.js . n,h`, `node analyse3.js . n,h`)
- **[measured]** Risk in the same state triples to quadruples with the walk to safety (6% under 2 s; 16% at 2 to 4 s; 23% at 4 to 6 s) while the retreat rate stays at 24 to 30%. (`node analyse2.js . n,h`)
- Published support for each addition: time to reach the fight inside the strength estimate (MCRS) **[summary]** — [blog](http://satirist.org/ai/starcraft/blog/archives/707-MCRS-and-TorchCraftAI.html); a fitted exponent near 1.56 on numbers **[summary]** — [Stanescu et al. 2015](https://ojs.aaai.org/index.php/AIIDE/article/view/12780); health over damage-rate duration models **[summary]** — [Uriarte and Ontañón](https://arxiv.org/pdf/1605.05305); last seen place and time as the fog primitive in Dota bots **[summary]** — [community API reference](https://github.com/shikyo13/Dota2AI/blob/main/docs/BOT_API_REFERENCE.md); position scoring over a few candidates **[summary]** — [Killzone](http://cse.unl.edu/~choueiry/Documents/straatman_remco_killzone_ai.pdf); a shipped MOBA whose bots simply saw through the fog **[summary]** — [Game AI Pro 3, ch. 24](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter24_Being_Where_It_Counts_Telling_Paragon_Bots_Where_to_Go.pdf)

### Inferences
What each technique adds that `fightPow` lacks, its size, and my judgement. Sizes are my estimates from reading `aiInput0`; none was built.

| Addition | What it adds | Size and state | Evidence here | Judgement |
|---|---|---|---|---|
| Escape margin (walk to a safe spot against the time two enemies need to arrive, or against health divided by their damage rate) | When to leave, how far forward to stand, which tower to run to | One function of distances and `walkSpeed`; no stored state; explainable in one sentence | Risk 6% → 23% with distance at equal numbers; retreats start 2 s before the knock-out with a 5 s walk; warning in time in 18 of 32 against 15 | Do first. Use as a leash for a lone CPU, and as a retreat trigger only together with the strength sum |
| Arrival-time weighting in the strength sums (both sides, visible enemies) | Enemies outside 600 who will be there in seconds; teammates who will not | A weight in the existing loop; no state | The missing attackers were visible elsewhere in 8 to 10 of 32; earlier warning (5.5 s against 3.0 s); no sharper as a predictor | Small, do with the first |
| Numbers count more than linearly (count to a power near 1.5, or health-sum over damage-sum durations) | Focus fire; one against two is not "twice" | One line for the exponent; the duration form needs a damage rate per Pokémon from `estDmg` | 4 to 8 of 32 sat in the "1.18 to 2" band | Small; try the exponent first; watch King of the hill and Duel, where the owner found bolder fighting loses |
| Leave thresholds apart from engage thresholds; leave with the teammate | No flip-flop; no last one out | A remembered decision time in `u.ai` | 15 of 29 had a teammate 8 s before | Small |
| Last seen place per enemy (beside `ls`) and a slack-weighted "could be here" count | The unseen jungler; walking into three missing enemies | Two numbers per Pokémon per team in `S`; derived danger | Unseen attackers in 5 of 32; reachability alone true 19% of the time at 7% precision | Small to add, modest gain between CPUs, probably more against a human; use only to shorten the leash, never to send a CPU home |
| Position scoring over 16 to 24 candidate spots (danger sum at a point) | Where to stand, wait, farm; retreat spot | A scoring function and a candidate generator; no state | Not measured | Medium; worth it only if the leash rule proves too crude |
| Stored grid influence maps, potential-field movement | The same, with paths by danger | New subsystem; rebuild after restore | Not measured | Not now: ten Pokémon do not need a grid, and field-following movement is hard to explain and to test one moment at a time |
| Occupancy grid or particle filter for the fog | Probable positions of unseen enemies | History-dependent state to save; particles would draw from `rnd()` | Bounded by the unseen share above | No |
| Fitted fight predictor (weights from logged simulator matches) | Better-calibrated win chance | An offline script; a short weight table in the code | Calibration tables above show the current ratio is weak below 2 | Medium; a later step once the rules above settle, since it must be refitted when behaviour changes |

- Fairness and fun: all of the small additions use only what a human on that team could see (visible enemies, own team, last seen places), so they do not make the CPUs cheat through the fog, and they make CPUs harder to catch alone rather than stronger in a straight fight. A CPU that is never caught is less fun to hunt; the difficulty levels still differ through think interval, and the leash length could take the team personality's nerve as the fight threshold does.
- Cost on a phone: every item in the first five rows is a loop over at most ten Pokémon and about twenty structures per think, the same order as the existing `fightPow` sums.
- The measured upper bounds are not additive, and "warned in time" is not "saved": expect a part of the 18-of-32 to turn into survival. Reaching the owner's 15% from 18% needs roughly one lone knock-out in six avoided, which is inside what the first two rows could plausibly deliver; that is a judgement, to be settled by `node tools/sim.js --map rift --metrics`.
- Side effect to watch: fewer lone knock-outs for the losing side would ease the one-sidedness in the brief (the side ahead takes 78% of knock-outs) only if the rule helps the side that is behind more; a leash that applies to both sides alike may instead slow matches. Not measured.

### Gaps
- None of the additions was implemented or tested; every "judgement" above is an inference from a look-back measurement on 32 events and from published practice in other genres.
- Skirmish, King of the hill and Duel were not measured here; the escape-margin idea depends on towers and distance, which Skirmish has less of.
- Sources still unopened after the first pass are listed in each section's gaps.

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
