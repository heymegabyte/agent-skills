## Why

The uploader follows links, silently skips scan errors and accepts failed API envelopes. Even a local preview requires credentials.

## What changes

Validate the selected catalog and destination before network access. Publish only the bytes checked during preparation and count matching acknowledgments.
