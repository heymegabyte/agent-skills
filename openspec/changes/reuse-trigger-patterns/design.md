## Decision

The initial real gate exceeded 30 seconds while competing workloads were active. Use a 2,048-entry bound for the observed 1,126 unique normalized triggers. Confidence 0.95 for eliminating redundant compilation. Host scheduling can still affect duration.

### bin/skill-router.py

- Lines 28–30 and 637–663 cache only the expression built from one normalized catalog phrase. [Bounded memoization](https://docs.python.org/3/library/functools.html) avoids retaining user prompts and allows eviction.
- Lines 637–663 preserve wildcard expansion, [literal escaping and boundary matching](https://docs.python.org/3/library/re.html). Query current SQLite rows on each route.

### tests/skill-router-contract.test.py

- Lines 33–52 exercise reuse, literal punctuation, wildcard spacing, negative word boundaries and replacement of an active trigger. [SQLite](https://docs.python.org/3/library/sqlite3.html) holds the temporary data.
