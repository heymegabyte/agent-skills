# Verify workflow evidence before reporting it

The private client can mistake invalid messages for evidence, lose large matches and report a timeout during shutdown after successful work. Tracebacks from another working directory lose their locations.

- Verify the protocol handshake and text evidence. Retain the existing fallback routes and byte limits.
- Exercise the process boundary offline and recover workspace-relative locations and deletion hunks.
