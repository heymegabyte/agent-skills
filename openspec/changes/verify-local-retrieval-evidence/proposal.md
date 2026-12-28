# Bind local retrieval evidence to the verified source

## Why

- A later duplicate path can satisfy a literal check while a different hit supplies the bytes for verification. Untracked files can also pass a clean tracked diff.
- Unchecked server metadata can resemble local evidence. A valid label can arrive from the wrong model or an unfinished generation.

## What Changes

- Require unambiguous local evidence, check the committed blob and working file, and validate search envelopes before presenting results.
- Reject partial classifications, invalid vectors, unrecognized routes and malformed helper responses.

## Impact

- High priority for claims used in engineering changes. Preserve existing CLI modes, approved hosts and fallback publication.
- Exercise disposable Git histories, synthetic HTTP responses and simulated model and route output.
