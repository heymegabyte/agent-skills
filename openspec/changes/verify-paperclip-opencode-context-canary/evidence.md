# Registered OpenCode canary evidence

The Ubuntu host has a private fixture under `~/.local/state/emdash-context-audit/paperclip-opencode-canary.2rd1l5uk`. Its checkout is clean and detached at `5bd05ab5915eec97cdeafb0ee82824a3ba6b0684`. It contains one TypeScript symbol and a 320-line diagnostic with a planted final token. Independent ripgrep stdout contains 26,801 bytes with SHA-256 `d85da5f90dd5f8c6e9e6eda503b8922324f7327285ff544b7b0355e34c96e690`. The private fixture receipt records the exact search, graph prefix and expected results.

Codebase Memory 0.12.1 started over stdio with isolated state, indexed the checkout, returned a coverage generation for `symbol.ts`, and resolved the expected full symbol from the prefix. The graph preflight receipt is retained beside the fixture. The task checkpoint should use the current generation and a fresh expiry at dispatch. This preflight exercised no Paperclip registration or inference and did not modify an assigned checkout.

The private fixture now has a scoped OpenCode profile with the published Context Mode and RTK adapters staged from `0f438d41`. OpenCode 1.19.5 rendered the profile with `--pure debug config` in an isolated home. The effective config had wildcard deny, an exact allow for the fixture ripgrep command under an otherwise denied Bash rule, and an allow for `ctx_stats`. It referenced exactly the two staged adapters and no provider or MCP declaration. The profile SHA-256 is `a47b8a44b879ea79132a06e50981566839e19dbc2882165505c23892a2db307f`. The selected binary SHA-256 is `7df4e4136301f16589b0f30bf91a61380fca5f8ef22dd36570f5ebe1d4ec802c`. The preflight checked config resolution without running inference or granting the graph tool. Dispatch still needs the task-scoped graph binding, a provider admission and a registered launch check.

A graph checkpoint rehearsal used the published runtime at `dffbd16d`, a synthetic running dispatch and a four-minute repository lease. The first CLI probe inherited the operator home and did not find the fixture project. The retry pinned HOME, XDG paths and the runtime socket directory to the fixture boundary. The durable checkpoint then recorded the fixture checkout and current graph generation. A 20-second query observation window expired, so the same checkpoint was read back and tested with a 65-second local bound. The published query entry point rejected a second checkout at the same commit and resolved the expected full symbol in the admitted checkout. The receipt is retained under the fixture's `checkpoint-preflight-GorDEz` directory. The rehearsal lease expires by design. A live registered run needs a newly prepared checkpoint tied to its actual admission.

A Paperclip registry read found two explicitly disposable LiteLLM DeepSeek V4 Pro workers in active environments. Both are paused, explicitly disable permission skipping, and have zero assigned unfinished issues and zero heartbeats. Their launchers and configured directories exist. One uses a native-write qualification wrapper and the other launches standard OpenCode. The separate idle disposable worker uses direct DeepSeek, has six unfinished issues, and does not match the canary route. None uses the staged canary profile or checkout.

The installed Paperclip adapter exposes a prospective environment test that checks the executable and model, then dispatches a hello inference if both checks pass. It requires the board's agent-creation permission, and testing a saved agent also requires update permission. The wake route separately checks agent wake permission. These are available admission checks for a scoped profile. The registry and installed-source probes performed no test inference, worker update or wake. A canary needs an approved disposable registration or explicit approval to repurpose and resume one of the two paused fixtures.

The installed Paperclip prospective adapter endpoint accepted an unsaved configuration for the staged checkout, OpenCode 1.19.5 binary and isolated home in the active environment shared by the fleet-issue fixture. With no model specified it returned HTTP 200 and passed directory validation, executable resolution and model discovery.

A second prospective test used a separate deny-all profile declaring only the existing approved HTTPS LiteLLM endpoint and `litellm/deepseek-v4-pro`, with the credential referenced by environment alias. It passed model configuration and returned `opencode_hello_probe_unexpected_output`. The installed adapter emits this warning only when the process exits zero without a parsed error and the parsed summary lacks the expected hello token. The response body was reduced to check codes, so the diagnostic detail cannot resolve why the token was absent. This establishes service-side model selection and a completed process, with provider acceptance still unverified. The two tests did not change or wake any registration.

