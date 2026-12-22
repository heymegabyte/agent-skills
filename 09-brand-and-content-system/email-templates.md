---
name: "Email Templates"
version: "1.1.0"
updated: "2026-12-21"
description: "Branded HTML transactional email: dark gradient header, clean body, dark mode. Contact confirmations, newsletter welcome, donation receipts. Amazon SES transactional mail and Listmonk campaigns."
---

# Email Templates

## Design Principles (Source: Litmus, Really Good Emails)

- **Dark mode support** — emails must look great in both light and dark email clients
- **Max width: 560px** — house target, test narrow screens
- **System fonts** — `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`
- **Single-column** — simplest, most reliable across email clients
- **Minimal images** — email clients often block images by default
- **Text-first** — key information must be readable without images loading

## Template Structure

```
┌─────────────────────────────┐
│  Dark gradient header (#060610 → #0a0a1a)  │
│  Logo (center, max 120px wide)              │
├─────────────────────────────┤
│  White body (padding: 32px)                 │
│  Content (16px, line-height: 1.6)          │
│  CTA button (brand gradient, centered)     │
├─────────────────────────────┤
│  Light footer (#f5f5f5)                    │
│  Unsubscribe link + address                │
└─────────────────────────────┘
```

## Base HTML Template

This shell is for transactional mail. Replace example values with approved sender data. Inline critical styles, escape inserted text and allow only trusted absolute HTTPS destinations. Use [Listmonk](../13-observability-and-growth/email-marketing-and-listmonk.md) for marketing with the required visible opt-out, address and signed headers.

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <title>Email Subject</title>
  <style>
    :root { color-scheme: light dark; }
    body { margin: 0; padding: 0; background: #f0f0f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .wrapper { max-width: 560px; margin: 0 auto; }
    .header { background: #060610; background: linear-gradient(135deg, #060610, #0a0a1a); padding: 24px; text-align: center; border-radius: 12px 12px 0 0; }
    .header img { max-width: 120px; height: auto; }
    .body { background: #ffffff; padding: 32px; font-size: 16px; line-height: 1.6; color: #333333; }
    .body h1 { font-size: 22px; color: #060610; margin-top: 0; }
    .cta { display: inline-block; background: #00E5FF; background: linear-gradient(135deg, #00E5FF, #50AAE3); color: #060610; font-weight: 600; padding: 14px 32px; border-radius: 8px; text-decoration: none; margin: 16px 0; }
    .divider { border: none; border-top: 1px solid #50AAE3; margin: 24px 0; opacity: 0.3; }
    .footer { background: #f5f5f5; padding: 20px 32px; font-size: 12px; color: #50505a; text-align: center; border-radius: 0 0 12px 12px; }
    .footer a { color: #005d80; }
    /* Dark mode */
    @media (prefers-color-scheme: dark) {
      body { background: #1a1a2e !important; }
      .body { background: #0f0f1f !important; color: #e0e0e5 !important; }
      .body h1 { color: #f0f0f5 !important; }
      .footer { background: #060610 !important; color: #dddded !important; }
      .footer a { color: #00E5FF !important; }
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <img src="https://example.org/logo.png" alt="Brand Name">
    </div>
    <div class="body">
      <!-- Content here -->
    </div>
    <div class="footer">
      <p>Brand Name — support@example.org</p>
      <p><a href="https://example.org/privacy">Privacy</a></p>
    </div>
  </div>
</body>
</html>
```

## Email Types

### 1. Contact Form Confirmation

**Subject:** "Got it — we'll be in touch"

```
Hi {{name}},

Thanks for reaching out. We received your message and will get back to you shortly.

Reference: {{case_reference}}

If this is urgent, reply directly to this email.

Best,
{{support_team}}
```

### 2. Newsletter Welcome

Send after the relevant list confirms opt-in.

**Subject:** "You're in 🎉"

```
Welcome to the [Brand] newsletter.

Here's what to expect:
- Updates on our mission and impact
- New features and improvements
- Stories from the community

No spam. Unsubscribe anytime.

[CTA: Visit Our Site]
```

### 3. Donation Receipt

**Subject:** "Thank you — here's your receipt"

```
Thank you for your generous donation of {{formatted_amount}}.

Date: {{date}}
Transaction ID: {{transaction_id}}
Recipient organization: {{organization}}

Thank you for your support.
```

Use verified payment status, amount and currency. Keep a payment receipt separate from a charitable acknowledgment. Never promise deductibility. For a US acknowledgment verify the organization, contribution details and any goods or services supplied against [IRS requirements](https://www.irs.gov/charities-non-profits/charitable-organizations/charitable-contributions-written-acknowledgments).

### 4. Volunteer Signup

**Subject:** "Welcome aboard"

```
We received your volunteer application.

Next steps:
1. Look for scheduling details by {{verified_reply_date}}
2. Bring: comfortable clothes and a willingness to help
3. Location: [address]

Questions? Reply to this email.
```

### 5. Goal Reached Celebration

Use the subscribed audience and confirmed totals in the campaign currency.

**Subject:** "We did it! Goal reached."

```
Thanks to people like you, we've reached our {{formatted_goal}} goal!

{{raised}} raised from {{donor_count}} supporters.

This means [specific impact statement].

[CTA: See the Impact]
```

## Sending through Amazon SES

Verify the identity and sending region, suppression state and purpose. Use a scoped sender role. Never accept arbitrary sender headers from the caller. Build [SES v2 SendEmail](https://docs.aws.amazon.com/ses/latest/APIReference-V2/API_SendEmail.html) input from validated server data.

```typescript
interface Mail {
  from: string;
  recipient: string;
  subject: string;
  html: string;
  text: string;
}

export function transactionalInput(mail: Mail) {
  if ([mail.subject, mail.from, mail.recipient].some(value => /[\r\n]/.test(value))) {
    throw new Error('Invalid mail header');
  }
  const part = (Data: string) => ({ Data, Charset: 'UTF-8' });
  return {
    FromEmailAddress: mail.from,
    Destination: { ToAddresses: [mail.recipient] },
    Content: { Simple: {
      Subject: part(mail.subject),
      Body: { Html: part(mail.html), Text: part(mail.text) },
    } },
  };
}
```

Persist the event key before dispatch. Record provider acceptance separately from delivery. Investigate ambiguous timeouts before retrying. Exercise bounce and complaint handling with the [mailbox simulator](https://docs.aws.amazon.com/ses/latest/dg/send-email-simulator.html) only in an authorized environment.

## Testing Checklist

- [ ] Renders correctly in Gmail (web + mobile)
- [ ] Renders correctly in Apple Mail
- [ ] Dark mode displays properly
- [ ] Logo loads (and email is readable without it)
- [ ] CTA button is tappable on mobile (min 44px height)
- [ ] For subscribed mail, verify visible opt-out and one-click headers against [sender policy](../rules/email-deliverability.md)
- [ ] Links are absolute URLs (not relative)
- [ ] No broken images
- [ ] Subject line <50 characters
- [ ] Preview text is meaningful (not "View in browser")
