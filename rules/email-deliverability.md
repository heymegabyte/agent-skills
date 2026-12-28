---
last_reviewed: 2026-12-21
superseded_by: null
name: "email-deliverability"
priority: 3
pack: "infra"
triggers:
  - "email"
  - "resend"
  - "transactional email"
  - "smtp"
  - "bounce"
  - "deliverability"
  - "list-unsubscribe"
paths:
  - "concern:email"
---

# Email Deliverability

Apply these checks before enabling a sender or changing its domain, templates or transport. Use Amazon SES for transactional mail and Listmonk through SES for bulk campaigns.

## Identify the recipient network

- Personal Gmail counts roughly 5,000 messages within 24 hours across the same primary domain. Once classified as bulk, the sender retains that status.
- Yahoo sets no public numeric bulk threshold. Treat its bulk requirements as the baseline for subscribed mail.
- Microsoft’s high-volume requirements apply above 5,000 messages a day to consumer Outlook addresses including Hotmail and Live.
- Delivery failures can include temporary deferrals, spam placement and permanent rejection. Inspect the actual SMTP response and message authentication results.

## Authenticate every sending path

- Apply the bulk baseline from launch. Require passing SPF and DKIM, a DMARC policy and alignment of at least one passing identifier with the visible From domain.
- Prefer SES Easy DKIM. Use identity-specific records for each region. Verify custom MAIL FROM when used.
- Begin with DMARC monitoring and progress to enforcement after verifying legitimate senders. See `[[email-deliverability-implementation]]`.

## Separate subscribed mail from transactional mail

- Classify every template. Keep receipts and password resets transactional. Treat promotional content as marketing even when mixed into an operational message.
- For every marketing or subscription send include a visible unsubscribe link and exactly one each of `List-Unsubscribe` and `List-Unsubscribe-Post`.
- Verify that one passing DKIM signature covers both headers. Honor opt-outs immediately, within 48 hours at the latest under this policy.
- For US commercial mail keep the mechanism available for at least 30 days after sending. Preserve opt-outs across imports and retries.
- Monitor complaints by provider. Aim below 0.1% in Google Postmaster Tools and avoid 0.3% or more. Yahoo requires below 0.3% and uses inbox deliveries.

## Release evidence

- Run the scoped DNS check and verify provider identity status. Test each send path with an authorized seed inbox.
- Record redacted authentication results, header coverage, opt-out persistence and proof that the next campaign skips the suppressed address.
- Fail the release on missing evidence. Check bounces and complaints after rollout and pause affected sends on anomalies.

## See

- `[[notifications-email-webhooks-supervisor]]` for transactional delivery and provider events
- `[[secret-provisioning]]` for scoped provisioning
- `[[website-page-and-site-gates]]` for form delivery
- `13-observability-and-growth` for Listmonk campaigns
