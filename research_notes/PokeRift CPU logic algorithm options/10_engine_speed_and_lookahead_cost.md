# Engine speed and the cost of lookahead (measured on this game's engine)

Status: measurements complete except where a line says "not measured". The phone factors are an assumption, labelled as
such; the published scores beside them are native benchmarks read from search-result summaries, not JavaScript scores.

How to read this file
- "Measured" = run here on 2026-12-06/07 with the scratch scripts in `/tmp/claude-0/s/211508069339/scratchpad/dr/perf/`
  (`lib.js`, `bench_tick.js`, `bench_snap.js`, `bench_det.js`, `bench_micro.js`, `bench_shape.js`, `bench_prof.js`,
  `prof_report.js`; raw output in `out_tick.txt`, `out_snap_rift.txt`, `out_snap_skirmish.txt`, `out_det.txt`,
  `out_micro.txt`, `out_shape.txt`). Commands are given as `node <script> <args>`, run from that folder.
  The scripts load the engine exactly as `tests/load.js` does (same files, same order, a `vm` context) and change nothing
  in the repository. Wrappers and helpers were injected into the vm context only.
- "Code" = read in the repository, with file and line (version 62).
- "Inference" = my reasoning from the two; not measured.
- Machine: one vCPU of a 4-vCPU VM, `Intel Xeon @ 2.30GHz` (cpu family 6, model 173), Node v22.23.5. The machine was
  heavily oversubscribed during the runs (load average 2.5 to 9.8 on 4 cores; my process waited for a core up to 60% of
  the wall time). So wall-clock times are useless here. All times below are **on-core** times: either the main thread's
  CPU time from `/proc/self/task/<tid>/schedstat` (whole match), or wall time less the run-queue wait that fell inside the
  timed span (per tick, per operation). Ticks during which the thread never waited are called "clean".
  Residual noise (cache disturbance from other processes, shared memory bandwidth) is still in the numbers: treat any
  single figure as good to about plus or minus 15%, ratios as better than that.
- Matches are the ones `tools/sim.js` would play (`seed: 1000 + n`, same team picker), all Pokémon CPU-controlled.
- Total computing used: about 210 s of CPU (about 295 s of wall time) in node processes, one at a time, longest single run 111 s.

## 1. How long does `G.step(S, {})` take per tick, and how many matches a minute can one core simulate?

### Takeaway
On this server core a Skirmish 3 v 3 tick costs about 0.105 ms (quiet machine) to 0.135 ms (loaded) on average (99th
percentile about 0.4 to 0.5 ms)
and a Rift 5 v 5 tick about 0.57 to 0.68 ms on average (99th percentile about 1.2 to 2.0 ms): the Rift is five times
heavier (about 95 units against 22). One core simulates about 14 full Skirmish matches or 1.7 full-length Rift matches
a minute (15.8 Skirmish matches on a quiet machine).

### Cited Findings
Per tick, microseconds, on-core. "CPU/tick" is main-thread CPU time for the whole match divided by ticks. "clean" columns
use only ticks with no run-queue wait (84% to 97% of ticks).

| Match | ticks (game min) | units mean / max | CPU/tick | on-core mean | p50 | p99 | p99.9 | max | clean mean | clean p99 | clean p99.9 | command |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Skirmish 3 v 3 Normal #0 | 35,215 (9.8) | 21.5 / 30 | 121.8 | 134.5 | 96.1 | 465.7 | 6,144 | 24,765 | 114.2 | 365.2 | 680.5 | `node bench_tick.js skirmish 3 10 normal wrap 3 0 2,5,8` |
| Skirmish 3 v 3 Normal #1 | 36,000 (10) | 21.9 / 31 | 122.5 | 128.6 | 95.7 | 467.2 | 3,979 | 19,163 | 115.8 | 395.4 | 662.8 | same run |
| Skirmish 3 v 3 Normal #2 | 15,611 (4.3) | 21.6 / 29 | 113.3 | 116.6 | 92.6 | 393.2 | 2,685 | 9,656 | 106.7 | 324.4 | 551.1 | same run |
| Skirmish 3 v 3 Hard #0 | 36,000 (10) | 22.4 / 34 | 164.2 | 171.1 | 129.7 | 649.8 | 4,402 | 12,270 | 156.1 | 556.0 | 1,023 | `node bench_tick.js skirmish 3 10 hard wrap 1 0` |
| Rift 5 v 5 Normal #0 | 54,000 (15) | 96.4 / 139 | 652.6 | 681.1 | 590.5 | 1,755 | 9,150 | 27,918 | 617.3 | 1,477 | 3,471 | `node bench_tick.js rift 5 15 normal wrap 2 0 2,7,12` |
| Rift 5 v 5 Normal #1 | 32,317 (9.0) | 86.0 / 114 | 569.6 | 590.8 | 530.2 | 1,447 | 8,684 | 28,994 | 536.7 | 1,162 | 2,178 | same run |
| Rift 5 v 5 Normal #2 | 43,970 (12.2) | 93.0 / 117 | 627.1 | 642.6 | 552.3 | 1,987 | 7,284 | 19,957 | 590.2 | 1,434 | 3,489 | `node bench_tick.js rift 5 15 normal wrap 1 2 2,7,12` |

- Mid-match only (minute 2 to one minute before the end), on-core: Skirmish mean 114 to 135, p99 383 to 489; Rift mean
  605 to 675, p99 1,521 to 2,238 (field `midOnCore` in `out_tick.txt`). The cost barely changes over a match: by fifths
  of the match, Rift #0 mean/p99 = 620/1,788, 680/1,750, 674/1,464, 699/1,624, 733/1,933 (field `phases`).
- The long tail (p99.9 of several ms, max 10 to 29 ms) is real but partly this machine: on clean ticks p99.9 is 0.55 to
  1.0 ms (Skirmish) and 2.2 to 3.5 ms (Rift), and the largest clean tick was 3 to 28 ms. Those are consistent with
  garbage-collection pauses and with code being recompiled; I did not separate the two (not measured).
- Matches per core: main-thread CPU for a full 10-minute Skirmish match 4.29 s and 4.41 s, so **13.6 to 14.0 matches per
  CPU-minute** (Hard: 5.91 s, 10.1 per minute). A full 15-minute Rift match 35.2 s, so **1.7 per CPU-minute**; Rift
  matches that ended early by a fallen nexus took 18.4 s (9.0 min) and 27.6 s (12.2 min). Fields `mainThreadCpuMs`,
  `matchesPerCpuMin`.
- Ticks per CPU-second: Skirmish Normal 8,170 to 8,830, Hard 6,090; Rift 1,530 to 1,760. That is 136 to 147 times real
  time in Skirmish and 26 to 29 times real time on the Rift (60 ticks a second).
