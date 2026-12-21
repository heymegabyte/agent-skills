## Context

The naming policy bans build ordinals in durable identifiers. The JSON rule warns when a developer assumes the parsed tree has a particular shape. Source examples in comments and strings should remain usable.

## Decisions

- Bind declaration identifiers in the TypeScript parser. Check ordinal tokens at the start or a naming boundary.
- Match direct parse expressions in assertions and annotated declarations. Treat validation of a separate unknown value as a control.
- Pair fixtures by basename. Require a positive and negative example for every rule ID. Keep exit 127 for an absent tool.

## Verification

Use Semgrep 1.165.0 with local rules, metrics off and version checks disabled. Exercise incomplete inventories and simulate command failures in disposable directories. This is an advisory check with no automatic edits.
