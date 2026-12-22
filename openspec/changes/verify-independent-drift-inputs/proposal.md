## Why

A byte comparison against the same file always agrees, even after accidental changes.
Different relative paths or installation roots can name one file.

## What changes

- Check file identity before accepting exact comparisons.
- Preserve distinct copies with identical contents and existing managed policy comparisons.
