# Fleet coding-turn contract

## Converged control-plane operations

Architecture review follows the role, fallback, and evidence-strength contract in `control-plane/CONFERENCE-REVIEW.md`. A simulated adapter proves mechanics only; a `live` claim requires an observed approved provider invocation receipt. Combined-role and sequential-single-agent modes remain explicitly non-independent, and protected-risk work blocks rather than degrading its authority or review gate.

Use the offline checks below for orchestration and Paperclip reconciliation. Paperclip owns lifecycle and assignment. Keep authoritative writes and event dispatch disabled in shadow mode. Verify live budgets, inbox persistence, wake delivery and terminal outcomes through separate host receipts.

```bash
node --test tests/orchestration-pipeline.integration.test.ts tests/openspec-paperclip-sync.test.ts
```

For Paperclip upgrades, obtain the running version and backup receipt from the authorized host inventory. Verify a restore in isolation and retain both application and data rollback references before promotion. Leave unavailable observations unverified. See [recovery controls](https://github.com/heymegabyte/agent-skills/blob/main/control-plane/RECOVERY.md).

Keep GitHub Actions disabled by default. For an explicitly authorized manual dispatch, Actions owns that trigger and its run history. The local evidence-gated coordinator schedules its own ready changes and records their receipts. Work in the provided isolated worktree; repository-local AGENTS.md, CLAUDE.md, requirements and loop command define the task. Main is normal. Commit verified work and verify the wrapper’s publication receipt against the remote branch. Never reset unrelated state or force-push.

Read only relevant skills/resources on demand. Website deployment, SEO and visual gates apply to website delivery, not machine setup, documentation or unrelated native applications. Machine preferences come from `~/.config/agent-fleet/machine.json`; inspect the full machine profile only when the task needs host configuration.

OpenClaw delegates through official Codex/Claude CLIs and Claw Router; native CLI tools, auth and compaction remain available. For bounded implementation, use the approved OpenCode DeepSeek launcher through LiteLLM by default. The direct DeepSeek route uses the separate DEEPSEEK_API_KEY via get-secret as a fallback. Follow `rules/agent-provider-policy.md` and record the route actually observed. Never use paid OpenAI/Anthropic API fallbacks or Cloudflare AI Gateway for local compute. Launch subscription clients through `bin/with-subscription-cli.sh`, including for interactive checks.

Use `context.json` as a bounded index of project surfaces, previous receipts and retained worktrees. Verify current files/commits before relying on prior receipts. Do not bulk-read ledgers, other projects' transcripts or credentials. If interrupted, preserve actual state for the originating coordinator or trigger. Resume from recorded evidence and the next authorized action.

Write the required JSON report with observed majorActions, tests (command/status/evidence), deployment (status/url), warnings and nextActions. Empty/unknown stays unknown. Do not export secrets to Actions command files. Omit keys, raw CLI transcripts and sensitive command arguments in reports. Stop by the propagated deadline. The adapter also enforces this deadline on child processes.

## Scoped platform convergence

When working on a product or migration source listed in `reference/platform-stack.json`, or their shared infrastructure, read `rules/platform-shared-capabilities.md` from this checked-out shared revision, then the relevant modules and `prompts/platform-convergence.md`. Load `_packs/platform.yml` when the whole shared capability set is involved. These scoped user choices supersede conflicting older stack defaults.

Record the policy revision and capability status/evidence in the required report. Use the existing deadline and budgets; require a complete browser-verified theme.tools UI scaffold before feature depth, plus license/runtime checks, tenant-safe authorization and complete journey evidence. Prioritize the highest-value ready slice and checkpoint blockers. On skills changes, run `python3 scripts/check-platform-policy.py` plus existing validators. Update consumer pins only after compatibility checks and record acknowledgements; a canonical commit is not proof of host sync. Do not create a new schedule or silently replace the existing loop infrastructure.

## Run the evidence-gated pipeline from a host

Provide a trusted local JavaScript or TypeScript module exporting
`createPipelineAdapters(input)` and a JSON file containing the pipeline input.
The module supplies the approved model, research, architect assignment, OpenSpec
compiler, scheduler, and verification adapters. Configure reuse persistence and
improvement refresh in that module when the run calls for them.

```bash
bun bin/evidence-gated-orchestrator.ts \
  --adapters /absolute/path/to/host-adapters.ts \
  --input /absolute/path/to/pipeline-input.json
```

```bash
bun bin/evidence-gated-orchestrator.ts \
  --adapters /absolute/path/to/host-adapters.ts \
  --input - < /absolute/path/to/pipeline-input.json
```

With `--input -` the coordinator reads the pipeline input JSON from standard
input instead of a file. The hydration wrapper passes its validated JSON snapshot
to the coordinator on stdin. Inspect the exit status and returned verification
receipts before claiming success.
Keep adapter diagnostics on stderr. Select the adapter module from trusted
local configuration. Its code runs with the host process's permissions.

A host that approves the local Codex CLI can use
`createLocalCodexDeliberation` from `bin/local-codex-deliberation.ts` for its
Codex provider rail. It uses an ephemeral, read-only session, supplies the
prompt on stdin, and returns a provider result only after observing a completed
turn and its session ID. Route other model families through their own approved
adapters.

Import the router from `bin/local-slice-skill-router.ts`.
Set `routeSliceSkills: createLocalSliceSkillRouter(skillsRoot)` in the host adapter
module to use the installed Python skill router. Choose the trusted skills
checkout explicitly. The adapter reads up to six trigger-matched documents
offline and supplies up to 8,000 characters per document to the synthesis call.

For automatic research, use `createLocalCodexResearch` from `bin/local-codex-deliberation.ts`
and add `approved:local-codex-live-search` to the input's approved research
rails. The adapter selects evidence from observed native web search events
and rejects model-selected URLs absent from those events.

Use `createModelImprovementReview` from `bin/model-improvement-review.ts`
for a live discovery adapter. Supply a refresh snapshot with reviewed evidence
excerpts and an assessment callback that independently sets scope, scores, and
authority. The provider proposes evidence-backed work. The host and admission
evaluator decide which proposals enter supplemental OpenSpec execution.

### Review accepted implementation for reuse

In the trusted adapter module, set `reuseProposalRoots` to the approved
checkout roots for `theme.tools`, `install.doctor`, and `agent-skills`.
The built-in reviewer uses the configured Codex provider to review frozen
OpenSpec artifacts. To add accepted implementation, construct the scheduler
with `createApprovedProcessAdapter` and supply `approveReusePath(node, path)`
using the host's disclosure policy. Approve specific changed source paths
whose committed contents may be sent to the reviewer. Leave the option unset
if the run lacks that approval.

The process adapter reads regular text blobs from the accepted Git commit.
Its `sourceDigest` callback must report the full accepted commit ID, and
the worktree must contain that commit. For workers that only edit files, set
`snapshotGitBeforeAcceptance: true` on the approved process adapter. It seals
the owned Git changes before checks, checks the committed diff against its
base, and verifies that the commit stays clean and unchanged through
integration. Acceptance commands run on the clean snapshot. The reader skips
unapproved paths and limits the returned text to 32 KiB. For a scheduler that
uses another source representation, supply a trusted
`readAcceptedReuseEvidence` adapter that returns bounded excerpts bound to its
accepted source digest.

The coordinator asks for implementation reuse review before integration and
writes proposals from the successful attempt after integration. Inspect
`reuseExtractions` for the reviewer session, contract digest, destination,
proposal path, and commit-qualified citation. `refreshImprovements` receives
those findings in the same run. Proposal persistence preserves the candidate
for admission. Authority to implement and publish any destination change
comes from the host's OpenSpec admission policy.

Use `createModelOpenSpecPlanner` from `bin/model-openspec-planner.ts` in the
host compiler to request a JSON change plan from the assigned architect.
The host supplies the approved launcher for that assignment, reviews the
proposed paths and dependencies, assigns execution settings, and materializes
the Markdown before the coordinator freezes the contracts. Keep the planner's
session ID with the host compiler receipt.

Set `compileOpenSpec: createModelOpenSpecCompiler({ plan, approve, materialize })`
to assemble that planner into the host compiler. The approval callback reviews
all proposed ownership and dependencies and supplies the architect assignments,
execution leases, provider, and acceptance commands. The materializer receives
the complete approved Markdown batch and architect session ID. Persist the batch
through the host's repository write boundary and retain the session receipt.

A materializer that commits the OpenSpec batch may return the full Git commit
ID. The coordinator checks that it matches the current commit, descends from
the researched revision, and contains the exact compiled artifacts. Worker
contracts then use that revision so isolated worktrees contain the OpenSpec
files.

For a dedicated local Git checkout, pass `materializeLocalOpenSpec` from
`bin/local-openspec-materializer.ts` as the compiler's materializer. It
commits only new approved artifacts using an isolated index, records the
architect session in the commit, and fast-forwards the clean host checkout.

Set `verify: createModelDeliveryVerification({ provider, families, evidence })`
from `bin/model-delivery-verification.ts` to use independent model verdicts.
Supply the host-approved evidence from the integrated revision. Each reviewer
gets the same contract, acceptance exit codes, and approved evidence in a
separate session. The coordinator retains the model family, session ID, and
request and response digests. Configure two distinct families for independent
or protected-risk runs.

Use `createLocalClaudeDeliberation` from `bin/local-claude-deliberation.ts`
with the approved `bin/with-subscription-cli.sh` launcher for a second local
review family. The adapter disables tools and MCP, uses stdin, and requires a
successful Claude result with a session ID.

For local Git hosts, use `createLocalDeliveryEvidence({ checkout, approvePath })`
from `bin/local-delivery-evidence.ts` for the final review evidence callback.
It selects approved changed paths from each recorded integration commit
reachable from the host HEAD and cites them as `commit:path`.

Set `acceptancePaths` on the local evidence reader to disclose specific
host-approved test files. The reader includes those files from the accepted
commit, checks their content against the integration commit, and supplies
baseline excerpts for the approved implementation paths. Set `includeBaseline: true`
to supply those excerpts independently of any checked-in acceptance files.

When a conference exhausts its critique rounds, the library throws
`ArchitectureConvergenceError`. Hosts can inspect its fixed-point rounds,
dissent, provider receipts, and exchanges for diagnosis. Unresolved dissent is
carried into every later critique, including when it was omitted from the
previous response. Compilation remains blocked until the conference converges.

When a wave fails integration, the library throws `SwarmIntegrationError`
with all attempt receipts and any captured reuse findings from integrated
changes. Keep raw process output in the trusted host. Publish only the
redacted fields needed to diagnose the failure. Follow the [durable execution
runbook](DURABLE-EXECUTION.md#recover-a-rejected-worker-snapshot) for recovery.

A trusted host can supply `checkProviderReadiness` to the approved process
adapter. Return a failed preflight with `throttled: true` and, if reported by
the provider, `retryAt`. The scheduler records the cooldown before creating a
worktree. It uses a different provider only if that provider was approved in
the frozen fallback sequence and the attempt budget permits it.

Use `createProviderReadiness` from `bin/provider-readiness.ts` with a
host-approved probe that returns HTTP status and the optional `Retry-After`
header. Concurrent preflights share the in-flight request. HTTP 429 cooldowns
apply until the reported timestamp. The host owns the authenticated probe
and its timeout. A missing probe yields `ok: true` without checking the provider.
Only a valid future retry time creates a cached cooldown. An undated 429 still
marks this attempt throttled.

For a local OpenCode host, `createLocalDeepSeekReadiness` from
`bin/local-deepseek-readiness.ts` supplies that callback. It makes a bounded
authenticated, potentially billable DeepSeek Flash inference request through the configured curl
executable. Provide the same credential broker used by the worker. The probe
passes the credential through stdin and returns only readiness data.

For Claude final review, configure a dedicated deliberation adapter with
`jsonSchema: deliveryVerdictSchema` from `bin/model-delivery-verification.ts`.
It supplies the schema to the subscription CLI and uses its structured output
field for verdict validation.

Set `reuseEvidenceMs` on `createLocalCodexResearch` to reuse fresh observations
for exact repeat queries within the same host adapter. Reused receipts retain
the original observation and session and report a cache hit. Changed queries
still run live research.

A local host can return `createLocalPipelineAdapters(input, hostPolicy)` from
its `createPipelineAdapters` export. The composition in
`bin/local-pipeline-adapters.ts` includes native Codex research, Codex and
Claude deliberation, OpenSpec drafting and Git materialization, detached
worker checkouts, and independent final review from approved Git evidence.
Supply the trusted assignment and approval callbacks, launcher budgets,
and disclosure rules. The default recovery callback pins failed worker
commits in the host Git repository. The default serial Git integration
checks the accepted source and prepares the merge tree before advancing the
checkout. A trusted host can supply its own integration callback. Reuse roots,
improvement admission, and extra review context remain host configuration.

Explicit harness wrappers can hand off the hydrated request by passing
`--pipeline-adapters /absolute/host.ts --pipeline-input /absolute/input.json`
to `bin/prompt-hydration-entry.mjs --harness <harness>`. The wrapper checks
that the trusted pipeline file matches the stdin prompt and checkout before
invoking the installed coordinator. For a nested working directory, set the
pipeline checkout to the nearest directory containing `.git` or `AGENTS.md`.
If neither marker exists, use the working directory. Coordinator output and exit status pass
through to the caller. Supply both paths from the trusted harness command.

Hosts with a bounded change set can use `createLocalChangeApproval` from
`bin/local-change-approval.ts` for `approveChanges`. Supply the authorized
change IDs, owned paths, and execution settings for each wave. The helper
validates every draft and issues additional assignments under the supplied
architect's authority before materialization.

### Supply trusted-host review context for external checks

Configure `reviewContext` on the trusted host policy passed to
`createLocalPipelineAdapters` in `bin/local-pipeline-adapters.ts`. For an
external check, return the exact check source and
commit-qualified dependency excerpts as named text entries. The host reads the
excerpts from Git and cites each by commit and repository-relative path.
The adapter adds these entries to the local delivery evidence under the
`host:` prefix for independent review.

Verify that `createPipelineAdapters(input)` receives equivalent parsed input
through all three paths using a trusted fixture adapter before enabling writes.

- Direct file input to `bin/evidence-gated-orchestrator.ts` via `--input <file>`.
- Direct stdin to the same coordinator via `--input -`.
- The wrapper in `bin/prompt-hydration-entry.mjs`, which validates the prompt
  and checkout against the input file and forwards its JSON to the coordinator
  on stdin via `--input -`.
