## Why

The publication workflow runs on pushes, tags and pull requests. A tag could start five publishers and a branch push could rewrite instructions. That contradicts the repository's manual-only policy.

## What Changes

- Prioritize removing automatic publication and repository writes. Retain the validation commands and document independent release prerequisites.
- Verify the dispatch boundary, access, validation coverage and failure cases offline. Leave repository settings and releases untouched.
