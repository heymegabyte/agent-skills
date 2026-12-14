---
name: "Conversion Optimization"
description: "Define cohort conversion and churn, improve accessible signup and cancellation flows, and distinguish local intent from confirmed outcomes."
version: "2.1.0"
updated: "2026-12-14"
---

# Conversion Optimization

## Decision loop

1. Reconcile instrumentation with [analytics configuration](analytics-configuration.md). Baseline a complete observation window by source, product and release.
2. Identify a specific obstacle through journey evidence. Define the change, target population, primary outcome and acceptable effects on support, accessibility and retention.
3. Follow [the experiment design](feature-flags-and-experiments.md). Predeclare a stopping rule and minimum detectable effect. A fixed traffic count cannot guarantee precision.
4. Inspect assignment balance, missing data and guardrails before interpreting lift. Record an inconclusive result when the interval permits both meaningful harm and benefit.

## Rates and denominators

Count distinct eligible units with a completed observation window. A converted unit must belong to the measured population. Use the same identity and inclusion rules on both sides.

```js
export function conversionRate(converted, eligible) {
  if (![converted, eligible].every(Number.isSafeInteger) || converted < 0 || converted > eligible) {
    throw new RangeError('Expected a subset of the eligible cohort');
  }
  return eligible === 0 ? null : converted / eligible;
}
```

- Signup rate uses linked visitors who registered divided by eligible visitors. Report the share with unknown linkage separately.
- Trial conversion uses trials with a verified first payment divided by all eligible trials started in the same cohort.
- [Activation](activation-funnel.md) counts mature signups reaching the defined value event within the specified period.
- Customer churn uses opening customers lost during the period divided by customers at its start. Define reactivation and cancellation timing before counting.
- Gross recurring revenue churn uses lost and contracted recurring revenue from opening accounts divided by opening recurring revenue. Exclude expansion and new revenue.
- Acquisition cost divides attributable acquisition spend by newly acquired paying customers. For lifetime value, state horizon, margin and retention assumptions using consistent units.
- Report both counts, rates and uncertainty. A move from 4% to 5% is one percentage point or 25% relative growth. Relative lift from zero is undefined.

## Pricing and access

- Use verified amounts, currency, renewal interval, trial terms and eligibility. Show the amount due today and future recurring charges before confirmation.
- Compare equivalent terms. Annual savings equal twelve monthly charges minus the annual charge for the same coverage. Show any material differences.
- Use real, attributable proof. Explain a recommended plan in text. Preserve comparison semantics, reading order, focus visibility and operability at narrow widths.
- Explain actual entitlements and remaining usage at a paywall. Enforce access before returning paid content. Keep the current plan usable after dismissal.
- Use honest deadlines and optional upgrades. Exclude fabricated scarcity, guilt-based copy, forced continuity and preselected paid extras.

## Signup and forms

- Use the application's supported sign-in options. Keep first sign-in distinct from account creation. Collect only required details and defer optional profile fields.
- Give each control a visible label and an appropriate autocomplete token. Provide field-level guidance and submit-time validation on the server.
- Preserve valid input after errors. Identify affected fields, link the summary to them and announce status changes. Avoid disclosing private account information.
- Keep progress visible through retries. Confirm success after durable acceptance. Offer a direct path to the first meaningful task.
- Test keyboard navigation, screen reader announcements, touch, zoom, slow responses, duplicate submissions and recovery using an approved test account.

## Cancellation and recovery

- Keep cancellation available without a mandatory survey or retention offer. State the effective date, remaining access and any final charge. Provide confirmation.
- Use the configured Stripe portal or supported billing flow. Verify the resulting subscription state. Distinguish scheduled cancellation from access ending.
- Inspect actual retry settings and payment-method eligibility. Handle non-retryable failures with a clear payment update path. Avoid duplicate retry schedules.
- Use Amazon SES for authorized transactional messages. Use Listmonk for eligible bulk campaigns. Check preferences and suppression immediately before dispatch.

## Local business journeys

| Intent | Confirmed outcome when evidence exists |
|---|---|
| `phone_click` | Connected call or qualified lead |
| `direction_click` | Independently verified visit |
| `form_submit` | `lead_stored` after persistence |
| `booking_click` | Verified reservation |
| `chat_click` | Conversation started |
| `review_click` | Provider-confirmed review where available |

- Use the allowlisted intent adapter. Exclude telephone numbers, destinations, message text and raw address fields. Keep call tracking subject to a separate privacy review.
- Treat a menu download, coupon click or social link as engagement. Visitors can book directly without scrolling or viewing a menu.
- Count each eligible visitor once per outcome and window. When external confirmation is unavailable, label the result as intent. Report unattributed outcomes separately.
- Compare like-for-like weekdays and traffic sources. Show sample sizes and release changes beside the trend. Verify a reported drop against actual bookings before intervening.
