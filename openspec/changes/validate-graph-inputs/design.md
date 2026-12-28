## Design

Use a single [synchronous child](https://nodejs.org/api/child_process.html#child_processspawnsynccommand-args-options)
to read the repository’s numbered categories, rules and pack declarations with the router and pack contract.
The shared [PyYAML loader](https://pyyaml.org/wiki/PyYAMLDocumentation) handles [YAML sequences](https://yaml.org/spec/1.2.2/).
Form node IDs from source paths and require exactly one [helper file](https://docs.python.org/3/library/pathlib.html#pathlib.Path.is_file).
An invalid scan fails without issuing a partial success report.

Track active nodes by position in the current walk. Report a [closed cycle](https://docs.python.org/3/library/graphlib.html#graphlib.CycleError)
without any lead-in path. Preserve the JSON envelope and text warning counts.