Native SQLite readback explained the first provider probe's warning. The LiteLLM DeepSeek V4 Pro assistant step finished without a parsed error and placed the expected token in a five-byte reasoning part. It emitted no visible assistant text. The adapter consequently had no visible hello receipt to accept.

A prospective follow-up kept the same binary, endpoint and deny-all permissions, used a fresh isolated home, and copied the deployed model's declared capability metadata into the fixture provider config. Paperclip returned HTTP 200 and `opencode_hello_probe_passed`. Independent native SQLite readback verified one visible assistant hello part on `litellm/deepseek-v4-pro`. The profile hash was `6cbdb700120c6c33208ddc79b50ef0307186ca146dc88e5141ca9165b95b03b7`. This qualifies the approved provider through the Paperclip prospective adapter in that environment. Two individual turns with different model metadata and homes cannot isolate the cause of the output difference. Neither test changed a registration or exercised the three context tools.

Paperclip's company policy allowed direct registration, and the authenticated create endpoint returned HTTP 201 for a dedicated disposable OpenCode Context Canary. The new registration points to the synthetic checkout and the verified deny-all provider profile. Independent database readback confirmed LiteLLM DeepSeek V4 Pro, explicit permission skipping disabled, automatic heartbeat disabled, a one-cent monthly agent budget, zero assigned issues and zero heartbeat runs. The private fixture directory retains the registration attempt marker and its verified ID receipt. This establishes a real disposable registration without resuming the two previous fixtures. The registered profile still needs the task-bound graph and restricted tool configuration before the single canary dispatch.

## Registered dispatch

A private launcher verified the fixture revision and clean checkout, used Paperclip's run ID to create the durable dispatch and graph checkpoint, and composed the allowlisted profile. Its config-only preflight resolved exactly the two adapters and the single guarded MCP server, with default deny and only the fixture Bash command, Context Mode statistics and the guarded graph tool allowed. The launcher SHA-256 was `9bf71976c9e270ce8c90139f16a8c0813ab4f1cd8604f2ec51ded30bfd345935`. Paperclip's API and database readback confirmed the synthetic instructions and launcher on the disposable registration. Its approved provider, automatic heartbeat setting, budget and permission-skip setting were unchanged.

One fresh-session wake with the durable idempotency key returned HTTP 202 and run `fd3aa448-4fdb-4756-b34c-7a25301ca0b4`. The launcher wrote a graph binding receipt for that exact run ID and checkpoint. Native SQLite confirmed the canary prompt and a genuine guarded graph tool invocation, recorded as running. Paperclip reached terminal `timed_out` with no numeric exit. Its finalized 790-byte log matched SHA-256 `524e707af7577a335ecd98b9eaf0ec617250ad8c735e9e2eab52a5fd9301fa6b`. Native SQLite still showed the graph call as running after terminal readback and contained no Context Mode or Bash call. The registered launch, scoped binding and graph invocation are verified. Completion of the graph response, the two later tools and successful registered exit remain open. The same wake was observed through terminal status without submitting a replacement.

### Timeout diagnosis

The terminal database readback reported 154.504 seconds of elapsed
wall time and a configured adapter timeout of 120 seconds. The last
recorded output arrived 50.774 seconds after the start. These times
do not isolate the duration of the model-issued graph call.

An independent provider-free rehearsal used a fresh checkpoint and
the registered launcher's generated profile and MCP command.
Checkpoint and effective-config preflight took 19.185 seconds. MCP
initialize took 0.147 seconds, and a guarded fixture query returned
success in 28.568 seconds. The MCP timeout was 65 seconds. This
confirms that the scoped graph bridge can answer outside the registered
turn and measures two costs that share its 120-second outer budget.
A follow-up needs a fresh admission and enough bounded outer time for
profiling, provider steps and all three native tools. The rehearsal
did not wake the worker or modify its permissions.

