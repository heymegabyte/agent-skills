---
last_reviewed: 2026-11-16
superseded_by: null
name: "template-first-generation"
priority: 2
pack: "ai"
triggers:
  - "ai generation"
  - "template-first"
  - "fill the page"
  - "one page fit"
  - "over-generates"
  - "ai output constraint"
  - "ai doc generation"
paths:
  - "concern:ai-features"
---

# Template-first generation

Use a fixed template and validated data slots for hard requirements such as page count, output size and permitted components.

## The principle

- Select a versioned template from explicit intent. Preserve existing content when intent is ambiguous.
- Require structured output or parse labelled fields into the same schema. Validate required values, counts, lengths, types and allowed URLs.
- Render escaped data into known components. On invalid input, retry within budget or return actionable validation feedback.
- Never silently drop required fields or bypass a hard constraint through a free-form fallback.

## Layout checks

- Wait for actual fonts, decoded images and stable layout. Exercise multilingual text, long tokens, wrapping, missing assets and maximum slot counts.
- Check overflow, clipping and minimum legibility. Enforce the requested page count on the generated artifact under the intended print settings.

## Verify generation changes with a real end-to-end run

- Exercise the real selection path with an authorized isolated fixture. Confirm the chosen template, filled slots, final export and saved revision.
- Validate fresh creation, starter content, imported documents, reopened drafts and explicit edits. Use document identity and edit state alongside conversation history.
- Verify the deployed release with a synthetic journey where authorized. Report missing evidence when only offline renderer tests ran.

## Reference incident (pdf.kitchen, 2026-11-16)

The recorded flyer workflow used `detectPromoType` and `renderPromo`. A seeded `STARTER_HTML` value incorrectly sent the first prompt into the edit path.
The historical fix used `history.length === 0`. Include reopened documents without chat history in regression tests before applying that heuristic elsewhere.

See [AI contracts](contract-first-ai.md) and [verification](verification-loop.md).
