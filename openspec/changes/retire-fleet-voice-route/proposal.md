## Why

Cloudflare stopped serving the former speech fallback. Fleet defaults and generated deployment notes still advertise it. Existing OpenClaw entries also mask refreshed defaults.

## What changes

Use VoiceKit followed by locally verified Piper in new fleet output. Migrate the exact historical OpenClaw chain while preserving operator choices. Report only the configured order in telemetry.
