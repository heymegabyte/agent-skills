## Decisions

Codex owns the gateway fix. Follow the [MCP cursor pattern](https://modelcontextprotocol.io/specification/2025-11-25/server/utilities/pagination) inside the custom tool input. Use [structured results](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) plus an explicit text marker for clients that expose text only. Bind continuations to the rendered content and indexed path. Preserve Unicode boundaries and the existing size ceiling.
