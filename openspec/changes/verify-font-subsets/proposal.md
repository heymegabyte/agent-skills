# Verify font coverage and immutable delivery

## Why

The sample subset only requested ASCII while advertising accents and symbols. Unversioned files could retain obsolete glyphs for a year. The example assumed file sizes without measuring them.

## What changes

Validate a released face against its text and output character map. Generate matching CSS and preload links with fingerprinted URLs. Measure the unique WOFF2 bytes and verify R2 delivery against the release manifest.

## Impact

The guide and local tests cover the build and delivery contract. No site deployment, live bucket or new catalog dependency is required.
