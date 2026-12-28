## Why

Host setup replaces workspace guidance, replaces user model options and rewrites the original gateway backup on every run. An invalid file late in setup can leave account settings partly changed. The generated OpenCode defaults also conflict with fleet routing.

## What Changes

- Validate managed JSON inputs before applying configuration and replace changed files privately.
- Retain existing guidance, credentials, nested overrides, plugin order and the first gateway backup.
- Configure new OpenCode profiles for LiteLLM and retain explicit direct DeepSeek fallback. Respect owner JSONC.
- Exercise bootstrap twice in disposable homes and verify failure isolation.

## Impact

High priority for host bootstrap. Depends on Python standard library and existing fleet manifests. No live host migration or service restart is part of this change.
