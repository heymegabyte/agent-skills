## Why

The preview embeds figure SVG in the page and uses a renderer that can emit literal markup delimiters in structured data. Direct bibliography calls bypass number checks. These gaps can change the document structure or break links.

## What Changes

- Isolate static figures as images with alt text, dimensions and captions.
- Use one script-safe JSON serializer for both page types. Reject ambiguous citation anchors and malformed media URLs.
- Add the TypeScript preview suite to catalog verification and verify the real workspace renderer locally.

## Impact

The legacy publishing command remains disabled. Static figure previews require the host to permit image data URLs. No policy or live site changes.
