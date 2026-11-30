# Qualify Claude Code persisted Bash output for RTK

## Problem and evidence

A live Ubuntu Claude DeepSeek canary at OpenClaw bundle `73d7e1b2` issued the literal eligible command `rg -nH -- NEEDLE fixture.txt`. The Claude Code transcript recorded a 35.3 KB result as a native persisted-output message with a 2 KB preview and a tool-results file. That command was absent from the RTK hook receipt. The model found the fixture answer through additional Bash commands. The six received Bash payloads yielded zero eligible commands, so receipt totals alone understated adoption opportunities.

## Scope and priority

High priority for the Claude coverage denominator. Determine which installed Claude Code versions expose a safe, supported observation point for persisted Bash results. First qualify read-only observation and native recovery. Only introduce presentation changes if the installed harness demonstrably supports them with exact output and original permissions preserved. Keep one owner for this change through fixture and live verification.

## Dependencies and acceptance

- Use the existing Claude hook, runtime doctor, and receipt schema ownership in the RTK native shell interception change.
- Establish native persistence boundaries from live before/after fixtures of the same command. Record whether the hook receives no event, a different response schema, or only a wrapper.
- Keep native persisted output recoverable without rerunning commands. If referencing artifacts, prove session ownership and bounds and prevent arbitrary path access or raw paths in exported telemetry.
- Report confirmed eligible persisted commands and presentation coverage distinctly when authoritative events permit. Identify versions and routes that lack an authoritative event.
- Verify exact output, exit status, permission parity, missing or expired artifact behavior, privacy, and exactly-once execution. Validate one live eligible persisted result and one exact-output exemption before promotion.
