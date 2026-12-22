---
last_reviewed: 2026-12-21
superseded_by: null
name: "dual-reader-artifacts"
priority: 2
pack: "core"
triggers:
  - "api response"
  - "output format"
  - "report"
---

# Dual-Reader Artifacts

Make evidence easy to inspect and parse while respecting the caller's output contract. Derive summaries and structured details from the same result.

## Choose the output channel

- Lead a human report with the outcome and unresolved risks. Link the relevant revision or evidence and include exact counts when useful.
- For a CLI, write machine-readable results to stdout and progress or diagnostics to stderr. Preserve the documented exit status.
- For an API, use the agreed schema and status code. Add a summary field only where compatible. Keep empty responses empty.
- For an MCP tool, follow the declared result schema. Keep text and structured content consistent and keep logs off protocol stdout.
- For logs, use stable fields and a concise event message. Redact private inputs and credentials before serialization.
- For documents, preserve stable headings, reference paths and applicable discovery metadata.

## Verification

- Parse the real output using the intended consumer. Test normal, empty, skipped and failed results.
- Distinguish unavailable data from zero. Preserve units, denominators, identifiers and revision scope.
- Check that summaries match the underlying data. Never append prose to a strict JSON response or add synthetic fields to a fixed schema.
- Follow [terminal guidance](terminal-styling.md), [structured logging](structured-logging.md) and [tool design](tool-design-as-api.md).
