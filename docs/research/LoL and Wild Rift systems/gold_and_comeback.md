# Gold income and comeback / anti-snowball mechanics in League of Legends (2026 season) and Wild Rift

Research date: 2026-12-03. LoL is on the 26.x patch line (the wiki has patch pages up to V26.23); Wild Rift's official site is on 7.3g (published 2026-11-25). Sources: the official community wiki (wiki.leagueoflegends.com, read as raw wikitext through its API), official LoL patch notes on leagueoflegends.com, and official Wild Rift patch notes on wildrift.leagueoflegends.com. I did not use fandom wikis. In the wikitext, `{{g|N}}` means N gold.

## 1. Champion kill gold: base value, bounty and shutdown formulas, First Blood, assist gold

### Takeaway
LoL champion bounties are no longer based on kill or death streaks (that ended in V14.21). Instead a bounty rises or falls with the gold the champion earns and gives away. The base is 300g until level 6, then +10g per level up to 420g at level 18. First Blood gives +100g again from 26.1. Assist gold is half of the kill bounty, capped at 50% of the base bounty, and split among the assisters. Shutdown gold is held back when the dead champion's team is not clearly winning, and is fully suppressed while objective bounties are active.

### Cited Findings
**Base bounty and First Blood**
- Base champion gold bounty: 300g until level 6, then +10g per level, capped at 420g (levels 7–18 give 310…420). This value has applied since V25.09; before that it was a flat 300g. — [Champion gold bounties (wiki)](https://wiki.leagueoflegends.com/en-us/Champion_gold_bounties)
- First Blood gives +100 bonus gold. It was re-added in V26.01. It had been removed in V25.S1.1, when Feats of Strength were added. — [Champion gold bounties (wiki)](https://wiki.leagueoflegends.com/en-us/Champion_gold_bounties); Riot confirms: "Since we've removed Feats of Strength, First Blood and the first turret destroyed once again grant increased gold… First Blood once again grants +100g to the killer." — [Patch 26.1 notes (Riot)](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Before V25.S1.1, First Blood also added 50 bonus gold to the assist bounty. The current wiki does not mention this for the re-added version. — [Champion gold bounties (wiki)](https://wiki.leagueoflegends.com/en-us/Champion_gold_bounties)

**Assist gold**
- An assist bounty is generated only when a kill is assisted. It is "always half of the kill bounty that the slain champion has dispensed, capped at 50% of the base amount", and it is shared equally among the assisters. The killer always receives the full kill bounty. — [Assist (wiki)](https://wiki.leagueoflegends.com/en-us/Assist); [Champion gold bounties (wiki)](https://wiki.leagueoflegends.com/en-us/Champion_gold_bounties)
- Assist window: a champion gets an assist if they damaged or crowd-controlled the victim (or healed, shielded or buffed the killer or another assister) within **15 s** before the death on Summoner's Rift (20 s on Howling Abyss). The kill-credit timer is the same, so a champion can get the kill even if a minion or turret lands the last hit. — [Assist (wiki)](https://wiki.leagueoflegends.com/en-us/Assist); [Kill (wiki)](https://wiki.leagueoflegends.com/en-us/Kill)
- Early-game assist reduction: assist bounties pay 50% of normal value until 0:55, then rise by 0.416% per second to 100% at 2:55. This applies since V26.01; before that the ramp ran from 1:30 to 3:30. — [Champion gold bounties (wiki)](https://wiki.leagueoflegends.com/en-us/Champion_gold_bounties)
- Executions: if a minion, monster or turret kills a champion that no enemy champion has touched within the timer, no bounty is paid and the victim's bounty is unchanged. — [Kill (wiki)](https://wiki.leagueoflegends.com/en-us/Kill)

**Bounty accrual (the current gold-based system)**
- Bounties go up and down in 1g steps. A champion gains bounty as follows:
  - **1 bounty gold per 3 gold** earned from champion kills or assists.
  - **1 bounty gold per 20 gold** from "Gold Value sources" (minions, monsters, support-item gold generation) while neutral or positive.
  - **1 bounty gold per 7 gold** from those same sources while negative, so a feeding player recovers their value faster.
  - Shutdown gold that a killer earns while already in a positive state does not add to the killer's own bounty.
  — [Champion gold bounties (wiki)](https://wiki.leagueoflegends.com/en-us/Champion_gold_bounties)
- Depreciation on death: the bounty falls by **1 per 3.5 gold** paid out to the killer and assisters. Any Shutdown bounty is removed entirely instead, up to the per-death maximum. The minimum kill bounty is **50g**. — [Champion gold bounties (wiki)](https://wiki.leagueoflegends.com/en-us/Champion_gold_bounties)
- 2026 tuning history, confirmed in Riot's notes:
  - 26.1 made bounties lose value faster on death: "Base kill gold devaluation per 1 gold given on death: 0.2 ⇒ 0.4" (1 per 5 → 1 per 2.5).
  - 26.1 made them recover faster from farming: "Base kill gold revaluation per 1 gold earned: 0.1 ⇒ 0.2" (1 per 10 → 1 per 5).
  - Riot's reason: "reducing the value of frequently-killed champions but letting them re-earn their way back to full value faster… players are nudged toward ganking other lanes." — [Patch 26.1 notes (Riot)](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
  - 26.3 partly reversed this: "Devalue rate on death: 1 per 2.5 gold given out ⇒ 1 per 3.5… Re-increment rate from farming: 1 per 5 gold earned ⇒ 1 per 7", because 26.1 "created scenarios where champion kills feel valueless." — [Patch 26.3 notes (Riot)](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-3-notes/)
- Internal inconsistency in Riot's 26.1 text: the example "dying and giving away 300g will reduce your base kill gold by 75g" matches a rate of 1 per 4, not the 0.4-per-gold rate stated in the same note (which would give 120g). — [Patch 26.1 notes (Riot)](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)

**Shutdown, buffer and caps**
- Buffer: the first 100 bounty gold after a champion becomes positive does not count. Anything above base + 100 is "Shut Down gold". It is shown on the scoreboard to both teams, rounded to the nearest 50, and a kill is announced as "Shut Down". — [Champion gold bounties (wiki)](https://wiki.leagueoflegends.com/en-us/Champion_gold_bounties)
- Extended bounty: one kill can pay at most **base + 700** (so 1,000–1,120g). Any excess carries over to the champion's next life, so a champion can be shut down several times in a row. — [Champion gold bounties (wiki)](https://wiki.leagueoflegends.com/en-us/Champion_gold_bounties)
- On Summoner's Rift, bounty changes are delayed until 5 s after the champion leaves combat with enemy champions. Gold from champion, item and rune gold-generation effects never counts toward bounties. — [Champion gold bounties (wiki)](https://wiki.leagueoflegends.com/en-us/Champion_gold_bounties)
- The wiki's theoretical maximum for one teamfight (excluding gold effects) is (420+700)×5 + (420/2)×5 = 6,650g, as of V25.09. — [Gold (wiki)](https://wiki.leagueoflegends.com/en-us/Gold)

**Team-state suppression (anti-snowball and anti-throw)**
- After **6:00**, if a team is "not convincingly winning", its Shutdown gold is cut by 30% / 60% / 90% / 100% in stages as the game nears equilibrium.
  - "Advantage" combines team gold (weighted most), XP, turrets and monsters. It is the same calculation used for objective bounties.
  - The positive bounty keeps accruing in the background and comes back instantly once the team gains a clear advantage.
  - History: V25.06 moved the start from 14:00 to 6:00. V25.09 changed the rule from applying to teams that are "convincingly losing" to teams that are "not convincingly winning", so it can now apply to both teams.
  — [Champion gold bounties (wiki)](https://wiki.leagueoflegends.com/en-us/Champion_gold_bounties)
- While objective bounties are active, all Shut Down gold of the losing team is suppressed. — [Champion gold bounties (wiki)](https://wiki.leagueoflegends.com/en-us/Champion_gold_bounties); [Objective bounties (wiki)](https://wiki.leagueoflegends.com/en-us/Objective_bounties)

**Old streak-tier system (removed in V14.21; useful for design comparison)**
- As of V14.10, positive tiers paid 400 / 500 / 600 / 700 / 800 / 900 / 1000 for tiers +2 to +8.
- Negative tiers lost 25% per death: 267 / 200.25 / 150.19 / 112.64 / 100, with a floor of 100.
- V14.21 replaced this with "total gold earned" accrual.
— [Champion gold bounties (wiki)](https://wiki.leagueoflegends.com/en-us/Champion_gold_bounties)
- Kill-streak announcements still exist but are cosmetic: 3 Killing Spree, 4 Rampage, 5 Unstoppable, 6 Dominating, 7 Godlike, 8+ Legendary. — [Kill (wiki)](https://wiki.leagueoflegends.com/en-us/Kill)

### Inferences
- LoL's anti-snowball design has three separate layers:
  1. Each champion's own value follows the gold they earn and give away.
  2. A team-level throttle removes shutdown gold unless the shutdown would actually help the losing side catch up.
  3. Objective bounties take over as the main comeback channel when a team is far behind.
- The asymmetric farm-accrual rates (1:20 when positive, 1:7 when negative) let a player who died a lot regain full value by farming instead of staying a cheap target. This rule translates directly to an energy-based game.

### Gaps
- Riot does not publish the exact equilibrium thresholds for the 30/60/90/100% suppression stages. The wiki describes them only qualitatively.
- I found no confirmation of whether the re-added First Blood still adds a bonus to the assist bounty.

## 2. Objective bounties (LoL): activation, payout, eligible objectives, announcement

### Takeaway
Objective bounties can activate from 14:00, 60 s after a team falls below a hidden deficit threshold. Team gold deficit counts most; XP, turrets and epic monsters also count. Each bounty pays a base value plus 10% of the team gold deficit, capped at 1,000g, split equally among all five players. They are shown to both teams on the minimap and scoreboard. I found no 2026 changes.

### Cited Findings
- Only on Summoner's Rift. Eligible "starting from 14:00 game time". — [Objective bounties (wiki)](https://wiki.leagueoflegends.com/en-us/Objective_bounties)
- Eligibility is based on "team stats": gold, experience, epic monsters slain and turrets destroyed, each weighted differently, with team gold the most important. "The exact parameters of the system are intentionally left obscured." V25.09 made gold advantages weigh "significantly more" and objectives less. — [Objective bounties (wiki)](https://wiki.leagueoflegends.com/en-us/Objective_bounties)
- Activation and deactivation:
  - Bounties activate **60 s after** a team drops below the threshold and stays there.
  - All bounties deactivate immediately if the team takes the lead.
  - If the team climbs back above the threshold, bounties linger for **up to 30 s** (depending on how close the deficit is). Only one more bounty can be claimed during that time.
  - History: the linger was 60 s → 30 s in V14.21, and 15 s / 5 s / 60 s in earlier versions.
  — [Objective bounties (wiki)](https://wiki.leagueoflegends.com/en-us/Objective_bounties)
- Payout = base value + **10% of the team gold deficit**, updated live, capped at **1,000g** per objective. This applies since V25.09; before that, bounties scaled by up to +60% of base. The payout is split equally among all team members regardless of range or death. A marked turret pays even if a minion destroys it. — [Objective bounties (wiki)](https://wiki.leagueoflegends.com/en-us/Objective_bounties)
- Base (minimum) values, unchanged since V25.09:

  | Objective | Base bounty |
  |---|---|
  | Baron Nashor | 300 (was 500 before V14.21) |
  | Dragons and Elder Dragon | 500 |
  | Rift Herald | 500 |
  | Outer turrets | 250 |
  | Inner turrets | 400 |
  | Nexus turrets | 400 |

  Inhibitor turrets and Void Grubs are not listed. Objective-bounty gold is in addition to the objective's normal reward. — [Objective bounties (wiki)](https://wiki.leagueoflegends.com/en-us/Objective_bounties)
- Announcement and UI:
  - Shown to both teams. Announced and tracked at the bottom right of the minimap and the top of the scoreboard.
  - Bountied objective icons have a gold trim on the losing team's minimap.
  - Bountied targets have a different health bar (since V12.1).
  - Values can be pinged from the scoreboard.
  — [Objective bounties (wiki)](https://wiki.leagueoflegends.com/en-us/Objective_bounties)
- Gold from champion, item and rune gold-generation effects never counts toward the calculation (since V12.13). — [Objective bounties (wiki)](https://wiki.leagueoflegends.com/en-us/Objective_bounties)
- Interaction with champion bounties: when objective bounties activate, the losing team's Shut Down gold is fully suppressed (since V25.S1.3). — [Objective bounties (wiki)](https://wiki.leagueoflegends.com/en-us/Objective_bounties)
- A search of the wiki's V26.x patch pages for "objective bounties" found nothing, so the system appears unchanged through 2026. The 2026 rework did change the epic monsters' base rewards (see section 4). — [wiki search API](https://wiki.leagueoflegends.com/en-us/api.php?action=query&list=search&srsearch=intitle%3AV26%20%22objective%20bounties%22)

### Inferences
- The design deliberately pays the whole trailing team (split five ways, no range requirement) and makes the bounty visible to the leading team. That gives both sides a point to fight over rather than handing out free gold.
- Note the interaction with 2026: epic monsters' own gold was cut a lot in 26.1 (Baron and Elder 850 total). A 300–1,000g Baron objective bounty is therefore now a large share of Baron's total value for a losing team. This is my inference from combining the two sources.

### Gaps
- The exact thresholds are hidden by design.
- An older rule (V12.4) doubled the threshold when a team had two or more support items. It is commented out on the current wiki page, so I cannot confirm whether it still applies.

## 3. Turret plating (LoL), including the 2026 season changes

### Takeaway
Patch 26.1 (January 2026) rebuilt the plating system:
- Every lane turret (outer, inner and inhibitor; not Nexus turrets) now has 5 permanent plates worth **120g local** each.
- Turrets no longer give local gold when destroyed; the local gold moved into the plates.
- Outer-turret plate value decays by 10g per minute from 11:00, to a floor of 80g.
- Global gold is 50 (outer) / 25 (inner) / 25 (inhibitor) / 50 (Nexus).
- The first turret pays a 300g bonus shared among nearby players.

### Cited Findings
- 26.1 headline: "all turrets (except Nexus turrets) now have turret plates, rewarding champions for partial success when sieging… The total gold from these turrets isn't changing much as the total local gold has mostly been shifted into the individual turret plates themselves." — [Patch 26.1 notes (Riot)](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Plates:
  - 5 per lane turret, claimed at **10/25/45/70/100% missing HP** (was 20/40/60/80/100%).
  - "Plates are now permanent instead of falling off at 14 minutes."
  - "Turret plate gold: 125 ⇒ 120." Older value: 175 until V13.20.
  — [Patch 26.1 notes (Riot)](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/); [Turret (wiki)](https://wiki.leagueoflegends.com/en-us/Turret)
- Outer turret plate decay: "Plate value reduces by 10g per minute at minute 11, capped at -40". Outer local gold: "Maximum local gold: 875 ⇒ 600; Minimum local gold: 250 ⇒ 400" (5 × 120 down to 5 × 80). Outer turrets also lose 15 armor/MR per minute from 11:00 (capped at −60). — [Patch 26.1 notes (Riot)](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/); [Turret (wiki)](https://wiki.leagueoflegends.com/en-us/Turret)
- Inner turret local gold: "425/675 ⇒ 600 spread across 5 plates" (mid/side). Inhibitor turret local gold: "375 ⇒ 600 spread across 5 plates". Outer turret local destruction gold: 250 ⇒ 0. — [Patch 26.1 notes (Riot)](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Current turret stats (wiki infobox):

  | Turret | Health | Global gold | Local gold on kill | Plates | Armor / MR |
  |---|---|---|---|---|---|
  | Outer | 9,000 | 50 | 0 | yes | 60 |
  | Inner | 5,000 | 25 | 0 | yes | 60 |
  | Inhibitor | 4,750 | 25 | 0 | yes | 60 |
  | Nexus | 3,500 | 50 | 0 | no | 60 |

  Nexus turrets respawn 3 minutes after being destroyed, at 40% max HP. — [Turret (wiki)](https://wiki.leagueoflegends.com/en-us/Turret)
- Who gets local gold (turrets and plates):
  - Split among champions alive within **1,200 units** when the turret or plate falls.
  - Also anyone who landed the killing blow, or whose own or summon damage (including the Rift Herald mercenary) contributed within the last **10 s**, regardless of range or death.
  - Global gold goes to every team member regardless of range or death.
  — [Turret (wiki)](https://wiki.leagueoflegends.com/en-us/Turret); [Gold (wiki)](https://wiki.leagueoflegends.com/en-us/Gold)
- First turret: "Nearby players are now rewarded a share of 300g for destroying the first turret of the game" (re-added in 26.1). History: 150 → 300 in V14.11; removed in V25.S1.1 with Feats of Strength; re-added in V26.01. — [Patch 26.1 notes (Riot)](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/); [Turret (wiki)](https://wiki.leagueoflegends.com/en-us/Turret)
- Bulwark (temporary defense after plates fall):
  - At 90/75/55/30% health the turret gains a stack for 20 s. Durations overlap.
  - Each stack gives **30–50 bonus armor and MR**, scaling with 0–5 enemy champions within 850 units, up to 4 stacks.
  - 26.3 changed this from 20–100 per plate ("resist solo pushes a little better and blockade teams less well").
  — [Turret (wiki)](https://wiki.leagueoflegends.com/en-us/Turret); [Patch 26.3 notes (Riot)](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-3-notes/)
- Other 26.1 turret rules:
  - Turrets take 20% more damage from melee champions. This replaced "plates take 17% less from minions and ranged champions".
  - The 3D plate models were removed; plates now show only as health-bar segments.
  — [Patch 26.1 notes (Riot)](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- New in 26.1, Crystalline Overgrowth:
  - Lane turrets build up crystals after a 90 s startup. The next enemy champion attack deals bonus true damage.
  - Damage is 2–3.3% of the turret's max HP at an attacking-team average level of 1, up to 8.8–18.9% at level 18.
  - Damage stays at minimum for 60 s, then scales up linearly over 240 s.
  - Riot's intent: "an accessible Demolish-like tool to enable small pushes… not something that's only useful for perma-pushers or only useful for comebacks."
  — [Patch 26.1 notes (Riot)](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Discrepancy: the 26.1 notes list "NEW: Turret Plates claimed at 10/25/45/70/100% missing HP" under the *Nexus Turrets* heading, which contradicts their own intro ("except Nexus turrets"). The wiki's Nexus turret infobox has no Turret Plating item. — [Patch 26.1 notes (Riot)](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/); [Turret (wiki)](https://wiki.leagueoflegends.com/en-us/Turret)

### Inferences
- Plates are LoL's "partial-progress payout": a small siege earns gold even if the turret survives. Making them permanent (2026) turns them from an early-lead accelerator into a steady reward for pushing throughout the game.
- The outer-plate decay (120 → 80) keeps some early-pressure advantage while "still leaving a moderate amount of gold for those who never had early pressure" (Riot's words).

### Gaps
- The wiki infobox does not state the exact plate value timeline (whether the −10g per minute is stepped or continuous). The official wording is "reduces by 10g per minute at minute 11, capped at -40".

## 4. Passive gold, minion gold, and role quests that redistribute gold

### Takeaway
- Starting gold is 500. Passive income is 20.4g per 10 s from 1:05.
- Minions pay melee 20g, caster 14g, siege 50g (+1 per 90 s upgrade), and only the last-hitter gets the gold.
- 2026 Role Quests move gold and XP between roles:
  - Bot lane: +300g on completion, then +2g per minion and +40g per takedown.
  - Jungle: +10g and +10 XP per camp after completion.
  - Support: World Atlas "Shared Riches" (18g per charge).
  - Top and mid: XP and stats instead of gold.
- Epic monster gold was cut a lot in 26.1.

### Cited Findings
**Passive gold**
- Summoner's Rift: 500 starting gold. Passive gold is 20.4g per 10 s, starting at 1:05 and paid every 0.5 s. ARAM: 1,400 starting gold and 60g per 10 s from 1:00. A champion can equip only one gold-income (economy) item at a time. — [Gold (wiki)](https://wiki.leagueoflegends.com/en-us/Gold)

**Minion gold**
- Per minion:
  - Melee minion: **20g**.
  - Caster minion: **14g**.
  - Siege minion: **50g, +1 per upgrade** (minions upgrade every 90 s).
  - Super minion: the infobox also says "50 + 1 every upgrade".
  — [Melee minion](https://wiki.leagueoflegends.com/en-us/Melee_minion); [Caster minion](https://wiki.leagueoflegends.com/en-us/Caster_minion); [Siege minion](https://wiki.leagueoflegends.com/en-us/Siege_minion); [Super minion (wiki)](https://wiki.leagueoflegends.com/en-us/Super_minion)
- The Siege and Super pages also contain a line "Have a gold bounty equal to 45 (+0.35 / 90s)" that appears to be a mode-specific (probably ARAM) note. Treat the super minion value as uncertain.
- Wave value (as of V26.01): average 118.66g at 0:30, 115g at 14:00, 121.5g at 15:00, 148g at 25:00, 137g at 30:00. Average gold per CS is 18.7 → 27.4. — [Minion (wiki)](https://wiki.leagueoflegends.com/en-us/Minion_(League_of_Legends))
- Wave timing:
  - Waves every 30 s from 0:30, every 25 s from 14:00, every 20 s from 30:00.
  - Siege minions come every 3rd wave before 14:00, every 2nd wave after 14:00, and every wave after 25:00.
  - A destroyed inhibitor adds 1 super minion in that lane, or 2 per lane if all inhibitors are down.
  — [Minion (wiki)](https://wiki.leagueoflegends.com/en-us/Minion_(League_of_Legends))
- Classic Summoner's Rift gives minion gold only to the last-hitter. Some other modes give nearby non-killers gold too. — [Kill (wiki)](https://wiki.leagueoflegends.com/en-us/Kill); [Gold (wiki)](https://wiki.leagueoflegends.com/en-us/Gold)

**Role Quests (new in 26.1; only in queues with assigned positions)**
- Top / mid / bot lane quests:
  - Points: 1,200 for top, 1,350 for mid and bot.
  - Sources: takedowns, minions, plates, turrets and epic monsters. Minion, turret and plate points are 2× in your own lane. Points also accrue passively, mostly while in your own lane.
  - "Drive your opponent out of lane or kill them to slow their quest progress!"
  — [Patch 26.1 notes (Riot)](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/); [Role Quests (wiki)](https://wiki.leagueoflegends.com/en-us/Role_Quests)
- Bot lane quest reward: **+300g**, then **+2 bonus gold per minion kill** and **+40 bonus gold per champion takedown**. The takedown bonus was cut from 50 to 40 in V26.09. — [Role Quests (wiki)](https://wiki.leagueoflegends.com/en-us/Role_Quests); [V26.09 (wiki)](https://wiki.leagueoflegends.com/en-us/V26.09)
- Top quest reward:
  - +600 XP.
  - +11% bonus XP from all sources.
  - +80 bonus XP per champion takedown.
  - Level cap raised to 20.
  - Unleashed Teleport (390 s cooldown).
  — [Role Quests (wiki)](https://wiki.leagueoflegends.com/en-us/Role_Quests)
- Mid quest reward: +8% bonus AD and +8% AP, plus free tier-3 boots. — [Role Quests (wiki)](https://wiki.leagueoflegends.com/en-us/Role_Quests)
- Jungle quest reward (35 pet treats): Primal Smite, **+10 bonus gold and +10 bonus XP from jungle camps**, and extra movement speed in the jungle and river. — [Role Quests (wiki)](https://wiki.leagueoflegends.com/en-us/Role_Quests)
- Support quest (800 points, earned 1:1 with support-quest gold):
  - World Atlas "Shared Riches" charges pay 18g / 18 points when used on champions or turrets, or to execute a minion. Runic Compass pays 21.
  - The first charge comes at 1:05 (from 1:40, changed in V26.01).
  - Reward: the item upgrades to Bounty of Worlds and then a free tier-3 support item, and Control Wards cost 40g.
  - The tier-3 support items' gold generation went from 5g to 9g per 10 s in 26.1.
  - The support's minion gold and XP are cut 33% outside bot lane until level 5 (V26.16).
  — [Role Quests (wiki)](https://wiki.leagueoflegends.com/en-us/Role_Quests); [World Atlas (wiki)](https://wiki.leagueoflegends.com/en-us/World_Atlas); [Patch 26.1 notes (Riot)](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- V26.07 removed the support-item penalty for taking too many minions. Before that, the penalty was:
  - Before 5:00, killing 24 or more minions (divided by the number of support items on the team) cut minion gold by 80%.
  - After 5:00, minion gold was cut by 50–80% per kill, depending on kill count.
  — [World Atlas (wiki)](https://wiki.leagueoflegends.com/en-us/World_Atlas); [V26.07 (wiki)](https://wiki.leagueoflegends.com/en-us/V26.07)
- Penalties that stop lanes from being taken over by extra players:
  - Top and mid laners: minion gold and XP −25% outside their lane until level 3.
  - Jungle-item users: minion XP −70% at 0:00, falling to 0% at 20:00 (paused while more than 1.5 levels behind the average). A further −50% applies if minion gold exceeds 40% of monster gold; this is removed at 14:00.
  — [Patch 26.1 notes (Riot)](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/); [Experience (champion) (wiki)](https://wiki.leagueoflegends.com/en-us/Experience_(champion))

**Epic monster gold (26.1 rework)**
- Riot aimed to make most epic monsters "give roughly as much gold and twice as much experience as a typical jungle camp" and "substantially curtail" Baron and Elder gold. — [Patch 26.1 notes (Riot)](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- New values:

  | Monster | Gold (26.1) | Before |
  |---|---|---|
  | Elemental drake | 75 kill gold | 25 |
  | Elder Dragon | 100 kill + 150 global (850 total) | 1,350 total |
  | Baron Nashor | 100 kill + 150 global (850 total) | 1,525 total |
  | Void Grubs | 30 local each (90 for all 3) | 210 total |
  | Rift Herald | 100g to the killer | 200–600 split by nearby champions |

  Atakhan, Blood Roses and Feats of Strength were removed. — [Patch 26.1 notes (Riot)](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)

### Inferences
- In 2026 LoL moved a large share of the gold economy from epic monsters to turrets and plates, and added role-specific gold and XP sinks (Role Quests). The bot-lane quest is the main gold redistribution: it rewards farming and fighting with a flat bonus per action.

### Gaps
- The super minion's exact gold bounty on Summoner's Rift is ambiguous on the wiki.
- The wiki gives minion XP as template values (melee 62, caster 31, siege 75, super 75). I did not verify how the template turns these into solo and shared XP.

## 5. XP catch-up for lower-level champions

### Takeaway
- Champion kills give ±20% XP per level of difference beyond the first; the penalty is capped at −60%.
- Minion kills give a growing bonus to champions more than one level below the minion's level, up to +240%.
- Junglers who are behind get +50 XP per level of deficit from large monsters.
- In 2026 Riot made epic monsters (all dragons, Elder and Baron) the main XP comeback tool: losing-team players who are under-leveled get +25% XP per level behind, up to 2×.

### Cited Findings
- Champion kill XP (solo): 42 / 114 / 144 / 174 / 204 / 234 / 308 / 392 / 486 / 590 for victim levels 1–10, then +50 per level. When shared, the total is 66.6% of that up to level 6, 82% at levels 7–8 and 90% at 9+, split equally. XP range is 1,600 units; anyone credited a kill or assist gets XP regardless of range. — [Experience (champion) (wiki)](https://wiki.leagueoflegends.com/en-us/Experience_(champion))
- Comeback bonus and penalty on champion kills: a champion at least 1 full decimal level below (or above) the victim gets **20% more (or less) XP per decimal level of difference beyond the first**. It is linear from 0% at 1.0 levels, and the penalty is capped at −60% (minimum 40% of the base XP). This applies since V13.4. — [Experience (champion) (wiki)](https://wiki.leagueoflegends.com/en-us/Experience_(champion))
- Minion comeback bonus, for champions more than 1 integer level below the slain minion:
  - +20% at 1.01 levels, rising linearly to about +40% at 1.99.
  - Jumps to +80% at 2 levels.
  - Then +40% per level, up to a maximum of **+240% at 6 levels behind**.
  - Only applies after enemy minions reach level 6.
  — [Experience (champion) (wiki)](https://wiki.leagueoflegends.com/en-us/Experience_(champion))
- Minion XP sharing: 100% for 1 champion; 65% each for 2 (130% total); 43.3% / 32.5% / 26% / 21.7% each for 3 / 4 / 5 / 6 champions. Raised in V26.01 from 95% / 62% … Minion XP range is 1,500 units. — [Experience (champion) (wiki)](https://wiki.leagueoflegends.com/en-us/Experience_(champion))
- Jungle comeback XP: a jungle-item user more than 1.1 levels behind the game's average champion level gets **+50 XP per integer level of deficit** (rounded to the nearest) when killing a large monster. — [Experience (champion) (wiki)](https://wiki.leagueoflegends.com/en-us/Experience_(champion))
- Epic monster comeback XP (26.1):
  - Dragons and Elder: "Comeback XP is now linear instead of quadratic but still scales up to 2x at a 4 level deficit."
  - Baron: "Players on the losing team gain 25% increased experience per level behind they are, capped at 2x."
  - Baron and Elder XP is now **650, given globally** (Baron was 800 local + 600 global; Elder 830 local + 500 global).
  - Drake local XP is 160–400 (levels 6–18).
  - Rift Herald XP is 240 with a 2,000-unit radius.
  - Riot's framing: these objectives should be "strong turning points for mounting a comeback for the losing team".
  — [Patch 26.1 notes (Riot)](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- History: from V7.4 to V7.22, kills and assists gave bonus XP (up to +60% at 4 levels below the team's average level). It was removed in V7.22. — [Experience (champion) (wiki)](https://wiki.leagueoflegends.com/en-us/Experience_(champion))
- Riot designers and the community also call comeback XP "catch-up" XP. — [Experience (champion) (wiki)](https://wiki.leagueoflegends.com/en-us/Experience_(champion))

### Inferences
- XP catch-up in LoL has two forms. Passive catch-up comes through minions and kills, scaled to the level gap. Concentrated catch-up comes from big objectives. That design makes a single stolen or contested objective a real turning point instead of a slow trickle.

### Gaps
- The wiki does not define "minion level" for the minion comeback rule. It is likely tied to the game's average champion level, but I did not verify that.

## 6. Wild Rift: how its systems differ (kill gold, bounties, plates, comeback systems)

### Takeaway
Wild Rift copied LoL's 2024–2026 economy within 2026:
- **7.2 (8 July 2026)** replaced streak-tier bounties with LoL-style gold-based bounties. It also added a harsher team-state payout scale: a champion on an even or losing team gives no bonus bounty.
- **7.3 (21 September 2026)** added permanent plates on all lane turrets (140g outer, 120g inner and inhibitor) and removed turret-destruction local gold. It also added a jungle "catch-up" gold bonus.
- Older WR-specific comeback features remain or were removed. Remaining: a +1g/s bonus to the poorest teammate, team-shared bonus kill bounties and objective bounties (2023), and minion gold shared with nearby allies. Removed: Soulflowers (7.2).

### Cited Findings
**Passive and minion gold (WR)**
- Starting gold is 500. The wiki says passive gold is 3.5g/s from 0:20, but WR V4.2 cut "Global gold income… from 3.5 per second to 3", so the wiki's Gold page is out of date. The current rate is not confirmed in 2026 sources. — [WR:Gold (wiki)](https://wiki.leagueoflegends.com/en-us/WR:Gold); [WR:V4.2 (wiki)](https://wiki.leagueoflegends.com/en-us/WR:V4.2)
- Poorest-teammate bonus ("Graceful Charity", added WR V2.4): "Starting from 5:00 elapse, the teammate with the lowest gold amount will receive an additional 1 gold per second." It is still listed on the WR Gold page. — [WR:V2.4 (wiki)](https://wiki.leagueoflegends.com/en-us/WR:V2.4); [WR:Gold (wiki)](https://wiki.leagueoflegends.com/en-us/WR:Gold)
- Minion gold differs from LoL: when a minion dies (last-hit or not), **40–50% of its gold value** is shared among nearby allied champions who did not last-hit it. The wiki notes the exact percentage "tends to change based on an unknown parameter". — [WR:Gold (wiki)](https://wiki.leagueoflegends.com/en-us/WR:Gold)
- WR minion values on the wiki are melee 65g, caster 40g, siege 85g. WR V4.2 cut melee from 65g to 60g, so the page is stale; current values are unverified. — [WR:Gold (wiki)](https://wiki.leagueoflegends.com/en-us/WR:Gold); [WR:V4.2 (wiki)](https://wiki.leagueoflegends.com/en-us/WR:V4.2)

**Kill gold and bounties (WR)**
- Assist window: contributors within the last **10 s** get an assist (LoL uses 15 s). — [WR:Kill (wiki)](https://wiki.leagueoflegends.com/en-us/WR:Kill)
- Base bounty and First Blood (WR V4.2, 2023): "First Blood bonus increased from 100 to 150. Base bounty reduced from 350 to 300". It also lowered the 7–11+ kill bonus bounties (for example, eleven kills 1,250 → 1,000). — [WR:V4.2 (wiki)](https://wiki.leagueoflegends.com/en-us/WR:V4.2)
- Old caps (WR V3.5): maximum champion bounty 1,300; maximum paid per shutdown 1,000. — [WR:V3.5 (wiki)](https://wiki.leagueoflegends.com/en-us/WR:V3.5)
- The pre-7.2 tier table (from WR V2.4 values) ran from tier −6 (100 kill / 50 assist) to tier 8 (1,200 kill + 100 per kill beyond the 7th / 450 assist). The tier reset on death or on a kill. This table is out of date: it predates V4.2's base cut to 300. — [WR:Kill (wiki)](https://wiki.leagueoflegends.com/en-us/WR:Kill); [WR:V2.4 (wiki)](https://wiki.leagueoflegends.com/en-us/WR:V2.4)
- WR 7.0 (21 January 2026): "Reduce the Bounty Gold granted for defeating a champion 1/2/3/4 times consecutively: 250/200/150/125 Gold → 225/150/100/100 Gold". This is the death-streak (negative) tier. — [WR 7.0 patch notes (Riot)](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-70/)
- **WR 7.2 bounty system update (8 July 2026)**. Riot's stated goals: "bounties will now take all major gold sources into account… Teams with larger gold leads will grant bigger shutdown rewards, while champions on a team that's behind will no longer award bounties… fairer comeback opportunities and reduce excessive snowballing." The rules:
  - "Champion bounties are no longer based on consecutive kills or deaths, and instead are determined by gold gained and lost." They accrue in 1g steps, appear on the scoreboard once above 100g, and update only after leaving combat. Gold from champion abilities, items and runes is excluded.
  - Positive and neutral champions gain **1 per 3 gold** from kills and assists, and **1 per 20 gold** from minions, monsters, support items and Smite.
  - Negative champions gain 1 per 3 gold from kills and assists (takedown gold included) and **1 per 7 gold** from farm. Negative bounty "is no longer reset after getting a takedown."
  - Neutral and negative champions lose **1 per 3.5 gold** given to the killer and assisters on death.
  - A positive bounty resets on death.
  - **Max 700 bonus gold per takedown**. The excess carries over to after the champion respawns.
  - **Team-state payout scale** for the dead champion's team:
    - Even or behind: 100% of the bonus bounty suppressed.
    - Slight lead: 90% suppressed.
    - Moderate lead: 60% paid.
    - Significant lead: 90% paid.
    - Decisive lead: 100% paid.
  — [WR 7.2 patch notes (Riot)](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-2/)
- Team-shared comeback kill bounties (WR V4.3, July 2023): "The team that is sufficiently behind can now receive bonus kill bounties. They are highlighted on the minimap for both teams. When a bounty is claimed, the bounty's gold is distributed evenly among all team members." — [WR:V4.3 (wiki)](https://wiki.leagueoflegends.com/en-us/WR:V4.3)

**Objective bounties (WR)**
- Added in WR V4.3: "The team that is sufficiently behind can now receive objective bounties, calculated based on their experience and gold deficit as well as how many more Dragons and turrets the opposing team has secured. They are highlighted on the minimap and the tab menu for both teams." — [WR:V4.3 (wiki)](https://wiki.leagueoflegends.com/en-us/WR:V4.3)
- I found no current WR values (base amounts, start time, caps). None of the 2026 WR patch notes (7.0, 7.1, 7.2, 7.3, 7.3b–g) mention objective bounties. — [WR 7.2 patch notes (Riot)](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-2/); [WR 7.3 patch notes (Riot)](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/)

**Turret plating and turret gold (WR)**
- **WR 7.3 (21 September 2026)**. Riot: "all turrets will now have plating, and turret plating will no longer disappear at six minutes… giving you a consistent reward for pushing, even when you can't take the entire turret." The new rules:
  - Plates on outer, inner and inhibitor turrets. They are permanent and drop at 90/75/55/30/0% health.
  - Outer turret: **140g per plate (700 total)**. Inner and inhibitor turrets: **120g per plate (600 total)**.
  - "[Removed] Gold granted for destroying turrets."
  - **First turret: 150 bonus gold.**
  - Global gold for destroying a turret: **50 per player** (outer), **25 per player** (inner and inhibitor).
  - From 5:00, outer plate gold decays "-10 every 30 seconds, down to a minimum of 100 Gold" (up to 4 times). Armor and MR drop by 15 per step.
  - Each plate destroyed gives the turret +30 armor and MR for 20 s (refreshing), +5 more per enemy champion within 850 units.
  - Turrets take 20% more damage from melee champions. Crystalline Overgrowth was added, as in LoL.
  - Health: outer 3,000 → 7,000; inner 3,000 → 4,500; inhibitor 3,200 → 4,250.
  — [WR 7.3 patch notes (Riot)](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/)
- Before 7.3:
  - Only outer turrets had plates. Plates fell off at 6:00 (WR V6.2; 7:30 before that).
  - WR 7.0 set inner-turret destruction gold to 350 (from 450) and global gold to 75 per player (from 100).
  - The WR Gold page also lists outer 175 local / 75 global, but its inner value (150) conflicts with the patch notes, so the page is stale.
  — [WR:Turret (wiki)](https://wiki.leagueoflegends.com/en-us/WR:Turret); [WR 7.0 patch notes (Riot)](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-70/); [WR:Gold (wiki)](https://wiki.leagueoflegends.com/en-us/WR:Gold)
- The 7.3b–7.3g hotfix pages (14 October – 25 November 2026) contain no lines about plates, bounties or turret gold, so the 7.3 values appear current. This is based on a keyword search, not a full read. — [WR 7.3g patch notes (Riot)](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3g/)

**Other WR comeback and snowball levers**
- **Jungle catch-up gold (WR 7.3)**:
  - Smite users gain a stack every 20 s.
  - Using 1 stack when clearing a camp grants +45g (up to 3 stacks).
  - "Catch-up mechanic: when your team's total gold is below 90% of the enemy team's total gold and your own gold is less than or equal to 95% of your team's average gold, consuming 1 stack grants 70 gold."
  - Smite-users get only 30–100% of lane XP (rising to 100% by 15:00). Non-Smite champions get 50–80% of monster XP.
  — [WR 7.3 patch notes (Riot)](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/)
- **Pro-snowball lever (WR 7.3), "Minion Push Advantage"**: the team with the higher total level and a turret advantage in a lane gains bonus damage to minions equal to (5% + 5% × turret advantage) × team average level advantage, plus damage reduction against minions. — [WR 7.3 patch notes (Riot)](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/)
- **Soulflowers removed (WR 7.2)**. These were small gold pickups behind each team's own turrets: 2g each at outer and inner turrets, 3g at inhibitor turrets (values from 7.0). Riot: they were "introduced to help players recover from a losing lane… Their value has often felt too low for players who are behind while also creating frustration for those with a lead… [we] will continue improving the laning experience through more direct comeback mechanics." — [WR 7.2 patch notes (Riot)](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-2/); [WR 7.0 patch notes (Riot)](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-70/)
- **XP changes (WR 7.0, no numbers given)**:
  - Solo lanes get increased minion XP from the second wave until 7:00.
  - "Experience gained from defeating lower-level enemy champions has been reduced."
  - "Lower-level players will only receive experience catch-up compensation when they are behind by more levels."
  - Total XP from kills with several contributors is reduced.
  — [WR 7.0 patch notes (Riot)](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-70/)

### Inferences
- WR's 7.2 payout scale is more aggressive than LoL's. In WR, killing a champion on an even or losing team pays no bonus bounty at all, and only a "decisive" lead pays 100%. LoL instead reduces shutdown gold in 30% steps only near equilibrium. For a short, phone-first match, WR's approach is a cleaner "only pay shutdowns when it actually closes a gap" rule.
- WR removed Soulflowers because a small, passive comeback trickle felt pointless to players who were behind and annoying to players who were ahead. Riot says it prefers "direct" comeback mechanics such as bounties and catch-up gold tied to actions. That is a useful warning for energy-trickle comeback designs.
- WR still shares minion gold with nearby non-last-hitters and gives +1g/s to the poorest teammate. Both lower the cost of missing last hits on mobile, which fits a phone-first audience.

### Gaps
- Not confirmed in any 2026 source: WR's current base kill bounty (300 since V4.2?), First Blood bonus (150 since V4.2?), passive gold rate (3/s since V4.2?), minion gold values, and objective-bounty values, start time and caps. The WR wiki pages for these are visibly out of date (they conflict with later patch notes), and the 2026 patch notes do not restate them.
- WR 7.2 does not say how "slight / moderate / significant / decisive" leads are measured.
- WR 7.0 gives no numbers for the catch-up XP threshold or the reduction for killing lower-level champions.
- I did not consult support-wildrift.riotgames.com or support.riotgames.com, because the patch notes and wiki covered the questions. A support article might restate WR's current bounty and objective-bounty values.
