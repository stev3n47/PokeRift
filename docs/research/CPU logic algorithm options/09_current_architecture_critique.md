# The current CPU logic in js/game.js: architecture, critique and seams

How to read these notes. Every line number is a line of `/home/user/PokeRift/js/game.js` as it stands at v62 (commit 951b0760), unless another file is named. Three kinds of statement are kept apart:

- **Code fact**: read in the file; the link gives the line.
- **Measured here**: I ran it on 2026-12-06/07. Two scratch scripts, neither of which touches the repository:
  - `node /tmp/claude-0/s/211508069339/scratchpad/dr/09/count.js /home/user/PokeRift/js/game.js [-v]` counts numeric literals per CPU function (static, no match played).
  - `node /tmp/claude-0/s/211508069339/scratchpad/dr/09/probe.js rift 2 normal` (also `skirmish 3 normal`, `hill 2 normal`) loads game.js into a `vm` context with the 28 `return`s of `aiInput0` tagged **in memory**, plays CPU-only matches with the seeds and picks of `tools/sim.js`, and counts which exit each think takes. `node probe.js check` replays the golden case "3 v 3, seed 11" on the tagged engine: hash `e111144cdc5638a3`, equal to the one recorded in `tests/golden/skirmish.json`, so the tagging does not change play.
  - Samples are small (2 Rift, 3 Skirmish, 2 King of the hill matches, Normal). Treat the percentages as indications of size, not as precise rates. Total simulation time used: about 4 minutes.
- **Inference**: my reading of what the facts mean. Marked as such.

Nothing here comes from the web or from stored memory.

## 1. What is the exact order of decisions in `aiInput0`, which later decisions are cut off by earlier ones, and where does the order cause the measured weak spots?

### Takeaway
One think is a single 180-line function with 26 ordered steps and 28 exits; whichever step fires first returns, and everything below it is not looked at in that think. The trip to the shop sits at step 22 of 26 and is also switched off by any team call; the Ultimate is never a decision of its own (it is only asked about inside `fightMoves`, for the one target another rule has already chosen); and a team call never overrides a retreat, though a boss call does come before the fight and "outnumbered" checks.

### Cited Findings

**The wrapper, every tick.**
- `aiInput` calls `aiInput0`, then `cpuItem` (battle item, checked every tick, not only on a think), then makes a basic attack inside an enemy tower's reach "pick only" so it cannot land on a Pokémon by accident. Code fact — [game.js:2057-2064](/home/user/PokeRift/js/game.js)
- It is called once per CPU per tick from `step`; the team layer runs before it on ticks divisible by `CALL.every` (30): `skCalls` off the Rift, `teamCalls` on it, `hillCalls` from `modeTick`. Code fact — [game.js:1243-1252, 1543](/home/user/PokeRift/js/game.js)

**The order inside `aiInput0` (lines 2065-2244).** "→ exit" marks an early return; the tag in brackets is the line my probe counts.

| # | Lines | Check | Result |
|---|---|---|---|
| 0a | 2066 | no `u.ai` or dead | → idle input |
| 0b | 2068 | Smite target (`cpuSmite`), every tick | value only |
| 0c | 2069-2070 | throttle: `--A.think > 0` and not `urgent` (raw `u.hp` below 50%, not in mode `back`, hit in the last 2 ticks) | → the previous input again, with `cast` cleared and `recall` kept |
| 0d | 2071-2073 | new timer `D.think + (rnd()*6 \| 0)`; fresh input; pending upgrade pick (`cpuPick`) | — |
| 0e | 2074-2101 | "sensing" preamble: call `C`, `hpF` (health after burn/poison), lane, ring/duel flags, closures `go`/`leash`/`towerAt`, `foes` (in sight within 700), `twOn` (tower aiming at it), `buffed`, `carry`, `mates` and `around` (within 600), `ownTw`, `myAll`/`theirAll` (sums of `fightPow`), `nerve` | values only |
| 1 | 2102 | `dodge` (only if `D.dodge` > 0) | → exit [2102] |
| 2 | 2103 | `supportCast`: heal a teammate, team-heal Ultimate | sets `inp.cast`, no return |
| 3 | 2105 | a score under way that nobody can stop | → exit [2105] |
| 4 | 2107-2116 | retreat state: `back`→`lane` above 95%; health two seconds ago; then by mode: duel, by the ring, or the six ordinary triggers | sets `A.mode` |
| 5 | 2117-2131 | if `A.mode === 'back'`: in base → stand [2118]; no enemy within 650 and not hit for 90 ticks → recall [2120]; else walk home (or to a berry/orb), `escape`, shoot back at a chaser in reach (`fightMoves` with hold); a lone weaker chaser → `fight` [2129]; else [2130] | → exit, always |
| 6 | 2132 | duel, the other Pokémon is at its base: wait on own spot | → exit |
| 7 | 2137 | call is `boss` and no enemy within 300: `bossJob` | → exit [2137] |
| 8 | 2140-2146 | whom to fight: lowest score among enemies in sight within 520; sets `A.foe` | value only |
| 9a | 2156-2157 | (a foe exists) an enemy tower aims at it, foe not nearly out, no buff, energy < 4, not a duel: walk out of the tower's reach, hitting back with hold | → exit [2157] |
| 9b | 2159-2160 | the fight gate: duel, or the foe dived its own tower, or `myAll*nerve > (0.8*theirAll + 0.2*fightPow(foe))*0.85` and the tower clause | → `fight()` [2160] |
| 9c | 2163-2165 | it stands in an enemy tower's reach and the foe is coming: step out, no swing | → exit [2165] |
| 10 | 2170-2177 | outnumbered (`theirAll > 2*myAll`, two or more around or one within 400): give ground to its tower, or run home with `escape`; hit what is in reach | → exit [2176] |
| 11 | 2180-2181 | next to one healthier or stronger foe, not under its own tower: back off 300 down the lane, hitting back | → exit [2181] |
| 12 | 2183 | a foe in reach it isn't fighting: basic attack, and `finisher` (a move or Ultimate that would knock it out) | no return |
| 13 | 2185 | duel: walk to the other Pokémon, `fightMoves` | → exit |
| 14 | 2186-2187 | Survival: nearest of the horde within 950 | → exit |
| 15 | 2189 | call `boss` again (reached when step 7 was skipped for an enemy within 300 and no fight was taken) | → exit [2189] |
| 16 | 2190 | call `go` ("on my way", Rayquaza gathering, and every King-of-the-hill call): walk there, `lanePoke` | → exit [2190] |
| 17 | 2191 | call `gank`: `fight()` the target unless it is under its tower | → exit [2191] |
| 18 | 2193-2194 | Pay Day coins nearby | → exit [2194] |
| 19 | 2196-2197 | a berry when below 70% | → exit [2197] |
| 20 | 2199-2200 | an energy orb it reaches first | → exit [2200] |
| 21 | 2202-2213 | carry enough energy: go and score | → exit [2212] |
| 22 | 2217-2221 | the shop (Rift only, `!C`, more than 45 s left): in base with the coins → stand [2218]; else recall if coins ≥ max(cost, 400), no enemy in sight, no buff, not hit for 180 ticks, not within 600 ticks of a stopped attempt, not in a tower's reach [2221] | → exit |
| 23 | 2223-2225 | jungler with no call: nearest camp | → exit [2225] |
| 24 | 2227-2231 | a camp when the lane is quiet, kept for 420 ticks (`A.jungle`) | → exit [2231] |
| 25 | 2232 | `pushTower` | → exit [2232] |
| 26 | 2234-2243 | stand behind its wave (or outside the enemy tower, or on its own half), `lanePoke` | → exit [2243] |

