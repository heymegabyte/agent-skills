## Why

The checker ignored the documented spaced age argument, accepted future dates and silently dropped scan errors. The branch used the first date in a window even when the claim had its own date.

## What Changes

- Parse both age forms and reject unexpected arguments. Use one UTC calendar date and the closest annotation.
- Reject incomplete inventory and unreadable inputs. Keep each path separate from line content.
- Keep unannotated unit prices and fee or tier references advisory under the existing lint policy.

## Impact

Requires Python 3.9+ with its standard library. This offline check measures annotation age. A reviewer must still confirm vendor terms.
