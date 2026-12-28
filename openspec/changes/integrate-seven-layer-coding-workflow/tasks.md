## Foundation

- [x] Preserve the blocked RTK rollout record and acceptance links.
- [x] Implement canonical route validation and matched fallback banner/JSONL publication.
- [x] Verify concurrent writes, journal permissions, invalid routes, and symlink failure.
- [x] Wire publication into the actual consumer paths and verify chat delivery.

## Service admission

| Service | First incomplete item | Evidence or blocker |
| --- | --- | --- |
| Ruflo | R2 (halted at 0.76) | R1 verified against both an absent swarm and a disposable active swarm with a running daemon. |
| Serena | Complete (S1–S10) | S10 verified an owned, deduplicated project invariant in the validated rename patch. |
| Codebase Memory | Complete (M1–M10) | M10 verified missing and corrupt native stores, surfaced notices through CLI and MCP, and used scoped ripgrep. |
| Context Mode | Complete (C1–C10) | C10 verified ephemeral sessions, fresh same-name evidence, and cleanup after timeouts. |
| Cognee | G7 (halted at 0.78) | G6 verified explicit retention and replacement without stacking contradictory values. |
| XERJ | Complete (X1–X10) | X10 verified distinct XERJ reference and Cognee durable-memory ownership. |
| RTX | T6 (halted at 0.78) | T5 verified model-specific loading and expiry on OMEN and Legion. |

Score each next item after its preceding integration passes. An unverified
prerequisite is recorded as pending. After S1, S2 scored 0.86. Separate
native symbol edit tools fit Serena’s ownership, and the remaining uncertainty
is whether a scoped editing profile can preserve untouched bytes and restrict
file mutations to the active task. The default profile remains navigation-only.

## Verification

From the repository root:

```sh
python3 -m unittest discover -s control-plane/tests -p test_workflow_fallback.py
npm run context:verify
git diff --check
```

The existing context suite passed 16 tests and skipped two opt-in runtime
tests in its default invocation. Test events were written to disposable
directories. The actual Ruflo event was written to the ignored workspace journal.

## Cross-layer acceptance

The final confidence-gated inventory is 52 verified items. Serena, Codebase
Memory, Context Mode and XERJ reached ten each. Ruflo verified R1 and
stopped at R2 (0.76). Cognee verified G1–G6 and stopped at G7 (0.78).
RTX verified T1–T5 and stopped at T6 (0.78). The later items in those
three sequences remain outside the confidence gate.

The seven-consumer audit ran the Ruflo task-start check, Serena edit CLI,
graph test runner, Context Mode evidence CLI, Cognee recall, XERJ query and
RTX readiness route. Controlled failures used a disposable workspace,
missing artifacts, a withdrawn local socket and a stub SSH result. Each
consumer returned one banner matching its journal row. The active chat
relayed all seven banners. The [Context Engineering procedure](../../../01-operating-system/context-engineering.md)
requires relaying the emitted banner before acting on the secondary route.

The [RTK acceptance record](../qualify-rtk-native-shell-interception/acceptance.md)
retains the unfinished rollout as an independent goal.

Earlier requests also remain open pending verification. They cover Langfuse
Cloud integration coverage across skills and products, Gmail alert fixes and
mail cleanup, opening unsubscribe links, and removing `alice.claims` and
`claimyour.site` from managed surfaces. The coding workflow audit does not
establish completion of those requests.

## Context Mode workflow

C1 adds `bin/context-evidence.py` for scoped local documents and approved
commands. It captures command output privately and uses v2.2.4 native
`ctx_index` and `ctx_search` for a bounded slice. Verbose graph test logs
use the same reader and preserve their exact artifact paths and statuses.
Context Mode labels a path-based index by filename, so the reader uses the
same label for retrieval. An unavailable index publishes the fallback and
returns at most 4096 bytes from the artifact tail.

With `CONTEXT_CANARY_SERVER` configured,
`python3 -m unittest discover -s control-plane/tests -p test_context_evidence.py`
passed both tests. The native run searched a 20 KB build log and a verbose
graph test log. The unavailable-server run preserved exit 7 and matched
the notice to its journal row. The graph runner path admission test passed.

C2 scored 0.90. Reuse the native index within a private evidence session
for multiple compact queries over the same artifact.

C2 accepts repeatable `--query` arguments and deduplicates them in caller
order. One private `ctx_index` call supplies up to four separately bounded
`ctx_search` slices, with the 2048-character cap applied per query. Existing
single-query consumers retain their current result shape. If Context Mode
is unavailable, a single journaled fallback returns the bounded tail.

With `CONTEXT_CANARY_SERVER` configured,
`python3 -m unittest discover -s control-plane/tests -p test_context_evidence.py`
passed both tests. The pinned runtime returned the markers from opposite
ends of one build artifact in caller order and collapsed the repeated query.

C3 scored 0.88. Bound command and tool-process lifetimes together, verify
the working directory, and confirm private temp state is cleaned on timeout.

C3 confines the initial command working directory to the selected workspace
and validates artifact containment after symlink resolution. Approved commands
and Context Mode workers use separate process groups. Commands default to
180 seconds and accept `--timeout` from 1 to 180 seconds. A timeout reports
exit 124 and removes the private command log and index. Approved commands
run with the caller's filesystem permissions.

With `CONTEXT_CANARY_SERVER` configured,
`python3 -m unittest discover -s control-plane/tests -p test_context_evidence.py`
passed all five tests. Fixtures verified the command and worker child groups
stopped, the command's temp directory was removed, and an out-of-workspace
symlink was rejected. The graph runner path-admission test also passed.

