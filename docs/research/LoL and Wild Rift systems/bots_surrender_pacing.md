# Bots, surrender/AFK rules and match pacing in League of Legends (PC, patch 26.23) and Wild Rift (patch 7.3)

Research date: 2026-12-03. The current LoL patch listed on leagueoflegends.com is 26.23. The current Wild Rift patch line is 7.3, with hotfixes up to 7.3g. Sources are Riot support articles (support.riotgames.com; the old support-leagueoflegends / support-wildrift hosts now redirect there), Riot dev blogs and patch notes, and the official community wiki (wiki.leagueoflegends.com). Wiki claims that Riot does not confirm directly are labelled "(wiki)".

## 1. LoL Co-op vs AI: difficulty tiers, handicaps, bot champion pool, and the 14.6 bot rework and later updates

### Takeaway
LoL Co-op vs AI has three tiers: Intro, Beginner and Intermediate. Since patch 14.6, bots run on a new behaviour-tree AI. They jungle with Smite, gank, rotate, group for epic monsters and contest objectives. Patches in 2025–2026 added warding, pings, chained crowd control and better objective rules. Co-op vs AI now uses the accelerated Swiftplay ruleset. Riot does not publish numeric handicaps for the tiers. The only per-tier details are older, partly outdated wiki observations.

