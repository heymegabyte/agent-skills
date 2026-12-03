# Scoped native Codex preflight

The installed Paperclip Codex adapter exports `PAPERCLIP_RUN_ID`. An isolated Ubuntu profile forwards that variable to the pinned Context Mode 2.2.4 evidence launcher and exposes only `ctx_search` and `ctx_stats`. The launcher checks the server digest, requires canonical absolute paths and places its state under an owner-only directory keyed by the run ID. Missing identity exited 2 without creating state.

The native Codex app server initialized the staged profile and enumerated exactly the two expected tools. It completed `ctx_stats` under a read-only ephemeral thread and rejected `ctx_execute` at the tool boundary. The registered worker's actual home was untouched, no provider turn was requested, and the test did not add a shared graph MCP server. The private proof is under `codex-registration-28867926/native-scoped` in the Ubuntu validation state directory.

## Managed home activation

A fresh Paperclip read found one idle Codex-local registration using the company-managed home, one paused runner registration and zero queued or running heartbeats for either adapter. The installed home seeder leaves an existing TOML file in place. The staged launcher was deployed from `6bff21da` and matched the tested private copy. Its SHA-256 is `d265f492068003fd229cc403d7a44174bd1a928e7ae1fe9065d36945d0aa26a7`.

The activation added one evidence-only MCP stanza to the company-managed TOML. The parsed configurations differed only by that stanza. The swap was atomic, preserved the prior file mode and used a private original backup under `codex-registration-28867926/native-scoped/managed-activation`. The prior SHA-256 was `54e619edb528776c01074e55052219fe2eb619c28c044a1b9093c23e5cbda00c`. The activated SHA-256 was `ea83394c5a3d4560c72ec5199476234ff27badc0f2446fa581332f2ca787a15c`. The installed Codex binary listed exactly one enabled Context Mode entry in the actual managed home. Registration adapter fingerprints matched before and after, and no run was dispatched.

Rollback uses the private original bytes after verifying the current file still matches the activation digest. A fresh registered task must confirm the adapter-provided run ID and a completed tool receipt. A guarded graph registration still needs a task checkpoint and remains outside the shared home.

## Task-bound graph preflight

A disposable Ubuntu Codex home combined the staged evidence launcher with one guarded graph registration derived from synthetic run ID `257b26d4-cf9b-48f4-8c7a-8c8953814912`. The checkout was the detached three-tool fixture. The app server discovered exactly `ctx_search`, `ctx_stats` and the guarded `query_checkpoint_graph` tool. In an ephemeral read-only thread, `ctx_stats` completed, the prefix-only graph query returned the expected complete symbol, and a parent-directory path was rejected. The private receipt is in the staged `graph-profile-257b26d4-cf9b-48f4-8c7a-8c8953814912` directory. The test did not start a model turn, change the shared home, or dispatch a Paperclip heartbeat. A registered launch still needs to bind this scoped override to the real task admission.

## Paperclip invocation arguments

The installed Paperclip Codex argument builder preserved 20 invocation-only graph arguments from a fresh synthetic checkpoint, kept workspace-write sandboxing and retained the supplied network denial. The resulting native Codex MCP inventory exposed `checkpoint_graph` and `context-mode-evidence` together. Running inventory without the overrides, both before and after the probe, showed only the evidence server. The private receipt ties the check to synthetic run `c07d2c7c-dd1f-4bcc-96ec-e216be084b14`. The exercise verified the adapter's argument handling and the native loader without dispatch, inference or a change to registered configuration. The remaining production step is to supply the override only from a real approved task admission and verify its run receipts.

## Registered session and explicit override

The first observed post-activation assignment, `92b7cfe1-ac6f-4767-be40-f22cfe9f0e3c`, reached a native Codex thread. Its stored user prompt contained the exact published policy. The live process selected the intended managed home and carried the correct Paperclip run ID. It completed seven native command items but never created the run-scoped Context Mode directory or recorded an MCP tool call. Paperclip ended in `timed_out` with no numeric exit. The retained 130,461-byte log matched SHA-256 `76c6fc1618b2c89e11ee2c0561e4dc9a6c161d2f773c0d6c514ce8ffb812a58c`.

The registration's existing `--ignore-user-config` option suppresses the managed TOML entry. Two native Codex exec controls retained that option and used an intentionally rejecting loopback provider. The run without an explicit override started no Context Mode process. The run with the evidence-only override created its private run directory. Both received the expected loopback rejection and exited 1, so neither was a successful inference test.

While the registered worker was idle with no queued or running heartbeat, the supported API appended only the eight verified override arguments. Readback retained the four prior arguments, including `--ignore-user-config`, along with the prior permission fingerprint and all other adapter settings. The prior adapter configuration and publication receipt are in the private staging directory. The rollout has not yet observed a registered session with the explicit override. Graph access remains bound separately to task admission.

## Post-override registered launch

