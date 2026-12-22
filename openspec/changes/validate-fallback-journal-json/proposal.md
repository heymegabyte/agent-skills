## Why

The fallback publisher accepts nonstandard JSON numbers and silently selects the last of repeated fields.
Appending a new event can hide that ambiguous tail from the next bounded check.

## What changes

- Reject ambiguous objects and nonstandard numbers before appending a fallback event.
- Keep the existing journal format, byte limit and lock order. Preserve historical entries with only a banner.
