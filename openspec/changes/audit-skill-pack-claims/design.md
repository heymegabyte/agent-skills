## Boundary

The package scripts invoke the wrapper directly. The lint collector passes the JSON flag and checks the process exit against the report. A missing report is a failed check. Preserve advisory classification and existing drift kinds.

## Decisions

- Clear [Bash directory search](https://www.gnu.org/software/bash/manual/bash.pdf#page=92) before locating the checkout. Reuse the shared JSON emitter only in machine mode.
- Use [directory enumeration and file status](https://docs.python.org/3/library/pathlib.html) independently of the manifest glob. Include category members parsed by the existing pack contract so a removed category remains visible. Ignore rule and tool identifiers.
- Reuse the existing pack and skill parsers. Reading pack declarations twice is acceptable for the small local inventory and avoids changing unrelated commands. The check assumes a stable checkout during execution.
- Incomplete input or malformed pack data produces a diagnostic without a [JSON report](https://www.rfc-editor.org/rfc/rfc8259.html). Invalid skill metadata remains reportable drift.

## Verification

Use isolated copies with controlled environment variables, real pack declarations and the actual lint classifier. Exercise valid reports, membership drift, malformed inputs and missing or linked files. Check the live checkout read-only.
