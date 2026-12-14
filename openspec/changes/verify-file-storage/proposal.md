# Verify stored upload receipts

## Why

The guide exposed a public location before receiving a file. Its UI read an unset metadata key and its D1 table was never updated. Broad file signatures and an unbounded body read could accept unsuitable data.

## What changes

Use server-owned identifiers, private objects and a scoped D1 reservation. Verify the stored length and checksum before completing the reservation. Document bounded ingress, multipart recovery, deletion and accessible React progress.

## Impact

The guide and local fixtures cover consistency across storage and metadata. No provider configuration or live data changes are required.
