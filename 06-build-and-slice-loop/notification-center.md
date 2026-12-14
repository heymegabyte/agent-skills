---
name: "Notification Center"
version: "3.1.0"
updated: "2026-12-14"
description: "Build a psnotify inbox with scoped unread totals, stable history, read and archive actions, accessible React controls, delivery preferences and grouped alerts."
---

# Notification center

## Choose useful events

Follow the [notification policy](../rules/notifications-email-webhooks-supervisor.md) for returning users. Identify a concrete next step for each alert. Keep transient form feedback in the current view. A static marketing page rarely needs a personal inbox.

Use the shared `@theme.tools/notifications` integration for psnotify. Validate the event type, occurrence ID, organization, recipient, feature slug and template fields with Zod. Use a different occurrence ID for each new transition, retaining it on retries.

| Transition | Category | Useful destination |
| --- | --- | --- |
| Build failed | Operations | Build details and recovery |
| Donation milestone reached | Milestones | Campaign progress |
| Draft published | Content | Published article |
| Member invited | Account | Invitation details |

## Durable inbox

Route each authorized organization and recipient pair to one SQLite-backed Durable Object. Keep the append-only log inside psnotify. The following small-inbox model illustrates the adapter contract. Confirm the installed service’s actual methods before integration.

```sql
CREATE TABLE inbox (
  seq INTEGER PRIMARY KEY,
  occurrence TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  created_ms INTEGER NOT NULL
) STRICT;
CREATE TABLE reads (seq INTEGER PRIMARY KEY) STRICT;
CREATE TABLE archives (seq INTEGER PRIMARY KEY) STRICT;
CREATE TABLE cutoffs (seq INTEGER PRIMARY KEY) STRICT;
CREATE VIEW visible AS
SELECT i.*, (r.seq IS NULL AND i.seq > COALESCE((SELECT MAX(seq) FROM cutoffs), 0)) AS unread
FROM inbox AS i LEFT JOIN reads AS r ON i.seq = r.seq
WHERE NOT EXISTS (SELECT 1 FROM archives AS a WHERE a.seq = i.seq);
```

Bind the occurrence ID, event type, display title and epoch milliseconds. Keep sequence numbers server-assigned. Compare the original event on replay and flag conflicting reuse of an ID.

```sql
INSERT INTO inbox(occurrence, kind, title, created_ms)
VALUES (?, ?, ?, ?) ON CONFLICT(occurrence) DO NOTHING;
```

Record read and archive actions separately. Both accept an existing inbox sequence. Retrying an action leaves the same state.

```sql
INSERT INTO reads SELECT seq FROM inbox WHERE seq = ? ON CONFLICT(seq) DO NOTHING;
```

```sql
INSERT INTO archives SELECT seq FROM inbox WHERE seq = ? ON CONFLICT(seq) DO NOTHING;
```

For “Mark all read” bind the earlier snapshot’s `through` value. Label this action as applying to the whole inbox, including other pages. Use individual markers for selected rows.

```sql
INSERT INTO cutoffs SELECT seq FROM inbox WHERE seq = ? ON CONFLICT(seq) DO NOTHING;
```

Bind the last returned sequence or null, then 1 for unread only or 0 for all visible history. Reset the cursor on filter changes. Bind validated inputs in the storage API.

```sql
WITH options AS (SELECT ? AS before_seq, ? AS unread_only)
SELECT v.* FROM visible AS v CROSS JOIN options AS o
WHERE (o.before_seq IS NULL OR v.seq < o.before_seq)
  AND (o.unread_only = 0 OR v.unread = 1)
ORDER BY v.seq DESC LIMIT 20;
```

Read the page and summary in one synchronous storage transaction. Keep external calls outside it. The badge uses the whole inbox. Profile large histories and reconcile any maintained totals against this query.

```sql
SELECT (SELECT COUNT(*) FROM visible WHERE unread = 1) AS unread,
       (SELECT COALESCE(MAX(seq), 0) FROM inbox) AS through;
```

## Hono and React integration

Resolve membership on the server for every route. Mount under `/api/notifications` and validate parameters, query and JSON bodies. Use a stable object name per recipient. The client reader below only publishes the latest completed request.

```js
export function inboxKey(orgId, userId) {
  if (![orgId, userId].every(id => typeof id === 'string' && id.trim())) {
    throw Error('Missing inbox scope');
  }
  return JSON.stringify([orgId, userId]);
}

export function channels(preferences, category, pushReady) {
  const choice = preferences[category];
  return ['inApp', 'push', 'email'].filter(channel =>
    choice?.[channel] === true && (channel !== 'push' || pushReady === true));
}

export function reader(publish) {
  let current = 0;
  let closed = false;
  return {
    async refresh(load) {
      if (closed) return;
      const request = ++current;
      try {
        const snapshot = await load();
        if (!closed && request === current) publish(snapshot);
      } catch (error) {
        if (!closed && request === current) throw error;
      }
    },
    dispose() { closed = true; },
  };
}
```

- `GET /` returns items, the next cursor, unread total and cutoff. Reject non-success HTTP responses and invalid envelopes before publishing a snapshot.
- `POST /:seq/read`, `POST /:seq/archive` and `POST /read-all` return the confirmed result. Refresh on success. Preserve the last good state and show a retry on failure.
- Use a React 19 effect per inbox and filter. Dispose the reader, cancel requests and remove timers and subscriptions on cleanup. Clear old content immediately when the account changes.
- Refresh on open, reconnect or a change signal. Pause background polling on hidden tabs. Schedule the next poll after the previous one settles.

## Accessible bell and history

Use `@theme.tools/ui` disclosure controls with a named button, `aria-expanded` and a labelled panel. Show the exact unread total in the accessible name even when the badge displays “99+”. Keep archive and read buttons separate from destination links.

Provide “All” and “Unread” filters and a keyboard-accessible “Load more” control. Distinguish loading, empty, caught up, offline and error states. Announce action outcomes once with a status region. Move focus logically after removing a row.

## Preferences, push and email

- Group switches by category with visible labels. Validate and merge only the submitted channel fields in `PATCH /preferences`. Show the saved values after confirmation.
- Resolve effective choices in psnotify at delivery time. Include master switches, opt-outs and channel eligibility before calling `channels`. Keep the activity ledger independent of optional delivery.
- Offer push after a useful event. Check browser support and secure context availability. On supported iOS and iPadOS devices explain Home Screen installation requirements.
- Request permission from an explicit user action. Respect denial and dismissal. Check the active service worker, reconcile an existing subscription and offer a direct subscribe action if required.
- Confirm registration with the shared adapter before showing “Enabled”. On opt-out disable delivery, reconcile the subscription and retain other users’ device choices. Handle expired subscriptions and unsupported browsers.
- Use Amazon SES for permitted transactional email and Listmonk for bulk subscriptions. Monitor acceptance, delivery and bounce separately. Push failure alone grants no email permission.

## Digest and verification

Group by recipient scope, category and closed time window. Store unique event IDs and a durable pending delivery per channel. Recheck preferences before sending. On an ambiguous provider result reconcile prior attempts before retrying. Durable Object alarms may run more than once.

Test replay, simultaneous arrivals, delayed refreshes and account switches. Confirm keyboard focus, permission decline, an offline mutation and digest opt-out before dispatch. Record hosted provider outcomes separately from local fixtures.
