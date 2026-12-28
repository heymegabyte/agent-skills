## Why

The typed artifact needs the exact request to bind evidence. Copying the same text directly into exported Markdown exposes credentials and lets embedded Markdown alter the proposal. Malformed configuration can also appear in parser errors.

## What Changes

- Keep the original request private to the typed artifact. Screen derived product names and exported text, and reject sensitive provenance.
- Use the existing literal fence and credential patterns. Preserve non-sensitive text and avoid echoing JSON fragments in CLI errors.
- Verify the public wrapper and direct entrypoint against synthetic data.

## Impact

Callers still control the full JSON artifact. Operators must keep it private and review exports for unsupported credential formats.
