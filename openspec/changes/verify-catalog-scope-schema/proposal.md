# Verify catalog scope consistency

## Why

The schema accepted an applicable catalog with no capabilities, requirements or pending selections. A non-catalog request could also carry populated requirements that delivery would silently discard. Temporary prompt hydration checkouts persisted after tests.

## What Changes

- Distinguish the empty scope from both supported catalog variants.
- Validate required operational qualities, one requirement per capability and the pending selection size.
- Require distinct, nonblank evidence and criteria. Exercise both production compilers and remove disposable checkouts.

## Impact

This tightens offline schema checks for the existing catalog producer. The change introduces no provider call or new service dependency.
