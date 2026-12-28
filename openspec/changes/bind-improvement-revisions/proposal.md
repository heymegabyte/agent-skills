## Why

A review with zero winners currently skips the repository, authority and integration checks. Two different revisions can count as one stable result when the evidence labels stay constant. This can close work before the current revision receives both reviews.

## What Changes

- Check every refresh against the original checkout, authority, Git HEAD and all integrated commits.
- Disable local replacement objects during ancestry checks and require direct commit identities.
- Include the reviewed revision in the evidence comparison, persisted round and reopening records.

## Impact

High priority for automatic follow-up reviews. Existing offline records without revisions must remain replayable. Live review requires a Git checkout with integration receipts and the existing full revision format.
