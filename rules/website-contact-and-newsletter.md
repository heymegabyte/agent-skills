---
pack: "website-build"
name: "website-contact-and-newsletter"
priority: 3
triggers: ["contact form", "newsletter signup", "newsletter sign-up", "newsletter capture", "email signup form"]
---

# Website Contact Form & Newsletter Capture (every build)

Every website/app build ships a reachable contact form AND a newsletter signup, both built from `@theme.tools` and wired to the estate's shared capabilities. Company-bound notifications default to the estate notify address. (Brian directive, bricklabor.com 2026-12-24.)

Cross-links: [[theme-tools-first-storage]] · [[theme-tools-canonical-components]] · [[feature-expansion-mandate]] · [[website-build-doctrine]] · [[email-deliverability]] · [[cloudflare-native-provisioning]].

## Company notify address (the estate default)

- Company-bound email (contact-form, booking/operator alerts, anything the business must respond to or know about) defaults to **`hey@megabyte.space`** unless the project explicitly sets its own.
- Route it through a worker var, never hard-coded: `CONTACT_EMAIL` (contact form) + `OPERATOR_ALERT_EMAIL` (booking/operator alerts). Flip the recipient var — do NOT change the `SES_FROM_EMAIL` sender.
- The SES/Resend From stays a VERIFIED sending domain (the site's own domain). Only the recipient is the company address. Sending to any external inbox requires the rail out of sandbox.

## Contact form (every site)

- Place a full contact form in the appropriate location — a dedicated `/contact` route PLUS a footer/CTA entry point. Fields: name, email, phone, message (+ optional photos).
- Turnstile-guarded, Zod-validated server-side; persist each submission (`contact_submissions`) and upload any attachments to R2. On submit, email the company notify address.
- Build it from the shared `@theme.tools` contact component (field-service `ContactPage` / `@theme.tools/forms`), never a per-site hand-roll.

## Booking / transactional notifications

- Any booking/order/lead event emails the company notify address (operator alert). "The next booking emails the company" is a standing requirement, not a nice-to-have.
- The company is a recipient/BCC on transactional confirmations it should know about; the customer still receives their own copy.

## Newsletter signup (every site)

- Ship a newsletter/subscribe input. Store subscribers via theme.tools' MANAGED list capability (`@theme.tools/*` newsletter/forms engine) — never a per-site unmanaged table or a hand-rolled store.
- Double opt-in + one-click unsubscribe + consent timestamp. Honor consent/region policy before any send.

## theme.tools maximal leverage (reaffirm — already enforced estate-wide)

- Every website is a THIN consumer of `@theme.tools/*`: the contact form, newsletter capture, and all reusable UI/engines come from theme.tools; the repo supplies only routes, bindings, content, and config.
- When a needed capability is missing, EXTEND theme.tools (add/improve the package + changeset, land on `main`, publish) and consume it — never re-implement per site. Canonical doctrine: [[theme-tools-first-storage]], [[theme-tools-canonical-components]], [[theme-tools-consumer-shell-and-json-render]].

## Verify

- Contact form reachable from the homepage + `/contact`; a real submission returns 200, persists, and delivers to the company notify address (confirm receipt, not just a `200`).
- Newsletter signup persists through the theme.tools managed list (not a local table); unsubscribe works.
- `CONTACT_EMAIL` / `OPERATOR_ALERT_EMAIL` resolve to the company address in the DEPLOYED worker (`wrangler deploy` summary or runtime), not just in source.
