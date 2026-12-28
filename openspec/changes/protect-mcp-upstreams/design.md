## Decisions

- Codex owns this independent security review. Apply [Fetch redirect mode](https://fetch.spec.whatwg.org/) before dispatch so a second request cannot occur.
- Retain explicit service authentication and timeouts. A trusted operator still chooses the host. Download flows requiring redirects need a separately reviewed handler.
- Check generated HTTP and stdio servers, all advertised tool requests, disabled branches and the shipped Resend build offline.
- Keep the existing PostHog origin contract and reject malformed overrides before sending any request.
