# Verify disabled Actions before reporting repository creation

**Architect:** Codex
**Architect Role:** assigned

## Why

Four recent repositories were observed with Actions enabled despite the manual-only rule. The creating clients are unknown. The hardened organization-create handler returns after a single POST without checking the setting. This exposes a gap before the first caller push.

## What Changes

Check only a proven new heymegabyte repository while the original tool call is active. Disable Actions by its returned numeric ID with the same authorization. Require matching repository identity and independent permission readback before returning success. Treat partial or uncertain outcomes as requiring reconciliation.

## Impact

This scoped stdio handler adds no public operation, credential lookup, generic permission editor or retry. Existing repositories, other owners, UI, personal creates, templates, direct API and CLI use are outside this change. The per-repository postcondition cannot prevent a concurrent first push or an action during creation.
