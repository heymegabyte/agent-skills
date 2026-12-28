## Why

Both standalone Semgrep configurations fail to load in 1.165.0. The package installer copies one of them into pre-push checks. Several rules also flag valid code or give incorrect remediation.

## What Changes

- Specify languages and repair patterns, scopes and messages.
- Test every shipped rule against positive and negative controls using local configuration only.

## Impact

High priority for lint-stack consumers. Keep rule identifiers and installer ownership behavior stable. Preserve the existing optional engine policy.