Automation run `b9f5a080-f913-44e2-be63-7f157183e44e` was queued before the adapter update but started 52 seconds after publication. The native evidence launcher created the expected private mode-0700 directory for its actual Paperclip run ID. Paperclip recorded success and exit 0 in 56.770 seconds. The retained 890,827-byte log matched SHA-256 `98c6d524b5a63961f0feecf7346f232df4b7af343d954bb59009c942cb5ff2ae`. The native stream contained one thread start and four completed shell items, with no completed MCP tool call. The per-run evidence directory remained empty. This verifies registered Context Mode startup following the explicit override. It does not establish tool execution or registered task-bound graph access.

The same readback now reports assignment `92b7cfe1-ac6f-4767-be40-f22cfe9f0e3c` as succeeded with exit 0. Its log digest and byte count match the earlier timeout snapshot. The current registry outcome supersedes the earlier observed status. The older native log still has no Context Mode receipt.

## Installed adapter admission seam

The active Ubuntu package is `@paperclipai/adapter-codex-local`
`2026.1005.0`. The installed exec adapter reads the working directory
from `context.paperclipWorkspace` and passes `ctx.config` to
`buildCodexExecArgs`. That builder reads `config.extraArgs` or
`config.args`. The workspace context is a separate input and the exec
call site does not derive extra arguments from it. The examined
`execute.js` and `codex-args.js` digests begin with `51289ca3d7f7`
and `486f435b52af`, respectively.

For this adapter the remaining integration point is a trusted,
invocation-local binding after Paperclip has resolved the execution
workspace and before the adapter launches Codex. It must check the
actual Paperclip run ID and the admitted checkpoint against that
workspace. The earlier argument preflight is sufficient to test
transport after binding, but globally appending its graph flags to the
agent registration would expose the same checkpoint to unrelated tasks.

A read-only database check found `b9f5a080-f913-44e2-be63-7f157183e44e`
was still the latest run for this registration. No new run or
registration change was made during this inspection.

## Paperclip to OpenClaw correlation contract

The installed `@paperclipai/adapter-openclaw-gateway` `2026.1005.0`
sets the gateway RPC idempotency key from the actual Paperclip run ID.
Its resolver can construct a run-specific key of
`agent:<agent-id>:paperclip:run:<run-id>` or retain issue continuity
with the issue strategy. The gateway call starts after the adapter's
dispatch boundary. Installed `execute.js` SHA-256 begins
`085e056f469f`.

A synthetic assertion using the installed exports verified that two run
IDs produce distinct run keys, the issue strategy builds its stable issue
key, and templated values cannot replace the selected session key or
Paperclip run ID. It also verified removal of the templated `paperclip`
object before the RPC. No gateway connection or provider call was made.

These identifiers are compatible with the existing [gateway admission
contract](../bind-gateway-context-dispatch/design.md). An approach using
that adapter still needs a trusted coordinator to prepare admission for
the real Paperclip run ID and selected session key before the first
gateway request. Passing a checkpoint in the prompt or templated
metadata supplies no admission. The current Codex-local registration
continues to require its own invocation-local binding.

## Controller-managed MCP delivery

The installed Paperclip controller assembles managed MCP configuration
after resolving the run and issue. It filters company gateways by the
agent, project and issue and resolves their connection access for the
actual run. It passes the resulting managed configuration in
`adapterContext.paperclipManagedMcp` to the guarded adapter invocation.

The Codex exec adapter writes those HTTP gateways to the effective
`CODEX_HOME` TOML before launch. The current registration's
`--ignore-user-config` means this delivery cannot be assumed to load.
The controller's gateway selection also does not establish a checkpoint
binding. Any managed route for the graph would need to carry that scope
through authorization and demonstrate that Codex actually loads it
without dropping the registration's existing permission controls.
This source inspection made no change to the managed MCP settings.

The existing durable-state integration test now exercises the installed
adapter's run-session key shape at the gateway admission boundary. The
matching run ID with another run's session key is denied without
consuming the admission. The correct identity can then consume it and
returns the exact fixture checkout and checkpoint. The focused test
passed locally. This covers production admission logic with synthetic
identities. It does not bind or dispatch a live Paperclip run.

## Registered canary inventory

A read-only registry query found one idle native Codex CLI registration
with zero queued or running runs, a configured monthly budget of zero,
deny-all permissions, noninteractive deny and approval bypass disabled.
Its existing assignments included two in-progress issues, one in review
and one blocked. The only runner registration is paused, selects
OpenCode and has no run history. Neither row supplies a disposable
registered Codex fixture. The budget readback reports configuration
alone and does not prove that provider inference is free.

## Deployed launcher isolation canary

The deployed Ubuntu launcher matched SHA-256
`d265f492068003fd229cc403d7a44174bd1a928e7ae1fe9065d36945d0aa26a7`.
With the installed Node and pinned Context Mode server, two independent
stdio sessions each completed a real `ctx_stats` call. Their synthetic
Paperclip run IDs created distinct mode-0700 directories in a disposable
root. A third launch with its run directory symlinked to the first
exited 2 before MCP startup. The disposable root was removed after the
probe. This verifies isolation in the deployed launcher without using
provider inference. The registered-worker tool receipt remains open.
