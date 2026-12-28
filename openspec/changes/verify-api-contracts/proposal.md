# Keep API contracts consistent

## Why

The API guides disagree on the response shape, return a cursor on the last page and never apply the incoming cursor. The versioning example mounts an already prefixed route twice. Its generator and client calls drift from current exports.

## What changes

Use a stable keyset query, explicit terminal pages and standards-based retirement headers. Derive the OpenAPI document from registered routes and Zod schemas. Exercise the published examples with offline fixtures.

## Impact

Changes cover two architecture guides and their regression suite. The examples are reference contracts. Existing production endpoints retain their own versioned compatibility obligations.
