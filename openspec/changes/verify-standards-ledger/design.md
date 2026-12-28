# Reconcile the engineering standards ledger

Run these from the repository root with Python 3.11 or later.

```sh
python3 -B openspec/changes/verify-scope-inventory/ledger.py
python3 -B tests/standards-ledger.test.py
```

The checker reads committed observations from the checkout. It makes no network requests and runs no commands from the ledger. Keep the two historical inventories intact. The new reconciliation supersedes aggregate claims in earlier cycles. A mismatch requires reviewing the underlying rows before accepting revised totals.

## What the totals mean

- The [inventory check](../verify-scope-inventory/design.md) joins usage records to unique repository identities. The declared cohort has 52 members. Of these, 41 have import records and 11 lack them. One more importer sits outside the cohort.
- The 43 package keys include one with only an empty list. The 1,741 raw pairs include two unparsed occurrences. The historical set of 1,351 pairs omits 390 raw pairs. Use [source verification](../verify-consumer-imports/design.md) for syntax.
- A recorded exit code describes the invocation. The Oxlint worksheet records 22 errors despite zero exits. The 65 baseline rows cover 53 distinct origin strings. Totals include repeated checkouts.
- The tarball worksheet contains 45 packages. Of these, 27 have multiple paths. Use manifest ranges and registry evidence to determine actual upgrade needs.
- The historical snapshots leave live coverage unknown. The checker cannot authenticate external reports, reconstruct the historical export method or establish current workflow triggers. No schedules were created.

## Section review

The line references below describe revision `a32f71e4`. See the [current observation checks](../validate-standards-observation-types/design.md).

### openspec/changes/adopt-engineering-standards-kit/ledger.json

