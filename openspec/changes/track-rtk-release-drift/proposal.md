# Track RTK release drift in the weekly dependency review

The RTK owner maintains this change. The existing compatibility loop reviews
RTK after changes, but the weekly dependency workflow does not surface a new
stable OSS release or changed artifact digest. Add one report-only probe to the
existing schedule. Read the active and staged declarations from the canonical
installer, and compare official release asset digests for known versions.
The summary must distinguish a verified staged candidate, an undeclared stable
release, and a known release with missing or changed artifacts. Use the
existing compatibility and OpenSpec review before changing the pin.

Acceptance requires a live official release response, a synthetic digest
mismatch, and workflow lint. This work depends on the canonical installer
manifest and the existing weekly dependency workflow.

The exact workflow probe ran against the official stable release response.
Upstream selected the staged 1.3.0 candidate, and all four declared archive
digests matched. A fixture with an omitted archive failed the digest check.
An undeclared stable tag produced the review notice. Actionlint passed.
The first scheduled workflow execution with the probe remains open.
