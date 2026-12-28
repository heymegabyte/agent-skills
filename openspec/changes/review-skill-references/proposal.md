## Why

The validator skips all portable skill sources. Five broken blog links and stale category numbers in the routing catalog survive that check. Fixing discovery is high priority because providers share the same skill tree.

## What Changes

- Check skill entries, bundled Markdown and sibling references, including code-formatted link labels.
- Keep generated API references exempt from the line limit only.
- Link the two affected guides through portable skill directories and exercise the validator on broken fixtures.

## Capabilities

### New Capabilities

- `skill-references` checks portable skill links and entry points.

## Impact

Uses existing Bash, Python, Git and Node tooling. Generated mirrors and publishing stay with the integration owner.
