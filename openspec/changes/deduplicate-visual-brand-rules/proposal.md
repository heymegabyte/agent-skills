# Deduplicate visual brand rules

## Why

The instruction audit found the same transparent-logo and heavy-navigation rules in `rules/dogfood-theme-tools-main-and-logo-registry.md` and `rules/gorgeous-by-default.md`. The overlap is confirmed by comparing both rule sections. Two copies increase instruction size and allow selector or CSS definitions to drift.

## What Changes

Keep the complete rules and selector examples in the dogfood logo registry. Reduce the gorgeous-by-default checklist to both requirements and an explicit reference to their canonical details. Preserve the visual behavior, asset registry, and project-specific overrides.

## Priority and dependencies

Medium priority for instruction upkeep. Depends on the canonical dogfood rule remaining available to the skill router.

## Acceptance

Both checklist requirements remain discoverable. The linked canonical rule still defines navigation weight, covered menu surfaces, and transparent-logo styling. The changed checklist is shorter and the existing policy and routing tests pass.
