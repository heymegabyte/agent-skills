## Scope and evidence

The DNS validator checks a dedicated SES profile against trusted configuration. The application-managed suppression path uses opaque links and a single database statement. Neither offline check proves inbox placement or live provider status.

### rules/email-deliverability.md

- Lines 1–23. Keep both delivery paths on SES. [docs.aws.amazon.com](https://docs.aws.amazon.com/ses/latest/dg/sending-email-subscription-management.html).
- Lines 24–25. Count Gmail volume at the primary domain. [support.google.com](https://support.google.com/mail/answer/14229414?hl=en).
- Lines 26–26. Avoid a fixed Yahoo cutoff. [senders.yahooinc.com](https://senders.yahooinc.com/faqs/).
- Lines 27–29. Distinguish Outlook policy and actual errors. [techcommunity.microsoft.com](https://techcommunity.microsoft.com/blog/microsoftthreatprotectionblog/strengthening-email-ecosystem-outlook%E2%80%99s-new-requirements-for-high%E2%80%90volume-senders/4399730/replies/4400991).
- Lines 30–35. Check identity alignment. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9989.html).
- Lines 36–39. Require both signed fields. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8058.html).
- Lines 40–41. Separate link lifetime from processing time. [www.ftc.gov](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business).
- Lines 42–42. Monitor complaints by network. [senders.yahooinc.com](https://senders.yahooinc.com/best-practices/).
- Lines 43–55. Verify a representative delivery before rollout. [support.google.com](https://support.google.com/a/answer/81126?hl=en).

### rules/email-deliverability-implementation.md

- Lines 1–23. Scope setup by sending identity. [docs.aws.amazon.com](https://docs.aws.amazon.com/ses/latest/dg/creating-identities.html).
- Lines 24–27. Require the regional feedback destination. [docs.aws.amazon.com](https://docs.aws.amazon.com/ses/latest/dg/mail-from.html).
- Lines 28–30. Account for nested SPF lookups. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc7208.html).
- Lines 31–32. Copy Easy DKIM records exactly. [docs.aws.amazon.com](https://docs.aws.amazon.com/ses/latest/dg/creating-identities.html).
- Lines 33–38. Bound self-managed key size and plan cutovers. [docs.aws.amazon.com](https://docs.aws.amazon.com/ses/latest/dg/send-email-authentication-dkim-bring-your-own.html).
- Lines 39–43. Retire percentage-based enforcement. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9989.html).
- Lines 44–47. Accept common or verified certificates. [workspaceupdates.googleblog.com](https://workspaceupdates.googleblog.com/2024/09/gmail-additional-bimi-protections.html).
- Lines 48–51. Choose one link owner. [docs.aws.amazon.com](https://docs.aws.amazon.com/ses/latest/dg/sending-email-subscription-management.html).
- Lines 52–55. Support both POST encodings. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8058.html).
- Lines 56–59. Set local intervention thresholds. [support.google.com](https://support.google.com/mail/answer/14229414?hl=en).
- Lines 60–61. Limit monitoring to authorized IPs. [substrate.office.com](https://substrate.office.com/ip-domain-management-snds/snds).

### reference/email-deliverability-implementation.md

- Lines 1–7. Use DNS-only delegation. [developers.cloudflare.com](https://developers.cloudflare.com/dns/manage-dns-records/reference/proxied-dns-records/).
- Lines 8–15. Check the dedicated subdomain. [docs.aws.amazon.com](https://docs.aws.amazon.com/ses/latest/dg/mail-from.html).
- Lines 16–18. Use enforcement stages without percentages. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9989.html).
- Lines 19–23. Host the mark and certificate. [workspaceupdates.googleblog.com](https://workspaceupdates.googleblog.com/2024/09/gmail-additional-bimi-protections.html).
- Lines 24–46. Validate supplied regional DKIM data. [docs.aws.amazon.com](https://docs.aws.amazon.com/ses/latest/APIReference-V2/API_DkimAttributes.html).
- Lines 47–62. Keep separate TXT records distinct. [nodejs.org](https://nodejs.org/api/dns.html).
- Lines 63–79. Check the actual DMARC policy tag. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9989.html).
- Lines 80–90. Fail closed if the CLI cannot run. [nodejs.org](https://nodejs.org/api/esm.html).
- Lines 91–94. Avoid conflicting subscription management. [docs.aws.amazon.com](https://docs.aws.amazon.com/ses/latest/dg/sending-email-subscription-management.html).
- Lines 95–109. Keep durable mappings and list-scoped keys. [developers.cloudflare.com](https://developers.cloudflare.com/d1/worker-api/prepared-statements/).
- Lines 110–124. Keep opaque tokens out of the database. [developers.cloudflare.com](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/).
- Lines 125–137. Require one parsed form entry. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Request/formData).
- Lines 138–150. Acknowledge only returned writes. [www.sqlite.org](https://www.sqlite.org/lang_returning.html).
- Lines 151–154. Pass the native Request through Hono. [hono.dev](https://hono.dev/docs/api/request).
- Lines 155–160. Include both fields in the signed message. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8058.html).
- Lines 161–163. Preserve link lifetime and suppression. [www.ftc.gov](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business).

### tests/email-delivery.test.mjs

- Lines 1–25. Exercise the shipped reference directly. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).
- Lines 26–48. Test TXT record boundaries. [nodejs.org](https://nodejs.org/api/dns.html).
- Lines 49–73. Reject missing or inconsistent sender records. [docs.aws.amazon.com](https://docs.aws.amazon.com/ses/latest/dg/creating-identities.html).
- Lines 74–107. Exercise list-specific suppression using local SQLite. [nodejs.org](https://nodejs.org/api/sqlite.html).
- Lines 108–123. Execute the standalone entry without credentials. [nodejs.org](https://nodejs.org/api/esm.html).

### package.json

- Lines 158–158. Include the referenced document in the installed package. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).
