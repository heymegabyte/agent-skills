## Why

The offline build check accepts a different tarball on the same registry and skips optional root dependencies. It compares only the compiled side of the Resend file list.

## What changes

- Check the repository's npm registry tarball layout, canonical SHA-512 encoding and root dependencies before installation.
- Compare the tracked and compiled Resend outputs in both directions.
- Exercise the existing dependency graphs and all generated servers without starting a provider session.
