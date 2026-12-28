## Read and display

- Use isolated Python 3 in the Bash entrypoint for descriptor checks and strict JSON decoding. This replaces the jq dependency for this command.
- Require a current-user regular file without group or other write access. Reject final symlinks and inputs over one MiB.
- Accept one UTF-8 object with optional string fields and a list of string steps. Escape control characters before display.
- Trust the parent path supplied by the operator. An open descriptor protects against path substitution but cannot prevent simultaneous writes in place.

## Verification

- Exercise isolated fixtures including a FIFO, a symlink, invalid documents and terminal controls.
