## Why

All three manifests could share the wrong policy digest. Package checks silently skip malformed companion arrays.

## What changes

Verify generated values against canonical bytes and list output. Validate manifest shapes according to the client before collecting paths.
