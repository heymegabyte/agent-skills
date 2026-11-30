# Qualify OpenCode persisted Bash output for RTK

## Problem and evidence

Production OpenCode run `rtk-manual-ARDRFC` issued an eligible-shaped literal search. The tool event marked it truncated, and the adapter preserved the 51,259-byte presentation as raw. The event also identified a mode-0600 regular file under OpenCode's native tool-output directory. Its 59,172 bytes matched the deterministic original search output byte for byte.

## Scope and acceptance

High priority for large Bash output on OpenCode. Establish whether the installed callback can read the native artifact before presentation and verify its run ownership, location, size, and relationship to the event. Qualify only commands already supported by the adapter. Preserve native output for failed commands, exact-output consumers, missing or invalid artifacts, and unknown harness versions. Require byte-exact recovery from a live large-output canary, scope and symlink rejection tests, and evidence that the original command ran only once.

## Dependencies

Confirm the exact OpenCode callback and persistence contract on the installed versions. Reuse the existing private RTK recovery store and receipt schema where they preserve provenance. Keep the active fallback to raw output until the artifact boundary is verified.
