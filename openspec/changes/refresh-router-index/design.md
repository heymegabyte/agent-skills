# Router index consistency

- Identify reusable vectors by a [SHA-256 digest](https://docs.python.org/3/library/hashlib.html) of the model, dimensions and exact truncated request text. Legacy body-only hashes invalidate on the next local sync.
- Validate [dimensions](https://developers.cloudflare.com/workers-ai/models/bge-base-en-v1.5/), [finite components](https://docs.python.org/3/library/math.html) and [JSON representation](https://docs.python.org/3/library/json.html) before caching and scoring.
- Stage any new vectors before a short [SQLite transaction](https://docs.python.org/3/library/sqlite3.html). Use the same [upsert](https://sqlite.org/lang_upsert.html), pruning and metadata digest in both refresh paths. Avoid model requests during ordinary metadata updates.
