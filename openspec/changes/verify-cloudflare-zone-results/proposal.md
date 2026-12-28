# Verify Cloudflare zone results

## Why

Discovery stopped after three pages. Incomplete API results received invented counts. Whole-phase replacements could discard unrelated rules, and named zone runs also modified account gateways.

## What Changes

- Read the complete inventory before scoped operations and reject incomplete selection.
- Use per-rule additions and preserve existing unrelated policy. Report conflicts for review.
- Require evidence from returned fields for every count. Surface incomplete phases and failed gateway operations.
- Expose an offline manifest through an explicit dry run.

## Impact

The local CLI reports incomplete runs with a failing status. Filtered runs operate only on requested zones. Offline fixtures exercise the request contract without any provider access.
