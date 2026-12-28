## Why

The canonical observability rule prescribes automatic request logs and full tracing even on mixed public and private Workers. Browse production demonstrated that the inherited default persisted invocation logs with query redaction off.

## What Changes

Retain each provider's intended role. Require explicit capture admission, allowlisted dimensions, and verification before enabling collection, with tested defaults for mixed Workers and sensitive flows.
