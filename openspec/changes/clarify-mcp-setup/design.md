## Decisions

- Scope configuration to the six exact base server names. Twilio and hardened servers have separate authentication rules.
- Use the [stdio transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) and match key names and origins to the checked-in handlers.
- Document [redirect rejection](https://developer.mozilla.org/en-US/docs/Web/API/Request/redirect) and distinguish local discovery from upstream authorization.
- Keep credentials out of examples and verify generated text without real keys.
