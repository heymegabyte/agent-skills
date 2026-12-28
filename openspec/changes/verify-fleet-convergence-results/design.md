# Fleet artifact inspection

## Decision

Use one readback for both bootstrap and preservation. A ready text artifact is a readable nonempty regular file. Version two also requires the correct project, adapter path and UI package in a nonempty string list. The summary measures local artifacts only. It cannot prove deployment, service configuration, content accuracy or end-to-end provider compatibility.

The old synchronous writes ran before the promise batch could settle. Handle each directory independently and retain completed edit counts even if a later write fails. Operators can distinguish failed processing from missing artifacts. The CLI rejects invalid options before starting writes.

## Section research

### bin/fleet-55-repo-multi-axis-converger.ts

- Lines 1–18. File bootstrap covers repository instructions, public assets and optional consumer edits. [agents](https://agents.md/), [vite](https://vite.dev/guide/assets.html).
- Lines 19–26. Keep the established discovery defaults and use native option parsing. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [util](https://nodejs.org/api/util.html).
- Lines 27–38. Project guidance identifies the scoped packages and repository context. [agents](https://agents.md/), [scope](https://docs.npmjs.com/cli/v11/using-npm/scope).
- Lines 39–45. Record independent work ownership in generated engineering guidance. [openspec](https://github.com/Fission-AI/OpenSpec).
- Lines 46–55. Voice and tracing defaults remain project configuration. [melotts](https://developers.cloudflare.com/workers-ai/models/melotts/), [trace](https://www.w3.org/TR/trace-context/).
- Lines 56–64. The client entry refers back to existing repository files. [claude](https://code.claude.com/docs/en/memory), [agents](https://agents.md/).
- Lines 65–74. Generate project context independently from the proposal. [openspec](https://github.com/Fission-AI/OpenSpec).
- Lines 75–80. Preserve package identities across three capability groups. [scope](https://docs.npmjs.com/cli/v11/using-npm/scope).
- Lines 81–88. Keep verification targets separate from execution results. [problem](https://www.rfc-editor.org/rfc/rfc9457.html), [trace](https://www.w3.org/TR/trace-context/).
- Lines 89–99. Set a 180-day expiry on new policies while retaining existing disclosures. [sec](https://www.rfc-editor.org/rfc/rfc9116.html).
- Lines 100–112. Keep discovery text and capability summaries in Markdown. [llms](https://llmstxt.org/), [melotts](https://developers.cloudflare.com/workers-ai/models/melotts/).
- Lines 113–120. Link the homepage and policy resources. [llms](https://llmstxt.org/), [sec](https://www.rfc-editor.org/rfc/rfc9116.html).
- Lines 121–134. Crawl directives address crawler behavior only. [bots](https://www.rfc-editor.org/rfc/rfc9309.html).
- Lines 135–152. Classify link and control-plane consumers with explicit exceptions. [ts](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).
- Lines 153–165. Keep media membership separate from default commercial projects. [ts](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).
- Lines 166–186. Resolve platform membership before the fallback. [ts](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).
- Lines 187–206. Use scoped names for core and foundational packages. [scope](https://docs.npmjs.com/cli/v11/using-npm/scope).
- Lines 207–224. Preserve the complete shared engine inventory. [scope](https://docs.npmjs.com/cli/v11/using-npm/scope).
- Lines 225–250. Link and operations consumers select different package subsets. [scope](https://docs.npmjs.com/cli/v11/using-npm/scope).
- Lines 251–275. Media and platform bindings retain shared UI and status dependencies. [scope](https://docs.npmjs.com/cli/v11/using-npm/scope).
- Lines 276–292. Manifest identity and runtime adapter fields anchor readiness. [css](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/oklch), [json](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse).
- Lines 293–322. Keep route bindings and interaction tokens as configuration. [css](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/oklch).
- Lines 323–337. Blog and voice metadata define declared defaults. [melotts](https://developers.cloudflare.com/workers-ai/models/melotts/).
- Lines 338–353. Telemetry metadata records expected trace and consent behavior. [trace](https://www.w3.org/TR/trace-context/), [consent](https://developers.google.com/tag-platform/security/guides/consent).
- Lines 354–373. Edge settings are desired values serialized in the manifest. [cf](https://developers.cloudflare.com/speed/optimization/content/compression/), [json](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse).
- Lines 374–395. Generate typed adapter constants and theme tokens. [ts](https://www.typescriptlang.org/docs/handbook/2/narrowing.html), [css](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/oklch).
- Lines 396–415. Keep fallback and compression metadata consistent with the manifest. [cf](https://developers.cloudflare.com/speed/optimization/content/compression/), [melotts](https://developers.cloudflare.com/workers-ai/models/melotts/).
- Lines 416–437. Preserve version-zero sampling flags and replace invalid identifiers with random nonzero values. [trace](https://www.w3.org/TR/trace-context/), [crypto](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/getRandomValues).
- Lines 438–450. Keep the generated problem response extension fields. [problem](https://www.rfc-editor.org/rfc/rfc9457.html).
- Lines 451–465. The proposal identifies the consumer and shared capabilities. [openspec](https://github.com/Fission-AI/OpenSpec), [scope](https://docs.npmjs.com/cli/v11/using-npm/scope).
- Lines 466–472. The proposal lists expected instrumentation separately from local checks. [trace](https://www.w3.org/TR/trace-context/), [consent](https://developers.google.com/tag-platform/security/guides/consent).
- Lines 473–490. Treat missing metadata independently of existing default consent text. [consent](https://developers.google.com/tag-platform/security/guides/consent).
- Lines 491–512. Add absent prefetch rules and count only changed files. [spec](https://developer.mozilla.org/en-US/docs/Web/API/Speculation_Rules_API), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 513–529. Preserve the existing targeted text migration for intake documentation. [replace](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace).
- Lines 530–550. Scope service edits to matching source patterns. [replace](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace), [ts](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).
- Lines 551–574. Restrict route edits to the existing consumer and count actual replacements. [hono](https://hono.dev/docs/api/routing), [replace](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace).
- Lines 575–590. Insert the provider entry only when missing. [replace](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace).
- Lines 591–605. Existing settings copy changes only on a literal match. [replace](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace).
- Lines 606–621. Avoid repeating optional field declarations. [ts](https://www.typescriptlang.org/docs/handbook/2/narrowing.html), [replace](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace).
- Lines 622–641. Preserve the narrow file list for automation consumers. [replace](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 642–657. Treat template text as source and avoid evaluating it. [chez](https://www.chezmoi.io/user-guide/templating/), [replace](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace).
- Lines 658–674. Keep documentation migration separate from template edits. [replace](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace).
- Lines 675–682. Check the regular file type and trim text before readiness checks. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 683–692. Reject malformed, scalar and array manifest values without overwriting them. [json](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse), [ts](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).
- Lines 693–701. Check both public directory layouts through a common reader. [vite](https://vite.dev/guide/assets.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 702–712. Validate manifest identity and package membership separately from adapter presence. [ts](https://www.typescriptlang.org/docs/handbook/2/narrowing.html), [scope](https://docs.npmjs.com/cli/v11/using-npm/scope).
- Lines 713–725. Preserve present repository and client instructions. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [agents](https://agents.md/).
- Lines 726–734. Initialize missing project guidance and its parent directories. [openspec](https://github.com/Fission-AI/OpenSpec), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 735–751. Locate the public disclosure path for frontend layouts. [sec](https://www.rfc-editor.org/rfc/rfc9116.html), [vite](https://vite.dev/guide/assets.html).
- Lines 752–765. Retain existing discovery and crawl policy files. [llms](https://llmstxt.org/), [bots](https://www.rfc-editor.org/rfc/rfc9309.html).
- Lines 766–784. Count each completed HTML or consumer edit independently. [spec](https://developer.mozilla.org/en-US/docs/Web/API/Speculation_Rules_API), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 785–796. Migrate explicit version one objects and preserve custom fields. [json](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse), [ts](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).
- Lines 797–814. Create missing adapter and proposal files independently. [openspec](https://github.com/Fission-AI/OpenSpec), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 815–845. Keep totals compatible and expose incomplete targets for visible directories. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [ts](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).
- Lines 846–862. Capture failed processing per repository and inspect remaining files. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 863–881. Aggregate physical readiness separately from optional edit counts. [safe](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 882–899. Validate flags and set exit status after writing the result. [util](https://nodejs.org/api/util.html), [proc](https://nodejs.org/api/process.html).

### tests/fleet-convergence-results.test.ts

- Lines 1–10. Use native tests with strict assertions. [test](https://nodejs.org/api/test.html), [assert](https://nodejs.org/api/assert.html).
- Lines 11–24. Isolate the working directory and home and bound child runtime. [child](https://nodejs.org/api/child_process.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 25–38. Verify empty, preserved and unknown-option CLI behavior. [proc](https://nodejs.org/api/process.html), [util](https://nodejs.org/api/util.html).
- Lines 39–57. Move assets into the frontend layout and break one required file. [vite](https://vite.dev/guide/assets.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 58–72. Compare original invalid bytes in both operating modes. [json](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse), [assert](https://nodejs.org/api/assert.html).
- Lines 73–85. Force a directory conflict and check the independent sibling outcome. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [test](https://nodejs.org/api/test.html).
- Lines 86–103. Confirm the expiry window, independent traces and idempotent adapter output. [sec](https://www.rfc-editor.org/rfc/rfc9116.html), [trace](https://www.w3.org/TR/trace-context/).
- Lines 104–120. Verify custom fields survive upgrades and metadata changes run once. [replace](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace), [spec](https://developer.mozilla.org/en-US/docs/Web/API/Speculation_Rules_API).
