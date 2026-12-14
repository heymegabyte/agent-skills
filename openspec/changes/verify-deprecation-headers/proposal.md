# Emit interoperable lifecycle headers

## Why

The template emits obsolete deprecation values and silently replaces unrelated links. It can commit a partial response before discovering an invalid date. Node 24 rejects its constructor syntax under native TypeScript stripping.

## What Changes

- Serialize structured deprecation dates and standard HTTP sunset dates.
- Validate chronology, calendar dates and migration targets before writing.
- Append documentation links and preserve the public exports and legacy readers.
- Move the tests to an executable Node suite.
- Ship the helper in npm and check its archive bytes against source.

## Impact

Existing callers using true or omitted deprecation now announce the current second. Supply a stable date for a fixed policy. Existing readers retain support for historical true and canonical GMT date responses.
