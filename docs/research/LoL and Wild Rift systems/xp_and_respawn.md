# Champion experience (XP), level pacing and death/respawn timers in League of Legends (2026 season) and Wild Rift

Research date: 2026-12-03. Sources: the official League wiki (wiki.leagueoflegends.com, read as wikitext through its API), the official LoL patch 26.1 notes, and about 110 official Wild Rift patch-notes pages (2.0 to 7.3g) on wildrift.leagueoflegends.com, searched as text. leagueoflegends.fandom.com, wildrift.fandom.com and riftpatchnotes.com were not reachable (Cloudflare challenge or blocked by the network). Third-party claims are marked "unverified".

Big change in the 2026 season (LoL patch 26.1 / wiki "V26.01"): minions now spawn at 0:30 (was 1:05). Waves come faster after 14:00 and 30:00. Minion XP values and sharing percentages were rewritten. Epic-monster XP was rebuilt, and role quests were added (one raises the top laner's level cap to 20). Summoner's Rift death timers were **not** changed in 26.1. The 26.1 death-timer changes apply only to the shorter Swiftplay queue, which is the closest official analogue to a 5–15 minute match.

---

## 1. XP required per level: LoL levels 1–18 and Wild Rift to level 15

### Takeaway
LoL uses a strictly linear curve: 280 XP for level 1→2, then +100 XP more for each later level (380, 480, … 1880 for 17→18). That is 18,360 XP to reach level 18. The curve has not changed since patch 3.14. Riot has not published Wild Rift's per-level XP table on any reachable official page. The official notes only confirm a level cap of 15 and that the XP needed for level 10 and above was raised in WR patch 5.0.

### Cited Findings
- **LoL Summoner's Rift XP to reach each level** (XP for that level / cumulative): 2: 280 / 280; 3: 380 / 660; 4: 480 / 1,140; 5: 580 / 1,720; 6: 680 / 2,400; 7: 780 / 3,180; 8: 880 / 4,060; 9: 980 / 5,040; 10: 1,080 / 6,120; 11: 1,180 / 7,300; 12: 1,280 / 8,580; 13: 1,380 / 9,960; 14: 1,480 / 11,440; 15: 1,580 / 13,020; 16: 1,680 / 14,700; 17: 1,780 / 16,480; 18: 1,880 / 18,360. Levels 19 and 20 (top-lane quest only): 1,980 and 2,080. — [LoL Wiki: Experience (champion)](https://wiki.leagueoflegends.com/en-us/Experience_(champion))
- The cumulative totals above are stated in the wiki's patch history for V3.14. That patch changed the curve to the current values (for example, 17→18 went to 1,880 from 2,040, total 18,360 from 19,720) and stopped minions from giving more XP as game time passes. — [LoL Wiki: Experience (champion), patch history V3.14](https://wiki.leagueoflegends.com/en-us/Experience_(champion))
- The default maximum level is 18. Completing the 2026 top-lane Role Quest raises it to 20. URF's cap is 30 and Arena's is 41. At the cap the tooltip shows "0/0 Experience". — [LoL Wiki: Experience (champion)](https://wiki.leagueoflegends.com/en-us/Experience_(champion))
- Top-lane quest reward (2026): "Level cap increased to 20", "+600 experience", "All future experience gains increased by 12.5%". — [Official Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- ARAM (Howling Abyss) starts at level 3. Its XP per level is 478, 510, 750, then 780 to 1,880 in steps of 100. — [LoL Wiki: Experience (champion)](https://wiki.leagueoflegends.com/en-us/Experience_(champion))
- In Swiftplay (LoL's shorter queue), 2026 changes are "Starting Level: 1 ⇒ 3" and "Starting Gold: 500g ⇒ 1400g". — [Official Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- **Wild Rift max level 15 (official, indirect):** WR patch 7.3 gives a worked attack-speed example for Caitlyn "at max level" that uses "0.04 × 14" for per-level growth, meaning 14 level-ups, so the max is level 15. — [Wild Rift Patch Notes 7.3](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/)
- WR 7.3b notes on Jhin: a value that would "reach the cap at level 15" was changed to "reach the cap at level 10". This is consistent with 15 as the WR max level. — [Wild Rift Patch Notes 7.3b](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3b/)
- WR patch 6.0 lists an augment "Wisdom of Ages [Stat Boost]: Increases the level cap to 18". This implies the normal cap is below 18; the notes do not say which augment mode it belongs to. — [Wild Rift Patch Notes 6.0](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-6-0/)
- WR 5.0: "The experience points required to reach level 10 and above have increased. Champions need more experience to level up after reaching level 9." No numbers are given. — [Wild Rift Patch Notes 5.0](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-5-0/)
- WR's own XP numbers seem to use a different scale from LoL's. WR 4.2 lists "Cannon minion experience: 2000 → 1800" and Rift Herald "3000 Experience → 1500 Experience". — [Wild Rift Patch Notes 4.2](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-4-2/)

### Inferences
- LoL's curve, XP(L→L+1) = 280 + 100·(L−1), is easy to copy for a 15-level game. The same formula gives 13,020 cumulative XP to level 15. Level 6 costs 2,400 XP, about 13% of the level-18 total. Level 11 costs 7,300 XP, about 40%.
- The WR cannon-minion value (1,800 XP) and Herald value (1,500) are far above LoL's 75 and 240. Either WR uses a scaled-up internal XP unit or the notes use a different unit. Don't mix the two games' raw XP numbers.

### Gaps
- No official or reachable source gives Wild Rift's per-level XP table. The fandom wiki, which probably has it, was behind a Cloudflare challenge, and riftpatchnotes.com was blocked by the network. Allowing one of them in the network settings is the likely fix.

---

## 2. XP from minions: sharing, range and XP per minion type

### Takeaway
In LoL 2026 a melee minion gives 62 XP, a caster 31 and a cannon or super minion 75. Champions within 1,500 units share it. The total pool grows to about 130% when two or more champions share, so each gets 100% when alone, 65% with two, 43.3% with three, 32.5% with four and 26% with five. Wild Rift solo laners get *more* than 100% early: top-lane solo share was 130% before 7:00 as of 6.2. WR 7.3 raised the minion XP range from 8 to 10 (WR distance units).

### Cited Findings
- 2026 (patch 26.1) minion XP, with the solo / per-champion-when-2-share values in brackets: melee "65 (61.75 / 40.3) ⇒ 62 (62 / 40.3)"; ranged "32 (30.4 / 19.84) ⇒ 31 (31 / 20.15)"; cannon/super "100 (95 / 62) ⇒ 75 (75 / 48.75)". Share percentages "95/62/41.3/31/24.8/20.7% ⇒ 100/65/43.3/32.5/26/21.7%". Riot: "Early game breakpoints haven't changed here, but overall experience income is slightly higher". — [Official Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- The wiki's per-minion pages give the same values: Melee 62 (from 65, V26.01), Caster 31 (from 32), Siege/cannon 75 (from 100), Super 75 (from 100). — [Melee minion](https://wiki.leagueoflegends.com/en-us/Melee_minion), [Caster minion](https://wiki.leagueoflegends.com/en-us/Caster_minion), [Siege minion](https://wiki.leagueoflegends.com/en-us/Siege_minion), [Super minion](https://wiki.leagueoflegends.com/en-us/Super_minion)
- How sharing works: when more than one champion receives the XP, about 30% more than the base bounty is created and then split equally. Per champion that is 1 = 100%, 2 = 65% (130/2), 3 = 43.3%, 4 = 32.5%, 5 = 26%, 6 = 21.7%. These "yield modifiers" apply only to minions and the summoned Rift Herald. — [LoL Wiki: Experience (champion)](https://wiki.leagueoflegends.com/en-us/Experience_(champion))
- Range: dying minions give XP to champions within 1,500 units, whoever killed them. The last-hitter always gets a share regardless of range. The range went to 1,500 from 1,400 in 25.S1.1. — [LoL Wiki: Experience (champion)](https://wiki.leagueoflegends.com/en-us/Experience_(champion)); [LoL Wiki: Minion](https://wiki.leagueoflegends.com/en-us/Minion_(League_of_Legends))
- Wave composition in 2026: each wave has 3 melee and 3 casters. Cannons start on wave 3 (was wave 4) and come every third wave for the first 14 minutes, every second wave after 14:00 and every wave after 25:00. After 14:00, waves with a cannon have one fewer melee. After 30:00, waves have one fewer caster. Waves spawn from 0:30 every 30 s, every 25 s from 14:00 and every 20 s from 30:00. The first spawn moved to 0:30 from 1:05 in V26.01. — [LoL Wiki: Minion](https://wiki.leagueoflegends.com/en-us/Minion_(League_of_Legends)); [Official Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Minion level is the team's average champion level rounded down. Minion comeback XP applies to champions more than one level below the dying minion. The bonus starts at +20%, has jumps at 2 and 3 levels of difference, and grows to a maximum of +240% at 6 levels below (table: 1.01→20%, 2→80%, 3→120%, 4→160%, 5→200%, 6→240%). It only starts once enemy minions reach level 6. — [LoL Wiki: Experience (champion)](https://wiki.leagueoflegends.com/en-us/Experience_(champion)); [LoL Wiki: Minion](https://wiki.leagueoflegends.com/en-us/Minion_(League_of_Legends))
- 2026 role quests: "Gold and experience from minions reduced by 25% outside of [top / mid / bot] lane until level 3". Bot-lane supports also get 25% less from minion kills and support-quest items outside bot lane. — [Official Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- History of the solo/shared split: solo 92% → 93% (9.23) → 95% (12.22) → 100% (26.01). Shared 110% → 116% → 120% → 116% (9.23) → 124% (14.10) → 130% (26.01). — [LoL Wiki: Experience (champion)](https://wiki.leagueoflegends.com/en-us/Experience_(champion))
- **Wild Rift:** in 5.0, "In the first 7 minutes of the game, shared experience points from minion waves are reduced while solo laners gain higher experience points in the top and mid lanes. After 7 minutes, this experience points change will expire." The same patch replaced early siege minions (spawning 50 s to 12:05) with weaker cannon minions, partly to "enhance lane experience points and gold". — [Wild Rift Patch Notes 5.0](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-5-0/)
- WR 6.2: "Before 7:00, solo XP share for top lane minions: 120% → 130%". — [Wild Rift Patch Notes 6.2](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-6-2/)
- WR 7.3: "Minion experience range: 8 → 10". The new "Minion Push Advantage" scales with the team's average level advantage and turret advantage. — [Wild Rift Patch Notes 7.3](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/)
- WR 4.2: "4m ~ 10m minion spawn interval time: 30s → 25s". — [Wild Rift Patch Notes 4.2](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-4-2/)

### Inferences
- A 2026 LoL wave is worth 3×62 + 3×31 = 279 XP solo, or 354 XP with a cannon. Each of two sharing champions gets 65% of that (about 181 or 230). This matches the wiki's "solo waves" counts (for example, level 6 after 9 solo waves and 13 shared waves).
- WR's 120–130% solo share is a deliberate incentive for solo lanes. A Pokémon MOBA that wants 1-vs-1 lanes could copy it: a solo bonus that expires early, around 7:00 in WR.

### Gaps
- WR per-minion-type XP values (melee or caster) and WR's sharing table were not found on reachable sources. Only the cannon value (1,800 after 4.2) and the top-lane solo share (130% before 7:00) are official.
- The WR distance unit behind "8 → 10" is not explained in the notes; it is probably metres, i.e. 800 → 1,000 units (unconfirmed).

---

## 3. XP from champion kills (level difference), assists and catch-up XP

### Takeaway
LoL champion-kill XP depends on the *victim's* level: 42 / 114 / 144 / 174 / 204 / 234 / 308 / 392 / 486 / 590 for levels 1–10, then +50 per level (990 at level 18). When shared among killer, assisters and nearby allies, the total pool is cut to 66.6% (victim level 1–6), 82% (7–8) or 90% (9+) of the solo value and split equally. Each recipient then gets ±20% per level of difference beyond the first, with a floor of 40%. Since 7.22 LoL has no separate "below team average" kill/assist bonus. Wild Rift has a catch-up XP mechanic that triggers at 1 level below average (since 5.0) and was weakened in 3.1. Its exact percentages are not published.

### Cited Findings
- XP range and eligibility: dying champions give XP to enemy champions within 1,600 units, when killed by a champion or executed by a minion or turret. Kill or assist credit guarantees a share at any range. Enemies who died in the last 10 s can still collect a share if they were within range. — [LoL Wiki: Experience (champion)](https://wiki.leagueoflegends.com/en-us/Experience_(champion))
- Solo kill XP by victim level: "42; 114; 144; 174; 204; 234; 308; 392; 486; 590; then + 50*x" (from patch 13.4, which cut levels 3–9 from 186/258/330/402/434.5/500.5/515). — [LoL Wiki: Experience (champion)](https://wiki.leagueoflegends.com/en-us/Experience_(champion)), which cites the [Official Patch 13.4 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-13-4-notes/)
- Shared kill XP (assists, or several allies nearby): the total is "66.6% of the solo bounty until level 6, then 82% … at levels 7 and 8, then 90% … at levels 9+", split equally. The level-9+ value dropped to 90% from 100% in 14.10. Ambiguity: the wiki's current table applies these factors by the *slain champion's* level, but its 14.10 and 10.8 patch-history entries key them to "your level", meaning the recipient's. — [LoL Wiki: Experience (champion)](https://wiki.leagueoflegends.com/en-us/Experience_(champion))
- Level-difference modifier: champions at least one full level higher or lower than the victim get 20% less or more XP for each level of difference beyond the first, interpolated linearly by decimal level (0% at 1.0 level of difference; the wiki table shows +80% at 5 levels). The penalty is capped at −60%, so a recipient always gets at least 40% of the base. The 20% step dates from 13.4 (was 16%). — [LoL Wiki: Experience (champion)](https://wiki.leagueoflegends.com/en-us/Experience_(champion))
- Removed catch-up: V7.22 "Kills and assists no longer award bonus experience if you are more than 1 decimal level lower than your team's average decimal level, increasing logarithmically up to a bonus of 60% at 4 full levels of difference" (added in 7.4). — [LoL Wiki: Experience (champion)](https://wiki.leagueoflegends.com/en-us/Experience_(champion))
- LoL Swiftplay (2026) uses "rubberbanding" on gold and XP: "Rubberbanding start time: 4:00 ⇒ 0:30", "Gold and experience accelerate faster over game time", "Rubberbanding can no longer add more than 100% to the value of a single source of gold or experience." — [Official Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- **Wild Rift** 3.1: "Reduced the modifier on experience gained by players significantly ahead or behind the rest of the team. Players that are ahead will be penalized less, while players that are behind will be favored less." Rationale: "to increase the ability to solo carry". — [Wild Rift Patch Notes 3.1](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-3-1/)
- WR 5.0: "The experience catch-up mechanic will trigger immediately when the champion falls below the average level by 1 level (previously was 0.75 level)". — [Wild Rift Patch Notes 5.0](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-5-0/)

### Inferences
- With the 2026 numbers, a solo kill on a level-6 victim (234 XP) is worth about a third of the 680 XP for level 6→7, and about 84% of a 279-XP minion wave. Kills give a meaningful boost but cannot replace farming early.
- One way to model it: LoL catch-up = a victim-level-based bounty × the shared-pool factor × a per-recipient level-difference multiplier, clamped to [0.4, no stated upper cap]. WR applies a separate "below team-average level" modifier on top of that.

### Gaps
- WR's champion-kill XP values, assist split and catch-up percentages are not published in reachable official notes.
- The wiki does not state an upper cap on the LoL comeback *bonus* for kills; its table stops at 5 levels (+80%) with "…".

---

## 4. Passive XP, jungle/monster XP and its catch-up rules

### Takeaway
Summoner's Rift has no passive XP over time in normal LoL; only ARAM's aura and similar mode buffs give it. XP comes from minions, champions, monsters and quests. LoL junglers have a comeback rule (+50 XP per level behind average on large monsters when more than 1.1 levels behind) and penalties on lane minions. In 2026, dragons and Baron give comeback XP that rises to 2× at 4 levels behind. Wild Rift 7.3 (current) uses time-ramped penalties: junglers get 30%→100% of lane XP by 15:00, and laners get 50%→80% of monster XP by 12:00.

### Cited Findings
- The four XP sources are champion kills, minion kills, monster kills and neutral buffs. "Neutral buffs such as the global Howling Abyss Aura in ARAM may grant experience passively." — [LoL Wiki: Experience (champion)](https://wiki.leagueoflegends.com/en-us/Experience_(champion))
- Large, medium and lesser monsters give their full XP to the killer only. Epic monsters give XP to living nearby champions of the slaying team. Baron gives XP to the whole team regardless of range or death (since V26.01). Camp level is the average champion level, rounded, when the camp spawns. — [LoL Wiki: Experience (champion)](https://wiki.leagueoflegends.com/en-us/Experience_(champion)); [LoL Wiki: Monster](https://wiki.leagueoflegends.com/en-us/Monster)
- LoL jungle-item rules: a comeback bonus of +50 XP per integer level behind the game's average level, when more than 1.1 levels behind, on large-monster kills. A minion-farming penalty of 70% less minion XP at 0 min, falling linearly to 0% at 20 min; it pauses while more than 1.5 levels behind and is removed at 20 min. A "Monster Hunter" penalty of a further −50% minion XP if minion gold is above 40% of monster gold, removed at 14 min. — [LoL Wiki: Experience (champion)](https://wiki.leagueoflegends.com/en-us/Experience_(champion))
- Clearing the first camp always takes the jungler to level 2 (assuming no other XP). — [LoL Wiki: Jungling](https://wiki.leagueoflegends.com/en-us/Jungling)
- 2026 jungle quest: "After quest completion, Junglers gain +10g and +10 XP per large monster killed"; pet counters needed 40 ⇒ 35. — [Official Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- 2026 epic-monster XP (patch 26.1). Riot's goal: epic monsters give "roughly as much gold and twice as much experience as a typical jungle camp".
  - Elemental drake: "Local XP: 150-330 (6-15) ⇒ 160-400 (6-18)"; "Comeback XP is now linear instead of quadratic but still scales up to 2x at a 4 level deficit."
  - Elder Dragon: "Experience: 830 Local + 500 Global ⇒ 0 Local + 650 Global"; same comeback XP.
  - Baron: "Experience: 800 local + 600 global ⇒ 650 global"; "Players on the losing team gain 25% increased experience per level behind they are, capped at 2x."
  - Void Grubs: "65 (195 for 3)", XP radius 0 ⇒ 2000.
  - Rift Herald: "Experience value: 309-330 ⇒ 240", XP radius 600 ⇒ 2000.
  — [Official Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- **Wild Rift 7.3:** "Champions with Smite gain 30% - 100% of lane experience, increasing over time once per minute and reaching 100% at 15 minutes." "If a jungler gains more than 40% as much gold from lanes as from monsters, gold and experience gained from lanes are reduced by 50% … removed at 12 minutes." "Champions without Smite gain only 50% - 80% experience from monsters, increasing … reaching 80% at 12 minutes." Monster levels now "scale based on the average level of both teams rather than game time". — [Wild Rift Patch Notes 7.3](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/)
- WR 6.2: the Smite minion-penalty removal time moved from 7:30 to 6:00 (later replaced by the 7.3 rules above). Baron spawn 12:00 → 11:00, Elder 18:00 → 19:00, dragons 5:00 → 6:00. — [Wild Rift Patch Notes 6.2](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-6-2/)

### Inferences
- In both games, comeback XP in 2026 is concentrated in objectives (LoL dragon/Baron up to 2×) and in "below team average" rules, not in a flat passive trickle. For a 5–15 minute game, a small passive XP trickle (as in ARAM) plus objective comeback XP is a reasonable way to keep levels from spreading too far.

### Gaps
- Per-camp XP for LoL's non-epic camps (Blue Sentinel, Gromp and so on) was not pulled; it is on each monster's wiki page, not on the Monster overview.
- WR's monster XP values are not in reachable sources.

---

## 5. When ultimates unlock and rank up, and when skill points are gained

### Takeaway
In LoL a champion gains one skill point per level (18 in total). Ultimates can only be learned or ranked at levels 6, 11 and 16. Basic abilities have 5 ranks and ultimates 3, and no ability's rank can exceed half the champion's level, rounded down. In Wild Rift, basic abilities have 4 ranks. Ultimates are commonly reported as unlocking at levels 5 / 9 / 13 against a level-15 cap; this comes from a third-party guide and could not be confirmed in official text.

### Cited Findings
- "One skill point is obtained each time the champion levels up, with the first being granted at level 1 always, and a maximum of 18 possible from leveling up." — [LoL Wiki: Champion ability](https://wiki.leagueoflegends.com/en-us/Champion_ability)
- "Ultimate abilities can only be learned/ranked upon reaching levels 6, 11, 16." "Beyond level 1, the current rank of any ability cannot exceed half the champion's current level rounded down." "Basic abilities usually have five ranks at most. Ultimate abilities usually have three ranks at most." — [LoL Wiki: Champion ability](https://wiki.leagueoflegends.com/en-us/Champion_ability)
- WR basic abilities have 4 ranks, for example Nautilus's Titan's Wrath shield "55/65/75/85 + 10/11/12/13% maximum Health". — [Wild Rift Patch Notes 4.4c](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-4-4c/)
- WR official overview: champions have "a powerful ultimate ability, that you can unlock over the course of the game", and leveling raises base stats and unlocks "more powerful abilities". It gives no level numbers. — [Wild Rift: Game overview](https://wildrift.leagueoflegends.com/en-us/game-overview/)
- Unverified (search snippet only; page not fetched): a Ludo.guide Wild Rift guide says ultimates are upgraded at levels 5, 9 and 13. — [Ludo.guide: Understanding champion abilities](https://www.ludo.guide/guide/league-of-legends-wild-rift/getting-started/role-of-champions/understanding-champion-abilities)

### Inferences
- In LoL, 5+5+5+3 = 18 rank-ups, exactly the number of skill points from levels 1–18. Levels 19–20 from the top-lane quest therefore add stats only.
- WR's cap of 15 fits 4+4+4+3 = 15 skill points, which in turn fits an ultimate at 5/9/13. The cap is supported by the official 7.3 formula; the ultimate levels are not officially confirmed.
- For a level-1–15 Pokémon MOBA with a mid-match ultimate, WR's layout (ultimate at 1/3 of the cap, ranks every 4 levels) maps directly. LoL's layout (6/11/16 of 18) is the same idea at a slower rate.

### Gaps
- No reachable official Riot page states WR's 5/9/13 ultimate levels or its rank-cap rule. The fandom wiki was blocked.

---

## 6. Death timers: LoL's base respawn by level, the time-of-game multiplier and the maximum; Wild Rift's rules

### Takeaway
LoL Summoner's Rift: death time = BRW(level) × (1 + TIF). BRW is 10 s at level 1 rising to 52.5 s at level 18. TIF is 0 before 15:00 and then rises every 30 s (0.425% per step to 30:00, 0.30% to 45:00, 1.45% after), capped at +50%. The maximum is 78.75 s. This was unchanged in 2026. LoL Swiftplay (2026, the short queue) uses 12–40 s by level with no time scaling until 25:00, maxing at +50% by 27:30 (60 s). Wild Rift sets timers by **game time**, not level (latest full table from 4.2): about 4–15 s in the first 3 minutes, rising to a flat 52 s after 17:00. A lead/behind modifier capped at ±15% applies on top (since 3.1a).

### Cited Findings
- LoL SR base respawn wait (BRW) by level 1→18: 10, 10, 12, 12, 14, 16, 20, 25, 28, 32.5, 35, 37.5, 40, 42.5, 45, 47.5, 50, 52.5 s. — [LoL Wiki: Death (Respawn)](https://wiki.leagueoflegends.com/en-us/Respawn)
- Time Increase Factor (TIF), with minutes as a decimal:
  - 0–14:59: none.
  - 15:00–29:59: ceil(2 × (min − 15)) × 0.425%, reaching 12.75% at 29:30.
  - 30:00–44:59: 12.75% + ceil(2 × (min − 30)) × 0.30%, reaching 21.75%.
  - 45:00–54:59: 21.75% + ceil(2 × (min − 45)) × 1.45%.
  - Total = BRW + BRW × TIF. The TIF has a hard cap of 50%, so the maximum is 52.5 × 1.5 = 78.75 s, from 55 minutes at level 18.
  — [LoL Wiki: Death (Respawn)](https://wiki.leagueoflegends.com/en-us/Respawn)
- The 26.1 patch notes mention death-timer changes only under Swiftplay ("Death timers by level: 10s - 52.5s ⇒ 10s - 40s"; "no longer scale up with game time until 25:00, scaling up to a maximum of +50% by 27:30"). Normal SR timers were not changed. — [Official Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Swiftplay 2026 detail: by level, 12 s at levels 3–4, then +2 s per level to 40 s at level 18 (12/12/14/16/18/20/22/24 …). The game-time multiplier starts at 25:00, adds 5% per 15 s and caps at +50% at 27:30. Before 26.1 the multiplier started at 10:00, added 0.25% per 30 s and capped at 133% at 72:00. — [LoL Wiki: V26.01](https://wiki.leagueoflegends.com/en-us/V26.01); [LoL Wiki: Swiftplay](https://wiki.leagueoflegends.com/en-us/Swiftplay)
- ARAM: by level only. 11 s at level 3, +2 s per level to level 8, 22 s at level 9, then +2 s per level to 40 s at level 18. — [LoL Wiki: Death (Respawn)](https://wiki.leagueoflegends.com/en-us/Respawn)
- **Wild Rift 4.2 "Respawn Time Adjustment"** (old → new):
  - within 3 min: 0~12s → 4~15s
  - 3–5 min: 12~17s → 15~20s
  - 5–7 min: 17~22s → 20~24s
  - 7–9 min: 22~27s → 24~28s
  - 9–11 min: 27~32s → 28~33s
  - 11–13 min: 32~39s → 33~40s
  - 13–15 min: 39~45s → 40~46s
  - 15–17 min: 45~55s → 46~52s
  - over 17 min: 55s → 52s
  
  The reason given was "so that you can have some extra time dueling your opponent in lane". — [Wild Rift Patch Notes 4.2](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-4-2/)
- WR 3.1a: base respawn timer "9 mins - 11 mins: 32s → 33s", "11 mins - 13 mins: 38s → 40s", "13 mins - 15 mins: 45s → 47s". "Respawn modifier – Maximum modifier: 25% → 15%". Explanation: "If you have a lead and are ahead in your game, you'll be penalized less, but if you find yourself behind in your games you'll be favored less." — [Wild Rift Patch Notes 3.1a](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-3-1a/)
- No later WR patch (4.2 through 7.3g, searched as text) changes Summoner's Rift respawn timers. Later changes were mode-only: ARAM "At 15 minutes, the death respawn time has been adjusted to 50 seconds" (7.0a, 7.1b), and AAA ARAM "Champion respawn timer increased by 5s after 15:00" (7.2a). — [WR Patch Notes 7.0a](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-0a/); [WR Patch Notes 7.1b](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-1b/); [WR Patch Notes 7.2a](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-2a/)
- Conflicting, unverified: a 2026 community blog snippet claims LoL timers start "about 6 seconds at level 1". The official wiki says 10 s. — [NerfPlz (snippet only)](https://www.nerfplz.com/2026/10/dying-in-lol-10-things-that-happen.html); contradicted by [LoL Wiki: Death](https://wiki.leagueoflegends.com/en-us/Respawn)

### Inferences
- Worked LoL examples: level 6 at about 5 min = 16 s; level 11 at 15:00 = 35 s; level 16 at 25:00 = 47.5 × (1 + 20 × 0.425%) = 47.5 × 1.085 ≈ 51.5 s; level 18 at 30:00 = 52.5 × 1.1275 ≈ 59.2 s.
- WR's game-time ranges look like a linear ramp within each window (for example, 3.1a's "9–11 min: 33s" equals the top of 4.2's "28~33s"), so WR's timer is roughly a piecewise-linear function of the clock. With the ±15% lead/behind modifier, WR's worst case is about 52 × 1.15 ≈ 60 s. This assumes the 3.1a modifier still applies; 4.2 does not mention it.
- For a 5–15 minute match, WR's curve (about 4–15 s → 20–24 s at 5–7 min → 40–46 s at 13–15 min) and LoL Swiftplay's (12–40 s, no time growth before 25:00) are the closest templates. Both keep early deaths short (≤ 15–20 s) and let late deaths reach 40–60 s to close games.

### Gaps
- WR's exact formula inside each time window, and whether the timer also depends on champion level, is not stated in official notes. The 15% modifier's precise trigger (team gold or level lead) is not given.
- WR's base level-1 respawn ("4~15s within 3m") is a range; the exact curve is unknown.

---

## 7. How long it typically takes to reach level 6 and max level

### Takeaway
No official source gives typical times. The LoL wiki gives exact minion-wave counts: level 6 after 9 waves solo or 13 shared, level 11 after 25 / 37, level 16 after 49 / 69, and level 18 after 60 / 84. With 2026 wave timings, lane XP alone gives a solo laner level 6 at about 5 minutes and level 18 at about 27–28 minutes. Real games are faster because of kills and objectives. WR's events are compressed: Baron at 11:00, Elder at 19:00, Nexus shield gone by 16:00.

### Cited Findings
- XP table wave counts (lane minions only, no jungle or kills; solo = 1 champion, shared = 2): level 2: 2/2; level 3: 3/4; level 4: 4/6; level 5: 6/9; level 6: 9/13; level 7: 11/16; level 8: 14/21; level 9: 18/26; level 10: 21/31; level 11: 25/37; level 12: 30/43; level 13: 34/49; level 14: 39/55; level 15: 45/62; level 16: 49/69; level 17: 54/76; level 18: 60/84. — [LoL Wiki: Experience (champion)](https://wiki.leagueoflegends.com/en-us/Experience_(champion))
- 2026 wave timing: first spawn 0:30, then every 30 s; every 25 s from 14:00 (waves at 13:30, 14:00, 14:25 …); every 20 s from 30:00. Mid-lane first-wave minions are "ghosted" for 18 s and top/bot for 28 s. — [LoL Wiki: Minion](https://wiki.leagueoflegends.com/en-us/Minion_(League_of_Legends))
- WR 6.2 timeline: Nexus shield from game start, decaying 12:00–16:00. Dragons at 6:00, Baron at 11:00, Elder at 19:00. Outer-turret plating ends at 6:00. Teleport to structures only in the first 6 minutes. — [Wild Rift Patch Notes 6.2](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-6-2/)
- WR's official overview describes "fast-paced games" built for mobile, without a match length. — [Wild Rift: Game overview](https://wildrift.leagueoflegends.com/en-us/game-overview/)

### Inferences
- I checked the wiki's wave counts against the 2026 values: 279 XP per wave plus 75 per cannon on waves 3/6/9 gives 2,382 after 8 waves and 2,736 after 9, against 2,400 needed for level 6. So "9 waves" holds after the 26.1 changes.
- Wave n (for n ≤ 28) spawns at n × 30 s, so wave 9 spawns at 4:30. A perfectly farming solo laner reaches level 6 at about 5:00 plus walking time. Shared lanes (wave 13 at 6:30) reach it at about 7:00. Level 11 solo (wave 25, 12:30) comes at about 13 min.
- After 14:00, wave 28+k spawns at 14:00 + 25k s. Level 16 solo (wave 49) comes at about 22:45 and level 18 (wave 60) at about 27:20, lane XP only. These late figures are rougher, because 26.1 also removes a melee minion from cannon waves after 14:00.
- For a 5–15 minute Pokémon MOBA with 15 levels and a mid-match ultimate: copying LoL's curve and income would put the ultimate (at about 1/3 of the curve) near 5 minutes and the cap well past 15 minutes. You would need to scale XP income up by about 2× (or the curve down) to reach the cap by 12–15 minutes. This is a design inference, not a sourced figure.

### Gaps
- No official Riot source (LoL or WR) states average time to level 6 or level 18 / 15 in real matches, or average match length for WR. Community stats sites were not in the allowed network list.
- The walking time from minion spawn to lane meeting point is not sourced.
