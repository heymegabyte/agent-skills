## Contract

- Follow [JSON Schema 2020-12](https://json-schema.org/draft/2020-12/json-schema-core) for local references, property names, additional property schemas and conditional branches.
- Apply [validation constraints](https://json-schema.org/draft/2020-12/json-schema-validation) to the applicable instance type. Use the runtime's RFC 3339 timestamp profile with calendar dates and explicit offsets.
- Keep standalone Node operation dependency-free. Exercise the same examples independently with [Draft202012Validator](https://python-jsonschema.readthedocs.io/en/stable/validate/) and its format checker.
- Retain version 1 for existing conforming snapshots. Reject invalid shapes before writing a replacement or accepting a saved snapshot. Preserve the distinction between a raw SHA-256 fingerprint and a prefixed state digest.