C4 scored 0.89. Extract the first actionable assertion and source location
from a noisy failure while preserving the full artifact for exact recovery.

C4 places bounded diagnostic fields ahead of the Context Mode excerpt.
The reader recognizes Node TAP failures, workspace frames in Python
tracebacks, and the first new-side hunk of a unified diff. Unrecognized
records still use the existing excerpt path. The graph test runner also
reports the failed stage's diagnostic and retains the original log.

With `CONTEXT_CANARY_SERVER` configured,
`python3 -m unittest discover -s control-plane/tests -p test_context_evidence.py`
passed all six tests. The live fixtures verified the first Node assertion
and actual and expected fields, the innermost workspace frame in a Python
traceback, and the first hunk of a two-file diff. The graph path-admission
test also passed.

C5 scored 0.88. Bound aggregate search evidence and verify a noisy hit cannot
displace a later targeted query's evidence.

C5 divides a 4096-byte serialized excerpt budget among queries. The graph
runner shares that budget across verbose stages. When leading context
would hide a literal match, the bounded window moves to the matching line.
The receipt marks limited excerpts and keeps the original artifact size.
The earlier per-query character cap is superseded by this shared budget.

With `CONTEXT_CANARY_SERVER` configured,
`python3 -m unittest discover -s control-plane/tests -p test_context_evidence.py`
passed seven tests. The noisy fixture verified quoted and multibyte log
content stayed within the serialized budget and preserved all three
later source lines. The graph runner path-admission test also passed.

C6 scored 0.89. Summarize the changed files and hunk sizes of a unified
diff before expanding any patch content.

C6 treats a detected unified diff as summary-first evidence. The preview
reports hunk count, additions, deletions, binary-file count and up to twelve
file records. It uses read-only Git `apply --numstat` to parse the patch.
`--expand-diff --query TERM` includes a bounded Context Mode patch excerpt
with the same summary.

With `CONTEXT_CANARY_SERVER` configured,
`python3 -m unittest discover -s control-plane/tests -p test_context_evidence.py`
passed all eight tests. The native Git fixture covered seventeen files,
fifteen text hunks, a binary record, a deleted path and a rename destination.
The separate pinned Context Mode fixture verified explicit expansion.

C7 scored 0.87. Isolate recognizable third-party diagnostics from workspace
action items and retain a compact vendor summary for investigation.

C7 separates recognizable dependency deprecation notices, package progress,
cache messages and vendor stack frames from the primary `.log` excerpts.
The report retains category counts and bounded examples. Dependency errors
stay searchable. `--include-vendor` explicitly searches the original log.
The graph test runner retains its original artifacts for exact recovery.

With `CONTEXT_CANARY_SERVER` configured,
`python3 -m unittest discover -s control-plane/tests -p test_context_evidence.py`
passed all ten tests. The live fixture summarized 560 vendor lines, kept
the dependency-resolution error searchable, and retrieved the warning
when requested. The vendor-only fixture emitted a summary without a raw
excerpt. The graph runner path-admission test also passed.

C8 scored 0.89. Make timeout, excerpt truncation and fallback events visible
to the command consumer and preserve all matched fallback journal rows.

C8 emits stderr notices and structured receipt fields for command timeouts,
excerpt budget limits and omitted diff rows. `--index-timeout` sets the
Context Mode deadline within 1–30 seconds. Deadline fallback includes the
actual limit, and its banner appears in stderr, the receipt and the journal.
The graph test runner and wide Serena reports use the same notice helpers.

With `CONTEXT_CANARY_SERVER` configured,
`python3 -m unittest discover -s control-plane/tests -p test_context_evidence.py`
passed all eleven tests. They checked the command timeout notice and exit
124, the context deadline banner and journal match, and the clipping
notices for search output and diff summaries. The graph runner path test
also passed.

C9 scored 0.84. Index an approved, captured web research artifact and return
bounded source evidence without exposing raw fetched pages in the workflow.

C9 adds `--url` for approved public HTTPS sources. The pinned native
fetcher indexes the page privately and returns the readable source handle
for bounded searches. Receipts include the requested URL. URL input rejects
credentials and private literal addresses. On failure, only an explicit
`--captured-file` inside the workspace qualifies for bounded fallback.

With `CONTEXT_CANARY_SERVER` and `CONTEXT_CANARY_WEB_URL` configured,
`python3 -m unittest discover -s control-plane/tests -p test_context_evidence.py`
passed all fourteen tests. The pinned runtime returned two bounded
excerpts from RFC 9110. Separate tests verified private URL rejection,
unavailable-source failure without a capture, and journaled fallback to the
caller-selected capture.

C10 scored 0.89. Verify session-scoped retrieval and cleanup across repeated
local and web evidence operations so earlier artifacts cannot be mistaken
for current evidence.

C10 requires private caller-owned state and creates a unique disposable
index directory per operation, even when the caller reuses the state parent.
All searches remain scoped to the native session and source in that operation.
The directory is removed after the worker closes or its deadline expires.

With `CONTEXT_CANARY_SERVER` and `CONTEXT_CANARY_WEB_URL` configured,
`python3 -m unittest discover -s control-plane/tests -p test_context_evidence.py`
passed all sixteen tests. The repeated same-name test found only current
content on the second call. Both operations left the state parent empty,
as did the timeout fixture. Shared state permissions were rejected.
The pinned Serena regression suite also passed all nine tests.

