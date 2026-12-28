# Gmail event boundaries

## Decision

Process carriage returns immediately and consume an optional following newline once. Retain partial lines and join data fields before decoding a complete event. Handle split UTF-8 and retain response cancellation.

## Verification

Fragment synthetic events byte by byte. Check all ending pairs, several data lines, incomplete events, cancellation and call count. See the [HTML event stream standard](https://html.spec.whatwg.org/multipage/server-sent-events.html#event-stream-interpretation) and [JSON-RPC](https://www.jsonrpc.org/specification).
