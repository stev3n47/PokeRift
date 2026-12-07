# Minion waves and epic objectives in League of Legends (2026 season) and Wild Rift

Research date: 2026-12-03. LoL live patch at the time of research: 26.23 ([patch 26.23 notes](https://www.leagueoflegends.com/en-us/news/game-updates/league-of-legends-patch-26-23-notes/)). The big structural changes for 2026 all landed in patch 26.1 (January 2026). Wild Rift live patch: 7.3 (published 2026-09-21, with hotfixes 7.3a–7.3g into late November 2026) ([WR patch 7.3 notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/)).

Wiki version tags: "V26.01" on the LoL wiki is patch 26.1. "WR:V6.2" and similar are Wild Rift patches.

## 1. Minion waves (LoL): spawn time, interval, composition, siege and super minions, stat growth; Wild Rift differences

### Takeaway
In LoL in 2026, the first wave spawns at 0:30. Waves come every 30 s, then every 25 s from 14:00 and every 20 s from 30:00. A base wave is 3 melee and 3 casters. A cannon (siege) minion joins every 3rd wave from wave 3, then every 2nd wave from 14:00, then every wave from 25:00. When a cannon is present after 14:00 one melee is dropped, and after 30:00 one caster is dropped. Minions "upgrade" every 90 s. A downed inhibitor replaces that lane's cannon with 1 super minion, or 2 per lane if all three inhibitors are down. Wild Rift 7.3 moved toward the same model: a level/turret-based push advantage, 60% damage to champions, and +25 movement speed every 150 s. However, I could not verify WR's own wave start time or interval from an allowed source.

### Cited Findings
**Wave timing (LoL, current)**
- "Starting from 00:30, waves spawn every 30 seconds. At 14:00, waves spawn every 25 seconds (with sequence of 13:30, 14:00, 14:25). At 30:00, waves spawn every 20 seconds (with sequence 29:25, 29:50, 30:10)." Minions within a wave spawn 0.79 s apart. (The sequences are decoded from the wiki's time templates.) — [LoL Wiki: Minion](https://wiki.leagueoflegends.com/en-us/Minion_(League_of_Legends))
- Patch 26.1: "Minion spawn time: 1:05 ⇒ 30 seconds". Riot's reason: "We're trimming some, mostly wasted, time at the start of every game and getting you into the action faster instead of just waiting around for your minions to get to work." — [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Patch 26.1: "At 14 minutes, minion waves now spawn every 25 seconds. When a cannon minion spawns on these waves, one fewer melee minion spawns." "At 30 minutes, minion waves now spawn every 20 seconds. One fewer caster minion spawns on these waves." Reason: "to create more windows for successful pushing, we're increasing the rate of minion wave spawns in the mid and late game. In order to not balloon the amount of gold and experience given by these more frequent waves, we're pruning the occasional melee minion out of the mid game and overall reducing the value of super minions and cannon minions." — [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Before 26.1, waves spawned every 30 s for the whole game, starting at 1:05. The 14:00 and 30:00 accelerations were new in V26.01. — [LoL Wiki: Minion, patch history](https://wiki.leagueoflegends.com/en-us/Minion_(League_of_Legends))
- First-wave special behavior: top and bottom first-wave minions are "ghosted" for 28 s (mid for 18 s). They ignore champions until the waves meet, then spread their attacks across the three enemy melee minions, "so that, in every game, neither side gains a pushing advantage without champion interference." — [LoL Wiki: Minion](https://wiki.leagueoflegends.com/en-us/Minion_(League_of_Legends))
- Sidelane speed buff: from wave 2 until 14:00, top and bottom minions get +111 bonus movement speed at spawn, reduced by 4.5 per later wave. The bonus is removed in 4 stages over 25 s. It was introduced in V13.10 so that sidelane waves meet at the same time as mid. — [LoL Wiki: Minion](https://wiki.leagueoflegends.com/en-us/Minion_(League_of_Legends))

**Composition and cannon/siege cadence (LoL)**
- Spawn order in a wave: super minions, then melee (3), then siege (between melee and casters), then casters (3). — [LoL Wiki: Minion](https://wiki.leagueoflegends.com/en-us/Minion_(League_of_Legends))
- Siege minions: "The first one spawns with the third wave (at 1:30). Then, for the first 14 minutes, one spawns every three waves. After the 14 minute mark, one spawns every two waves (12:00, 13:30, 14:25, 15:15). After the 25 minute mark, one spawns every wave (24:25, 25:15, 25:40)." They do not spawn in waves that contain super minions. — [LoL Wiki: Minion](https://wiki.leagueoflegends.com/en-us/Minion_(League_of_Legends))
- History of the first cannon: wave 3 until V25.S1.1, which moved it to wave 4 (02:35). V26.01 moved it back to wave 3 (1:30 with the new 0:30 start). The every-2-waves threshold dropped from 15:00 to 14:00 in V26.01 (undocumented). — [LoL Wiki: Minion, patch history](https://wiki.leagueoflegends.com/en-us/Minion_(League_of_Legends)); [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/) ("First cannon minion wave: wave 4 ⇒ wave 3")
- Average gold per undisturbed wave since V26.01: 118.66 g at 0:30, 115 g at 14:00, 121.5 g at 15:00, 148 g at 25:00 and 137 g at 30:00. That works out to about 18.7–27.4 g per CS. — [LoL Wiki: Minion](https://wiki.leagueoflegends.com/en-us/Minion_(League_of_Legends))

**Super minions (LoL)**
- "If a team's inhibitor is destroyed, one super minion spawns for the enemy team on the same lane as the destroyed inhibitor. If all of a team's inhibitors are destroyed, two super minions spawn on each lane." They replace that lane's siege minion and spawn at the front of the wave. — [LoL Wiki: Minion](https://wiki.leagueoflegends.com/en-us/Minion_(League_of_Legends)); [LoL Wiki: Super minion](https://wiki.leagueoflegends.com/en-us/Super_minion)
- Super minion stats: 1600–7500 HP (by upgrades), 185–480 AD, 100 armor, −30 MR, 0.85 attack speed and 170 range. They give 50 g plus 1 per upgrade. Their aura gives nearby non-super minions +35 armor and +35 MR. They deal 12.5% damage to non-turret structures. They are always visible through fog of war. "Super minions will stop spawning two waves before the lane's enemy inhibitor respawns, in order to prevent that inhibitor from being instantly destroyed again." In V26.01 base AD dropped from 210 to 180 and gold was cut. — [LoL Wiki: Super minion](https://wiki.leagueoflegends.com/en-us/Super_minion)

**Stat growth (LoL)**
- "Starting at 0:30 and every 90 seconds thereafter (regardless of which minion spawn), minions gain an 'upgrade', gaining health, attack damage". Minions deal 60% damage to champions and structures. Base movement speed is 350, +25 every 5 minutes from 11:00 to 26:00 (max 450). Minion level equals the team's average champion level, rounded down. — [LoL Wiki: Minion](https://wiki.leagueoflegends.com/en-us/Minion_(League_of_Legends))
- Melee minion: 465–1550 HP (V26.09 raised the cap from 1500), 11–80 AD, 0–20 armor, range 110. Worth 20 g. It deals +2% of the target's current HP to minions. — [LoL Wiki: Melee minion](https://wiki.leagueoflegends.com/en-us/Melee_minion)
- Caster minion: 284–600 HP, 21–125 AD, range 550. Worth 14 g. It deals +3.5% of current HP to minions (V26.09, down from 4%). — [LoL Wiki: Caster minion](https://wiki.leagueoflegends.com/en-us/Caster_minion)
- Siege minion: 835–5850 HP, 37.5–126 AD (from wave 15 on, +4 AD per upgrade instead of +1.5). Range 300. Worth 50 g plus 1 per upgrade. It deals 84% damage to turrets, versus 60% for other minions. — [LoL Wiki: Siege minion](https://wiki.leagueoflegends.com/en-us/Siege_minion); [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Minion pushing buff (from 3:30): the team with the higher average level gets bonus damage against minions = (5% + 5% × lane turret advantage) × level advantage, capped at 60%. It also gets damage reduction against minions = 1 + turret advantage × level advantage, capped at 10. — [LoL Wiki: Minion](https://wiki.leagueoflegends.com/en-us/Minion_(League_of_Legends))
- Destroying an inhibitor also gives a small buff to allied minions in that lane. The wiki gives no numbers. — [LoL Wiki: Minion](https://wiki.leagueoflegends.com/en-us/Minion_(League_of_Legends))

**LoL Swiftplay (Riot's own "short match" variant; directly relevant for 5–15 min design)**
- Swiftplay in 26.1: champions start at level 3 with 1400 gold. "Minions scale up 50% faster". "Start of minion waves spawning every 25 seconds". "There is now a Cannon Minion in every Minion Wave from the third wave on". Minion damage to turrets goes from 50% to 60%, and turrets take less damage from cannons. — [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Swiftplay "Minion Frenzy": "When you kill an enemy champion, your nearby allied minions will frenzy". They get +125 movement speed, +100% attack speed, and 150%–250% damage to minions and turrets (scaling linearly from 1:00 to 20:00). Frenzy lasts 10–30 s by game time and spreads to nearby allied minions in the lane. A kill with no minions nearby gives a marker buff (90 s or until death) that you can carry to a wave. Riot's reason: shorter death timers risk "grinding the game to a halt, as you simply can't make enough progress at destroying the enemy team's base before they respawn". — [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)

**Wild Rift differences**
- WR 7.3 (Sept 2026): "[New] All minions deal 60% damage to champions." "[New] Starting at 5:30, minions gain 25 Movement Speed every 150 seconds, up to 6 times." This replaced the old "+10% out-of-combat Movement Speed per minute from 11:00". Super Minion base health went from 800 to 1100. Cannon damage to structures is now fixed at 84% (it used to ramp to 100% at 23:00). — [WR patch 7.3 notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/)
- WR 7.3 added a LoL-style minion push advantage with the same formula: bonus damage = (5% + 5% × turret advantage) × level advantage; damage reduction = 1 + turret advantage × level advantage. — [WR patch 7.3 notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/)
- WR 7.3 super minion aura scales with the number of enemy inhibitor turrets destroyed. 1 gives +35 armor/MR; 2 adds +15% AD; 3 gives +40% AD. Super minions no longer benefit from the aura themselves. Riot: "We want teams that successfully break through an inhibitor turret to be better rewarded for maintaining pressure". — [WR patch 7.3 notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/)
- WR has both "Siege" and "Cannon" minion types listed separately. WR 6.2 (July 2025) raised per-wave HP growth after 6:00: melee 22→30, ranged 8→11, siege 20→29, cannon 18→25, super 45→60. Mid-lane cannon base HP went from 565 to 470, and it gained 20 armor and 8 MR. Before 6:00, Baron-lane minions deal 75% damage to other minions. — [WR patch 6.2 notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-6-2/); [LoL Wiki: WR:V6.2](https://wiki.leagueoflegends.com/en-us/WR:V6.2)
- WR 7.2 "Battlefield Tempo": cannon/siege minions reach max bonus damage against minions at 11:00 (was 12:00), and super minions at 19:00 (was 20:00). The reduced Baron-lane minion damage now ends at 6:00 (was 7:00). Riot: "aligning major system changes with key map objectives to create clearer game phases". — [WR patch 7.2 notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-2/)
- WR map: 3 lanes (Baron lane, Mid, Dragon lane), each with 2 turrets plus an inhibitor turret. Destroying the inhibitor turret makes more powerful minions spawn in that lane. Turrets do not respawn. — [LoL Wiki: WR:Map](https://wiki.leagueoflegends.com/en-us/WR:Map)

### Inferences
- LoL's cadence works out to 2 waves/min until 14:00, 2.4 waves/min from 14:00 to 30:00, and 3 waves/min after 30:00. Cannons arrive every 90 s, then every 50 s, then every 25 s. In a 5–15 min match, LoL's own 14:00 and 25:00 breakpoints would barely happen. Swiftplay's approach (25 s waves from the start, a cannon in every wave from wave 3, 50% faster minion scaling) is the closest Riot-made template for compressing the same arc.
- The 90 s upgrade tick is independent of wave timing, so stat growth can be tuned separately from wave frequency.
- Riot offsets more frequent waves by removing a melee or caster minion so gold and XP don't balloon. This is a useful lever if waves get faster in a short match.

### Gaps
- Wild Rift's first-wave spawn time, wave interval and cannon cadence could not be found on the wiki (it has no WR minion page) or in any WR patch notes I read. The support site search returned a redirect, and I did not use fandom.
- WR per-minion base stats (other than the patch deltas above) were not found.
- Exact numbers for the LoL inhibitor-down lane buff to regular minions, and the LoL inhibitor respawn timer, were not checked.

## 2. Epic objectives in LoL 2026: dragons, Dragon Soul, Elder, Rift Herald, Baron, Voidgrubs, and what was removed

### Takeaway
LoL's 2026 epic timeline:

| Objective | Spawn | Notes |
|---|---|---|
| Elemental drake | 5:00 | Respawns 5:00 after each kill; the Rift transforms after the 2nd drake; Dragon Soul goes to the first team with 4 drakes |
| Voidgrubs | 8:00 | One-time camp of 3; despawn 14:45 |
| Rift Herald | 15:00 | One spawn only; despawns 19:45 |
| Baron Nashor | 20:00 | Respawns 6:00 after a kill; 180 s Hand of Baron |
| Elder Dragon | 6:00 after a Dragon Soul is claimed | Respawns every 6:00; 150 s Aspect of the Dragon with an execute below 20% HP |

Atakhan, Blood Roses and Feats of Strength were all removed in patch 26.1. Patch 26.1 also rebuilt every epic monster to scale by level, with higher resistances, lower gold and more comeback XP.

### Cited Findings
**Removed for 2026**
- Patch 26.1: "With the new season, we're waving goodbye to Atakhan, Blood Roses, and Feats of Strength… these features weren't having a positive enough effect on the game… Atakhan in particular contributed to an extremely objective-focused game that tended to narrow the possibilities of what a game of Summoner's Rift can be." With Feats removed, "First Blood once again grants +100g" and "The first Turret destroyed once again grants +300g". — [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Atakhan (2025, now removed) spawned at 20:00 on whichever river half had more champion combat by 14:00. — [LoL Wiki: Atakhan](https://wiki.leagueoflegends.com/en-us/Atakhan)
- Feats of Strength (2025, now removed) was a race to 2 of 3 feats: three kills, first turret, or three epic monsters. Winning it gave the Blessing of Noxus (tier-3 boots). — [LoL Wiki: Feats of Strength](https://wiki.leagueoflegends.com/en-us/Feats_of_Strength)
- Patch 26.1 also removed the 2024–25 rule that Baron's spawn "corrupts" Red and Blue buff and makes their buffs team-wide. — [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Looking ahead (not live yet): the Season 1 2027 dev update (2026-11-16) says "Faelights are being removed" in January 2027. It mentions no changes to epic monsters. — [TL;DW Season 1 2027 Dev Update](https://www.leagueoflegends.com/en-us/news/dev/tldw-season-1-2027-dev-update---lol-website-article-lollol27-s1225r001/)

**Elemental drakes and Elemental Rift**
- "At 5 minutes into the game, an elemental drake… of a random type spawns… When a drake is slain, the next drake will respawn after 5 minutes elapse, spawning with a random new element not yet chosen". After the 2nd drake is slain, the map becomes the Elemental Rift of the 3rd drake's element, and later drakes keep that element. The six elements are Chemtech, Cloud, Hextech, Infernal, Mountain and Ocean. — [LoL Wiki: Dragon pit](https://wiki.leagueoflegends.com/en-us/Dragon_pit)
- Elemental Rift map effects: Cloud adds speed zones (+20% movement speed, 35% out of combat). Hextech adds hex-gates. Infernal adds cinder pickups (+1 ability haste each). Mountain adds rock walls. Ocean adds brush and puddles. Chemtech mutates the jungle plants. — [LoL Wiki: Dragon pit](https://wiki.leagueoflegends.com/en-us/Dragon_pit)
- Ancient Grudge (Riot calls it Dragon Vengeance): drakes get 15% damage reduction against champions per Dragon Slayer stack the attacking team holds, up to 60% at 4 stacks. In V26.01 this rose from 7% per stack and lost its damage bonus. Riot: "we want losing teams to have a fair shot at taking a low-value Elemental Drake, but we want Dragon Soul to be strongly contestable… super late game soul takes to last about twice as long." — [LoL Wiki: Dragon Slayer](https://wiki.leagueoflegends.com/en-us/Dragon_Slayer); [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Drake stats from 26.1: 3625 + 375 HP per level (minimum level 6), 34 + 8 armor and 32 + 4 MR per level. Kill gold went from 25 to 75. Mountain drakes have +15% HP. — [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)

**Dragon Slayer stacks (permanent, team-wide; up to 4)**

| Drake | Buff per stack (1 / 2 / 3 / 4 stacks) |
|---|---|
| Chemtech Blight | 6/12/18/24% tenacity and heal & shield power |
| Cloudbringer's Grace | 5/10/15/20% slow resist and out-of-combat movement speed |
| Hextech Prowess | 5/10/15/20 ability haste and 5/10/15/20% attack speed |
| Infernal Might | 3/6/9/12% AD and AP |
| Mountainous Vigor | 5/10/15/20% armor and MR |
| Oceanic Will | Restores 2/4/6/8% of missing HP every 5 s |

Source: [LoL Wiki: Dragon Slayer](https://wiki.leagueoflegends.com/en-us/Dragon_Slayer)

**Dragon Soul (permanent, team-wide)**
- "The team that obtains 4 stacks of Dragon Slayer first will receive the soul of the element that dominates the rift." — [LoL Wiki: Dragon Slayer](https://wiki.leagueoflegends.com/en-us/Dragon_Slayer)

| Soul | Effect |
|---|---|
| Chemtech | +13% damage and damage reduction while below 50% HP |
| Cloud | +15% movement speed, rising to 60% for 6 s after casting an ultimate (30 s cooldown) |
| Hextech | Hits chain lightning to up to 3 enemies for 25–52.94 true damage and a 45%/35% slow (8 s cooldown) |
| Infernal | Hits cause an explosion for 100 (+22.5% bonus AD, +13.5% AP, +2.75% bonus HP) adaptive damage (3 s cooldown) |
| Mountain | After 5 s without taking damage, gain a 220 (+16% bonus AD, +12% AP, +12% bonus HP) shield |
| Ocean | Dealing damage heals 150 (+26% bonus AD, +17% AP, +7% bonus HP) and restores 100 mana (+3.5% of max) over 4 s; 30% effect on minions and monsters |

Recent changes: V25.S1.3 cut Cloud soul from 20% to 15% and raised Chemtech from 11% to 13%. Source: [LoL Wiki: Dragon Slayer](https://wiki.leagueoflegends.com/en-us/Dragon_Slayer)

**Elder Dragon**
- "Once a team has killed their fourth drake, the camp will now instead spawn the Elder Dragon with a 6 minute respawn timer." The first Elder spawns 360 s after the soul is claimed (a V14.3 hotfix corrected it from 300 s). — [LoL Wiki: Dragon pit](https://wiki.leagueoflegends.com/en-us/Dragon_pit)
- Elder stats: minimum level 13, 17,796–21,275 HP, 250 HP regen, 105 AD. Bounty is 150 global gold (+100 to the killer) and 650 global XP. Patch 26.1 cut total gold from 1350 to 850. — [LoL Wiki: Elder Dragon](https://wiki.leagueoflegends.com/en-us/Elder_Dragon); [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Aspect of the Dragon (150 s, lost on death, given only to living teammates): damage applies a burn of 75–225 true damage (by minute) over 2.25 s. "Elder Immolation: Damaging an enemy champion while they are below 20% of their maximum health… blasts the target with dragon fire after a 0.5-second delay to execute them". The execute can trigger at most once per target every 2 s, and is blocked by invulnerability or minimum-HP effects. — [LoL Wiki: Dragon Slayer (Aspect of the Dragon tab)](https://wiki.leagueoflegends.com/en-us/Dragon_Slayer)

**Voidgrubs**
- Spawn at 8:00 in the Baron pit as a camp of 3. "The camp spawns only once per game, and despawns permanently at 14:45, or 14:55 if in combat. The Rift Herald spawns in the same position at 15:00." Each grub summons 4 Voidmites every 12 s in combat. When one grub dies, the others heal for 30% of max HP plus 30% of missing HP. — [LoL Wiki: Voidgrub](https://wiki.leagueoflegends.com/en-us/Voidgrub)
- Reward: each grub gives the whole team a stack of "Touch of the Void", which "causes enemy structures to burn for true damage over time". At 3 stacks the team also gets "Hunger of the Void", which "summons allied Voidmites to assist in taking down enemy turrets." — [LoL Wiki: Voidgrub](https://wiki.leagueoflegends.com/en-us/Voidgrub)
- Timeline: grubs were added in V14.1 at 5:00 with one respawn. V14.8 moved them to 6:00, and V25.09 moved them to 8:00 and removed the respawn. Patch 26.1 changed the bounty to 30 g local per grub (was 20 local + 50 global), set XP to 65 each, raised the minimum level to 7 and added armor/MR. Riot: "we want to reduce the pressure on having whole teams roam up for Grubs… make it easier for laners to run over to take a single Void Grub and then leave back to their lane." — [LoL Wiki: Voidgrub](https://wiki.leagueoflegends.com/en-us/Voidgrub); [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)

**Rift Herald**
- Spawns at 15:00 in the Baron pit (V25.09 changed it from 16:00). "The Rift Herald only spawns once per game, and despawns permanently at 19:45, or 19:55 if in combat. Baron Nashor spawns in her place at 20:00." Killing her drops the Eye of the Herald for 20 s, which one player on the killing team can pick up. — [LoL Wiki: Rift Herald](https://wiki.leagueoflegends.com/en-us/Rift_Herald)
- Summoned Mercenary: she pushes the nearest lane. Her Leap Attack on a structure deals 3000 true damage, and each later charge is reduced to 66.67% / 44.44% / 29.63%… of the original. Each hit costs her 66% of her current HP. A player can "Rodeo" ride her: the charge knocks up enemies for 250 true damage, and hitting a structure spawns 5 (+1/2/3 by the team's Touch of the Void stacks) allied Voidmites. Her eye opens every 3 s; champion attacks on it deal 40% of her max HP as true damage. — [LoL Wiki: Rift Herald](https://wiki.leagueoflegends.com/en-us/Rift_Herald)
- Patch 26.1: minimum level 6→9, 7000 + 700 HP per level, eye cooldown 8→6 s, gold changed to 100 g to the killer (from 200–600 shared), XP 240. Riot: "Rift Herald is a valuable objective due to its ability to knock down turrets". — [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Conflicting numbers: patch 26.1 lists Mercenary health as "2,500 + 270 Growth (4,059+)". The wiki gives 4319.8–7090. — [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/); [LoL Wiki: Rift Herald](https://wiki.leagueoflegends.com/en-us/Rift_Herald)

**Baron Nashor**
- Spawns at 20:00 and respawns 6:00 after being killed. Patch 26.1 moved the first spawn back to 20:00; it had been 25:00 since V25.S1.1, when Atakhan took the 20:00 slot. — [LoL Wiki: Baron Nashor](https://wiki.leagueoflegends.com/en-us/Baron_Nashor); [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- 2026 stats: minimum level 11, 17,792–19,190 HP, 351–515 AD. He shreds 0.5 armor/MR per stack. Gold is 100 to the killer plus 150 global (total 1525→850), XP is 650 global, and he gives comeback XP (+25% per level behind, up to 2×). He spawns in one of three random forms (Hunting, Territorial, All-Seeing), each with a different ability and terrain change. His first spawn "corrupts" the Rift: Rift Scuttlers become Voidborn. — [LoL Wiki: Baron Nashor](https://wiki.leagueoflegends.com/en-us/Baron_Nashor); [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Hand of Baron (180 s, team-wide, only for living members, lost on death): +12–48 bonus AD and +20–80 AP, locked in at the minute Baron dies. Empowered Recall halves the recall channel and adds +50% bonus movement speed from homeguard. Nearby minions are empowered (details in section 4). — [LoL Wiki: Hand of Baron](https://wiki.leagueoflegends.com/en-us/Hand_of_Baron)

**Epic monster scaling philosophy (26.1)**
- "We've rebuilt all epic monster scaling to have base stats and level ups similar to how champions do. Each epic monster has a minimum level… They've all been given the same underlying armor and magic resist growth". Epic monsters take "anywhere from 10-30% longer to kill". "Most Epic Monsters also no longer reward simply being around when it dies". — [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)

### Inferences
- LoL staggers its epics: drake (5:00, repeating), grubs (8:00), Herald (15:00), Baron (20:00), then Elder (a late, conditional spawn). The pit is reused in turn (grubs → Herald → Baron), so there is always one "next big thing" on a single timer. With one lane and one boss pit, the same reuse could work in compressed form.
- Riot's 2026 design keeps gold low on the game-ending objectives and puts their value in a time-limited buff plus team XP with comeback scaling. That combines a "close the game" tool with a "comeback swing" tool.
- Swiftplay (section 4) shows Riot's own compression: 2 drakes give a soul, Baron at 12:00 and Elder at 15:00. It is the most direct reference for a 5–15 min match.

### Gaps
- Exact numbers for Touch of the Void and Hunger of the Void (burn damage, number of Voidmites) were not fetched; the Voidgrub page only describes them in words.
- Whether the Swiftplay objective rules from 26.1 are unchanged as of 26.23 was not checked patch by patch.

## 3. Wild Rift's dragons, Rift Herald, Baron and Elder: timers, buffs, differences from LoL

### Takeaway
Wild Rift runs a faster timeline:

| Objective | Spawn | Notes |
|---|---|---|
| Elemental drake | 6:00 (since 6.2, July 2025) | Rift transforms after the 1st drake; Dragon Soul at 3 drakes |
| Baron Nashor | 11:00 (was 12:00) | First Hand of Baron lasts 90 s, later ones 120 s |
| Elder Dragon | 19:00 (was 18:00), or earlier once 3 drakes are taken | Aspect burn 450 true damage over 3 s; execute below 15% HP |

WR 7.3 (Sept 2026) rescaled all epics by average champion level, made the Baron-empowered minion buffs flat values, and states that super minions are not affected by Hand of Baron. Some per-objective details (respawn timers, Herald timing) only come from older wiki pages.

### Cited Findings
- WR 6.2 "Gameplay Tempo Adjustments": Elemental Dragons spawn time 5:00 → 6:00; Baron Nashor 12:00 → 11:00; Elder Dragon 18:00 → 19:00; Aspect of the Dragon burn 345 → 450 true damage over 3 s. Baron-empowered minion damage reduction against champions went from 50–60% to 40–50%. "Hand of Baron Buff Duration (First Baron only): 120s → 90s (Duration remains 120s for subsequent Barons.)" Riot's reason: these changes "ease early-game coordination between lane players and junglers… lower the pressure of single mistakes… increase the impact if you have an advantage and diversify strategic paths to victory." — [WR patch 6.2 notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-6-2/)
- WR dragon pit (wiki): "Rift Shift: After the first drake is slain, the map will transform into an Elemental Rift based on the drake's element." "Elder Dragon: After the third drake is slain, or 18:00 elapse, the Dragon pit will only spawn the Elder Dragon, with a 6:00 respawn." 18:00 has since become 19:00 (6.2). The drake respawn timer was cut from 5:00 to 4:30 in V4.2. — [LoL Wiki: WR:Dragon pit](https://wiki.leagueoflegends.com/en-us/WR:Dragon_pit)
- WR drakes: Ice, Infernal, Mountain, Ocean per the wiki. The Ice Drake was "Removed" in V7.0 (January 2026, Ionia Rift update). — [LoL Wiki: WR:Dragon pit](https://wiki.leagueoflegends.com/en-us/WR:Dragon_pit); [LoL Wiki: WR:V7.0](https://wiki.leagueoflegends.com/en-us/WR:V7.0)
- WR Dragon Slayer (up to 3 stacks): Ice +7 ability haste; Infernal +3% bonus AD/AP; Mountain +3 + 2% bonus armor/MR; Ocean regenerates 2% of missing HP every 5 s. "The team that slays 3 drakes will receive the soul of the element that dominates the rift." — [LoL Wiki: WR:Dragon Slayer](https://wiki.leagueoflegends.com/en-us/WR:Dragon_Slayer)
- WR souls as of V5.0 (Jan 2024; later changes not checked):

| Soul | Effect |
|---|---|
| Ice | Marks a champion; after 3 s the target is slowed 50% and takes 15% of the damage dealt while marked as bonus true damage (12 s cooldown) |
| Infernal | Explosion for 135 (+25% bonus AD, +12.5% AP) (5 s cooldown) |
| Mountain | 260 shield after 5 s without taking damage |
| Ocean | Heal 190 (+36% bonus AD, +18% AP, +7.5% bonus HP) over 4 s (6 s cooldown) |

Source: [LoL Wiki: WR:Dragon Slayer](https://wiki.leagueoflegends.com/en-us/WR:Dragon_Slayer); [LoL Wiki: WR:V5.0](https://wiki.leagueoflegends.com/en-us/WR:V5.0)
- WR Aspect of the Dragon: a burn (now 450 true damage over 3 s per 6.2). "Damaging a burning enemy champion below 15% of their maximum health will execute them". Duration 120 s. — [LoL Wiki: WR:Dragon Slayer](https://wiki.leagueoflegends.com/en-us/WR:Dragon_Slayer); [WR patch 6.2 notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-6-2/)
- WR Baron (wiki infobox, partly outdated): initial 13:00 (now 11:00 per 6.2) and a "Respawn Interval 3:30" (not confirmed for 2026). Hand of Baron lasts 120 s, is lost on death, and gives AD, AP, armor and MR that grow every minute with no cap. "Empowered Recall, halving the duration of the champion recall from 5 seconds to 2.5". Its minion aura gives siege minions enough range to hit turrets from outside turret range. — [LoL Wiki: WR:Baron pit](https://wiki.leagueoflegends.com/en-us/WR:Baron_pit)
- WR Baron health rose several times: 9000 → 9500 (6.3), then 12,500 base with 650 per-level growth (7.0). 7.3 gives levels 9–15 with 14,000–18,500 HP, 280–490 AD, and a 0.5 armor/MR shred per stack (up to 100 stacks). — [WR patch 6.3 notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-6-3/); [LoL Wiki: WR:V7.0](https://wiki.leagueoflegends.com/en-us/WR:V7.0); [WR patch 7.3 notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/)
- WR 7.3 epic stats (levels now follow the average champion level):

| Objective | Levels | HP | Other |
|---|---|---|---|
| Elemental Dragons | 5–15 | 4,900–10,900 | — |
| Rift Herald | 5–15 | 7,100–11,100 | — |
| Summoned Rift Herald | 5–15 | 5,300–7,300 | Gold per charge cut 200 → 50 |
| Elder Dragon | 11–15 | 19,000–20,200 | Armor 150–170 |

Riot: "We want major objectives to be worth fighting over without disappearing before teams have a chance to contest them, so we're standardizing their durability and increasing Baron Nashor's mid-game rewards… securing an early Baron should give teams… a more reliable opportunity to turn that advantage into meaningful map pressure." — [WR patch 7.3 notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/)
- The Rift Herald exists on the 2026 WR map (7.3 lists its stats). Historical WR rules from the wiki stub, not verified as current: "Rift Herald first spawns at 6:00 and can be slain twice… It refunds 75% ability cooldown (including the ultimate) to whoever kills him." — [LoL Wiki: WR:Monster](https://wiki.leagueoflegends.com/en-us/WR:Monster)
- WR seasonal map variants have swapped objectives in and out. Examples: Bandle Rift's "Enchanted Ensemble" replaced Herald (V6.0); the "T-Hex Mecha" Baron reward ran in V5.2–5.3; the "Ixtali Scorpion" lane-pusher camp was removed in 6.2; and the "Enchanted Piggy" turret-charging pet ran in Legendary Ranked in 6.2 and was removed in 6.3. Bandle Rift was removed in V7.0 and replaced by the Ionia Rift skin. — [LoL Wiki: WR:V6.0](https://wiki.leagueoflegends.com/en-us/WR:V6.0); [LoL Wiki: WR:V5.2](https://wiki.leagueoflegends.com/en-us/WR:V5.2); [LoL Wiki: WR:V6.2](https://wiki.leagueoflegends.com/en-us/WR:V6.2); [LoL Wiki: WR:V7.0](https://wiki.leagueoflegends.com/en-us/WR:V7.0)
- WR Nexus shield: "At the start of the match, the Nexus gains a shield equal to 100% of its max HP. Starting from 12:00, the shield will gradually decay over time, and will fully disappear by 16:00" (6.2). In 7.2 the decay now starts at 11:00. — [WR patch 6.2 notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-6-2/); [WR patch 7.2 notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-2/)

**Key differences from LoL (from the above)**

| | LoL | Wild Rift |
|---|---|---|
| Drakes needed for Soul | 4 | 3 |
| Rift transforms after | 2nd drake | 1st drake |
| First drake | 5:00 | 6:00 |
| Baron | 20:00 | 11:00 |
| Hand of Baron duration | 180 s | 90 s first, then 120 s |
| Elder trigger | 6:00 after a Soul | 3rd drake or 19:00 |
| Elder execute threshold | 20% HP | 15% HP |
| Aspect of the Dragon duration | 150 s | 120 s |
| Hand of Baron stats | Locked in at kill time | Grow every minute (wiki) |

WR also has a Nexus shield that decays over time and puts a soft floor on how early a game can end.

### Inferences
- WR compresses LoL's arc to about 55% (Baron 20:00 → 11:00), and a first Baron gives a shorter buff (90 s). Together these make an early Baron a pressure tool rather than a guaranteed game-ender. For a 5–15 min Pokémon match, WR's 11:00 Baron or Swiftplay's 12:00 Baron are the closest real benchmarks.
- WR's Elder is time-gated (19:00, or earlier after 3 drakes), not soul-gated. That guarantees a late "final boss" even when neither team has dominated dragons, which is useful in a short match.

### Gaps
- Current WR respawn timers for Baron, drakes and Elder (the wiki shows 3:30 / 4:30 / 6:00 from older patches), WR's 2026 Rift Herald spawn time and number of spawns, and the current WR drake pool after the Ice Drake's removal could not be confirmed from official 2026 sources.
- Exact current WR Hand of Baron champion stat values were not found.

## 4. How the buffs push and end games, and what Riot says their purpose is

### Takeaway
Baron (Hand of Baron) turns the nearby minion wave into a siege force: tanky melee minions, long-range splash cannons, and minions that are hard to slow. It also halves the recall channel. Elder gives a burn and an execute below 20% (LoL) or 15% (WR) health that ends teamfights. Riot calls these "game-ending objectives" and deliberately keeps their buff power while cutting their gold. Their XP is given comeback scaling so that steals can swing games. In Swiftplay and WR, Riot made these buffs come earlier or stronger, and added Minion Frenzy, specifically to stop short games from stalling.

### Cited Findings
- LoL Hand of Baron minion buffs. Nearby minions get a minimum movement speed of 92.5% of nearby champions' average (max 500), and slows cannot push them below it. — [LoL Wiki: Hand of Baron](https://wiki.leagueoflegends.com/en-us/Hand_of_Baron)

| Minion | Hand of Baron effects |
|---|---|
| Melee | +75 range, +30% size, 50–70% damage reduction from champions, 85% damage reduction from minions, +50% movement speed near enemy minions or turrets |
| Caster | +100 range, +20 AD, 50–70% damage reduction from champions |
| Siege (cannon) | +750 attack range, 50% slower attacks, +50 AD, bonus damage to structures, 200-unit splash; stays outside turret range while sieging |
| Super | +25% attack speed, +50% movement speed near enemies |

Source: [LoL Wiki: Hand of Baron](https://wiki.leagueoflegends.com/en-us/Hand_of_Baron)
- Empowerment rule: the buff applies when a Baron-buffed champion comes within 600 units of an unempowered minion, and spreads to all minions within 1450. A minion loses it when no buffed champion is within 1500. — [LoL Wiki: Hand of Baron](https://wiki.leagueoflegends.com/en-us/Hand_of_Baron)
- Riot on Baron in 26.1: "We're preserving its buff power as a meaningful game-ender… ensuring the experience reward is impactful to drive those exciting moments where clutch objective steals lead into a teamfight comeback." — [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Riot on epic rewards in 26.1: "For the game-ending objectives, namely Elder Dragon and Baron Nashor, we're substantially curtailing their gold rewards, choosing instead to retain their emphasis on buff power and experience… refactoring their comeback experience mechanics in order to make them strong turning points for mounting a comeback for the losing team. The buff power is remaining because they should be strong, time-limited moments that meaningfully change how each game plays out." — [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Comeback XP mechanics: Baron gives losing-team players +25% XP per level behind, up to 2×. For dragons, comeback XP "is now linear instead of quadratic but still scales up to 2x at a 4 level deficit." — [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Riot on Dragon Soul: "Claiming Dragon Soul is just as impactful as taking Baron Nashor, so we want the time commitment for doing so to be comparable." — [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Riot on making epics risky: "We want to increase the risk incurred when taking epic monsters, bringing it closer to the danger level of pushing for turrets." — [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Elder's role: "The strength of its reward is meant to rival Baron Nashor's Hand of Baron." Its execute makes any champion below 20% HP lethal to the whole Elder team. — [LoL Wiki: Elder Dragon](https://wiki.leagueoflegends.com/en-us/Elder_Dragon); [LoL Wiki: Dragon Slayer](https://wiki.leagueoflegends.com/en-us/Dragon_Slayer)
- LoL Swiftplay objective compression (26.1). Void Grubs and Rift Herald removed. "Baron Nashor now spawns at 12:00". "The Hand of Baron buff now persists through death". "Elemental Drakes now spawn a maximum of twice. Dragon Soul is now awarded if a team manages to kill both Elemental Drakes." The Rift transforms after the first drake. "Elder Dragon now spawns at 15:00." Riot's reason: full objectives in a short match create "a too-dense strategy game that forces players to constantly be in the right place at the right time, without creating enough space to actually push down turrets and bring the game closer to its end… Game-ending power is generally more accessible than before". In Swiftplay, turrets begin to lose resists at 20:00 (was 25:00) and Sudden Death burn starts at 25:00 (was 30:00). — [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- WR 7.3 Hand of Baron per minion type, as flat values. Melee and caster minions take 50–70% less damage from champions (scaling 11:00–25:00); melee take 80% less from minions; melee get +10 AD and casters +30 AD. Siege and cannon minions take 30% less from champions and get +100 AD. All empowered minions take 25% less from turrets and have a minimum movement speed. "Super Minions are not affected by Hand of Baron." Riot: "make empowered minion waves more impactful and give each minion type a clearer role when pushing… This should make early Baron takes more rewarding while keeping the buff from scaling too heavily later in the game." — [WR patch 7.3 notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/)
- WR 6.2: the first Hand of Baron lasts 90 s (later ones 120 s), and empowered minions' damage reduction against champions dropped to 40–50%. The stated goal was to "lower the pressure of single mistakes" while increasing "the impact if you have an advantage". 7.3 then put the 50–70% figure back for melee and casters. — [WR patch 6.2 notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-6-2/); [WR patch 7.3 notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/)
- Rift Herald as a structure-breaker: the Mercenary's 3000 true-damage leap and Rodeo charge "relentlessly march down a lane to target enemy structures". Riot: "valuable objective due to its ability to knock down turrets". — [LoL Wiki: Rift Herald](https://wiki.leagueoflegends.com/en-us/Rift_Herald); [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Siege minions ramp up as the game goes on: "Since siege minion spawning accelerates as the game goes on, pushing toward the enemy base generally becomes easier as well." — [LoL Wiki: Siege minion](https://wiki.leagueoflegends.com/en-us/Siege_minion)

### Inferences
- Riot uses three separate pushing and closing levers, each with a different job:
  - Baron: makes the wave tanky and long-ranged, so it can siege safely without champions.
  - Herald: deletes structures in bursts.
  - Elder: an execute that decides teamfights.

  A single-lane Pokémon MOBA with one boss could merge these into one "legendary" buff. Alternatively, Herald-like structure burst could stay a separate, earlier objective.
- The 2026 pattern of time-limited buff power, low gold and comeback XP is designed so the boss helps the leading team close the game but also gives the trailing team a real steal-and-swing chance.
- Swiftplay's "Hand of Baron persists through death" plus Minion Frenzy is Riot's own answer to short-match stalemates. It is worth copying in spirit if 5–15 min matches stall.

### Gaps
- No Riot statement was found for 2026 on the exact design intent of Elder's execute threshold (20% vs WR's 15%).
- WR's Elder respawn and whether WR's Hand of Baron persists through death in any mode were not checked.

## 5. Jungle buff camps (Blue Sentinel, Red Brambleback) and Rift Scuttler: buffs, durations, respawn

### Takeaway
In LoL 2026, Blue and Red spawn at 0:55 and respawn every 5:00. Each gives a 120 s holder-only crest that transfers to whoever kills the holder. Blue gives 10/15/20 ability haste plus mana or energy regeneration; Red gives a slow, a true-damage burn and out-of-combat regeneration. After the Elemental Rift forms they also drop a 60 s pickup wisp for a teammate. Rift Scuttler first spawns at 2:55 and respawns 2:30 after dying. Killing her leaves a 90 s vision and speed shrine. In WR, crests last 90 s, the camps evolve into stronger versions mid-game, and the 7.3 Scuttler first spawns at 1:30.

### Cited Findings
- Blue Sentinel and Red Brambleback (LoL): initial spawn 0:55, respawn 5:00, worth 90 g each. Patch 26.1 changed the initial spawn from 1:30. — [LoL Wiki: Blue Sentinel](https://wiki.leagueoflegends.com/en-us/Blue_Sentinel); [LoL Wiki: Red Brambleback](https://wiki.leagueoflegends.com/en-us/Red_Brambleback); [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Crest of Insight (blue): 120 s. Grants 10/15/20 ability haste by level (V26.14; was a flat 10). Mana users restore 5% of max mana + 25 every 5 s; energy users get the energy equivalent. "If you are slain by an enemy champion, Crest of Insight transfers to the killer." — [LoL Wiki: Crest of Insight](https://wiki.leagueoflegends.com/en-us/Crest_of_Insight)
- Crest of Cinders (red): 120 s. Basic attacks slow by 10/15/25% for melee or 5/7.5/12.5% for ranged (by level) for 3 s, and burn for 15–60 true damage over 2 s. Out of combat it regenerates 0.5/1/1.5/3% of max HP every 5 s. It transfers to the killer. — [LoL Wiki: Crest of Cinders](https://wiki.leagueoflegends.com/en-us/Crest_of_Cinders)
- Draconic camps: after the Elemental Rift forms, a Blue or Red killed by a jungler leaves a wisp for 60 s that a teammate can pick up to get the crest. Patch 26.1 removed the 25:00 "Voidborn" version that gave the crest to the whole team. — [LoL Wiki: Blue Sentinel](https://wiki.leagueoflegends.com/en-us/Blue_Sentinel); [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Riot on removing team-wide buffs: "we think these buffs should be meaningful, and giving them out globally makes them less special… We prefer the version where someone intentionally walks over to pick up the buff their jungler left for them." — [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- Rift Scuttler (LoL): initial spawn 2:55 (V26.01, was 3:30), respawn 2:30. Two spawn at first (top and bottom river); after both die, only one is on the map at a time, at a random location. She flees instead of attacking. Bounty is 55–121 g and 100–150 XP. The first Scuttlers have 35% less HP and 80% less XP. — [LoL Wiki: Rift Scuttler](https://wiki.leagueoflegends.com/en-us/Rift_Scuttler)
- Speed Shrine: lasts 90 s, gives sight in a 525 radius, and grants 30% bonus movement speed for 1.5 s to champions who haven't dealt damage in the last 5 s. After Baron spawns (20:00), Scuttlers are Voidborn; killing one releases a spreading pulse that reveals enemies (champions for 3 s, others for 12 s) and drops ward HP to 1. — [LoL Wiki: Rift Scuttler](https://wiki.leagueoflegends.com/en-us/Rift_Scuttler)
- LoL Swiftplay: Red and Blue respawn 300 s → 270 s; small camps 135 s → 120 s. — [Patch 26.1 notes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-26-1-notes/)
- WR crests (wiki stub, older values): Crest of Cinders lasts 90 s, with a 20% (melee) / 6% (ranged) slow and a burn of 11–25 true damage. Crest of Insight lasts 90 s with 15 ability haste and mana/energy regen. The "Evolved" Red and Blue give enhanced crests; Enhanced Crest of Insight adds 15 ultimate haste. The stub lists initial spawn 0:20 and respawn 2:30 (older values). — [LoL Wiki: WR:Monster](https://wiki.leagueoflegends.com/en-us/WR:Monster)
- WR evolution timing: under 6.2's "Enchanted Buff" (Bandle Rift season), Red and Blue became Empowered at 6:00 (was 7:30) and Evolved at 11:00 (was 12:00). Evolved Blue and Red still exist on 2026's Ionia Rift (V7.0 tweaked their sapling pickup). — [WR patch 6.2 notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-6-2/); [LoL Wiki: WR:V7.0](https://wiki.leagueoflegends.com/en-us/WR:V7.0)
- WR 7.3: Blue Sentinel and Red Brambleback have 2200–4650 HP and 70–210 AD (levels 1–15), and deal 5% of the target's current HP on attack. Rift Scuttler has 1500–3600 HP; "The first spawn has been moved to 1: 30." — [WR patch 7.3 notes](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/)

### Inferences
- LoL's buff camps are holder-only, last 2 minutes, and can be stolen by killing the holder. They respawn every 5 minutes, so about 2–3 cycles fit in a 15-minute match. WR uses 90 s crests, and its stub lists a 2:30 respawn (unverified for 2026), roughly half LoL's timer. That suits a short match.
- The Scuttler is a low-risk, contestable river objective. It rewards vision and movement instead of combat power, and gives an early skirmish point (2:55 in LoL, 1:30 in WR).

### Gaps
- Current WR buff-camp respawn timers, crest durations and the exact 2026 evolution times on the Ionia Rift were not confirmed in official notes.
- WR Scuttler respawn time and reward were not found.
