## Decision

The verify-platform-stack design retains individual review dates. The reviewed OAuth change at d370cefe updates both the date and client protection guidance. Keep exact equality because a later declaration alone cannot establish an approved policy change. Update the relevant pin when accepting another review.

Use the existing router metadata parser from the validator checkout. Parse only the first bounded YAML mapping and reject duplicate keys. Compare actual date values by ISO representation and quoted strings exactly. Read the pack from the same mapping. Never import code from a supplied validation target.

## Verification

Run the real policy check, isolated regression suite and format checks. Verify the unchanged catalog, both exact-date representations, stale and unapproved dates, malformed YAML, duplicate keys and misleading body examples.