## Local runtime qualification

Serena v2.1.0 commit `5e4f5cd173c7ff3eed37ee3f1de6c266b937c5dc` exposed
individual symbol tools with `--agent-interface tools`. An isolated Python
fixture found the requested symbol and its caller through MCP. Codex read
back the persistent stdio registration with only the three symbol navigation
tools enabled. The prior configuration is retained in
`~/.codex/config.toml.before-seven-layer-serena`. The fallback run used scoped ripgrep and recorded the actual reason in the
private event journal before presenting the same banner in chat.

OMEN and Legion exposed their local Ollama model catalogs and RTX devices.
OMEN returned a 768-dimensional synthetic embedding from
`nomic-embed-text:latest`, and its runtime reported 335,743,549 GPU bytes
allocated to that model. The T1 dispatcher then selected RTX for that exact
model over the existing SSH route and selected the configured cloud tier for
a deliberately absent model. The second result produced one matched chat and
journal event. The readiness check sent no task input to any provider.

T2 scored 0.88. Local embeddings have a verified GPU-backed path and fit the
existing provider boundary. Each additional helper class still needs a measured
success case and verification that a cloud fallback retains the approved
request contract.

The fallback foundation is published at `e19e60a3`. Both hosted workflows
for that commit succeeded. The RTK OpenSpec acceptance link above remains
the record for the separate fleet rollout.

Serena's disposable editing session used the same pinned build in explicit
editing mode. Its native rename changed a Python definition and its caller,
preserved the remaining bytes, and passed `py_compile`. This qualified
the native rename before the task-scoped workflow was wired.

S2 adds `bin/serena-task-rename.py`. Supply the repository with
`--workspace`, the current full commit with `--base`, the tracked source
file with `--path`, and the native symbol name path and replacement with
`--symbol` and `--new-name`. Repeat `--owned-path` for each authorized file.
End the command with `--check` and the repository validation command.
The tool runs the pinned editing session in a disposable Git checkout and
private Serena state. It emits a Git patch on stdout after checking the
changed tracked files against task ownership. Review the patch and check
it with `git apply --check` against the intended checkout before applying.
The persistent Codex Serena profile remains navigation-only.

`SERENA_CANARY_UVX=$(command -v uvx) python3 -m unittest discover -s control-plane/tests -p test_serena_task_rename.py`
passed both the live Python rename and missing-runtime tests. The live test
rejected a rename that touched an unowned caller, applied the authorized
patch in the fixture, and ran the renamed caller. The missing-runtime
fixture verified the matched stderr notice and journal entry.

S3 scored 0.88. Reuse Serena's reference queries in the isolated checkout
to verify signature changes at concrete call sites before broader tests.

S3 accepts `--signature-patch` in place of `--new-name` and a final
`--typecheck` command covering the affected project. It compares indexed
references by file, symbol and count across separate Serena sessions,
checks patch ownership, and runs the targeted compiler before emitting a
success receipt. The receipt covers the chosen checker and indexed scope.

With `SERENA_CANARY_UVX` and `SERENA_CANARY_TSC` configured,
`python3 -m unittest discover -s control-plane/tests -p test_serena_task_rename.py`
passed all three tests. The TypeScript-only fixture preserved both indexed
references and rejected an unchanged caller with `TS2345` before passing
the coordinated patch. An earlier mixed-language fixture could not resolve
the baseline under the default project selection and emitted the fallback.

S4 scored 0.88. The pinned runtime needs a project-scoped language and
path selection contract, particularly for mixed-language checkouts.

S4 accepts repeatable `--language-server` and native gitignore-style
`--ignore-path` arguments. Explicit scope uses generated configuration in
the disposable Serena state. It leaves checkout and persistent config
files untouched. Both signature observations use the same scope. These
settings constrain Serena's project scans. The compiler and language
server can still follow imports under their own project rules.

With `SERENA_CANARY_UVX` and `SERENA_CANARY_TSC` configured,
`python3 -m unittest discover -s control-plane/tests -p test_serena_task_rename.py`
passed all three tests. The mixed Python and TypeScript fixture used the
TypeScript server for the signature check. A Serena symbol search found
the active symbol and omitted a duplicate in the ignored archive.

S5 scored 0.86. A pre-edit graph impact check can use the leased source
checkpoint and pass only a verified scope to the isolated Serena operation.

S5 adds `--shared-interface --graph-binding FILE` to the isolated Serena
command. The binding is the JSON issued by `context-graph-query --binding`
or `--dispatch-binding`. The graph query checks the clean source checkout,
the current checkpoint, the exact source definition, and coverage for owned
paths before the Serena process starts. Its bounded call counts are advisory
and exclude relationships the index did not resolve.

The combined v0.12.1 Codebase Memory and pinned Serena live canary rejected
a stale binding before invoking Serena, then verified one indexed caller and
produced the shared definition and caller rename patch for a current binding.
`npm run context:verify` passed 20 tests with two opt-in skips. The separate
`node --experimental-strip-types --test tests/context-graph-live.test.ts`
run enabled `CBM_CANARY_BINARY`, `CBM_CANARY_TYPESCRIPT`, and `SERENA_CANARY_UVX`.

S6 scored 0.90. Run a task-selected syntax, type or lint check on the
isolated rename before releasing the patch, and prove a failure withholds it.

