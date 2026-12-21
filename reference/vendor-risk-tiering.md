# Vendor risk implementation

Apply the two tiers and Cloudflare exception in `rules/vendor-risk-tiering.md`. Record assumptions at integration time and revisit them when the dependency gains access to more data or becomes essential to a workflow.

## Transactional mail service boundary

Use Amazon SES for transactional mail. Keep provider-specific calls in the service module. Inject a configured SES client and verified sender. The example uses the SES v2 API through the AWS SDK for JavaScript v3.

```typescript
import { SendEmailCommand, type SESv2Client } from '@aws-sdk/client-sesv2';

interface Notice {
  recipient: string;
  subject: string;
  text: string;
}

export async function submitNotice(client: SESv2Client, sender: string, notice: Notice) {
  const result = await client.send(new SendEmailCommand({
    FromEmailAddress: sender,
    Destination: { ToAddresses: [notice.recipient] },
    Content: {
      Simple: {
        Subject: { Data: notice.subject, Charset: 'UTF-8' },
        Body: { Text: { Data: notice.text, Charset: 'UTF-8' } },
      },
    },
  }));
  if (!result.MessageId) throw new Error('Mail acceptance unconfirmed');
  return { state: 'accepted', messageId: result.MessageId } as const;
}
```

- Pass validated, authorized data into the service. Keep credentials and sender selection out of recipient-controlled fields.
- Persist a business event ID before sending. Record acceptance against that ID. Track deliveries, bounces and complaints through provider events.
- A timeout can follow acceptance. Reconcile ambiguous submissions before retrying. Avoid sending the same message through another provider on an uncertain result.
- Test queueing and recovery during an outage. SendGrid is reserved for approved break-glass use. Keep suppression and consent state consistent.

## Vendor inventory for ARCHITECTURE.md

Include every dependency. Replace sample rows with the actual service, responsible team, measured swap estimate and last drill. Record unknown estimates as open work.

| Vendor | Tier | Replacement or recovery plan | Degraded operation |
| --- | --- | --- | --- |
| Cloudflare infrastructure | Load-bearing by design | Document the intentional platform exception and rehearse restoration | Serve cached reads where safe |
| Stripe | Load-bearing | Inventory recurring contracts and coordinate an approved migration with the provider | Pause new charges and reconcile outstanding operations |
| Amazon SES | Load-bearing | Verify sender identity, suppression transfer and event routing before cutover | Queue notices with an expiry policy |
| Analytics service | Replaceable if isolated | Time an event-schema replay and dashboard comparison | Continue core transactions without analytics |

For each load-bearing dependency outside the platform exception, include a short migration plan with a time estimate, dependencies, validation and rollback. Payment credentials require a provider-supported transfer. Ordinary customer CSV exports cannot substitute for one.

## Rotation calendar

Prefer temporary workload credentials and least privilege. For long-lived load-bearing secrets, apply the local maximum of 90 days or a shorter required interval. Respond to suspected exposure immediately.

```text
Service | Credential reference | Owner | Last rotation UTC | Next due UTC | Verification
Transactional mail | SES_SENDER_CREDENTIAL | messaging team | YYYY-MM-DD | YYYY-MM-DD | synthetic acceptance and old-key revocation
```

Record references only in the approved rotation calendar. Test replacement access, remove obsolete grants, verify revocation and retain sanitized evidence. Document automated renewal for temporary credentials.

See [SES acceptance](https://docs.aws.amazon.com/ses/latest/APIReference-V2/API_SendEmail.html), [sending events](https://docs.aws.amazon.com/ses/latest/dg/monitor-sending-activity.html) and [IAM practices](https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html).
