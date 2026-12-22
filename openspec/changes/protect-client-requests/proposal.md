## Why

- Generated clients accept plaintext origins and most follow redirects that may replay sensitive request bodies.

## What Changes

- Require trusted HTTPS configuration, omit ambient credentials and fail closed on redirects for all eight clients.
- Document the breaking change for HTTP overrides and redirecting operations. Preserve signatures and anonymous reads.
