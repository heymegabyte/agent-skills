# Correct rule similarity reports

## Why

- The pair audit rebuilds trigram sets for each comparison and counts only positive scores. Both tools use a partial metadata parser.
- The suggestion command defaults to two assigned rules and includes their own text in the score. Missing files silently alter the ranking.

## What Changes

- Reuse the pack contract and router with Python 3 and PyYAML 6. Compute Unicode trigrams once per rule, count eligible pairs and report a deterministic top ten.
- Discover actual orphans and score explicit targets against other packs. Reject malformed options, missing inputs and unsafe entries.

## Impact

- High priority for maintainers using the two local reports. Keep existing output fields. These scores guide review and never authorize automatic merges.
