---
last_reviewed: 2026-12-21
superseded_by: null
name: "customer-facing-changelog"
priority: 2
pack: "core"
triggers:
  - "changelog"
  - "release notes"
  - "what's new"
  - "whats new"
  - "customer changelog"
  - "CHANGELOG"
  - "ship announcement"
  - "feature announcement"
paths:
  - "CHANGELOG.md"
  - "src/web/pages/changelog*"
  - "apps/**/changelog*"
  - "public/changelog*"
  - "worker/routes/changelog*"
---

# Customer-Facing Changelog Discipline

Every change **visible to a user** — new feature, behavior change, deprecation, pricing update — gets one line in a customer-readable changelog. Prepare it in the delivery change. Publish through the authorized release path once availability is verified. NOT the git commit log — written for the person using the product.

## Format

```
## YYYY-MM-DD

- **New:** You can now export any report to CSV from the toolbar.
- **Changed:** The mobile dashboard now shows recent reports first.
- **Breaking:** `/api/v1/notes` is removed. Use `/api/v2/notes` — same params, richer response.
- **Fixed:** Duplicate emails on signup are now caught before confirmation is sent.
```

Rules:

- Date heading `## YYYY-MM-DD` groups same-day entries
- Prefix tag: `New:` / `Changed:` / `Fixed:` / `Breaking:` / `Deprecated:`
- 1–2 sentences, user-outcome language: "You can now…", "X loads faster…", not "feat: add csv_export"
- Optional screenshot path for `New:` entries that change a UI surface: `[screenshot](/changelog/screenshots/2026-06-18-csv-export.png)`
- `Breaking:` prefix mandatory for incompatible API, URL or data format changes. Include the affected version, migration steps, effective date and support window

## Where to publish

- **OSS / CLI tools** — `CHANGELOG.md` at repo root, kept in git
- **Web apps** — `/changelog` route rendered from `CHANGELOG.md` or a D1-backed API; same file, different surface
- **Marketing sites** — `/changelog` static page (React 19, Vite and theme.tools static route), updated on deploy

## Trigger: when to write an entry

Write an entry the **same turn** you ship any of:

- A new UI surface the user can interact with
- A new API endpoint or a breaking change to an existing one
- A behavior change (different default, new validation, changed error message)
- A deprecation (even if the old thing still works)
- A pricing or plan change
- A bug fix that users reported or would notice

Do NOT write an entry for:

- Internal refactors with no user-visible change
- Dependency version bumps with no behavioral change
- Test or CI changes
- Comment/doc edits

## Feature flags → changelog trigger

- Treat the transition to `enabled=1`, `stage=stable` and `rollout_percent=100` as a candidate announcement. Check actual audience and entitlement restrictions.
- Verify the released behavior and review public wording before publication. Never expose an internal flag description directly.
- Deduplicate retries using a stable release, feature and event identifier with a unique constraint. Reconcile uncertain writes before retrying.
- On rollback, correct the public availability record. Keep prior entries and record the reversal. Announce limited previews with the actual audience.

## `CHANGELOG.md` maintenance rules

- Newest entries at the **top** (reverse chronological)
- Max **5 entries per date heading** — group related minor changes by outcome. Preserve each breaking change and required migration detail even if this exceeds five
- Archive entries older than 12 months to `docs/changelog-archive/YYYY.md` to keep the live file scannable
- Never delete `Breaking:` entries — they live in the archive forever

## Example `/changelog` route (Hono)

Use an API for public entries. Render the validated text as React children in the theme.tools page. Do not inject raw Markdown output. [Marked does not sanitize HTML](https://marked.js.org/).

```ts
import { Hono } from 'hono'
import { z } from 'zod'

const entries = z.array(z.object({
  date: z.iso.date(),
  prefix: z.enum(['New', 'Changed', 'Fixed', 'Breaking', 'Deprecated']),
  text: z.string().trim().min(1).max(2000),
})).max(100)

export const changelog = new Hono<{ Bindings: { DB: D1Database } }>()
  .get('/api/changelog', async (c) => {
    const rows = await c.env.DB.prepare(
      'SELECT date, prefix, text FROM changelog WHERE published = 1 ORDER BY date DESC, id DESC LIMIT 100'
    ).all()
    const parsed = entries.safeParse(rows.results)
    if (!parsed.success) return c.json({ error: 'Invalid changelog' }, 500)
    return c.json(parsed.data)
  })
```

- Use this example with a public changelog table, Worker types and Zod 4. Set `published` only after release verification. Link older entries from the archive.
- Test duplicate promotions, restricted users, rollback, malformed dates, empty responses and markup shown as literal text. Keep drafts private.

## Cross-links

- **[[todos-are-roadmap]]** — TODO items that ship become changelog entries
- **[[feature-flags]]** — verify the enabled, fully released audience
- **[[solo-rituals-eliminated]]** — no release notes ceremony; write the entry inline when shipping
- **[[prompt-as-training-signal]]** — user asking "what changed?" = missing changelog entry; write it immediately
- **[[drift-detection]]** — shipped feature without a changelog entry is drift; add it in-turn
