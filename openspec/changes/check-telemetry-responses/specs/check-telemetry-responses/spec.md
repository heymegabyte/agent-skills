## Purpose

Bound Langfuse response decoding and validate health, trace and prompt evidence before accepting it.

## ADDED Requirements

### Requirement: Bound Langfuse response decoding and validate health, trace and prompt evidence before accepting it.

The implementation SHALL bound Langfuse response decoding and validate health, trace and prompt evidence before accepting it.

#### Scenario: a successful HTTP response contains malformed, unrelated or oversized content

- **WHEN** a successful HTTP response contains malformed, unrelated or oversized content
- **THEN** retain outstanding traces, preserve any valid cached prompt and report the failed operation
