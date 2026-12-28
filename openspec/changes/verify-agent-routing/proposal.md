# Verify routing inputs before comparing tiers

## Why

The routing gate skipped Bash 3, read model examples from Markdown bodies and silently dropped unrecognized models. Missing inventories and missing rule sections could pass together. This can leave a clean release report with unaudited agents.

## What Changes

- Reuse the fallback gate's Python and PyYAML profile reader for every alias and canonical agent.
- Require one active rule section with three unique claim lists and report invalid input alongside existing drift records.
- Verify both report formats against synthetic fixtures and the checkout.

## Impact

High priority for the local lint gate. Scope is limited to the checker and regression tests. No provider, quota or active routing settings change.

The extracted npm tarball previously reported six missing aliases. Validate their documented mappings against package exclusions before comparing canonical profiles in an npm layout. Retain physical link checks for source inventories.
