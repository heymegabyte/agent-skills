---
name: Output Compression
description: Shortens technical responses while preserving decision evidence. Use when summarizing shell results or measuring output size.
version: "2.1.0"
updated: "2026-12-21"
---

# Output Compression

## Shell output

The compact shell rule is generated from the [operational prompt policy](../policies/operational-prompt-hydration.md). A qualified harness may apply the pinned Apache-only RTK at the model-facing shell boundary. Use targeted searches, bounded reads, and native symbol tools first. Preserve the working directory, executable resolution, exit status, and authorization.

Keep JSON, CSV, porcelain, NUL-delimited filenames, patches, protocol streams, lockfiles, and byte comparisons raw. Retain complete evidence for security findings, destructive changes, migrations, and releases. Filtered output cannot establish absence. Keep structured CI evidence and full private artifacts independently.

Follow the emitted `rtk recall <hash>` reference before repeating work. Search the captured record with `rtk recall "$hash" --grep "$pattern"`. The pattern is a regular expression. Use `--full` to read the whole captured record. Search recall can already have lost text. Check the original evidence before concluding a marker is absent. Use `rtk bypass <command>` for raw execution when appropriate. `rtk proxy` is its older alias. If recovery evidence is unavailable, report the gap and consult preserved artifacts before considering a rerun. For completed-output adapter artifacts, use `pnpm rtk:recover --store <private-store> <artifact-id>` from the agent-skills checkout. Take both values from the tool result and quote the store path in the shell. For a known marker, add `--contains <literal>` to return just matching lines. The `--stats-store <private-store>` option reports observed retrieval counts and bytes. An absent journal returns `null`. The bounded journal records completed CLI retrievals when space and the store lock are available. Use repeated `--adapter-recovery-store <private-store>` arguments with `pnpm rtk:metrics` to total selected stores.

