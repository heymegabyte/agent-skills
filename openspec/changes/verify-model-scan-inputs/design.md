## Context

The existing grep pipeline discards failures and the shell parser struggles with delimiter trimming. The model guide contract permits a README-only installation.

## Decisions

- Preserve Bash 3.2 compatibility and the current JSON fields. Handle the [grep exit status](https://man7.org/linux/man-pages/man1/grep.1.html) at each step.
- Validate inputs before scanning and apply exemptions to line content. Keep the existing model policy separate from scan mechanics.

## Verification

Run synthetic scans, session recap tests, a full repository scan and shell syntax checks. Inspect Semgrep parse errors separately from advisory findings.
