## Decision

The 54,000-token profile must accommodate mandatory rules and a seven-item website recovery set. At the baseline, a site generation request admitted general site guidance and dropped its own skill. A deploy request loaded the completion rule but its mandatory reason kept it off the shortlist. The native hook reads that shortlist.

Explicit references keep prompt order. For other direct matches compare the number of literal words, then the normalized skill name, followed by existing priority, cost and identifier. Placeholder values contribute no extra words. Only declared matches can earn the name preference.

The hook lists up to three specific deferred identifiers separately for on-demand lookup. They remain outside selected content and its token count. An explicit reference can still exceed the budget if its entire dependency group cannot fit.

## Verification

Exercise all 116 shared literals and 49 explicit names at both budgets with an isolated index. Keep the seven recovery entries, reject missing dependencies and check the real hook. The default profile shows all intended entries. The lean profile defers the integrations reference on site generation and the detailed page gates on website builds.

### bin/skill-router.py

- Lines 741–788. Collect all matching declarations using the existing cached patterns. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 789–798. Use tuple ordering and literal words to compare specificity. [docs.python.org](https://docs.python.org/3/library/stdtypes.html).
- Lines 918–956. Use deterministic rank keys independent of database row order. [www.sqlite.org](https://www.sqlite.org/lang_select.html).
- Lines 957–981. Preserve complete dependency groups under the same cap. [docs.python.org](https://docs.python.org/3/howto/sorting.html).
- Lines 1259–1288. Keep the route on a single SQLite snapshot. [docs.python.org](https://docs.python.org/3/library/sqlite3.html).
- Lines 1412–1429. Preserve explicit references and distinguish deferred matches. [developers.openai.com](https://developers.openai.com/codex/skills/).
- Lines 1455–1468. Expose only catalog identifiers as deferred references. [agentskills.io](https://agentskills.io/specification).

### bin/prompt-hydration-hook.mjs

- Lines 80–115. Keep the native hook shortlist and optional context separate. [code.claude.com](https://code.claude.com/docs/en/hooks).
- Lines 104–114. Deduplicate and validate dropped references before truncating. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).

### tests/route-health.test.mjs

- Lines 1–24. Fail the CLI on missing source or invalid output even if an installed router exists. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 25–56. Verify both profiles and extract the mandatory entries from an actual hook response. [code.claude.com](https://code.claude.com/docs/en/hooks).
- Lines 89–110. Keep multilingual prompt data on stdin and out of child failure messages. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 111–124. Reject invalid UTF-8 and malformed requests before maintenance handling. [nodejs.org](https://nodejs.org/api/util.html).
- Lines 57–88. Run the isolated hook with adversarial fixture identifiers. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 125–152. Verify separate selection and deferred output through the native hook. [code.claude.com](https://code.claude.com/docs/en/hooks).

### tests/skill-router-contract.test.py

- Lines 82–131. Reverse insertion order and exercise multiple matching declarations. [docs.python.org](https://docs.python.org/3/howto/sorting.html).

- Lines 132–168. Exercise complete dependency groups on either side of the budget boundary. [docs.python.org](https://docs.python.org/3/library/sqlite3.html).
- Lines 169–199. Replace the catalog during selection and stub embedding results at and above threshold. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 200–211. Reverse unordered SQL results to check the deterministic tie breaker. [www.sqlite.org](https://www.sqlite.org/lang_select.html).
- Lines 212–227. Check invalid input never dispatches using a patched route command. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 228–236. Exercise duplicate keys in nested evidence records. [docs.python.org](https://docs.python.org/3/library/json.html).

### tests/skill-router-operations.test.py

- Lines 1–40. Isolate state and choose explicit budgets. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 41–59. Exercise overlapping requests and stronger explicit references. [developers.openai.com](https://developers.openai.com/codex/skills/).
- Lines 60–95. Check the catalog in both profiles with a shared in-memory index. [docs.python.org](https://docs.python.org/3/library/sqlite3.html).
- Lines 96–116. Check ten operations requests against both profile budgets. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 117–142. Preserve vendor directories and existing symbolic links across repeated refreshes. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 143–157. Check adjacent requests cannot falsely claim direct trigger matches. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 158–169. Confirm operations skills have neither pack nor project activation by default. [agentskills.io](https://agentskills.io/specification).
