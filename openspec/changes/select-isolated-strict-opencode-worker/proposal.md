## Why

The strict OpenCode launcher and isolated LiteLLM relay have passed separate canaries. The gateway graph harness still selects Codex only. Host configuration needs to bind one model, isolated profile and credential source to the admitted worker.

## What Changes

- Select strict OpenCode explicitly from private, host-owned gateway configuration.
- Require a staged executable, provider profile, RTK and Context Mode in the disposable worker home.
- Deliver a scoped credential through a private temporary file and clean it with the worker home.
- Preserve Codex as the default and keep the existing checkpoint, namespace, deadline and publication boundaries.

## Impact

Required for live scheduled OpenCode rollout. Depends on the strict graph socket and scoped provider relay changes. Production profile staging and authenticated gateway verification follow worker qualification.
