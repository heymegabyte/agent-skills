## Decision

Use the catalog and parser from verify-crosslink-audit, with rule paths as source identities. Preserve repeated inbound mentions, a damping factor of 0.85 and a fixed twenty iterations. The previous rank calculation lost the score of every dangling node on each round.

## Research by section

### bin/audit-crosslink-graph.mjs

- Lines 1–12. Keep advisory CI behavior and the dashboard contract. Limit graph sources to rules while using the shared wiki dialect for resolution. [CLI guidance](https://clig.dev/) [Wiki links](https://help.obsidian.md/links)
- Lines 13–31. Use canonical paths to distinguish rules, commands and nested documents. Store each reference once as an outgoing edge, retaining repetition as weight. [NetworkX PageRank](https://networkx.org/documentation/stable/reference/algorithms/generated/networkx.algorithms.link_analysis.pagerank_alg.pagerank.html) [Map order](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map)
- Lines 32–52. Add uniform dangling mass to the teleport term each round. Sinks still receive incoming contributions, and every iteration starts from a fresh score map. [PageRank algorithm](https://networkx.org/documentation/stable/reference/algorithms/generated/networkx.algorithms.link_analysis.pagerank_alg.pagerank.html) [Independent implementation](https://networkx.org/documentation/stable/_modules/networkx/algorithms/link_analysis/pagerank_alg.html)
- Lines 53–68. Test isolation using both directions. Rank unrounded scores before tie-breaking by slug and rounding the top fifteen entries. [Array sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort) [Map](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map)
- Lines 69–82. Keep a Markdown summary and explicitly present isolation for review. A disconnected rule can still be selected by a router. [GFM tables](https://github.github.com/gfm/#tables-extension-) [CLI output](https://clig.dev/#output)
- Lines 83–92. Reject invalid flags and let piped output finish. Keep findings advisory and distinguish errors by exit status 2. [Argument parsing](https://nodejs.org/api/util.html#utilparseargsconfig) [Node exit handling](https://nodejs.org/api/process.html#processexitcode)

### tests/links-graph.test.mjs

- Lines 1–33. Copy the parser and CLI into disposable projects and verify child exits before parsing. [Node tests](https://nodejs.org/api/test.html) [Child processes](https://nodejs.org/api/child_process.html)
- Lines 34–47. Compare with the analytical three-node solution for two sinks and repeated references. [NetworkX dangling distribution](https://networkx.org/documentation/stable/reference/algorithms/generated/networkx.algorithms.link_analysis.pagerank_alg.pagerank.html)
- Lines 48–59. Separate nested rules and non-rule destinations. Ignore code, comments and unresolved links. [Code fences](https://spec.commonmark.org/0.31.2/#fenced-code-blocks) [Wiki aliases](https://help.obsidian.md/links)
- Lines 60–68. Check a uniform isolated graph with deterministic ties and the top-fifteen cutoff. [Array sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort)
- Lines 69–77. Exercise missing inventories, unknown flags and 800 long names through an actual pipe. [Node options](https://nodejs.org/api/util.html#utilparseargsconfig) [Node output](https://nodejs.org/api/process.html#processexitcode)

## Verification boundary

- Five fixture groups pass. The repository graph reads 220 rules and reports 233 nodes, 191 edges and 141 isolated rules.
- The fixed iteration count produces an estimate. The graph covers visible wiki references in rules only, so isolation is not proof of non-use.