S6 requires `--check COMMAND [ARGS...]` as the final option for both native
renames and signature patches. `--typecheck` remains accepted. The chosen
check runs inside the disposable checkout. A failing command or changed
tracked diff withholds the patch or success receipt. Use the existing
syntax, type, or lint command appropriate for the affected files.

With `SERENA_CANARY_UVX` and `SERENA_CANARY_TSC` configured,
`python3 -m unittest discover -s control-plane/tests -p test_serena_task_rename.py`
passed all four tests. The pinned canary proved required check validation, a
failing check, a mutating checker, and a successful check. The standard
`npm run context:verify` suite passed 20 tests with two opt-in skips.
The combined opt-in `node --experimental-strip-types --test tests/context-graph-live.test.ts`
run verified the shared-interface command with the required check enabled.

S7 scored 0.86. Qualify pinned Serena's indexing and unsupported-language
failures so the existing route can publish the exact task file and language.

S7 journals the exact task file and requested language server IDs when
Serena falls back. Automatic selection is recorded as `auto` with the file
extension. Native excluded-file errors and pinned TypeScript indexing
warnings produce specific notices and withhold patches or success receipts.
The runtime only reads a bounded tail of Serena diagnostics to recognize the
warning and omits raw diagnostics from the chat notice and journal.

The live Serena fixture rejected the unsupported text file under the Python
server. A protocol fixture replayed the pinned indexing warning alongside
a successful response and verified the same fallback path. With
`SERENA_CANARY_UVX` and `SERENA_CANARY_TSC` configured,
`python3 -m unittest discover -s control-plane/tests -p test_serena_task_rename.py`
passed all six tests. `test_workflow_fallback.py` passed both journal tests.

S8 scored 0.91. Verify that the native rename patch preserves source bytes
outside the requested symbol replacements, including imports and line endings.

S8 compares changed source files against the checkout-filtered base.
Native rename export requires the same surrounding bytes, the declared
identifier substitution, and unchanged file metadata. The separately
supplied signature-patch path retains its reference and validation checks.

With `SERENA_CANARY_UVX` and `SERENA_CANARY_TSC` configured,
`python3 -m unittest discover -s control-plane/tests -p test_serena_task_rename.py`
passed all seven tests. The byte guard accepted a CRLF-preserving rename
and rejected line-ending normalization, whitespace drift, and an unrelated
import change. The native rename and fallback canaries also passed.

S9 scored 0.84. Route wide reference evidence to the pinned Context Mode
index and retrieve compact slices without weakening Serena's completeness
checks or adding a durable duplicate memory write.

S9 routes wide signature-reference reports through the pinned Context Mode
`ctx_index` and `ctx_search` tools. The default looks up the provisioned
v2.2.4 artifact. `--context-mode-server` selects an explicit artifact.
The verifier compares every reference it received before indexing the
report, and the private Context Mode index is removed with the task state.
If retrieval fails, the bounded route shows counts and up to eight files.

With `SERENA_CANARY_UVX`, `SERENA_CANARY_TSC`, and
`SERENA_CANARY_CONTEXT_SERVER` configured,
`python3 -m unittest discover -s control-plane/tests -p test_serena_task_rename.py`
passed all eight tests. The live paired canary compared eleven references
and returned the compact native search slice. The missing-server fixture
verified the bounded output and matching journal entry.

S10 scored 0.84. Preserve a verified non-obvious refactor invariant in an
explicitly selected project document, with source evidence and deduplication.

S10 accepts `--record-invariant FILE` on the native rename route. Pass a
JSON declaration with `id`, `document`, and `statement`, and include the
tracked Markdown document in `--owned-path`. The patch contains the note
and a source link to the renamed symbol only after the task check passes.
An identical record is idempotent and a conflicting ID blocks export.
The project document owns this record.

<!-- serena-invariant:validation-preserves-candidate -->
- A successful validator must leave the tracked candidate diff byte-for-byte
  unchanged before a Serena patch can be exported.
  Verified by the mutating-checker case in `test_serena_task_rename.py`.

With `SERENA_CANARY_UVX`, `SERENA_CANARY_TSC`, and
`SERENA_CANARY_CONTEXT_SERVER` configured,
`python3 -m unittest discover -s control-plane/tests -p test_serena_task_rename.py`
passed all nine tests. The live native rename exported the note with the
definition and caller changes. Unit coverage verified ownership, exact
deduplication and conflict preservation.

Ruflo's mirror install failed with HTTP 502 for ONNX Runtime. The direct-loop
event was logged and shown in chat before continuing. An isolated install from
the canonical npm registry verified the same Ruflo integrity and ran a
successful MCP initialization and tool-list probe. The pinned package and
lockfile are retained under `~/.local/share/emdash-context-tools/ruflo-3.82.0`.
Codex read back its new registration restricted to health and swarm status.
The prior config is in `~/.codex/config.toml.before-seven-layer-ruflo`.

The task-start entry point now checks the native swarm and daemon status
before invoking the Ruflo pre-task hook. On this workspace, the real Ruflo
response reported no swarm. The launcher published one fallback, and the
same banner was shown in chat. Unit tests cover absent and stopped swarms,
a stopped daemon, successful hook ordering, and a timeout.

A live canary initialized a one-agent-capacity hierarchical swarm in a
disposable Git workspace with an isolated home. Its foreground, 40-second
daemon was restricted to the local map worker, with no headless mode and no
agent spawned. The native daemon reported running. The task entry point
returned `ruflo` after the pre-task hook, created no fallback journal in that
workspace, and the test terminated the daemon before removing the fixture.

