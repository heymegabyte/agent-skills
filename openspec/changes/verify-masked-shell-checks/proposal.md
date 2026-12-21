## Why

The masked check rule reads complete lines. A later command or a comment can carry the fallback while the actual check has no fallback. A check on a continued line can also be missed.

## What Changes

- Match the package command and its fallback as a Bash expression.
- Add shell syntax and command boundary fixtures.

## Capabilities

### New Capabilities

- `verify-masked-shell-checks` covers direct check failure suppression.

## Impact

The advisory remains a warning. No shell command is executed by the fixtures.
