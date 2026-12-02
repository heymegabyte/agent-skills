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

Separate from Antigravity's plugin API, the upstream Gemini CLI initializer has an instruction-preservation defect on both verified OSS 1.2.1 and 1.3.0. In disposable homes under umask 022, `rtk init --global --gemini` replaced an existing private `~/.gemini/GEMINI.md` with its 453-byte generated file, even when stdin declined consent to patch settings. In that branch the settings bytes remained unchanged, while the hook script and checksum were written. An affirmative control retained the unrelated settings entry and mode 0600 and registered `BeforeTool`, but likewise erased the fixture instruction. All invocations exited 0. This is a blocking compatibility issue for direct initialization of existing profiles, including the managed rule on the owner Mac and Ubuntu. Any future qualified integration must preserve both file ownership and unrelated instructions before enabling a native hook. The live profile files and settings were untouched.

## Live Antigravity 1.5.22 observation

A disposable Mac workspace registered a read-only `PostToolUse` observer
through `.agents/hooks.json`. On Hydrogen High, a literal sandboxed
`printf` call authorized by an invocation-only rule completed at exit zero.
The observer ran once. Its envelope included `result`, which carried
the synthetic terminal marker. A repeat confirmed that `result` is a
string. This field is absent from the published input schema.

The repeat returned a synthetic replacement string under the output
key `result`. The native completed terminal event still contained the
original marker. Both model turns timed out after the tool completed, so
neither provides a verified model-facing replacement result. Google's
documented hook response remains an empty object. This release has a
verified observation path and no qualified output replacement path.
The workspace hooks and their outputs were disposable, and no global
permission or hook changes were made.

[Google Antigravity hooks](https://antigravity.google/docs/hooks#posttooluse)

Ubuntu Antigravity 1.5.22 completed a separate fixture run using an
invocation-only allow for one literal `cat` command. The marker was in
the file only. The callback received the original marker and returned a
distinct synthetic value under `result`. The completed native event and
the final Hydrogen High response both contained the original marker.
The distinct value appeared in neither. The doctor now classifies the
automatic boundary as unsupported for 1.5.22 independently of catalog
availability. Other unverified releases retain the unqualified state.
