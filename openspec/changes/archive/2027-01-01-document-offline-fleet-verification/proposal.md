# Verify the packaged fleet without credentials

## Why

The operating guide tells a maintainer to use `--check-config` and infer OpenClaw readiness. Running that command failed because the fleet planner replaced administrative synchronization. A packaged agent count also differs from the number of installed Paperclip identities.

## What Changes

- Replace the stale instructions with the offline summary and a link to startup and placement checks.
- Exercise the documented command with no owner, credentials or live target and bind the text to the tested operation.

## Impact

This corrects the operator guide and guards the existing CLI. It changes no agent assignment, provider credential, startup default or release authority.
