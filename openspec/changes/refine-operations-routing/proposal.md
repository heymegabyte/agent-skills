## Why

The ten operations documents have one declared pack each. Only Cloudflare provisioning names it in its header. Six policies also lack phrase triggers, so their selection can depend on lexical or embedding scores.

## What Changes

- Add the declared packs and the existing effective priority of three. Keep path scope absent to preserve native rule loading.
- Add specific phrases to six rules and an empty list to the history document. Preserve existing metadata and policy text.
- Exercise the actual catalog and phrase matcher in memory with positive and negative controls.

## Impact

The change affects rule selection. It grants no operational permissions. The offline test requires Python with PyYAML.
