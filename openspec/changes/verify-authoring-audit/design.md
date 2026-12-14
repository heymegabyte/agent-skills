# Check authoring metadata against router behavior

The previous parser missed the router's `dependsOn` field and treated YAML quotes as part of graph IDs.
The local router uses the enclosing directory for skills and `rules/<stem>` for rules.

## Section research

### bin/audit-skill-authoring.mjs

- Lines 1–13. Use the dashboard envelope and explicit flags. [args](https://nodejs.org/api/util.html), [exit](https://nodejs.org/api/process.html).
- Lines 14–23. Keep purpose and activation wording advisory. [skills](https://agentskills.io/specification).
- Lines 24–28. Require a directory or regular file in the expected location. Presence alone cannot establish evaluation quality. [fs](https://nodejs.org/api/fs.html), [evals](https://agentskills.io/skill-creation/evaluating-skills).
- Lines 29–60. Track active ancestors separately from completed vertices to distinguish back edges from shared dependencies. [graph](https://networkx.org/documentation/stable/reference/algorithms/generated/networkx.algorithms.cycles.find_cycle.html), [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 61–88. Preserve catalog identifiers and deduplicate outgoing edges. Flag unreadable headers separately. [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set), [yaml](https://yaml.org/spec/1.2.2/).
- Lines 89–113. Distinguish missing targets, cycles and empty graphs. [graph](https://networkx.org/documentation/stable/reference/algorithms/generated/networkx.algorithms.cycles.find_cycle.html).
- Lines 114–126. Keep human-readable findings and dashboard severity totals consistent. [exit](https://nodejs.org/api/process.html).
- Lines 127–138. Set the exit code after writing so piped JSON has time to drain. [args](https://nodejs.org/api/util.html), [exit](https://nodejs.org/api/process.html).

### bin/lib/audit-catalog.mjs

- Lines 1–18. Load the adjacent router and enumerate sorted top-level files. [path](https://docs.python.org/3/library/pathlib.html), [spawn](https://nodejs.org/api/child_process.html).
- Lines 19–33. Resolve local files before reading and distinguish missing metadata from parse failures. [path](https://docs.python.org/3/library/pathlib.html), [yaml](https://yaml.org/spec/1.2.2/).
- Lines 34–41. Return only description and string IDs. Prefer the router key and fall back to legacy lists. [python](https://docs.python.org/3/library/json.html), [yaml](https://yaml.org/spec/1.2.2/).
- Lines 42–47. Preserve metadata fields for existing discovery callers. [python](https://docs.python.org/3/library/json.html).
- Lines 48–62. Constrain the synchronous reader and reject incomplete subprocess output. [spawn](https://nodejs.org/api/child_process.html).
- Lines 63–100. Keep the existing introduction heuristic scoped to visible text, skipping fenced examples and comments. [common](https://spec.commonmark.org/0.31.2/).

### tests/authoring-audit.test.mjs

- Lines 1–26. Use disposable fixture directories and invoke the real CLI. [test](https://nodejs.org/api/test.html), [fs](https://nodejs.org/api/fs.html), [spawn](https://nodejs.org/api/child_process.html).
- Lines 27–44. Exercise folded descriptions, quoted flow and block lists, and human and JSON output. [yaml](https://yaml.org/spec/1.2.2/), [graph](https://networkx.org/documentation/stable/reference/algorithms/generated/networkx.algorithms.cycles.find_cycle.html).
- Lines 45–55. Exercise legacy self-references and nested metadata. [yaml](https://yaml.org/spec/1.2.2/), [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 56–69. Reject duplicate keys, invalid lists and missing targets. [yaml](https://yaml.org/spec/1.2.2/), [assert](https://nodejs.org/api/assert.html).
- Lines 70–84. Check file types, advisory status and precedence of current dependency IDs. [fs](https://nodejs.org/api/fs.html), [evals](https://agentskills.io/skill-creation/evaluating-skills).
- Lines 85–92. An empty catalog must surface an operational error. [exit](https://nodejs.org/api/process.html).
- Lines 93–106. Exercise shared paths and a large failing report through a pipe. [graph](https://networkx.org/documentation/stable/reference/algorithms/generated/networkx.algorithms.cycles.find_cycle.html), [spawn](https://nodejs.org/api/child_process.html), [exit](https://nodejs.org/api/process.html).

## Verification boundary

Local fixtures and the checked-out catalog exercise authoring only.
The command cannot establish whether an evaluation suite passes or a client loads a skill.
