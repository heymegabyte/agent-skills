## Why

The release catalog exposed 27 skills while the checkout also contained 22 distinct real skill directories under `skills/`. The companion manifests, Claude and Codex clients and package consumers could disagree. This high priority change gives every supported project a repeatable path to the same reviewed skills. It depends on Node 24, Python and PyYAML. The assigned Codex instance owns the catalog change because a separate OpenCode runtime was unavailable.

## What Changes

The host refresh also scanned only root directories. It must use the same reviewed release list, retain owner and vendor overrides, and keep the legacy root scan for checkouts without a manifest. Check both repeated refresh and invalid inputs on temporary hosts.

Include real nested skills once, validate aliases without traversing them, rebase relative references and generate directory mirrors for both project clients. Reconcile release arrays, offline indexes and the installer with the same inventory. Preserve root-only category policy, hand-maintained files and unrelated settings. Verification covers deterministic regeneration, fixtures for failures, a package inventory and project discovery. No live publication or sign-in is part of this change.