Code fact for the whole table — [game.js:2065-2244](/home/user/PokeRift/js/game.js)

**How often each exit is taken.** Measured here (`probe.js`), share of thinks:

| Exit | The Rift (57,251 thinks) | Skirmish (33,500) | King of the hill (11,287) |
|---|---|---|---|
| 26 lane position [2243] | 37.6% | 17.2% | 0.4% |
| 9b fight [2160] | 14.2% | 19.4% | 24.9% |
| 5 retreating [2118+2120+2130] | 23.7% | 36.8% | 28.4% |
| 7 boss call first [2137] | 5.2% | 2.7% | — |
| 24 camp [2231] / 23 jungler [2225] | 3.8% / 3.0% | 8.0% / — | — |
| 25 push tower [2232] | 3.7% | 1.2% | — |
| 17 gank [2191] | 2.1% | — | — |
| 10 outnumbered [2176] | 2.0% | 2.6% | 5.6% |
| 11 back off [2181] | 1.6% | 1.7% | 3.1% |
| 16 go call [2190] | 0.8% | — | 36.1% |
| 21 score [2212] | — | 7.6% | — |
| 1 dodge [2102] | 0.5% | 0.8% | 0.6% |
| 22 shop recall [2221] | 0.3% | — | — |
| the rest | 1.5% | 2.0% | 1.5% |

- On the Rift a CPU thinks about once every 15 ticks (57,251 thinks over 86,317 ticks and 10 CPUs). Measured here — `node probe.js rift 2 normal`

**Is the trip to the shop only considered when nothing else fired?** Yes, and it is also disabled by any call.
- The shop block is step 22; it runs only if steps 1 to 21 did not return, and only when `rift(S) && !C` (no team call of any kind, including a plain "hold this lane" call). Code fact — [game.js:2217-2221](/home/user/PokeRift/js/game.js)
- Coins are spent only by `cpuShop`, which `stepMon` calls every 30 ticks while the Pokémon is knocked out or in its base. Code fact — [game.js:1379, 296-301, 234](/home/user/PokeRift/js/game.js)
- Measured here, the Rift: of 5,186 thinks made out of base, not retreating, holding the coins the rule asks for, 3.5% recalled for the shop; 47.7% ended before the shop block was reached (fight 26.8%, boss call 7.6%, outnumbered 2.7%, gank 2.4%, go call 2.0%, back off 1.6%); 34.8% reached it but were on a team call; 5.7% had an enemy in sight; 4.6% had been hit in the last 3 s; 1.9% were in the 10 s wait; 1.8% in a tower's reach. — `node probe.js rift 2 normal`
- Over half (52.0%) of all thinks made holding those coins were on a team call. Measured here — same command

