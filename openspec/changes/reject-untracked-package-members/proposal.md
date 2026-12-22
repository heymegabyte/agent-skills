## Why

A disposable npm archive included a Git-ignored note under bin.
The verifier accepted it because the working directory contained the same bytes.
An accidental local file could therefore pass the release check.

## What Changes

- Compare all project members reported by npm with regular files in the Git index.
- Reject unresolved and intent-to-add entries without disclosing local filenames.
- Keep bundled dependencies under their existing lock and archive checks.

## Impact

Release checks from a checkout require authors to add intended files to the index.
Verification of source exports without Git retains its existing byte checks.
