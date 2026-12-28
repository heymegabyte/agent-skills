## Design

Use [runpy](https://docs.python.org/3/library/runpy.html#runpy.run_path) to load the repository router without starting its CLI.
One [synchronous child](https://nodejs.org/api/child_process.html#child_processexecfilesyncfile-args-options) returns paths, sizes and tiers.
The router validates [YAML sequences](https://yaml.org/spec/1.2.2/#block-sequences) and resolves portable aliases.
Require Python and PyYAML as for routing. Reject malformed catalogs before printing totals.

Keep the historical ceiling of file bytes divided by four for each source, including metadata.
These estimates measure eligibility before provider-specific truncation.
Sort ties by path and set [exitCode](https://nodejs.org/api/process.html#processexitcode) so piped reports drain.
