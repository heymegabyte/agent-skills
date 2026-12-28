# Restore the Paperclip roster check

## Why

The published CLI calls an MCP tool retired in ef83b13b and exits zero after receiving an error. Operators cannot distinguish missing telemetry from working intake.

## What Changes

Use the installed operator CLI for a scoped read of the Megabyte Labs roster. Report counts and label execution as unverified. Keep the retired telemetry surface absent. Limit the change to the status and health commands, tests and operating notes.
