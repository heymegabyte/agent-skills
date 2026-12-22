## Why

Site scripts send browser identity and navigation metadata even when running under Node. Two blog readers also trust an inherited identity and follow redirects without validating the next destination. This contradicts the fetch policy.

## What Changes

- Keep browser strings as compatibility fixtures and identify scripted traffic consistently.
- Stop on cross-origin redirects and verify denials do not trigger identity changes.

## Impact

Scope is limited to site-generation downloads. Users of cross-origin redirects must select the approved final URL. Browser testing and unrelated control-plane tooling are outside this change.