R2 scored 0.76 and is halted at the confidence gate. Ruflo's current route
hook is driven by learned recommendations and exposes a premium-provider
fan-out mode. The approved execution graph already handles model/provider
routing. The integration needs a defined precedence and verified failover
contract across those two owners before enabling provider selection or fan-out.

T2 routes bounded embedding and reranking work to the existing GPU-backed
embedding model, and fixed-label helper work to the local instruction model.
OMEN returned a 768-dimensional embedding and ranked the relevant pytest
candidate first. Legion returned the expected `test_failure` label and
reported about 4.92 GB of GPU allocation for the classifier. The classifier's
first request selected the logged cloud fallback on endpoint failure. A
separate controlled retry completed locally. No cloud inference occurred.

T3 scored 0.84. The measured allocations and existing GPU inventory provide
inputs for a bounded admission policy. It needs a host-wide concurrency check
so simultaneous callers cannot independently claim the same free VRAM.

T3 uses one nonblocking lock on the selected host for requests made through
the workflow's fleet SSH account. The helper checks free VRAM before sending
input and holds the lock until the bounded request finishes. The thresholds
are 2,048 MiB for embeddings and 7,168 MiB for classification, with a
2,048-token classifier context. The configured route falls back when the
lock or memory check fails. Existing applications that call Ollama directly
keep their own resource policy.

A live OMEN contention canary held the shared runtime lock before issuing
an embedding request. The helper returned exit 75 and a matching chat and
journal event. After the holder exited, a fresh request succeeded with a
768-dimensional embedding. Both fleet hosts support the same runtime lock
location. The low-memory branch was inspected and covered by the command
contract test without consuming production VRAM to force exhaustion.

T4 scored 0.87. An explicit set of frontier-only task classes can use the
existing provider policy. The evidence still needs to prove those classes
bypass RTX and retain the authorized frontier selection.

T4 requires the provider policy's classification at the managed helper entry
point. Frontier-required work returns route ownership to the caller with exit
76 and no input read, SSH probe, inference request or fallback event. A focused
test verified those boundaries, and the real CLI returned the expected route.
The change keeps the caller's existing frontier-provider binding.

T5 scored 0.86. Requests already use finite per-model keep-alive. The next
step can verify model residency against the existing Ollama runtime without
preloading unrelated models or introducing a second model scheduler.

T5 verified the existing 30-second keep-alive without preloading a second
model. OMEN showed only the embedding model and later an empty model list.
Legion started with an empty list and showed only the classifier after the
cold request. The request timed out and emitted a matching fallback event.
The classifier then expired, and the model list became empty again. This
verifies residency and expiry and records the cold-start limitation.

T6 scored 0.78 and halted at the gate. Cognee has no verified embedding
consumer in the active environment. XERJ has a local search canary, but
its native embedding configuration and an authorized path to the RTX hosts
have not been qualified. Wiring the providers now would duplicate or bypass
the existing local admission controls.

X1 preflight verified release `v1.0.0-rc.105` against the published SHA-256
sidecar. A disposable loopback node with feedback disabled returned the
expected results for keyword, vector, and hybrid queries against three
synthetic documents. The binary was installed in the private context-tools
directory. Neurosymbolic fact lookup, workflow registration, and the
ordered fallback still need verification.

X1 added a loopback-only query command for one named index or namespace.
The pinned server passed keyword, vector, and hybrid queries through that
entry point. The release-matched, SHA-256-verified Query-1 bundle answered
the bounded synthetic question with `170 cm` and cited fact `f1`. A separate
endpoint timeout selected the logged route, then a scoped ripgrep lookup
found the requested heading. The fixture wrote no durable memory.

X2 scored 0.89. The verified facts API can support constrained local
relationships. To preserve ownership, each fact set needs a source and
query contract distinct from durable company knowledge, with no automatic
mirror into Cognee.

X2 adds an exact subject/relation lookup and optional committed revisions
for both fact operations. At revision 6, the fixture returned fact f1 for
the requested subject and height relation, and UNKNOWN for another
subject's missing weight. Query-1 returned 170 cm, a program, and final
evidence f1 despite competing height and weight facts. The first live
model query timed out at the search timeout and triggered the journaled
fallback. With the dedicated 30-second model-inference deadline, the
bounded fixture passed. No company memories were written.

X3 scored 0.88. A tracked-file allowlist can preserve corpus scope and avoid
indexing generated or private files. The native index lifecycle still
needs a verification run that proves removed documents stop appearing.

X3 publishes an exact document index generation from approved, tracked
documentation paths at one Git revision. It holds a receipt lock during
refresh and publishes the private pointer after the bulk acknowledgement,
count verification, and revision recheck. Old exact generations remain
available for recovery. The reader returns the source path with matched
text.

The live fixture confirmed that a refreshed generation serves updated
content and omits a deleted document, that a repeated refresh uses the
same generation, and that generated, named-credential, untracked, and
dirty content stay out. A tracked document containing a synthetic private
key marker failed before indexing and left the prior receipt intact.

X4 scored 0.89. The live hybrid query already combines BM25 and vector
ranking in one scoped index. A more discriminating fixture can test exact
flags and error codes against semantic paraphrases and retain reproducible
evidence for the selected ranking behavior.

X4 adds optional exact literal clauses inside hybrid's lexical leg, with
an independent vector leg. The document generator maps and extracts
supported error codes, flags, and inline dotted config keys in its new
schema generation. The live fixture gave the distractor the strongest
vector, and lexical-only search missed the paraphrase. For each of the
three supplied literals, hybrid search ranked the exact document first
and retained the paraphrase. The refresh canary also passed with the new
schema. The deliberately authored vectors test ranking mechanics.

