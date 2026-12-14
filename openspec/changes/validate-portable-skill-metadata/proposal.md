# Validate portable skill metadata

Fourteen category headers use mappings for compatibility and one uses a boolean inside metadata. The current release check accepts both and only checks for the existence of aliased files. This high priority change preserves version constraints and routing extensions while making malformed or misnamed entries fail before distribution.

Codex owns source correction, validation, tests and verification as one catalog review. Requires Python 3 with PyYAML for release validation. No runtime dependencies or client permission changes.