- The whole process uses more CPU than the main thread: 5.5 to 6.6 s for a Skirmish match against 4.3 to 4.4 s, 42.8 s
  against 35.2 s for the Rift match (field `processCpuMs`): V8's helper threads for garbage collection and compiling.
  For offline tuning on 4 cores this means fewer than 4 times the single-core rate.
- First measurement, before the machine was loaded (load average 1.7), wall time with one timer round the whole match:
  Skirmish #0 170 µs a tick (first match in the process, includes compiling), #1 136 µs a tick
  (`node bench_tick.js skirmish 3 10 normal plain 2`, first lines of `out_tick.txt`). It agrees with the on-core numbers.
- **Check on a quiet machine with nothing instrumented** (load average 0.9, the last run): Skirmish Normal #1 took 3.79 s
  of main-thread CPU, **105.3 µs a tick, 15.8 matches per CPU-minute** (wall 112.7 µs a tick; whole process 6.0 s of CPU).
  Command: `node bench_tick.js skirmish 3 10 normal plain 1 1` (last line of `out_tick.txt`). The same match in the
  table above reads 122.5: the table's figures, taken under load and with per-tick timing, are about 10% to 16% high.
  No quiet, uninstrumented Rift match was run; with the sampling profiler attached on the quiet machine 6,000 Rift ticks
  from minute 7 of #0 cost 650 µs a tick and 9,000 Skirmish ticks from minute 5 cost 111 µs a tick (next bullet).
