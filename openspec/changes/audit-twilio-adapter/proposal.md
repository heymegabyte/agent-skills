## Why

An empty or dot-only identifier can change the URL parsed by a transport. Encoding a period does not protect the intended resource path.

## What changes

Validate path inputs in forged TypeScript clients and MCP handlers. Refresh the Twilio messaging adapters and verify that their operation inventory stays stable.
