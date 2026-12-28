# Clarify skill discovery

## Why

The description audit identified 27 findings across 26 source files. Several summaries describe provenance or changing inventory counts before explaining when a user needs the skill. The OpenAPI generator recreates provider boilerplate and splits titles at commas.

## What Changes

- Lead descriptions with user tasks and retain boundaries between closely related skills.
- Keep generated API metadata within the portable limit and preserve individual trigger phrases.
- Refresh both Codex projections and verify routing against the existing operations cases.

## Impact

Only description fields change in existing skills. No new permissions, model access or provider operations are introduced. The Python router indexes root skills and rules. Portable client discovery also uses skill metadata directly.
