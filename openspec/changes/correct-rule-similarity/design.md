# Evidence for rule similarity reports

- Use Node 24 with the catalog's Python 3 and PyYAML 6 environment. The router owns header parsing. The pack validator owns member syntax.
- Run `node bin/audit-rule-clusters.mjs --json` for eligible pair counts and the ten highest positive scores. Shared membership in any pack excludes a pair.
- Run `node bin/suggest-pack-membership.mjs --json` for unassigned rules. Pass `--rule compliance` to explore other packs. A fully assigned catalog returns an empty array.
- Compare sets of three consecutive Unicode code points after whitespace folding, lowercasing and NFC normalization. Keep the established thresholds. Editorial review must confirm meaning and scope before merging anything.
- Five fixture failures on the original commands exposed parsing, membership, argument, path and alias defects. An initial integration failure exposed the packaged changelog. Seven focused cases now cover these and tied rankings.
- An independent Python implementation using tuple sets, direct pack YAML and full sorting matched the eligible count of 20,087 across 228 rules in 19 packs, the top ten and three explicit suggestion lists.
- One local run changed from 11.32 seconds to 1.18 seconds. This timing is illustrative. The commands make no remote requests.

## Section review

### bin/lib/rule-similarity.mjs

- Lines 1–6. Locate the reports relative to the module without interpreting encoded URL pathnames. [nodejs.org](https://nodejs.org/api/esm.html).
- Lines 7–14. Ignore Python environment overrides and drop the implicit current directory while retaining installed user packages. [docs.python.org](https://docs.python.org/3/using/cmdline.html).
- Lines 15–21. Check local folders and regular entries before reading bodies. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 22–28. Use router metadata boundaries and omit change history. [pyyaml.org](https://pyyaml.org/wiki/PyYAMLDocumentation).
- Lines 29–37. Validate declared pack data and reject unknown rule references. [pyyaml.org](https://pyyaml.org/wiki/PyYAMLDocumentation).
- Lines 38–40. Transfer only body strings and membership lists. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 41–47. Normalize canonical equivalents before deduplicating trigrams by code point. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize).
- Lines 48–55. Compute intersection over union and assign zero when either input has no features. [docs.scipy.org](https://docs.scipy.org/doc/scipy/reference/generated/scipy.spatial.distance.jaccard.html).
- Lines 56–63. Parse only supported switches and reject repeated target selection. [nodejs.org](https://nodejs.org/api/util.html).
- Lines 64–72. Invoke Python with a fixed program, bounded duration and bounded output. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 73–85. Build one set of features and one owner set per rule. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 86–92. Send diagnostics to standard error and propagate failure. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/process.html).

### bin/audit-rule-clusters.mjs

- Lines 1–11. Use the shared module for command line reporting. [nodejs.org](https://nodejs.org/api/esm.html).
- Lines 12–19. Enumerate distinct pairs and exclude intersecting owner sets. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 20–26. Keep a stable bounded ranking and count eligible pairs independently. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort).
- Lines 27–35. Apply the existing local review thresholds to positive similarity values. [docs.scipy.org](https://docs.scipy.org/doc/scipy/reference/generated/scipy.spatial.distance.jaccard.html).
- Lines 36–50. Keep machine output separate from human guidance. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/process.html).

### bin/suggest-pack-membership.mjs

- Lines 1–8. Use the explicit target or derive unassigned rules from ownership. [nodejs.org](https://nodejs.org/api/util.html).
- Lines 9–15. Union the existing per-rule features without forming artificial character sequences between documents. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/Symbol.iterator).
- Lines 16–22. Order positive scores consistently across runs. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort).
- Lines 23–37. Emit a clear empty state and preserve the JSON array contract. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/process.html).

### tests/rule-similarity.test.mjs

- Lines 1–20. Create and dispose of isolated checkouts. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 21–48. Execute real commands with controlled files and enforce successful JSON parsing. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 49–55. Compare composed and decomposed accents with a supplementary code point. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize).
- Lines 56–59. Run from a checkout containing characters encoded in file URLs. [nodejs.org](https://nodejs.org/api/esm.html).
- Lines 60–69. Verify owner exclusion and correct boundaries between short rules. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 70–85. Require an unsuccessful exit and no report for invalid selections. [nodejs.org](https://nodejs.org/api/util.html).
- Lines 86–91. Exercise the local file restriction with a symbolic link. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 92–100. Distinguish omitted history from a missing declared file. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 101–111. Prove stable ordering and the ten-result limit with identical bodies. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/test.html).
