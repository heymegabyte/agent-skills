## Decisions

- Codex owns the security review and template integration. Use the URL parser after checking for ambiguous input. The application owns the host allowlist.
- Set Fetch redirect mode before dispatch. Check every generated operation offline and keep Twilio's Basic and OAuth handling.
- Reject plaintext even for local overrides. Use a mock transport or local TLS in tests.
- Follow [Fetch](https://fetch.spec.whatwg.org/) and [Bearer token transport](https://www.rfc-editor.org/rfc/rfc6750.html).
