---
last_reviewed: 2026-06-29
superseded_by: null
name: "validation-error-handling-supervisor"
priority: 3
pack: "backend"
triggers:
  - "validation"
  - "error handler"
---

# Validation + Error-Handling Supervisor

Validate data at runtime boundaries and return safe, actionable errors to callers.

## When this fires

Apply to requests, forms, configuration, uploads, webhooks, generated content, saved editor state, model outputs and downstream integrations.

## Validate everywhere (the boundaries)

- Reuse [Zod contracts](zod-everywhere.md) in React forms and the server. Reject invalid submissions even when client validation is bypassed.
- Check body limits and media type early. Verify signatures before validating webhook data. Validate file content separately from declared metadata.
- Check current authorization and business invariants immediately before sensitive operations.
- Validate downstream responses before use. Bound any model repair attempts and reject unresolved output.
- Parse required settings before using the corresponding capability. Never leak configuration values when reporting a missing binding.

## Tooling

Infer types from the parsed schema and use Zod 4 JSON Schema export for supported structures. Test transformations separately.

Use a region-aware phone parser such as `libphonenumber-js` with appropriate metadata. Number validity does not establish ownership.

## Error contract ([RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html))

- Return `application/problem+json` for HTTP problems. Use a stable type and title, safe detail and status matching the response.
- Define application extensions such as `code`, `request_id` and `errors` explicitly. Keep field paths and corrective messages stable.
- Preserve protocol requirements such as authentication challenges and provider-specific response formats.

- Associate field errors with their controls and provide a concise summary with next steps. Never rely on an ephemeral toast alone.

## Logging

Log structured error categories and opaque correlation IDs. Allowlist safe metadata and omit tokens in full, including prefixes and suffixes.
Strip request bodies, query secrets and raw validation input. Restrict detailed diagnostics to approved internal sinks with retention limits.
Test invalid data, unauthorized requests, upstream failure and logging failure. Assert sensitive fixtures never appear in responses or logs.
