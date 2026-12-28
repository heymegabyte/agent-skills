## Why

The standalone validator accepts invalid prompt corrections, out-of-order durability scenarios and oversized research evidence. It also rejects valid tuples when the schema closes additional items.

## What Changes

- Check choice, negation, positional items and Unicode length limits used by repository contracts.
- Apply intersecting property patterns and numeric constraints and treat signed zero consistently.
- Track successful evaluations and resolve references within the supplied schema document.
- Test repository schemas and compare supported keywords with the official Draft 2020-12 validation cases.

## Impact

The existing synchronous API and dependency-free plugin loader remain intact. Invalid inputs previously accepted by omitted checks now fail validation.
