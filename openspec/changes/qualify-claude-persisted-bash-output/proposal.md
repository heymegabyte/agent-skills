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

The committed hook at `dca9ee62` passed both live checks on Ubuntu Claude Code 2.1.292 using the existing Claude DeepSeek route and literal per-command permissions. The model issued the one requested ripgrep command. Claude received an RTK preview without the hidden token or native persisted wrapper. The hook recorded 40,754 source bytes and 1,829 replacement bytes. The RTK artifact matched independent raw stdout byte for byte. A second run issued one `cat exact.json` command for a multiline JSON fixture. Claude kept its native persisted-output message and the original 46,933-byte file matched the fixture byte for byte. RTK emitted no replacement or recovery artifact for that run.

Two earlier exact-output fixtures were excluded from this proof. The single long JSON line was shortened by Claude before persistence. The `rg --json` fixture kept its native preview, but its independently generated stats did not compare byte for byte. Hosted control-plane and publishing runs `46406450986` and `46406451001` passed.

OpenClaw package 1.0.6 at `9b2f1ade4e219d5400e210214eb3c4f1f77d8aa3` was staged on Ubuntu. All fourteen files matched Git and Node syntax validation passed. Production still uses 1.0.5. Production promotion, owner Mac qualification, and separate reporting for native persisted outputs where RTK emits no replacement remain open.

The first production activation gate found two active root requests and exited before writing configuration. A subsequent idle attempt backed up the active configuration to `gateway-rollback-vj9gkcwv`, selected 1.0.6, and restarted. Its bounded readiness check expired and restored the prior 1.0.5 configuration. The restored gateway returned healthy with 35 agents and zero degraded plugins after startup. No 1.0.6 production filtering claim follows from that attempt. Hosted control-plane and publishing runs for the staged package, `46406703948` and `46406703726`, passed.

The owner Mac Claude Code 2.1.197 emitted both persistence fields on one literal search. The 45,432-byte artifact matched its hook prefix and session location. Its native file was mode 0644 under a private projects directory and had two hard links. The committed reader rejected that artifact and Claude preserved its native result. A disposable experiment permitting group-readable mode behind a private directory still rejected the hard link, so that change was discarded. Mac promotion remains open pending a defensible way to establish custody of both links or an alternate supported observation point.

Gateway logs showed the first 1.0.6 attempt opened its HTTP listener as rollback was starting. A fresh idle activation allowed a longer readiness window and returned healthy in 50 seconds after systemd started the service, with the same 35 agent IDs. Production now selects `9b2f1ade4e219d5400e210214eb3c4f1f77d8aa3`. The previous configuration is preserved in `gateway-rollback-drwnxkko`.

The production a11y run `rtk-106-production-j6jt3c5w` matched the selected backend digest and returned the hidden answer on Claude DeepSeek. Of the 40,761 bytes of original persisted ripgrep stdout, RTK presented 1,700 bytes and retained byte-exact recovery. Both production plugin captures matched 1.0.6. Langfuse delivery returned HTTP 503. The owner Mac hard-link case and native-only reporting remain open.

Claude receipts now count native persisted payloads and RTK-filtered persisted payloads separately. Native-only events contribute to observed Bash payloads. They do not contribute bytes or confirmed eligibility when RTK cannot establish those values. The run summary and OpenClaw trace exporter carry the separate counts. The persisted-result regression covers both dispositions and checks that the native file path stays out of the receipt.

A live Ubuntu Claude DeepSeek session using `f834bbaf` issued one literal ripgrep command and one literal multiline JSON read. Both commands produced persisted results. Claude received its native persisted preview for the JSON and an RTK preview for ripgrep. The sanitized receipt reported two completed Bash payloads, one native persisted payload, one filtered persisted payload, and one confirmed eligible command. Its 40,722 observed source bytes and 1,839 presented bytes covered only the filtered result. The private fixture path was absent from the receipt. Hosted control-plane run `46408368832` passed.

OpenClaw package 1.0.7 at `367929d193fe3e24d8663fbb5e36eca4f2d21beb` is staged on Ubuntu. All fourteen files matched Git and the backend passed Node syntax validation. The production gateway still uses 1.0.6.

Ubuntu production now selects OpenClaw 1.0.7 at `367929d193fe3e24d8663fbb5e36eca4f2d21beb`. A transient status RPC failure stopped the first preflight before any writes. The next attempt obtained an idle status with no write custody and verified a healthy gateway with the same 35 agent IDs after 112 seconds. Both runtime captures matched the bundle. The previous configuration is preserved in `gateway-rollback-5jmi5944`. Hosted control-plane and publishing runs `46408455668` and `46408455659` passed.

Production run `rtk-107-production-ac87e62k` used Claude DeepSeek and matched the published backend digest. Its compute record reported two Bash payloads, one native persisted payload, one persisted filtered payload, and one confirmed eligible command. The filtered result contributed 40,722 source bytes and 1,700 presented bytes. The native result was excluded from the byte totals. Remote Langfuse delivery still returned HTTP 503.