- Lines 1–6. Preserve the owner and historical cycle while attaching a structured correction. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 7–16. Recount repository identities and preserve unknown website and runtime counts. [docs.github.com](https://docs.github.com/en/rest/repos/repos).
- Lines 17–41. Retain fixture evidence and keep production rule promotion separate. [semgrep.dev](https://semgrep.dev/docs/writing-rules/testing-rules).
- Lines 42–66. The paginated collection claim belongs to the historical run and the local count uses stored rows. [cli.github.com](https://cli.github.com/manual/gh_api).
- Lines 67–96. Check the recorded Knip exit against its cycle and preserve unresolved findings. [knip.dev](https://knip.dev/reference/cli).
- Lines 67–96. Correct the duplication report to reflect a successful invocation with findings. [github.com](https://github.com/kucherenko/jscpd).
- Lines 97–126. Distinguish source imports from the export surface and leave parity open. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/2/modules.html).
- Lines 127–153. Remove the inference that absence of push and pull request references proves dispatch-only. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax).
- Lines 154–171. Nested sources and subpath exports require a consistent resolver before closing the independent review. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/modules/reference.html).
- Lines 172–181. Check the recorded query observation and exit without replaying a local query. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 182–190. Keep Semgrep fixture results scoped to the tested rules. [semgrep.dev](https://semgrep.dev/docs/writing-rules/testing-rules).
- Lines 191–199. Check the original change in strict mode. [github.com](https://github.com/Fission-AI/OpenSpec).
- Lines 200–208. Treat the recorded pack validator counts as historical. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).
- Lines 209–217. Preserve pagination scope and separate active rows from archived repositories. [cli.github.com](https://cli.github.com/manual/gh_api).
- Lines 218–226. Check the nonzero cycle two exit and retain unknown pass counts. [knip.dev](https://knip.dev/reference/cli).
- Lines 227–235. Check exit zero and retain the path-specific duplication measurements. [github.com](https://github.com/kucherenko/jscpd).
- Lines 236–241. Shell lint diagnostics are separate from parsing and runtime behavior. [www.shellcheck.net](https://www.shellcheck.net/wiki/SC2086).
- Lines 242–247. Retain the prior failed suite as cycle evidence. [github.com](https://github.com/DavidAnson/markdownlint-cli2).
- Lines 248–253. Limit type checking results to the recorded installable subset. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/compiler-options.html).
- Lines 254–259. Keep the failed subset distinct from the unchecked repositories. [eslint.org](https://eslint.org/docs/latest/use/command-line-interface).
- Lines 260–265. Record the installed linter scope separately from later standalone runs. [oxc.rs](https://oxc.rs/docs/guide/usage/linter/cli.html).
- Lines 266–271. Sum warning and error columns independently of process status. [oxc.rs](https://oxc.rs/docs/guide/usage/linter/cli.html).
- Lines 272–277. Keep within-checkout duplication totals separate from any cross-repository run. [github.com](https://github.com/kucherenko/jscpd).
- Lines 278–283. An executed rule check has a different scope from a source inventory. [semgrep.dev](https://semgrep.dev/docs/cli-reference).
- Lines 284–289. Preserve the historical ignore-pattern investigation. [github.com](https://github.com/DavidAnson/markdownlint-cli2).
- Lines 290–295. Retain the unresolved cycle-four failure alongside later fixes. [github.com](https://github.com/Fission-AI/OpenSpec).
- Lines 296–301. Working tree observations apply to the recorded checkout. [git-scm.com](https://git-scm.com/docs/git-status).
- Lines 302–307. Preserve the later documentation correction with its cycle. [github.com](https://github.com/Fission-AI/OpenSpec).
- Lines 308–320. Count pending schedules without assuming a recurring workflow exists. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows).
- Lines 321–328. Keep the independent review scoped to subjects with recorded evidence. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/compiler-options.html).
- Lines 329–331. Unknown entry points and missing dependencies require triage before removal. [knip.dev](https://knip.dev/guides/handling-issues).
- Lines 332–332. Recompute the separate site worksheet totals. [docs.python.org](https://docs.python.org/3/library/csv.html).
- Lines 333–333. Historical tool availability requires a new check before use. [ast-grep.github.io](https://ast-grep.github.io/guide/quick-start.html).
- Lines 334–334. The export worksheet uses coarse totals across local names. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/modules/reference.html).
- Lines 335–335. Preserve the unsuccessful query as an observation. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 336–336. Separate path variation from version drift and preserve the canonical repository handoff. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/using-npm/package-spec).
- Lines 337–337. Do not infer runtime tool availability from configured files. [modelcontextprotocol.io](https://modelcontextprotocol.io/docs/develop/connect-local-servers).
- Lines 338–338. Recorded dependency references cannot prove rendering parity. [json-render.dev](https://json-render.dev/docs).
- Lines 339–340. Preserve historical checkout state without making live changes. [git-scm.com](https://git-scm.com/docs/git-status).
- Lines 341–355. Compare full repository identities before counting the declared and additional cohorts. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/2/modules.html).
- Lines 356–358. Count historical nonzero exits and pending schedules independently. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 359–370. Sum the coarse export and route rows after matching repository names. [docs.python.org](https://docs.python.org/3/library/csv.html).
- Lines 371–379. Compare baseline checkout names and recorded origins across worksheets. [git-scm.com](https://git-scm.com/docs/git-worktree).
- Lines 380–387. Count unique pins and package-specific path sets. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/using-npm/package-spec).

### openspec/changes/adopt-engineering-standards-kit/tasks.md

- Lines 25–26. Correct the usage denominator and remove the unsupported workflow trigger inference. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax).

### openspec/changes/verify-scope-inventory/ledger.py

- Lines 1–21. Resolve evidence beside the original verifier using fixed paths. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 22–33. Check exact tabular headers and row widths with strict parsing. [docs.python.org](https://docs.python.org/3/library/csv.html).
- Lines 34–41. Use the existing duplicate-key rejecting JSON decoder. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 42–48. Require unsigned decimal digits before summation. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 49–62. Match unique coarse populations and count worker indicators. [docs.python.org](https://docs.python.org/3/library/collections.html).
- Lines 63–75. Require agreement on checkout-to-origin mappings before counting baselines. [git-scm.com](https://git-scm.com/docs/git-worktree).
- Lines 76–97. Validate local tarball paths and aggregate distinct paths by package. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/using-npm/package-spec).
- Lines 98–113. Retain nulls and require partial status when evidence gaps remain. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 114–145. Reconcile cycle exits and compute cohort intersections and differences. [docs.python.org](https://docs.python.org/3/library/collections.html).
- Lines 146–153. Compare the aggregate with the stored correction before emitting it. [docs.python.org](https://docs.python.org/3/library/json.html).

### tests/standards-ledger.test.py

- Lines 1–20. Load original and new tests under the same catalog entry point. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 21–29. Pin measured populations and discrepancy counts. [docs.python.org](https://docs.python.org/3/library/collections.html).
- Lines 30–40. Reject a stale total and a swapped origin with unchanged totals. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 41–52. Detect duplicated pins and compensating invalid counts. [docs.python.org](https://docs.python.org/3/library/csv.html).
- Lines 53–57. Exercise malformed headers and row widths. [docs.python.org](https://docs.python.org/3/library/csv.html).
- Lines 58–75. Reject contradictory exits, premature completion and fabricated runtime totals. [docs.python.org](https://docs.python.org/3/library/unittest.html).

### openspec/changes/adopt-engineering-standards-kit/evidence/exports-inventory-2026-12-20.tsv

- Lines 1–89. Sum exports, reexports and aliases for the coarse population. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/modules/reference.html).

### openspec/changes/adopt-engineering-standards-kit/evidence/site-route-inventory-2026-12-20.tsv

- Lines 1–89. Match each row with the export worksheet and sum surface counts. [docs.python.org](https://docs.python.org/3/library/csv.html).

### openspec/changes/adopt-engineering-standards-kit/evidence/jscpd-baseline-uninstalled-2026-12-20.tsv

- Lines 1–66. Check every exit and percentage and sum duplicates and clones. [github.com](https://github.com/kucherenko/jscpd).

### openspec/changes/adopt-engineering-standards-kit/evidence/oxlint-baseline-uninstalled-2026-12-20.tsv

- Lines 1–66. Compare each origin to the duplicate detector and sum findings. [oxc.rs](https://oxc.rs/docs/guide/usage/linter/cli.html).

### openspec/changes/adopt-engineering-standards-kit/evidence/stale-tarball-pin-worklist-2026-12-20.tsv

- Lines 1–592. Require unique repository, package and file path triples and compare distinct paths within each package. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/using-npm/package-spec).
