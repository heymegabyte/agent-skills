# Qualify Mac OpenCode with its approved broker binding

Earlier Mac OpenCode canaries returned HTTP 401 or an opaque authentication error. The current LiteLLM profile has no explicit API-key binding. An isolated copy with the existing broker passed a tool-free DeepSeek Flash request when OpenCode resolved its API key from the environment. The endpoint and model were copied from the installed profile.

The current integration owner verifies filtering, exact output, and recovery with the existing hook and a temporary binding. Reuse the broker and the previously approved route. A persistent rollout requires an authorized launch path that supplies the broker credential to the child without storing its value in configuration.

Acceptance requires one real model-issued eligible Bash result, independent byte recovery, and an exact-output control. Record the default-profile readiness separately.

Two live Mac turns on the process-bound Flash route returned the correct final match with the RTK hook active. Git porcelain stayed byte-exact in the first turn. The recovered ripgrep result included all 250 independent stdout lines and a separate 200-byte prefix with error and directory indicators. Compression had removed that prefix from the normal preview. Preserve the full combined output when a qualified indexed ripgrep command returns lines outside the match format. Validate both ordinary matching output and a mixed successful-exit diagnostic fixture.

The revised adapter passed all 31 RTK contract checks and the OpenCode callback test, including indexed output and successful output with a prefixed shell diagnostic. A live repeat on the same Mac Flash route emitted a 202-byte diagnostic prefix with error, directory, and missing-file indicators. The hook classified the full 14,683-byte result as raw, preserved the prefix and all independent ripgrep stdout bytes, and created no recovery entry. The model returned the correct final token. Provider credentials stayed process-local. The Mac default profile and immutable gateway bundles still need separate rollout.
