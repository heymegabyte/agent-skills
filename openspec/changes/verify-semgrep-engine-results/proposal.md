## Why

A zero engine exit can pass fixture verification even when no structured results identify which rules ran. Removing a whole config and fixture pair also leaves the discovery counts balanced.

## What changes

Check the Semgrep test report against the discovered rules, fixtures and annotated lines. Verify the seven shipped rule identities independently in the catalog. Keep the kit advisory and preserve the missing-engine signal.
