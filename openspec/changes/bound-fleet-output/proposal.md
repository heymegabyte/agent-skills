## Why

The adapter holds unlimited child output before checking individual messages. It can accept old narration after a started action, drop Gemini text fragments or retry after losing the record of an action.

## What Changes

- Enforce byte limits during capture, drain diagnostics separately, and reject incomplete streams without resubmitting uncertain work.
- Track action starts, preserve streamed text and validate terminal status. Regenerate the capture entry point with source line parity.

## Impact

The Node CLI and its generated plugin copy share one behavior. Tests use temporary, local stand-ins. No operator settings or running agents change.
