# Qualify OpenCode persisted Bash output for RTK

## Problem and evidence

Production OpenCode run `rtk-manual-ARDRFC` issued an eligible-shaped literal search. The tool event marked it truncated, and the adapter preserved the 51,259-byte presentation as raw. The event also identified a mode-0600 regular file under OpenCode's native tool-output directory. Its 59,172 bytes matched the deterministic original search output byte for byte.

## Scope and acceptance

High priority for large Bash output on OpenCode. Establish whether the installed callback can read the native artifact before presentation and verify its run ownership, location, size, and relationship to the event. Qualify only commands already supported by the adapter. Preserve native output for failed commands, exact-output consumers, missing or invalid artifacts, and unknown harness versions. Require byte-exact recovery from a live large-output canary, scope and symlink rejection tests, and evidence that the original command ran only once.

## Dependencies

Confirm the exact OpenCode callback and persistence contract on the installed versions. Reuse the existing private RTK recovery store and receipt schema where they preserve provenance. Keep the active fallback to raw output until the artifact boundary is verified.

Tagged OpenCode 1.18.35 source shows that the shell streams combined process output to its native store when the byte threshold is exceeded. It closes the sink before returning and attaches `exit`, `truncated`, and `outputPath` to the result sent to `tool.execute.after`. The hook input separately carries the session and tool call IDs. Native artifact filenames are generated Tool IDs in a shared data directory. They do not encode the session or call ID, so a valid-looking path alone does not tie a file to the current tool call. A live qualification must establish a trusted association and verify the preview against the artifact. [Shell implementation](https://github.com/anomalyco/opencode/blob/v1.18.35/packages/opencode/src/tool/shell.ts) · [Tool dispatch](https://github.com/anomalyco/opencode/blob/v1.18.35/packages/opencode/src/session/tools.ts) · [Native persistence](https://github.com/anomalyco/opencode/blob/v1.18.35/packages/opencode/src/tool/truncate.ts)

The real `rtk-manual-ARDRFC` result began with OpenCode's native truncation header naming the same path as `metadata.outputPath`. Removing that header left a 51,121-byte preview that matched the exact suffix of the persisted file. The separate `metadata.output` preview did not match the file suffix and should not be used for this association. This verifies a content check for the observed shell result shape. The check corroborates the event pointer but does not establish ownership if a stale artifact happens to share the same suffix. A qualified implementation still needs per-invocation custody and a raw fallback for ambiguous or mismatched files.

A disposable `XDG_DATA_HOME` changed Ubuntu OpenCode 1.18.35's data directory while preserving its resolved configuration and state directories in the `debug paths` probe. Tagged source shows both native Bash artifacts and the native `auth.json` derive from the data directory. A Legion DeepSeek Pro canary with an empty isolated data home returned HTTP 401 before Bash, while the same host previously ran that route with its normal profile. Isolation therefore needs a separately qualified provider-scoped launch path. No native authentication file was copied or changed. [Global paths](https://github.com/anomalyco/opencode/blob/v1.18.35/packages/core/src/global.ts) · [Native authentication](https://github.com/anomalyco/opencode/blob/v1.18.35/packages/opencode/src/auth/index.ts)
