---
name: "User Feedback Collection"
description: "Collect private ratings in D1, moderate opt-in testimonials and measure recommendation surveys by cohort with PostHog."
updated: "2026-12-14"
---

# User feedback collection

Keep private feedback, public endorsements and recommendation surveys separate. A five-star rating gives no permission to publish a comment.

## In-app widget

- Gate the trigger with `show_feedback_widget` on eligible pages. Start disabled and test an explicit enabled cohort.
- Compose the React form with `@theme.tools/ui`. Open a named dialog from “Give feedback”, contain keyboard focus, support Escape and restore focus to the trigger.
- Use a fieldset with the legend “How was checkout?” and five labelled radio inputs sharing one name. Give each a numeric value and accessible label such as “4 of 5”.
- Label the optional comment, limit it to 1,000 UTF-16 code units and explain who will see it. Exclude private fields from replay and analytics.
- Generate one opaque ID per submission. Disable repeat sends while saving. On timeout retain the draft and retry unchanged with the same ID. Announce errors and success.

## D1 records

Apply this schema to a fresh fixture. For an existing database, inspect legacy rows and migrate explicitly. Leave old private comments private.

```sql
CREATE TABLE feedback (
  site TEXT NOT NULL, actor TEXT NOT NULL, id TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL CHECK (length(comment) <= 1000),
  page TEXT NOT NULL CHECK (page IN ('home','checkout','account')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (site, actor, id)
) STRICT;
CREATE TABLE testimonials (
  site TEXT NOT NULL, id TEXT NOT NULL,
  author TEXT NOT NULL CHECK (length(trim(author)) BETWEEN 1 AND 100),
  quote TEXT NOT NULL CHECK (length(trim(quote)) BETWEEN 1 AND 500),
  permission INTEGER NOT NULL DEFAULT 0 CHECK (permission IN (0,1)),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','withdrawn')),
  CHECK (status <> 'approved' OR permission = 1),
  PRIMARY KEY (site, id)
) STRICT;
```

## Submission and scoring functions

For `POST /api/feedback`, derive the site and actor from current membership. Parse JSON with Hono and a strict Zod object, rejecting invalid input with 400. Pass only the four form fields to `save`.

Use a primary D1 binding or one D1 session for both statements. Convert the returned status to an HTTP response. A conflict requires reviewing the original submission. Propagate database failures without reporting success.

```js
export async function save(db, site, actor, body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 400;
  const { id, rating, comment = '', page } = body;
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(id)) return 400;
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return 400;
  if (typeof comment !== 'string' || comment.length > 1000 || comment.includes('\0')) return 400;
  if (!['home', 'checkout', 'account'].includes(page)) return 400;
  const inserted = await db.prepare(
    'INSERT INTO feedback(site,actor,id,rating,comment,page) VALUES(?,?,?,?,?,?) ' +
    'ON CONFLICT(site,actor,id) DO NOTHING RETURNING id'
  ).bind(site, actor, id, rating, comment, page).first();
  if (inserted) return 201;
  const row = await db.prepare(
    'SELECT rating,comment,page FROM feedback WHERE site=? AND actor=? AND id=?'
  ).bind(site, actor, id).first();
  return row?.rating === rating && row.comment === comment && row.page === page ? 200 : 409;
}

export function nps(scores) {
  if (!scores.length) return null;
  let balance = 0;
  for (const score of scores) {
    if (!Number.isInteger(score) || score < 0 || score > 10) throw Error('Invalid score');
    balance += score >= 9 ? 1 : score <= 6 ? -1 : 0;
  }
  return 100 * balance / scores.length;
}
```

## Testimonial collection and moderation

- At `/feedback`, preview the exact public quote and attribution. Require a separate unchecked permission box. Record the grant time, wording and version in the consent history.
- For `POST /api/testimonial`, trim and validate both strings, verify the grant and insert a pending record. Ignore client moderation decisions.
- In `/admin/feedback`, restrict each queue to authorized reviewers for the current site. Show private ratings by date and page. Keep testimonial decisions in a separate queue.
- Verify authenticity and any required disclosures. Record the reviewer, decision and reason. Require new permission and review after editing a quote.
- Bind the site and quote ID to this approval statement. Confirm one affected row before reporting a transition.

```sql
UPDATE testimonials SET status='approved'
WHERE site=? AND id=? AND permission=1 AND status='pending';
```

After verifying the contributor’s withdrawal request, revoke permission, record the change and remove cached or generated copies. Verify the public readback.

```sql
UPDATE testimonials SET status='withdrawn', permission=0 WHERE site=? AND id=?;
```

For public display bind the current site, use a primary read and render both fields as text. Label selected testimonials clearly.

```sql
SELECT author,quote FROM testimonials
WHERE site=? AND permission=1 AND status='approved' ORDER BY id;
```

## Recommendation surveys and analytics

- Configure separate PostHog surveys for days 7 and 30. Define each window as the 24 hours starting that many days after signup. Trigger on an eligible visit and suppress repeat invitations per member and window.
- Ask how likely the user is to recommend the product on a 0–10 scale. Offer an optional follow-up question. Count a missing response separately from zero.
- Run `nps` on one valid score per respondent per window. Scores 9–10 add one, 0–6 subtract one and 7–8 count only in the denominator. Show sample size and response rate alongside the score.
- Compare cohorts separately by month. For widget ratings show the weekly average, distribution and volume. Avoid universal score targets.
- With analytics permission emit `feedback_submitted` once for a new row, carrying only the page category and rating as custom properties. Never copy comments, full URLs or referring headers.
- Keep D1 authoritative. If reliable delivery matters, batch the insert with a unique outbox record and reconcile retries by ID. An analytics outage must leave the saved feedback intact.

## Optional triage and verification

- Discover the client’s current MCP tools and permissions. For approved Notion sync, map the scoped record key, source, rating, page category, priority and triage state. Omit comments and contact details by default.
- Query the configured data source by key before creating or updating a row. Serialize work for the same key, reconcile ambiguous writes and verify the destination. Define access, retention and deletion for both stores.
- Start Playwright on the homepage and visit two eligible routes. Test flag off and on, keyboard operation, validation, retry after a lost response, one stored row and focus restoration.
- Use synthetic data for screenshots at mobile and desktop widths. Inspect the accessibility tree, run axe and test with a screen reader. Check page content remains reachable at high zoom.
- Verify survey eligibility immediately before, during and after both windows. Compare synthetic events with source rows. Check that pending, rejected, withdrawn and other-site quotes stay absent from public output.
