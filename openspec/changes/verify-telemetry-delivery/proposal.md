# Bound telemetry delivery and preserve pending traces

The client writes unsanitized events and transport errors, accepts malformed acknowledgments and
truncates concurrent JSONL writes. Use a shared privacy filter, deadline and replay protocol.
Keep delivery optional, preserve existing API shapes and exercise failures with offline transports.