X5 scored 0.91. The existing scoped XERJ entry point can make a local
look-up before research. Verification should show an adequate local hit
ends the lookup, and that missing local evidence earns a clear fallback
before any outside request.

X5 adds an opt-in local-first evidence check for keyword and hybrid
research. One named source must contain all exact literals in its
indexed field and source text. The live fixture returned that source
without delegation, then produced a matching chat and journal event
when an added literal was absent. No external request ran in either
case. The workflow requires source inspection before treating a
candidate as sufficient to answer the original question.

X6 scored 0.86. A caller can supply XERJ with an RTX query vector through
the already-qualified managed host helper and validated corpus model
contract. Qualify that explicit request bridge before enabling it. The
separate T6 gate on provider integration for both knowledge engines
remains halted.

X6 binds an optional XERJ hybrid request to an approved index, model ID
and vector dimensions while reusing the managed RTX admission path.
The disposable corpus used document vectors from OMEN. The managed
query vector had 768 dimensions and ranked the relevant document first.
A separate request while the host lock was held returned a matched RTX
fallback event. The subsequent CPU keyword query found the local
document. No cloud request or durable data write occurred. This is a
query-side opt-in and leaves the broader T6 provider gate halted.

X7 scored 0.92. The existing query limit and read cap provide clear
places to bound snippets further. Prove that exact evidence checks
still inspect the relevant source bytes before presenting excerpts.

X7 caps displayed document hits and source characters, anchors excerpts
around exact literals or query terms, and identifies source-relative
offsets when text is clipped. Fact answers retain their evidence shape.
The live hybrid fixture returned one 80-character excerpt around the
error code and verified a required config-key literal outside that
excerpt against full returned source. There was no fallback.

X8 scored 0.91. The committed-revision receipt and the existing
endpoint fallback can support clear stale-index warnings. Qualification
needs to prove a changed checkout cannot be silently treated as current
and that a valid receipt remains usable.

X8 emits distinct fallback events for a receipt whose revision no longer
matches, modified tracked files in the indexed paths, and an unreachable
endpoint. The refreshed receipt binds the workspace, local port, and
approved paths. Receipt-backed queries check that binding both before and
after the search. Exact unmanaged scopes remain available for separately
managed corpora and fact namespaces.

The live fixture exercised dirty tracked content, a new committed revision,
and a stopped node. Each condition produced a matching chat and journal
event. A current receipt worked, and a newly published receipt resumed
queries after the revision changed.

X9 scored 0.90. The index already returns a source path and the receipt
binds it to one worktree. Verify critical literals against current source
files, with containment checks and no expansion to unrelated paths.

X9 adds receipt-backed source verification for critical literal claims.
It compares the full hit against a regular worktree file inside the
approved receipt paths. The verified result includes a SHA-256 and
revision. In the live fixture, the initial result matched the source
bytes. A deliberately changed document in the disposable index kept its
literal hits and count but failed the source check and emitted the
matching fallback event. The unit test also rejected a symlink.

X10 scored 0.84. Source-backed local retrieval and durable company
memory can be assigned distinct write ownership. A live end-to-end
check still needs the Cognee G1 consumer before duplicate-write
avoidance can be verified across both layers.

G1 preflight installed Cognee 1.6.11 with the GLiNER extra in an isolated
Python 3.12 environment. The PyPI proxy returned HTTP 404 for the selected
LanceDB wheel. The same package pin installed from canonical PyPI. The
first synthetic write stopped at migration startup after a model-download
certificate error. Using the platform trust store restored HTTPS
validation. The retry used the native no-LLM graph extraction path,
explicit local BGE embeddings, and a new disposable store.

The writer extracted entities and relationships for one fictional
decision. A separate Python process with Hugging Face offline mode
recalled the same decision as one graph result. Telemetry and LLM API
keys were disabled. No company record was read or written. While the
canary was incomplete, the workflow emitted a logged Cognee fallback
and used the existing OpenSpec documentation for RTK custody evidence.
G1 still needs its durable workflow consumer and approved store scope.

G1 now has an explicit workflow command on the staged Cognee runtime.
The command selects one private dataset for a deliberate write or recall
and disables telemetry, session caching, and automatic improvement. A
disposable live run wrote a synthetic decision, then recalled it through
a separate process using the cached local models. A missing-store
request produced a matched fallback event and the caller used the
existing OpenSpec record. The write-failure test verifies there is no
automatic replay if dispatch may already have persisted data. No real
company records were ingested.

G2 scored 0.87. Scoped operation and cross-process persistence are
verified. The next change should qualify stable identity and source
metadata so repeat submissions cannot cause a duplicate durable write.

G2 requires scope, source and confidence for new writes. Scope
namespaces the selected dataset, and source and confidence travel
with the memory in Cognee. The private workflow ledger stores only
content IDs and dispatch status. It reserves the ID before calling
Cognee and holds an exclusive store write lock. A pending identity
requires reconciliation instead of a second write.

The live fixture wrote a fictional company-scoped decision, returned
the same ID for the repeat submission, and recalled the original
decision, source reference and confidence from a separate process.
Unit tests verified one dispatch for repeated content and no replay
of a pending write. No fallback or real company ingestion ran.

