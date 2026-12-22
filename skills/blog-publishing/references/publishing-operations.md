# Publishing Operations, Three Daily Slots, Security, and Budgets (`I01–K30`)

Verify these requirements against the site scheduler, publisher, identity provider and cost ledger before enabling unattended publication.

## 1. Three Daily Publishing Slots & DST Handling (`I01–I10`)

- Local schedule defaults for configured sites are **`09:00`, `14:00` and `19:00` in `America/New_York`**.
- Cloudflare Cron Triggers use UTC. Resolve each local date with IANA zone rules. Test that 09:00 maps to 14:00 UTC in January and 13:00 UTC in July under current New York rules.
- Require these controls before scheduling.
  - **Minimum 6-article ready buffer** (`>= 2 days` of release-eligible inventory) before auto-claiming slots.
  - **Idempotent slot claims** (`claimSlotAtomically`) keyed by `siteId + localDate + slotIndex`.
  - **Gradual catch-up after outage**: Never dumps a backlog in a single burst (`planOutageCatchUp`).

## 2. Atomic Publish, Smoke Verification, and Rollback (`I18–I25`)

At the authorized publisher, use one durable operation key per site, slot and approved revision.

1. Verify all 12 checks and the active approval for the exact revision and `contentHash`, `bibliographyHash` and `visualSetHash`.
2. In one transaction, compare the expected prior pointer, switch `publishedRevisionId`, save `previousPublishedRevisionId` and record the receipt. On conflict reconcile before retry.
3. Refresh index, sitemap, feed and affected caches. Verify the revision, HTTP 200, canonical URL, citation anchors, JSON-LD, index link and feed entry. Check an unpublished slug returns 404.
4. On confirmed failure use the authorized rollback path only if the failed revision remains current. Preserve any newer release. Verify the restored state and record the outcome.

### Interrupted Paperclip publications

Resume from the host-bound release issue. Read the latest durable checkpoint and the authorized publisher's receipt or revision readback for the exact canonical host, slug, and approved candidate digest.

- If the approved revision committed, finish live verification and attach the existing receipt.
- If the publisher confirms the approved revision never committed, use its documented idempotent release path with the same revision and operation key.
- If the outcome is uncertain, persist the exact dependency on the release issue and leave the write pending. Provider turn exhaustion alone cannot establish whether the write committed.

## 3. Authentication vs. Site Authorization (`K01–K25`)

- **OAuth & Magic-Link Hardening**:
  - Require PKCE (`S256`), single-use random `state` bound to the initiating session and exact registered redirect URIs for Google and GitHub.
  - Generate high-entropy random magic tokens. Store only SHA-256 digests, consume atomically once within 15 minutes, rate limit by email and IP and redact raw tokens.
- **Six site roles**. Deny by default and verify membership and action server-side on each request.
  - `viewer`: Read public articles only (default for signed-in visitors without site membership).
  - `reviewer`: Read drafts and submit review records.
  - `author`: Create and edit drafts (`article:create_draft`, `article:edit_draft`).
  - `editor`: Author permissions + approve reviews (`article:approve_review`).
  - `publisher`: Editor permissions + schedule slots and publish/unpublish live revisions.
  - `owner`: Full tenant and membership administration.

## 4. Micro-USD Budget Accounting (`I26–I30`)

Reserve estimated cost before DataForSEO, LLM and image calls against article, daily and monthly caps in integer micro-USD (`1 USD = 1,000,000 micro-USD`). Reconcile each receipt once. Keep unknown charges reserved during recovery and stop before exceeding a cap.
