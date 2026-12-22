## Why

At `a2ad45f7^`, the offline build check accepted a different tarball on the same registry and skipped optional root dependencies. It compared only the compiled side of the Resend file list.

## What changes

- Check the repository's npm registry tarball layout, canonical SHA-512 encoding and root dependencies before installation.
- Compare the tracked and compiled Resend outputs in both directions.
- Exercise the existing dependency graphs and all generated servers without starting a provider session.
