## Why

VoiceKit declares speech, media understanding and transcription providers. Its entry point only attempts to register a text inference provider and suppresses failures. The fleet can report capabilities it cannot execute.

## What changes

Keep the existing configuration surface, use one strict schema and describe the independent preview tools. Remove unsupported provider claims and verify registration offline.
