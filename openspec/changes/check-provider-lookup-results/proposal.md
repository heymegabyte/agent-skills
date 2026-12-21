## Why

The provider checks a path before reopening it. A dangling configuration or null response can silently select stale local data.

## What changes

Validate the opened file and distinguish provider failure from missing configuration.
