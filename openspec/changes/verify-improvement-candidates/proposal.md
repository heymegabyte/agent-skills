# Replay improvement rankings before promotion

## Why

The phase checker can accept a recalculated digest over rankings that omit a rejected candidate or disagree with the source proposals. The phase also drops the earlier fingerprints needed to reconstruct duplicate decisions.

## What Changes

- Preserve prior fingerprints in the evaluated snapshot and replay the full selection before promotion.
- Reject impossible calendar dates in evaluations and refreshes.
- Test rehashed contradictions, retained history and clock boundaries.

## Impact

The optional history field is omitted when empty. Existing records with unexplained prior-wave exclusions must be regenerated with their original history.
