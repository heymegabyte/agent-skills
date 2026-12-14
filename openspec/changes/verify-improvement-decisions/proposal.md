## Why

An invalid score can pass the floor and duplicate titles can produce identical delivery IDs. Replayed refreshes can simulate a second review.

## What Changes

- Validate policy and score inputs before ranking. Admit one eligible winner per normalized title and explain capacity rejections.
- Verify refresh chronology, evidence and receipt chains. Stop invoking proposal callbacks after the final round.

## Impact

The improvement engine, its callers and saved JSON records are affected. Valid refresh histories retain their existing digest format.
