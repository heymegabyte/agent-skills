## Decision

Validate the final record under the existing locks. Python's [JSON decoder](https://docs.python.org/3/library/json.html#standard-compliance-and-interoperability)
accepts nonfinite constants and repeated names by default. Use its parse hooks to reject both at every nesting level.
A repeated name is ambiguous even when written with different JSON escapes.
Keep validation local because the graph runtime can install this script on its own.

## Compatibility and verification

[JSON Lines](https://jsonlines.org/) requires one valid JSON value per line.
[RFC 8259](https://www.rfc-editor.org/rfc/rfc8259#section-4) recommends unique object names.
Require uniqueness for this journal. Preserve ordinary numeric literals and existing banner-only events.
Exercise the CLI with invalid tails and check for unchanged bytes, a fixed diagnostic and no public banner.
The bounded check cannot certify earlier history.
