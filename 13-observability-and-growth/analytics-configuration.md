---
name: "Analytics Configuration"
description: "Choose permitted analytics destinations, define minimal events, wire navigation and consent, and verify delivery and suppression."
updated: "2026-12-14"
always-load: false
---

# Analytics Configuration

Start with the business decision and its denominator. Use [the observability skill](SKILL.md) for provider selection. Verify the installed adapter and account before changing settings.

## Instrumentation and ownership

- Route Worker errors, product events and eligible traces through `@theme.tools/telemetry`. Keep Sentry server-side and use the PostHog Cloud region selected for the application.
- Add GA4 through GTM for approved marketing needs. Keep Google Signals, replay and additional destinations off until individually reviewed.
- Use [the release policy](feature-flags-and-experiments.md) for flags. An optional analytics outage must leave the product usable.
- Document each event's trigger, responsible service, schema version, permitted fields, destination, reporting unit, retention and withdrawal behavior.

## Consent and startup

1. Separate required operational diagnostics from optional analytics. Resolve the current choice before starting any optional SDK, listener or server-side forwarding.
2. For a zero-transmission requirement, block the loader and tags until permission. Advanced consent mode can send cookieless pings. Memory persistence alone still allows transmission.
3. Establish default-denied Google consent before events. Include analytics and ad storage, ad user data and ad personalization. Update only the approved purposes on the user's choice before navigation.
4. Use the consent platform's supported GTM template APIs. A data layer event alone provides no access control. Check generated HTML, fallback frames and server-side tags too.
5. On withdrawal, stop listeners, disable optional capture and replay, discard pending optional events and clear optional identifiers according to policy. Recheck permission at delivery. Never backfill declined activity.

## Event dictionary

| Event | Emit once when | Allowed dimensions |
|---|---|---|
| `page_viewed` | A distinct screen becomes active | Route template, page category |
| `cta_clicked` | A named action is requested | Action code, slot |
| `form_submit` | A valid submission is attempted | Form code |
| `lead_stored` | The server commits the lead | Form code, channel |
| `signup:complete` | Account creation commits | Method code, plan code |
| `project_first_published` | The publication succeeds for the first time | Entry point |
| `payment_confirmed` | Reconciled billing state confirms payment | Currency and authorized amount fields |
| `search_performed` | Results return | Result count bucket |
| `error_displayed` | The interface shows a recoverable failure | Error code, route template |

- Use stable opaque first-party identifiers only when approved. Exclude search text, contacts, message bodies, error text, raw paths, titles, full referrers and query strings.
- Review automatic URL, referrer and device properties at the destination. A narrow custom payload cannot enforce the full transport policy.
- Preserve historical reports through a dated mapping from old event names. Translate names per destination, for example `signup:complete` to GA4 `sign_up`. Prevent parallel legacy sends.

## Intent payload example

Pass only the current consent decision and known action codes. This adapter prepares one local event. The caller selects a single sender per destination.

```js
export function intentEvent(permitted, input) {
  if (permitted !== true || !input) return null;
  const { action, slot } = input;
  if (!['phone_click', 'direction_click', 'booking_click', 'chat_click', 'review_click'].includes(action)) return null;
  if (!['hero', 'nav', 'footer', 'contact'].includes(slot)) return null;
  return { event: action, slot };
}
```

- Send the permitted record to the existing data layer with one push containing the event and its dimensions. Configure tags to read only their event's fields.
- Use one PostHog owner. If the Worker sends the event, omit a second GTM or browser capture. Persist confirmed outcomes with a stable deduplication key.
- Keep click events independent of completion events. Retries of one write share an operation key. A distinct user action receives a new key.

## Navigation, scroll and replay

- For browser capture, review SDK defaults and remote settings. Start with autocapture, automatic page events and replay disabled. Prefer explicit measurement.
- Choose one GA4 page view source for initial load and history changes. Check enhanced measurement before adding manual views, scrolls or form events.
- On each confirmed navigation reset milestone state and remove old listeners. Count each crossed 25, 50, 75 and 100 percent threshold once per screen.
- Use scrollable distance as the denominator. Skip documents without a scroll range, clamp overscroll and recalculate after layout changes.
- If replay is separately approved, exclude private surfaces, mask text, inputs and attributes, and inspect captured test sessions. Check network and console capture separately.
- Reset identity on logout and tenant changes. Verify that the next account cannot inherit the previous person's attribution.

## Setup and verification

1. Verify the destination project, region, sampling, retention and approved environment. Use the site's nonce-aware GTM integration and allow only required destinations under its content policy.
2. Verify denied, granted, withdrawn and reloaded states. Inspect actual requests, optional storage and destination events with synthetic inputs.
3. Exercise initial navigation, back and forward, a repeated render, a failed submission and a successful retry. Expect one view per screen transition and one committed outcome.
4. Compare GA4 DebugView and PostHog activity against the approved event map. Reconcile duplicate senders, blocked tags and sampling before trusting funnel reports.
5. Independently test [Worker tracing](workers-tracing-otlp.md) and [Sentry alert routing](sentry-alert-rules.md). Confirm the release ID and scrubbed payload at the destination.

See [activation cohorts](activation-funnel.md) and [conversion metrics](conversion-optimization.md). Keep payment confirmation in the billing integration.
