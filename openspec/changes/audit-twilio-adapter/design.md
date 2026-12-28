## Request boundaries

- Compare the checked-in operations with the [Twilio OpenAPI description](https://github.com/twilio/twilio-oai/blob/main/spec/json/twilio_messaging_v1.json).
- Reject blank values, dot segments and malformed Unicode before encoding dynamic identifiers. Keep body and query data separate.
- Preserve URL encoding for punctuation and valid opaque identifiers. Return a validation error before any request leaves an MCP handler.
- Apply the generator change to both transports and the typed client. Synchronize the Twilio snapshots without replacing legacy annotations or broadening permissions.
- Use [URL parsing rules](https://url.spec.whatwg.org/) and the [MCP tool contract](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) when interpreting results.

## Verification

Use synthetic requests and recording transports. Check both shipped servers and the typed client, then forge a fixture from scratch. Live permissions and delivery remain outside these checks.

## Service filters

The description also defines FriendlyNameQuery and SenderSidQuery for ListService. Preserve both in tool discovery, validation and query serialization. Test punctuation and page tokens together. The provider still validates SID formats and account eligibility.
