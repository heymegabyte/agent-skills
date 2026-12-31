---
name: twilio
description: "Use when integrating Twilio Messaging, sender pools and delivery."
triggers: ["twilio API", "working with Twilio - Messaging"]
version: 1.0.0
forged-from: openapi
api-title: Twilio - Messaging
api-version: 1.0.0
---

<!-- budget: ~1100 -->

# Twilio - Messaging

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- commands-collapsed -->

## Local client and operation index

- Use the [operation index](references/operations.md) to look up 58 methods by name, HTTP verb or path. The standalone command pages were retired.
- Read [client.ts](client.ts) for signatures and [types.ts](types.ts) for the snapshot models. These files are scaffolding for integration work.
- Messaging writes send form fields. Use an [API key SID and secret](https://www.twilio.com/docs/usage/requests-to-twilio) over HTTP Basic.
- Check the [official documentation](https://www.twilio.com/docs/messaging/api/service-resource) for current service requirements before connecting a live application.

## Usage

```ts
import { TwilioClient } from './twilio/client.js';

const client = new TwilioClient({
  keySid: process.env.TWILIO_API_KEY_SID!,
  keySecret: process.env.TWILIO_API_KEY_SECRET!,
});
```

- A string argument is for an [OAuth access token](https://www.twilio.com/docs/iam/oauth-apps/overview). Never pass an API key secret alone.
- Load credentials from your secret manager. Rotate both API key values together and keep them out of source, examples and logs.

## Maintenance

- Generate updates in a new directory with `node bin/forge-skill-from-openapi.mjs <spec-path> <new-directory> --name twilio`.
- Compare the new signatures and paths with the snapshot before merging. Preserve local guidance and run `npm run test:forge` in the repository.

## Source

Generated 2026-06-18 by forge-skill-from-openapi.
Spec: https://messaging.twilio.com

## Delivery

For material work, follow [the parallel delivery workflow](../../rules/parallel-multi-swarm-orchestration.md).

## Shared product and host ownership

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.
