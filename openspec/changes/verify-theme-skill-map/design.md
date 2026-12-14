## Context and decisions

The original checker passed even though Draft 2020-12 rejected the extra root property and four package IDs disagreed with their owner. The schema now drives structure and the checker adds route coverage, scope and duplicate checks. Confidence is 0.97 for this snapshot.

I compared every distinct package against `packages/<name>/package.json` at [theme.tools revision 31cb613](https://github.com/heymegabyte/theme.tools/tree/31cb613c3a9bc65973f4d858f05e29b98e3a6e0b/packages). The [testing manifest](https://github.com/heymegabyte/theme.tools/blob/31cb613c3a9bc65973f4d858f05e29b98e3a6e0b/packages/testing/package.json) sets the name to `@theme-tools/testing`. The CLI enforces known scope conventions offline. Recheck upstream manifests when adding packages or changing scopes. Registry availability and actual export resolution remain release checks.

## Section review

### config/theme-tools-skill-map.json

- Lines 1–4. Keep the dialect declaration in the schema and remove undeclared instance metadata. [JSON Schema dialects](https://json-schema.org/understanding-json-schema/reference/schema) [JSON Schema objects](https://json-schema.org/understanding-json-schema/reference/object)
- Lines 5–9. `01-operating-system` Keep task policy with the invoking skill. [Agent Skills specification](https://agentskills.io/specification)
- Lines 10–14. `02-goal-and-brief` Keep brief decisions local and share schema definitions. [JSON Schema objects](https://json-schema.org/understanding-json-schema/reference/object)
- Lines 15–19. `04-preference-and-memory` Separate personal choices from shared state handling. [React state ownership](https://react.dev/learn/sharing-state-between-components)
- Lines 20–24. `05-architecture-and-stack` Use the SDK public interface for shared runtime code. [Node package exports](https://nodejs.org/api/packages.html)
- Lines 25–29. `06-build-and-slice-loop` Correct the testing scope for reusable build checks. [npm scopes](https://docs.npmjs.com/cli/v11/using-npm/scope/)
- Lines 30–34. `07-quality-and-verification` Correct the harness package and retain product assertions locally. [Node test runner](https://nodejs.org/api/test.html)
- Lines 35–39. `08-deploy-and-runtime-verification` Keep deployment identifiers with the consumer. [Workers bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/)
- Lines 40–44. `09-brand-and-content-system` Share editorial components while preserving brand choices. [React component boundaries](https://react.dev/learn/thinking-in-react)
- Lines 45–49. `10-experience-and-design-system` Lift shared state into the owning UI component. [React state ownership](https://react.dev/learn/sharing-state-between-components)
- Lines 50–54. `11-motion-and-interaction-system` Include user motion preferences in reusable interactions. [MDN reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)
- Lines 55–59. `12-media-orchestration` Separate renderer behavior from selected media. [React component boundaries](https://react.dev/learn/thinking-in-react)
- Lines 60–64. `13-observability-and-growth` Share event structure and scope identifiers to the site. [OpenTelemetry logs](https://opentelemetry.io/docs/specs/otel/logs/data-model/)
- Lines 65–69. `14-independent-idea-engine` Reuse validators while preserving product ranking. [JSON Schema objects](https://json-schema.org/understanding-json-schema/reference/object)
- Lines 70–79. `15-site-generation` Pass site bindings through deployment configuration. [Workers bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/)
- Lines 80–89. `16-cinematic-website-prime-directive` Keep composition choices with the narrative owner. [React component boundaries](https://react.dev/learn/thinking-in-react)
- Lines 90–99. `21-app-foundation` Expose shell capabilities through public package APIs. [Node package exports](https://nodejs.org/api/packages.html)
- Lines 100–104. `22-visual-experience` Include visible keyboard focus in reusable visual states. [WCAG focus visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html)
- Lines 105–109. `23-content-seo` Keep factual claims with the publisher. [Google structured data](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data)
- Lines 110–114. `24-functional` Reuse workflow steps and pass product rules as input. [Cloudflare Workflows](https://developers.cloudflare.com/workflows/)
- Lines 115–119. `25-quality-performance` Correct the testing scope for shared benchmarks. [Node test runner](https://nodejs.org/api/test.html)
- Lines 120–124. `26-platform-delivery` Pass bindings into shared delivery code. [Workers bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/)
- Lines 125–134. `27-trust-compliance` Route reusable keyboard controls through accessibility support. [WCAG focus visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html)
- Lines 135–139. `28-cf-integrations-reference` Keep provider-specific decisions outside shared workflow steps. [Cloudflare Workflows](https://developers.cloudflare.com/workflows/)
- Lines 140–144. `mcp-estate-control-plane` Keep server selection in environment configuration. [Workers bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/)
- Lines 145–149. `paperclip-operations` Keep company approvals and leases local to the workflow. [Workers Workflows](https://developers.cloudflare.com/workflows/)
- Lines 150–154. `paperclip-stage-verdict` Share review state presentation across workflows. [React state ownership](https://react.dev/learn/sharing-state-between-components)
- Lines 155–164. `openclaw-integration` Share adapters while retaining agent policy at the call site. [Cloudflare Workflows](https://developers.cloudflare.com/workflows/)
- Lines 165–169. `provider-api-skill` Validate the template route and keep binding values local. [Workers bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/)
- Lines 170–174. `blog-publishing` Match published claims to page content. [Google structured data](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data)
- Lines 175–179. `paperclip` Keep project policy separate from orchestration. [Cloudflare Workflows](https://developers.cloudflare.com/workflows/)
- Lines 180–184. `tdd-and-verification` Correct the testing package and preserve consumer fixtures. [Node test runner](https://nodejs.org/api/test.html)
- Lines 185–189. `tri-harness-deepseek-ollama-routing` Share routing telemetry while leaving model selection local. [OpenTelemetry logs](https://opentelemetry.io/docs/specs/otel/logs/data-model/)
- Lines 190–191. Close the route dictionary and versioned envelope. [JSON Schema objects](https://json-schema.org/understanding-json-schema/reference/object)

### bin/check-theme-tools-skill-integration.mjs

- Lines 1–17. Resolve the shared schema from the module and supplement discovered roots with four explicit routes and one template. [Node ESM](https://nodejs.org/api/esm.html) [Agent Skills specification](https://agentskills.io/specification)
- Lines 18–25. Match whole package names and distinguish the two scopes. [npm scopes](https://docs.npmjs.com/cli/v11/using-npm/scope/) [Node package exports](https://nodejs.org/api/packages.html)
- Lines 26–47. Require strict JSON, track decoded keys per object and apply the schema before iterating. [RFC 8259 §4](https://www.rfc-editor.org/rfc/rfc8259.html) [Microsoft JSON visitor](https://github.com/microsoft/node-jsonc-parser)
- Lines 48–68. Require coverage in both directions and validate every array member. [JSON Schema objects](https://json-schema.org/understanding-json-schema/reference/object) [JSON Schema arrays](https://json-schema.org/understanding-json-schema/reference/array)
- Lines 69–83. Check both references in the designated Markdown section for each catalog entry and provider template. [Agent Skills specification](https://agentskills.io/specification)
- Lines 84–100. Retain local observability policy checks. The upstream data model covers log fields while the project selects vendors. [OpenTelemetry logs](https://opentelemetry.io/docs/specs/otel/logs/data-model/)
- Lines 101–105. Preserve telemetry and browser verification requirements. [OpenTelemetry logs](https://opentelemetry.io/docs/specs/otel/logs/data-model/) [WCAG focus visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html)
- Lines 106–114. Keep shared code behind package entrypoints and verify packaged installs. [Node package exports](https://nodejs.org/api/packages.html)
- Lines 115–123. Run checks on direct invocation and expose pure checks to tests. [Node ESM](https://nodejs.org/api/esm.html)

### tests/theme-skill-map.test.mjs

- Lines 1–18. Load the real map and discovered catalog and assert testing names. [Node test runner](https://nodejs.org/api/test.html) [npm scopes](https://docs.npmjs.com/cli/v11/using-npm/scope/)
- Lines 19–37. Mutate one field per test to isolate coverage and schema failures. [JSON Schema objects](https://json-schema.org/understanding-json-schema/reference/object) [JSON Schema arrays](https://json-schema.org/understanding-json-schema/reference/array)
- Lines 38–45. Mix correct and incorrect packages in one supplemental route. [npm scopes](https://docs.npmjs.com/cli/v11/using-npm/scope/)
- Lines 46–51. Verify malformed input and duplicate escaped keys. [RFC 8259 §4](https://www.rfc-editor.org/rfc/rfc8259.html)
- Lines 52–57. Confirm an unrelated heading cannot supply the required contract. [Agent Skills specification](https://agentskills.io/specification)

## Verification

- Independent Draft 2020-12 validation passed after reproducing the original schema error. All 21 package names matched upstream.
- The command checked 26 canonical routes, four supplemental routes and one provider template.
- Node 24.24.0 passed all 23 tests across the map, integration CLI and prompt hydration suites.
