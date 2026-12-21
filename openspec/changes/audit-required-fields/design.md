## Design

[Agent Skills](https://agentskills.io/specification) defines name and description. Priority and pack are local requirements.
The shared Python audit remains responsible for YAML parsing and drift reporting.
Its [path glob](https://docs.python.org/3/library/pathlib.html#pathlib.Path.glob) discovers existing manifests only.

Use [Bash](https://www.gnu.org/software/bash/manual/bash.pdf) to resolve the checkout independently of CDPATH
and require a readable regular manifest in each numbered directory before scanning.
Reject linked inputs consistently with the release catalog. These local checks assume a stable checkout during the audit.

A completed audit returns zero for clean and one for metadata drift.
Invalid arguments and incomplete discovery return two with diagnostics on stderr.
Without a complete report the lint consumer records failure rather than counting a partial scan as verified.
