---
name: "Copilot and AI Features"
version: "3.0.0"
updated: "2026-12-21"
description: "Integrate CopilotKit or a product assistant with React, Hono, scoped search and verified action execution."
---

# Copilot and AI Features

## React integration

- Use shared React 19 controls and `@theme.tools/agent-ui`. Check the installed [CopilotKit](https://docs.copilotkit.ai/) release for compatible provider, runtime, readable state, action hooks and text completion APIs.
- Register only the minimum visible selection. Remove registrations when the selection, session or tenant changes. Make suggestions dismissible and preserve user edits.
- An AG-UI event stream requires a compatible runtime and event lifecycle. A custom JSON Hono endpoint below is a separate product contract.

## Hono request and action contract

Validate a bounded JSON body before inference. Resolve session, project access and the approved action registry independently on the server.

```ts
import { z } from 'zod';

const copilotRequest = z.strictObject({
  message: z.string().trim().min(1).max(2000),
  projectId: z.string().uuid(),
});

const proposedAction = z.discriminatedUnion('name', [
  z.strictObject({ name: z.literal('preview') }),
  z.strictObject({ name: z.literal('rename'), title: z.string().trim().min(1).max(100) }),
]);
```

- Parse structured output separately from prose. Reject unknown fields, unavailable actions and malformed or truncated responses. Never execute text by searching it for a completion marker.
- Bind a rename preview to the user, tenant, project revision, exact title and expiry. Require explicit confirmation, reauthorize at execution and consume the intent once.
- On conflict, reload and request fresh confirmation. Return a receipt only after durable success. Test replay, lost responses and revoked permissions.

## Workers AI and semantic search

- Configure the approved server-side [Workers AI binding](https://developers.cloudflare.com/workers-ai/configuration/bindings/) and a compatible Vectorize index. Verify remote inference permissions before local testing.
- Apply [service retrieval controls](ai-chat-widget.md) plus project and record permissions. Treat retrieved content and tool output as untrusted. Exclude credentials and unrelated records.

## CoAgents and progress

- Use typed events for started, pending approval, completed, cancelled and failed states. Validate event order and correlate run IDs. Reconcile interrupted work before retry.
- Bound steps, duration, tokens and costs. Stop on cancellation, repeated identical actions or missing authority. Keep approvals outside the model loop.
- Exercise prompt injection, stale selections, unsupported events, cancellation during a pending operation and budget exhaustion. Record sanitized outcomes and request IDs.
