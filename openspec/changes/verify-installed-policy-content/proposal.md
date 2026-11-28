# Verify installed policy content

## Why

The global-homes gate accepts a changed policy body if its declared digest remains unchanged. It also exits successfully for an installed instruction file whose managed block is missing. Both conditions let the fleet load instructions that differ from the canonical policy.

## What Changes

Compare installed managed blocks with the canonical block and fail on missing or duplicate delimiters in present files. Keep absent homes optional. Allow repair only for a single well-formed installed block and verify the repair leaves the surrounding text intact.

## Priority and dependencies

High priority for fleet instruction integrity. Depends on the existing canonical mirror and config digest.

## Acceptance

A present file with a changed body, a missing block, or duplicate blocks fails the check. An exact block passes, and a repair preserves text outside the managed region.
