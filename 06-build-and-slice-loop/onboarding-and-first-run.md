---
name: "Onboarding and First-Run"
version: "3.0.0"
updated: "2026-12-14"
description: "Help new members complete their first useful action, resume setup, receive a welcome email and measure verified activation in D1 and PostHog."
---

# Onboarding and First-Run

Use a first-run flow when people need help reaching a useful result. If they can already accomplish their task on the landing page, let them proceed directly.

## Start with one useful result

In a site builder, a new member wants to save a first draft. Start at the homepage, choose “Create a draft”, join a workspace and open the editor. Offer a blank draft and an editable example. Keep invitations optional.

- Compose the editor and checklist with `@theme.tools/ui`. Show “1 of 2 complete” after membership is confirmed. Label both steps with text and mark the current one with `aria-current="step"`.
- Name the remaining action “Save your first draft”. Preserve edits after a failed save. Explain how to retry, link field errors to their inputs and announce a confirmed save in a status region.
- After success, show “2 of 2 complete”, a link to the saved draft and the next useful action. Respect reduced motion. Skip rewards that cover the result.
- Provide “Hide guide” and “Show guide”. Keep help available next to the relevant control. If a dialog is necessary, contain focus, support Escape and return focus on close.

## Persist progress in D1

Use one row per eligible workspace membership. This example tracks the first successful save for that pair across visits. Decide separately whether rejoining should start a new membership lifecycle.

```sql
CREATE TABLE first_run (
  workspace TEXT NOT NULL CHECK (length(workspace) > 0),
  member TEXT NOT NULL CHECK (length(member) > 0),
  joined_ms INTEGER NOT NULL CHECK (joined_ms >= 0),
  dismissed INTEGER NOT NULL DEFAULT 0 CHECK (dismissed IN (0, 1)),
  saved_ms INTEGER CHECK (saved_ms IS NULL OR saved_ms >= joined_ms),
  PRIMARY KEY (workspace, member)
) STRICT;
```

Bind values with D1 prepared statements. Derive membership from the authorized request and use server UTC epoch milliseconds. Enrol once when membership is created. Exclude internal and synthetic memberships consistently.

```sql
INSERT INTO first_run (workspace, member, joined_ms)
VALUES (?, ?, ?) ON CONFLICT (workspace, member) DO NOTHING;
```

Hide with 1 and reopen with 0. A hidden guide leaves the outcome unchanged.

```sql
UPDATE first_run SET dismissed = ? WHERE workspace = ? AND member = ?;
```

Record the first successful save. Run this statement only for a confirmed draft write. With D1, batch it with a draft insert that fails the transaction on error. A silent write that affects zero rows cannot establish success.

```sql
UPDATE first_run SET saved_ms = ?
WHERE workspace = ? AND member = ? AND saved_ms IS NULL;
```

- Derive completion from a non-null `saved_ms`. Use a consistent read after a write. If the update changed zero rows, check for an earlier success or missing enrolment before reporting completion.
- Keep the draft write idempotent under retries. A conditional milestone update alone cannot prevent duplicate drafts. Use a unique operation ID and reconcile uncertain responses before retrying.

## Welcome email

Send through Amazon SES after membership commits. Deduplicate the welcome job by membership and template version. Track delivery, bounce and complaint events separately from product usage.

> **Subject** Welcome to Draft Studio
>
> Your workspace is ready. Choose “Create a draft” to start with an example or a blank page. Save it privately and return whenever you like.

Include the real workspace link and a monitored support channel. Keep the in-app journey available if mail fails. Never count an email open as a completed draft.

## Measure activation and retention

For a signup cohort with inclusive start and exclusive end, bind start, end and report time in milliseconds. Count only memberships observed for a full 24 hours. A save at exactly 24 hours falls outside this window.

```sql
WITH cohort AS (
  SELECT joined_ms, saved_ms FROM first_run
  WHERE joined_ms >= ? AND joined_ms < ? AND joined_ms + 86400000 <= ?
)
SELECT count(*) AS eligible,
       count(CASE WHEN saved_ms < joined_ms + 86400000 THEN 1 END) AS activated,
       avg(CASE WHEN saved_ms < joined_ms + 86400000 THEN 1.0 ELSE 0.0 END) AS rate
FROM cohort;
```

- A null rate means no eligible rows. Publish both counts, the cutoff and the window. For activated members, measure elapsed time as `saved_ms - joined_ms`. Report non-completion separately.
- Where analytics are permitted, send `membership_created` and `first_draft_saved` from committed transitions to PostHog. Use a stable pseudonymous membership key and event time. Omit draft content.
- Compare the [funnel](https://posthog.com/docs/product-analytics/funnels) with the same eligible cohort and observation window. Extend the report end to cover follow-up. Check identity grouping, missing events and consent before interpreting differences.
- Measure day-seven retention separately using a return action such as another saved edit during hours 168 through 192, excluding the endpoint. Include only memberships observed for eight full days. Set targets from local evidence.

## Diagnose drop-off

Use [COM-B](https://pubmed.ncbi.nlm.nih.gov/21513547/) to generate questions for usability sessions. Watch someone attempt the task before changing it.

- **Capability.** Can the person tell how to start? Try a worked example and a clearer label.
- **Opportunity.** Can they finish on a phone, with a keyboard or after a lost connection? Test resume and error recovery.
- **Motivation.** Can they see why the result matters? Preview the saved outcome before requesting setup details.

If AI suggests defaults, identify the suggestion and let the member edit, reject or skip it. Keep manual entry available when the model fails. Require explicit agreement before sharing content or sending invitations.

## Verify the journey

Start at the homepage as a solo member. Hide and reopen the guide, interrupt a save, retry, reload and confirm the saved draft. Repeat in a second workspace and verify independent progress. Test with keyboard, screen reader and reduced motion.

Check that a repeated save leaves one milestone, that an unsaved draft never activates a member and that late saves stay outside the activation window. Inspect the actual draft and its visibility independently of analytics.
