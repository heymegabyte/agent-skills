# Portable audit discipline

Resolve inputs from the requested project or the installed module. Avoid absolute machine paths.
Provide deterministic machine-readable output and a read-only default.

## Inputs and dependencies

- Identify whether the input is a project under review or a file bundled with the tool.
- Derive bundled paths from the installed script. Use the selected project root for its own configuration.
- Require essential inputs. Report missing or malformed evidence as an input error even if no findings were emitted.
- Keep optional repair helpers separate from detection. Only suggest an import after confirming its export and actual path.

## Results

- Report a stable item ID, source path, observed state and comparison target. Keep timestamps outside the deterministic payload.
- Document exit statuses. Preserve the process exit code when capturing stdout. Put actionable diagnostics on stderr.
- Leave the checkout unchanged by default. Require explicit authorization and an apply mode for writes.
- Include synthetic cases for missing input, invalid input, genuine failure and a valid control. Run from an unrelated directory too.

See [the offline doctrine audit](../bin/audit-doctrine.py) for a concrete implementation.