**Is the Ultimate only considered inside a fight branch?** Yes.
- `ultNow` is called from one place, `fightMoves` (line 2374), for the single `foe` it was handed; `finisher` (2397) has its own knock-out-only test; the team heal goes by `supportCast` (2408). Code fact — [game.js:2374, 2397, 2408](/home/user/PokeRift/js/game.js)
- `fightMoves` is called from steps 5 (chaser in basic-attack reach, hold), 6, 7/15 (the boss), 9a, 9b, 10, 11, 13, 14, 17, 23, 24. It is not called at steps 16 (go call), 18-22, 25 or 26, where `lanePoke` uses ordinary moves on minions only. Code fact — [game.js:2128, 2132, 2136, 2157, 2175, 2181, 2185, 2187, 2225, 2231, 2301, 2410-2420](/home/user/PokeRift/js/game.js)
- `ultNow` returns null beyond the move's range and for anything that is not a Pokémon or a boss. Code fact — [game.js:2349-2350](/home/user/PokeRift/js/game.js)
- The difficulty's hesitation is a die rolled per think, before `ultNow` is asked: `... && rnd() < u.ai.D.ult) { const U = ultNow(...)`. Code fact — [game.js:2374](/home/user/PokeRift/js/game.js)
- Measured here, the Rift: of 7,418 thinks with a damaging Ultimate ready, `fightMoves` was never called in 69.6%, was called on a minion, camp or tower in 15.6% and on a boss in 2.1%; only 12.7% ended in a cast or reached a Pokémon target (cast 1.9%, which includes casts on a boss; `ultNow` asked and said no 7.3%; not asked 3.5%). An enemy Pokémon was within 600 at 24.7% of those thinks (the brief's figure is 22%). — `node probe.js rift 2 normal`
- Measured here, the Rift: with an enemy Pokémon in sight **within the Ultimate's own range** (1,134 thinks), it was cast in 11.1%; `fightMoves` was never called in 44.9%; `ultNow` was asked and said no in 26.4%. In 33.9% of those thinks `ultNow` (called with hold off) would have said yes for some enemy in range, but the cascade did not ask it about that enemy; a third of these (12.3%) were retreating, the rest ended at lane position [2243], the fight [2160, the die or another target], outnumbered [2176] or push tower [2232]. — same command
- Skirmish: `fightMoves` never called in 69.6% of 3,140 Ultimate-ready thinks (retreating 55%, on a scoring run 21%, lane position 15%). Measured here — `node probe.js skirmish 3 normal`

**Does a team call override a retreat?** No.
- The retreat (steps 4-5) comes before every use of the call (steps 7, 15, 16, 17). Code fact — [game.js:2117-2131, 2137, 2189-2191](/home/user/PokeRift/js/game.js)
- The team layer does not hand boss, push, gathering, defend, 2 v 1 or gank calls to a Pokémon in mode `back`: `healthy()` requires `!(m.ai.mode === 'back')`. `hillCalls` calls every living CPU regardless. Code fact — [game.js:1861, 1918-1922, 1933, 1938, 1953, 1604-1607](/home/user/PokeRift/js/game.js)
- What a call does override: a `boss` call comes before target choice, the fight gate and the "outnumbered" check (step 7 before 8-10), unless an enemy is within 300; `C.push` switches off the "three out of sight, keep to your half" rule; any call switches off the shop and the jungler's camps. Code fact — [game.js:2137, 2223, 2217, 2225](/home/user/PokeRift/js/game.js)

**Other consequences of the order.**
- A dodge returns before `supportCast`, the retreat update and the health history, and sets the next think to after the wind-up. Code fact — [game.js:2102, 2281](/home/user/PokeRift/js/game.js)
- The go call (step 16) cuts off loot, berry, orb, score, shop, camps and lane position: in King of the hill, where every living CPU has that call, those steps are unreachable. Code fact — [game.js:2190, 1606](/home/user/PokeRift/js/game.js)
- In mode `back` the destination is always the base (or a berry or orb on the way); the "outnumbered" branch, by contrast, falls back to its own tower. Code fact — [game.js:2123, 2171-2173](/home/user/PokeRift/js/game.js)
- The walk home goes round enemy towers only: `route(..., shy)` builds its avoid-list from enemy structures (`shyOf`), and A* adds `SHY.cost` per cell inside it. Enemy Pokémon are not in that cost. Code fact — [game.js:1349, 1336, 2083](/home/user/PokeRift/js/game.js)

### Inferences
- **Coins unspent (weak spot 3)** is mostly structure, not thresholds. The shop competes with nothing: it is a gate at the bottom of the list, closed by any call. The numbers in the gate (400 coins, 180 ticks, 600 ticks) block under 10% of the eligible thinks; the order and `!C` block over 80%. Tuning those numbers cannot move it much.
- **Ultimate ready and unused (weak spot 2)** has two structural parts. (a) For about three quarters of the ready time no enemy is near, and no rule ever makes "I have my Ultimate" a reason to go anywhere; it only raises `fightPow` by a fifth. (b) When an enemy is in range, the rule is asked about one target, in some branches only, after a per-think die. Part (b) is about 15% of ready thinks on the Rift, and about a third of it looks recoverable by asking `ultNow` about every enemy in range from every branch. Part (a) needs an intent, which the cascade has no place for.
- **Caught alone (weak spot 1)**: the retreat reacts to enemies in sight within 450 to 700 and to health; nothing estimates when unseen or distant enemies will arrive, apart from the all-or-nothing "three missing for 10 s" rule. Once retreating, it walks the tower-avoiding path to base without regard to where the enemies are, and recalls (three seconds standing still) as soon as none is in sight within 650. That fits the doc's finding that half of those caught alone are already retreating, but I did not measure the cause.
- **King of the hill (weak spot 4)**: time on the ring is not something any rule scores. It falls out of the retreat latch (28% of thinks) and of the fight rules. The ring (x 1620 to 1980) overlaps both front towers' reach (to 1660 and from 1940; with `SHY.pad`, to 1700 and from 1900: measured with `hillgeo.js`, no match played), so the fight gate's tower clause refuses fights on the far fifth of the ring.
- **Duel and Survival (weak spots 7, 8)** are handled by mode flags woven through the one function (`duel` 9 times, `hold` 4, `S.mode` 5 in lines 2065-2244), not by a different order of rules.

### Gaps
- I did not trace individual knock-outs, so the link between the retreat path and "caught alone" is an inference.
- The probe's Rift sample is two matches on one seed pair; the shares would move with more.
- I did not measure how much of a tick the CPU logic costs, only the whole engine: 0.8 to 1.2 ms a tick on the Rift (5 v 5) and about 0.26 ms on Skirmish (3 v 3) on this shared machine, with the probe attached. The frame budget is 16.7 ms.

## 2. Which decisions already compare scored alternatives, which are single thresholds, and where are the same quantities computed several times?

### Takeaway
In standard terms the per-Pokémon logic is a priority-ordered rule list (a decision list, or a behaviour tree's fallback node written as one function) with a two-state machine (`lane`/`back`) inside it, and a handful of small utility choices embedded (whom to hit, which move, which gank target). The team layer is the only real utility selection among goals, with commitment. Nothing searches ahead except the A* path. "How strong", "how hurt", "under a tower", "can I finish it" and "in reach" each exist in five or more slightly different formulas.

### Cited Findings

**Already scored (best of several).**
- Whom to fight: lowest of `distance + 260*healthFraction − 200 (can be finished by burst) + TGT_CLS[class] + 220 (under its tower) − 80 (already my foe) − HILLCPU.first (on the ring)` over enemies in sight within 520. A weighted sum with a stickiness bonus. Code fact — [game.js:2142-2146, 2056](/home/user/PokeRift/js/game.js)
- Which move (`fightMoves`): highest value among at most two ready moves; the values are tiers written as numbers (knock-out 3.5, heal 3, shield 2.6, status 2.4, haste 2.4 or 2, power-up 2.2, damage `1 + min(1, est/left)`, blink 1, hex on a minion 0.8). Only the damage tier is continuous. Code fact — [game.js:2376-2388](/home/user/PokeRift/js/game.js)
- Team plan (`bestPlan`): each boss and each lane gets a multiplicative score (value × personality × phase × guard × distance × levels lead, plus hashed noise); the best at or above `CALL.min` wins. Code fact — [game.js:1972-2003](/home/user/PokeRift/js/game.js)
- Jungler's gank target: lowest of `distance + 600*healthFraction − 300 (on our half) − 200 (near our tower)`. Code fact — [game.js:1962](/home/user/PokeRift/js/game.js)
- Upgrade pick (`moveWorth`, `cpuPick`): two options valued, the better taken, a random one 20% of the time. Code fact — [game.js:885-892](/home/user/PokeRift/js/game.js)
- Lane to push, split lane (`pushLane`, `splitter`), Aid's target, who answers a call (nearest first), and `assignRoles` (every permutation tried). Code fact — [game.js:1864-1868, 2019-2028, 479-495](/home/user/PokeRift/js/game.js)

**Single thresholds or fixed conjunctions.**
- Retreat: six "or" conditions, each a threshold. Code fact — [game.js:2113-2115](/home/user/PokeRift/js/game.js)
- Fight or not: one inequality plus a tower clause. Code fact — [game.js:2160](/home/user/PokeRift/js/game.js)
- Outnumbered (ratio 2), back off (ratio 1.15 or 0.2 of health), dive (0.25, 0.5), finish under a tower (0.15). Code fact — [game.js:2152-2154, 2170, 2180](/home/user/PokeRift/js/game.js)
- `ultNow`: five ordered tests (two or more caught; shield soaks it; 90% of what is left; below 70% and a fifth; 30% in a fight taken up). Code fact — [game.js:2353-2357](/home/user/PokeRift/js/game.js)
- `supportCast`, `cpuItem` (one boolean formula per item), the shop gate, `dodge` (a probability), scoring (`want` is a formula, then a gate). Code fact — [game.js:2403-2409, 801-806, 2219, 2274, 2202-2208](/home/user/PokeRift/js/game.js)

**Planner or state machine.**
- `S.plan[team]` is a small state machine (none, boss, push, defend, go, stage) with an expiry `until`; a new plan is chosen by score only when there is none. Code fact — [game.js:1892-1911](/home/user/PokeRift/js/game.js)
- `A.mode` is a two-state machine with hysteresis (in at the triggers, out at 95%). Code fact — [game.js:2107-2117](/home/user/PokeRift/js/game.js)
- `estDmg`, `burst`, `mvEst` are a one-step forward model of damage, used as inputs to rules. Code fact — [game.js:2031-2046, 2326](/home/user/PokeRift/js/game.js)
- The only search is `findPath` (A* on the wall grid). Code fact — [game.js:1325-1343](/home/user/PokeRift/js/game.js)

**The same quantity, several formulas.**
- *Strength balance*: `fightPow` sums with three cut-offs (fight: `×nerve` against 0.85 of a blend; retreat: 1.4; outnumbered and diver: 2); one-on-one `fightPow` ratio 1.15; `effHp` ratio 0.8 for turning on a chaser; health-fraction gap 0.2; level gap 2; `teamPower` (a different formula: level + 0.6 per item tier + 1.5 for a ready Ultimate) for power spikes; and head counts (`up − foesUp`, `foes.length > up + 1`, `allies + 1 > guards`). Code fact — [game.js:2098-2101, 2115, 2160, 2170, 2180, 2129, 2114, 2013, 1996, 1900, 2207](/home/user/PokeRift/js/game.js)
- *Enemies near*: radii 700, 650, 600, 520, 450, 420, 400, 300, 260 in `aiInput0` alone; `cpuItem` scans again with 700/500/450/330/280; `supportCast` 420; `underFire` `range + r + 50`; the team layer 900, 1100, 1400. Code fact — [game.js:2086, 2096, 2105, 2113, 2119, 2123, 2137, 2142, 2170, 794-806, 2404, 2363, 1982, 2025, 2011](/home/user/PokeRift/js/game.js)
- *Under an enemy tower*: `towerAt(x, y, pad)` with pad 0 or `SHY.pad`; `towerNear` with +20; `twOn` with +30; `cpuItem` inline with +30; `cover()` with `SHY.pad` and the enemy base +20; three inline copies in `teamCalls` with +40; `underFire` with no distance test. Code fact — [game.js:2089, 809, 2090, 792, 2148-2149, 1941, 1948, 1961, 2364](/home/user/PokeRift/js/game.js)
- *How hurt*: the doc says health always means health after burn and poison, and `hpF` does (`effHp`), but raw `hp` is used in `urgent` (2069), `healthy()` (1861), `skCalls` (1482), `escape` (2263), `pushTower` (2426), the gank test (1960), `cpuItem` for the enemy (803, 804), the chaser sort (2127, 2174) and the orb contest (2200). Code fact — [game.js lines as listed](/home/user/PokeRift/js/game.js); [DESIGN.md:227](/home/user/PokeRift/docs/DESIGN.md)
- *Can it be finished*: `effHp + shield < burst` (target score 2143, `cpuItem` 799); `mvEst >= left` (2385, 2396); `est >= left*0.9` in `ultNow` (2355) against `est*0.9 >= left` in `finisher` (2397), which are opposite margins; and the health-fraction stand-ins 0.15 (2154) and 0.25 (2152). Code fact — [game.js lines as listed](/home/user/PokeRift/js/game.js)
- *In reach*: `range + r + 40` (2127, 2174), `dist − r < range + 8` (2132, 2183), `range + r + 60` (2154), `range + r + 10` (2419, 2429), `max(foe.range, 120) + r + 110` (2164) against `max(foe.range, 120) + 180` (2180). Code fact — [game.js lines as listed](/home/user/PokeRift/js/game.js)
- *Copied code*: the lane-progress score `(core ? 5 : o)*2 − hp/mhp` three times (1866, 1999, 2026); "nearest N healthy, by distance, then id" five times (1918, 1920, 1921, 1922, 1933); the basic-attack estimate twice (2043, 2417). Code fact — [game.js lines as listed](/home/user/PokeRift/js/game.js)

### Inferences
- The duplicated formulas are the natural list of "considerations" a restructure would compute once: strength balance, danger here, hurt, finishable, in reach, under a tower. They already exist; they are just not shared.
- The scored choices all pick *among targets or moves inside a behaviour*. The choice *between behaviours* (fight, retreat, shop, objective, farm) is entirely by order. That is the one place where the structure, not the numbers, decides.
- The `ultNow` and `finisher` margins disagreeing (0.9 on opposite sides) looks unintended; it is small, but it shows what copies drift into.

### Gaps
- I did not check whether any of the formula differences is deliberate (a wider radius for retreat than for fighting plausibly is).

## 3. How much state and commitment does a CPU have, where can it flip-flop, and where is it locked in too long?

### Takeaway
A CPU carries very little intent: one two-valued mode, a soft target id, and four timers. "Fight or not" is re-decided from nothing every think with no hysteresis, and it does oscillate; the retreat is the opposite, a latch that holds to 95% health whatever happens. Team plans commit for up to 50 s and are never compared with a better option while they last.

### Cited Findings

**Everything in `u.ai`.**
- Set at creation: `D` (the difficulty row, by reference), `think`, `mode: 'lane'`, `scoreAt`, `inp`, `jungle`, `side`. Code fact — [game.js:378](/home/user/PokeRift/js/game.js)
- Set by `assignRoles`: `role`, `ln`. By the shop: `build`. Code fact — [game.js:494, 297](/home/user/PokeRift/js/game.js)
- Set while thinking: `mode` (`lane`/`back`), `foe` (target id), `fT` (tick a fight with a Pokémon was last taken up; read only by the X Attack rule), `jungle` (tick until which it stays at a camp), `shopT` (no new shop recall before this tick), `hs` (health two seconds ago), `dseen` (the wind-up last judged for a dodge), `recall`, `lnNow`, `inp` (the input kept between thinks). Code fact — [game.js:2107-2116, 2146, 2295, 2231, 2220, 2108, 2273-2274, 2072, 2074](/home/user/PokeRift/js/game.js)
- Set by the team layer: `call` (wiped and rebuilt every 30 ticks), `gank`/`gankT` and `rot`/`rotT` (a target kept for `CALL.gankFor`, 12 s). Code fact — [game.js:1913, 1940-1955](/home/user/PokeRift/js/game.js)
- Team state in `S`: `plan[team]` (with `until`, `ping`, `trade`), `den[team]` (a den left alone for 20 s), `behind[team]`, `ping[team]`. Code fact — [game.js:1891-1911](/home/user/PokeRift/js/game.js)

**Where it can flip-flop.**
- The fight gate has no memory: the only stickiness is 80 points in *whom* to hit, not in *whether*. Code fact — [game.js:2143, 2160](/home/user/PokeRift/js/game.js)
- Its inputs jump: `fightPow` ×0.85 when both moves are on cooldown, ×1.2 while the Ultimate is ready (so a Pokémon that has just used everything reads itself as 29% weaker); teammates count 0.75 inside 600 and 0 outside; ×1.4 inside its own tower's reach; the tower clause switches as the standing spot crosses a tower's padded reach. Code fact — [game.js:2051-2052, 2095-2100, 2148-2149](/home/user/PokeRift/js/game.js)
- Measured here, the Rift: 1,229 times a CPU took up the fight at line 2160; 864 times it stopped fighting a foe that was still its chosen one while not retreating; in 459 of those it took the fight up again within 90 ticks. Skirmish: 1,007 / 646 / 271. King of the hill: 524 / 352 / 160. (A dodge think counts as a stop: 9% to 14% of the stops, by map.) — `node probe.js rift 2 normal`, `skirmish 3 normal`, `hill 2 normal`
- Measured here, what goes with a stop: the foe stood within an enemy tower's reach at 35.3% of stops on the Rift against 12.5% of the thinks that kept fighting (Skirmish 40.2% against 17.2%). Both moves on cooldown: 37.4% against 28.3% (Skirmish 50.9% against 41.1%); the cooldown flag had just turned on at 6.7% of stops against 3.0%. After a stop the think ended at lane position (40.4%), back off (21.9%) or outnumbered (6.1%). — same commands
- `healthy(m, k)` has no margin: a Pokémon at a boss that dips under 55% loses the call at the next half second and gets it back above 55%; the party is re-picked by distance each time. Code fact — [game.js:1861, 1913-1918](/home/user/PokeRift/js/game.js)
- `S.behind` is recomputed every half second from three thresholds with no margin, and it changes the personality's `engage`, `lead`, `def`, `gankHp` and `trade`. Code fact — [game.js:1891, 1854-1855, 1858](/home/user/PokeRift/js/game.js)
- The plan noise is re-drawn every 30 ticks (`(S.t / CALL.every) | 0` is in the hash) and `bestPlan` is asked every 30 ticks while there is no plan. Code fact — [game.js:1860, 1906](/home/user/PokeRift/js/game.js)

**Where it is locked in.**
- Mode `back` ends only above 95% health (or on a knock-out). Teammates arriving, the enemy leaving, a heal to 80%: none of it is looked at. The one exception keeps the mode: turning on a lone, weaker chaser. Code fact — [game.js:2107, 2129](/home/user/PokeRift/js/game.js)
- Measured here: 34.0% of the thinks in mode `back` on the Rift were at 60% health or more (Skirmish 32.9%, King of the hill 14.6%); 15.0% were in the base. Retreating is 23.7% of all thinks on the Rift, 36.8% on Skirmish, 28.4% in King of the hill. — `node probe.js ...`
- A plan is replaced only when it is dropped: `bestPlan` runs only `if (!P)`. A push or a boss lasts up to `CALL.pushFor`/`bossFor` (50 s) unless a drop rule fires. Code fact — [game.js:1900-1906, 1832](/home/user/PokeRift/js/game.js)
- A camp is kept for 420 ticks; a gank or 2 v 1 target for 720. Code fact — [game.js:2231, 1832](/home/user/PokeRift/js/game.js)
- Between thinks the input is replayed: the walking direction is not re-aimed for up to 27 ticks on Easy. Code fact — [game.js:2070, 335](/home/user/PokeRift/js/game.js)

### Inferences
- Half of the stops at the fight gate being reversed within a second and a half is a real oscillation, and the tower clause is its clearest correlate. A gate with a margin (take up at one ratio, give up at a lower one) is the standard cure; today there is nowhere to put it, because "I am fighting X" is not stored.
- The cooldown discontinuity in `fightPow` is a smaller contributor than I expected from reading (the flag had just turned on at only about 7% of stops).
- Noise plus a threshold plus repeated asking means the first candidate to cross wins: a plan with a base score of 0.33 or more passes `CALL.min` 0.4 within a few seconds on Normal and Hard. The effective threshold there is nearer 0.32 than 0.4, and on Easy it is exactly 0.4.
- The per-think Ultimate die behaves the same way: Easy's 0.4 becomes about 92% over five thinks in a row, so `DIFF.ult` is a delay, not "40% of its chances", wherever the chance lasts.
- The retreat latch and the missing fight memory are the same flaw seen from two sides: commitment is not a designed property, it is whatever each rule happened to get.

### Gaps
- I did not measure how often the boss party or `S.behind` actually flips; those two are read from the code only.
- "At 60% health or more while retreating" includes the last second in the base; I did not separate it exactly.

## 4. Inventory of the constants that steer CPU behaviour

### Takeaway
About 530 numbers steer the CPUs (between 450 and 600 depending on what is counted). About 150 sit in named tables; about 380 are inline literals, 145 of them in `aiInput0`. Only the named tables can be changed by a tuner without editing the source.

### Cited Findings

**Counts.**
- Mechanical count over the 567 code lines of the CPU functions: 1,029 numeric literals; 592 once 0, 1, array indexes, loop headers and sentinels are dropped (a time such as `12 * 60` counts twice). Measured here — `node count.js /home/user/PokeRift/js/game.js`
- My hand count: named tables 151; `aiInput0` about 125 decision numbers and 20 arrival tolerances; the other per-Pokémon functions about 160; the team layer about 77. Total about 530. Code fact, counted by hand from the lines below — [game.js](/home/user/PokeRift/js/game.js)
- `tests/load.js` exposes `G.get(name)`, which evaluates a name inside the engine's context, so a tuner can change `G.get('CALL').min` in place today. Inline literals cannot be reached that way. Code fact — [load.js:9-15](/home/user/PokeRift/tests/load.js)
- `u.ai.D` is the `DIFF` row itself and the code tests identity (`S.dif[team] === DIFF.easy`), so `DIFF` must be changed in place, not replaced by a copy. `scoreAt` is copied into `u.ai` at creation with 0 to 11 added. Code fact — [game.js:378, 1860, 1937, 1973](/home/user/PokeRift/js/game.js)

**Named tables (151 numbers).**

| Table | Line | Entries | Read at |
|---|---|---|---|
| `DIFF` | 334-338 | 27 (+1 flag): `think` 22/12/5; `err` 0.35/0.15/0.03; `engage` 0.75/1/1.15; `scoreAt` 30/20/14; `ult` 0.4/0.75/1; `dodge` 0/0.3/0.7; `dmg` 0.85/1/1; `resp` 1.25/1/1; `counter` 0/1/2; `item: false` on Easy | 2071; 1133; 2101; 378; 2374, 2397; 2102, 2274, 2285; 542, 2035; 1011; 267; 790 |
| `CALL` | 1832-1834 | 23: `every` 30, `pushFrom` 7×3600, `party` 4, `bossR` 3200, `bossHp` 0.55, `pushHp` 0.45, `bossFor` 3000, `pushFor` 3000, `gankFor` 720, `gankR` 1500, `defendR` 2600, `noise` 0.16, `min` 0.4, `boss` {legend 1.25, snorlax 0.9, dragon 0.8}, `splitFrom` 4×3600, `afterBoss` 1500, `tradeFor` 1800, `mia` 3, `miaT` 600, `denFor` 1200, `stage` 1200 | 1886-2028, 2223 |
| `PERS` | 1843-1849 | 62 (+2 flags) over five rows: `boss`, `early`, `late`, `push`, `latePush`, `lead`, `lateLead`, `pushFrom`, `engage`, `gankR`, `gankHp`, `def`, `need`, `trade`, `spike`, `lateSpike`, `rot`; flags `split`, `afterBoss`. `steady` (11) is only for old saves | 1979, 1988, 1993-2000, 2101, 1954-1960, 1931-1933, 1941-1945, 1914 |
| `UTIL` | 883-884 | 21 (upgrade worth by move kind and class) | 888 |
| `HITS`, `ULT_HITS` | 2325 | 3 + 4 (hits that usually land) | 2326 |
| `TGT_CLS` | 2056 | 4: Attacker −50, Speedster −40, Supporter −70, Defender 90 | 2143 |
| `HILLCPU` | 1603 | 3: `hold` 420, `back` 0.28, `first` 200 | 2079, 2111, 2144 |
| `SHY` | 1348 | 2: `pad` 40, `cost` 3 | 1349, 1336, 2149, 2163-2164, 2183 |
| `PING` | 1873 | 2 that steer CPUs: `defendFor` 1800, `goFor` 900 | 1897-1898 |

- `CALL.pushFrom` and `CALL.gankR` are never read (the personalities' own fields replaced them). Measured here — `grep -c "CALL\.pushFrom\|CALL\.gankR" js/game.js` gives 0 uses outside the table
- `CARRY` (2305), `BI_CLS` (63) and `ROLE_FIT` (453) are tables of kinds, not of tunable numbers. Code fact — [game.js:2305, 63, 453](/home/user/PokeRift/js/game.js)

**Inline literals in `aiInput0`, by decision** (line: values).

| Decision | Line: literals |
|---|---|
| Think timing | 2069: 0.5 (health), 2 (ticks since hit) · 2071: 6 (jitter) · 378: 20 (first think), 12 (`scoreAt` spread) |
| What it perceives | 2086: 700 (enemies in sight) · 2095, 2096: 600 (teammates, enemies around) · 2090: 30 (tower pad) |
| Strength | 2099: 0.75 (a teammate's weight) · 2100: 1.4 (own tower) |
| Finishing a score | 2105: 420, 0.35, 0.12 |
| Retreat, in | 2113: 0.3 (lost in 2 s), 0.7, 450 · 2114: 0.28, 0.14 (per carry), 0.45, 0.1, `> 1` enemies, 0.6 (tower aiming), 0.5, 2 (levels), 450 · 2115: 0.5, 1.4, 450 · 2108-2109: 120, 100 (ticks of history) · 2110: 0.9 (duel) |
| Retreat, out | 2107: 0.95 |
| While retreating | 2119: 650 · 2120: 90 · 2122: 110 (orb), 420 (berry) · 2123: 300, 260 · 2127: 40 · 2129: `=== 1`, 0.8, 900 |
| Boss call | 2134: 650 · 2135: `< 2`, 0.5, 420 · 2136: 0.7 · 2137: 300 |
| Whom to fight | 2142: 520 · 2143: 260, 200, 220, 80 · 2144: 0.5, 20 |
| Towers | 2152: 0.5, 0.25 (dive) · 2154: 0.15, 60 (finish) · 2156: 4 (energy), 90 · 2164: 4, 120, 110, 50 · 2149: 20 |
| Fight gate | 2159: 2 · 2160: 0.8, 0.2, 0.85 |
| Outnumbered | 2170: 2, `> 1`, 400 · 2171: 450 · 2172: `> 1` · 2173: 80, 30 · 2174: 40 |
| Back off | 2180: 120, 180, 0.2, 1.15 · 2181: 300 |
| Poke | 2183: 8 |
| Duel, Survival | 2132: 30, 8 · 2185: 60, 0.8 · 2186: 950 · 2187: 0.8 |
| Calls | 2190: 160, 120 · 2191: 700 |
| Loot, berry, orb | 2193: 650 · 2194: 40 · 2196: 0.7, 380 · 2197: 300 · 2199: 340 · 2200: 30, 0.8 |
| Scoring | 2202: 0.45, 0.55, 0.6 · 2203: 6 · 2204: 0.6 · 2205: 520, 10 · 2207: 380, 0.6 · 2208: 4, 1000, 30 · 2209: 40, 60 |
| Shop | 2217: 45×60 · 2219: 400, 180 · 2220: 600 |
| Own half | 2240: 100 |
| Camps | 2225: 0.7, 0.3 · 2231: 520, 600, 420, 0.7, 0.3 |
| Lane position | 2236: 100, 130, 50 · 2237: 160 · 2238: 120 · 2239: 40 · 2241: 50, 24 |
| Walking tolerances | 2081: 24, 2 · 2082: 12 · 2085: 20 · the 4s, 10s and 30s passed to `go` |

Code fact — [game.js:2065-2244](/home/user/PokeRift/js/game.js)

**Inline literals in the other per-Pokémon functions.**

| Function | Line: literals |
|---|---|
| `fightPow` | 2050: 0.1 (per level), 0.03 (per item tier) · 2051: 1.2 (Ultimate ready) · 2052: 45, 45, 0.85 |
| `burst`, `estDmg` | 2043: 2 basics; 30, 2.6 and 2033-2038: 1.25, 0.7, 1.2, 1.15, 1.05 mirror the game's own damage rules and must follow them, not be tuned |
| `ultNow` | 2353: `>= 2` · 2355: 0.9 · 2356: 0.7, 0.2 · 2357: 0.3, 0.25 |
| `ultCatch` | 2330: 120 · 2332: 1.6 · 2337: 60, 64, 24 |
| `fightMoves` | 2378: 0.7, 0.9, 3 · 2379: 2.6 · 2380: 2.4, 30, 2 · 2381: 5000, 150, 90, 2.2 · 2383: 2.4, 0.8 · 2384: 40, 1 · 2385: 3.5, 1, 1 |
| `finisher` | 2397: 0.9 |
| `supportCast` | 2404: 420 · 2407: 240, 0.6, 240 · 2408: 0.5, `>= 2`, 0.3 |
| `underFire` | 2362: 80, 50 · 2363: 50 |
| `fightAt`, `fight` | 2292: 100, 40, 40, 4, 30 · 2294: 100 · 2297: 100, 30, 80 · 2298: 120 · 2299: 40, 40, 50, 40, 120 |
| `aimAt` | 2312: 40, 10, 18, 0.6, 0.8 |
| `escape` | 2255: 380 · 2261: 320, 2 · 2263: 0.7 |
| `dodge` | 2270: 70, 40, 40, 50, 40 · 2273: 4 · 2276: 100, 12 · 2277: 12 · 2278: 60, 64 · 2279: 40, 20, 16 · 2281: 4 · 2284: 4, 8 · 2286: 20, 2 |
| `lanePoke` | 2413: 60 · 2416: 600 · 2417: 1.6 · 2418: `>= 3`, 0.2, 5000 · 2419: 10 |
| `pushTower` | 2425: 260 · 2426: 60, 0.6 · 2427: 100, 0.8, 50, 40 · 2428: 14 · 2429: 10 |
| `nearestCamp` | 2435: 500, `< 2`, 9, 1100 |
| `cpuItem` | 792: 0.8, 30 · 791: 30 · 795: 80 · 796: 700 · 797: 120 · 798: 220 · 799: 40, 330, 0.35 · 801: 0.45, 450, 0.2 · 802: 0.6, 450, 0.9 · 803: 120, 0.3, 0.75, 30 · 804: 450, 0.5, 500, 0.3, 0.4 · 805: 500, `>= 2` · 806: 280, 0.4, 0.5 · 809: 20 |
| `cpuBi` | 779: 2, `n/2` · 780: 100 |
| `moveWorth`, `cpuPick` | 887: 1.2 · 888: 60 · 889: 0.5 · 892: 0.2 |
| `cpuBuild`, `foeRead` | 271: `tank*2` · 272: `sts*2` · 273: 3, 1 · 284: `kos >= 3`, 2 · 285: 2 · 288: `>= 2` |
| `route` | 1364: 90 (ticks before a new path) · 1368: 8 (cells looked ahead) |
| `skCalls`, `hillCalls` | 1482: 0.55 · 1483: `>= 2` · 1606: 37, 120, 60, 53, 100, 50 (where each stands on the ring) |

Code fact — [game.js, lines as listed](/home/user/PokeRift/js/game.js)

**Inline literals in the team layer.**

| Function | Line: literals |
|---|---|
| `behindNow`, `PERS_BEHIND` | 1855: −1.5, 3, 10 · 1854: 1, 2, 0, 0.55, 2, 1.2 |
| `teamCalls` | 1890: `>= 2` (two down) · 1900: `< 2`, `+ 1` · 1910: 3 · 1911: 240, 30 · 1917-1918: 1500 · 1921: 0.5, 2 · 1922: 0.4 · 1927: 150 · 1928: 3, 0.4 · 1932: `>= 1` · 1933: 0.5 · 1938: 0.6 · 1941: 400, 40 · 1947: 900 · 1948: 40 · 1953: 0.5 · 1954: 400 · 1959: half the lane · 1961: 40 · 1962: 600, 300, 700, 200 |
| `bestPlan` | 1973: 0.6, ±2 · 1978: 2, 3 · 1979: 0.4 · 1982: 900, `>= 2`, 2 · 1985: 900, 4 · 1986: 2 · 1988: 0.8, 0.15, 0.3, 12000, 0.08, 0.15 · 1995-1996: 1.15, 1, 0.85, 0.9, 0.75, 0.7 · 1999: 5, 2, 0.6, 0.8 · 2000: 0.1 |
| `denLost` | 2009: 0.4 · 2010: 900 · 2011: `>= 2`, 1400 |
| `teamPower` | 2013: 0.6, 1.5, 0.75, 0.3 |
| `splitter`, `pushLane` | 2024: 0.6 · 2025: 1100, `>= 2` · 2026, 1866: 5, 2 |

Code fact — [game.js, lines as listed](/home/user/PokeRift/js/game.js)

**Fixed by the owner, so not for tuning:** `DIFF.dodge` 0.3/0.7; `DIFF.dmg` 0.85 and `item: false` on Easy; the `foe.k !== 'mon'` test in `ultNow` (2350) that keeps Ultimates off minions and small camps; the surrender (`MERCY`), bounty and XP catch-up numbers. Code fact — [00_brief.md](/home/user/PokeRift/research_notes/PokeRift%20CPU%20logic%20algorithm%20options/00_brief.md); [game.js:334-338, 2350](/home/user/PokeRift/js/game.js)

### Inferences
**The twenty I would expect to matter most**, chosen by how many thinks pass through them (the exit shares in section 1) and by which weak spot they touch. This is a judgement, not a measurement.

1. `DIFF.think` 22/12/5 (334-337) and its jitter 6 (2071): every rule runs at this rate.
2. The fight gate: 0.85 and the 0.8/0.2 blend (2160).
3. `DIFF.engage` (335-337) × `PERS.engage` (1844-1848), multiplied at 2101.
4. A teammate's weight 0.75 (2099) and the 600 radius (2095, 2096).
5. Own-tower multiplier 1.4 (2100).
6. `fightPow`: 0.1 per level (2050). It is also the lever behind one-sided matches, since a level lead reads as strength. With it 0.03 per item tier, 1.2 and 0.85 (2050-2052).
7. Retreat floor 0.28 + 0.14 × carry (2114).
8. Retreat with two enemies in sight: 0.45 (2114).
9. Retreat from a stronger side: 0.5, 1.4, 450 (2115).
10. Return to the lane at 0.95 (2107).
11. Outnumbered: ratio 2, distances 400 and 450 (2170-2172, 2159).
12. Whom to hit: 260, 200, 220, 80, radius 520 (2142-2143) and `TGT_CLS` (2056).
13. Sight radius 700 (2086).
14. `ultNow`: 0.9, 0.7 with 0.2, 0.3, 0.25 (2355-2357), with `DIFF.ult`.
15. The shop: 400, 180, 600, 45×60 (2217-2220).
16. `CALL.min` 0.4 with `CALL.noise` 0.16 (1833).
17. `CALL.bossFor` and `pushFor` 3000 (1832): how long a plan holds.
18. `CALL.bossHp` 0.55, `pushHp` 0.45, `party` 4 (1832), with the `healthy` literals 0.4 to 0.6 (1921-1953).
19. The reasons to push: 1.15, 1, 0.85, 0.9, 0.75, 0.7 (1995-1996), with `PERS.push`, `lead`, `spike`.
20. `CALL.mia` 3 and `miaT` 600 (1834).

Next in line: `HILLCPU.hold` 420 and `back` 0.28 (1603); the tower rules 0.6, 0.25, 0.5, 0.15 (2114, 2152, 2154); the camp timer 420 (2231); `scoreAt` and the `want` formula (2202) on Skirmish.

- Section 1 says items 14 and 15 are capped by structure: the numbers there can move little while the order stays.
- For an automated tuner the practical first step is hoisting the inline numbers it should reach into a table; until then 70% of the steering numbers are out of its reach.

### Gaps
- The inline lists are from one careful reading plus the script; a number or two may be mis-assigned to a neighbouring line. `count.js -v` prints the literals per line for checking.
- I did not test the sensitivity of any constant. The top twenty is reasoning from structure.

## 5. How testable and explainable is the current structure, and what would a scored form gain or lose?

### Takeaway
The staged-moment tests are a good fit for the rule list and would mostly survive a restructure that keeps the function names, because they assert directions and targets, not internals. The golden master is a tripwire, not a judge of quality: it was re-recorded in four of the last six releases, but it is an exact oracle for a refactor that should change nothing. What is missing today is any record of *which rule fired*.

### Cited Findings
- `tests/cpu.test.js` has 36 tests, 278 assertions and 62 staged thinks. `X.think(m)` sets `m.ai.think = 0`, calls `aiInput0` directly (so `cpuItem` is not in it) and reads the input: the sign of `mx`, `target`, `basic`, `cast`, `recall`. Code fact — [cpu.test.js:10-25](/home/user/PokeRift/tests/cpu.test.js)
- The tests also assert state: `ai.mode` 21 times (always `'lane'` or `'back'`), `ai.foe` 9 times, `ai.call` 42 times across cpu and rift tests. Measured here — `grep -o "ai\.mode" tests/cpu.test.js | wc -l` and the like
- Some tests pin a threshold exactly: "at 31% it stays, at 31% with a poison that will take 10% it goes". Code fact — [cpu.test.js:53-55](/home/user/PokeRift/tests/cpu.test.js)
- They reach these internals by name: `aiInput0`, `fightPow`, `burst`, `estDmg`, `mvEst`, `ultNow`, `ultCatch`, `supportCast`, `finisher`, `fightMoves`, `lanePoke`, `cpuNext`, `cpuShop`, `cpuPick`, `moveWorth`, `splitter`, `denLost`, `missing`, `hillCalls`, `teamCalls`, `route`, `cuts`. Measured here — `grep -o "get('[A-Za-z0-9_]*')" tests/cpu.test.js | sort | uniq -c`
- The golden master is 14 Skirmish matches, each reduced to a hash of every event and the final state; "any change to the rules, however small, changes the hash". Code fact — [digest.js:1-22](/home/user/PokeRift/tests/golden/digest.js)
- `tests/golden/skirmish.json` changed in v57, v58, v59 and v60, and not in v61 or v62. Measured here — `git show --stat 403172c3 5e28bc5d c05bfea9 c629a695 e9a8e538 951b0760 -- tests/golden/skirmish.json`
- The Rift and the three modes have no recorded hash: `tests/save.test.js` checks that a restored match plays like the original, not that either plays as before. `digest()` already accepts a `map` field. Code fact — [save.test.js:20-38](/home/user/PokeRift/tests/save.test.js); [digest.js:14](/home/user/PokeRift/tests/golden/digest.js)
- Random draws inside the CPU code: the think jitter (2071), dodge (2274, 2285), the Ultimate die (2374, 2397), a move on a crowd of minions (2418), upgrade picks (892), aim error (1134). Any reordering of these changes every later draw in the match. Code fact — [game.js, lines as listed](/home/user/PokeRift/js/game.js)
- The main think function grew from 104 lines and 22 exits at v56 to about 180 lines and 28 exits at v62; the block from `aiInput` to the save code from 182 lines (18 KB) to 380 (39 KB). Measured here — `git show <commit>:js/game.js` for a066e26f to 951b0760, counted with awk
- The design doc mirrors the rules one to one, in the same order of topics as the code. Code fact — [DESIGN.md:223-358](/home/user/PokeRift/docs/DESIGN.md)
- Nothing records which exit a think took. To get the table in section 1, I had to tag the 28 returns from outside. Code fact — [game.js:2065-2244](/home/user/PokeRift/js/game.js)

### Inferences
**What the present form is good at.** Each rule is one or two lines under a comment in plain words; a test stages the moment and reads the direction; hard guarantees ("never fights under a tower unless...") are true by construction because the gate comes first. A new rule is cheap to add.

**What it is bad at.** The order is implicit in position; a new rule's effect depends on the 20 above it; and trade-offs between behaviours (go home for an item or keep pushing; this fight or that objective) cannot be expressed at all. Each release from v57 to v61 added exits and mode flags to the same function.

**Moving a decision to a scored form would gain:** graded trade-offs between behaviours; one place for commitment (a margin for the current choice); fewer artefacts of order; weights a tuner can reach. **It would lose or cost:** tests that pin one threshold become tests of a whole score and need margins; guarantees must be kept as explicit vetoes above the scores; "why did it do that" changes from "rule 9b fired" to "option A beat option B by 0.07", which needs a dump of scores to stay explainable; more numbers interact, so tuning by hand gets harder even as tuning by machine gets easier; ties must be broken by a fixed order and no new `rnd()` calls may slip in, or saves and the golden master break.

**The usual compromise fits this code:** keep the reactive rules and vetoes (dodge, a tower aiming at it, finishing a score, the finisher, battle items) as ordered rules, and score only the choice between the few behaviours below them.

**On measuring quality.** Since the golden master cannot say whether a change is better, `tools/sim.js --metrics` is the judge, and it is noisy at 6 to 12 matches (the doc compares 18% with 19% over 30 matches). At roughly 30 to 50 s a Rift match on this machine, a tuning loop is expensive on the Rift and cheap on Skirmish (3 to 7 s).

### Gaps
- I did not run the test suite (the brief forbids `npm test`), so "would mostly survive" is from reading 6 of the 36 tests closely and the names of the rest.

## 6. If the owner wanted to restructure with the least risk, what are the natural seams, how big is each, and what would each touch?

### Takeaway
Three changes can be made with no change in play and proven so by the golden master: name which rule fired, lift the sensing preamble into one "considerations" record, and move inline numbers into a table. Behaviour changes then have two small, Rift-only seams (the shop, the team plan) that leave the golden master alone, and two that touch Skirmish (the Ultimate, a scored intent). The line counts below are my estimates.

### Cited Findings
- The preamble at 2074-2101 already computes, once per think, almost every quantity the rules below share: `C`, `hpF`, the lane, `foes`, `twOn`, `buffed`, `carry`, `mates`, `around`, `ownTw`, `myAll`, `theirAll`, `nerve`. It draws no random number. Code fact — [game.js:2074-2101](/home/user/PokeRift/js/game.js)
- Seven closures capture those locals: `go`, `leash`, `towerAt`, `bossJob`, `eF`, `cover`, `canDive`. Code fact — [game.js:2081-2089, 2133-2152](/home/user/PokeRift/js/game.js)
- `A.mode` is read or set on 11 lines of game.js (791, 1861, 2069, 2099, 2107, 2110, 2111, 2113, 2114, 2115, 2117), once in `tools/sim.js` (line 39, the "retreating" metric), and asserted 21 times in the tests. Measured here — `grep -n "A\.mode\|\.ai\.mode" js/game.js tools/sim.js`
- The shop block is five lines with four outside names (`C`, `foes`, `buffed`, `towerAt`). Code fact — [game.js:2217-2221](/home/user/PokeRift/js/game.js)
- `ultNow(S, u, foe, hold)` is already a pure function that returns an aim or null. Code fact — [game.js:2347-2358](/home/user/PokeRift/js/game.js)
- `bestPlan` already builds a list `cand` of `{ s, P }` and returns the best; it is called at one line, only when there is no plan. Code fact — [game.js:2001-2002, 1906](/home/user/PokeRift/js/game.js)
- New fields in `u.ai` are saved as plain data; the golden hash does not include `u.ai`. `DIFF` is among the tables a snapshot points into; `CALL`, `PERS` and `HILLCPU` are not, and need not be, since `S` stores only personality keys. Code fact — [digest.js:17-19](/home/user/PokeRift/tests/golden/digest.js); [game.js:2444, 1858](/home/user/PokeRift/js/game.js)
- A tagged engine reproduced the recorded golden hash, so a refactor that keeps every float and every `rnd()` call in order can be checked the same way. Measured here — `node probe.js check`

### Inferences

| Seam | What changes | Lines touched (estimate) | Play changes? | Golden master | Tests to look at |
|---|---|---|---|---|---|
| A. Say which rule fired | `A.why = <step>` before each of the 28 returns; `sim.js --metrics` prints the shares | 30 in game.js, 10 in sim.js | No | Unchanged | None; a snapshot gains one field |
| B. One considerations record | Lines 2074-2101 become `sense(S, u)` returning a plain object; `aiInput0` destructures it. Later, `supportCast`, `escape`, `finisher`, `pushTower` read it instead of re-scanning | 30 to 40 first; 30 to 50 more for the helpers | No | Unchanged if done exactly | None by name. `cpuItem` runs every tick, so it keeps its own scan or the record is cached per tick |
| C. Numbers into a table | The top 40 or so inline literals to a `CPU = {...}` table; all of them later | 30 for the top 40; about 240 for all | No | Unchanged | None |
| D. One balance function | `myAll`, `theirAll` and the three ratios (0.85, 1.4, 2) in one place with names | 10 to 15 | No | Unchanged | cpu.test.js:58 calls `fightPow` by name |
| E. The shop as a weighed choice | Lift 2217-2221 above the calls and the lane rules, or make "go home to buy" a third value of `A.mode`; let a quiet push call allow it | 15 to 25 | Yes, Rift only | Unchanged (`rift(S)` only) | cpu.test.js:524; rift.test.js "calls" tests if calls change |
| F. Team plan with inertia | `bestPlan` returns its score; line 1906 compares it with the current plan plus a margin; new candidates pushed into `cand`; a margin in `healthy` | 10 to 30 | Yes, Rift only | Unchanged | rift.test.js:102-224 (about 12 tests), cpu.test.js:445-505 (6 tests) |
| G. The Ultimate asked everywhere | A helper that asks `ultNow` about each enemy in sight within range; a bonus in the target score; called at the exits that never ask (2190, 2212, 2232, 2243) | 15 to 30 | Yes, everywhere | All 14 hashes re-recorded (the die at 2374 is drawn at new moments) | cpu.test.js:274 calls `ultNow` directly and stays valid |
| H. Rules as a list | Each of the 26 steps a function `(S, u, K, inp) → inp or null`; the closures take `K`; one loop; a different list per mode replaces the `duel`/`hold` flags | 200 to 250 (all of `aiInput0`) | Not meant to | Unchanged if exact; needs temporary digests for the Rift, hill, duel and Survival | All 36 as a safety net; none should need edits |
| I. A scored intent | `A.mode` grows from two values to a few (farm, fight X, retreat to Y, shop, objective, hold the ring), chosen by score from the record, with a margin for the current one; reactive rules stay above it | 120 to 200 | Yes, everywhere | All 14 re-recorded | The 21 `ai.mode` assertions; the threshold tests at cpu.test.js:42-137; `healthy()` and the sim metric read `mode === 'back'` |

**Order of least risk.** A, B, C and D first: they change nothing and the golden master proves it; A also gives every later change a before-and-after table. Then E and F, which the Skirmish golden master does not see (so add Rift digests with the existing `digest({ map: 'rift' })` before starting). G next. H and I are the real restructure; H is optional if I is done on top of B.

**What each seam buys against the weak spots.** E addresses coins (3). G addresses about a third of the in-range half of the Ultimate problem (2); the other half needs I. F addresses plans held too long and party flicker. I is the only one that gives the fight gate a memory (the oscillation in section 3), lets the retreat end for a reason other than 95% health (1, 4), and gives King of the hill something to score the ring with.

**Risks peculiar to this code.** Step 8 sets `A.foe` even when a later step returns; steps 9a, 9c and 10 reset `A.jungle`; step 12 sets `basic` and `target` and falls through: a rule-list rewrite must keep these side effects in order. The three `rnd()` calls in the fight path (2071, 2374, 2418) must stay in the same order for an exact refactor.

### Gaps
- The line estimates are from reading, not from trying the change.
- I did not design any of these (other researchers cover the techniques); in particular the size of seam I depends heavily on how many intents and considerations are chosen.
- Whether seam B is a net cost or saving on a phone was not measured; it removes repeated scans of `S.mons` and `S.structs`, which are short lists (6 to 10 Pokémon, about 26 structures on the Rift).