The timed-out native session recorded a `search_graph` call. The first
standalone rehearsal instead used `get_architecture`. A follow-up
replayed the exact saved native search arguments through a fresh
checkpoint and generated profile. Profile preparation took 17.751
seconds, MCP initialize 0.169 seconds, and the search 29.729 seconds.
The response contained the expected full symbol. This isolates the
registered timeout from a reproducible defect in the search query
itself. Registered transport and the shared outer budget remain
unverified for a complete turn. The replay used no provider call.

Paperclip recorded `SIGKILL` at termination. Its native session supplied the expected graph arguments and recorded the call in progress about 57 seconds after the heartbeat started. Its finalized state contained no graph response.

A second standalone replay corroborated the exact-argument search. Profile preparation took 18.323 seconds, MCP initialization and inventory succeeded, and the direct graph call returned the expected symbol in 31.224 seconds. A native OpenCode loopback control then used a fresh binding, the same tool profile and the same stdin and CLI mode. The first fixture responder incorrectly assumed the first HTTP request was the tool-bearing request. The corrected responder selected the tool only when the request exposed it and handled the auxiliary request independently. Native OpenCode completed one graph call, forwarded the symbol to the loopback provider and exited 0 in 36.394 seconds. This qualifies the bounded graph path without production inference. The Paperclip stall did not reproduce in either valid control. Its cause and the combined registered acceptance remain open. No second registered wake was sent.

## Native plugin inventory

A concurrent retry changed the disposable worker's outer timeout to 240 seconds and submitted run `6d0b46fc-4cf3-41c8-be31-43bdc60bfb1f`. The eligibility check for a separate retry observed the live run and stopped before any mutation or dispatch. The existing run completed with exit 0. Its finalized 1,748-byte log matched SHA-256 `450b2e9ed219d2b88cfbe28c95fb92aa8e66c459e24d1ae3892528c83bb997ab`. The generated profiles had equal provider, permission and plugin declarations. The new binding matched the actual run ID. Native SQLite recorded the fixture prompt and a visible response reporting `ctx_stats` unavailable. There were zero tool calls. The registration was paused at subsequent readback.

OpenCode 1.19.5 documents `--pure` as disabling external plugins. A matched native tool inventory with separate private homes, a version-matched dependency tree and the same scoped plugin profile confirmed zero Context Mode tools with `--pure` and five including `ctx_stats` without it. The test used a loopback listener and no inference. This identifies a profile error independent of the previous graph stall. The registered canary needs to omit `--pure` while retaining the isolated config and home and loading only the scoped plugin declarations. The paused registration has not been changed by this qualification.

## Combined native control with scoped plugins

A separate private launcher revision rejects `--pure` on the scoped run path and stages the verified OpenCode dependency tree in each fresh home. It still requires the expected clean detached checkout and binds a fresh graph checkpoint to the supplied run ID. Its SHA-256 is `6f883d2473d07b14d912d46139517972484e76c440491ed39a126e9da0325d6c`.

OpenCode 1.19.5 then used the revised profile and a disposable loopback provider to execute exactly one guarded graph query, one `ctx_stats` call and the permitted Bash search. All three native tool events completed, the graph returned the full symbol, and the client exited 0 after 35.784 seconds. RTK reduced 26,801 raw bytes to 1,177 presented bytes in 163 ms. A private retained artifact matched the independent ripgrep SHA-256 byte for byte. The receipt remains under `run-135be591-d76b-4ff9-81ad-f5f64a76ed63` in the fixture directory. The test used no Paperclip wake or production inference. At preflight the registered worker remained paused with two terminal runs and still declared `--pure`. The revised launcher is staged separately and has not replaced that registration's command.

A subsequent readback verified that the disposable registration's one-cent calendar-month UTC budget is exhausted. Paperclip has one reported one-cent cost event attributed to run `6d0b46fc-4cf3-41c8-be31-43bdc60bfb1f` and an open budget incident at one cent observed against one cent allowed. The current budget window ends at 2027-01-01 00:00 UTC. The eligibility check stopped before updating, resuming or waking the paused registration. There are still exactly two runs and no assigned issues. The staged plugin-enabled launcher remains ready for a registered attempt after the owner approves a budget change or allowance becomes available in a new window.

