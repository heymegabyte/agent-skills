## Decision

Separate a site request from a single topic. Confidence 0.93 for the evaluated phrases. The first replay found 32 failures across two budgets. A trigger on any pack member used to mark the project as a website build. The duplicate parser accepted substrings without checking whether the checklist survived selection.

### bin/skill-router.py

- Lines 753–771 use [bounded phrase matches](https://docs.python.org/3/library/re.html) for creation requests and domain targets alongside literal manifest triggers. Dotted file names can resemble domain names. Natural-language intent outside the corpus is unverified.
- Lines 1052–1069 use one set of triggers from the [routing snapshot](https://docs.python.org/3/library/sqlite3.html) and retain existing project markers. Cache-only mode skips prompt inference.
- Lines 1128–1140 restrict automatic expansion to explicit build requests. A direct pack name remains eligible for selection. [Evaluation guidance](https://developers.openai.com/blog/eval-skills) motivates testing near misses.

### rules/website-build-manifest.md

- Lines 1–42 scope the two ambiguous triggers, preserve the path constraint and describe shortlist recovery. The [native path field](https://code.claude.com/docs/en/memory) and local organization selectors serve distinct consumers.

### bin/check-route-phrasing.mjs

- Lines 1–9 retain the Node entry point and propagate [child failure or timeout](https://nodejs.org/api/child_process.html) to all callers.

### bin/check-route-phrasing.py

- Lines 1–45 pair 21 site requests with nine adjacent requests using [skill evals](https://developers.openai.com/blog/eval-skills).
- Lines 46–94 isolate [temporary state](https://docs.python.org/3/library/tempfile.html), run the router on a shared per-profile database and assert the recovery list independently. No model calls or deployment occur.

### bin/lint-all.sh

- Lines 202–205 run the gate with the [Node wrapper](https://nodejs.org/api/child_process.html) used for direct invocation.
