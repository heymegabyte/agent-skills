## Why

The release parser uses Python line boundaries and YAML character rules. JSON field tests miss Unicode separators that terminate the header and control characters that prevent loading.

## What changes

- Encode skill and command metadata as single-line JSON-compatible YAML.
- Exercise generated files through the release parser and verify the decoded values.
