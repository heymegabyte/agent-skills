## Why

A graph bridge can lose its input or output while the checkpoint service is still connected. Unhandled stream failures print Node diagnostics and bypass orderly shutdown. The OpenCode evidence adapter also needs coverage through its real plugin entry point.

## What Changes

- Close the graph connection on broken local streams and emit a single bounded diagnostic.
- Exercise delayed replies, malformed invocations and disconnected clients using a private socket.
- Check the named and default-object OpenCode adapter exports against the documented five-tool boundary.

## Impact

The bridge stays self-contained in the worker mount. No changes to endpoint access, tool privileges or provider registration.
