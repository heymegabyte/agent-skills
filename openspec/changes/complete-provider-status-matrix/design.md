## Coverage and historical evidence

- The earlier design referenced a five-provider HTTP matrix with 214 handlers per variant. Bitwarden adds 28 and Resend adds 83.
- Seven providers now exercise 325 handlers per variant across eight statuses, or 5,200 mocked responses. PostHog has separate coverage.
- The pending-read test triggers a synthetic abort on one GitHub handler. It cannot establish real elapsed time, upstream behavior or provider acceptance.
- Keep the historical line references intact. Use current test names to locate moved generator, credential and error-handling code.

### tests/mcp-http-results.test.mjs

- Lines 1–18. Build synthetic inputs for registered schemas. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 19–30. Assert counts and unique registration names in both variants. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 31–44. Exercise bodyless success, ordinary success, redirect and error responses. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9110.html#section-15).
- Lines 45–55. Compare public payloads and tool error flags independently. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools#error-handling).
- Lines 56–76. Abort one pending read after headers using a controlled signal. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch#canceling_a_request).

### openspec/changes/bound-provider-responses/design.md

- Lines 1–12. Preserve the fixed public error boundary and keep historical raw diagnostics superseded. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html).
- Lines 13–16. Retain tool error flags in the older contract. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools#error-handling).
- Lines 17–21. Review generator byte bounds separately from request serialization. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/TextEncoder/encode).
- Lines 22–27. Keep request failure checks for invalid JSON, rejected fetch and UTF-8 overflow. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/TextEncoder/encode).
- Lines 28–32. Expand the five-provider status matrix and distinguish simulated cancellation. [nodejs.org](https://nodejs.org/api/globals.html#static-method-abortsignaltimeoutdelay).
- Lines 33–36. Preserve the request signal in the recording fixture. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch#canceling_a_request).
- Lines 37–41. Locate public error checks in the current golden tests at lines 58–82. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools#error-handling).
- Lines 42–45. Locate generated handler byte checks at lines 67–81 of the forge tests. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/TextEncoder/encode).
- Lines 46–63. Add all 28 Bitwarden operations to both variants and retain the fixed helper, fixture and documentation checks. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html).
- Lines 64–81. Keep 57 GitHub operations and the single pending-read test distinct. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch#canceling_a_request).
- Lines 82–99. Check all 12 OpenAI operations for payload and flag agreement. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools#error-handling).
- Lines 100–117. Add the 83 Resend operations, including array inputs, to the status matrix. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9110.html#section-15).
- Lines 118–135. Check the 50 Square operations without exposing upstream diagnostics. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html).
- Lines 136–153. Retain error flag checks across 37 Stripe handlers and independent failure fixtures. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools#error-handling).
- Lines 154–170. Exercise 58 Twilio handlers with fixture credentials and use the current README at lines 14–17. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html).
