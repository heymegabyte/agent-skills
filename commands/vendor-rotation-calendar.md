---
description: "Prepare verified vendor rotation reminders and optionally synchronize an approved calendar."
argument-hint: "[--project-dir <path>] [--gcal] [--out <path/to/output.ics>]"
disable-model-invocation: true
---

<SUBAGENT-STOP/>

# Vendor rotation calendar

Parse `$ARGUMENTS` as `--project-dir <path>`, `--out <path>` and optional `--gcal`. Default to the current project and `~/vendor-rotation-calendar.ics`. Refuse unexpected flags, ambiguous targets and unapproved overwrites.

## Inventory and schedule

- Use approved registry metadata and the project's `_research.json` only where relevant. Inspect allowlisted fields such as nonsecret identifier, environment, owner, rotation policy and verified dates. Never copy credentials, token fragments or raw registry records.
- Confirm which vendors are active. Deduplicate by project, environment and credential identifier. Distinguish provider-managed renewal, expiring credentials and manual rotation.
- Use the earliest applicable verified deadline from expiry, policy and provider notice. Derive a recurrence only from a documented interval and a known last rotation. Unknown dates stay unknown. Flag suspected compromise for immediate incident handling.
- Report overdue, due within 30 days, later, managed and unknown separately. Include the date basis, owner and next safe action. A reminder cannot establish that a secret was rotated.

## Calendar export

- Use a maintained iCalendar library. Emit VCALENDAR with VERSION 2.0 and PRODID. For each verified reminder use a stable opaque UID, UTC DTSTAMP, generic SUMMARY and an all-day DTSTART with exclusive DTEND on the following date.
- Use CRLF, escape text and fold at 75 octets without splitting UTF-8 characters. Keep sensitive project details and access URLs out of calendar text. Do not guess a recurring RRULE.
- Generate in a private temporary location. Parse the completed file independently, compare event identities, dates and counts to the inventory and publish only to the intended output. On failure preserve any existing export.

## Optional calendar synchronization

- Require `--gcal` and authorization for the account, destination calendar and changes. Check the actual available connector. Do not assume a particular integration name or default calendar.
- Reconcile each stable identity against existing managed events. Leave equal events alone, update only owned records and flag ambiguous matches. Never delete unrelated events, invite attendees or send notifications without authorization.
- After a timeout, read back before retrying. Report created, updated, unchanged, unresolved and failed separately. Keep the local file usable if synchronization is unavailable. Report missing inventory metadata without editing the registry.
