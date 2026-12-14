# PokeRift design

PokeRift is a 5 v 5 Pokémon battle arena in the style of a MOBA: three lanes and a jungle, towers that fall in order, and a core at the back of each base. You pick a base-form Pokémon, it levels up and evolves during the match, and its moves get stronger as it grows.

This document describes the whole game and what the first playable version (phase 1) already does. Numbers marked *(phase 1)* are what the code uses today; expect them to move with testing.

## The match

- **Teams:** 5 v 5 in the full game. Phase 1 plays 1 v 1, 2 v 2 or 3 v 3 on one lane against CPU Pokémon.
- **Length:** 10 to 15 minutes. Phase 1 offers 5, 10 or 15.
- **Win:** destroy the enemy core, or have more points when time runs out, whichever comes first. Equal points is a draw.
- **Final stretch:** in the last 2 minutes every point counts double (only in matches of 4 minutes or more). The XP and Ultimate charge a score gives are worked out from the doubled points, so they double too; the damage it deals to the tower does not.
- **Forfeit:** from the pause menu, after a confirmation. It counts as a loss.
- **Surrender** (since v49; game.js `MERCY`, `hopeless`, `mercy`): for a team that is far behind. On Skirmish, from 60% of the match, the other team has three times its points and at least 60 more; on the Rift, from minute 8, the other team has destroyed six more structures. The game checks every 10 s. A CPU team that far behind surrenders at once: the player wins, and the results say the red team surrendered. When it is the player's team, a prompt under the score bar asks for 20 s (Surrender, Keep playing), at most once every 2 minutes; Surrender ends the match as a loss (an ordinary one, not a forfeit). Only in matches with a player: CPU matches play to the end, for the balance runs and the golden master. None in Survival, a duel or on the hill.
  - Check (v49, CPU matches played to the end with the rule only watching): it would have called a team hopeless in 40 of 70 Skirmish matches (6 and 10 minutes, 1 v 1 to 3 v 3), and that team came back to win 4 of them; on the Rift, in 2 of 10 (20 minutes), and neither came back. So a CPU team that surrenders had about a one-in-ten chance left.

## Map

*(phase 1)* One lane, 3600 × 1000 units, running left to right.

