## Why

The offline provider runner opens five fixed files. New cases can be present on disk without ever executing. The inventory currently fails its coverage gate on every hardened variant.

## What Changes

- Discover all suites on each explicitly reviewed provider pair and compare the inventory to disk.
- Verify success, error and boundary cases across real handlers using intercepted requests.
- Exercise the evaluation runner with malformed evidence and integrate the HTTP regression suite and inventory check into the catalog checks.

## Impact

The local runner, catalog scripts, inventory, examples and provider evaluation files change. Project Sites and the gateway use separate native suites. No live provider calls are required.