G3 scored 0.90. Scoped recall fits the existing kickoff and hydration
process. The check needs to show the caller sees a bounded relevant
result or an explicit local-docs fallback before work begins.

G3 adds a read-only kickoff command to the task workflow. It accepts
one explicit scope and a bounded brief, recalls relevant domain rules,
names and architecture decisions, and presents at most two
1,800-character excerpts. The live synthetic kickoff returned the prior
decision and its source without adding a write receipt. A missing
store produced a matching fallback event followed by a scoped OpenSpec
lookup. The cold local startup took substantially longer than the
lookup itself. No company records were read or written.

G4 scored 0.91. The verified write path can accept a reviewed
completion finding with provenance. The next change should verify
that only approved, durable findings are saved, including retry
behavior without a duplicate write.

G4 adds an explicit completion write-back for reviewed post-mortems,
bug root causes and design decisions. It requires completed and reviewed
status, a durable finding, concrete verification and the existing
provenance arguments. Validation runs before opening the store.
The live synthetic root-cause case created one record. The repeat
returned the same ID without a second dispatch, and later recall
returned the finding, its verification and source. The fixture wrote
no company records and triggered no fallback.

G5 scored 0.93. The completion path already requires reviewed evidence.
The next check can protect both manual and completion writes from
transient scratch/debug input while permitting the concise findings
needed for future work.

G5 requires an explicit durable class for manual intake and uses the
existing reviewed categories for completion write-back. Both routes
reject recognizable raw diagnostics and scratch headings before
opening a store. The live fixture rejected a debug line and an embedded
traceback with no store created. A separate concise synthetic domain
rule was accepted and created one durable receipt. No fallback or
company-data ingestion ran.

G6 scored 0.84. A declared entity/relation identity can surface
conflicting values using the existing write lock. The next change
needs to prove that competing values do not silently accumulate and
that any resolution preserves the approved source history.

G6 handles declared single-valued entity/relation keys. Competing
values return the current workflow record ID before write dispatch.
A reviewed decision can retain that ID or replace its Cognee document
in place. The pending reservation prevents blind replay, and the
receipt retains the superseded ID, value digest and source.

The live synthetic queue fixture verified initial write, conflict
refusal, explicit retention, and explicit replacement. The native
document ID stayed the same, and a separate recall returned nine days
without the superseded three-day value. The prior source and record
ID remained in the receipt. No fallback or real company write ran.

G7 scored 0.78 and halted at the confidence gate. The qualified
managed RTX path is a bounded task helper. Cognee's extraction and
ingestion still need an approved native GPU endpoint that honors
that path's admission controls, and local structured extraction
parity is unverified. The disposable CPU path remains the verified
Cognee runtime.

X10 verified the documented ownership boundary through both live local
runtimes. The XERJ generation indexed one approved driver reference
and returned only that source. It did not return the fictional Cedar
decision. Cognee independently returned the accepted Cedar decision
and did not return the driver's reference flag. XERJ refresh left the
Cognee claim receipt unchanged, and both lookup paths left their
write counts unchanged. The test did not trigger a fallback.

All ten XERJ items are verified. No next-item score applies.

M1 adds an impact query to the existing checkpoint-bound Codebase Memory
command. It uses connected-node search followed by a bounded native
inbound and outbound trace. The live indexed TypeScript fixture returned
both a caller and a callee. After the file changed, the same command
returned the stale-index banner and matching journal event without graph
results. A separate unbound task emitted its fallback before a scoped
ripgrep lookup. Topology and deployment modes use the native tool
contract; the live acceptance fixture covered call impact.

M2 scored 0.88. Verified graph navigation can help prioritize existing
tests. The next check should preserve test ownership, distinguish direct
evidence from inferred candidates and expand to the appropriate suite
when targeted verification fails.

M2 emits an advisory test plan from direct, test-labelled graph callers
resolved to concrete Node test files. The runner binds the plan to the
worktree and base revision, keeps private logs, and runs the specified
existing npm suite on a failed test or an empty plan. A broader pass
preserves the original targeted failure. The pinned Codebase Memory
fast index excludes tests, so the live fixture used full indexing.

The fixture selected one direct test. That test exited 1 and produced
the broader-suite fallback banner and matching journal event. The
broader fixture exited 0, and the runner retained exit 1. The original
stale-checkpoint path also emitted its matching fallback. A focused
test rejects test paths outside the selected worktree.

M3 scored 0.86. The native graph can represent documentation candidates
and infrastructure relationships. Verify specific source-backed
edges rather than treating textual similarity as authoritative.

M3 attaches literal file references to a Codebase Memory definition
confirmed by exact symbol and indexed code path. The live fixture
returned line-level references from an ADR, Dockerfile, Kubernetes
manifest and CI workflow. It excluded a decoy filename suffix. A
separate native probe confirmed an indexed ADR and REFERENCES_FILE
edge in full mode, while its deployment directory was excluded.
References from directly read files are labelled as source evidence
rather than assertions about deployed topology. The helper test
rejects a symlink as a reference.

The regression fixture also reverified the existing stale-graph and
broader-test-suite events. M4 scored 0.85. Native graph degree can
identify high fan-in candidates, but complexity needs a verified
metric or explicit evidence separate from graph degree.

M4 verified a worktree-bound hotspot report over covered module paths.
It reports incoming Codebase Memory edges by function separately from
source decision counts. The native branch nodes undercounted the
fixture's conditionals, so JavaScript and TypeScript decisions are
measured from parsed source using the workspace or explicitly
configured TypeScript compiler. Unsupported sources report unmeasured
complexity. The real fixture identified the high fan-in function and
counted three decision points. The pinned file filter required a
literal path, and output rows were checked against that exact path.

