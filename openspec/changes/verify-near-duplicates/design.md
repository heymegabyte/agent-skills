## Scope

Use a single line scan for top-level fences. Nested Markdown containers and language-specific segmentation remain outside this heuristic. Review every match manually.

### bin/audit-near-duplicates.mjs

- Lines 1–15. Locate the rule directory from the module URL and retain the 0.03 threshold used by the dashboard. [Node URL](https://nodejs.org/api/url.html)
- Lines 16–29. Exclude common words from topic hints only. A set prevents duplicate entries from weighting words. [ECMAScript sets](https://tc39.es/ecma262/multipage/keyed-collections.html)
- Lines 30–35. Require complete initial metadata delimiters before dropping any lines. [Front matter](https://jekyllrb.com/docs/front-matter/)
- Lines 36–49. Match fence type, minimum length, indentation and closing syntax through EOF. [CommonMark](https://spec.commonmark.org/0.31.2/#fenced-code-blocks)
- Lines 50–54. Lowercase and normalize to NFC. Preserve marks in words of three or more code points. [Unicode normalization](https://www.unicode.org/reports/tr15/) [ECMAScript text](https://tc39.es/ecma262/multipage/text-processing.html) [Unicode boundaries](https://www.unicode.org/reports/tr29/)
- Lines 55–68. Generate overlapping triples in order and remove duplicate triples. [Shingles](https://www.elastic.co/docs/reference/text-analysis/analysis-shingle-tokenfilter) [ECMAScript sets](https://tc39.es/ecma262/multipage/keyed-collections.html)
- Lines 69–85. Iterate the smaller set for intersection over union. Empty comparisons provide no matching evidence. [Jaccard](https://scipy.github.io/devdocs/reference/generated/scipy.spatial.distance.jaccard.html)
- Lines 86–117. Rank shared topics by combined frequency with deterministic code unit ties. [ECMAScript ordering](https://tc39.es/ecma262/multipage/abstract-operations.html#sec-islessthan)
- Lines 118–131. Count each term in a map to preserve occurrence frequencies for hints. [ECMAScript sets](https://tc39.es/ecma262/multipage/keyed-collections.html)
- Lines 132–160. Sort direct regular Markdown entries and skip links before reading. [Node filesystem](https://nodejs.org/docs/latest-v24.x/api/fs.html)
- Lines 161–194. Visit each unordered pair once and apply the threshold before rounding. Stable sorting keeps ties in path order. [ECMAScript sort](https://tc39.es/ecma262/multipage/indexed-collections.html#sec-array.prototype.sort)
- Lines 195–212. Format scores and optional topic hints for people. [CLI guidelines](https://clig.dev/)
- Lines 213–242. Preserve the human summary, empty result and review guidance. [CLI guidelines](https://clig.dev/)
- Lines 243–268. Keep numerical summary fields and the four-decimal pair representation. [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259.html)
- Lines 269–297. Reject unexpected arguments with status 2. Let Node finish pending writes on success. [Node process](https://nodejs.org/docs/latest-v24.x/api/process.html#processexitcode)

### tests/near-duplicates.test.mjs

- Lines 1–16. Copy the CLI under a temporary path with URL-sensitive characters and register cleanup. [Node test](https://nodejs.org/api/test.html) [Node URL](https://nodejs.org/api/url.html)
- Lines 17–29. Capture real subprocess output and check status before parsing. [Node child processes](https://nodejs.org/api/child_process.html)
- Lines 30–36. Distinguish delimiter prefixes from exact lines with CRLF endings. [Front matter](https://jekyllrb.com/docs/front-matter/)
- Lines 37–47. Exercise mixed markers, short closers, inline text and EOF. [CommonMark](https://spec.commonmark.org/0.31.2/#fenced-code-blocks)
- Lines 48–56. Verify canonically equivalent Ukrainian terms and lexical topic ties. [Unicode normalization](https://www.unicode.org/reports/tr15/) [ECMAScript ordering](https://tc39.es/ecma262/multipage/abstract-operations.html#sec-islessthan)
- Lines 57–65. Check both sides of the inclusive similarity cutoff. [Jaccard](https://scipy.github.io/devdocs/reference/generated/scipy.spatial.distance.jaccard.html)
- Lines 66–78. Test set semantics, empty input and human advisory output. [ECMAScript sets](https://tc39.es/ecma262/multipage/keyed-collections.html) [CLI guidelines](https://clig.dev/)
- Lines 79–86. Exclude directory and symlink fixtures from file counts. [Node filesystem](https://nodejs.org/docs/latest-v24.x/api/fs.html)
- Lines 87–95. Read 4,005 tied pairs through a pipe and check for truncation and repetition. [Node process](https://nodejs.org/docs/latest-v24.x/api/process.html#processexitcode) [Node assertions](https://nodejs.org/api/assert.html)
- Lines 96–101. Ensure a mistyped flag produces a diagnostic and no report. [CLI guidelines](https://clig.dev/)