- Where a tick goes (V8 sampling profiler, share of the time under `step`, inclusive of callees).
  Rift, 6,000 ticks from minute 7 of #0: `stepMinion` 33.9%, `settle` 12.9%, `aiInput` 12.7%, `moveUnit` 10.9%,
  `separate` 10.6%, `stepMon` 10.3%, `stepTower` 8.4%, `wallPush` 6.2%, `route` 4.9%, `laneProject` 4.2%; `updateVision`
  1.2% (self). Skirmish, 9,000 ticks from minute 5 of #0: `stepMinion` 26.7%, `aiInput` 23.7%, `route` 22.3%.
  Commands: `node --cpu-prof --cpu-prof-dir=prof --cpu-prof-name=rift.cpuprofile bench_prof.js snap_rift_0_m7.json 6000`
  then `node prof_report.js prof/rift.cpuprofile 24`; the same with `sk.cpuprofile` and `snap_skirmish_0_m5.json 9000`
  (`out_prof_rift.txt`, `out_prof_sk.txt`). The shares overlap (a function's callees are counted in it).

### Inferences
- The Rift tick is dominated by things that scale with the number of units (about 95, mostly minions, towers and wild
  Pokémon), not by the ten CPU Pokémon (see question 2). Anything that simulates the Rift forward pays this in full.
- For offline tuning: a 100-match Skirmish experiment costs about 7 CPU-minutes; a 100-match Rift experiment about
  45 to 60 CPU-minutes. Rift tuning by self-play is practical only in small batches.

### Gaps
- No browser and no phone was available: every figure is Node 22 (V8) on a server core. JavaScriptCore (iPhone) may
  behave differently, in particular for garbage-collection pauses.
- The cause of the largest ticks (GC or recompiling) was not separated.

## 2. What fraction of the tick is CPU decision-making?

### Takeaway
CPU decisions (`aiInput` plus the team layer and the shop) are about 22% to 25% of a Skirmish tick on Normal (31% to 32%
on Hard) and about 15% to 18% of a Rift tick. One full "think" costs about 45 to 50 µs in Skirmish and 60 to 75 µs on
the Rift on this server; the Rift's team layer costs about 0.1 ms twice a second, under 1% of the tick.

### Cited Findings
Method: inside the vm context `aiInput`, `teamCalls`, `skCalls` and `cpuShop` were replaced by wrappers that call the
unchanged originals between two `performance.now()` calls (`bench_tick.js`, mode `wrap`). The matches end exactly as the
unwrapped ones do (same end line as `plain` mode for Skirmish #0 and #1: `core win=0 214-71`, `time win=1 71-211`).
A "think" is a call in which `u.ai.inp` was replaced (js/game.js:2072); every other call is the cheap path that repeats
the last input (js/game.js:2070) and still runs `cpuItem` and the tower check (js/game.js:2057 to 2063).
"share (all)" = (aiInput + teamCalls/skCalls + cpuShop) / tick time over all ticks; "share (clean)" = the same over
clean ticks only.

| Match | share (all) | share (clean) | aiInput alone | team layer | shop | thinks per tick | thinks' part of aiInput time | CPU logic per clean tick: mean / p50 / p99 (µs) | most thinks in one tick | ticks with 2 or more thinks |
|---|---|---|---|---|---|---|---|---|---|---|
| Skirmish Normal #0 | 25.2% | 23.8% | 24.7% | 0.13% | 0.45% | 0.388 | 71.9% | 27.1 / 8.7 / 201 | 5 | 5.2% |
| Skirmish Normal #1 | 23.5% | 22.2% | 23.1% | 0.17% | 0.23% | 0.387 | 74.7% | 25.7 / 7.7 / 201 | 5 | 5.3% |
| Skirmish Normal #2 | 22.3% | 22.5% | 21.7% | 0.05% | 0.56% | 0.377 | 72.4% | 24.0 / 7.0 / 171 | 4 | 4.9% |
| Skirmish Hard #0 | 32.1% | 30.8% | 31.9% | 0.08% | 0.20% | 0.750 | 80.4% | 48.1 / 19.0 / 288 | 5 | 16.9% |
| Rift Normal #0 | 15.3% | 14.6% | 14.8% | 0.43% | 0.10% | 0.661 | 51.4% | 89.9 / 67.4 / 384 | 5 | 13.8% |
| Rift Normal #1 | 15.9% | 16.2% | 14.9% | 0.82% | 0.13% | 0.667 | 50.7% | 86.9 / 64.4 / 355 | 6 | 14.1% |
| Rift Normal #2 | 17.6% | 16.7% | 16.9% | 0.62% | 0.08% | 0.674 | 53.7% | 98.5 / 73.7 / 441 | 5 | 14.3% |

Commands: the same four runs as in question 1 (fields under `cpu` in `out_tick.txt`). An earlier run of the three
Skirmish matches with the first version of the script gave 24.6%, 23.9%, 21.6% (first three `wrap` lines of `out_tick.txt`).

- Thinks happen about 3.9 to 4.0 times a second per CPU on Normal (0.388 x 60 / 6; 0.667 x 60 / 10) and 7.5 a second on
  Hard, as the code says: `A.think = D.think + ((rnd() * 6) | 0)` with `think` 22 / 12 / 5 for Easy / Normal / Hard
  (js/game.js:2071, 335 to 337).
- Cost of one think, on-core, derived as (CPU logic per clean tick x aiInput's part x thinks' part) / thinks per tick:
  Skirmish Normal 49 / 49 / 45 µs, Skirmish Hard 51 µs, Rift 68 / 62 / 75 µs. Cost of one non-think call: Skirmish 1.1 to
  1.3 µs, Rift 4.3 to 4.7 µs; on the Rift the non-think calls are half of `aiInput`'s time. (The raw per-think wall
  times in the output, 120 to 155 µs, include waiting for a core and are not to be used.)
- Team layer, derived the same way: `teamCalls` on the Rift about 90 to 145 µs a call, called every 30 ticks
  (js/game.js:1248, `CALL.every` js/game.js:1832); `skCalls` in Skirmish a few µs.
- Reliability: the wrappers add two clock reads to each of 6 or 10 calls a tick (under 1 µs a tick in total, well under
  1% of the tick). The share is a ratio of two times measured the same way in the same process, so load affects both
  alike; the "all" and "clean" columns differ by at most 1.4 points. The three matches per mode span 3 points. I would
  quote "about a quarter in Skirmish, about a sixth on the Rift, a third on Hard in Skirmish".
- **Cross-check by a second method** (V8's sampling profiler on unwrapped code, quiet machine; commands in question 1):
  Rift, 6,000 ticks from minute 7 of #0: `aiInput` 12.7% + `teamCalls` 0.6% = **13.3%** of the time under `step`
  (wrapping gave 14.6% to 15.3% for that match). Skirmish, 9,000 ticks from minute 5 of #0: `aiInput` **23.7%**, `skCalls`
  0.1%, `cpuShop` 0.1% (wrapping gave 23.8% to 25.2%). The two methods agree to within 2 points; wrapping reads slightly
  higher, as expected from its own overhead.

### Inferences
- All CPU thinking in a Rift match costs about 90 µs of a 620 µs tick. Doubling the cost of every think (for example a
  much richer rule set or a utility scorer over more options) would add about 7% to the Rift tick and about 17% to the
  Skirmish tick. The decision logic has room to grow several-fold before it matters more than the simulation itself.
- On the Rift, half of `aiInput`'s time is spent on ticks where the CPU is not thinking (`cpuSmite`, `cpuItem`, the
  tower check every tick). That is the cheapest place to win time back if it is ever needed.
- Worst case inside one tick: up to 5 or 6 CPUs think in the same tick (the think timers are not staggered), and the
  99th percentile of CPU logic in a tick is 0.17 to 0.44 ms on this server. A new, heavier decision step should be
  staggered across ticks so that it does not stack on these.

### Gaps
- Easy was not measured (thinks are rarer, so the share is lower; by the think counts roughly 60% of Normal's think cost).
- Rift on Hard was not measured. Estimate from the Skirmish Normal-to-Hard change (thinks double, the rest stays):
  about 22% to 25% of the Rift tick. This is an inference.

## 3. How long do `snapshot(S)` and `restore(json)` take, how large is the JSON, and is there a cheaper copy?

### Takeaway
On the Rift a snapshot is 80 to 90 KB of JSON and takes about 2.3 to 2.8 ms; a restore takes about 0.9 to 1.1 ms; so a
copy through JSON costs about 3.3 to 3.9 ms, the price of five to six Rift ticks. A direct in-memory copy that walks the
match the way `snapshot` does but skips JSON takes about 0.8 ms (1.3 ticks) and plays identically. `structuredClone(S)`
does not work at all. Copying is not the bottleneck of a lookahead: simulating forward is (question 4).

### Cited Findings
Milliseconds, on-core, min / median / max of 9 repetitions, after a 3,000-tick warm-up. Rift matches #0 and #2.
Command: `node --expose-gc bench_snap.js 3000 snap_rift_0_m2.json snap_rift_0_m7.json snap_rift_0_m12.json snap_rift_2_m2.json snap_rift_2_m7.json snap_rift_2_m12.json`
(the snapshot files were written by the `bench_tick.js` runs above at minutes 2, 7 and 12).

| Rift, minute | units | JSON chars (= bytes) | `snapshot(S)` | `restore(json)` | `restore(parsed object)` | direct clone (scratch) | `JSON.parse` only | `JSON.stringify` only | heap per copy |
|---|---|---|---|---|---|---|---|---|---|
| #0, 2 | 101 | 82,752 | 2.27 / 2.37 / 2.70 | 0.88 / 0.92 / 1.17 | 0.53 / 0.86 / 2.94 | 0.74 / 0.81 / 1.80 | 0.23 / 0.26 / 0.36 | 0.26 / 0.29 / 0.43 | 334 KB |
| #0, 7 | 97 | 82,803 | 2.36 / 2.49 / 3.39 | 0.91 / 0.97 / 1.31 | 0.58 / 0.59 / 0.76 | 0.72 / 0.76 / 1.64 | 0.24 / 0.26 / 0.43 | 0.28 / 0.31 / 0.34 | 329 KB |
| #0, 12 | 91 | 84,300 | 2.26 / 2.42 / 3.59 | 0.94 / 1.04 / 1.43 | 0.59 / 0.60 / 0.78 | 0.73 / 0.80 / 1.23 | 0.25 / 0.29 / 0.47 | 0.30 / 0.31 / 0.47 | 320 KB |
| #2, 2 | 102 | 83,060 | 2.68 / 2.77 / 8.36 | 1.05 / 1.13 / 1.56 | 0.57 / 0.64 / 0.78 | 0.81 / 0.90 / 1.20 | 0.25 / 0.33 / 0.51 | 0.28 / 0.33 / 0.46 | 335 KB |
| #2, 7 | 101 | 85,956 | 2.41 / 2.60 / 3.42 | 0.96 / 1.00 / 1.48 | 0.58 / 0.63 / 0.72 | 0.75 / 0.82 / 1.29 | 0.26 / 0.32 / 0.43 | 0.29 / 0.33 / 0.38 | 341 KB |
| #2, 12 | 101 | 90,033 | 2.45 / 2.59 / 5.38 | 0.95 / 1.01 / 1.13 | 0.59 / 0.61 / 1.42 | 0.72 / 0.79 / 1.72 | 0.28 / 0.31 / 0.43 | 0.30 / 0.34 / 0.39 | 358 KB |

Skirmish 3 v 3 match #0, command `node --expose-gc bench_snap.js 3000 snap_skirmish_0_m2.json snap_skirmish_0_m5.json snap_skirmish_0_m8.json`:

| Skirmish, minute | units | JSON chars | `snapshot(S)` | `restore(json)` | `restore(parsed object)` | direct clone | heap per copy |
|---|---|---|---|---|---|---|---|
| 2 | 21 | 25,243 | 0.61 / 0.68 / 0.94 | 0.27 / 0.30 / 0.42 | 0.17 / 0.17 / 0.40 | 0.21 / 0.42 / 0.68 | 95 KB |
| 5 | 24 | 31,921 | 0.85 / 1.37 / 4.96 | 0.34 / 0.39 / 0.74 | 0.20 / 0.24 / 0.29 | 0.25 / 0.30 / 0.96 | 109 KB |
| 8 | 21 | 30,835 | 0.94 / 1.11 / 3.44 | 0.32 / 0.37 / 0.48 | 0.20 / 0.21 / 0.26 | 0.24 / 0.28 / 0.47 | 107 KB |

- Size does not grow with match time: 80 to 90 KB at minutes 2, 7 and 12 on the Rift (also 80,449 and 80,236 chars for
  Rift #1 at minutes 2 and 7), 25 to 32 KB in Skirmish. The match is about 350 to 410 objects and 375 to 395 arrays
  holding about 7,100 to 7,700 values on the Rift (field `graph`).
- In ticks (Rift tick about 0.6 ms): snapshot about 4 ticks, restore about 1.6 ticks, a JSON copy about 5.5 to 6 ticks,
  a direct clone about 1.3 ticks.
- Where the snapshot time goes: turning the encoded tree into text is only 0.29 to 0.34 ms and parsing it 0.26 to
  0.33 ms. About 2 ms of the 2.4 to 2.8 ms is `snapshot`'s two walks over the match (counting shared objects, then
  encoding; js/game.js:2454 to 2476).
- Candidates for a cheaper copy, all measured, none needing an engine change:
  - `restore` accepts an already parsed object (js/game.js:2479: `typeof json === 'string' ? JSON.parse(json) : json`) and
    never keeps a reference into it, so **one parse can serve many restores**: 0.59 to 0.86 ms each, and two copies made
    from the same parsed object both play exactly like the original (row `restore(parsed) reused 2x: true`).
  - A **direct clone** written in the scratch script (walk `S`; anything found in the engine's own table registry
    `snapReg()` (js/game.js:2445) is kept by reference, everything else is copied, shared objects stay shared through a
    `Map`): 0.76 to 0.90 ms, with no snapshot needed first, and it plays exactly like the original over 300 ticks in
    all nine saved states (`exact: direct clone: true`). It is about 25 lines; the same idea inside game.js could reuse
    the registry that `snapshot` already builds.
  - **`structuredClone(S)` throws**: `DataCloneError: function skirmishWall(m, x, y) {...} could not be cloned` (Skirmish)
    and `function (x, y) { return { x: y, y: x }; } could not be cloned` (Rift). The match points into the game's tables
    (`S.map` is the `MAPS` entry, js/game.js:409) and those hold functions. Even if it did not throw it would copy the
    tables too and break the identity that `tests/save.test.js` checks ("the difficulty is the table, not a copy").
- Every copy method was checked for exactness: from each saved state, 300 ticks from the copy, with the random seed and
  next unit id set as in the original, give a byte-identical final snapshot (`exact` rows in `out_snap_*.txt`).
- Memory: a restored Rift copy holds about 320 to 360 KB of heap, a Skirmish copy about 95 to 110 KB; a parsed JSON tree
  about 135 to 145 KB (Rift).
- The game already pays the snapshot cost in play: `frame()` calls `saveMatch()` every 30 seconds of match time and on
  pause, and that calls `snapshot(S)` inside the frame (js/main.js:1016, 503, 1012).

### Inferences
- On a phone the existing autosave is a 2.4 to 2.8 ms x (phone factor) pause every 30 s on the Rift, plus the
  `localStorage` write of about 85 KB (not measured). On a low-end phone that is one dropped frame every 30 s. Nobody has
  reported it, which suggests either that it is tolerable or that it hides among other hitches.
- If lookahead is ever built, use the direct clone or parse-once-restore-many, not `snapshot` + `restore`, but the
  saving is small next to the simulation cost: 2.5 ms saved against 100 ms or more of rollout.

### Gaps
- The time of the `localStorage` write and of `JSON.stringify` of the whole save record in a browser was not measured.

## 4. What does it cost to simulate 60, 180 and 300 ticks from a copy, and so to "try K decisions, simulate T seconds, compare"?

### Takeaway
A forward simulation costs what the same number of live ticks costs; there is no discount. On this server one second
(60 ticks) of Rift costs 34 to 48 ms, three seconds 96 to 139 ms, five seconds 156 to 240 ms. In Skirmish: 4 to 7 ms,
16 to 21 ms, 31 to 38 ms. "Snapshot + restore + 180 ticks" is 100 to 143 ms on the Rift and 17 to 23 ms in Skirmish.
One "try 3 options for 3 seconds" on the Rift is about 0.3 to 0.4 s of server CPU: 18 to 25 whole frames.

### Cited Findings
Milliseconds on-core for the ticks only (the copy is extra), three repetitions each (sorted), from `restore(json)` copies;
last column from a direct clone. Same commands as in question 3 (fields `rollMs`, `usPerTick`).

| State | 60 ticks (1 s) | 180 ticks (3 s) | 300 ticks (5 s) | 180 ticks on a direct clone | µs per tick (median, 60 / 180 / 300) |
|---|---|---|---|---|---|
| Rift #0, minute 2 | 37.8 / 39.4 / 39.6 | 110.9 / 111.5 / 112.0 | 182.6 / 183.1 / 185.4 | 111.2 / 112.0 / 112.7 | 657 / 620 / 610 |
| Rift #0, minute 7 | 38.3 / 38.9 / 39.3 | 104.9 / 106.2 / 106.3 | 177.6 / 178.4 / 190.2 | 106.4 / 106.7 / 108.6 | 649 / 590 / 595 |
| Rift #0, minute 12 | 33.8 / 34.5 / 37.1 | 95.5 / 96.2 / 98.4 | 155.5 / 155.6 / 157.7 | 94.7 / 95.5 / 97.3 | 575 / 534 / 519 |
| Rift #2, minute 2 | 41.6 / 47.6 / 59.7 | 132.2 / 139.5 / 148.5 | 239.5 / 239.6 / 251.5 | 123.4 / 128.3 / 146.4 | 793 / 775 / 799 |
| Rift #2, minute 7 | 43.2 / 45.4 / 48.9 | 124.2 / 126.1 / 128.2 | 204.8 / 211.9 / 213.0 | 131.5 / 133.1 / 204.5 | 756 / 701 / 706 |
| Rift #2, minute 12 | 40.4 / 41.2 / 41.7 | 116.5 / 133.8 / 173.3 | 184.6 / 185.9 / 193.6 | 114.1 / 115.7 / 131.8 | 687 / 743 / 620 |
| Skirmish #0, minute 2 | 5.6 / 7.0 / 10.0 | 20.6 / 21.2 / 23.7 | 37.0 / 37.1 / 38.6 | 19.8 / 22.7 / 35.1 | 117 / 118 / 124 |
| Skirmish #0, minute 5 | 4.9 / 5.4 / 5.6 | 19.2 / 20.3 / 20.4 | 29.3 / 30.9 / 31.4 | 17.6 / 18.0 / 18.4 | 89 / 113 / 103 |
| Skirmish #0, minute 8 | 3.9 / 3.9 / 4.1 | 15.9 / 16.0 / 17.7 | 37.6 / 37.9 / 39.4 | 15.4 / 15.5 / 16.3 | 65 / 89 / 126 |

- Per tick, a rollout costs the same as live play: 520 to 800 µs on the Rift and 65 to 126 µs in Skirmish, against live
  means of 570 to 680 and 107 to 135 (question 1). Copies made by `restore` and by the direct clone run at the same speed.
- Restored copies are not slower objects than the originals. In Skirmish from minute 3, three consecutive 1,200-tick
  spans: natively built match 155 / 96 / 75 µs a tick; the same spans from restored copies in an engine instance that
  has only ever seen restored objects 139 / 106 / 88; from restored copies inside the instance that had only seen
  native objects 158 / 111 / 92 (ratios 0.90 to 1.23); and afterwards the native match in that "mixed" instance ran at
  131 against 134 for the same span restored elsewhere (ratio 0.98).
  Command: `node bench_shape.js skirmish 3 10 3 1200` (`out_shape.txt`). One run, noisy: read it as "no large penalty".
- **Snapshot + restore + 180 ticks** (medians of the two tables): Rift 3.3 to 3.9 ms + 96 to 139 ms = **100 to 143 ms**;
  Skirmish 1.0 to 1.8 ms + 16 to 21 ms = **17 to 23 ms**. The copy is 3% (Rift) to 8% (Skirmish) of it.

Cost of one decision made by "try K candidates, simulate each T seconds, compare", on this server, in ms. Computed from
the tables: one `snapshot` (Rift 2.5, Skirmish 0.7 to 1.4) + K x `restore` (Rift 1.0, Skirmish 0.35) + K x rollout
(range of the medians above). In brackets: the same in 16.7 ms frames.

| | T = 1 s | T = 3 s | T = 5 s |
|---|---|---|---|
| Rift, K = 2 | 73 to 101 (4 to 6 frames) | 197 to 283 (12 to 17) | 317 to 485 (19 to 29) |
| Rift, K = 3 | 108 to 150 (6 to 9) | 294 to 423 (18 to 25) | 474 to 726 (28 to 43) |
| Rift, K = 4 | 143 to 199 (9 to 12) | 391 to 563 (23 to 34) | 631 to 967 (38 to 58) |
| Skirmish, K = 2 | 9 to 16 (0.6 to 1) | 33 to 44 (2 to 2.6) | 63 to 78 (3.8 to 4.7) |
| Skirmish, K = 3 | 14 to 24 (0.8 to 1.4) | 50 to 66 (3 to 3.9) | 95 to 117 (5.7 to 7) |
| Skirmish, K = 4 | 18 to 31 (1.1 to 1.8) | 66 to 87 (4 to 5.2) | 126 to 155 (7.5 to 9.3) |

- The same in units that do not depend on the machine: one decision with K candidates and T seconds costs K x T x 60
  ticks of simulation, that is K x T seconds of game time at real-time speed. K = 3, T = 3 is 540 ticks: nine seconds of
  the game's whole simulation budget for one decision of one CPU.
- Today each CPU thinks about 4 times a second (question 2). If every think of every CPU on the Rift used K = 3, T = 3,
  the demand would be 0.667 thinks a tick x 540 = 360 rollout ticks for every live tick: 360 times the cost of the
  simulation itself.

### Inferences
- Lookahead by running the real engine cannot be "part of a think". It can only be a rare, shared event: for example
  one question for a whole team every few seconds ("commit to this fight or back off?", "is the boss safe to take?"),
  spread over many frames (question 6), or something done offline to tune the hand-written rules.
- Skirmish is about five times cheaper per tick, so K = 2, T = 1 s fits in about one frame on this server; that is the
  only cell of the table that comes near a frame, and only on a server-class core.
- A rollout only tells the truth if the other Pokémon in it behave as they will. In a copy the CPUs run the same
  rules, but the human player's Pokémon has `ai: null` (js/game.js:376, 378) and `step` gives it `idleInp()` when no
  input is passed (js/game.js:1252): in a rollout the player stands still unless a stand-in is added.
- A cheaper purpose-built forward model (only the Pokémon in a fight, no minions, no vision) would be a second rules
  engine to keep in step with the first. Nothing like it exists in the code; `fightPow` / `estDmg` / `mvEst` are the
  nearest thing (question 7).

### Gaps
- How good a decision a K x T rollout would give was not measured at all; this file only prices it.
- Rollouts from other modes (hill, duel, survival) were not timed; a Duel has two Pokémon and no minions, so its tick
  should be far cheaper than Skirmish (inference, not measured).

## 5. Phones: what budget is left inside a 16.7 ms frame?

### Takeaway
ASSUMPTION, not a measurement: relative to this server core I take a recent iPhone as 0.6 to 1.2 times the time, a
mid-range Android phone as 1.5 to 3 times, a low-end Android phone as 4 to 8 times, and I take 4 to 8 ms of each frame
as available for game logic. (Published native single-core scores put an iPhone 16 at about 3 times a mid-range
Android and 8 times a low-end one; how this server compares with any of them I could not source, so the ranges are
deliberately cautious.) On those assumptions no phone can run even one 1-second Rift rollout inside a frame; a
mid-range Android can spend 1 to 8 extra Rift ticks a frame on lookahead, so one "3 options x 3 seconds" question would
take 1 to 9 seconds to answer. The current CPU logic itself is cheap everywhere (0.1 to 0.7 ms a Rift tick on a
low-end phone); on a low-end phone it is the simulation of the Rift (2.3 to 5.4 ms a tick) that strains the frame.

### Cited Findings
- The frame loop: `frame()` runs up to 4 simulation ticks per animation frame to catch up, and if it needed 4 it drops
  the backlog (`if (n === 4) acc = 0`), so a slow frame slows the game down rather than freezing it; drawing is capped
  at 60 a second even on 90 and 120 Hz screens. Code: js/main.js:1013 to 1022.
- Everything (ticks, CPU logic, drawing, autosave) runs on the main thread in that one function. Code: js/main.js:1016, 1022.
- Server-side inputs (questions 1, 2, 4): Rift tick mean 0.57 to 0.68 ms, p99 1.2 to 2.0 ms; Skirmish tick mean 0.11 to
  0.135 ms (Hard 0.16 to 0.17), p99 0.32 to 0.47 (Hard 0.56 to 0.65); CPU logic per tick mean 0.087 to 0.099 ms (Rift)
  and 0.024 to 0.027 ms (Skirmish Normal), p99 0.35 to 0.44 and 0.17 to 0.20.
- Published: a page has about 10 ms of each 16 ms frame for its own work, because the browser needs about 6 ms to render
  the frame. [web.dev, "Measure performance with the RAIL model"](https://web.dev/articles/rail) (read from the search
  result's summary of the page, not opened in full).
- Published single-core scores (Geekbench 6, a native benchmark, not JavaScript; all taken from search-result summaries,
  the pages themselves were not opened, so treat them as approximate):
  - iPhone 16: 3,264 single-core. [PhoneArena](https://phonearena.com/news/iphone-16-pro-a18-pro-chipset-performance-tested_id162878).
    Apple A18: 3,409. [Tom's Hardware](https://www.tomshardware.com/pc-components/cpus/apples-a18-delivers-solid-performance-gains-challenges-ryzen-9-9950x-in-single-core-geekbench)
  - Mid-range Android, Galaxy A55 (Exynos 1480): about 1,063 to 1,159 in user-submitted runs, 1,180 in a pre-launch leak.
    [nanoreview](https://nanoreview.net/en/benchmark-ranking/samsung-exynos-1480)
  - Lower mid-range, Galaxy A15 4G (Helio G99): about 720. [nanoreview](https://nanoreview.net/en/benchmark-ranking/mediatek-helio-g99)
  - Low-end, Galaxy A05s: 410 in one Geekbench browser entry; a Helio G85 phone "about 400" in an unverified reader
    comment. [GSMArena](https://www.gsmarena.com/samsung_galaxy_a05_does_geekbench_6_with_a_helio_g85_chipset-news-59475.php)
  - This server's processor family (cpu family 6 model 173 is Intel's Granite Rapids Xeon 6): the only published
    single-core figure I found is 1,021 for a pre-production Xeon 6900P held at its 1.8 GHz base clock, which the
    article itself calls no guide to real performance.
    [Tom's Hardware](https://www.tomshardware.com/pc-components/cpus/intel-granite-rapids-cpu-breaks-cover-with-120-p-cores-in-new-benchmark)
  - **I found no Speedometer or JetStream (JavaScript) scores for these phones, and no benchmark score of any kind for
    this VM.** So the link from "this server" to "a phone" remains an assumption.
- What those scores would imply if this vCPU (reported as 2.30 GHz) scored somewhere between 1,021 and about 2,000
  (the upper figure is my guess for the same core with turbo): time factors of 0.3 to 0.6 for an iPhone 16, 0.9 to 1.8
  for a Galaxy A55, 1.4 to 2.8 for a Galaxy A15, 2.5 to 4.9 for a Galaxy A05s. My working ranges below (0.6 to 1.2, 1.5
  to 3, 4 to 8) are about 1.5 to 2 times more pessimistic than that, on purpose: a browser's JavaScript on a phone that
  has been drawing a game for ten minutes is not a short native benchmark on a cool phone. Read the table as the
  cautious case; the hopeful case is about half of each time.

Budget table (all derived: server number x factor; "spare" = logic budget of 4 to 8 ms less the live tick's mean;
"extra ticks a frame" = spare / tick mean, low end pairs the small budget with the slow end of the factor).

| | recent iPhone (x0.6 to x1.2) | mid-range Android (x1.5 to x3) | low-end Android (x4 to x8) |
|---|---|---|---|
| Rift tick, mean | 0.34 to 0.82 ms | 0.86 to 2.0 ms | 2.3 to 5.4 ms |
| Rift tick, p99 | 0.7 to 2.4 ms | 1.8 to 6.0 ms | 4.8 to 16 ms |
| Rift CPU logic per tick, mean (p99) | 0.05 to 0.12 (0.2 to 0.5) ms | 0.13 to 0.30 (0.5 to 1.3) ms | 0.35 to 0.79 (1.4 to 3.5) ms |
| Rift: extra ticks a frame for lookahead | 4 to 22 | 1 to 8 | 0 to 2 |
| Rift: one 1 s rollout (60 ticks) takes | 3 to 15 frames | 7 to 62 frames | 30 frames to never |
| Rift: K = 3, T = 3 s (540 ticks) takes | 0.4 to 2.3 s | 1.1 to 9 s | 4.5 s to never |
| Rift `snapshot(S)` (autosave today) | 1.4 to 3.4 ms | 3.5 to 8.4 ms | 9 to 22 ms |
| Skirmish tick, mean (Normal) | 0.07 to 0.16 ms | 0.17 to 0.41 ms | 0.45 to 1.1 ms |
| Skirmish tick, p99 | 0.2 to 0.6 ms | 0.5 to 1.4 ms | 1.3 to 3.8 ms |
| Skirmish: extra ticks a frame for lookahead | 24 to 117 | 9 to 46 | 3 to 17 |
| Skirmish: one 1 s rollout takes | 1 to 3 frames | 2 to 7 frames | 4 to 23 frames |
| Skirmish: K = 3, T = 3 s takes | 0.08 to 0.4 s | 0.2 to 1.0 s | 0.5 to 3.3 s |

- "How many forward simulations can one CPU decision afford inside one 16.7 ms frame that also draws?" On the Rift:
  none of 1 second or longer on any phone class (best case, an iPhone at x0.6 with 8 ms of logic budget: 22 ticks, a
  third of a second of lookahead). In Skirmish: on a recent iPhone one or two 1-second rollouts, or one 2-second one,
  in the good case and less than one in the bad case; on a mid-range Android less than one 1-second rollout (9 to 46
  ticks); on a low-end Android a quarter of a second at best.
- What the same budget buys in cheap estimates instead (question 7, server times x factor): a whole-fight estimate for
  all ten Pokémon (10 `fightPow` + 50 `burst`) costs 0.05 to 0.13 ms on the server, so 0.08 to 0.4 ms on a mid-range
  Android: ten of them fit where one tenth of a 1-second rollout fits.

### Inferences
- The frame split (4 to 8 ms for logic) is my guess: the published 10 ms a page has for its own work (web.dev, above),
  less this game's canvas drawing of about 100 units and the HUD, which I could not measure here (no browser). If
  drawing takes 2 to 6 ms, 4 to 8 ms is left.
- Minions are a third of the Rift tick (`stepMinion` 33.9%, question 1). A rollout that left the minions out would be
  at most about a third cheaper and would no longer be the real game: not a way to make Rift lookahead affordable.
- Phones also slow down when hot and in battery-saver mode, and Android's scheduler may put the tab on a small core;
  the top end of each range is meant to cover this, but a 2x worse case on a hot low-end phone is plausible.
- Since the loop catches up to 4 ticks a frame, a lookahead that makes frames run long would also make the game take
  2 to 4 ticks in the following frames: lookahead work competes with the simulation twice. A lookahead must be given a
  hard cap in ticks per frame, not "whatever is left".

### Gaps
- No measurement on any phone or in any browser, and no JavaScript benchmark (Speedometer, JetStream) score was found
  for the phone classes or run on this server. The single most valuable follow-up is to time 3,000 `step` calls of a
  CPU-only Rift match in the page on two real phones (a dozen lines in the console) and read the mean: it would replace
  the assumed factors with a measured one.
- The published scores were read from search-result summaries; the pages were not opened.
- Drawing time per frame was not measured.

## 6. Can lookaheads be spread over frames or run in a Web Worker without breaking determinism? What breaks exact replay?

### Takeaway
A second copy of the match **can** run beside the live one in the same engine, but only behind a guard: the engine keeps
three match-specific values at module level (`seed`, `UID`, `MAP`), and a rollout on a copy moves the live match's
random stream. Measured: an unguarded 180-tick rollout changes the rest of the live match; saving `seed` and `UID`
before and putting them back after makes the live match byte-identical again, also with rollouts every 30 ticks, with
rollouts spread over several frames, and with two matches stepped in turn. A separate engine instance (what a Web
Worker would hold) needs no guard. What must never happen is a decision that depends on the clock (how many rollouts
"fitted in") or on when a worker's answer arrives.

### Cited Findings
Code facts:
- Module-level mutable state in js/game.js: `let seed = 1` (line 20, used by `rnd()` line 21), `let MAP = MAPS.skirmish`
  (26), `let UID = 1` (327, the next unit id, used by `mkUnit` line 329), `let DRAFT = null` (462, a cache of draft
  lines), `let sepGrid = null` (1789, scratch arrays for `separate`, re-filled every call), `let SNAP_REG = null` (2443,
  a cache of the table registry). Only the first three belong to a match.
- `rnd()` reads and writes the module-level `seed`; the match object does not hold its random state. `snapshot` writes
  `{ v, seed, uid, S }` (2476) and `restore` ends with `seed = J.seed; UID = J.uid; MAP = S.map; return S;` (2501).
  So **`restore` overwrites the live match's random state and unit counter** with those of the snapshot.
- `newMatch` sets `seed` (if `opts.seed`), `UID = 1` and `MAP` (405 to 407).
- `step` begins with `MAP = S.map` (1235), so stepping any match points `MAP` at that match's map; helpers that are not
  handed `S` read `MAP` (comment at lines 24 to 25). `js/main.js` also reads `MAP` directly (for example line 1008).
- CPU thinking draws from the shared stream: `A.think = D.think + ((rnd() * 6) | 0)` (2071) and five more `rnd()` calls
  in the CPU code (lines 2274, 2285, 2374, 2397, 2418); 29 `rnd()` call sites in all. `Math.random`, `Date` and
  `performance` do not appear in js/game.js, js/data.js, js/maps.js or js/abilities.js (grep).
- Team personalities and plan noise are hashed from the seed without drawing from `rnd()` (comments at 424 and 1831).
- In the page all scripts share one global scope, so `seed`, `UID` and `MAP` (top-level `let`) can be read and assigned
  from any of the game's scripts; in Node the engine exports no getter or setter for them (line 2503), so my scripts
  added `__rng()` / `__setRng()` helpers inside the vm context.

Measured (`node bench_det.js snap_rift_0_m7.json snap_rift_2_m7.json snap_skirmish_0_m5.json`, output `out_det.txt`).
"Same" = after 300 more live ticks `G.snapshot(live)` is byte-for-byte the snapshot of the undisturbed run (it contains
`S`, the seed and the next unit id).

| # | What was done to the live Rift match (minute 7) | Live match afterwards |
|---|---|---|
| 1 | Copy with `restore(snapshot(S))`, simulate the copy 180 ticks, nothing else. `seed,UID` went 1704460375,518 -> (copy made) 1704460375,518 -> (after the copy's 180 ticks) 1489907884,518 | **different** |
| 2 | The same, then `seed` and `UID` put back | same |
| 3 | Every 30 live ticks: 3 rollouts of 60 ticks from JSON copies, guarded | same |
| 3b | The same with the direct clone | same |
| 4 | `restore()` of a 10-tick-old snapshot while the live match had moved on (the copy never stepped) | **different** |
| 4b | The same, guarded | same |
| 5 | A rollout of a Skirmish match in between, `seed`+`UID` guarded, `MAP` left alone | same; but until the next live `step`, `MAP` was the Skirmish map |
| 6 | `newMatch()` for another match in between. `seed,UID` went 1704460375,518 -> -887599458,13 | **different** |
| 6b | The same, guarded | same |
| 7 | Two Rift matches stepped in turn, tick by tick, swapping `seed`+`UID` at every switch | both same as their own undisturbed runs |
| 8 | One 60-tick rollout spread over 6 live ticks (10 rollout ticks after each live tick), swapping `seed`+`UID` | same; and the spread rollout's result equals the rollout done in one go |
| 9 | The rollout done in a second engine instance (a second `vm` context loaded from the same files), no guard | same; and that instance's result equals the in-place rollout |
| 10 | Rollout with the live seed, compared with the live match 180 ticks later (CPU-only match) | the rollout **is** the future, byte for byte |
| 11 | Counted `rnd()` calls | 395 in 300 Rift ticks (1.3 a tick) |

- Loading a second engine instance took 30 ms (84 ms for the first, cold) on this server (row 9).
- In row 1 the unit counter did not move because no unit was created in those 180 ticks; rows 6 and the code show it
  moves whenever a wave, a projectile or a wild Pokémon is created, so it must be guarded with the seed.
- With a different seed for the rollout (row 10, second part) the ten Pokémon were on average 14 px and 0.6% of health
  away from their live selves after 3 seconds: at that quiet moment the dice barely mattered.
- The existing test suite already shows a snapshot restored in a fresh engine instance plays on exactly, in six modes
  (tests/save.test.js, "a saved match plays on exactly as it would have").

### Inferences
- **Same engine, same thread, behind a guard: safe.** A rollout routine must (a) remember `seed` and `UID`, (b) copy and
  simulate, (c) put `seed`, `UID` (and `MAP`, for tidiness: for a copy of the same match it is the same object) back.
  Rows 2, 3, 3b, 7 and 8 found no other state that leaks between two matches (`sepGrid`, `SNAP_REG` and `DRAFT` are
  caches). This fits the owner's rule: randomness still comes only from `rnd()`, and nothing new is stored outside `S`.
- **Spreading over frames: safe if the schedule is counted in ticks.** "Start at tick t, run n rollout ticks after each
  live tick, apply the answer at tick t + m" replays exactly (row 8). "Run rollouts until 3 ms have passed" does not: the
  number of rollouts would differ between a phone, a laptop and Node, and so would the decision and every tick after it.
  Any time budget must be turned into a fixed tick count chosen in advance (per difficulty if wanted), never measured live.
- **State across a save:** a half-finished lookahead holds copies of 320 to 360 KB each (question 3). Putting them in `S`
  would multiply the save size. Because a rollout is a pure function of (state, seed, unit id, candidate), it is enough
  to store in `S` the tick it started at and what was asked, and to redo it after a restore; or to finish every
  lookahead inside the tick it starts in (only affordable for very short ones).
- **Web Worker:** a worker would hold its own engine instance, so it cannot disturb the live match's `seed`, `UID` or
  `MAP` (row 9); js/game.js touches no page API, so it should load there with `importScripts` (not tested in a browser).
  The state would cross as the snapshot string (80 to 90 KB; snapshot 2.3 to 2.8 ms on the main thread, restore about
  1 ms in the worker). The catch is the answer's arrival time, which is not deterministic. To keep replays exact the
  live match would have to apply the answer at a fixed tick and stop stepping until it has arrived; then a slow worker
  freezes the game instead of changing it. And the Node tools and tests have no worker, so `tools/sim.js` would have to
  compute the same rollout in line. That is two code paths for one result: a real cost for one developer.
- **A rollout with the live seed sees the future dice** (row 10): it knows which hits will be critical and where the
  aim errors will fall. For CPU-only stretches it is a perfect prediction; against a human it is still "peeking" at
  rolls the player cannot know. If that is unwanted, give the copy its own stream derived from the live seed by a hash
  (as `S.pseed` is, js/game.js:425): still deterministic, no longer the true future.
- **A rollout also sees through the fog of war**: the copy is the whole match, and the Rift has fog on by default
  (js/game.js:440). A lookahead for a CPU would use enemy positions that CPU cannot see, unless hidden units are
  removed or frozen in the copy.
- A copy stepped with `step` runs every CPU's `aiInput`. If `aiInput` itself starts lookaheads, the copy must carry a
  flag that turns them off, or the cost explodes (rollouts inside rollouts).
- The golden-master replay of Skirmish (tests/golden.test.js) and the six save tests would catch an unguarded rollout
  immediately, since any drift in `seed` changes every later tick.

### Gaps
- Not tested in a browser or in a real Worker; rows 7 and 9 are the nearest equivalents in Node.
- The checks ran 300 ticks from one Rift state (plus one Skirmish state for row 5). A leak that only shows in rarer
  events (a boss kill, an inhibitor rebuilding) inside a rollout would not have been seen; the code reading found none.

## 7. Is there a cheaper abstraction already in the code that could stand in for a rollout?

### Takeaway
Yes: `fightPow`, `estDmg`, `mvEst` and `burst` cost about 0.1 to 2 µs a call. A whole "who wins this fight" estimate for
ten Pokémon (10 `fightPow` + 50 `burst`) costs 0.05 to 0.13 ms on this server, about a fifth of one Rift tick, and 300
to 900 times less than a one-second Rift rollout. They are static (no movement, no cooldown timeline, no towers), which
is exactly what the measured weaknesses are about, so they would need extending, not replacing.

### Cited Findings
- What they compute (code): `estDmg(S, src, tgt, o)` is `hurt()`'s sum without the random spread, critical hits and rarer
  abilities (js/game.js:2030 to 2040); `burst(S, u, m)` is two basic attacks plus each ready damaging move (2042 to
  2046); `fightPow(S, m)` is health and shield scaled by level, items, a ready Ultimate and cooldowns (2049 to 2054);
  `mvEst(S, u, m, mv)` is `estDmg` for a move times the share of its hits that usually land (2325 to 2326).
- Measured cost, nanoseconds per call, passes 2 to 5 of 5 (wall time inside the vm context on the real Pokémon of the
  saved states; load average was 3.5, so these are upper figures). Command: `node bench_micro.js snap_rift_0_m7.json snap_rift_2_m12.json snap_skirmish_0_m5.json`.

| State | `fightPow` | `estDmg` (ready options) | `mvEst` (a move, builds its options) | `mvEst` (the Ultimate) | `burst` | whole-fight estimate (every Pokémon's `fightPow` + `burst` on every foe) |
|---|---|---|---|---|---|---|
| Rift #0, minute 7 (10 Pokémon) | 246 / 178 / 159 / 199 | 632 / 381 / 386 / 701 | 939 / 841 / 915 / 1,072 | 795 / 989 / 997 / 756 | 1,038 / 922 / 1,382 / 1,611 | 52 / 58 / 72 / 75 µs |
| Rift #2, minute 12 (10 Pokémon) | 150 / 141 / 153 / 193 | 529 / 386 / 373 / 604 | 895 / 1,229 / 1,122 / 1,323 | 678 / 772 / 1,183 / 1,297 | 1,563 / 1,541 / 2,122 / 2,260 | 97 / 77 / 126 / 98 µs |
| Skirmish #0, minute 5 (6 Pokémon) | 114 / 112 / 117 / 145 | 341 / 371 / 622 / 402 | 682 / 879 / 894 / 658 | 650 / 655 / 988 / 635 | 1,569 / 1,568 / 1,620 / 1,659 | 41 / 28 / 36 / 29 µs |

- For scale: one think today costs 45 to 75 µs (question 2), so a think already amounts to a few dozen such calls.
  One Rift rollout of one second costs 34,000 to 48,000 µs (question 4).

### Inferences
- A think could afford hundreds of these estimates before it doubled the CPU logic's share: 100 extra `mvEst` calls in
  every think is about 0.1 ms x 0.67 thinks a tick = 0.07 ms a Rift tick on this server, about 10% of the tick.
- A middle road between the static estimates and the real engine is an "exchange estimate": step only the handful of
  Pokémon in a fight forward in coarse steps (say 10 steps of 0.3 s) using `estDmg`, cooldowns, tower shots and travel
  time. At roughly 10 Pokémon x 10 steps x a few `estDmg` calls that is on the order of 0.1 to 0.3 ms on this server:
  100 to 400 times cheaper than a 3-second Rift rollout, cheap enough for a few per second per team on a mid-range
  phone. This is a design estimate built from the measured call costs, not something that exists or was measured.
- The measured weaknesses that a lookahead might fix (knocked out alone against two or more, Ultimates held, one-sided
  Rift matches) are about who else arrives and when; `fightPow` sums already answer "who is here now". The missing term
  is time (who can arrive within N seconds), which is arithmetic on positions and speeds, not a simulation.

### Gaps
- Accuracy of these estimates against what actually happens in the engine was not measured (for example: how often does
  the side with more summed `fightPow` win the fight). That comparison is cheap to run offline with the real engine and
  would say how much a better estimate could gain.
