## Decisions

Emit only workflow_dispatch in each caller. Preserve the runtime and objective inputs, caller identity and shared 40-character revision. The shared workflow remains callable via workflow_call. Check both parsed trigger maps in isolated fixtures including a previously scheduled caller. Apply the same generation path for new and stale callers.

## Risks and verification

The dispatch API can still be invoked programmatically. A YAML trigger cannot establish authorization. Prohibit recurring dispatch in fleet guidance and require explicit scope for one-off AI fan-out. Use synthetic repositories and a stub fleet manifest in tests so the operator checkout and GitHub are never contacted. Revert to a reviewed manual caller if a later revision fails.
