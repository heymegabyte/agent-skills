# MCP Services Index

These eight service pairs have base and hardened adapters. Check `mcp-servers/_registry.json` in the source checkout for canonical entries, tool inventories and additional unpaired servers. Verify each installed server and granted capability independently.

Upstream locations are discovery hints. Match reviewed specification revisions and adapter versions before generating a change. Do not infer authorization or live availability from a directory.

| Service | Specification source | MCP Server Dir | Skill Wrapper Dir |
|---|---|---|---|
| Bitwarden | Verify the approved source with the service owner | `mcp-servers/bitwarden-hardened-mcp/` | `skills/bitwarden/` |
| GitHub | `https://raw.githubusercontent.com/github/rest-api-description/main/descriptions/api.github.com/api.github.com.json` | `mcp-servers/github-hardened-mcp/` | `skills/github/` |
| OpenAI | `https://github.com/openai/openai-openapi` | `mcp-servers/openai-hardened-mcp/` | `skills/openai/` |
| PostHog | `https://us.posthog.com/openapi/` | `mcp-servers/posthog-hardened-mcp/` | `skills/posthog/` |
| Resend | `https://resend.com/openapi.json` | `mcp-servers/resend-hardened-mcp/` | `skills/resend/` |
| Square | `https://raw.githubusercontent.com/square/connect-api-specification/master/api.json` | `mcp-servers/square-hardened-mcp/` | `skills/square/` |
| Stripe | `https://raw.githubusercontent.com/stripe/openapi/master/openapi/spec3.json` | `mcp-servers/stripe-hardened-mcp/` | `skills/stripe/` |
| Twilio | `https://raw.githubusercontent.com/twilio/twilio-oai/main/spec/json/twilio_messaging_v1.json` | `mcp-servers/twilio-hardened-mcp/` | `skills/twilio/` |
