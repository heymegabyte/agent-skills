## Decision

Give explicit matches a separate ordering tier. Confidence 0.96. Increasing just one skill’s priority would preserve the failure for other requests. At 54,000 estimated tokens the inventory request admitted 16 pack entries while omitting the inventory skill. A Cloudflare MCP portal request admitted 13 indirect entries and lost the same skill.

### bin/skill-router.py

- Lines 773–799 sort on ordered classes, reason-adjusted priority, estimated cost and identifier. [Tuple sorting](https://docs.python.org/3/howto/sorting.html) establishes an explicit tie break because [SQLite row order](https://www.sqlite.org/lang_select.html) without an ordering clause carries no guarantee.
- Lines 800–821 keep the existing dependency group union and capacity check. This remains a greedy fit. The [skill evaluation guidance](https://developers.openai.com/blog/eval-skills) motivates checking actual outcomes at the budget boundary.

### tests/skill-router-contract.test.py

- Lines 33–55 check a direct group requiring five tokens after five mandatory or reserved tokens. The nine-token budget skips the group intact. Both input orders use an [in-memory database](https://docs.python.org/3/library/sqlite3.html).

## Limit

A direct match can still be displaced by mandatory guidance, recovery rules, or other direct matches. These are estimates before provider-specific tokenization.