M5 scored 0.89. Existing generation receipts, worktree checks and the
native index operation can support verified refresh. The next check
should prove that a committed change advances the index and that a
previous receipt is rejected until the new generation is available.

M5 lets a coordinator supply `preparation.previousGeneration` for a leased
graph dispatch. The owner checks the worktree and existing project root,
preserves the index mode, and reuses the native index operation on the same
project. Codebase Memory v0.12.1 attempts manifest-based incremental repair
and retains authority to rebuild when its planner cannot establish safety.
The CLI receipt does not expose which internal path the fixture used. The
checkpoint requires an advanced generation, fresh coverage for the owned
paths, and an unchanged worktree across refresh.

The live canary committed a replacement function, rejected stale coverage
before refresh, issued a fresh checkpoint, rejected the previous generation,
and returned the replacement symbol. `npm run context:verify` passed 19
tests with two opt-in tests skipped. The separate opt-in Codebase Memory
canary passed using the local v0.12.1 binary and TypeScript v5.9.3.

M6 scored 0.85. The existing guarded native trace is a suitable basis
for bounded multi-hop diagnostics. Verify multi-hop results on a live
fixture and qualify the evidence when a service edge is unresolved.

M6 labels native impact diagnostics with trace mode, depth, and result
limit. Service-oriented modes qualify the indexed relationships and
call for source and deployment verification of service boundaries.
The v0.12.1 live canary proved that the guarded impact response located
the terminal dependency at hop 2. The synthetic fixture verifies a
call chain. It does not assert deployed service topology.

`npm run context:verify` passed 19 tests with two opt-in skips. The
separate `node --experimental-strip-types --test tests/context-graph-live.test.ts`
run passed with `CBM_CANARY_BINARY` set to v0.12.1 and
`CBM_CANARY_TYPESCRIPT` set to TypeScript v5.9.3. The stale-coverage and
broader-suite fallback events also matched their fixture journals.

M7 scored 0.84. Use scoped, literal source evidence to cross-check graph
candidates for shared endpoint and environment-variable renames.

M7 adds `impact` argument `rename_check` with `literals`, `contract_paths`
and `infrastructure_paths`. Supply an indexed `code_path` and exact
`function_name`. The report confirms that graph definition and checks
up to four literal endpoint paths or uppercase environment keys in the
source and the explicitly selected contract and infrastructure files.
It returns line numbers and matching-line totals without config values.
Dynamic names and files outside the selected scope need separate checks.

The live v0.12.1 canary matched the endpoint in OpenAPI and the environment
key in the deployment manifest. It excluded longer lookalikes and kept
the environment value out of the report. `npm run context:verify` passed
19 tests with two opt-in skips. The separately enabled
`node --experimental-strip-types --test tests/context-graph-live.test.ts`
passed and reverified the stale-graph and broader-suite fallback journals.

M8 scored 0.91. The impact mode already uses depth two. Apply a bounded
default and hard ceiling at the shared trace adapter and test the direct
trace entry point so caller arguments cannot bypass the cap.

M8 defaults guarded traces to depth 2 and rejects requests above depth 4,
30 results, or 1536 output tokens before dispatching to the native index.
The checkpoint CLI and MCP adapter share the guard. A direct call to the
vendor MCP outside the checkpoint workflow uses vendor limits.

`npm run context:verify` passed 19 tests with two opt-in skips. The separate
`node --experimental-strip-types --test tests/context-graph-live.test.ts`
run used v0.12.1 and proved that a default trace reached hop 2, omitted
hop 3, and rejected depth 5 through the checkpoint MCP adapter. The
existing stale-graph and broader-suite fallback journals also matched.

M9 scored 0.83. Direct graph edges between explicitly selected changes
can inform an advisory order. Check candidate identities and surface
cycles and incomplete coverage before allowing an ordering claim.

M9 adds the guarded CLI `change_plan` operation. Pass `args.slices`
with two to four qualified `symbol` and covered `path` pairs. Exact
graph definitions and complete direct call traces support a stable,
callee-first advisory order. A cycle returns the blocked set without
an order, and incomplete evidence triggers the graph fallback.
External callers and dependencies still need verification before dispatch.

The live v0.12.1 canary returned the three selected definitions in
dependency order and listed the unselected downstream callee separately.
`npm run context:verify` passed 20 tests with two opt-in skips, including
cycle and incomplete-evidence checks. The separate opt-in
`node --experimental-strip-types --test tests/context-graph-live.test.ts`
run also reverified the stale-graph and broader-suite fallback journals.

M10 scored 0.87. Verify a missing or corrupt index with a disposable
native fixture and route the failure through the matched fallback
publisher. A new graph receipt must pass the existing coverage guard.

M10 recognizes the pinned v0.12.1 `index_status` evidence for a missing
or corrupt project store. Guarded queries publish the `serena_or_grep`
notice and journal event. The MCP bridge forwards the published notice and
next tier without returning graph evidence. A live fixture verified the
missing case through the CLI, the corrupt case through MCP, and the
scoped ripgrep fallback against the current source. The damaged fixture
remained intact. This path does not rebuild the project store.

`npm run context:verify` passed 20 tests with two opt-in skips. The
separate `node --experimental-strip-types --test tests/context-graph-live.test.ts`
run passed with v0.12.1 and reverified all four fallback events.
