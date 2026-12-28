# Check status before decoding

Python returns successful response objects for the whole 2xx class.
Require 200 for the complete observations lookup and OTLP acknowledgement.
Keep existing JSON, identity, warning and rejection checks. Retain the committed
attempt when export status is uncertain. Retry policy stays unchanged.

Use mock responses with valid bodies to isolate status handling. Verify call
counts and the next preview. Offline tests cannot confirm hosted ingestion.

## Concurrent setup verification

The full offline suite exposed a stale assumption that competing installations
always wait. The installer now returns a busy error immediately. Check the
winner before retrying after both workers exit. A different pin must still
fail and the same pin must remain idempotent. Keep production setup unchanged.
