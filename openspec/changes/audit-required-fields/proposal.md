## Why

The required-fields wrapper accepts misspelled options and can report an empty or incomplete numbered catalog as compliant.
The lint consumer interprets a zero exit and empty drift array as verified evidence.

## What Changes

Validate arguments and catalog structure before the shared metadata audit. Keep the existing advisory status,
human diagnostics and JSON envelope for completed scans.