Use `pnpm rtk:setup` to provision the pinned binary and `pnpm rtk:rollback` to remove its managed activation. Provisioning alone establishes installation. See the [native interception qualification](https://github.com/heymegabyte/agent-skills/blob/main/openspec/changes/qualify-rtk-native-shell-interception/evidence.md) for measured capabilities and limits. Assess coverage over eligible shell commands and keep raw exceptions and unknowns separate. RTK estimates do not measure provider billing or subscription usage.

For a qualified release transition, stage the target checkout's pin with
`pnpm rtk:setup --stage-only`. Activate it with
`pnpm rtk:setup --replace-managed-from VERSION-SHA256`, supplying the exact
current managed pin. Roll back from the previously verified checkout with
the same command, supplying the exact pin being replaced. Keep both verified
version directories until the live canary completes.

Keep managed profiles on the repository's harness settings. Run upstream
`rtk init` qualification in a disposable configuration home. The Gemini
initializer overwrote an existing `GEMINI.md` even after the settings patch
was declined. The OpenCode initializer also updates Claude instructions
when invoked with `--no-patch`.

For large read-only investigations, locate relevant sections with `rg -n` or
a symbol tool, then read the line ranges independently. Combine independent
reads at the tool-call level so each file retains its own output and exit
status. A compound shell call that concatenates entire files can consume the
native output limit before the relevant evidence appears. Keep complete
review evidence and machine-consumed output on the exact path.

## Context compatibility review

Use the existing [loop self-improvement cycle](https://github.com/heymegabyte/agent-skills/blob/main/commands/run-the-loop.md#7--loop-self-improvement-mandate-1-every-cycle) when the Codebase Memory, Context Mode, RTK, or harness pin changes. Read the candidate release notes and inspect the installed CLI or MCP schema. Stage the candidate in a private versioned directory and retain the last verified bundle for rollback.

- Run `pnpm context:verify` with the pinned binary paths to check graph freshness, evidence integrity, policy drift, permissions and launcher composition. Run `pnpm rtk:verify` for rewrite, raw output, and recall behavior.
- Recheck the actual affected profile with one bounded native turn. Record which tools loaded, which calls completed, and any authorization, hook, provider or runtime failure. Keep staged, loopback and live evidence identifiable.
- Review missed eligible commands, stale graph results, excessive retrieval, recall failures, completed-task correctness, and elapsed time. Compare presented bytes separately from provider-reported usage.
- File a scoped OpenSpec for justified changes. Preserve previous known-good profile settings, evidence and rollback steps before promotion. [Fleet capability and rollout evidence](https://github.com/heymegabyte/agent-skills/blob/main/openspec/changes/verify-unified-context-rollout/evidence.md).

## Command capability map

| Command form | Verified presentation | Keep raw |
| --- | --- | --- |
| `rg -nH -- pattern path` with literal arguments | The completed-output adapter retains its input for recovery. Native RTK search recall can truncate even with `--full` | No matches, errors, structured flags, and pipeline consumers |
| `git status` on a qualified adapter | Built-in RTK Git status pipe filter. It preserved entries following a filename that matches Git’s clean-tree message | Porcelain, NUL, patches, and conflicts needed for decisions. The explicit OSS 1.2.1 `git status --long` wrapper can omit later entries |
| `git branch` and `git branch --all` | The OSS 1.2.1 wrapper included a remote-only branch in the plain local listing. The 1.3.0 candidate corrected that case | Use native Git for branch inventories. Both tested wrappers omitted the remote HEAD alias from `--all` |
| `git show` for Git objects | Use direct Git or `rtk bypass git show <object>` for byte fidelity | Wrapped tree peeling added a byte in OSS 1.2.1 and 1.3.0. A bare binary blob also changed under 1.2.1. |
| `tsc --noEmit` and `pnpm exec tsc --noEmit` | Filter only completed eligible output. The local TypeScript fixture preserved TS2322 on failure | Failure diagnostics and output consumed by later commands |
| `pnpm install` | Run raw for actionable failure diagnostics. The OSS 1.2.1 wrapper can discard a stdout-only failure reason while preserving the exit status | The 1.3.0 candidate passed the isolated failure case. Keep raw on the active pin |
| `pnpm exec vitest run` | Shell resolution stays with the harness. The live fixture exercised RTK filtering and byte-for-byte recovery | JSON or JUnit reporters, warnings, failures and truncated results |
| `jest --runInBand --runTestsByPath` | The OSS 1.2.1 explicit wrapper preserved exit codes and assertion details. It reduced the passing fixture from 153 to 18 bytes and expanded the failing fixture. | Use native Jest or `rtk bypass jest` for `--json`, failure diagnostics, and CI evidence. The wrapper rewrites the JSON report. |
| `pnpm exec jest` and Jest workspace scripts | Keep package-manager resolution through the original invocation. The OSS 1.2.1 rewrite dropped `pnpm exec` and its target exited 127 with Jest available only in the workspace. | Use native pnpm or `rtk bypass pnpm` for Jest JSON reports and CI evidence. |
| `openspec validate --all --strict --no-interactive --report findings` | OpenSpec 1.15.0 supplies a compact human report. Local full and findings runs both exited 1 with the same totals | Use `--json` for machine consumers and keep complete release evidence |
| Nx and mise | RTK OSS 1.2.1 has command-wrapper filters, but neither is accepted by `rtk pipe`. Nx preserved exit codes and the tested structured project list. Its wrapper omitted one warning line in a 12-target Nx 21.6.5 fixture. The tested mise commands preserved exit behavior and diagnostics | Keep multi-target Nx runs, affected project lists, structured output, and CI artifacts raw |
| OpenTofu plans | Keep review output and JSON raw. Use direct OpenTofu or `rtk bypass tofu plan`. | OSS 1.2.1 and 1.3.0 omitted three resource headings and the plan totals in a real 16-resource plan. |
| GitHub CLI | The explicit RTK OSS 1.2.1 wrapper preserved all identifiers in bounded pull-request and workflow-run listings | Use native structured output for lookups and evidence, including the workflow conclusion and check status |
| Playwright | RTK OSS 1.2.1 offers an explicit command wrapper, while its completed-output pipe has no Playwright filter. Real Playwright 1.63.0 runner checks preserved pass and failure counts, the failing assertion and status | Keep automatic presentation raw and preserve JSON reports, traces and screenshots |
| `cargo test --offline` | The tested 1.2.1 explicit wrapper preserved test totals and exit codes but omitted a compiler warning. The 1.2.1 and 1.3.0 Cargo pipe filters omitted the warning and successful test totals | Keep Cargo test output raw for diagnostics and test evidence |
| `pytest -v` | RTK OSS 1.2.1 compressed a 60-test success and preserved the failing assertion, but omitted warning text and deselection counts | Keep pytest output raw when collecting warnings, deselection evidence, or CI results |
| Wrangler and Storybook | No qualified fleet filter yet | Deployment evidence, warnings and unfamiliar output |

Wrangler 4.124.0 dry runs of an isolated Worker with 20 synthetic bindings
returned 1,759 stdout bytes on success, 1,737 stdout and 166 stderr bytes
with an unknown configuration field, and 342 stdout and 601 stderr bytes
with a missing entry point. Exit statuses were 0, 0, and 1. Binding rows
accounted for 1,220 stdout bytes in each successful run. The version banner,
separator, and blank lines accounted for at most 55 bytes per run. Keep
these dry-run reports raw so release checks can verify binding presence,
warnings, and failure details. These samples cover this Wrangler version
and this invocation only.

Run the local fixtures with `pnpm rtk:verify`. Add `--tsc tsc --pnpm pnpm` to exercise local TypeScript resolution through `pnpm exec` and a filtered workspace script. Pass `--playwright <node_modules/.bin/playwright>`
to check the explicit Playwright Test wrapper and byte-exact JSON output.
For supported agent paths, use
`pnpm rtk:doctor --cache` for binary provenance and `pnpm rtk:metrics` for
observed run metrics. For a completed OpenCode parent and its descendants, supply
`--opencode-session-db <opencode.db> --opencode-root-session <session-id>`
with the usual run labels. The read-only report contains counters and usage,
including native Bash exit counts and the number of events without a numeric
status. Use those counts to distinguish a shell failure from the outer
OpenCode process status. Terminal native tool errors without a receipt are
counted separately from missing receipts on completed calls. Fleet record
aggregation reports how many runs supplied the native error count, so older
records with no count remain distinguishable from observed zero. For
a Claude gateway run with retained hook observations, supply
`--claude-run-dir <private-run-directory>` and the verified run labels. This works
even if cancellation prevented the final trace from being written. Add
`--claude-transcript <private-session.jsonl>` when you have independently
matched the transcript to that run. The receipt labels the join as caller
supplied and reports missing or conflicting counters. Keep the transcript
private and use the exported aggregate for reporting.

For a retained Codex session, independently match the session to the run and
use `pnpm rtk:metrics --codex-session-file <private-session.jsonl>`. This
replays command classifications and groups unclassified successful commands by
an allowlisted leading executable. Retained rendered sizes can reflect the
native output cap. Unparseable commands contribute only to the overall unknown
count. The separate shell-shape counts flag shell metacharacters even
inside quotes, so they describe retained top-level command shape. They
cannot attribute nested subprocesses or establish filtering eligibility.
Keep the transcript private.

Use `pnpm rtk:doctor --cache --codex-session-file <private-session.jsonl>`
to check whether one retained Codex session observed explicit RTK use.
Use `--codex-events-file <private-events.jsonl>` for a saved
`codex exec --json` transcript. The probe requires a private owner-only file and limits reads to 32 MiB.
Its result describes the selected session and does not establish automatic
interception.

Add `--opencode-runtime <launcher>` to query the selected
OpenCode launcher’s resolved Bash rule and RTK plugin reference in the current
working directory.
To check retained execution evidence without a new model turn, use
`pnpm rtk:doctor --cache --opencode-session-db <db> --opencode-root-session <id>`.
The probe reads only the selected native session tree and reports counts
without exporting command text or session IDs. It exits nonzero when the
tree is unavailable or contains no filtered receipt.

Use `pnpm rtk:doctor --cache --claude-run-dir <private-run-dir>` to check
filtered payloads and native failures in a retained Claude run. The probe
reports observed provenance when present.

For Linux OpenClaw, use `--openclaw-config <openclaw.json>`
with `--openclaw-pid <gateway-main-pid>` to check the configured plugin revision
against the running service pin. Add `--verify-bundles` to compare the
managed gateway files with their committed revision. Use `--cache --runtime-pid <pid>` to check
whether a Linux runner process resolves the archive-verified executable through
its PATH. Use `--recovery-root <existing-private-root>` to verify a write and
recovery round trip in a disposable child store as the current user. Use
`--cache --filter-project <project>` to compare that project’s current filter
digest with the pinned CLI’s trust listing. Confirm
interception with a real tool invocation. Add `--codex-runtime codex --codex-prompt-check` to check local prompt rendering with the current Codex profile. The bounded probe keeps prompt content private and does not establish model or shell execution. For a
post-execution recovery reference, use the displayed `Recovery store` path
and `Raw output artifact` ID. Run the task from the agent-skills checkout,
even when the tool ran in another repository.

```sh
pnpm --dir "$agent_skills_checkout" rtk:recover --store "$recovery_store" "$artifact_id"
```

Use `--contains "$marker"` before the artifact ID to return only matching
lines. Keep the store from the same run as the artifact ID. For Claude,
complete recovery reproduces the native tool callback, which can omit the
final newline from shell stdout. For an emitted `rtk recall` hash, use the
native recall command described above. RTK OSS 1.2.1 and 1.3.0 native
search recall can trim trailing spaces from each captured line even with
`--full`. Both pins can also replace the tails of long single-file
`rg` match lines with an ellipsis in full recall. A single-file `rg -nH`
fixture preserved 80-byte ASCII source lines and lost a marker at the end
of an 81-byte source line on both versions. The same short fixture with
`rg -n` recalled filename prefixes that raw single-file ripgrep omitted.
`rtk bypass rg` preserved stdout and exit status for both flag forms. Capture byte-sensitive
output through the exact-output path on the original invocation. For native SQLite recall, keep tee enabled
because `RTK_TEE=0` suppresses capture on this pin.

## Shorten without changing decisions

Keep the action, condition, exception and result together. Prefer “Deploy after tests pass and approval is recorded” over “Tests → deploy”. Preserve negation, units, filenames, identifiers, warnings and exit status.

## Abbreviation Table

Use familiar abbreviations only when the reader knows them. Expand unfamiliar terms on first use.

| Term | Short form in technical notes |
| --- | --- |
| Configuration | config |
| Repository | repo |
| Application | app |
| Development | dev |
| Production | prod |

Spell out authentication and authorization when either affects access. A signed-in session alone cannot establish permission to act.

## Symbol Grammar

- Use arrows for ordered steps in diagrams. Spell out conditions and alternatives in procedures.
- In shell commands, preserve operators exactly. A pipe sends output to the next command. `&&` runs the next command on success and `||` runs it on failure.
- Check each command’s status. A successful final command can hide an earlier pipeline failure.
- Use inline code for exact literals. Preserve executable examples in fenced blocks.

## Compression Techniques

### 1. Keep the conditions

1. Configure the environment and install dependencies.
2. Run tests and record failures. Stop if the tests fail.
3. Deploy only when authorized. Verify the deployed release.

### 2. Compare like measurements

For an isolated RTK OSS 1.2.1 example, create a file named `f` with 200 identical lines.
Each line consists of `match`, 73 lowercase `a` characters and `END`, followed by a newline.

| Source | Observed occurrences of `END` |
| --- | ---: |
| `rg -nH -- match f` | 200 |
| `rtk bypass rg -nH -- match f` | 200 |
| `rtk recall "$hash" --full` using the hash from `rtk rg -nH -- match f` | 0 |

The native record ended each match with `EN...`. Recheck other versions independently.

### 3. Show exact types

Use code when it conveys required and optional fields more clearly than prose.

```typescript
interface User { name: string; email: string; phone?: string; }
```

### 4. Lead with the result

Keep the scope of the claim visible. For example, “The local tests passed. Deployment is unverified.”

### 5. Batch independent reads

Run independent reads concurrently when permitted. Keep each result paired with its command and status. Wait for prerequisite results before dependent operations.

### 6. Choose a readable list

Use a short inline list for equivalent items. Number ordered steps and keep each exception with its step.

## When NOT to Compress

- Preserve the exact wording of legal terms, quoted errors and machine-consumed output.
- Use natural language in user-facing copy, documentation and explanations.
- Retain original private artifacts for diagnostics. Redact secrets before sharing excerpts.

## Density Targets

- Follow the [compression playbook](../rules/instruction-compression-playbook.md) for rules and skills. Test a matching case, a near miss and an exception before and after editing.
- Measure the same inputs and record the unit. Count UTF-8 bytes directly. For tokens, record the model and tokenizer or use provider-reported usage.
- Report savings as `100 × (before − after) / before` for a positive baseline. Keep negative results. For a zero baseline, report absolute counts only.
- Follow requested response limits where possible. Preserve blockers, unverified outcomes and safety conditions.
- Explain intent in code comments and document public interfaces consistently with the project.

## Ownership

- **Owns** — token efficiency, output formatting, compression patterns, abbreviation standards, density targets
- **Never owns** — content quality (→09), code style (→code-style rule), copy writing (→copy-writing rule)