## Registered three-tool acceptance

The owner approved a $0.50 ceiling for the disposable worker, a $0.10 per-run acceptance limit and a sub-cent efficiency target. Updating the agent budget field alone left the separate hard-stop policy at $0.01. Paperclip rejected the wake with HTTP 409 and created no run. The scoped budget incident resolution raised the enforced policy to $0.50. The original idempotency key then admitted exactly one plugin-enabled run, `8c41e290-d9a3-4d94-9261-3bcfe9d78b99`. No other budget changed.

The registered run used the verified fresh-home launcher, the scoped profile and its run-bound checkpoint. Paperclip recorded exit 0 after 75.049 seconds. The 35,796-byte finalized log matched SHA-256 `b12a0cc12993344b4eefed890d27ca1786f7dc40e02e18061a02d2a16b75748b`. Native OpenCode recorded exactly one completed guarded graph query, one `ctx_stats` call and one Bash search. The graph output and final visible reply both contained the expected full symbol. RTK presented 1,177 of 26,801 bytes in 149 ms. The retained original matched the independent ripgrep capture byte for byte at SHA-256 `d85da5f90dd5f8c6e9e6eda503b8922324f7327285ff544b7b0355e34c96e690`.

Paperclip's LiteLLM usage receipt reported $0.00 for both cost fields and the cost ledger recorded zero cents. The receipt listed 4,563 input tokens, 7,808 cached input tokens and 816 output tokens. The run meets both cost thresholds on reported data. No independent invoice charge was verified. The local launcher receipt and native session database establish the run binding. Paperclip's runner instance and native session ID columns were empty. The disposable worker was returned to paused through the supported API with automatic heartbeats disabled and its evidence retained. This qualifies one registered route. The production roster and per-worker rollout remain open.

The existing interval-driven RTK collector exported the registered run to Langfuse. A check-only query found exactly one observation, `4510aa138188ad6b`, for trace `4510aa138188ad6b5eb5b76572a79c3c` and issued no duplicate write. An independent Cloud metadata read matched the Paperclip run ID, all seven command counters and all eight native provider usage fields to the digest-verified local projection. The native OpenCode stream separates the adapter's 816 output tokens into 436 output and 380 reasoning tokens. The observation verifies telemetry attribution for the registered canary. It does not provide an independent monetary charge.

### Paperclip budget and cost readback

The canary remains paused. A read-only query of the live Paperclip
database found one cost event for run
`8c41e290-d9a3-4d94-9261-3bcfe9d78b99`. It is marked reported and
records zero whole cents, 4,563 input tokens and 816 output tokens.
The active agent policy is a 50-cent monthly UTC billed-spend hard
stop. The installed budget service checks the observed balance before
starting another run. That check cannot establish a per-run ceiling.

The 10-cent acceptance target and under-one-cent ideal remain distinct
from the monthly policy. A whole-cent Paperclip event cannot independently
establish sub-cent billed spend. No new provider call was made.

### Independent gateway spend reconciliation

A read-only LiteLLM ledger query returned three successful
DeepSeek V4 Pro rows inside the Paperclip heartbeat window. Two
uniquely matched the run's two native OpenCode assistant messages by
prompt tokens including cache reads and completion tokens including
reasoning. Both gateway requests ended before their matching native
message completed.

| Gateway prompt tokens | Gateway completion tokens | Recorded USD |
| ---: | ---: | ---: |
| 5,715 | 281 | 0.001234380 |
| 6,656 | 535 | 0.000604604 |
| | Total | 0.001838984 |

The third row had a different token signature. Even the total of all
three same-model rows in the window was below one cent
($0.002523640). The ledger did not return a row with the Paperclip UUID
in the queried correlation fields. The two-row amount is therefore a
usage-and-time reconciliation of gateway-recorded spend, separate from
an invoice or an exact run-ID join. No provider request was made.

### Attribution gap in the retained profile

