## Why

Fleet used a cached tracking branch as its base, published a moving HEAD and reported success without reading the remote revision. The no-op decision ran after publishing. Cleanup failures obscured whether a retry would repeat a successful publication.

## What Changes

- Bind changed paths, ancestry and the push to one commit. Check the remote branch before cleanup.
- Keep unresolved publication outcomes distinct from a verified push and a local cleanup warning.
- Reject empty work and explicit failure variants before publishing.

## Impact

Fleet reports gain publication state and the observed main revision. Ambiguous remote outcomes require inspection. No forced pushes or automatic retries are introduced.
