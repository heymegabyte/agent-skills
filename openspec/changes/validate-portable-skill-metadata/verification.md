# Verification

- Three new regression tests failed on the old validator. The new checks detected all 14 mapping-valued compatibility fields and the typed internal flag before correction.
- All 17 validation and catalog tests passed on Node 24 with PyYAML 6.0.3, including both Unicode boundaries and malformed nested fields.
- Both generator checks passed for 26 skills. The release check validated 541 required archive files. The full source check also verified 32 instruction targets.
- This check covers shared fields and local links. Client-specific extensions and live tool access require separate verification.