- **Bases:** blue spawns at x 170, red at x 3430, each with a radius of 175. Your base heals you; the enemy base hurts you.
- **Structures per side, front to back:** outer tower (x 1350, 3000 HP), inner tower (x 860, 3500 HP), core (x 430, 4500 HP). Red's are mirrored.
- **Order:** only a team's front structure can be damaged or scored at. The rest are shielded until the one in front falls.
- **River:** crosses the middle at x 1800. Its deep water (above the boss's den and below the bridge) can't be crossed: go over the bridge on the lane, or wade the shallow ford between the bridge and the den. The forest along the top and bottom edges is solid too. Both are walls on a 20-unit grid (`skirmishWall` in `js/maps.js`), so CPU Pokémon find their way round them with the Rift's path-finding.
- **Props:** the fire totems at each gate, the lanterns and the dens' standing stones are solid (`MAP.solid`): Pokémon walk round them.
- **Jungle:** above and below the lane.

Full game: three lanes (top, middle, bottom) each with an outer and inner tower, a shared core per team, and a larger jungle between the lanes.

**The Stadium** (v118; maps.js `MAPS.arena`, game.js `MODE_MAP`): where Duel and King of the hill are played, whatever map is chosen. 2000 × 1200, a field from (260, 300) to (1740, 940) with its corners rounded to 140, walled in by the stands (`onField`, `arenaWall`), mirrored left to right. Each team's yard (its base, radius 130, where it comes back and shops) is at an end, (380, 620) and (1620, 620); the hill's ring is in the middle, (1000, 620). No river, minions, towers, wild Pokémon, berries or launch pads. main.js `bakeArena` paints it: mown turf in stripes lit by four floodlights in stepped pools, the lines, a ring and pad in each yard, a padded wall in team colours, and tiered stands round the field full of fans in their team's colours, faces on the far side and backs of heads on the near one. A second frame of the crowd on its feet (`bg.cheer`) is drawn over the stands after a big hit, a KO or an Ultimate, rising in columns out from where it happened (`drawCheer`), with a roar on KOs and Ultimates.

## Points and energy

- Defeating things gives **energy** (◆), up to 50:
  - minion: 2; a big minion: 5;
  - small wild Pokémon: 3;
  - big wild Pokémon: 10;
  - the boss: 15 to every Pokémon on the team (plus its bounty, see Comebacks);
  - an enemy Pokémon: 4, plus a shutdown bonus when its team leads (see Comebacks), and 1 to each Pokémon that helped.
- **Knocked out:** half the energy a Pokémon carried drops on the ground as orbs of up to 5, and the rest is lost. Any Pokémon with room picks an orb up by walking over it, whichever team it is on; orbs fade after 20 s.
- **Past the cap:** energy gained beyond 50 drops as orbs at your feet for teammates.
- **Scoring:** stand in the ring (radius 150) around the enemy's front structure.
  - It takes 0.5 s plus 2 ticks per energy carried, so a full 50 takes about 2.2 s (half that with the boss's buff).
  - A hit from an enemy Pokémon restarts it, unless the boss's buff protects you. Minion and tower hits do not.
- Each point also deals 40 damage to that structure, so scoring is the main way to push. (Bounty points and the final stretch's doubling do not add damage.)

## Coins and held items

- **Coins** (₽) are earned all match. A KO pays 45 (plus 6 per shutdown point); an assist, 25; a scored point, 6; a minion, 8 (a big one, 16); a wild Pokémon, 8 per ◆ it gives; the boss, 120 to each Pokémon on the team; a fallen structure, 60 to each Pokémon on the other team; and 2 ₽ every second.
- **Catch-up:** a team behind on points or on coins earned gets up to 60% more, and one ahead up to 30% less.
- **Held items:** up to three, bought at your own base or while knocked out (the bag under the pause button, or I). Buying one you hold raises it a tier, up to three, for 200, 400 and 650 ₽. Selling one gives back half of what it cost.
  - Muscle Band, Attack +8/14/20%; Wise Glasses, Sp. Atk +8/14/20%; Power Weight, max HP +6/10/14%; Rocky Helmet, Defense +10/18/26%; Assault Vest, Sp. Def +10/18/26%.
  - Leftovers, 0.3/0.5/0.7% of max HP back each second; Shell Bell, 4/7/10% of damage dealt heals you (half from minions and wild Pokémon, none from towers); Quick Claw, attacks 6/11/16% faster; Float Stone, move speed +5/8/11%; Lucky Egg, experience +10/18/25% (it sells back in full once you reach the top level).
  - Scope Lens, a 10/17/25% chance of a critical hit for 1.5x damage (shown with a "!"); Life Orb, moves deal 10/16/22% more, and each damaging move costs 3% of max HP (never a knockout); Expert Belt, super-effective damage +15/25/35%; Poison Barb, your hits on enemy Pokémon cut the healing they get by 40% for 1.5/2.5/3.5 s (CPU Attackers and Speedsters buy it against a team with a Supporter or a healing move); Razor Claw (since v56), 6/10/14% of the target's Defense and Sp. Def ignored, twice that against a Pokémon holding Rocky Helmet, Assault Vest or Eviolite (not against structures): the answer to a team that stacks defense.
  - Eviolite, Defense and Sp. Def +20/32/45% until the last evolution; Focus Sash, a knockout blow leaves you at 1 HP, once every 120/100/80 s; Covert Cloak, status effects on you last 20/35/50% less.
  - Power Herb, move cooldowns 6/11/16% shorter (not the Ultimate); Soothe Bell, heals and shields you give +10/18/26%; Eject Button, falling below 30% HP gives 1.5/2/2.5 s of speed (every 40 s at most).
  - The shop has tabs: For you, Attack, Defense and Other. For you lists, in sections: your build (your own plan from the Pokémon's page, or else what a CPU of your class would buy) with the next to buy tagged Next; counters to this team (Rocky Helmet or the Assault Vest by how the other team hits, Poison Barb against healers, Covert Cloak against a team heavy on statuses, Razor Claw when at least half of them are Defenders or hold a defense item, Expert Belt when your type hits at least half of them super effectively), each with its reason; more that suit your class; and the rest you hold. The other tabs tag the build's items too. Each held slot says what it gives now ("+14% Sp. Atk").
  - Since v56, a **Buy next** button at the top of the list buys the next item of your build in one tap (the first you don't hold, else the lowest tier you can raise), and the stat items also give their tier in your Pokémon's own numbers: "Attack +8% → +14% · +9 → +15 Attack for Machop".
  - Since v53, an item that can do nothing for your Pokémon (game.js `itemNoUse`) is dimmed, says why ("No use to Abra: it has no move that heals or shields"), sorts last and can't be bought: Muscle Band or Wise Glasses when every damaging move and every stage's basic attack use the other stat, Eviolite on a line that doesn't evolve (or once fully evolved), Soothe Bell without a move that heals or shields, Lucky Egg at the top level. Every one of the 468 lines can use 18 to 21 of the 21 items. A suggested build swaps such an item for the next that suits the class (11 Supporter lines, Blissey's among them, have no heal or shield, so Power Herb takes Soothe Bell's place). Since v56 CPU Pokémon make the same swap.
  - **Held items on a Pokémon's page:** the three the shop will list first (your plan, or the suggested build), each with its range from tier 1 to tier 3, and a list of every held item with what it does, tier 1 → 3. Tapping items there makes your own plan of up to three, kept per line (`build` in the line's save); "Back to the suggested build" clears it.
  - Items count in fights with Pokémon, minions and wild Pokémon. Towers take and deal damage as if there were none.
- **CPU Pokémon** buy at base or while knocked out, by class: their damage item (Muscle Band or Wise Glasses, whichever stat is higher) first, then the rest, one of each, then upgrades in the same order. Defenders take Power Weight, Rocky Helmet (the Assault Vest on the Rift) and Leftovers; Supporters Power Weight, Soothe Bell and Leftovers; Speedsters their damage item, Float Stone and Scope Lens; Attackers their damage item, Scope Lens and Float Stone; All-Rounders their damage item, Power Weight and Shell Bell.
  - **Counter-building (since v56):** on Normal and Hard, a CPU's build answers the other team (game.js `foeRead`, `cpuBuild`), read again at each visit to the shop while it has a free slot: the defense item that suits how most of them hit (a Defender's Assault Vest becomes Rocky Helmet against a team that hits with Attack), Razor Claw for a damage dealer when at least half of them are Defenders or hold a defense item (in place of its last item, or of the one before a Poison Barb), and Covert Cloak in place of Leftovers when at least half of them cause two statuses or more. Normal makes the first of these that applies, Hard all of them, and Hard counts a player doing well (three KOs or more, the most on their team) twice, so the bots answer you. Easy builds the same every match. CPU allies play Normal.
- **Balance:** in 160 CPU matches of 3 v 3 and 10 minutes, a Pokémon earns about 2,500 ₽ (1,400 to 4,600), enough for three items at tier 2. Before catch-up, with towers counting items and stronger healing items, a core fell in 19% of matches against 11% without items. Now it falls in about 16%, and the average points gap matches the game without items.
- **Where to score:** while you carry energy and the ring you can score at is off screen, an arrow on the screen's edge points to it with your ◆. Near it, "SCORE ◆n HERE" floats over the tower. The first time you carry energy, a tip explains it.

## Comebacks

In CPU test matches before these rules, the team that took the first tower won 79–100% of games and the leader at half time 65–91%, depending on team size and length. Following Riot's 2026 rules for LoL and Wild Rift, each lever pays for something a team does, is shown to both teams, and only kicks in for the team that is behind:

- **Shutdowns:** a KO pays 4 ◆, plus 15% of the victim's team's points lead (up to 20) when it leads. The gold +number over an enemy Pokémon's bar shows what it is worth. Nothing extra when its team is behind.
- **Goal bounty:** a team 20 or more points behind has a bounty on the enemy's front tower: its next score there adds 15% of the gap as bonus points (5 to 25). Once claimed, the next bounty comes 40 s later. "BOUNTY +n" floats over the tower.
- **Boss bounty and buff:** a team 20 or more points behind gets 10% of the gap (up to 15) in extra energy each for defeating the boss, and a team behind on levels gets 25% more boss XP per level behind (up to double). Whoever defeats it gets 45 s of scoring that is twice as fast and cannot be interrupted, which lasts through KOs.
- **Breaches end:** a fallen structure's big minions join only the next three waves, then one fewer for good, so one fallen tower doesn't push the lane for the rest of the match. Big minions give the defenders 5 ◆.
- **Respawn:** up to 15% shorter for the team that is behind on points, 15% longer for the team ahead. On the Rift it follows coins earned instead: the full 15% at a 3000-coin lead.
- **Experience:** knocking out a Pokémon two or more levels above you gives 20% more XP per level past the first (up to 80% more), one below you less (down to 40%). A Pokémon more than a level below the enemy team's average gets 10% more XP from everything per level behind beyond the first (up to 20% more).

After them, in the same CPU matches, the half-time leader wins about 70% of the time in every mode (65–84% across runs), close to how often a LoL team that leads at 20 minutes goes on to win, and the final stretch changes the result in up to a quarter of matches. The team taking the first tower still usually wins, since a tower falls to points: it is the team that has scored most.
- A score also gives the scorer XP (10 + 2 per point) and, once unlocked, Ultimate charge (4 + 0.4 per point).

## Lane, minions and towers

- **Waves:** the first wave at 0:12, then one every 25 s.
- **Wave size:** 4 minions (2 melee, 2 ranged). For three waves after an enemy structure falls, 1 big minion for every enemy structure destroyed; after that, one fewer.
  - Blue minions: Poliwag, Wingull, Poliwhirl (big).
  - Red minions: Rattata, Slugma, Raticate (big).
- **Towers** shoot the nearest target, minions first. They switch to an enemy Pokémon that hits one of their team's Pokémon while in range. Tower shots get stronger over the match.
- **Recall:** stand still for 3 seconds to return to base.
- **Back to the fight:** your base heals 0.4% of max HP a tick (full in about 4 s). For 8 s after respawning or recalling you move 50% faster (like League's homeguard), until you hit something or are hit; a Speed badge and a wind trail show it.
- **Respawn:** 4 s + 0.9 s per level, times 0.85 in a 5-minute match, 1 in 10 minutes and 1.15 in 15; up to 15% shorter for the team behind on points (on the Rift, on coins) and longer for the team ahead; 25% longer for Easy CPU opponents. Move cooldowns keep counting down while knocked out.
- **KO credit:** a Pokémon finished off by a tower, minions or the enemy base counts as a KO for the last enemy Pokémon that hit it in the 10 s before, who also gets the energy and XP. Other enemy Pokémon that hit it in those 10 s get assists.

## Wild Pokémon (the jungle)

*(phase 1)*

| Camp | Pokémon | Where | First spawn | Respawn | Reward |
|---|---|---|---|---|---|
| Small (1 per side) | Bunnelby ×2 | blue's in the upper jungle, red's in the lower | 0:30 | 60 s | 55 XP, 3 ◆ each |
| Big (1 per side) | Ludicolo | blue's in the lower jungle, red's in the upper | 0:30 | 60 s | 160 XP, 10 ◆ |
| Boss | Snorlax | top of the river | 2:00 | 2 min | 320 XP and 15 ◆ to the whole team, knocked-out members included; 45 s of fast, unstoppable scoring; bounties for a team behind |
| Legendary (since v47) | Terrakion | Snorlax's den, which Snorlax leaves for good | 55% of the match (5:30 of 10) | 3 min | 380 XP, 20 ◆ and ₽150 to the whole team, with Snorlax's bounties; then it charges the other team's front structure |

- A camp's respawn time starts once all of its Pokémon are defeated. Its countdown is written on the ground where it will come back, and the boss's timer sits under the score.
- Rewards go to the Pokémon that lands the last hit. Allies within 800 get 40% of a camp's XP.
- The boss slams the ground every fourth attack. Wild Pokémon return to their camp and heal if pulled too far.

- **Terrakion** (`LEGEND_SK`, `skLegend`, `stepRam` and `skCalls` in `js/game.js`): a minute's warning comes first, and Snorlax still comes once, two minutes before it, in a short match. It has 6400 health and 380 more a minute. Beaten, it charges down the lane for the team that beat it, straight at the other team's front structure, and takes 30% of that structure's health when it gets there; on the way it is a big minion of that team with 2400 health and 150 more a minute, so towers, minions and Pokémon can stop it. CPU teams go for it together while two or more of them have over 55% of their health.
- **Berry bushes** (`BERRY`, `berries` in `js/game.js`; `berryDefs` in `js/maps.js`), two on each side of Skirmish: the first ripen a minute in. A hurt Pokémon that walks over a ripe one heals 15% of its max HP, and a new berry grows 75 s later. CPUs take one within 380 when below 70% health and no enemy is near it, and on their way back to base.
- **Launch pads** (`PAD`, `pads`, `padFor`; `padDefs`): one in each base. Step on your team's while heading out and you fly to just behind your outer tower in 0.9 s, out of reach on the way; then not again for 3 s. Only its own team can use it. CPUs take it when it saves them at least 500 on a long trip.
- Check (v47, CPU 3 v 3 on Normal, 10 minutes, 8 matches): Terrakion was beaten in all 8, between 5:52 and 6:30, and beaten again near the end in 4. Every charge that had time to arrive hit (1050 on a tower, 1350 on a core). A match saw about 19 berries eaten and 120 pad jumps. Over the 267-match balance run, against 275 on v46, 17% of Skirmish matches ended on a core rather than 5%, and win rates by class moved by 3 points at most.

## Growing during the match

- **Levels 1 to 15.** XP to reach the next level grows by 60 each level: 100, 160, 220 and so on.
- **XP sources:** minions near you, wild Pokémon, enemy Pokémon (110 + 22 × their level, with 60% to helpers, more or less by level gap, see Comebacks), and 1 per second while knocked out.
- **Pace:** all XP is multiplied by 1.3 × (10 ÷ match minutes)^1.05 (2.7 in a 5-minute match, 1.3 in 10, 0.85 in 15), and by 1.2 at the start falling to 0.8 at the end. So the Ultimate (level 9) comes at about 40% of any match and level 15 at about 85% (37–43% and 80–93% in CPU test matches). Past level 15, XP charges the Ultimate instead.
- **Evolution:** at the levels shown on each line's page. They come from the real evolution levels, scaled to the match:
  - second stage: level 3 to 7;
  - third stage: level 8 or 9, so every line is in its final form by the time its Ultimate unlocks at 9;
  - lines that evolve without a level (stones, trade, friendship) get level 5 and 9.
  - When a line can branch (Eevee, Oddish, Poliwag, Slowpoke, Ralts and others), you choose the branch before the match.
  - Every line evolves as far as it really does. Pokémon Arena's data only has Pokémon the Sprite Collab had sprites for, which cut lines like Pansear, Pidove, Rolycoly and Gimmighoul short; the 32 Pokémon it lacks are added from PokéAPI (types, stats and four moves picked from what they really learn), giving 995 Pokémon, 436 lines to pick and 329 that evolve. An evolution with no sprites of its own (Simisear, Carkol, Coalossal and 12 more) is drawn as its previous stage, 1.2 times bigger per stage, and Pyroar, Falinks and a few others use a form's sprites.
- **Evolving heals** 30% of max HP on top of what the new form adds (v118, game.js `EVO_HEAL`), not while knocked out; the number shows over the Pokémon.
- **Single-stage Pokémon** start at 85% strength and reach full strength by level 9.
- **Stats** come from the Pokémon's real base stats, scaled so lines of different total strength stay playable (a weak line gets up to +80%, a very strong one down to −20%), and grow 7.5% per level.

## Moves (the kit)

Each Pokémon has a basic attack, two moves and an Ultimate.

Wherever a move is shown (the pick screen, a Pokémon's page, the upgrade choice), one line says what it does: type and shape, power and whether it uses Attack or Sp. Atk, cooldown, reach, its chance to cause a status, and how much it heals.

| Level | Unlock |
|---|---|
| 1 | Move 1 |
| 2 | Move 2 |
| 5 | Upgrade move 1: choose 1 of 2 stronger moves |
| 7 | Upgrade move 2: choose 1 of 2 |
| 9 | Ultimate |
| 11 | Move 1 + (20% more power, 15% shorter cooldown) |
| 13 | Move 2 + |

- The kit is built from the evolution line's real move pool, sorted by power.
  - You start with the weakest attack of the line's own types (if one has power 90 or less, so Pichu starts with an Electric move rather than a Normal one) and the weakest other move.
  - Evolutions that only a regional form makes (Galarian Meowth into Perrserker, Paldean Wooper into Clodsire, Galarian Farfetch'd into Sirfetch'd and seven more) are cut: the game has the normal forms, so those lines stop before them, and the regional Pokémon are lines of their own.
  - The upgrade choices are the four strongest, paired so each pair has one strong and one stronger option.
- The **Ultimate** is the line's strongest damaging move of its own types, its first type counting a fifth more (so Gengar's is Shadow Ball, not a Poison move), turned into a big area attack (barrage, eruption, beam, blast, spray, charge, combo, fly, leap, burrow). Only a line with no damaging move of its own types takes another.
  - A Supporter line that learns a healing move (17 of the 35 Supporter lines, for example Seel and Illumise) gets a team heal instead: it heals nearby allies 20% of max HP, shields them 10%, speeds them up, and hits enemies close by.
  - The blast is a big, fast shot (radius 34) that splashes 80% of its damage on enemies near the one it hits.
  - It charges from damage dealt and needs a full gauge.
- A move upgrade picked after level 11 or 13 keeps its +.
- A move interrupted by sleep or freeze during its wind-up is refunded: its cooldown (or the Ultimate's gauge) comes back.
- Every move has a shape: strike, combo, charge, shot, volley, beam, spray, blast, fly, leap, burrow, status, heal, shield, speed up or power up, and since v46 hook, wall or blink.
  - **Hook** (Vine Whip, Whirlpool, Dragon Tail, Smack Down, Leaf Tornado): a shot that pulls the first enemy it hits to just in front of you over 1/6 s, unable to act on the way (bosses aren't moved).
  - **Wall** (Rock Tomb, Rock Slide, Ancient Power): five rocks in a line across where it's aimed, for 3 s. Enemies (and wild Pokémon) can't walk through them and their moves stop at them; allies walk through. It hits enemies under the line.
  - **Blink** (Shadow Sneak, Feint Attack, Feint, Teleport): you're at the spot at once; with power, it hits up to three enemies there.
  - These kinds are given by the move's name. A Pokémon's class and its Ultimate still come from the data's own kind, so no line changed class.
  - CPUs use a blink to get away, as they do leaps, and drop a wall between themselves and whoever chases them.
  - On a phone, tapping a move's button casts it at the nearest enemy when the finger lifts. Dragging off the button aims it instead, as in Wild Rift: an arrow, cone or circle on the map shows where it will go, and lifting the finger casts it there. For leaps, flying, burrowing and moves that land on a spot, how far you drag is how far it goes, up to its reach, so a leap can also be used to get away. Dragging back onto the button cancels it.
  - On a computer, the mouse aims, and leaps and moves that land on a spot go to where it points.
- **What your attack hits** (as in Wild Rift, whose fixes were mostly about attacks going to the wrong target):
  - ATTACK goes for the nearest enemy Pokémon in reach, then the nearest anything. A setting makes it go for the weakest Pokémon in reach instead.
  - The Poké Ball button (Z) goes for the minion or wild Pokémon your hit would finish, else the weakest one near you, and walks you to it.
  - The tower button (X) goes for the enemy's front tower and walks you into reach.
  - On a computer, clicking an enemy locks your attacks onto it, and holding C attacks only Pokémon.
- **Damage:** power × 0.7 × attack ÷ defense × same-type bonus (1.2) × type effectiveness^0.6. Effectiveness is softened, and an immunity becomes ×0.5 instead of 0.
- **Status:** paralysis, sleep, freeze, burn and poison, all short.
  - Since v45 a Pokémon can carry several at once, each on its own timer (burned, poisoned and paralysed together), but only one stun: sleep and freeze don't stack, and for 2 s after one ends no new one takes. A second dose renews a status's timer.
  - Paralysis slows to 60%; burn and poison take 0.75% and 1% of max HP twice a second (never a knockout); a burned Pokémon's physical hits do 20% less; a poisoned one gets 40% less from every heal (moves, items, drain, Leftovers and Shell Bell; not its base).
  - Defenders shake off sleep, freeze and paralysis 30% sooner. An Ultimate's wind-up can't be stopped by sleep or freeze.
  - A healing move or a team-heal Ultimate cleanses the allies it heals. Full Heal clears everything, healing cuts included.
  - Each status shows as a chip over the Pokémon's health bar, side by side, and by name (with its seconds left) above your own buttons.
  - v46 adds **slowed** (SLW): 30% off move speed, 1.5 s, from Ice and Ground boosted attacks. Like paralysis it is shortened by tenacity.
- **Boosted attacks** (every third basic attack, 1.7 times as strong) carry an effect of the attacker's first type (since v46): Normal 10% more damage; Fighting and Dragon 15% more; Flying 1 s of speed; Poison 2 s of poison; Ground and Ice slow 1.5 s; Rock 30% more to towers; Bug 30% more to minions and wild Pokémon; Ghost cuts healing 2 s; Steel shields you for 6% of max HP for 2 s; Fire burns 1.5 s; Water knocks back; Grass heals you 30% of the damage; Electric paralyses 1 s; Psychic adds 0.5 s to the target's cooldowns; Dark 25% more to a target below 40% HP; Fairy weakens the target's hits by 15% for 2 s. A Pokémon's page says which.
- **Cutting shots** (v118, game.js `CUT`, `cutShots`, `parry`): a melee Pokémon (basic reach 100 or less) cuts enemy Pokémon's shots out of the air, up to 3 a swing, nearest first, within its reach plus the shot's radius and 1.1 radians either side of the way it swings. A basic attack cuts moves' shots (shot, volley, status, hook); a strike, a combo's swings, a flurry's and a charge's every tick cut basic attacks' shots too. A melee basic attack with nothing in reach swings at a cuttable shot coming at it (a parry: the player holding ATTACK, and CPUs). Never an Ultimate, a beam, or a tower's, minion's or wild Pokémon's shot. A cut shot is gone with a `cut` event and no impact; main.js draws a stroke across it in its type's colour, sparks and a ring of steel, and "Cut!" when it was yours. In CPU matches about 30 shots are cut a match on Skirmish and the Rift.
- **Abilities** (since v46): every Pokémon has one, shown on its page. It is the first of its real abilities (normal ones before hidden, from PokéAPI, in `js/abilities.js`) that the game knows; 816 of 995 Pokémon have one of their own. The rest take their first type's (Normal Hustle, Fighting Guts, Flying Keen Eye, Poison Poison Point, Ground Sand Veil, Rock Sturdy, Bug Swarm, Ghost Infiltrator, Steel and Psychic Inner Focus, Fire Blaze, Water Torrent, Grass Overgrow, Electric Static, Ice Ice Body, Dragon Rough Skin, Dark Moxie, Fairy Shed Skin). Evolving brings the new form's ability. The game knows 61 abilities, and 30 more work like one of them (Super Luck as Keen Eye, Natural Cure as Shed Skin...):
  - Overgrow, Blaze, Torrent, Swarm: moves of that type do 30% more below a third of your HP.
  - Keen Eye, Super Luck: 10% chance of a critical hit (1.5x); Sniper: 5%, and yours do 2x. Shell Armor, Battle Armor: no critical hits on you.
  - Sturdy: from above 80% HP, a knockout blow leaves you at 1 HP, once a minute.
  - Swift Swim, Chlorophyll, Sand Rush: 6% faster, 20% in their weather; Speed Boost 10%; Quick Feet 25% with a status; Run Away 15% below 40% HP.
  - Levitate, Flash Fire, Water Absorb, Volt Absorb, Sap Sipper (and look-alikes): half damage from that type. Thick Fat: 40% less from Fire and Ice.
  - Intimidate: enemy Pokémon within 300 deal 10% less physical damage.
  - Inner Focus, Own Tempo, Clear Body and more: sleep, freeze, paralysis and slows 25% shorter. Insomnia, Limber, Water Veil, Immunity, Magma Armor (and look-alikes): immune to one status. Shed Skin, Natural Cure, Hydration: statuses wear off twice as fast.
  - Static, Flame Body, Poison Point, Cute Charm: 30% chance to paralyse, burn, poison or slow a Pokémon that hits you up close; Effect Spore 25%, one of three; Poison Touch: your hits up close may poison (25%).
  - Guts: 30% more damage with a status, and a burn doesn't weaken you. Hustle +10% and Huge Power, Pure Power +30% physical damage.
  - Sand Veil, Snow Cloak: dodge 10% of basic attacks. Shield Dust: moves' added effects don't affect you. Serene Grace, Compound Eyes: your moves' added effects 2x and 1.5x as likely. Sheer Force: moves with an added effect do 25% more, without it.
  - Ice Body, Rain Dish: 0.4% of max HP a second; Regenerator: 1% a second after 4 s unhit. Moxie, Beast Boost: a KO powers you up for 4 s. Defiant, Competitive: a status powers you up for 3 s. Unburden: your battle item gives you 4 s of speed.
  - Infiltrator: your hits go through shields. Magic Guard: no damage from burns, poison, the red buff or the Life Orb.
  - Strong Jaw, Iron Fist, Sharpness, Mega Launcher: biting, punching, slicing and pulse moves do 25–30% more; Technician: moves of power 60 or less 40% more; Tough Claws: moves up close 20% more; Skill Link: multi-hit moves 30% more; Reckless: charges 20% more.
  - Rough Skin, Iron Barbs: a Pokémon that hits you up close takes 12% of the damage back (never a knockout). Multiscale, Shadow Shield: 30% less damage above 90% HP. Filter, Solid Rock, Prism Armor: super-effective hits do 25% less. Adaptability: own-type moves do 40% more instead of 20%.

## Classes

A line's class comes from its final form's stats and moves:

| Class | Strength |
|---|---|
| Attacker | Long-range damage, fragile up close |
| Defender | Very sturdy, holds the line |
| Speedster | Fast, hits hard, and hunts weakened foes |
| All-Rounder | Strong up close and hard to put down |
| Supporter | Keeps the team alive: its hits on enemy Pokémon heal the most-hurt ally near it |

A Supporter knows a move that heals, shields or speeds up (and is not a hard hitter that just happens to be bulky, like Snorlax, which is a Defender), or is built like Blissey: all HP and Sp. Def, little attack. Until v44 any line with a status move and a good Sp. Def was one: 101 lines, most of which could not heal. Now 35 are, and every one has **Aid**: its hit on an enemy Pokémon heals the most-hurt ally within 340 (not itself) by 2.5% of that ally's max HP (2.75% with the class's heal bonus), at most once a second.

Classes change HP, defense, speed, basic-attack range and healing:

| Class | HP | Defenses | Speed | Basic range | Heals and shields |
|---|---|---|---|---|---|
| Attacker | ×0.88 | ×0.9 | ×1 | 250 | ×1 |
| Defender | ×1.18 | ×1.12 | ×0.94 | melee | ×1 |
| Speedster | ×1.08 | ×1.02 | ×1.12 | melee | ×1 |
| All-Rounder | ×1.1 | ×1.06 | ×1.02 | melee | ×1 |
| Supporter | ×1 | ×1.04 | ×1 | 230 | ×1.1 |

In v35's CPU test matches Defenders won 60% of Skirmish matches and Speedsters 33% (75% and 30% of level-9 duels), so v36 took Defenders down and Speedsters up (they were ×1.3/×1.22 and ×0.95/×0.94), and cut the Supporter's healing from ×1.35. In 272 Skirmish and 39 Rift CPU matches after it, every class wins 43–57% on Skirmish and 44–53% on the Rift. Speedsters are still the lowest and the team heal Ultimate the highest (69%): the next balance pass starts there.

v44's stricter Supporter rule left 35 Supporters, sturdier ones with healing moves, which won 58% of Skirmish matches and 65–67% of duels, so their HP, defenses and healing came down (from ×1.02, ×1.06 and ×1.2). In 186 Skirmish CPU matches after that, every class wins 44–57%; in 38 Rift matches just before it, 36–57% (fewer matches, so less certain). Speedsters are still the lowest.

With v45's statuses (several at once, burn and poison weakening hits and heals, healing moves cleansing), in 268 Skirmish matches every class wins 47–55%; in 76 Rift matches, 39–62%, Speedsters lowest and Supporters highest.

With v46's abilities, boosted-attack effects, hooks, walls and blinks, against v45 on the same seeds: in 275 Skirmish matches every class wins 46–58% (Supporters 53% to 58%, the most any class moved); in 41 Rift matches, 39–63%; 1 v 1 duels by class moved 4 points at most. Matches last as long as before (5.9 minutes on Skirmish, 11.9 on the Rift), and 80% of Rift matches end at a nexus (73% before). No numbers were changed for it.

A basic attack, melee or ranged, uses whichever of Attack and Sp. Atk is higher, against the matching defense. (Ranged ones used Sp. Atk until v36, which left 84 physical ranged lines weak.)

## CPU Pokémon

Every Pokémon no player controls is played by the same code (game.js `aiInput`), on every map and in every mode. It decides a few times a second (how often is its difficulty's) and otherwise keeps doing what it last decided. Everything below holds on Easy, Normal and Hard alike unless it says otherwise; the table under "Difficulty" lists what differs. Most of it dates from v57 to v62, when the CPUs were gone over rule by rule against measurements (`node tools/sim.js --metrics`); "What was measured" at the end has the numbers, including what was tried and taken out again.

Wherever a rule below speaks of a Pokémon's health, it means the health left once a burn or poison on it has run its course.

### In the lane

- **Farming.** A CPU farms behind its wave and takes jungle camps when the lane is quiet, for about 7 s at a time before checking the lane again, and pushes towers while its minions tank.
- **Scoring (Skirmish).** It picks up energy orbs it can reach first, and scores when it carries enough energy: less the lower its health, in the final stretch and with the boss's buff, and even at a guarded goal when it has more teammates there than the goal has guards. With a bounty on the enemy goal (its team 20 or more points behind) it scores with 40% less than it would otherwise wait for (v60). It finishes a score that nobody can stop rather than walk away, and doesn't start a move while scoring, which would cancel it.
- **Dodging.** It steps out of the way of a move winding up at it, or out of a barrage or eruption about to land (Normal 30% of the time, Hard 70%, Easy never), but not into an enemy tower's reach, a wall or off the map: then it takes the other side.
- **The way there.** Its path goes round the reach of enemy towers and the enemy nexus when the way round is not much longer, and a straight line through one is not taken (`route` with `shy`; minions and wild Pokémon walk as before). Of all the v57 changes this cut knock-outs under enemy towers the most: before, a retreat or a walk to a camp often led straight under one.

### Going home

- **When.** Below 28% health, or sooner the more energy it carries (42% with a full load); below 45% with two or more enemies in sight; below 60% with an enemy tower aiming at it; below half beside an enemy two levels above it, or against a side 1.4 times as strong and close; and after losing 30% of its health in two seconds while below 70% with an enemy near. Below half it thinks again every time it is hit. It comes back at 95%.
- **How.** It walks home, or recalls once no enemy is within 650 and it hasn't been hit for a second and a half. On the way it leaps, dashes or burrows homeward (along its path around the thickets), shields or speeds up, and keeps shooting back at whoever chases, though not with a move that would carry it to them. It takes a berry or an orb only if no enemy is nearer to it and no enemy tower covers it. It turns on a chaser only when that one is alone (no other enemy in sight within 900), clearly weaker and not under its tower.

### Fights (game.js `aiInput0`, `fight`, `fightPow`)

- **Fight or not, by everyone there.** A CPU adds up its own side within 600 (itself, plus three quarters of each teammate that isn't retreating) and every enemy it can see within 600. A Pokémon counts its health and shield, 10% more per level and 3% more per item tier, a fifth more with its Ultimate ready and 15% less with every move on cooldown (`fightPow`). Standing in its own tower's reach counts 40% more. It fights when its side, times its difficulty's and its team's nerve, is at least about 85% of theirs. (Until v57 it compared its own health with its target's alone, times a head count.)
- **Outnumbered.** With the enemies there more than twice as strong, it gives ground to just behind its own nearest tower and shoots from there; with two or more of them close it runs home. It leaves a jungle camp or a split push for this. An enemy that dives it under its own tower is fought there.
- **Weaker.** Next to one enemy that is a good deal healthier or stronger, it backs off along the lane, hitting back.
- **Enemy towers.** A hit on an enemy Pokémon from inside a tower's reach turns the tower on the hitter, so a CPU fights there only to finish an enemy already below 15% that the tower caught it with, or to dive: the enemy below a quarter, itself above half, the tower not yet aiming at it, and its own minions in the tower's reach. Once a tower aims at it, it walks out (unless the enemy is nearly out, it carries the boss's buff, or it has energy to score). It doesn't chase into a tower's reach or the enemy base, and a swing meant for a minion or the tower never lands on a Pokémon by accident.
- **Whom to hit.** The nearest and lowest on health, one it can finish with two basic attacks and its ready moves first, Supporters, Attackers and Speedsters before Defenders, an enemy under its tower last, and the one it is already fighting kept unless another is clearly better.
- **Kiting.** A ranged Pokémon against one with a shorter reach stays at the end of its own, stepping away between shots (towards home if a wall, the map's edge or an enemy tower is behind it). While it gives ground it keeps its dash, leap, burrow and blink for getting away.
- **Aim.** A move is aimed where a walking enemy will be when it lands (its wind-up plus the shot's flight). The difficulty's aim error still applies, so Easy still misses. A target that goes into tall grass or the fog is no longer homed on.

### Moves and Ultimates (game.js `fightMoves`, `ultNow`, `supportCast`, `finisher`)

- **What a hit would do.** A CPU reckons a move's damage as the game does, without the random spread (`estDmg`, `mvEst`): attack against defense, same-type bonus, type match-up, burn, items and the Rift's buffs. A flurry, a beam, a volley and an Ultimate's falling or erupting patches count for the hits that usually land.
- **Which move.** Each ready move is weighed by what it is for and the best is used (until v58 they went by slot): a knock-out first; a heal below 70% or to shake off a status; a shield when something can hit it (an enemy Pokémon within its reach, the wild Pokémon it fights, a tower aiming at it); a status move on an enemy that can take the status and doesn't have it; a power-up when its hits are about to land; a speed-up to close in or get away; otherwise the damaging move that does the most. While it backs away it uses nothing that would carry it to the enemy or pull the enemy to it.
- **A damaging Ultimate** (it recharges in a minute or so) is used on an enemy Pokémon in reach when it would knock it out, when it would catch two or more (one that falls on a spot is aimed between them), when the enemy is below 70% and it takes a fifth of what is left, or, in a fight the CPU has taken up, when it takes 30% of what a healthier enemy has left. While it backs away it keeps it, unless it is about to go down anyway (below a quarter). A boss in reach gets it. Never minions or small camps, an enemy in the air, under ground or out of sight, nor one whose shield would soak it all. The difficulty's hesitation applies (Easy takes 40% of its chances, Normal 75%, Hard all).
- **The team-heal Ultimate** goes only when two or more of the team are below half within its reach (the caster included), or to save the caster below 30% with an enemy near. Until v58 it was also used whenever the enemy being fought was below 60%, which wasted most of them.
- **A finishing shot.** An enemy in reach that it isn't fighting (it is the weaker side, or the enemy stands under its tower) still gets a move or Ultimate that would knock it out, from where the CPU stands, never from inside an enemy tower's reach.
- **Supporters** heal a teammate below 60% close by, the one that will be lowest, and also use the heal to wake or free a teammate that is asleep, frozen or paralysed with an enemy near (a heal cleanses). Aid, the Supporter passive, goes to the teammate that will be lowest, for players' Supporters too.

### Battle items and upgrades (game.js `cpuBi`, `cpuItem`, `moveWorth`)

- **Which battle item.** A CPU carries its class's, with two exceptions decided when the match starts: against a team that deals in statuses (half of it or more, and at least two where there are that many, each knowing two or more status moves), one that would carry a Potion carries a Full Heal; and a melee All-Rounder with no dash, leap, burrow or blink to close in with carries an X Speed. Until v59 no CPU carried either item. On Easy they leave their battle item alone.
- **When it is used.** A Potion below 45% while it is being hit or an enemy is close, but not within two seconds' walk of its own base, which heals (unless it is being hit below a fifth). An X Defense when hurt in a fight, and also before the hit: an enemy tower aiming at it below 80%, an enemy's Ultimate winding up at it, or a move winding up at it below 60%. An X Attack at the start of a fight it has taken up with a move ready. An X Speed to get away below half, or to catch an enemy below 30%. A Full Heal when asleep, frozen or paralysed with an enemy near, or for two statuses at once. The Air Balloon to get away below 40% with an enemy on it, or onto an enemy it can finish there, and only to where no enemy tower reaches.
- **Upgrades.** A damaging option is worth its power, a fifth more for one of the Pokémon's own types, scaled by the attack stat it uses against the Pokémon's better one, so a physical attacker doesn't take a special move for its power alone. A move that does no damage is worth what its class makes of it (a heal most to a Supporter, a shield to a Defender, a power-up to an Attacker, and so on; until v59 they counted for nothing, so a CPU Supporter never took a heal), and half that when its other move does no damage either. One time in five it takes either, for variety.
- **The shop.** In its base or knocked out, a CPU fills its three slots with its build's items in order, then raises whichever is at the lowest tier, as soon as it has the coins for the next step. On the Rift it also goes home for it (see "Trips to the shop" below).

### Teams on the Rift (game.js `teamCalls`, `bestPlan`, `splitter`, `assignRoles`, `draftPicks`)

**Drafts and roles.** A CPU team is drafted one Pokémon per role: for each role a line that has a branch whose class suits it best (Supporter to support, Speedster to the jungle, Defender or All-Rounder to top, Attackers to mid and bottom), then one of that line's fitting branches. Until v62 every branch was an entry of its own, so Eevee, five of whose eight branches are Attackers, was drafted for mid or bottom five times as often as any line with one (3.6% of drafts against 0.8%). In the match the CPUs take the open roles the way that suits their classes best overall; of two ways that suit them equally, the one that leaves fewer Pokémon in a role their class doesn't suit at all (v62: two Attackers, two Speedsters and a Defender used to send a Speedster to support and the Defender top, where the Defender as support and that Speedster on top is as good and misplaces nobody; about 2% of possible teams change). Brawl's reroll gives a Pokémon of another class than the one rerolled (v62). The draft lives in game.js (`draftPicks`, given the caller's random number, since a draft happens before the match's seed exists), so that tests can check it.

**Team personalities (since v54).** Each team's CPU Pokémon play one of four personalities, drawn from the match's seed and named on the VS screen and the scoreboard (game.js `PERS`):

| Personality | How it plays |
|---|---|
| Aggressive | Its Pokémon take fights more readily (×1.15), its jungler ganks from further and on healthier laners, and it pushes as a team as soon as it is one Pokémon up, from minute 4. Bosses count for a little less. |
| Patient | Sends two teammates to a tower under attack, pushes only two Pokémon up and from minute 9, and saves its strength for the late bosses (weighted 0.7 in the first 40% of the match, 1.3 after 60%). From 60% of the match it pushes harder (×1.2), one Pokémon up or 8% stronger per Pokémon. |
| Split-pushing | From minute 4 its top or bottom laner keeps pushing its side lane (the one whose enemy structures are further gone) while the others take bosses and hold their lanes; when the team pushes together, it comes too (since v55). |
| Objective-hungry | Takes bosses early (×1.3, and ×1.15 in the first 40%), with one healthy Pokémon fewer than usual, pushes for 25 s after any boss it takes, and likes trades most (×1.25). |

**How a team picks a plan** (`bestPlan`, twice a second when it has none): every boss that is up and that it can take (enough healthy Pokémon, the den not guarded by more than it can handle) and, when it has a reason to push, every lane, gets a score. A boss is worth Rayquaza 1.25, Snorlax 0.9, the dragon 0.8, less the further away and the more guarded it is, more with a levels lead. A push is worth 1.15 with Snorlax's or Rayquaza's buff, 1 in the final push, 0.85 just after a boss (Objective-hungry) and 0.75 when enough Pokémon up, more on a lane whose enemy structures are further gone. Then the personality's weights apply, plus a little noise on Normal and Hard (±0.08, none on Easy), and the best plan scoring 0.4 or more wins. The noise and personality come from the match's seed through a hash, not the game's random numbers, so a seed still replays exactly. Pings from the player still override the plan.

**Calls.** The v55 ones are for Normal and Hard only (Easy keeps it simple); the v60 ones are for all three.
- **Trades (v55):** when a team sees the other team at a boss in more numbers than it could take on, it takes something else: another boss that is up (worth 0.15 more while they're busy) or a push (0.9) on the lane furthest from that boss, for 30 s.
- **Power spikes (v55):** a team not outnumbered and stronger per Pokémon standing (levels, item tiers, its own Ultimates ready, half of the other team's unlocked ones, dragon stacks) by its personality's margin (Aggressive 10%, Patient 20% then 8% late, the others 15%) groups and pushes (0.7). Being enough Pokémon up counts those knocked out, not only those in sight.
- **2 v 1s (v55):** a laner whose lane is empty (its opponents knocked out or at their base) goes to help a teammate fighting an enemy laner nearby that isn't under its tower (Aggressive from 3,000 away, Patient 2,000, the others 2,500). It keeps the enemy it set out for for 12 s, as the jungler's gank does (v60: it was chosen afresh every half second, so a laner could turn back and forth between two fights).
- **Playing safe when behind (v55):** 1.5 levels down on average, three structures down or ten KOs down, a team takes fights no more readily than usual, pushes only two up, defends with two, ganks only laners below 55% and likes trades 20% more. The scoreboard says so.
- **Out of sight (v60).** With the fog on, a team keeps when it last saw each enemy Pokémon. Three or more of those standing unseen for 10 s count as missing: then no boss is started, the split-pusher comes back, and a Pokémon alone on no call keeps to its own half (its lane up to 100 short of the middle, and only the camps on its own side).
- **A lost fight (v60).** With two or more of its Pokémon down (by those standing, seen or not), a team's push, boss or gathering is dropped and thought over: it goes on only if the team would choose it now, as it would a push with a boss's buff or in the final push, or a boss it still has the Pokémon for. Until v60 only enemies in sight could end a push.
- **A den they hold (v60).** A team at a boss still above 40%, with two or more enemies in sight at the den and more of them than of its own within reach, leaves it, and doesn't go back for 20 s.
- **Defending while pushing (v60).** The nearest healthy Pokémon leaves a team push for an inner tower, an inhibitor or the nexus under attack, unless the push is as deep on the other side. An outer tower is still not worth leaving a push for. The nexus was not defended by a call before.
- **The split-pusher (v60)** also comes back with two enemies in sight within 1,100 of it.
- **Rayquaza (v60).** In the 20 s before it lands, a team with three or more healthy and nothing better to do (no plan, or a push without a buff) gathers 240 short of its den, on its own side: the four nearest healthy Pokémon come and one holds a lane.
- **Supports (v60)** beside a teammate that isn't a support or jungler (within 600) hit the healthiest enemy minion and hold their attack when it would be the last hit, so the coins go to the laner (experience is shared either way). Alone, they farm as before.
- **Trips to the shop (v60).** On no call, with no enemy in sight, not hit for 3 s, and holding the coins for its next item (400 at least, so not for one first tier), a CPU recalls, and stays in its base until the coins are spent. Not in the last 45 s. Before, a CPU shopped only when it was knocked out or came home hurt.

### King of the hill, Duel and Survival (game.js `HILLCPU`, `hillCalls`)

- **King of the hill (v61).** Every living CPU is called to the ring (only those above 45% health before, so one hurt on the ring wandered off it). Within 420 of the ring's middle a CPU goes home only below 28% of its health: the other reasons under "Going home" don't count there, because the walk home and back takes 20 s or more and a Pokémon on the ring stops the other team scoring. A fight it takes by the ring it fights from the ring, without chasing off it, and an enemy standing on the ring comes before one that isn't. Whether it takes a fight is decided as anywhere else.
- **Duel (v61).** A CPU goes straight for the other Pokémon and fights it out. It no longer walks home to heal on its own: the base heals a quarter of a Pokémon's health a second, so a CPU below 28% used to leave, come back full and start over. It goes home only while the other Pokémon is at its own base healing, and then waits on its own spot rather than follow it in.
- **The Stadium (v118).** A ranged CPU backing off from a foe there takes the way with the most room, along the wall and round the field (game.js `KITE`), not straight back to its yard, where it got cornered; and on any map, a CPU whose spot to back off to is inside a wall goes home instead (it used to press against the stands). A melee CPU with nothing in reach swings at a shot coming at it (a parry; see Cutting shots).
- **Survival.** The CPUs go for the nearest of the horde within 950, and otherwise wait in front of their front tower. The player's teammates play on Normal whatever the difficulty, which sets the hordes' strength there.

### Difficulty (game.js `DIFF`)

Difficulty applies to every CPU Pokémon in the match: the enemy team and, since v57, your CPU teammates too (they always played on Normal before). So on Easy your teammates also think slowly, hit softer and leave their battle items alone, and on Hard they are as sharp as the other side. Survival is the exception: there the difficulty sets the hordes' strength and your teammates stay on Normal.

| | Easy | Normal | Hard |
|---|---|---|---|
| Decides every | 22 to 27 ticks (about 0.4 s) | 12 to 17 (0.25 s) | 5 to 10 (0.1 s) |
| Aim error | up to 0.35 rad | 0.15 | 0.03 |
| Nerve for a fight (× its side's strength) | 0.75 | 1 | 1.15 |
| Scores (Skirmish) at | 30 ◆ | 20 ◆ | 14 ◆ |
| Uses a ready Ultimate when the rule says so | 40% of its chances | 75% | always |
| Dodges a move winding up at it | never | 30% | 70% |
| Damage dealt | 15% less | full | full |
| Comes back after a knock-out | 25% slower | as usual | as usual |
| Battle item | not used | used | used |
| Items that answer the other team (`cpuBuild`) | none | one | two |
| Team play on the Rift | the plan, without noise; no trades, power spikes or 2 v 1s | everything | everything |
| Survival's hordes (`wave`) | 20% weaker | as set | 25% stronger |
| Rubber band on the Rift (`band`, v69), at a two-level lead | ahead: decides about 2.6 times as seldom, aims 3.6 times as wide, never dodges; behind: no change | ahead: the same; behind: as Hard | ahead: the same; behind: no change (it is Hard) |

The engine reads these as fields of the table (Easy's team play is its `simple` field, the hordes' strength `wave`), never by asking which table it is, so that a match can give one team a tuned copy: `newMatch({ tune: [blue's values, red's values] })` replaces values of that team's table for its CPUs, and is kept in `S.tune` (absent in an ordinary match, which is unchanged: the golden master and digests of every mode were identical before and after, v66). `tools/ab.js` uses it to compare two settings, and new rules come with a 0/1 field of the table, so each can be switched on for one team. Each think also records which rule decided it in `u.ai.why` (`fight`, `back`, `outnumbered`, `gank`, `lane` and so on), which only tools read. The harness checks out: Normal thinking one tick slower (`normal:think=13`) against Normal scored 47.9%, 95% interval 42.6% to 53.1% over 140 pairs, so a change too small to matter reads as no difference; and the same arguments give the same matches whatever the number of workers.

**Lone knock-outs on the Rift (v67, on since v68).** Two rules (`padSafe` and `callSafe` in the difficulty table, on at all three difficulties since v68): a CPU does not take a launch pad to a landing spot where the enemies in sight within 700 are two or more and more than its side there; and a jungler does not gank, nor a laner make a 2 v 1, where the target has more enemies in sight around it than the ganker brings, and a CPU on a boss call with nobody at the den or beside it neither walks into such a den nor far ahead of the nearest teammate on the call (it goes to meet it). Against plain Normal over 140 side-swapped pairs: 49.3% of matches won (44.2% to 54.4%), structures taken 4.0 against 4.1; launch-pad jumps into more enemies than its side 0.72 a match against 2.41, and knock-outs within 8 s of such a landing 0.28 against 0.82; lone knock-outs sent by a team call 1.8% against 3.6% of lone knock-outs. The share of knock-outs that are lone did not move (21.6% against 20.2%), so the research report's stop rule for this weak spot applies, and the win-rate guard it set (the interval's lower end at 45% or more) was missed by 0.8 points. The owner switched both on in v68: they take out plays a player would see as plainly careless, at no measured cost in matches won.

In CPU matches (3 v 3 on Skirmish, 10 minutes, each line-up played from both sides, v62): Normal beats Easy 90% of the time (216 of 240), Hard beats Normal 58% (46 of 80) and Hard beats Easy 93% (223 of 240). Measured again at v65 with `tools/ab.js` (each line-up and seed played twice, the difficulties swapping sides): Hard beats Normal 60.6%, 95% interval 54.4% to 66.8% (80 pairs, stopped early once clear of 50%). Before v57 the figures were about 80%, 60% and 85%: the new rules reward a CPU that decides more often and aims better, so Easy fell further behind. `DIFF` was left as it was, since none of the three moved by more than ten points. Hard's dodging matters more against a player, whose moves it sees wind up, than in these CPU-only matches.

### What was measured (v56 to v62)

`node tools/sim.js --metrics` plays CPU-only matches and counts what the CPUs did. The table sets the game before the rework (v56) beside the game after it (v62), on Normal unless marked: the same 12 Skirmish matches, and on the Rift 6 matches at v56 and those 6 line-ups plus 4 more at v62.

| | Skirmish | The Rift | The Rift, Hard |
|---|---|---|---|
| Knock-outs a match | 24.6 → 16.9 | 54.2 → 18.1 | 46.0 → 24.7 |
| of them under an enemy tower | 13% → 7% | 32% → 6% | 26% → 7% |
| alone against two or more | 15% → 11% | 25% → 18% | 29% → 21% |
| outnumbered by two or more | 6% → 4% | 16% → 16% | 14% → 18% |
| An unlocked Ultimate ready and unused, of the time alive | 19% → 18% | 35% → 34% | 29% → 31% |
| Team heals with fewer than two hurt teammates and the caster not in danger | 6 of 10 → 0 of 6 | 3 of 5 → 0 of 0 | 4 of 4 → 0 of 2 |
| Coins held while standing | 215 → 220 | 302 → 243 | 295 → 260 |
| Coins unspent at the end | 378 → 361 | 503 → 485 | 554 → 462 |
| Knock-outs that went to the side with more of them | 65% → 66% | 58% → 78% | 59% → 77% |
| Levels between the teams at the end | 1.5 → 1.2 | 0.5 → 2.1 | 1.1 → 2.1 |

King of the hill (6 matches at v56, 12 at v62): on the ring 48% → 51% of the time, retreating 37% → 28%. Duel (12 and 24): retreating 37% → 4%, in its own base 9% → 2%; duels take 1.0 minute instead of 2.7 and 1 in 200 runs out the clock instead of 30.

What the numbers say:

- **Knock-outs under enemy towers** fell the most, and with them knock-outs altogether. That was the aim of the v57 fight rules and the paths that go round towers.
- **Caught alone** fell on Skirmish and by a quarter on the Rift, but not to the 15% aimed for there. About half of those knocked out alone on the Rift are already on their way home when it happens; the v60 team rules (enemies out of sight, lost fights) hardly moved it (19% before them, 18% after, in 30 matches).
- **A ready Ultimate goes unused as often as before.** The v58 rule uses it where it does something (a knock-out, two or more caught, a real share of what is left) instead of on any hurt enemy, so it is no longer wasted, but it is not used sooner either. Most of the time one is ready, no enemy Pokémon is within 600 (58% of that time on Skirmish, 78% on the Rift), and it is never used on minions or small camps, by design.
- **Coins left at the end** stay high on the Rift because a match ends in the middle of a push, when nobody goes home. What a CPU there holds while standing did fall, from about 300 coins to about 250, with the v60 trips to the shop. Item tiers at the end fell on the Rift (7.2 → 5.5 of 9) because there are a third as many knock-outs to earn coins from.
- **Matches are more one-sided.** With CPUs that no longer throw a lead away under a tower, the team that gets ahead on the Rift stays ahead: the side with more knock-outs has 78% of them (58% at v56) and ends 2.1 levels up (0.5), and 2 matches in 10 are over in under 55% of the time (none in 6 before). Skirmish did not change. The comeback rules under "Comebacks" were left as they are.
- **Battle items and upgrade picks** (v59) are sounder choices that don't show in the win rate: in 200 matches a team on the new battle-item rules won 47% against one on the old, where two identical teams split 48% to 52%; in 60 a team on the new upgrade picks won 52%.

**Aims retired (December 2026).** Three aims set before the v57 rework turned out to be out of reach of any rule about when to act, and were retired in favour of measures that a better decision can move (study in docs/research/"CPU logic algorithm options", with its notes):

- *A ready Ultimate unused 15% of the time alive on the Rift.* Replaying each Pokémon's real path and casting in the first fight after the Ultimate fills still leaves it about 27% (33% measured), because most of that time no enemy is near; Skirmish's 9% to 12% is reachable. Measured instead: the share of fights in which a full Ultimate goes unused (about 30% on both maps), and knock-outs of a Pokémon holding a full one.
- *300 coins unspent at the end on the Rift.* About 250 of the 500 left could not have bought anything (short of the next price), and most of the rest came in the last minute; an ideal policy leaves about 390 to 400. Measured instead: item tiers at minutes 5 and 10 against what instant shopping would give (3.0 against 3.1, and 5.5 against 5.7).
- *60% of the time on the ring in King of the hill.* Only never leaving the ring passed it (65%), with four times the knock-outs; trips home to heal are most of the time off it, and the measure skips knocked-out time. Measured instead: points a minute, and the time a team has nobody on the ring (29% now; 24% while a teammate above half health is on its way).

The comparisons above that rest on few matches are weaker than they read: Hard beating Normal 58% (46 of 80) was within chance of 50% (it held up when measured properly: 60.6%, 54.4% to 66.8%), and so are the battle-item and upgrade results and "no plan while two down". Changes to the CPUs are judged from here on with matches played from both sides and an interval. `tools/sim.js --metrics` (with `tools/metrics.js`) gives these measures per team with a spread over the matches, and reproduces the traced figures above on the v62 engine with the old line-ups and seeds (32% and 30% of fights with a full Ultimate unused on the Rift and Skirmish; item tiers 3.04 against 3.14 and 5.45 against 5.65; 29% of a hill team's time with nobody on the ring). It also counts knock-outs of a Pokémon that had been retreating for a second or more (a CPU nearly always turns for home at the think before it falls, so its mode at the knock-out says little), and whether the fight gate wavered in the 5 s before a lone knock-out. On the Rift it drafts line-ups by role, as the game does (`--lineups random` for the old way).

**The trailing side on the Rift (research report step 6, measured at v68).** Of 12,885 fights taken in 60 drafted Normal matches, 4,373 were rated 0.85 to 1.2 by the fight estimate (the CPU's own side, × 1.4 in its tower's reach, × nerve, against its enemies). At the same rating a team 1.5 or more levels behind made 0.06 knock-outs a fight within 1,000 and 8 s and suffered 0.31; a level team 0.11 and 0.11; a team 1.5 or more ahead 0.27 and 0.08. A fit of the decided fights puts a level of gap at about ×1.6 in the rating beyond what the estimate counts, and still ×1.45 when the estimate uses each Pokémon's real attack and defence, so it is not the stats (they grow 7.5% of the base a level) but what comes with levels: moves, the Ultimate and teammates on the way. The own tower is counted about right where the attacker stands outside its reach (×0.96 of what the estimate says) and short where the attacker is inside it (×2.15), so the lever "the tower's factor only where it will shoot" was not built. In 90 matches of each, side by side on the same seeds: the side with more knock-outs had 71% of them at v68 (78% at v62; the chance floor at 19 a match is about 59%), and the half-time leader on levels won 72%.

**The rubber band on the Rift (v69).** What made Rift matches less one-sided was not a better choice for either side but how well each side plays. A CPU team ahead in levels decides less often, aims wider and stops dodging; one behind decides, aims and dodges better, up to Hard's values; from nothing within half a level to the full `band` at two levels (the table above). It is the dynamic difficulty of racing games and Left 4 Dead's director, kept away from the player's own team and, upwards, from Easy. Against the same matches without it (two samples of 90 drafted Normal matches each, seeds 5000 and 6000): the side with more knock-outs had 66.3% of them against 73.0% (5.0 and 8.6 points fewer in the two samples, ±3.8 each); 6 of 180 matches were over before half time against 22; the winner lost 2.8 structures a match against 2.2 and the loser 5.6 as before; the half-time leader on levels won 78% against 76%. At half the strength the share fell 3.0 points (±3.2). The three changes to what a side chooses (below) left the share where it was.

Tried against the old behaviour, lost, and taken out again:

- **Cutting a side's own strength by 1.5 to the power of its level gap when it is behind** (the Rift, step 6; a side ahead rated as before). In 90 matches of new against new, same seeds as 90 of old against old: the side with more knock-outs had 71.9% of them against 71.2% (difference 0.7 points, ±4.1); the half-time leader won 90% against 72%, outside the 65% to 84% the comeback rules aim for; knock-outs a match 16.2 against 18.8. A trailing side that steps back from fights gives up the map and the leader converts more surely.
- **Greed when ahead** (the Rift, v69): a CPU team two levels up took a dive on an enemy below half health without its minions, picked targets under towers as readily as any, and stayed under a tower to finish one below 35%. In 90 matches of new against new: the side with more knock-outs had 71.3% of them (+0.1 points ±3.0) and the half-time leader won 88%. The dives worked: knock-outs under an enemy tower stayed at 5%. A dive two levels up is not a misplay.
- **A graded leash and a head count** (the Rift, v67; research report step 4). Alone, with two enemies in sight that could each reach it before it was back in its own tower's reach, a CPU stood no further forward than where that margin was zero, and went home if they were also the stronger; any CPU with more enemies in sight within 1,200 than its side within 600 stopped walking forward, jumping, pushing towers and answering calls. It cut lone knock-outs (22% to 16% with the rules below) but lost: 37.5% of matches (29% to 46%, 40 side-swapped pairs) against plain Normal, taking fewer structures with knock-outs even. Without the head count, 40.0% (31% to 49%); with it only when alone and only for jumps and walking forward, 43.8% (33% to 54%).
- **Weighing head counts by an exponent of 1.5 in the fight estimate** (two equal enemies worth 2.8 of one; the Rift, v67). With the two rules below it won 46.4% (41.2% to 51.7%, 140 pairs) and moved lone knock-outs by a point (21.4% to 20.4%, within chance).
- **Starting no plan at all while two Pokémon down** (the Rift). The survivors went back to their lanes one by one and more of them were knocked out alone: 21% of knock-outs against 18%. What stayed is the rule under "A lost fight" above.
- **Taking every fight by the ring and staying down to 15% health** (King of the hill): 4 wins in 40 against teams on the old rules, because it feeds knock-outs and levels. Holding the ring down to 28% without taking worse fights won 59% of 200, with 53% of the time on the ring against 40%.
- **Turning round at 80% health on the way home** (King of the hill): no gain.

One trade was kept knowingly. A Duel CPU that no longer walks home to heal loses about two duels in three to one that still does (31% of 400 won, 4% drawn), because the base heals a quarter of a Pokémon's health a second and so undoes a fight it was losing. A player who walks home whenever a fight goes badly has the same edge over it. Duels between CPUs are decided in a minute now instead of dragging to the clock.

Not changed, and worth knowing: in Survival the whole horde counts as minions, so a CPU never uses its Ultimate there, not even on Ursaring or Tyranitar. Letting it use one on those two bosses was tried: CPU teams of three then won 16 of 16 on Normal (12 of 16 without) and 14 of 16 on Hard (2 of 16). That is a change to how hard Survival is, not to how the CPUs think, so it was left out.

## Screens and HUD

*(phase 1)*

- **Before the match:** both teams' portraits, names and classes while their sprites download. The match starts once every Pokémon on the field has loaded (at least 1.5 s, at most 8 s), or when you tap.
- **Top of the screen:**
  - your card: HP, XP, energy and KO / out / assist;
  - the points and clock;
  - a pip for each structure still standing on each side;
  - the boss's timer;
  - the minimap and the KO feed. On the minimap (since v52; main.js `miniMon`) each Pokémon is its portrait in a ring of its team's colour, yours larger, in gold and drawn on top, so you can tell who is where; an enemy that went into the fog stays faded where it was last seen for 5 s. Until a portrait has downloaded it is a disc with the Pokémon's initial. Drawing the minimap takes under 0.1 ms.
  - On a portrait phone the points move to the top right with the minimap under them, so nothing covers the clock.
- **Effects row:** next to the pause button, a chip with seconds left for each status, shield, speed up, power up, the stun immunity after a stun and the boss's buff. The boss's timer also shows how long the other team's buff has left.
- **Messages:** "First KO!", shutdowns, and bounties claimed by either team.
- **Over units:** health bars drawn in the map's own pixels, with a pale chunk for damage just taken that drains away after a moment; the level in a badge; carried energy; status; on enemy Pokémon, a gold +number for a shutdown worth 3 or more.
  - "BOUNTY +n" over a tower or the boss when your team has a bounty there, "RED BOUNTY +n" when the other team does.
  - Energy orbs are small cyan gems that hop out where they fall and blink before they fade. Pokémon with the boss's buff have a gold dashed ring.
  - A minion or wild Pokémon your next attack would finish gets a white frame round its bar, since the last hit is what gives energy.
  - Red corner brackets mark the enemy your attack button would hit.
- **Damage numbers:** like LoL, only the damage you deal and take and fights between Pokémon show numbers, so a lane full of minions stays readable. They pop in, float up and fade; big hits (an Ultimate, or a fifth of a Pokémon's health) are twice the size, and numbers at the same spot stack instead of covering each other.
- **Feel:** a big hit you deal or take holds the action still for 3 ticks (hit-stop), and a KO on screen for 3 to 6. Your own KOs, your falls and a falling tower play for half a second in slow motion. A hit flashes the Pokémon white and knocks it a pixel back and forth. The camera runs a little ahead of where you walk.
- **Scoreboard:** tap the points, or hold Tab. It lists each Pokémon's level, KO / out / assist, energy carried (or seconds until it is back), points scored and damage dealt, plus each team's points and standing structures. Since v56 it also shows each Pokémon's held items, as chips with a two-letter code and the tier (RH2: Rocky Helmet, tier 2; the full name on hover), so you can build against what they hold.
- **Knocked out:** the world turns grey and a panel says who did it. It also shows the damage taken in the last 10 s by source (each enemy Pokémon, towers, minions, wild Pokémon, burn, poison, the enemy base) with their top moves, the energy lost and the seconds until you are back.
- **Messages:** banners and level-up notes queue instead of replacing each other.
- **Sound:** effects and cries are mixed under a master level and through a compressor, so a team fight never clips. An effect comes from where it happens on screen (left or right). Cues: a chime when your Ultimate is ready, two beeps when an enemy tower locks on to you, a heartbeat below 25% HP, and a structure falling sounds good or bad depending on whose it was. Settings: Sound, Quieter sound (half the volume), Pokémon cries, Music and Quieter music.
- **Music** (since v57; `js/music.js`): xDeviruchi's 16-bit Fantasy & Adventure (credited in Settings, Credits and the README). Each moment has a mood and each mood its tracks:
  - the menus: Definitely Our Town;
  - a match's opening (the Rift's first 4 minutes, a fifth of a Skirmish match up to 90 s, Survival's first three waves; a duel has none): Where The Winds Roam, then Silent Forest;
  - the battle after it: Battle 1, then Battle 2. A mood with two tracks plays them in turn, two loops each;
  - the last stretch (the last two minutes or a quarter of the match, a core open to attack with an enemy at it, a duel one KO from the end, the hill at 75 points, Survival's last wave): Decisive Battle 1;
  - a boss fight within 900 of the player, hit in the last 4 s (Survival: a boss wave): Decisive Battle 2;
  - victory: Victory!, which loops; defeat or a draw: Never Give Up, once. The end music replaces the short synthesised fanfare.
  - A boss fight or the last stretch holds for 8 s after it stops applying, so a lull doesn't flip the music; a boss fight outranks the last stretch.
  - Changes cross-fade over a second; a track left less than 90 s ago picks up where it was; the end music starts at once. Paused, the music is muffled (a low-pass filter); while you are knocked out, a little less so. It stops while the page is hidden.
  - Each file is the track's intro and loop plus the loop's first half second again, at one loudness (-14 LUFS), 128 kbit/s MP3 (every browser decodes it), about 1 MB a minute and 10 MB in all. Web Audio loops a buffer between two points with no gap; both points sit a quarter second into the loop and its repeat, which hold the same sound, so a decoder that adds or drops a few milliseconds at the start moves both together. Chromium decodes each file to the exact length and plays the jump sample for sample. Three files end a few samples before their documented loop end; their loops end where the file does, as RPG Maker plays them.
  - Files download one at a time when needed, with the likely next ones fetched while a track plays (not while Pokémon pictures are still coming), and are kept in the 30-day asset cache, not the service worker's. At most 6 minutes of decoded music (about 0.4 MB a second) stays in memory.
- **Battle items:** each Pokémon carries one, chosen on its page (a line keeps its choice), used from its own button (T on a keyboard) on its own cooldown: Potion (heals 20%, 50 s), X Speed (30% faster for 4 s, 40 s), X Attack (25% harder hits for 5 s, 65 s), X Defense (a shield of 16% for 3 s, 50 s), Full Heal (ends a status, no sleep or freeze for 2 s, 45 s) and Air Balloon (a hop of 220, 55 s). With none chosen, a Pokémon carries the one suggested for its class: X Attack for an Attacker, X Defense for a Defender, Air Balloon for a Speedster and a Potion otherwise. CPUs carry theirs by class, or by the match-up since v59, and use it when it helps (a Potion when low in a fight, the Balloon to get away; see "Battle items and upgrades" under CPU Pokémon); on Easy they leave it alone.
- **Brawl:** a third choice in the map row: Skirmish's lane, always 3 v 3 for 6 minutes, with random Pokémon on both sides (the player may reroll theirs once, on the VS screen, for a Pokémon of another class; Play again draws new teams). Everyone starts at level 3 with ₽450, so the first stop is the shop, and respawns are 40% shorter (game.js `BRAWL`). Each day has one twist, the same all day for everyone, chosen from the local date (main.js `todayMut`): Swift (moves 20% faster), Rapid fire (move cooldowns 30% shorter), Payday (coins ×2), Ultimate rush (Ultimate charge ×2) or Glass cannons (Pokémon deal 25% more). The twists are multipliers in `S.mk`, all 1 outside a Brawl, so other matches play exactly as before. In CPU matches a Brawl has about 12 KOs and 250 points against 10 and 190 for a plain 6-minute Skirmish, with Ultimates at about minute 2.
- **Survival, Duel and King of the hill** (since v48; game.js `MODES`, `modeStart`, `modeTick`): a row under Skirmish in the menu (Standard, Survival, Duel, Hill), with a line saying what the chosen one is. Survival is on Skirmish's lane, Duel and King of the hill in the Stadium (since v118; see Map); none has energy to score; `S.mode` names the mode, and a match without one plays exactly as before.
  - **Survival** (`horde`, `HORDE`): your team of 1 to 3 (the size row reads Alone, Team of 2, Team of 3) against ten waves of wild Pokémon, with your towers and core and none on the other side, no minions and no wild camps. The horde comes from the far end and marches like the red team's minions, so towers, Pokémon and the CPU code fight it as they do minions (the CPUs go for the nearest of it within 950). Wave n has (3 + n) × (0.3 + 0.7 × team size / 3) Pokémon, rounded, a third of them ranged, from Rattata, Machop and Zubat (waves 1–3) to Raticate, Geodude and Golbat (4–6) and Machoke, Graveler and Haunter (7–10); their health and attack grow with n, more with a bigger team, and 20% less on Easy or 25% more on Hard. Ursaring leads wave 5 and Tyranitar wave 10: big, hard-hitting, and towers only chip them (3% of their health a shot). A wave comes 10 s after the last is beaten (the first 8 s in), or 50 s after it began whatever happens. Each wave beaten gives the whole team 100 + 30n XP and ₽(50 + 10n); a boss, 250 XP and ₽120. Everyone starts at level 3 with ₽300. Beat the tenth wave to win; lose the core and it's over. The score bar shows waves beaten, the wave and the horde left; the line under it, the next wave's countdown.
  - **Duel** (`duelSpot`, `duelTick`, `duelKO`): 1 v 1 in the Stadium with no towers, minions or wild Pokémon, both at level 9 with ₽450, for 5 minutes. Health is scaled by class to even the classes out (`MODES.duel.hp`, v118: Supporter 0.89, Attacker 1.04, Defender 1.06, Speedster 1.05, All-Rounder 0.97; in CPU duels every class then wins 49–51%, and ranged against melee 52%). Each round starts with both Pokémon 120 either side of the middle at full health, after a READY / GO; three seconds after a KO the next round starts. The first to three KOs wins; when time runs out, the one ahead (or a draw). CPUs go straight for the other Pokémon and fight it; since v61 they don't walk home to heal unless the other one does (see "King of the hill, Duel and Survival" under CPU Pokémon).
  - **King of the hill** (`hillTick`, `hillCalls`): a ring of radius 180 in the middle of the Stadium (on the bridge before v118). Each second a team with Pokémon on it and none of the other's scores a point; the first to 100 wins (when time runs out, the one ahead). There are only the Pokémon: no minions, towers or wild Pokémon, and Pokémon come back 40% sooner, in their yard. The ring shows in the colour of the team that holds it, flashing gold while both teams are on it, on the ground and the minimap. CPUs make for it, and since v61 hold it down to 28% of their health (see "King of the hill, Duel and Survival" under CPU Pokémon).
  - Check (v48, CPU teams on Normal): Survival was won 4 times in 6 by a team of three, 5 in 5 by a pair and 2 in 6 alone, in 6½ to 7½ minutes; every loss came on wave 10, Tyranitar's, and a team of three on Hard lost all 4 there. Duels ended on three KOs in 1 to 5 minutes (6 of 6), and King of the hill reached 100 in 3½ to 6 minutes (4 of 4, 3 v 3).
- **Tips:** short tips at the moment they help: low on HP away from enemies (recall), a tower shooting you, the Ultimate ready, coins to spend while you can shop, how to aim on a touch screen, and Smite for a jungler. Each is shown at most three times ever, at least 25 s apart.
- **A gentle start:** a new player's first three matches are against Easy opponents, then Normal (the results screen says so). Choosing a difficulty in the menu ends this.
- **Big moments** (as in LoL and Unite):
  - **The end:** when a core or nexus falls, the camera goes to it while it goes up in a few more blasts, the HUD steps aside, and VICTORY, DEFEAT or DRAW comes up in big pixel letters with a short tune. The results follow after 2.6 s (1.8 s when time runs out).
  - **Results:** a podium of the winners' MVP, the other team's best Pokémon and you, with portraits and KO / out / assist. A Pokémon's score is 3 a KO, 1.5 an assist, −1 a fall, 1 per 1500 damage and 1 per 8 points (on the Rift, per 800 coins).
  - **Ultimate cut-in:** an Ultimate you can see slides in a band with the Pokémon and the move, from the left for your team and from the right for the other.
  - **The final minute:** the clock turns gold and pulses, and a banner says who wins if it ends now, and on what (on the Rift, the tie-break: structures, then KOs, then coins). The last 10 seconds count down in the middle of the screen.
  - **Streaks:** KOs by one Pokémon less than 10 s apart make a Double or Triple KO (a banner) and a Quadra or Penta KO (a big crest). Knocking out the last Pokémon of a team of three or more is an Ace (Wiped out, for that team).
- **The small battle buttons** (since v51; css/style.css `--Ro`): held upright, minions, the tower, the battle item, Smite (a jungler's) and recall sit on a second arc just outside the moves, from beside the first move round to above the Ultimate, instead of a column up the middle of the screen where they hid the lane. On its side the column stays beside the moves: a short landscape phone (Safari's bars leave about 340 px) has no room above the Ultimate without hitting the minimap or the shop button. On phones 380 px wide or less the arc is a little tighter and the resting stick 116 px.
  - Check (v51, Chrome): upright at 430, 393, 375 and 360 px wide, plain, Bigger buttons and left-handed, no two controls overlap and the small buttons stay in the bottom third (30 to 40% up, was 36 to 47%); only Bigger buttons on the narrowest phones still graze the resting stick (by 7 px at 360 wide, was 12). Landscape is as it was.
- **Pause:** the pause menu holds Resume, Forfeit and every setting (the same switches as in Settings). The phone's Back button closes an open sheet, or pauses and resumes a match, instead of leaving the page. Esc closes sheets on the menu.
- **Accessibility settings:** *Bigger buttons* grows ATTACK, the moves and the small buttons by about 10 to 15% (a little less on narrow upright phones, so the small buttons stay nearly clear of the stick). *See-through buttons* draws the battle buttons and the stick at half opacity, full again while pressed. *Fewer effects* halves the particles and turns off hit-stop, slow motion and the Ultimate cut-in; screen shake has its own switch. The team colours, blue and red, are already a pair that colour-blind players tell apart, and every Pokémon also has its team's ring and its own HP bar position, so there is no separate colour-blind mode.
- **A match in progress** (since v49; game.js `snapshot`, `restore`; main.js `saveMatch`, `resumeMatch`): the match is saved in localStorage (`pokerift-match`) every 30 s of play, on pause and whenever the page is hidden, so closing the browser, a reload or a crash costs at most half a minute. The menu then shows it at the top (your Pokémon, the kind of match, the time and the score) with Resume, or Forfeit (two taps; a loss, as in a match). A save from another release is dropped, since the game's tables may have changed; a match that ends, or a new one, leaves none.
  - `snapshot(S)` writes the whole match as JSON with the random seed, the next unit id and the map. The game's own tables (Pokémon, moves, maps, difficulties and so on) are written as where they are, an object met twice as a reference, and what JSON can't hold (undefined, Infinity, typed arrays, sets, maps) tagged. `restore()` rebuilds it.
  - Check (v49): a save is about 70 KB on Skirmish and 100 KB late on the Rift, written in 3 to 5 ms and read in about 2.5 ms on a computer. Restored in a fresh copy of the game, Skirmish (1 v 1 and 3 v 3), the Rift, Survival, a duel and King of the hill all play on exactly as they would have.
- **Install and offline play** (since v50; `sc/`, `sw.js`, `manifest.webmanifest`; assets.js `scAsset`, `netNote`, `scKeep`; main.js `pwaInit`, `keepAll`):
  - The Pokémon art is hosted with the game in `sc/`: the PMD Sprite Collab files it uses (six sheets per Pokémon and the Sleep, Faint, Pose, Nod and Eat sheets where it has them, the shiny sheets, portraits and credits; CC BY-NC 4.0, see `sc/README.md`), losslessly recompressed with oxipng, about 60 MB. A file missing there still comes from the Sprite Collab. `tools/build-sc.js` fills in what a new Pokémon needs. Cries and move sounds stay remote: they are official game audio with no licence to copy them.
  - Downloads pause and retry per site, so a blocked site (GitHub's raw files, where the sounds come from) no longer holds up the art.
  - When the art can't be downloaded, Pokémon not kept yet are drawn as coloured discs, and a note at the top says why (offline, or downloads failing), at most once a minute; a download that works clears it.
  - `sw.js`: the page and unstamped files from the network first, the kept copy without one; files stamped by `tools/stamp.js` (`?v=`) from the kept copy at once, a new stamp dropping the old. On install it keeps the page and every stamped file the page names, so the game starts offline once opened online. The art and the sounds go through the page's own cache (getAsset, 30 days, an expired copy used offline); `version.json` always comes from the network.
  - The manifest makes it installable: full screen, any orientation, an original pixel-art icon (a lane between the two bases across a river; `img/icon-*.png`, maskable too).
  - Settings: *Install PokeRift* shows the browser's install prompt where there is one (Chrome, Edge, Android), and otherwise says how (on an iPhone or iPad: Share, then Add to Home Screen). *Keep every Pokémon for offline play* downloads every Pokémon's sheets and portrait into the cache (about 30 MB; the shiny sheets only as needed), six at a time with a count, and asks the browser to keep the storage.
  - Check (v50, Chrome, phone and laptop layouts): installable with no errors reported; with every other site blocked, a match drew all its Pokémon from `sc/` (177 requests) and asked GitHub for nothing; offline, the page started from the service worker and the note at the top said why Pokémon not kept show as discs, then cleared once back online (6 of 6 drawn within 4 s); keeping every Pokémon took 43 s from a local server (6,981 files), after which offline matches drew 18 of 18 Pokémon.
- **Backing up progress:** everything is saved in the browser's localStorage only. Settings, Back up or restore your progress downloads the save as a JSON file (or copies it as text), marked `{ pokerift: 1, saved, st }`. Restoring takes a file or pasted text, checks that it is a PokeRift save (it has a trainer record or a match record), says what it holds (trainer level, wins and losses), and replaces the save only on a second tap, then reloads.
- **Moves pressed together:** a move pressed while another is winding up waits up to half a second, so Q then E fires both.
- **Frame rate:** units move 60 times a second, so the screen is drawn at most 60 times a second too. On a 90 or 120 Hz screen this keeps effects at the right speed and saves battery. Between two ticks, units and shots are drawn part of the way from where they were to where they are (interpolation, drawing only), so movement looks even whenever a frame is drawn; a jump such as a recall is drawn as a jump.
- **Animation:** a Pokémon faces one of eight directions, and only turns once the stick is well into the next one (no flicker on a diagonal). An attack or move faces its target while it plays, even while walking. The walk cycle keeps pace with the ground covered and carries on where it was. A knocked-out Pokémon, minion or wild Pokémon flashes white, then sinks and fades over 0.4 s where it fell.

## Cosmetics and items (later)

- **Styles:** cosmetic looks for your Pokémon.
  - First, the shiny sprites and alternate forms in the PMD Sprite Collab.
  - Then colour tints and effect trails (score, KO and recall effects).
  - Unlocked by playing. No stat changes.
- **Held items:** now bought during the match (see Coins and held items). Later: icons from PokéAPI's item sprites, and items with effects such as more energy carried or faster scoring.

## Phases

1. **One-lane test** *(this version)*:
   - towers, minions, scoring, the jungle and the boss;
   - levels, evolution, kits and Ultimates;
   - CPU teams;
   - phone and computer controls.
2. **Full map:** three lanes and jungle, 5 v 5, lane roles for CPU teammates, a bigger minimap, and pings. Tall grass that hides Pokémon inside it from the other team.
   The plan, in its own phases: [THREE-LANES.md](THREE-LANES.md).
3. **Pick screen:** pick order with the CPU team, bans, and a class balance check.
4. **Styles and held items:** unlocks, a loadout screen, and saved progress (started: trainer levels from match XP unlock styles and trails, chosen per Pokémon in its details; `js/progress.js`). Levels take 40 XP more each, up to 900 a level from level 21; level 50 takes about 36,000 XP, and past it every 900 XP is a star. Every level from 2 to 50 unlocks something: a style, a trail (14 of them) or a title, the highest of which shows with your level. The first win of each day earns 100 XP more. Each match is graded from where you placed among all the Pokémon in it by the podium's score (S for the best, A for about the top third, then B and C), and S and A earn 20 and 10 XP more. Bond with a line grows with the matches played with it (bond 1 after the first, 7 after 28), and its page shows its best KOs and best grade. The trainer page (tap the trainer chip) shows your level, title, the next unlock, the daily bonus, your bonds and your last 20 matches. Styles: Shiny uses the Sprite Collab's own shiny sheets (about nine in ten Pokémon have them; the rest get a hue turn), and Golden, Shadow and Crystal recolour the usual sheets by brightness. Only your Pokémon is drawn in its style; the rules never see it.
5. **Legendary objectives** and map events: Rayquaza and five map events on the Rift (see [THREE-LANES.md](THREE-LANES.md)); since v47, Terrakion on Skirmish, and berry bushes and launch pads on both maps.
6. **Online play.** The rules engine (`js/game.js`) is DOM-free and deterministic given a seed, so lockstep multiplayer and replays are possible. An authoritative server is the safer option against cheating.

## iOS app (later)

The plan is to turn PokeRift into an iOS app that is sideloaded (installed outside the App Store), not sold.

- **Shell:** the game stays a web page. A small native shell shows it in a WKWebView, for example with Capacitor or a short Swift app. Sideloading works through AltStore or SideStore, or from Xcode. An app signed with a free Apple account stops opening after 7 days and has to be reinstalled; a paid developer account lasts a year.
- **Touch and screen:** phone controls already exist, and the page uses `viewport-fit=cover`, so the shell should let the page run edge to edge and keep the HUD inside the safe areas.
- **Sound:** iOS only starts web audio after a tap; since v57 any tap or key does it. The silent switch mutes web audio, music included, unless the shell sets its audio session to playback.
- **Downloads:** the music is hosted with the game (`music/`, 10 MB). Sprites, portraits, cries, move sounds and the seven non-CC0 effect pictures are downloaded from GitHub while playing and kept in Cache Storage. Inside the app, check that Cache Storage works from the shell's own address (Capacitor serves the page from `capacitor://localhost`); if not, keep them in the app's files instead.
- **Bundling for offline play:** the move animations and their CC0 pictures are already in the repository, so they work offline. Bundling the rest means passing those files on: the sprites are CC BY-NC (fine for a free app, with the credits kept), the seven effect pictures need their GPL or CC BY-SA terms followed (credit, and the same licence for those files) or replacing, and cries and move sounds are official game audio.
- **Performance:** the game holds 60 frames per second in a phone-sized browser test with effects on, and draws a frame in under 2 ms there; it still needs checking on a real iPhone.

## Engineering notes

- **Static site:** plain HTML, CSS and JavaScript files with no build step, served from GitHub Pages.
- **Scripts:** load in order and share globals: `data.js`, `game.js`, `assets.js`, `pixel.js`, `audio.js`, `fx.js`, `moveanims.js`, `moveanim.js`, `main.js`.
- **Pixel rendering:** the world is drawn onto a small canvas with one pixel per art pixel (two world units), then blown up onto the screen by a whole number of device pixels. So every pixel of the map, the Pokémon, the towers and the effects is the same size and square, with nothing blurred or uneven.
  - The zoom is snapped to that whole number (3 on a 1280 × 720 screen, 5 on an iPhone 13 held sideways), and the canvas uses the screen's full pixel density, up to 3. The camera still moves smoothly: the world is placed on the small canvas by whole pixels and the rest of the offset is applied when it is blown up.
  - Pokémon are drawn at their sprite's own size, one sprite pixel to one art pixel, and the jungle boss at twice that. Sprite Collab sprites are drawn to a common scale, so sizes still differ (Joltik is 12 pixels tall, Gyarados 55).
  - An evolution drawn with its previous stage's sprites has each sheet doubled with Scale2x and sampled down to 1.2 or 1.44 times its size once, when it loads, so it stays clean pixel art.
  - Shapes and text are drawn in whole pixels too (`js/pixel.js`): ovals, rings, dashed circles, lines and a small pixel font (5 × 7 for numbers and labels, 3 × 5 for health bars), because canvas arcs, lines and text are always smoothed.
  - The pre-rendered towers are turned into pixel art as they load: shrunk to the size they are drawn at, sharpened, cut to fewer shades, given hard edges and a dark outline. Smooth effect sheets (explosions, smoke, slashes, tower shots) are shrunk to half size once with good filtering, so they do not shimmer.
  - It is faster than drawing at full resolution: about 1.5 to 1.8 ms a frame against 3.9 to 4.4 ms before, in the same headless phone-sized test, even with three times the screen pixels.
- **`js/game.js`:** the whole rules engine, at 60 ticks per second with a seeded random number generator. It touches no page elements, so `tools/sim.js` can run hundreds of CPU matches in Node to check balance.
- **Events:** the engine reports what happened (`S.ev`) as plain events (sounds, hits, level-ups, KOs). The page turns those into effects and sound.
- **Map art:** the map is built once per match from LimeZu's Serene Village 16×16 tiles (ground, lane, river, bridge, trees) and Cainos's Top Down Basic (base floors, spawn altars, standing stones). One tile pixel is two world units, the same as a Pokémon sprite pixel. The river's open water, the fire totems at each base's gate and the team banners are animated live. Gusts of wind and falling leaves (from Foozle's Spire tileset) drift across whatever is on screen; they are cosmetic and use `Math.random`, so they never touch the simulation.
- **A living world** (v118 to v119, main.js): all of it is decoration, uses `Math.random`, never touches the simulation, and only answers to Pokémon, shots and hits the player's team can see. It stops while the game is paused; with Fewer effects on (on by default when the device asks for reduced motion) the trees hold still, big hits don't shake the ground and the Stadium's flags flutter gently.
  - **Tall grass** (`drawGrass`) bends away from Pokémon walking through it and springs back. **Birds** (`FLOCKS`) sit in small flocks, scatter when a Pokémon or a fight comes near, and settle somewhere else.
  - **Water that ripples** (`WAT`, `watStep`, `drawWater`): over the water of the Rift and Skirmish lies a coarse height field, one cell to each art pixel of the screen and a margin, stepped as a damped wave each frame. Wading Pokémon push a bow wave and leave rings at each stride (one every second or so standing still); shots over water, hits landing in it (harder for Water-type ones and big ones) and blasts drop rings into it; rain spatters it. Each cell is shaded from the slope at it in a few flat pixel colours (a crest, a lit side, a trough) with foam where the waves meet the bank, and a wading Pokémon's waterline rises and falls with the waves at its feet. The field follows the painted outline of the river (it wobbles), not the straight band the rules use, and its banks reflect waves. Only the box where something moves is stepped and only the rows with water are shaded; when it is all still the water sleeps (costing nothing), and the field moves with the camera eight cells at a time. On an emulated phone at a quarter of its speed, the worst case (rain while Pokémon wade on screen) costs about 2.8 ms a frame.
  - **On the water** (`PADS`, `drawFloat`): lily pads in the shallows by the banks (60 on the Rift, 22 on Skirmish), some flowering, bob on the waves and are pushed aside by waders, then drift back. Leaves float down with the current and turn as they go. Every five to eleven seconds a fish jumps somewhere on screen in open water with no Pokémon near, with a ripple, a splash and a plip.
  - **The ground answers** (`quake`, `SHOCKS`, `PRINTS`): a big hit or a big blast sends a ring through the ground that flattens the tall grass as it passes and throws up dust in the ground's colour (turf, sand, dirt or grass) with bits of debris; an Ultimate's throws more. Pokémon walking the sandy banks leave footprints, darker where they have just come out of the water, that fade over seven seconds.
  - **Trees sway** (`treeLayer`, `drawTrees`): the trees, bushes and boulders of the jungle walls and Skirmish's edges are painted onto a layer of their own when the map is built, cut into 16-pixel tiles, and a wave of wind runs across them, shifting each tile it passes a pixel and back.
  - **Cloud shadows** (`drawClouds`) drift slowly across the whole map.
  - **The Stadium**: flags at the foot of the far stands' aisles flutter in their side's colours (gold in the middle); cameras flash in the crowd around a big moment (more for a KO or an Ultimate, most at the end), and the winner's colours fall as confetti over the result.
- **Towers:** Darlingames's pre-rendered mage towers (outer, inner, core), recoloured blue or red, with a six-frame crystal loop, turned into pixel art as they load (see Pixel rendering). Effects (a tower falling, tower-shot hits, level-ups, scoring coins, respawn dust, smoke over ruins) are dotPLAYS's Bastion Road sprite strips.
- **Move animations:** each move plays its own animation from Pokémon Showdown, so Flamethrower, Shadow Ball, Crunch or Swords Dance look like themselves. 378 of the game's 380 moves have one (Alluring Voice and Double Iron Bash do not, and keep the drawn effects below).
  - `js/moveanims.js` holds Showdown's animation code for 934 moves, built from the Showdown client by `tools/build-moveanims.js`; `js/moveanim.js` plays it. Each animation is run once against stand-ins for Showdown's battle scene, and the effects it asks for are recorded and replayed on the map.
  - Showdown's battle is seen from the side: depth runs from the user to the target. On the map that line runs from the caster to the target, sideways offsets lie across it, and height lifts the effect off the ground. A Showdown pixel is half a world unit.
  - Timing: an animation starts when the cast starts. It is played up to twice as fast, with its start skipped if needed, so that its hit lands when the game's hit does. While a shot flies, the animation's target is the shot itself, so its effects follow the shot's real path and land where it lands; the game's own projectile is then only a faint dot.
  - The Pokémon themselves lunge, recoil and flicker as Showdown moves them, kept small so they never leave their real spot. Showdown's screen flashes become a wash of colour around the target, and its screen shakes (Earthquake and the like) shake the camera.
  - The animation is decoration: the hit, its area and its timing come from the rules engine. So the drawn effects stay as a lighter layer that shows where a move hurts: a faint band along a beam, the shock ring of a blast, fewer particles in a spray, smaller hits.
  - The effect pictures are in `img/fx/` (CC0, from Showdown's fx folder). Seven of Showdown's pictures are not CC0 (`icicle.png` and `lightning.png` by Clint Bellanger, GPL or CC BY-SA 3.0; `rocks.png`, `rock1.png` and `rock2.png` by Gilad, GPLv3; `bone.png` and `icicle-pink.png`, left out to be safe). They are not in the repository; the game downloads them from Showdown's GitHub repository when a move needs them.
  - Licences: the move animations (`battle-animations-moves.ts`) are CC0. The effect table and shared animations come from `battle-animations.ts`, which Showdown marks MIT and mostly CC0. Nothing from the AGPL parts of the client is used.
  - HazyCrazy's Essentials v22 Gen 9 animation pack was looked at too. It covers about 111 moves in Pokémon Essentials' own frame-by-frame format (RPG Maker XP data) and states no licence beyond a contributor credit list. Showdown already covers nearly every move, so it is not used; it could fill gaps later with a converter and its contributors credited.
- **Move effects:** a move's lighter, drawn layer (and the whole look of the two moves Showdown lacks) is made in code from its type (particles, trails, beams). On top of that, melee moves without their own animation show a slash from Craftpix's elemental effects pack, turned to face the swing; Fire, Water, Ice, Poison and Flying use a slash in their own colours and the other types get one tinted to their colour as it is drawn. Fire and Water area moves without their own animation raise a pillar of fire or a water geyser where each target lands, and such big Fire and Water shots burst on hitting (King Master's Blazing and Tidal Arsenal samples, pixel art at the map's scale).
- **Fallback:** if a move's animation pictures fail to load, those pictures are skipped and the drawn layer still shows the move. If the map sheets fail to load, the map is painted by hand; if the tower sheet fails, towers are drawn as shapes; without the slash sheet, melee moves draw their old arc. Each is swapped for the art once it arrives.
- **Art licences:** the repository is public, so every image in it can be downloaded by anyone. The itch.io packs in `img/` allow use in games but not passing the files on by themselves, so `img/CREDITS.md` says they are part of the game only, and `tools/build-art.py` keeps just the pieces the game draws. Check each new pack's page before adding it.
- **Staged for later:** the item icons (Cainos's RPG icon pack, LimeZu's RPG Arsenal), LimeZu's headgear and battlers were downloaded for held items and Styles (phase 4) but are not in the repository yet. So were ArslanEren-Dev's dungeon item sheets (CC0: potions, gems, berries, rings and amulets, four frames each), PonkPixels's growing grass tuft for phase 2's tall grass, and Foozle's Spire towers (CC0 pixel-art towers in three levels) in case the towers should match the pixel-art map.
- **Assets:** sprites, portraits, cries and move sounds are downloaded live. They are kept 30 days in the browser's Cache Storage, under the same cache name as Pokémon Arena, so the two games share downloads.
- **Downloads:** a rate limit or dropped connection pauses all downloads with a growing wait. When the device comes back online, they retry within a second.
- **Memory:** each Pokémon's sprite sheets take about 4.5 MB once decoded. A new match frees the sheets of Pokémon it doesn't use; they come back from Cache Storage if needed.
