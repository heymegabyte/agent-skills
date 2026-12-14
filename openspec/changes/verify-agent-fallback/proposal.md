## Why

The current checker accepts five Opus agents while the inventory reports eight. Single-quoted names evade its regular expression, and the existence of a field can pass even if its value is empty.

## What changes

- Use the shared YAML reader for all agent names, including sibling aliases.
- Validate primary effort and usable Sonnet fallback metadata. Preserve the existing JSON contract and report invalid input.
- Add Sonnet and high effort fallback fields to the two affected source profiles. Keep the tracked alias and every permission unchanged.

## Impact

The local check requires Python 3 and PyYAML, matching the catalog reader. No provider launch or account change.
