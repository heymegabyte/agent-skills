## Decisions

Use the same failure handler for both local streams and the socket. Stop reading on peer closure and destroy the socket on local failures. Preserve normal pipe backpressure and the ability to drain replies after the request ends.

Test the OpenCode adapter with a temporary absolute module path containing URL-sensitive characters. Prefer the named server hook and support a default object with a server method, matching the adapter’s own export shape. Check hook preservation and separate Bash output ownership without loading a provider.

## Limits

The fixture uses local Unix sockets. It does not prove live sandbox or provider availability. The host graph service retains its existing idle timeout and request size limits.
