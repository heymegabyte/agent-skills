## Decision

- Use the same JSON response contract as the hardened adapters. Preserve legacy argument schemas. They do not provide the hardened input size cap.
- Return fixed validation, transport and HTTP errors. Never echo provider diagnostics. [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html).
- Retain the signal through body reads. [Node](https://nodejs.org/api/globals.html#static-method-abortsignaltimeoutdelay) and [Fetch](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch).
- Reversible pruning remains intact. TypeScript cannot narrow the result inside statically false branches. Parse inside their exception boundary and map Zod errors to fixed messages.
- The 338 active tools run against synthetic responses. The 1,684 disabled branches receive structural and build checks only. No live provider or credential is required.
- Rebuild from the shared lock, compare both tracked modules and test each missing or changed artifact. Then exercise the compiled servers with intercepted fetch over stdio.

## Source review

### bin/forge-skill-from-openapi.mjs

- Lines 803–885. Use safe parsing in both modes before request construction. [Zod](https://zod.dev/basics).
- Lines 886–949. Include the validation helper in the stdio module. [Tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 950–1044. Provide the same validation result for the HTTP scaffold. [Tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### bin/check-mcp-builds.mjs

- Lines 66–96. Match the emitted modules from a clean lock-based build. [npm](https://docs.npmjs.com/cli/v11/commands/npm-ci).

### bin/gen-mcp-registry.mjs

- Lines 9–33. Distinguish migration guidance from live availability. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### tests/mcp-builds.test.mjs

- Lines 1–53. Require lock parity and detect missing or mismatched modules. [npm](https://docs.npmjs.com/cli/v11/commands/npm-ci).

### tests/mcp-http-results.test.mjs

- Lines 1–55. Execute the status matrix for both variants. [Fetch](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch).

### tests/mcp-requests.test.mjs

- Lines 1–55. Inspect tool membership and helper bytes, including disabled branches. [Tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 56–95. Exercise private markers, failed fetch, invalid JSON and arguments. [Zod](https://zod.dev/basics).
- Lines 96–135. Compare request routes, bodies and compiled Resend behavior. [Fetch](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch).

### tests/openapi-forge.test.mjs

- Lines 35–67. Check the generated legacy module rejects malformed parameters before dispatch. [Zod](https://zod.dev/basics).

### mcp-servers/resend-mcp/mcp-server/dist/index.js

- Lines 1–3421. Reproduce from the locked compiler, then compare all 83 compiled request shapes. [Resend](https://resend.com/docs/api-reference/errors).

### mcp-servers/resend-mcp/mcp-server/dist/mcp-error-response.js

- Lines 1–127. Match the compiler output and run through the SDK. [Streams](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/read).

### mcp-servers/bitwarden-mcp/mcp-server/src/index.ts

- Lines 1–9. Import the local decoder without changing the schema library. [Zod](https://zod.dev/basics).
- Lines 578–1154. Check 28 active tool outcomes and preserve 0 disabled guards. [Provider](https://bitwarden.com/help/public-api/) and [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/bitwarden-mcp/mcp-server/src/mcp-error-response.ts

- Lines 1–99. Keep fixed error envelopes. [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html).
- Lines 100–151. Read at most the JSON budget before decoding. [Streams](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/read).

### mcp-servers/bitwarden-mcp/mcp-server/README.md

- Lines 14–19. Document client changes and both required modules. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/bitwarden-mcp/evals/errors.json

- Lines 4–27. Check missing-group without reflecting upstream diagnostics. [Provider](https://bitwarden.com/help/public-api/).
- Lines 28–49. Check busy-events without reflecting upstream diagnostics. [Provider](https://bitwarden.com/help/public-api/).

### mcp-servers/github-mcp/mcp-server/src/index.ts

- Lines 1–9. Import the local decoder without changing the schema library. [Zod](https://zod.dev/basics).
- Lines 6646–29832. Check 57 active tool outcomes and preserve 1134 disabled guards. [Provider](https://docs.github.com/en/rest/using-the-rest-api/troubleshooting-the-rest-api) and [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/github-mcp/mcp-server/src/mcp-error-response.ts

- Lines 1–99. Keep fixed error envelopes. [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html).
- Lines 100–151. Read at most the JSON budget before decoding. [Streams](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/read).

### mcp-servers/github-mcp/mcp-server/README.md

- Lines 20–25. Document client changes and both required modules. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/github-mcp/evals/failures.json

- Lines 4–29. Check read-missing without reflecting upstream diagnostics. [Provider](https://docs.github.com/en/rest/using-the-rest-api/troubleshooting-the-rest-api).
- Lines 30–55. Check read-throttled without reflecting upstream diagnostics. [Provider](https://docs.github.com/en/rest/using-the-rest-api/troubleshooting-the-rest-api).

### mcp-servers/github-mcp/evals/github-golden.json

- Lines 99–125. Check delete-repo-unauthorized-error without reflecting upstream diagnostics. [Provider](https://docs.github.com/en/rest/using-the-rest-api/troubleshooting-the-rest-api).

### mcp-servers/openai-mcp/mcp-server/src/index.ts

- Lines 1–9. Import the local decoder without changing the schema library. [Zod](https://zod.dev/basics).
- Lines 568–865. Check 12 active tool outcomes and preserve 0 disabled guards. [Provider](https://platform.openai.com/docs/guides/error-codes) and [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/openai-mcp/mcp-server/src/mcp-error-response.ts

- Lines 1–99. Keep fixed error envelopes. [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html).
- Lines 100–151. Read at most the JSON budget before decoding. [Streams](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/read).

### mcp-servers/openai-mcp/mcp-server/README.md

- Lines 14–19. Document client changes and both required modules. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/openai-mcp/evals/failures.json

- Lines 4–31. Check read-missing without reflecting upstream diagnostics. [Provider](https://platform.openai.com/docs/guides/error-codes).
- Lines 32–61. Check read-throttled without reflecting upstream diagnostics. [Provider](https://platform.openai.com/docs/guides/error-codes).

### mcp-servers/openai-mcp/evals/openai-golden.json

- Lines 229–257. Check delete-file-not-found-error without reflecting upstream diagnostics. [Provider](https://platform.openai.com/docs/guides/error-codes).

### mcp-servers/resend-mcp/mcp-server/src/index.ts

- Lines 1–9. Import the local decoder without changing the schema library. [Zod](https://zod.dev/basics).
- Lines 1679–3394. Check 83 active tool outcomes and preserve 0 disabled guards. [Provider](https://resend.com/docs/api-reference/errors) and [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/resend-mcp/mcp-server/src/mcp-error-response.ts

- Lines 1–99. Keep fixed error envelopes. [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html).
- Lines 100–151. Read at most the JSON budget before decoding. [Streams](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/read).

### mcp-servers/resend-mcp/mcp-server/README.md

- Lines 14–19. Document client changes and both required modules. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/resend-mcp/evals/failures.json

- Lines 4–29. Check read-missing without reflecting upstream diagnostics. [Provider](https://resend.com/docs/api-reference/errors).
- Lines 30–53. Check read-throttled without reflecting upstream diagnostics. [Provider](https://resend.com/docs/api-reference/errors).

### mcp-servers/resend-mcp/evals/resend-golden.json

- Lines 54–90. Check send-email-missing-from-error without reflecting upstream diagnostics. [Provider](https://resend.com/docs/api-reference/errors).

### template/evals/mcp-evals/example.json

- Lines 50–82. Check send-email-missing-from-error without reflecting upstream diagnostics. [Provider](https://resend.com/docs/api-reference/errors).

### mcp-servers/square-mcp/mcp-server/src/index.ts

- Lines 1–9. Import the local decoder without changing the schema library. [Zod](https://zod.dev/basics).
- Lines 2480–3542. Check 50 active tool outcomes and preserve 0 disabled guards. [Provider](https://developer.squareup.com/docs/build-basics/general-considerations/handling-errors) and [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/square-mcp/mcp-server/src/mcp-error-response.ts

- Lines 1–99. Keep fixed error envelopes. [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html).
- Lines 100–151. Read at most the JSON budget before decoding. [Streams](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/read).

### mcp-servers/square-mcp/mcp-server/README.md

- Lines 16–21. Document client changes and both required modules. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/square-mcp/evals/failures.json

- Lines 4–33. Check read-missing without reflecting upstream diagnostics. [Provider](https://developer.squareup.com/docs/build-basics/general-considerations/handling-errors).
- Lines 34–65. Check read-throttled without reflecting upstream diagnostics. [Provider](https://developer.squareup.com/docs/build-basics/general-considerations/handling-errors).

### mcp-servers/square-mcp/evals/square-golden.json

- Lines 134–164. Check delete-customer-not-found-error without reflecting upstream diagnostics. [Provider](https://developer.squareup.com/docs/build-basics/general-considerations/handling-errors).

### mcp-servers/stripe-mcp/mcp-server/src/index.ts

- Lines 1–9. Import the local decoder without changing the schema library. [Zod](https://zod.dev/basics).
- Lines 7367–22049. Check 37 active tool outcomes and preserve 550 disabled guards. [Provider](https://docs.stripe.com/error-handling) and [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/stripe-mcp/mcp-server/src/mcp-error-response.ts

- Lines 1–99. Keep fixed error envelopes. [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html).
- Lines 100–151. Read at most the JSON budget before decoding. [Streams](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/read).

### mcp-servers/stripe-mcp/mcp-server/README.md

- Lines 18–23. Document client changes and both required modules. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/stripe-mcp/evals/errors.json

- Lines 4–31. Check invalid-page-size without reflecting upstream diagnostics. [Provider](https://docs.stripe.com/error-handling).
- Lines 32–56. Check busy-list without reflecting upstream diagnostics. [Provider](https://docs.stripe.com/error-handling).

### mcp-servers/twilio-mcp/mcp-server/src/index.ts

- Lines 1–9. Import the local decoder without changing the schema library. [Zod](https://zod.dev/basics).
- Lines 2352–3625. Check 58 active tool outcomes and preserve 0 disabled guards. [Provider](https://www.twilio.com/docs/usage/twilios-response) and [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/twilio-mcp/mcp-server/src/mcp-error-response.ts

- Lines 1–99. Keep fixed error envelopes. [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html).
- Lines 100–151. Read at most the JSON budget before decoding. [Streams](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/read).

### mcp-servers/twilio-mcp/mcp-server/README.md

- Lines 14–19. Document client changes and both required modules. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/twilio-mcp/evals/failures.json

- Lines 4–29. Check read-missing without reflecting upstream diagnostics. [Provider](https://www.twilio.com/docs/usage/twilios-response).
- Lines 30–57. Check read-throttled without reflecting upstream diagnostics. [Provider](https://www.twilio.com/docs/usage/twilios-response).

### mcp-servers/twilio-mcp/evals/twilio-golden.json

- Lines 124–150. Check delete-messaging-service-not-found-error without reflecting upstream diagnostics. [Provider](https://www.twilio.com/docs/usage/twilios-response).

### mcp-servers/posthog-mcp/mcp-server/src/index.ts

- Lines 1–9. Import the local decoder without changing the schema library. [Zod](https://zod.dev/basics).
- Lines 2364–3842. Check 13 active tool outcomes and preserve 0 disabled guards. [Provider](https://posthog.com/docs/api) and [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/posthog-mcp/mcp-server/src/mcp-error-response.ts

- Lines 1–99. Keep fixed error envelopes. [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html).
- Lines 100–151. Read at most the JSON budget before decoding. [Streams](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/read).

### mcp-servers/posthog-mcp/mcp-server/README.md

- Lines 14–19. Document client changes and both required modules. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/posthog-mcp/evals/errors.json

- Lines 4–30. Check missing-flag without reflecting upstream diagnostics. [Provider](https://posthog.com/docs/api).
- Lines 31–55. Check busy-events without reflecting upstream diagnostics. [Provider](https://posthog.com/docs/api).
