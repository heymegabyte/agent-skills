## Configuration boundary

- Use the [OpenClaw manifest](https://docs.openclaw.ai/plugins/manifest) for both discovery and runtime configuration. Keep the five keys projected by fleet sync.
- Leave native registration empty. [OpenClaw capabilities](https://docs.openclaw.ai/plugins/architecture) require distinct implementations. A future audio adapter must satisfy the [provider contract](https://docs.openclaw.ai/plugins/sdk-entrypoints/native-providers).
- The separate VoiceKit MCP server previews settings. The configured grant is a planning input. It cannot establish a live balance.
