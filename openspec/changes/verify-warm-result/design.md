## Context

A [chat completion](https://api-docs.deepseek.com/api/create-chat-completion) has a structured result and integer usage counters. A one-token probe may end at the length limit.

## Decisions

- Accept stop and length results with assistant messages. A successful probe can have zero cache hits.
- Use private temporary files and atomic stamp replacement. Do not expose authorization in command arguments.
- Separate the elapsed seconds calculation from conversion to milliseconds for parser compatibility.

## Verification

Use a temporary home with fake curl and OpenCode commands. Test failed transfers, malformed success responses, valid probes and stale stamps. No provider traffic is required.
