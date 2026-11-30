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

## Live hook qualification

Ubuntu Claude Code 2.1.292 on the existing Claude DeepSeek route delivered a successful Bash `PostToolUse` event for the persisted result. Its structured response included a 30,000-byte stdout prefix, empty stderr, normal status flags, `persistedOutputPath`, and integer `persistedOutputSize`. The model independently received the native persisted-output message. The current RTK hook's strict key allowlist drops this response, which explains the absent observation. One instrumentation prompt produced a nonliteral command, so that run establishes the response shape without proving exact command classification.

A second disposable stock-hook canary replaced the model-facing result with a 36-byte marker by returning a normal Bash output object without the persistence fields. The model received the marker and no native preview. Claude had already written the native 40,722-byte artifact, which remained available and matched an independent ripgrep execution byte for byte, including its final newline. Unlike the ordinary hook stdout string, the native file therefore preserved the original terminal newline for this fixture. No installed hook or gateway settings changed. The supported replacement mechanism is documented in the [Claude Code hooks reference](https://code.claude.com/docs/en/hooks#posttooluse-decision-control).

This makes the existing post-execution hook a viable integration point. Production support still requires a tested session-bound read of the original artifact, preservation of recovery links when emitting a replacement, and live proof of both eligible filtering and exact-output pass-through. The owner Mac version observed during this audit was 2.1.197 and its persisted-result behavior remains unqualified.

The hook now verifies the configured projects root, transcript session, native result location, private file ownership, reported size, and captured stdout prefix before reading a persisted artifact. It opens each path component without following symlinks and uses the existing 512 KiB ceiling. Only qualified literal commands can enter this path. Exact output and verification failures retain Claude's native result. A replacement requires a complete RTK recovery artifact and a preview shorter than Claude's native preview. The additional preview limit preserves the final ripgrep match and recovery locator.

The 15-test fleet suite passed on the first implementation and the targeted persisted-result regression passed after tightening directory checks and adding preview budgeting. A replay with real RTK OSS 1.2.1 preserved all 40,722 original bytes and emitted a 1,697-byte replacement. An earlier live attempt confirmed the real hook could read and retain the artifact but preserved the native preview because its first filtered candidate was too long. Live verification of the budgeted replacement and a persisted exact-output exemption remains open.
