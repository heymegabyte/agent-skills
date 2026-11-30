# Qualify explicit OpenClaw OpenCode routing for RTK

## Problem and evidence

Production run `rtk-route-45e8e69dde2e` accepted an explicit OpenCode override, then selected Claude DeepSeek. The JavaScript backend removes OpenCode from the candidate sequence when a system prompt file is present. In the branch that builds an OpenCode command, the balanced policy also skips LiteLLM credential resolution for the explicit `opencode` alias. The Python routing fixtures exercise a different implementation and cannot establish JavaScript parity.

## Scope and acceptance

This is a high priority coverage gap for explicitly selected OpenCode gateway runs. Qualify a route that honors the explicit selection with its existing scoped LiteLLM credential and carries the system prompt through the standard prompt transport. Preserve routing for scheduled requests that select other models and preserve the configured fallback order after the explicit attempt. Verify the JavaScript entry point with an isolated launcher fixture covering system prompt transport, an absent credential, and one completed RTK receipt. Then verify a bounded gateway run with a unique run ID, actual OpenCode runtime, correct model, exact original command, and matching receipt counters. A provider fallback must remain visible in the receipt.

## Dependencies

The production gateway has an initial LiteLLM environment variable. Child credential propagation and provider validity remain unverified. Production activation needs the existing guarded runtime bundle procedure and rollback checks.

The JavaScript and TypeScript sources now put explicit OpenCode first before the existing fallback order and resolve its LiteLLM credential in balanced mode. The existing circuit-breaker and attempt cap still apply. The JavaScript process fixture verifies that OpenCode receives the configured Pro model and the system prompt through stdin, and that the compute record names OpenCode as the actual runtime. The change has not been activated on the gateway.

Ubuntu now holds the fourteen-file candidate at `b5b046f67e6dc459118abd519668bf36fc0a7b13`. Every staged file matched the Git archive by SHA-256 and the staged backend passed Node syntax validation. Hosted control-plane run `46428714389` passed both jobs. This staging step did not select the candidate in the running gateway. It still uses the 1.0.8 package version, so assign a distinct version before activation to avoid ambiguity between plugin captures.

Ubuntu production now selects OpenClaw fleet bundle 1.0.9 at `06aba539b3228a163f5d097e9cbc588c077218c6`. Hosted control-plane run `46429000046` passed. The restart gate confirmed zero active work and empty write custody. The gateway returned healthy with the same 35 agent IDs, the new runtime root, and no degraded plugins. The two prior configuration files are retained in `gateway-rollback-xe_1zppn`.

Live run `rtk-109-a331e43eb450` used OpenCode as both requested and actual runtime. Its compute backend digest matched the staged 1.0.9 file, and its receipt reported RTK OSS 1.2.1 and the pinned policy digest. The OpenCode command reached its deadline with backend exit 124, zero Bash events, and zero eligible commands. The child initialized an RTK recovery store, but the run did not verify model-issued filtering. The original gateway selection defect is resolved for this request path. Provider startup and eligible-output coverage remain open.

Production run `rtk-109-long-f2bca536f1` completed with a 120-second fleet deadline. OpenCode was both the requested and actual runtime, and the backend exited 0 after 30.619 seconds. The private event record contained exactly one Bash call, `rg -nH -- NEEDLE fixture.txt`, with exit 0 and a filtered classification. The compute record reported 35,232 raw bytes, 1,171 presented bytes, and zero missing receipts. The retained original matched independently regenerated ripgrep output byte for byte. Backend digest, pinned RTK OSS 1.2.1, and policy digest matched the activated bundle. This qualifies the explicit production gateway OpenCode path for the canary command.

Production run `rtk-109-json-253d51e965` completed through OpenCode with two successful Bash calls and zero missing receipts. RTK filtered the human-facing ripgrep result and classified the JSON result as exact, with 834 raw and presented bytes. The JSON output contained four parseable records matching an independent ripgrep invocation after omitting per-run elapsed-time fields. Independent raw JSON bytes differed because those timing fields are nondeterministic. The two calls reported one confirmed eligible command and 36,066 raw versus 2,005 presented bytes in aggregate.

A read-only Ubuntu replay used the current fleet reporter to collect the retained `rtk-109-json-253d51e965` receipt. The collector emitted one sanitized canonical receipt with two Bash events, zero missing receipts, one filtered and one exact classification, 36,066 raw and 2,005 presented bytes, provider usage counters, and the pinned RTK and policy provenance. This verifies compatibility with the fleet receipt collector using real gateway output. It does not verify a scheduled caller or GitHub artifact upload.

The fleet wrapper now accepts `opencode` as an explicit runtime through the reusable workflow's existing runtime input and the CLI. Current caller defaults remain unchanged. The fleet integration fixture verifies the explicit route recorded in the resulting run report and retains its Git publication and owner-worktree assertions.
