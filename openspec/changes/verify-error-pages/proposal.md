# Verify error page responses

## Why

The previous example sent HTML to API clients, promised alerts without evidence and rejected its own branded title. A maintenance check could obscure health evidence. A failed request and a returned error status require different recovery paths.

## What changes

Use pre-rendered brand documents and typed problem responses, keep health routes out of maintenance and verify both the wire status and recovery content.

## Impact

Only the guide and local tests change. The site supplies its own route list, rendered documents and error reporting integration.
