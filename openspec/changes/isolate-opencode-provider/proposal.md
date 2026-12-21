# Isolate OpenCode provider selection

## Why

- The wrapper inherits unrelated keys, treats failed broker output as a credential and silently selects the gateway after config discovery errors.
- Local policy expects native direct DeepSeek authentication and names two missing helper scripts. Route diagnostics should never require a secret.

## What Changes

- Remove unrelated provider keys before probes, hooks and final execution. Prefer a private native direct entry, then the selected environment key and broker.
- Validate model selection and broker status before launch. Keep prompt arguments, caller configuration and child exit status intact.
- Use isolated Python imports for config and presentation helpers. Preserve existing plugins when composing overlays.

## Impact

- A direct command needs an explicit supported model or a resolvable supported default. An invalid configuration no longer implies the gateway.
- Use synthetic accounts and fake binaries for verification. No changes to stored credentials or installed clients.
