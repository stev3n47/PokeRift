# State machines, behaviour trees, GOAP and HTN planners for the CPUs of a small browser MOBA

STATUS: PRELIMINARY (first save, 2026-12-07). The session's network refused the primary sources on the first attempt
(www.gameaipro.com, www.gamedeveloper.com, alumni.media.mit.edu did not resolve). Nothing below under "Gaps" has been
checked against a source yet; it is the researcher's recollection and is labelled so. The file will be replaced once
the sources have been read.

## For this game: which measured weak spots are sequencing or planning problems, and which are evaluation problems?

### Takeaway
Preliminary, inference only: of the eight weak spots in the brief, at most two have a sequencing part (coins unspent:
"go home, shop, come back before the boss"; knocked out alone while already retreating: the trip home is a multi-step
errand that the team layer does not cover). The other six are evaluation or balance problems (when is an Ultimate worth
using, how much is the ring worth against health, how hard the snowball rules bite, the `DIFF` table, the base's heal
rate in Duel, the "horde counts as minions" rule) that no change of decision architecture touches.

### Cited Findings
- The current CPU is a fixed order of checks with early returns per Pokémon (dodge, go home, fight or not, target,
  kiting, moves, items, shop) plus a Rift team layer that scores plans twice a second and hands out calls — read in
  `/home/user/PokeRift/research_notes/PokeRift CPU logic algorithm options/00_brief.md` and
  `/home/user/PokeRift/docs/DESIGN.md`, section "## CPU Pokémon" (local files, read 2026-12-06).
- Persistent per-CPU state is small: a grep for `u.ai.<field>` in `js/game.js` finds only `D`, `build`, `fT`, `role`,
  `ln`, `lnNow`, `side` written with that spelling (measured here: Grep `u\.ai\.[a-zA-Z_]+` on js/game.js, 13 hits).
  Other fields may be reached through an alias, so this is a lower bound.

### Inferences
- The game already has the two-level shape (team plan above, reactive individual below). What it lacks, if anything,
  is a small amount of per-Pokémon "errand" state between the two: a committed multi-step intention with a deadline
  (recall, shop, walk back, be at the den by t).
- Rewriting the cascade as a behaviour tree would re-express the same priorities in another notation; it would not
  change any number in the brief by itself.

### Gaps
- Not yet verified against sources: every claim about Halo, F.E.A.R., Killzone, Transformers, Horizon, and the cost
  figures for planners. To be filled in the next save.

## Sources found so far (search summaries only, pages not opened)
- Game AI Pro 3 has two chapters on the bots of Epic's MOBA Paragon: chapter 32 "Paragon Bots: A Bag of Tricks"
  (Mieszko Zieliński) and chapter 24 "Being Where It Counts: Telling Paragon Bots Where to Go" (the strategic layer) —
  search summary of [O'Reilly listing](https://www.oreilly.com/library/view/game-ai-pro/9781351647748/xhtml/47_Chapter32.xhtml); not opened.
- Ronimo's Awesomenauts (a 2D MOBA) shipped bots on behaviour trees built in an in-house editor, and "dropped priority
  trees in favour of simple if-else trees" because designers wanted more than one action per tick — search summary of
  [The AI tools for Awesomenauts](https://sunlightf.blogspot.com/2014/06/the-ai-tools-for-awesomenauts.html) (a mirror of the developer's blog post); not opened.
