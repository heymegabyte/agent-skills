# Audit privacy changes

## Scope

The shared utility now rejects invalid selected values and digest collisions. Explicit nulls are omitted. Callers that relied on preserving numbers must move non-sensitive counters out of the selection.
Existing standalone identifier functions retain their conventions. Audit rows must still come from an allowlist. Arbitrary nested data and unrecognized free text can contain identifiers.

## Evidence

- All five initial utility and packaging tests failed before the changes. The original deletion guide also lacked a request-specific completion guard.
- Run the Node suite against the checkout and a consumer copy of the packed template. [Node 24](https://nodejs.org/docs/latest-v24.x/api/typescript.html) does not strip TypeScript under node_modules.
- Execute the login example and SQL against an in-memory SQLite database. This verifies the examples locally. D1 deployment, deletion and provider operations are outside this check.
- Use [the regulation](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/) and the linked authorities for legal context. The examples define local controls. Determine actual retention and exceptions for each processing purpose.

## Section review

### template/utils/scrub-pii.ts

- Lines 1–14. Start with minimum event fields before applying selective hashing. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 15–26. Use Web Crypto to encode the established SHA-256 identifier format. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest).
- Lines 27–49. Treat lowercasing the entire address as a project convention and check compatibility with the account system. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc5321.html).
- Lines 50–69. Avoid implying textual case normalization resolves all IPv6 representations. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc5952.html).
- Lines 70–93. Preserve typed field selection and document the flat input contract. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/2/generics.html).
- Lines 94–102. Use an own property check on a single shallow snapshot. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/hasOwn).
- Lines 103–115. Reject conflicting or unsupported values before returning any row. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 116–126. Match the helper conventions and assign completed digests in selection order. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all).
- Lines 127–155. Limit replacement claims to the tested patterns and bound email matching. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace).

### rules/pii-handling-discipline.md

- Lines 1–25. Keep local discovery metadata and routing cues. [agentskills.io](https://agentskills.io/specification).
- Lines 26–34. Apply the identifiability test to pseudonymous fields. [gdpr-info.eu](https://gdpr-info.eu/recitals/no-26/).
- Lines 35–44. Reduce each log to the event evidence actually needed. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 45–54. Use the shared Workers-compatible helper and explain its limits. [developers.cloudflare.com](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/).
- Lines 55–60. Review retention by purpose and revisit holds. [gdpr-info.eu](https://gdpr-info.eu/art-5-gdpr/).

### rules/compliance.md

- Lines 1–25. Retain local trigger phrases for licensing and deletion reviews. [agentskills.io](https://agentskills.io/specification).
- Lines 26–33. Separate implementation preferences from network source obligations under section 13. [opensource.org](https://opensource.org/license/agpl-3.0).
- Lines 34–38. Identify applicable processing and territorial scope. [gdpr-info.eu](https://gdpr-info.eu/art-3-gdpr/).
- Lines 39–40. Separate response timing from the erasure decision. [gdpr-info.eu](https://gdpr-info.eu/art-12-gdpr/).
- Lines 41–43. Route jurisdiction-specific review to the relevant authorities. [www.gov.br](https://www.gov.br/anpd/pt-br/assuntos/titular-de-dados/direito-dos-titulares).
- Lines 44–49. Distinguish bot controls from identity verification. [developers.cloudflare.com](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/).
- Lines 50–56. Require scoped decisions and review exceptions before closing a request. [gdpr-info.eu](https://gdpr-info.eu/art-17-gdpr/).

### reference/pii-handling-discipline.md

- Lines 1–32. Check allowed event types and the format of optional legacy identifiers. [www.sqlite.org](https://www.sqlite.org/lang_createtable.html).
- Lines 33–48. Bind explicit values in the login insert. [developers.cloudflare.com](https://developers.cloudflare.com/d1/worker-api/prepared-statements/).
- Lines 49–52. Limit digest use to justified correlation. [gdpr-info.eu](https://gdpr-info.eu/recitals/no-26/).
- Lines 53–61. Use consistent epoch seconds and test the cutoff boundary. [www.sqlite.org](https://www.sqlite.org/lang_datefunc.html).

### reference/right-to-deletion.md

- Lines 1–12. Verify authority and preserve the received date. [gdpr-info.eu](https://gdpr-info.eu/art-12-gdpr/).
- Lines 13–34. Scope request and operation identities by tenant. [www.sqlite.org](https://www.sqlite.org/foreignkeys.html).
- Lines 35–42. Verify durable outcomes before advancing. [developers.cloudflare.com](https://developers.cloudflare.com/workflows/build/rules-of-workflows/).
- Lines 43–47. Bind revocation to verified sessions. [clerk.com](https://clerk.com/docs/reference/backend/sessions/revoke-session).
- Lines 48–49. Complete paginated inventories before closing storage tasks. [developers.cloudflare.com](https://developers.cloudflare.com/kv/api/list-keys/).
- Lines 50–51. Review destructive customer lifecycle effects and resolve exact account references. [docs.stripe.com](https://docs.stripe.com/api/customers/delete).
- Lines 52–53. Exclude membership administration from customer event deletion. [docs.sentry.io](https://docs.sentry.io/api/organizations/delete-an-organization-member/).
- Lines 54–55. Keep necessary lookup data until dependency reconciliation. [developers.cloudflare.com](https://developers.cloudflare.com/d1/worker-api/d1-database/).
- Lines 56–74. Require an exact request, expected count and confirmed outcomes for the completion update. [www.sqlite.org](https://www.sqlite.org/lang_update.html).
- Lines 75–78. Distinguish sending a notice from delivery confirmation. [docs.aws.amazon.com](https://docs.aws.amazon.com/ses/latest/dg/monitor-sending-activity-using-notifications.html).

### tests/audit-privacy.test.mjs

- Lines 1–18. Verify consistent digests and preserve frozen source data. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 19–29. Check invalid inputs and collisions without exposing values. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 30–38. Observe single reads and skip inherited fields. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/getOwnPropertyDescriptor).
- Lines 39–44. Exercise known text patterns and clean output. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace).
- Lines 45–51. Require explicit inclusion of all three release assets. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 52–69. Execute the published audit schema and test both sides of the expiry threshold. [nodejs.org](https://nodejs.org/api/sqlite.html).
- Lines 70–93. Exercise missing, failed, cross-tenant and repeated completion attempts. [www.sqlite.org](https://www.sqlite.org/lang_update.html).

### package.json

- Lines 259–261. Check the utility and both references in the packed archive and run the copied example. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-pack).
