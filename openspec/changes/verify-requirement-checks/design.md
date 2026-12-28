## Project storage

Inspect each project ledger directory with [lstat](https://nodejs.org/api/fs.html#fslstatsyncpath-options) before using it. Require a regular ledger and check its opened descriptor. Only missing paths count as absent. Preserve the cooperative lock, [JSON Lines](https://jsonlines.org/) format and existing coverage semantics.

The project root and parent directories are assumed stable during each command. Directory renames by an adversarial concurrent process are outside this local cooperative model.

## Test execution

Use bounded [synchronous child processes](https://nodejs.org/api/child_process.html#child_processspawnsynccommand-args-options) and [explicit assertions](https://nodejs.org/api/assert.html) on status and diagnostics. Keep every test under a disposable project directory.
