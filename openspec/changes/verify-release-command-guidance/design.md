## Decision

Preserve the diagnostic command for arbitrary status checks. Add an explicit revision mode for HTTPS sites reporting a public revision through a JSON health endpoint. Require direct success from HTML and health at the same origin. Use a single bounded deadline and reject inconsistent arguments before fetching.

## Limits

The release owner independently supplies the intended hostname and immutable revision. The server controls its health response. Check the provider deployment, browser behavior and cache state separately. Header presence cannot certify policy quality.

## Verification

Run the CLI as a subprocess with injected fetch responses. Assert request options and reject stale, unavailable, malformed, redirected and cross-origin evidence. Check both guides use the implemented flags and prohibit legacy credentials.
