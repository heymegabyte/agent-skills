## Connection lifecycle

The relay owns the upstream deadline during connection establishment. Return a terminal HTTP error only before the tunnel opens. Destroy both sides after a failure in an established stream. Count each upstream failure once and omit private errors from output.

## Verification

Run the Node relay on a temporary Unix socket. Replace upstream creation before importing the relay and assert the exact host and port. Exercise refusal, failure, timeout and successful forwarding. The fixture never contacts a provider.
