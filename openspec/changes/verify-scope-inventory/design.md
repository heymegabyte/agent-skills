# Reconcile the engineering inventory

From the repository root run the following commands with Python 3.11 or newer. Keep the report private because it includes full repository names.

```sh
C=openspec/changes/verify-scope-inventory
python3 -B "$C/test_reconcile.py"
python3 -B "$C/reconcile.py"
```

## Results on the December 20 snapshots

- The two outer summaries still say 40 consumers. The updated nested summary and the named consumer records agree on 42. Use the full repository names from `consumerPairCounts`.
- Of 43 package keys in those records, one occurs only with an empty list. The 42 populated packages yield 1,741 distinct raw pairs. The older catalog contains 1,351, all present in that union.
- Two comment fragments fail the identifier filter. Removing type prefixes and deduplicating the remaining candidates gives 1,725 pairs. This heuristic can exclude valid Unicode and string names.
- The two counts for inbox.vision increase from 484 to 485 and from four to five. The corrected raw total is 746. This does not prove that the corresponding imports execute.
- Both organizations with a homebrew-tap row recorded a local clone. Keep the 73 clone flags distinct from the 72 confirmed origins in [committed source verification](../verify-consumer-imports/design.md).
- Use the source verifier for syntax. Preserve the historical snapshots so their different collection methods remain visible. An inconsistent aggregate stops the check. Known differences between counting methods appear in the report.

## Section review

The line references below describe revision `4bb00a80`. See the [current observation checks](../validate-standards-observation-types/design.md).

### openspec/changes/adopt-engineering-standards-kit/scope-inventory.json

- Lines 1–6. [GitHub repository identity](https://docs.github.com/en/rest/repos/repos#list-organization-repositories) and [CLI pagination](https://cli.github.com/manual/gh_api) explain the source fields. The offline check cannot establish current organization membership.
- Lines 7–20. Recount stack and dependency flags. [Manifest dependencies](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/) alone cannot show source use.
- Lines 21–604. Count a consumer once per package and each distinct recorded [package specifier](https://docs.npmjs.com/cli/v11/using-npm/package-spec/) once per consumer. Multiple ranges can refer to the same installed release.
- Lines 605–629. Recompute totals separately. [File routes](https://tanstack.com/router/latest/docs/framework/react/routing/file-based-routing), [route elements](https://reactrouter.com/api/components/Route) and [Hono declarations](https://hono.dev/docs/api/routing) measure different things.
- Lines 630–637. Keep the original aggregate alongside per-consumer results. Prefer [source verification](../verify-consumer-imports/design.md) for individual imports.
- Lines 638–673. Recount files. Discovery differs for [Codex](https://developers.openai.com/codex/guides/agents-md/), [Claude](https://code.claude.com/docs/en/memory) and [Gemini](https://geminicli.com/docs/cli/gemini-md/). Presence alone cannot establish effective instructions.
- Lines 638–673. [Hook paths](https://git-scm.com/docs/githooks) and [MCP configuration scopes](https://code.claude.com/docs/en/mcp) limit what repository files establish. Machine-local settings remain outside this check.
- Lines 638–673. Compare workflow counts only. Absence of push and pull request triggers cannot establish dispatch-only behavior under [workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax) and [event rules](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows).
- Lines 674–684. Recompute all four totals and reject duplicate [repository identities](https://docs.github.com/en/rest/repos/repos#list-organization-repositories).
- Lines 685–4458. Reconcile each row against its organization, local flag, dependency distribution, routing and infrastructure summaries. Keep absent adoption data separate from zero [dependencies](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).

### openspec/changes/adopt-engineering-standards-kit/theme-tools-usage-catalog.json

- Lines 1–17. Compare nested and outer totals against the consumer map. Retain [JSON key uniqueness](https://www.rfc-editor.org/rfc/rfc8259) checks during decoding.
- Lines 18–1424. Compare every raw package and name pair in both directions. Preserve type prefixes in the historical comparison. [TypeScript modules](https://www.typescriptlang.org/docs/handbook/2/modules.html) distinguish type imports.
- Lines 1425–3566. Reject ambiguous [repository joins](https://docs.github.com/en/rest/repos/repos#list-organization-repositories) and duplicate entries. Report unparsed locations without printing their contents.

### reconcile.py

- Lines 1–48. Reject duplicate keys before dictionary conversion using [JSON decoder hooks](https://docs.python.org/3/library/json.html).
- Lines 49–132. Check inventory dimensions independently and distinguish [package references](https://docs.npmjs.com/cli/v11/using-npm/package-spec/) from installations.
- Lines 133–196. Require unique [owner and repository identity](https://docs.github.com/en/rest/repos/repos#list-organization-repositories) for each join. Keep raw, normalized and declared counts separate.

### test_reconcile.py

- Lines 1–55. Exercise known totals and deliberately corrupt inputs using [unit tests](https://docs.python.org/3/library/unittest.html). Run the tests when either input changes and review any revised baseline.
