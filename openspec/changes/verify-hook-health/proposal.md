## Why

The reporter marked quoted plugin scripts, relative commands and every command ending in a fallback as healthy inline text. It interpreted arguments to a direct executable as part of its filename and ignored exec-form script arguments. The log check read an entire file and reproduced matching lines in reports.

## What changes

Resolve common declarative command forms without invoking a shell. Separate found, missing, malformed and unchecked entries. Use the bundled hooks manifest when the packaged distribution omits settings.json. Limit optional log diagnostics to recent counts and add a selectable log file.

## Impact

Retain command-hook table counts and the missing-file CI check. Report unsupported forms explicitly. No actual hook execution, provider operation or changes to installed settings are part of the audit.
