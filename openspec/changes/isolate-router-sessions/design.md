## Decisions

- Use the canonical working directory and exact session ID as separate hashed components with a short readable session label.
- Set an idle limit of 24 hours for the advisory history, including the default session. Reject future timestamps and invalid records.
- Reserve one local SQLite writer per project during read, merge and atomic replacement. Readers need no reservation.
- Preserve the previous cache on publication errors. No migration of ambiguous historical filenames.

## Verification

Exercise aliases, ambiguous labels, invalid JSON shapes, time boundaries, process contention and interrupted publication in temporary directories.
