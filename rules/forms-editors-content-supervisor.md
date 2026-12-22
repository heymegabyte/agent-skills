---
last_reviewed: 2026-06-29
superseded_by: null
name: "forms-editors-content-supervisor"
priority: 3
pack: "content"
triggers:
  - "form"
  - "editor"
  - "monaco"
  - "tiptap"
paths:
  - "org:website_build"
---

# Forms + Editors + Content Supervisor

Use the shared React 19 and Vite stack for forms, code editors, rich content and CMS workflows. Build reusable controls in `@theme.tools/ui`.

## Forms

- Choose native form semantics and shared components first. Define defaults, submission, retry and successful reset behavior.
- Handle empty, loading, disabled, invalid, conflict, failure and success states. Prevent accidental duplicate writes and preserve input on failure.

- Provide visible labels, keyboard navigation, accessible error summaries and field associations. Announce results without stealing focus.
- Test autofill, paste, keyboard-only operation, mobile layout and assistive technology. Keep instructions available during correction.

- Use Zod 4 on the server and mirror relevant checks on the client. Validate authorization separately from input shape.
- For schema-driven forms, inspect JSON Schema conversion for unsupported transformations. Keep UI hints distinct from validation rules.

## Editor state contract

- Store versioned JSON with explicit migrations. Validate reads, writes, imports and exports. Preserve the original until migration succeeds.
- Separate draft, preview and publish authority. Check concurrent changes, stale saves, undo, redo, autosave recovery and revision history.
- Where a site builder needs code, preview and visual modes, test round trips against one canonical model. Flag any lossy conversion.

- Render untrusted previews in a restricted isolated context. Allow only necessary capabilities and validate any messaging origin and payload.
- Test responsive layout and accessibility before publication. Never give preview content production credentials.

## Tooling

- Evaluate Monaco and Shiki for code, Lexical for prose, GrapesJS for visual composition and Blockly for block-based logic.
- Consider Payload only for genuine content-management requirements. Verify license, SSR, edge compatibility and loading cost before adoption.
- Use the [media supervisor](media-file-document-supervisor.md) for PDFs, uploads and documents.
