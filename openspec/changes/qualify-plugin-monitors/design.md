## Discovery

Use the documented default path. Keep the legacy test watcher aligned for readers of the earlier file. Avoid reliance on manifest validator support for experimental components. Check the skill names against the shipped manifest.

## Execution

Require a matching physical working directory and selected monitor. Pass arguments directly to subprocesses. Use explicit Worker, log file and GitHub run targets. Limit output to known messages. A process failure does not establish a service outage.

## Verification

Exercise the actual commands in temporary directories with controlled tools. Confirm idle sessions launch no subprocess, output remains bounded, GitHub status is attributable and error output stays private. Inspect npm and JSR dry runs.
