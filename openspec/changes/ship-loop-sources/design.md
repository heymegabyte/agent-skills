## Decision

An earlier tarball contained the installer without its source tree. Include only the manifest, shared Markdown and template Markdown. Confidence 0.97 for package delivery. The preflight checks known conflicts across destinations. It cannot make updates across multiple files transactional or exclude concurrent writers. Use a single writer per project.

### package.json

- Lines 58–59 run source checks for archive continuity, loop delivery and JSON response semantics. [Test runner](https://nodejs.org/api/test.html).
- Lines 124–128 include installer inputs and the two current reference documents. [npm files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).

### bin/check-package-closure.mjs

- Lines 28–35 derive archive requirements from the loop inventory. [npm files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 128–139 verify fresh project contents byte for byte and run document checks in the unpacked tree. [Subprocesses](https://nodejs.org/api/child_process.html).

### run-the-loop/manifest.json

- Lines 1–27 separate shared, seed-once and project-owned files. Preserve project ownership across refreshes. [Package inventory](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).

### bin/sync-run-the-loop.mjs

- Lines 1–41 reject contradictory scopes and typos before discovering projects. [Argument parsing](https://nodejs.org/api/util.html).
- Lines 43–52 avoid attributing an unpacked package to a parent checkout. [Revision identification](https://git-scm.com/docs/git-rev-parse).
- Lines 54–81 validate the layout and inventory. Hash manifest bytes followed by the ordered asset digests. [File reads](https://nodejs.org/api/fs.html).
- Lines 83–115 discover projects and preflight all destinations before writing. [Paths](https://nodejs.org/api/path.html).
- Lines 117–130 seed absent files exclusively and preserve owned files. [File flags](https://nodejs.org/api/fs.html).
- Lines 132–155 report the selected project scope and source identity. [CLI guidance](https://clig.dev/).

### tests/loop-package.test.mjs

- Lines 1–33 run the CLI under a disposable home with no real project discovery. [Subprocess tests](https://nodejs.org/api/child_process.html).
- Lines 34–63 test incomplete assets, linked targets and installations outside Git. [Filesystem tests](https://nodejs.org/api/fs.html).
