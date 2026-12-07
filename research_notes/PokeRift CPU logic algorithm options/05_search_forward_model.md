# Decision-time search with the game as a forward model (MCTS, portfolio/script search, RHEA, rollouts)

STATUS: first draft, written before the primary sources were read. Everything below marked "(search summary)" is known
only from a search engine's summary of the page, not from the page itself. This file is being replaced by a fuller version.

## What do the RTS combat papers show?

### Takeaway
Search over scripts (not raw actions) is the form that worked at real-time budgets in RTS combat; published budgets are
5 ms (8 v 8, alpha-beta) to 40 ms (up to 50 v 50, portfolio greedy search) per decision on a desktop core, using a
purpose-built fast combat simulator, not the full game.

### Cited Findings
- Churchill, Saffidine and Buro (AIIDE 2012): an alpha-beta search for durative moves "can defeat commonly used AI scripts
  in RTS game combat scenarios of up to 8 vs. 8 units running on a single core in under 5ms per search episode"; scripts
  are used for move ordering and for state evaluation via playouts; commonly used combat scripts are "highly exploitable"
  (search summary) — [AAAI OJS](https://ojs.aaai.org/index.php/AIIDE/article/view/12527)
- Churchill and Buro (CIG 2013): Portfolio Greedy Search outperforms Alpha-Beta and UCT for StarCraft combat of up to
  50 v 50 units under 40 ms per search episode (search summary) —
  [Semantic Scholar](https://www.semanticscholar.org/paper/Portfolio-greedy-search-and-simulation-for-combat-Churchill-Buro/f78a522c99cd3056dbfbbeae9d3410f08ab12027)
- Barriga, Stanescu and Buro (AIIDE 2015): Puppet Search is "an adversarial search framework based on scripts that can
  expose choice points to a look-ahead search procedure" (search summary) —
  [AAAI OJS](https://ojs.aaai.org/index.php/AIIDE/article/view/12779)

### Inferences
- To be written after reading the papers.

### Gaps
- Exact win rates not yet read from the papers.

## Remaining key questions
Not yet written: GVGAI/RHEA at 40 ms; simultaneous moves and fog; rollouts with the bot as its own policy; cost and
cheaper abstractions; determinism; verdict for this game.
