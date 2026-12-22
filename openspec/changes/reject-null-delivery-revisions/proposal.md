## Why

The delivery checker marked a task complete when all three integration revisions were forty zeroes.
Git uses that value to represent an absent ref. A missing revision must keep delivery open.

## What Changes

- Reject the null Git object ID for source, integration, remote and consumer evidence.
- Preserve pending observations and valid nonzero revisions, including those with leading zeroes.

## Impact

Existing traces that used the null ID need real evidence or a permitted pending state.
This check cannot prove a nonzero commit exists on the remote.
