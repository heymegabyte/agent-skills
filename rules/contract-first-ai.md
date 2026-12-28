---
last_reviewed: 2026-06-29
superseded_by: null
name: "contract-first-ai"
priority: 2
pack: "ai"
triggers:
  - "ai output"
  - "structured output"
  - "tool use"
paths:
  - "concern:ai-features"
---

# Contract-First AI

Require a validated contract whenever model output feeds application logic. Follow [Zod guidance](zod-everywhere.md) at each boundary.

## The pipeline

- Define an input and output contract for each operation. Validate on receipt of every completed response before changing application state.
- Separate human-facing text from machine actions. Display provisional text only through a safe renderer.
- Apply this to plans, patches, tool results, component specs, translations, metadata, evaluations, progress, releases and assignments.

## Canonical schema (AI code patch)

This Zod 4 example accepts whole-file edits only. The application owns the allowlist of target files and verification routines.

```ts
import { z } from 'zod/v4';

const target = z.string().min(1).max(256);
const content = z.string().max(100000);
const change = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('create'), path: target, content }),
  z.strictObject({ action: z.literal('update'), path: target, content, revision: z.string().min(1) }),
  z.strictObject({ action: z.literal('delete'), path: target, revision: z.string().min(1) }),
]);

export const AiPatchSchema = z.strictObject({
  id: z.uuid(),
  featureSlug: z.string().regex(/^[a-z0-9_]{1,32}$/),
  summary: z.string().min(8).max(512),
  files: z.array(change).min(1).max(50),
  risks: z.array(z.string().max(512)).max(20),
  checks: z.array(z.enum(['lint', 'test', 'build'])).min(1).max(3),
});

export type AiPatch = z.infer<typeof AiPatchSchema>;
```

- Cap input bytes before parsing. Resolve requested paths against the authorized checkout and reject aliases, escapes and duplicate targets.
- Verify ownership, expected revisions, create-only semantics and approvals separately. Never execute command text supplied by a model.
- Map check IDs to reviewed commands in an appropriate isolated runner. Treat even syntactically valid patches as untrusted proposals.

## Requesting structured output

- For authorized product use, verify [structured output support](https://platform.claude.com/docs/en/build-with-claude/structured-outputs) for the selected model and API.
- Use the supported SDK helper or `output_config.format` with a compatible JSON Schema. Check supported keywords, unions and citation compatibility.
- For tool calls validate arguments and results independently. Retain the application schema when provider constraints require a narrower wire representation.

## Validate-on-receipt and repair

- Check transport status, stop reason, refusal and completeness. Reject partial or unauthorized operations without applying edits.
- Use `safeParse` on decoded data. Permit one bounded repair of invalid structure with sanitized field codes, then validate from scratch.
- Keep raw responses and secret-bearing error details out of diagnostics. Record a correlation ID, schema version and safe failure category.

## Managed retrieval

Use [AI Search](ai-search-knowledge-fabric.md) for approved retrieval. Verify each source, citation and authorization before generation. Validate the resulting answer separately.
