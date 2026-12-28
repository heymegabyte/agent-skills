## Decisions

Capture the launch paths and serialized schema once. Decode bytes strictly before parsing. Count member separators outside strings and compare with decoded object keys to detect duplicates even when names use escapes. Reject numbers that overflow during parsing.

Use the repository schema validator for supported keywords. Keep semantic checks for contradictory outcomes and empty blockers. Suppress raw parser, validation and process diagnostics at the boundary.

## Verification and limits

Use temporary executables and synthetic evidence. Verify plain and fenced verdicts, malformed bytes, misleading success envelopes and invalid inputs. These fixtures exercise local behavior without proving live subscription availability or full JSON Schema compliance.
