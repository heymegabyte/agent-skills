# Failure fixture integrity

## Decision

Compare the generated limit result with its complete public text and permitted keys. Constrain HTTP error keys in every status case. Reject invalid patterns, non-string types and duplicate required fields even in unused branches.

## Verification

Feed the same scorer a valid envelope, then vary each possible diagnostic location. Run both variants against the HTTP matrix. See [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) and [JSON Schema validation](https://json-schema.org/draft/2020-12/json-schema-validation).
