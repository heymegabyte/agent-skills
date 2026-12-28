# Publish and inspect partitioned sitemaps

## Why

The architecture example accumulates an unbounded document and both validators reject indexes.

## What changes

The release recipe SHALL split by entry count and UTF-8 size. Both validators SHALL reconcile local index children and the deployed inventory check SHALL inspect same-origin child responses.

## Impact

Exercise the distributed examples on local data without external writes.