### Cited Findings
**Tiers and mode rules**
- Co-op vs AI is a PvE queue on 5v5 Summoner's Rift. Humans face a team of bots, and the bot team can only use champions that have an AI version. "Co-op vs. AI uses game mode rules from Swiftplay, which are meant to accelerate the game progression and result in faster games." — [Wiki: Co-op vs. AI](https://wiki.leagueoflegends.com/en-us/Co-op_vs._AI)
- There are three difficulties: Intro, Beginner and Intermediate. Players can queue solo or in groups. Normal and ranked MMR are unaffected. The mode grants no Champion Mastery. XP is scaled by summoner level and by play time: for example, level 30+ players get 76% of base XP under 180 minutes per 24 h and 55% after that. — [Wiki: Co-op vs. AI](https://wiki.leagueoflegends.com/en-us/Co-op_vs._AI)
- The Swiftplay wiki page confirms that "the special rules for faster game progression are also used in all Co-op vs. AI queues". — [Wiki: Swiftplay](https://wiki.leagueoflegends.com/en-us/Swiftplay)
- Patch 14.6 notes: "Coming to Co-op versus AI: Intro, Beginner, and Intermediate queues, our new bots have picked up a few skills like jungling, taking objectives, ganking, and more." — [Patch 14.6 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-14-6-notes/)
- Minor inconsistency: the 14.6 dev blog names the queues "Intro, Beginner, and Advanced". Patch notes and the wiki say "Intermediate". — [/dev: New Bot AI, Oh My! Coming 14.6!](https://www.leagueoflegends.com/en-us/news/dev/dev-new-bot-ai-oh-my-coming-14-6/)

**Per-tier behaviour and handicaps (wiki, section marked "Outdated if new patch|11.5", so it predates the 14.6 AI)**
- On all tiers, bots get a faster revive time and send preset chat messages at game start and end. Before 14.6 they did not jungle. — [Wiki: Co-op vs. AI](https://wiki.leagueoflegends.com/en-us/Co-op_vs._AI)
- Intro bots:
  - are trapped in their fountain for a few minutes before joining the fight;
  - react much more slowly when retreating at low health or using abilities;
  - follow the recommended items and cannot use item actives;
  - have a "severely shortened" respawn timer, "about 10 seconds at the 20-minute mark".
  
  Source: [Wiki: Co-op vs. AI](https://wiki.leagueoflegends.com/en-us/Co-op_vs._AI)
- Beginner bots draw from a wider pool than Intro, use the recommended build without item actives, gank less effectively and use summoner spells. — [Wiki: Co-op vs. AI](https://wiki.leagueoflegends.com/en-us/Co-op_vs._AI)
- Intermediate bots:
  - "do not need line of sight to target their abilities": if a bot or an allied minion saw you enter a bush, they can target you there for several seconds;
  - use more advanced tactics such as lane swaps, frequent ganks and occasional 3-man pushes before 10 minutes;
  - "still gain items even if they were gold starved", which suggests level-based or bonus gold;
  - use summoner spells actively, use skins, and "attempt to dodge champion abilities when retreating".
  
  Source: [Wiki: Co-op vs. AI](https://wiki.leagueoflegends.com/en-us/Co-op_vs._AI)
- Earlier precedent (patch 4.5, 2014): bots "scan their surroundings at variable rates depending on difficulty setting and in-game threat level". Beginner bots scan at about one third of their former frequency. Intermediate bots scan 50–100% as often, depending on threat. The same update improved enemy/friendly strength evaluation and tower understanding, and added "attempt to dodge some skill shots". — [Wiki: Co-op vs. AI (History, V4.5)](https://wiki.leagueoflegends.com/en-us/Co-op_vs._AI)

**Bot champion pool**
- The wiki counts 111 champions available as bots for Co-op vs AI / Custom (variable `bots=111` on the page). Some bots are Co-op-only and some are Custom-only. Champions lose bot support when they are reworked or bugged. Example: Shyvana's bot was removed in 26.06 "due to the update". — [Wiki: Bots](https://wiki.leagueoflegends.com/en-us/Bots)
- 14.6 added 32 new bots (Braum, Diana, Fizz, Hecarim, Kai'Sa, Kassadin, Kennen, Kha'Zix, Lillia, Lissandra, Maokai, Milio, Mordekaiser, Nautilus, Nocturne, Poppy, Rakan, Renata Glasc, Rumble, Sejuani, Seraphine, Sett, Smolder, Tryndamere, Twisted Fate, Twitch, Urgot, Varus, Vayne, Vex, Vi, Viktor). It also restored 7 (Akali, Irelia, Lulu, Sona, Volibear, Xin Zhao, Yorick). — [Wiki: Bots, Patch History V14.6](https://wiki.leagueoflegends.com/en-us/Bots)
- Additions continued:
  - 25.16: Anivia, Gragas, Janna, Karma, Pantheon; Elise in Co-op only.
  - 25.18: Corki, Xerath, Jinx.
  - 25.19: Brand, Dr. Mundo, Jhin.
  - 25.24: Udyr.
  - 26.03: Swain, Teemo.
  - 26.04: Fiddlesticks, Heimerdinger, Sion, Yunara, Zaahen.
  - 26.08: Kog'Maw.
  
  Source: [Wiki: Bots](https://wiki.leagueoflegends.com/en-us/Bots)
- The champion table on the wiki's Co-op vs AI page is an old list (it includes Graves, Jax and Nidalee). It conflicts with the maintained list on the Bots page. Use the Bots page. — [Wiki: Co-op vs. AI](https://wiki.leagueoflegends.com/en-us/Co-op_vs._AI); [Wiki: Bots](https://wiki.leagueoflegends.com/en-us/Bots)

**14.6 rework: goals and architecture**
- Riot's stated 2023 goals: "Bots that jungle, gank, and take dragons!", "Team AI that helps bots work more strategically and cohesively", "Bots that can react towards meta shifts", "Bots that can scale to match your skill", "Editable bot behavior", and tools for quick iteration. — [/dev: Leveling Up Bots](https://www.leagueoflegends.com/en-us/news/dev/dev-leveling-up-bots/)
- Architecture: "a new Behavior Tree system for the Bot Decision Making logic … evaluating what action should be taken at the current time, with the highest priority actions being evaluated first. These actions are typically grouped into subtrees … for fighting, escaping, moving, jungling, buying items, leveling up spells, etc." Riot built it so the same tech can support other modes rather than writing "163 more customizations for ARAM bots", and floated future ML bots. — [/dev: Leveling Up Bots](https://www.leagueoflegends.com/en-us/news/dev/dev-leveling-up-bots/)
- Riot's data showed that "regardless of how many co-op vs. AI games a new player played prior to entering a PvP queue, these games would not improve the new player's chances of winning". This was a key reason for the rework. The old bots had "two champions in top lane and no jungle". — [/dev: Leveling Up Bots](https://www.leagueoflegends.com/en-us/news/dev/dev-leveling-up-bots/)
- The 14.6 launch blog lists:
  - 80+ PBE bugs fixed;
  - "heavily improved the itemization, movement, and combat";
  - use of Blast Cone, Honeyfruit and Scryer's Bloom plants;
  - an expanded pool;
  - better difficulty ramping between Intro and Beginner;
  - "Bots can now jungle, rotate between lanes, and take map objectives".
  
  Stated goal: Co-op should "feel more similar to an actual, PVP League of Legends game with the target of helping players learn the game". — [/dev: New Bot AI, Oh My! Coming 14.6!](https://www.leagueoflegends.com/en-us/news/dev/dev-new-bot-ai-oh-my-coming-14-6/)
- 14.6 patch history (wiki): "One bot is now designated as the jungler. It uses Smite, kills jungle monsters, and can gank lanes"; "Bots can now group together and kill epic monsters". — [Wiki: Bots, V14.6](https://wiki.leagueoflegends.com/en-us/Bots)

**Later bot updates (wiki patch history)**
- 14.12:
  - Custom games got the new AI, including Intro difficulty.
  - A role dropdown for bots was added; multiple bots can share a role.
  - Bots use Barrier and Teleport, Control Wards and trinkets "based on map and brush locations".
  - Bots try to destroy enemy wards and can use Rift Herald's ride ability.
  - Bots help the jungler bot with its first Red or Blue buff.
  
  Source: [Wiki: Bots](https://wiki.leagueoflegends.com/en-us/Bots)
- 14.20: bots ward with support-quest items, use Redemption and Stridebreaker actives, use Ignite properly, and use Flash and Teleport better. — [Wiki: Bots](https://wiki.leagueoflegends.com/en-us/Bots)
- 14.21: "Bots are now less aggressive in the early game". — [Wiki: Bots](https://wiki.leagueoflegends.com/en-us/Bots)
- 14.22: "Bots can now dodge certain skill shots"; "Bots now have higher objective priority"; Oracle Lens bots remember the locations of wards and enemies in brush; certain bots no longer use ultimates on objectives. — [Wiki: Bots](https://wiki.leagueoflegends.com/en-us/Bots)
- 25.16 (the largest later update):
  - In Custom games, bots change lanes to avoid overcrowding.
  - Bots no longer leash for their jungler.
  - "Bots will now prioritize objectives that enemies also show intent to via pings".
  - Bots ward the brush that enemies they intend to fight enter.
  - Bots ping Enemy Missing "and have context of such".
  - Bots collect Blood Roses.
  - Bots wait in the shop for passive gold.
  - "Improved crowd control context during combat; bots now chain crowd control more efficiently".
  - "Improved rules for objective-taking and contesting".
  
  Source: [Wiki: Bots](https://wiki.leagueoflegends.com/en-us/Bots)
- 26.06: updated Blast Cone logic for ranged bots; Shen bot only ults low-health allies who are in combat. — [Wiki: Bots](https://wiki.leagueoflegends.com/en-us/Bots)

**Bots in PvP queues**
- From 14.18 there is a new-player bot trial. Accounts with 5 or fewer Summoner's Rift games, or returning after a long absence, "will now be automatically matched with and against a number of bots", which "are meant to adapt to the player's skill in the first few games". This ends after 5 SR normal games, in Quickplay or Draft. Party members of those players also see the bots. 14.22 extended it to ARAM. — [Wiki: Bots](https://wiki.leagueoflegends.com/en-us/Bots); [Wiki: ARAM](https://wiki.leagueoflegends.com/en-us/ARAM)
- "During a player's first few games, new players might see bots in their non-ranked games." — [Wiki: Swiftplay, citing patch 14.18 notes](https://wiki.leagueoflegends.com/en-us/Swiftplay)

**Fight-or-retreat logic**
- Riot gives no numeric rules for when bots fight or retreat. Available descriptions:
  - Behaviour-tree subtrees for "fighting, escaping", with priority evaluated first — [/dev: Leveling Up Bots](https://www.leagueoflegends.com/en-us/news/dev/dev-leveling-up-bots/).
  - "Improved evaluation of enemy and friendly strength … tower mechanics … behaviors while under high threat" (4.5) — [Wiki: Co-op vs. AI](https://wiki.leagueoflegends.com/en-us/Co-op_vs._AI).
  - "Less aggressive in the early game" (14.21) — [Wiki: Bots](https://wiki.leagueoflegends.com/en-us/Bots).

### Inferences
- Riot's difficulty levers fall into three groups:
  - Information and reaction: scan rate, reaction delay, and line-of-sight cheating at the top tier.
  - Resources: faster respawn for weak bots; gold or items for strong bots even when starved.
  - Tactics: whether bots gank, lane-swap or group.
  
  Raw stat multipliers are not among them. This maps well to CPU teams in a 5–15 minute phone MOBA.
- The behaviour-tree approach has priority-ordered subtrees: escape > fight > objective > farm > move, plus a shared team-AI layer for objectives and pings. Riot chose it so one framework covers many champions and modes. That makes it a suitable template for many Pokémon with shared archetype trees.
- The 14.21 "less aggressive early" change and the Intro "trapped in fountain" rule are both about protecting new players' early game.

### Gaps
- No official numbers for per-tier handicaps after 14.6 (respawn, gold, damage, reaction time). The wiki's per-tier section is flagged as outdated.
- No official description of how the new bots decide to engage or retreat (thresholds, health ratios, power estimates).
- No 2026 dev blog on bots after 14.6 was found. Changes appear only as patch-note lines; the wiki history runs through 26.08.

## 2. Wild Rift bot modes, difficulties, and how Wild Rift handles AFK or disconnected players (bot takeover)

### Takeaway
Wild Rift has Co-op vs AI (classed as an "Adventure mode") and, since 2024, a single-player Training/"Champion Training" hub. It includes an offline 5v5 with 9 AI players and a 1v1 laning trainer, both with selectable bot difficulty. No official Riot page documents the WR difficulty names or handicaps. I also found no official page saying that WR's Summoner's Rift replaces an AFK or disconnected player with a bot. The only official-patch evidence of AI control is a WR 5.0 Arena note.

### Cited Findings
- Riot describes Co-op vs AI as "the perfect place to get your footing … our bots are finely tuned to take your hits and keep on ticking!" The article lists no difficulty tiers. The same article lists the other modes: Normal, Ranked (S-draft), Custom and Training Tool. — [WR Support: Map and Modes](https://support.riotgames.com/en-us/wild-rift/gameplay/map-and-modes)
- WR 5.2 (July 2024) added a Single-Player mode: "a custom game of Classic 5v5 with one player and 9 AI players. This does not require online connection to maintain the match." — [Wiki: WR V5.2](https://wiki.leagueoflegends.com/en-us/WR:V5.2)
- WR 5.3 (Oct 2024): "Single-player queue now accesses the Training screen … You can adjust the bot difficulty, and more difficulties will be added later." It offers Simulation Training (Classic 5v5 single-player with bots) and Laning Training ("Classic 1v1 vs a bot. Before the game, you can select your lane and matchup"). — [Wiki: WR V5.3](https://wiki.leagueoflegends.com/en-us/WR:V5.3)
- WR 6.1 (Apr 2025): "Slimmed the in-game bot difficulty interface. Added more champion bots, especially off-role champions." Queues were consolidated: Challenge modes are Legendary Ranked, Ranked and PvP; Adventure modes are ARAM, Duel, Co-Op vs AI and featured game modes. — [Wiki: WR V6.1](https://wiki.leagueoflegends.com/en-us/WR:V6.1)
- WR 6.3 (Oct 2025): "Single-player queue is renamed to Champion Training … Added Co-Op vs. AI mode (original entry retained)." — [Wiki: WR V6.3](https://wiki.leagueoflegends.com/en-us/WR:V6.3)
- The wiki's Wild Rift overview lists Co-op vs AI with "Intro" and "Intermediate". Those entries link to the LoL PC Co-op page anchors, so they may be copied from PC and should be treated as unverified. — [Wiki: League of Legends: Wild Rift](https://wiki.leagueoflegends.com/en-us/League_of_Legends:_Wild_Rift)
- WR 5.0 (Jan 2024), Arena section: "You can surrender the game if your teammate goes AFK or enables AI control of their champion." This shows that a player-enabled AI-control state exists at least in WR Arena. — [Wiki: WR V5.0](https://wiki.leagueoflegends.com/en-us/WR:V5.0)
- WR's official AFK article only describes penalties. It does not mention any bot takeover:
  - "Being AFK isn't limited to standing still at the fountain. If our system finds you're moving around the map in an intentionally unhelpful way, you may still be flagged as AFK."
  - Penalties "apply to all matchmade queues, including ARAM and CO-OP VS AI."
  
  Source: [WR Support: AFK and Leaving](https://support.riotgames.com/en-us/wild-rift/gameplay/afk-and-leaving)
- WR 2.4 (July 2021): "Initial AFK punishments for certain modes such as Co-Op vs AI have been made more lenient, since AFK behavior in these modes are less impactful to teammates." — [Wiki: WR V2.4](https://wiki.leagueoflegends.com/en-us/WR:V2.4)
- Under WR's behaviour score, players at 0–59 are limited to "Only bot and custom modes allowed". The score starts at 300 and the maximum is 330. Bot modes therefore double as the "penalty box". — [WR Support: Player Behavior System](https://support.riotgames.com/en-us/wild-rift/gameplay/wild-rift-player-behavior-system)

### Inferences
- WR treats bots in two ways:
  - Co-op vs AI as a low-stakes Adventure queue.
  - A single-player training hub: offline 5v5 against 9 AI, plus 1v1 lane practice with a chosen matchup.
  
  The offline, no-connection 5v5 is especially relevant for a phone-first game with CPU teams.
- A WR Arena teammate can hand control to AI, but in Arena this is treated as a reason to allow surrender rather than as seamless backfill. There is no evidence that WR SR backfills AFK humans with bots. Riot's AFK model in both games relies on remake, surrender and penalties.

### Gaps
- WR Co-op vs AI difficulty names and what each changes: not found on any official page reachable here. The wiki only has copied PC labels.
- Whether WR Summoner's Rift has any AI takeover for disconnected players, and how the Arena "AI control" toggle works: no official source found. The fandom wiki was not used (Cloudflare challenge). A web search found nothing official.

## 3. Surrender, remake, AFK detection and penalties, leaving/dodging penalties (LoL and Wild Rift)

### Takeaway
LoL Summoner's Rift surrender opens at 15:00 with 4/5 or 70% (unanimous with 3 or fewer active players). An AFK-surrender exists from 3:30 (unanimous). Swiftplay, and therefore Co-op vs AI, now opens surrender at 12:00 and drops to 3/5 or 50% at 25:00. LoL remake opens from 0:55 to 2:25 for a player idle or disconnected for 55 s, needs 2 yes votes in a 4v5, and is blocked if the team gave up First Blood before the disconnect. Wild Rift is faster:
- surrender at 5:00 with a unanimous vote, at 9:00 with >70% of active players;
- WR ARAM surrender at 7:00 since 7.1h;
- an automatic remake vote at 3:00.

AFK penalties escalate as queue delays and lockouts in LoL; Wild Rift uses a flat 150 s delay for 5 games.

### Cited Findings
**LoL surrender (Summoner's Rift)**
- A vote passes with "at least 4 out of 5 players or 70% of the team". On a team of 3 or fewer active players it must be unanimous. Abstaining counts as No. Disconnected or AFK players are not counted. The vote pop-up lasts 25 s. — [Wiki: Surrendering](https://wiki.leagueoflegends.com/en-us/Surrendering)
- A failed vote cannot be re-called for 3 minutes of game time, and it fails immediately once it can no longer pass. The instigator is anonymous and "cannot call for another surrender vote for 6 minutes". These rules come from patch 13.16, which also removed the instigator's name and added auto-resolve. — [Wiki: Surrendering](https://wiki.leagueoflegends.com/en-us/Surrendering); [Wiki: V13.16](https://wiki.leagueoflegends.com/en-us/V13.16)
- "On Summoner's Rift, surrenders cannot be called before the 15 minute mark. If a player is AFK, that player's team can surrender at any point after 3 minutes and 30 seconds of game time with a unanimous vote, or at 15 minutes with the normal vote rules." — [Wiki: Surrendering](https://wiki.leagueoflegends.com/en-us/Surrendering)
- History: the original minimum was 20 minutes; early surrender at 15 came later. Patch 10.24 introduced the AFK surrender at 10 minutes (unanimous), with a majority vote at 15. — [Wiki: Surrendering](https://wiki.leagueoflegends.com/en-us/Surrendering); [Wiki: V10.24](https://wiki.leagueoflegends.com/en-us/V10.24)
- There are three vote types: Surrender, AFK Surrender and Remake. A passed surrender makes the surrendering Nexus destroy itself, and the game ends as a normal win for the other team. — [Wiki: Surrendering](https://wiki.leagueoflegends.com/en-us/Surrendering)

**LoL surrender in other modes**
- Swiftplay: "Surrender time reduced to 12:00 from 15:00" (V26.02). From 25:00 a vote passes with 3 of 5 or ≥50%. The instigator can re-call after 3 min instead of 6. — [Wiki: Swiftplay/Patch history](https://wiki.leagueoflegends.com/en-us/Swiftplay/Patch_history); [Wiki: Swiftplay](https://wiki.leagueoflegends.com/en-us/Swiftplay); [Support: Swiftplay Game Mode](https://support.riotgames.com/en-us/league-of-legends/gameplay/swiftplay-game-mode) (support says "available starting at 12 minutes (70% of players required, typically 4/5), reduced at 25 minutes (50% of players required, typically 3/5)"). Note that the wiki's Swiftplay page body still says "from minute 15", which conflicts with its own patch history and with Riot support.
- ARAM: surrender from 8:00, majority 4/5 or 70%. The earlier unanimous-before-12:00 rule was apparently removed in V13.24. — [Wiki: ARAM](https://wiki.leagueoflegends.com/en-us/ARAM); [Wiki: Surrendering](https://wiki.leagueoflegends.com/en-us/Surrendering)
- URF: unanimous at 8 minutes, normal at 10. — [Wiki: URF](https://wiki.leagueoflegends.com/en-us/URF)
- Doom Bots (PvE): "Initial surrender time reduced to 10:00 from 15:00" (V25.18). — [Wiki: V25.18](https://wiki.leagueoflegends.com/en-us/V25.18)
- Brawl: the wiki says surrender opens at 15:00 with a 3-minute cooldown and needs 4/5 or 70%. Riot support says "No surrender! Teams that are losing badly get a special comeback buff". The two sources conflict. — [Wiki: Brawl](https://wiki.leagueoflegends.com/en-us/Brawl); contradicted by [Support: Brawl Game Mode](https://support.riotgames.com/en-us/league-of-legends/gameplay/league-of-legends-brawl-game-mode)
- Arena AFK rules (V25.18):
  - The AFK warning appears after 70 s of inactivity.
  - "After 180 seconds of inactivity, the inactive player's ally can surrender to exit the game safely during the shop phase, eliminating their team".
  - The client auto-quits after 300 s.
  - Activity means move, attack or cast orders, or shop interaction. Mouse movement and taking damage do not count. Detection is off during bye rounds and while spectating.
  
  Source: [Wiki: V25.18](https://wiki.leagueoflegends.com/en-us/V25.18)

**LoL remake**
- Riot timeline:
  - 0:00–0:55: activity is monitored, but /remake is unavailable.
  - 0:55–2:25: /remake unlocks if a player is disconnected or inactive for at least 55 seconds. A player who reaches 55 s at 2:15 gives their team until 2:45, because the team always gets at least 30 s.
  - After 2:25: no new remakes.
  
  Source: [Support: Remake FAQ](https://support.riotgames.com/en-us/league-of-legends/gameplay/remake-faq)
- Other remake rules:
  - Remake is unavailable if the player went AFK after their team gave up First Blood. Executions do not count; only a PvP kill does.
  - A team can start a remake vote only once.
  - "In a 4v5, at least two players must vote 'yes'… In a 3v5 or lower, a single player can make the call."
  - Remade games give no LP, BE or XP and record no win or loss for the others. They also don't count toward "low priority queue, unlocking icons or other content".
  
  Source: [Support: Remake FAQ](https://support.riotgames.com/en-us/league-of-legends/gameplay/remake-faq)
- The inactive player gets a loss, loses LP as if they had lost, and is flagged for AFK. At Diamond IV+, premade partners share the penalty. Other inactive players are penalised too, including anyone who stays idle in base while waiting for the remake. — [Support: Remake FAQ](https://support.riotgames.com/en-us/league-of-legends/gameplay/remake-faq)
- Remake is "available in normal and ranked Summoner's Rift, Howling Abyss, and rotating game modes, but not in bot matches." — [Support: Remake FAQ](https://support.riotgames.com/en-us/league-of-legends/gameplay/remake-faq)
- Internal inconsistency: the FAQ section of the same Riot page still says "disconnected for 90 consecutive seconds, and remains disconnected up to 3:00". That looks like a leftover older rule. The wiki matches the 55 s / 2:25 table. The wiki adds that the idle player gets a chat warning to leave spawn at 0:45 and a pop-up at 1:10. — [Support: Remake FAQ](https://support.riotgames.com/en-us/league-of-legends/gameplay/remake-faq); [Wiki: Surrendering#Remake](https://wiki.leagueoflegends.com/en-us/Surrendering)

**LoL AFK and leaving penalties**
- Escalating tiers:

  | Tier | Penalty |
  |---|---|
  | 0 | 1 min queue delay for 1 game |
  | 1 | 5 min delay for 5 games |
  | 2 | 10 min delay for 5 games |
  | 3 | 15 min delay for 5 games |
  | 4 | 24 h lockout, then the Tier 3 penalty |
  | 5 | 3-day lockout, then the Tier 3 penalty |
  | 6 | 7-day lockout, then the Tier 3 penalty |
  | 7 | 2-week lockout, then the Tier 3 penalty |

  — [Support: AFK FAQ](https://support.riotgames.com/en-us/league-of-legends/penalties/away-from-keyboard-afk-faq) (Riot's table says "followed by Tier 3 penalty, 1 game"; the wiki describes the Tier 4–7 follow-on as "15 minute queue delay for 5 games"; tiers 4–7 were added in [V11.19](https://wiki.leagueoflegends.com/en-us/V11.19))
- "If you come back to finish the match and your team wins, you will not be penalized for AFK." Penalties apply in all matchmade modes, never in Custom or Training. Ranked adds an LP deduction over the next several games, limited to the queue where it happened. A game counts toward reducing a queue delay only if it lasts at least 10 minutes and you were not flagged in it. — [Support: AFK FAQ](https://support.riotgames.com/en-us/league-of-legends/penalties/away-from-keyboard-afk-faq)
- AFK detection (wiki): "LeaverBuster will warn players who remain idle for 3 minutes, and automatically kick players who remain idle for 5 minutes". LeaverBuster also covers Co-op vs AI. — [Wiki: Leaver Buster](https://wiki.leagueoflegends.com/en-us/Leaver_Buster)
- Match Termination: for "severely disruptive behaviors" such as bulk-selling items or chain-feeding, the system triggers a surrender vote for everyone except the offender. If it passes, the offender and their premade are penalised, the affected team loses no LP or MMR, and the opponents get a win. If it fails, the affected team stays protected from LP or MMR loss. — [Support: Disruptive Game Termination FAQ](https://support.riotgames.com/en-us/league-of-legends/penalties/disruptive-game-termination-faq)
- Compensation Mode ("The Button"): during server-wide issues, no losses or leaves are recorded, no LP or MMR is lost, wins pay out at 50% LP/MMR, and full XP is granted. — [Support: Loss Prevented](https://support.riotgames.com/en-us/league-of-legends/gameplay/loss-prevented)

**LoL dodge penalties**
- Classic normal and ranked queues:
  - 1 dodge: 6 min queue penalty.
  - 2 dodges: 30 min.
  - 3+ dodges: 720 min (12 h).
  - Ranked also costs -5, -15 and -15 LP. Apex tiers lose 20 LP and take an MMR hit.
- ARAM: 15, 30 and 720 min, plus loss of the Blessed Card (third champion option).
- The penalty tier decays by one step every 24 h.
- Failing to lock in counts as a dodge.
- Missed ready checks escalate up to timed and permanent bans.

Source: [Support: Queue Dodging](https://support.riotgames.com/en-us/league-of-legends/gameplay/queue-dodging)

**Wild Rift surrender**
- "Surrenders are first available 5 minutes into a match, and initially require a unanimous vote to succeed. Once the match hits 9 minutes, you'll need over 70% of active players." Votes needed after 9:00 by active-player count: 5→4, 4→3, 3→3, 2→2, 1→1. Not voting counts as No. A failed vote has "a short cooldown". The vote starts from the Settings menu. (Article dated May 28, 2025.) — [WR Support: Remakes and Surrenders](https://support.riotgames.com/en-us/wild-rift/gameplay/remakes-and-surrenders-in-wild-rift)
- The early unanimous surrender at 5:00 was added in WR 2.4 (July 2021). — [Wiki: WR V2.4](https://wiki.leagueoflegends.com/en-us/WR:V2.4)
- WR 7.1h (June 24, 2026), ARAM section ("These changes extend to all ARAM variants"): "Standard Surrender delay reduced from 9:00 elapse to 7:00. Surrender vote can now tabulate based on the remaining active players, instead of strictly requiring 4 votes." This is an ARAM change, not a Summoner's Rift change. — [Wiki: WR V7.1h](https://wiki.leagueoflegends.com/en-us/WR:V7.1h)

**Wild Rift remake**
- "If a player is found to have been inactive/AFK for a certain period of time when the clock hits 3 minutes, the affected team will immediately enter a remake vote for the next 30 seconds." The vote passes with ≥30% of the affected team: 2 players in a 4v5, 1 in a 3v5. It is blocked if the leaver went AFK after the team gave up First Blood. — [WR Support: Remakes and Surrenders](https://support.riotgames.com/en-us/wild-rift/gameplay/remakes-and-surrenders-in-wild-rift)
- For everyone else, a remade game is "as if the match never happened": no XP or rewards, no rank change, and consumed boosts are refunded. The AFK player gets:
  - a loss, even in promos;
  - a 1-minute queue delay;
  - a LeaverBuster flag;
  - at Master+, premade partners share the penalty;
  - ranked queue restrictions by daily remake count (reset 00:00 UTC): 3rd→2 min, 4th→5 min, 5th→20 min, 6th→2 h, 7th→6 h.
  
  Source: [WR Support: Remakes and Surrenders](https://support.riotgames.com/en-us/wild-rift/gameplay/remakes-and-surrenders-in-wild-rift)
- "Team Composition Remake" in solo, duo and trio queues:
  - A 10-second option during the preparation phase if a team has 4+ champions of the same primary role, for example 4 Marksmen.
  - "The match is cancelled if at least one player opts for it, or if no decision is made by each player in the team."
  - Not available for 5-stacks.
  - The non-offending team gets 30 Hextech Energy.
  
  WR 6.1 describes the ranked version as triggering "at the end of the champion selection phase … 4 or more marksmen/mages", with a Mini Fortitude card for the enemy team. — [WR Support: Remakes and Surrenders](https://support.riotgames.com/en-us/wild-rift/gameplay/remakes-and-surrenders-in-wild-rift); [Wiki: WR V6.1](https://wiki.leagueoflegends.com/en-us/WR:V6.1)
- WR remake history:
  - 3.2 (May 2022): remake introduced, at first in Normal PvP only.
  - 3.5 (Nov 2022): "Remake vote will now trigger automatically instead of manual activation".
  - 6.1 (Apr 2025): a detected cheater terminates the match as a Remake.
  - 6.2 (Jul 2025): remake "can now be voted nay. It will also mention your team's gold lead".
  
  Sources: [Wiki: WR V3.2](https://wiki.leagueoflegends.com/en-us/WR:V3.2); [Wiki: WR V3.5](https://wiki.leagueoflegends.com/en-us/WR:V3.5); [Wiki: WR V6.1](https://wiki.leagueoflegends.com/en-us/WR:V6.1); [Wiki: WR V6.2](https://wiki.leagueoflegends.com/en-us/WR:V6.2)

**Wild Rift AFK and leaving penalties**
- "Going AFK or leaving a match will result in a 150 second queue delay for five matches." The delay also applies to party members. Each new AFK adds 5 more games: "if you have two games left … your 150 second queue delay will continue for seven games." With several penalised players in one lobby, the longest delay applies. — [WR Support: AFK and Leaving](https://support.riotgames.com/en-us/wild-rift/gameplay/afk-and-leaving)
- Ranked Fortitude: an AFK player who loses gets penalties plus extra Fortitude loss. A non-party teammate of an AFK player who loses gets extra Fortitude. Partied teammates see no change. — [WR Support: AFK and Leaving](https://support.riotgames.com/en-us/wild-rift/gameplay/afk-and-leaving)
- History:
  - 1.0: first AFK penalty cut from 30 to 10 min (3–6 min AFK) and from 60 to 20 min (6+ min AFK).
  - 3.2: ranked AFK deductions scale with how long the player was AFK. Teammates get back 20% or 50% of the Fortitude needed to prevent a loss, depending on the AFK duration.
  - 3.5: queue timeouts replaced with a matchmaking delay of 150 or 300 s for 3 or 5 games.
  
  Sources: [Wiki: WR V1.0](https://wiki.leagueoflegends.com/en-us/WR:V1.0); [Wiki: WR V3.2](https://wiki.leagueoflegends.com/en-us/WR:V3.2); [Wiki: WR V3.5](https://wiki.leagueoflegends.com/en-us/WR:V3.5)

### Inferences
- Both games follow the same layered model: a remake window in the first ~2–3 minutes for no-shows; a disconnect-aware AFK surrender; a normal surrender with a supermajority; and a late-game lower threshold (Swiftplay only). The penalty falls only on the leaver, with compensation for teammates.
- For 5–15 minute matches, Wild Rift's numbers (remake check at 3:00, unanimous surrender at 5:00, supermajority at 9:00, 7:00 in WR ARAM) are the closest precedent. LoL's 15:00 is tuned for 30-minute games.
- The trend from 2025 to 2026 is toward earlier surrenders in casual and fast queues: Swiftplay 15→12 (26.02), WR ARAM 9→7 (7.1h), Doom Bots 15→10 (25.18). Thresholds are also moving to "remaining active players" rather than a fixed 4 votes.
- "Remake not available in bot matches" plus "AFK penalties still apply in Co-op" (with leniency for first offences in WR 2.4) is a ready-made policy for CPU-heavy modes.

### Gaps
- Riot does not publish the exact WR inactivity threshold for remake ("a certain period of time") or the length of the surrender cooldown ("a short cooldown").
- No official confirmation of the LoL wiki's 3-minute warning / 5-minute kick idle timers.
- The Brawl surrender rule is unresolved (wiki vs. support conflict).
- No source states whether WR's 5:00 / 9:00 surrender rules also apply in WR Co-op vs AI.

## 4. Match length: typical game length and Riot's pacing targets and methods (LoL and Wild Rift)

### Takeaway
Riot markets Wild Rift as "15–20 minute matches". It gets there with a smaller map, no inhibitors, a Nexus that defends itself, and objective timers brought forward. 2026 patches keep tuning the "tempo": 7.2 pulled several late-game power ramps earlier, and 7.3 added Crystalline Overgrowth turret damage. For LoL I found no official current figure for average game length on traditional Summoner's Rift. Third-party estimates cluster around 28–32 minutes (unverified). Riot's own "faster LoL" tool is Swiftplay, with an explicit Sudden Death from 25:00. The wiki gives ARAM an average of about 20 minutes and Brawl about 10 minutes.

### Cited Findings
**Wild Rift**
- The store and marketing copy, quoted on the wiki, says: "destroy the enemy Nexus in 15-20 minute matches", and the map is "streamlined for faster games". — [Wiki: League of Legends: Wild Rift (Description)](https://wiki.leagueoflegends.com/en-us/League_of_Legends:_Wild_Rift)
- "Honey, we shrunk the map! Wild Rift's bite-size dimensions facilitate fast, action-packed matches … We've also done away with inhibitors—just destroy the base turret to get super minions … the Nexus itself now fends off intruders with powerful blasts … All of these changes have one thing in common: they're designed to reward quick, aggressive play, thereby promoting shorter games." — [WR Support: Map and Modes](https://support.riotgames.com/en-us/wild-rift/gameplay/map-and-modes)
- WR 7.2 (July 2026), "Battlefield Tempo Adjustments", aimed at "clearer game phases and a more consistent match flow":
  - Cannon and siege minions reach max bonus damage vs minions at 11:00 (was 12:00).
  - Super minions reach their max at 19 min (was 20).
  - All turrets reach max AD at 19 min (was 20), and max bonus AD rises from 125 to 130.
  - The base's shield starts to decay at 11 min (was 12).
  - The base reaches max AD at 18:30 (was 20:00).
  - The first in-base Scryer's Bloom spawns at 6 min (was 7).
  
  Source: [WR Patch 7.2 notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-2/)
- WR 7.2 also reworked bounties to be gold-based, with "dynamic bounty scaling" by team lead. A single takedown pays at most 700 bonus gold. — [WR Patch 7.2 notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-2/)
- WR 7.3:
  - All turrets now have plating that "will no longer disappear at six minutes", and turret health goes up. This aims for "a smoother transition out of the laning phase".
  - New Crystalline Overgrowth: crystals build up on turrets and detonate for true damage on a champion's first attack. There is a 50 s cooldown after a turret spawns; damage stays at its minimum for 30 s, then scales linearly over 160 s.
  - Jungle monsters now scale with the average champion level instead of game time.
  
  Source: [WR Patch 7.3 notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/)
- WR 7.1 (April 2026), ARAM: "This update reduces death timers and champion takedown gold. We've also added a portal from your base to mid lane for faster returns, as well as a new 'speed lane' between the outer turrets in mid." — [WR Patch 7.1 notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-1/)
- WR's 2025 annual letter says Riot is "leaning into faster matchmaking as a better choice for most players", except Legendary Queue, because a game can "quickly end due to a poor early-level gank or a misplayed first dragon fight". It also names "Volume of content to satisfy a faster-paced platform" as a lesson learned on mobile. — [WR Annual Player Letter](https://wildrift.leagueoflegends.com/en-us/news/dev/wild-rift-annual-player-letter/)
- Wild Rift's smaller map and "shorter game length" are named as design constraints when adapting champions. — [Wiki: Rammus/Development](https://wiki.leagueoflegends.com/en-us/Rammus/Development) (search snippet; not opened in full)

**LoL**
- Swiftplay's stated aim: "a faster way to experience authentic Summoner's Rift gameplay … doesn't punish early game disadvantages nearly as hard". Riot says "Almost all sources of gold and experience give out increasingly more rewards as the game progresses" and "most timing elements of the map have been accelerated". It also says "Swiftplay doesn't reflect a change in our approach to traditional Summoner's Rift … we're not making any changes to [core rules]". The blog gives no target length in minutes. — [/dev: Introducing Swiftplay](https://www.leagueoflegends.com/en-us/news/dev/dev-introducing-swiftplay/)
- Swiftplay Sudden Death: structures are "Overcharged". From 20:00, turrets lose 35% of their total armour and MR per minute. At 22:00 there is a warning. From 25:00, all targetable structures except the Nexus lose 3.3% of max health every 2 s. — [Wiki: Swiftplay](https://wiki.leagueoflegends.com/en-us/Swiftplay); [Support: Swiftplay Game Mode](https://support.riotgames.com/en-us/league-of-legends/gameplay/swiftplay-game-mode) ("any match that lasts a certain amount of time will enter Sudden Death")
- URF uses the same Sudden Death mechanism later: Overcharged from 35:00, a warning at 37:00, and structure decay from 40:00. — [Wiki: URF](https://wiki.leagueoflegends.com/en-us/URF)
- Wiki "Average game time" values by mode:
  - ARAM: 20 minutes — [Wiki: ARAM](https://wiki.leagueoflegends.com/en-us/ARAM)
  - Brawl: 10 minutes — [Wiki: Brawl](https://wiki.leagueoflegends.com/en-us/Brawl)
  - Swarm: 20–25 minutes real time — [Wiki search snippet: Swarm](https://wiki.leagueoflegends.com/en-us/Swarm)
- Riot's queue-dodging article frames a normal match as "set[ting] aside the next hour or so". — [Support: Queue Dodging](https://support.riotgames.com/en-us/league-of-legends/gameplay/queue-dodging)
- Third-party estimates of LoL SR length are unverified and of low quality (SEO blogs with no stated methodology):
  - about 28–32 minutes in ranked;
  - an undated table showing Gold 28:27 and Silver 29:26, including surrenders.
  
  Sources: [Dot Esports](https://dotesports.com/league-of-legends/news/how-long-is-an-average-league-of-legends-match); [Turbosmurfs](https://turbosmurfs.gg/article/how-much-time-wasted-on-lol) (web-search snippets only; not fetched)
- Pro play: the wiki's loading-screen tips put the average Worlds game at 35:23. — [Wiki search snippet: Loading Screen](https://wiki.leagueoflegends.com/en-us/Loading_Screen)

### Inferences
- Riot's mobile target (15–20 min) comes mainly from structural compression:
  - less map distance;
  - fewer structures (no inhibitors);
  - a self-defending Nexus;
  - earlier tempo breakpoints;
  - guaranteed late-game structure pressure, via turret decay in WR and Sudden Death in Swiftplay.
  
  It does not come from removing laning. For a 5–15 minute target, the same levers would need to be pushed further: Brawl's ~10-minute mode uses a team-health pool and no Nexus at all.
- Sudden Death, where structures lose health on their own after a set time, is the cleanest hard cap on match length Riot uses. In Swiftplay it begins at 25:00, about 5 minutes after Overcharge starts.

### Gaps
- No official Riot figure for average game length on current traditional LoL SR (2025–2026), and no recent official statement of a LoL game-length goal was found. Searches of Riot pages and the wiki turned up nothing.
- No official measured average for Wild Rift (only the "15–20 minute" marketing target) and no official average for Swiftplay.

## 5. Short-session modes: ARAM, Swiftplay, Arena, URF, Brawl (LoL) and Wild Rift's quick modes

### Takeaway
Riot shortens sessions with a consistent toolkit:
- start at level 3 with extra gold;
- a single lane or a small map;
- no recall and shopping only on death (ARAM);
- passive or shared gold and XP;
- minion waves that speed up over time;
- comeback bonuses (Swiftplay rubberbanding, Brawl's Yordle Magic);
- earlier objectives;
- structure-decay Sudden Death;
- skipping champion select (Swiftplay, Brawl).

Wild Rift rotates many quick modes: ARAM variants, URF, ARURF, Arena, Turbocharged Rift and others.

### Cited Findings
**Swiftplay (LoL; also the ruleset for Co-op vs AI)**
- No champion select: players pre-pick two roles and champions in the lobby. Champions start at level 3 with 1400 gold. — [Wiki: Swiftplay](https://wiki.leagueoflegends.com/en-us/Swiftplay)
- Gold and XP multipliers grow over time. "Rubberbanding" boosts comeback gold and XP, cuts rewards for killing badly behind players, and is capped at +100% per source. — [Wiki: Swiftplay](https://wiki.leagueoflegends.com/en-us/Swiftplay)
- Shared rewards: nearby allies get 30% of the bounty from dying minions within 1000 units, and 30% of non-epic jungle camp gold. — [Wiki: Swiftplay](https://wiki.leagueoflegends.com/en-us/Swiftplay)
- Objective and wave timing:
  - Turret plates fall at 10:00. Voidgrubs and Herald are removed.
  - Baron spawns at 12:00.
  - Only 2 drakes spawn, and 2 drake kills give Soul.
  - Elder Dragon spawns at 15:00.
  - Minions upgrade every 60 s (instead of 90) and siege minions appear every wave after the third.
  - After 11:35, a wave spawns every 25 s instead of 30.
  - Jungle camps respawn faster: 120 s instead of 135, and 270 s instead of 300 for buffs.
  
  Source: [Wiki: Swiftplay](https://wiki.leagueoflegends.com/en-us/Swiftplay)
- "Minion Frenzy": a takedown grants a 90 s buff. Spending it on a minion gives that minion +125 movement speed, +100% attack speed and 150–250% damage to minions and turrets, and the buff spreads to nearby minions. — [Wiki: Swiftplay](https://wiki.leagueoflegends.com/en-us/Swiftplay)
- Death timers: 12 s at levels 1–3, rising to 40 s by level 18. A time multiplier starts at 25 min, adds 5% per 15 s, and caps at +50% at 27:30. — [Wiki: Swiftplay](https://wiki.leagueoflegends.com/en-us/Swiftplay)
- Swiftplay launched in 25.S1.1, replacing Quickplay, and went global in 25.07. Players need summoner level 3. — [Wiki: Swiftplay](https://wiki.leagueoflegends.com/en-us/Swiftplay)

**ARAM (LoL)**
- Setup: one lane; each player gets 2–3 random champion options; 1400 starting gold; level 3 start; passive gold of 60 per 10 s from 1:00. — [Wiki: ARAM](https://wiki.leagueoflegends.com/en-us/ARAM)
- Recall is disabled, the fountain does not restore health, and shopping is possible only in base and after death. Health relics replace the fountain. — [Wiki: ARAM](https://wiki.leagueoflegends.com/en-us/ARAM)
- Waves spawn every 25 s, dropping to 13 s late. Minion speed rises from 325 to 425 between 18 and 30 min. Champions gain up to 25% bonus structure damage late. Minion upgrades come every 50 s. — [Wiki: ARAM](https://wiki.leagueoflegends.com/en-us/ARAM)
- Death timers run about 11–40 s by level. Surrender opens at 8:00. Average game time is about 20 min. — [Wiki: ARAM](https://wiki.leagueoflegends.com/en-us/ARAM)
- ARAM: Mayhem (from 25.21) adds augment picks at levels 3, 7, 11 and 15. — [Wiki: ARAM: Mayhem](https://wiki.leagueoflegends.com/en-us/ARAM:_Mayhem)
- Riot's ARAM page notes a 2-option Champion Cards pick within the first 12 s of champion select. Riot's random map rotation, which started in 25.13, picks among Howling Abyss, Butcher's Bridge and Koeshin's Crossing. — [Support: ARAM Game Mode](https://support.riotgames.com/en-us/league-of-legends/gameplay/aram-game-mode)

**URF (LoL)**
- Abilities cost no mana or energy. Champions get +300 ability haste and summoner-spell haste. Kill base gold is 200. "Heal Embargo" makes healing 50% effective at the start, rising to 100% at 25 min. The level cap is 30. Surrender: unanimous at 8 min, normal at 10. Sudden Death runs from 40 min. — [Wiki: URF](https://wiki.leagueoflegends.com/en-us/URF)

**Arena (LoL)**
- 8 teams of 2 play a round-robin tournament. Each round is a Shop/Augment phase followed by Combat. Champions fully reset between phases. — [Wiki: Arena](https://wiki.leagueoflegends.com/en-us/Arena)
- Champions start at level 3 and gain +2 levels per round up to round 5, then +1 per round. — [Wiki: Arena](https://wiki.leagueoflegends.com/en-us/Arena)
- Each team has 100 Team Health and loses health on each defeat. Damage per loss increases in rounds 5, 9, 13 and 17. Placing 1st–4th counts as a victory. — [Wiki: Arena](https://wiki.leagueoflegends.com/en-us/Arena)
- AFK handling (70 s / 180 s / 300 s) is described in Q3 above. — [Wiki: V25.18](https://wiki.leagueoflegends.com/en-us/V25.18)

**Brawl (LoL)**
- 5v5 on the single-lane Bandlewood map. There is no champion select and no roles; the whole lane is always visible; a base gate holds players for the first 15 s. — [Wiki: Brawl](https://wiki.leagueoflegends.com/en-us/Brawl)
- Each team starts with 250 team health. A champion kill takes 5, a minion kill takes 1, and each allied minion escorted through the enemy portal takes 1. — [Wiki: Brawl](https://wiki.leagueoflegends.com/en-us/Brawl)
- When the score gap is large, the losing team gets the "Yordle Magic" buff: +20% damage dealt and 20% damage reduction. Respawn takes 6–28 s by level. Average game length is about 10 min. — [Wiki: Brawl](https://wiki.leagueoflegends.com/en-us/Brawl)
- Riot: "Passive income and experience growth are cranked way up." — [Support: Brawl Game Mode](https://support.riotgames.com/en-us/league-of-legends/gameplay/league-of-legends-brawl-game-mode)

**Wild Rift quick modes**
- WR ARAM:
  - Everyone starts at level 3 with 1,700 gold. The XP bar "gradually fill[s] up at a set rate" even away from fights.
  - Recall is disabled and you can shop only after dying ("fast back"). Healing Relics replace the fountain.
  - "ARAM minions gradually move faster as a game progresses."
  - A Snowball summoner spell acts as a gap closer.
  
  Source: [WR Support: ARAM in Wild Rift](https://support.riotgames.com/en-us/wild-rift/gameplay/aram-in-wild-rift)
- WR 7.1h: WR ARAM surrender at 7:00. WR 7.1 ARAM: shorter death timers, a base-to-mid portal and a mid "speed lane". — [Wiki: WR V7.1h](https://wiki.leagueoflegends.com/en-us/WR:V7.1h); [WR Patch 7.1 notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-1/)
- WR URF:
  - Abilities are free, and 40% of bonus mana is converted to health.
  - Heals and shields start at 50% power and gain 3.5% effectiveness per minute.
  - A URF cannon by each fountain launches champions across the map.
  - Gold and XP are boosted, jungle camps respawn faster, and minions spawn and move faster.
  - Outer turrets have 5 plates and take a "defensive hit at 3 minutes".
  
  Source: [WR Support: URF in Wild Rift](https://support.riotgames.com/en-us/wild-rift/gameplay/ultra-rapid-fire-urf-mode-in-wild-rift)
- WR rotation for Jul 9 – Sep 21, 2026: ARURF, AAA ARAM, Arena, Doublecast, Unbound Frenzy, Spellbook ARAM, Classic AAA ARAM, Turbocharged Rift, URF and Ultimate Spellbook. — [WR Support: Rotating Game Modes](https://support.riotgames.com/en-us/wild-rift/events/rotating-game-modes)
- Turbocharged Rift was added in WR 6.3c (Nov 11, 2025): "Jump into faster-paced battles on the Rift!" No detailed rules were found. — [Wiki: WR V6.3c](https://wiki.leagueoflegends.com/en-us/WR:V6.3c)

### Inferences
- The modes with the shortest sessions, Brawl (~10 min) and Arena (rounds), drop the Nexus-siege structure entirely. They use a depleting team-health pool with points for kills and objectives, plus a comeback buff. For a 5–15 minute phone match, a team-score or health-pool win condition, with Sudden Death as a backstop, is the most proven way to put a hard ceiling on length.
- Level-3 starts, extra starting gold and passive XP/gold appear in Swiftplay, ARAM, WR ARAM and Arena. They skip the slow first 2–3 minutes and get abilities online immediately.
- No recall plus shopping only on death (ARAM) removes downtime and "back" trips. Shared minion and jungle gold (Swiftplay) reduces the cost of last-hitting on touch controls.

### Gaps
- Detailed rules of WR Turbocharged Rift and the WR Arena format are not covered by any official page reachable here.
- Average durations for WR ARAM, WR URF and LoL Swiftplay: no official figures found.
- The values in WR ARAM's minion-speed table and its healing-reduction details were not extracted cleanly from the support page.
