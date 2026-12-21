## Design

[Cloudflare’s retirement notice](https://developers.cloudflare.com/changelog/post/2026-11-05-planned-model-deprecations/)
lists the old speech model among those returning HTTP 410 from November 20, 2026.
Keep the selected provider policy without adding a new hosted service.

Use the same fallback description for both synthesis previews and both grant plans.
Before local synthesis, verify the [Piper runtime](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/CLI.md),
the [voice model, matching configuration and license](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/VOICES.md)
and a local test utterance. The planner performs none of these checks.

Preserve [MCP tool results](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) and test the actual
[stdio frames](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) with a private temporary home and empty executable search directory.
