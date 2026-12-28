# Verify governed platform choices

## Why

A swapped library or disabled catalog check can pass the existing policy audit. Missing gates and contradictory release settings make the distributed guidance unreliable.

## What Changes

- Verify each library tier, mandatory choice, catalog boundary, release setting and gate.
- Reject malformed fields, duplicate JSON keys and false package check commands.
- Test substitutions using isolated catalog fixtures.

## Impact

Only the offline validator and tests change. The governed platform decisions and installed software remain untouched.
