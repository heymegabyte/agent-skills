## Why

A scheduled GitHub company checkpoint recorded 52 errors. A later wake repeated that result, and the plugin log table had no matching warnings. Scoped controller records established 51 distinct HTTP 401 responses. An empty table or a repeated checkpoint could lead to unnecessary retries or replacement credentials.

## What changes

Teach the existing Paperclip operations skill how to establish which requests failed, preserve unknowns and verify recovery. Update its two generated copies. Leave connectors, credentials, grants and schedules unchanged.
