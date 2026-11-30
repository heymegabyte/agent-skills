# Qualify Antigravity post-execution RTK interception

The registered Ubuntu Gemini entry point runs Antigravity 1.5.20. RTK OSS 1.2.1 generates an Antigravity plugin that places a `run_command` rewrite in `PreToolUse`, before native authorization. The approved `gemini-4-carbon-high` model is absent from the installed catalog.

A disposable RTK-generated plugin passed the installed strict validator with `PreToolUse`. Changing the event to `PostToolUse` with a harmless command also passed. A fabricated event name returned exit 1 and a warning. This verifies event recognition only. It leaves invocation, payload completeness, tool-result replacement, and permission parity open.

The installed CLI exposes plugin validation and model-driven turns, with no documented local tool or hook replay command. Google’s hook contract documents a tool call, step index, and optional error for `PostToolUse`. The hook has no completed tool payload and its response is an empty object. The documented event therefore cannot deliver RTK replacement output. Model restoration alone would not remove this boundary. [Google Antigravity hook contract](https://antigravity.google/docs/hooks) · [Google Antigravity plugin contract](https://antigravity.google/docs/build-plugins/)

The RTK integration owner can reopen automatic qualification when a supported completed-output boundary exists. Preserve the original-command authorization requirement and the approved model route.

- In a disposable Antigravity profile, verify one native allow, ask, and deny against the original command.
- Verify that a completed event carries authoritative exit status, untouched payload bytes, and any native truncation or diagnostic information needed for safe presentation.
- Verify actual model-visible replacement, exact-output exemptions, byte-for-byte recovery, and one interception owner.
- Promote only after the live acceptance checks pass. Preserve the current model route, credentials, permissions, and settings throughout qualification.

The coverage doctor now reports Antigravity 1.5.20's unsupported automatic boundary separately from the model catalog state. The regression verifies that both a listed and missing model produce the same boundary result, and an unfamiliar release stays unqualified. A read-only Ubuntu check against the registered Gemini launcher reported Antigravity 1.5.20, the approved Carbon model missing, and the automatic boundary unsupported. The OSS installation check passed.

A fresh coverage check on the owner Mac and Ubuntu found Antigravity 1.5.20 and an archive-verified RTK OSS binary on both hosts. Both model catalogs still omitted the configured `gemini-4-carbon-high`, and the doctor classified the automatic boundary as unsupported. A bounded audit of Google's documented global rule locations found exactly one managed policy block on each host in `~/.gemini/GEMINI.md`, with the expected digest prefix `22d664a46403`. This establishes the installed rules-only projection on both hosts. It does not establish rules loaded in a model turn or a command result filtered by Gemini. No alternate model or hook was enabled. [Google Antigravity global rule locations](https://antigravity.google/docs/rules/#global-rules)

The doctor now retains a successfully detected Antigravity version and its boundary status when the subsequent catalog query times out. The regression confirms that an unavailable catalog is distinct from a missing model and still reports the known unsupported 1.5.20 boundary. The live Mac probe continued to report the actual model-missing state with exit 1. No provider selection or native profile configuration changed.
