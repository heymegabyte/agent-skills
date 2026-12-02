# Deliver OMEN graph worker RTK telemetry to Langfuse Cloud

## Problem

The persistent OMEN OpenCode graph gateway is active. Its scheduler canary
`4f3e6640-7ba7-41d5-b3f0-732bc1840499` exited zero on LiteLLM DeepSeek V4
Pro. The retained worker compute record reports 12 Bash events, five confirmed
eligible commands, zero missing receipts, and zero native truncations. RTK
1.2.1 reduced 93,754 observed bytes to 5,274 in 437 ms of presentation time.
The provider returned usage on all 13 observed steps, including 91,392
cache-read tokens. This is aggregate usage for a single run.

The matching delivery receipt for trace `dc8059fcbf18c0dbaa600a21acdbea4d`
records local storage, no delivery attempt, and no HTTP status. The active
gateway process exposes no Langfuse environment variable names. The scheduled
canary supplies native coverage for this dedicated profile and leaves Cloud
delivery unverified.

## Scope and acceptance

Priority is high because scheduled worker coverage must be observable in the
existing US Langfuse Cloud project. The gateway change owner must identify the
approved project-bound credential source and reuse the existing sanitized
telemetry adapter. This depends on the dedicated OMEN service and the shared
Langfuse credential and spool contracts. Preserve the service isolation,
LiteLLM route, and task permissions.

- Compare the approved OMEN service credential and egress paths with the
  existing Cloud-integrated fleet gateway without exposing credential values.
- Qualify only the allowlisted counters and provenance for delivery. Verify
  that commands, raw output, workspace paths, and credentials stay private.
- Run one admitted scheduler canary, match its retained receipt to a US Cloud
  observation, and demonstrate rollback for the dedicated service.