The retained effective profile for the accepted run declared two plugins:
RTK and Context Mode. It did not load the existing
`paperclip-opencode-spend.mjs` hook. The native message and step-finish
records expose token counters and timestamps but no gateway request ID.
That explains why the preceding reconciliation uses timing and usage.

The existing hook contract test passed on the current source. It covers
the run UUID in the LiteLLM request header and preservation of existing
metadata. To verify a direct run-ID join, the next approved disposable
profile needs to add that hook while preserving the two existing
plugins and then confirm persisted gateway metadata. The historical
profile and paused registration were left intact.

### Spend-attributed launcher staged

A separate private Ubuntu candidate
`launch-paperclip-canary-spend.mjs` preserves the accepted disposable
launcher and adds the pinned spend hook. The earlier launcher's
environment allowlist omitted `PAPERCLIP_RUN_ID` from the OpenCode
child, so the candidate explicitly forwards the already-validated run
ID. The candidate SHA-256 is
`a87aa97613b18f5f93d125bee42c779d75783e64072bc7c84a291ead0c14a13f`.
The spend hook SHA-256 is
`dfb08dd2edb3e09a98a5edaafbd3de1d0a3eab43ea9400ee0f3aba04b54746c3`.

The provider-free native effective-config check passed on detached
fixture `5bd05ab5915eec97cdeafb0ee82824a3ba6b0684`. It verified the
three plugin entries including the spend hook, the exact scoped
permissions and the single checkpoint-bound graph server. The paused
registration still points to its prior launcher. Native request
attribution and gateway persistence remain to be observed.

A native OpenCode 1.19.5 wire check loaded the pinned spend hook in
a disposable deny-all profile with the staged dependency tree and a
loopback LiteLLM-compatible endpoint. The CLI completed successfully
and the listener captured two requests. Each carried the exact
synthetic Paperclip run UUID and the original fixture metadata in the
canonical header. An initial attempt with a fresh unseeded profile
timed out. The successful control used the same preseeded dependencies
as the registered canary candidate. The probe made no production
provider call and did not exercise gateway ledger persistence.

### Installed gateway retention path

The installed LiteLLM 1.106.6 proxy source reads the lowercase spend
header and places its parsed object under `spend_logs_metadata`.
The spend writer applies the configured
`general_settings.spend_logs_metadata_fields` retention policy before
writing. The nested UUID query is therefore the appropriate direct
ledger check, provided the active retention policy keeps the metadata
object. A provider-free attempt to exercise the installed parser and
mounted configuration could not connect on either retry because the
SSH WebSocket handshake failed. Active retention and a persisted UUID
remain unverified.

The Coolify SSH path recovered. The mounted LiteLLM configuration
excludes only `proxy_server_request` from spend metadata. The
`LiteLLM_Config` database table contained no `general_settings`
override. These readbacks support retention of the
`spend_logs_metadata` object. A separate imported Python probe stalled
and was interrupted. The readbacks establish the configured retention
path, while a real attributed row still requires a registered request.

### Historical exact-ID ledger control

The earlier [spend-hook qualification](https://github.com/heymegabyte/agent-skills/pull/23)
identifies Paperclip run `c3031205-b0aa-4f3a-b1a5-3bedb20a0d5d`.
Running the documented read-only query against the live LiteLLM
ledger returned two rows matched by that exact UUID in
`metadata.spend_logs_metadata`. They totaled $0.000555716,
6,287 prompt tokens and 127 completion tokens. This independently
verifies persistence of an actual registered run ID and the current
query against retained gateway records. The historical run used
OpenCode 1.18.35. The newer combined three-tool canary used 1.19.5 and
still has only the usage-and-time spend match. No new inference ran.

### Retained evidence after registry history changed

A later read-only Ubuntu database check still found the disposable
registration paused with its active 50-cent hard stop. It now had zero
heartbeat rows, and the accepted run's cost event was absent. The
earlier ledger readback remains historical evidence. The latest query
did not establish why the rows disappeared. The retained run log
independently matched the published 35,796-byte size and SHA-256
`b12a0cc12993344b4eefed890d27ca1786f7dc40e02e18061a02d2a16b75748b`.
The private native run directory also remained present.
