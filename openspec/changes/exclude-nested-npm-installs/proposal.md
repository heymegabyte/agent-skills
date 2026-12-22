# Exclude installed fixture dependencies

## Why

After installing a release consumer, npm 11.21.3 packed 44,456 files locally against 2,042 in a clean checkout. Shipping local installs adds unrelated code and makes the artifact depend on workstation state.

## What Changes

- Exclude nested dependency trees from npm selection.
- Exercise the real manifest with an installed consumer and retain its source.
