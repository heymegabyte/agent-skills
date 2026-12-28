## Storage contract

- Reuse the shared [masking](https://langfuse.com/docs/observability/features/masking) and [score](https://langfuse.com/docs/evaluation/scores/data-model) builders. Store scores locally in langfuse-scores.jsonl, outside trace replay. No background sender is implied.
- Report [MCP execution errors](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) on invalid scores and failed writes. Accept [JSON Schema type unions](https://json-schema.org/understanding-json-schema/reference/type) for categorical scores.
- Stream JSONL via [Node readline](https://nodejs.org/docs/latest-v24.x/api/readline.html). Journal retention bounds the SQLite snapshot. Limit both summaries to 50 rows.
