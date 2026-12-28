---
last_reviewed: 2026-12-21
superseded_by: null
name: "email-deliverability-implementation"
priority: 2
pack: "infra"
triggers:
  - "spf"
  - "dkim"
  - "dmarc"
  - "bimi"
  - "email dns"
  - "list-unsubscribe"
  - "postmaster"
  - "snds"
paths:
  - "concern:email"
---

# Email Deliverability — Implementation

Read `[[email-deliverability]]` first. Use the [SES records, DNS gate and unsubscribe examples](../reference/email-deliverability-implementation.md) with the approved sending identity.

## SPF and MAIL FROM

- With the default SES MAIL FROM, SES manages SPF on its domain. Verify aligned DKIM for DMARC.
- For custom MAIL FROM, dedicate a subdomain of the verified identity to bounces. Publish exactly one regional MX and one SPF policy there.
- Copy the values from SES. Use rejection on MX failure when the sender requires the custom identity. Verify the MAIL FROM status after propagation.
- Count nested SPF terms that cause DNS queries against the limit of ten. Review existing senders before merging policies. Avoid static snapshots of provider IPs.

## DKIM selection and rotation

- With Easy DKIM, publish all three generated CNAME pairs for the identity as DNS-only records. Check the region and signing hosted zone. SES manages rotation.
- If BYODKIM is necessary, use a 2048-bit RSA key within the supported 1024–2048 range. Protect private material in the approved secret store.
- Use a fresh selector and publish its public TXT value before switching. Confirm resolution, provider status and a valid signature on a seed message.
- Retain the prior public record through the delivery and retry window. Schedule key review every 180 days for self-managed identities.
- Switching from Easy DKIM to BYODKIM can interrupt signing while verification is pending. Plan a controlled cutover and rollback before changing modes.

## DMARC and brand indicators

1. Publish one DMARC TXT record with `p=none` and a monitored aggregate reporting address. Inventory authorized senders and correct alignment failures.
2. Move to `p=quarantine` after representative traffic passes. Monitor reports and delivery. RFC 9989 removed the percentage tag.
3. Move to `p=reject` when legitimate traffic is covered. Test subdomains and forwarded mail. Relaxed alignment accommodates a custom MAIL FROM subdomain.
4. For BIMI, use full enforcement with quarantine or reject and meet the receiving provider’s requirements. Validate the SVG Tiny PS logo and HTTPS certificate chain.

Gmail accepts a verified mark certificate or a common mark certificate. The verified checkmark requires a VMC. Yahoo also considers reputation and volume. Logo display is never guaranteed.

## One-click unsubscribe

- Choose one owner. SES subscription management overrides supplied headers. When the application manages opt-outs, omit SES list-management options.
- For SES-managed sends use one recipient per message, the correct contact list and topic, and the `{{amazonSESUnsubscribeUrl}}` placeholder for the visible link.
- For application-managed sends use an opaque recipient-and-list URL over HTTPS. Sign both `List-Unsubscribe` and `List-Unsubscribe-Post` with DKIM.
- Accept multipart and URL-encoded POSTs with exactly one `List-Unsubscribe=One-Click` field. Require no login, cookies, confirmation or redirect.
- Persist list suppression before acknowledging the request. Keep GET side-effect free. Test retries and database errors without sending real campaigns.

## Monitoring and release

- Run `node scripts/validate-email-auth.mjs` for the documented custom MAIL FROM profile. Verify the remaining delivery evidence in `[[email-deliverability]]`.
- Verify the domain in Google Postmaster Tools. Investigate at 0.08% complaints and pause at 0.10% as local guardrails.
- Use Microsoft SNDS only for authorized IP space. For shared SES pools use SES reputation metrics and provider feedback.
- Investigate unexpected complaints, bounces and trap hits before resuming bulk delivery. See `[[compliance]]`, `[[hono-api]]` and `[[secret-provisioning]]`.
