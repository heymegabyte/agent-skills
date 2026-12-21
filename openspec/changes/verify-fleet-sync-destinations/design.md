## Design

Use explicit guards before [GNU no-clobber moves](https://www.gnu.org/software/coreutils/manual/coreutils.pdf).
[Bash error handling](https://www.gnu.org/software/bash/manual/bash.pdf) exempts the first test of an AND list from automatic exit.
Check live and dangling links and preserve the existing no-clobber and post-move checks.
These checks are snapshots and do not reserve paths against concurrent writers.

Require a self-contained [Git directory](https://git-scm.com/docs/git-rev-parse) and refuse registered
[linked worktrees](https://git-scm.com/docs/git-worktree) before relocating staged checkouts.
Preserve the existing [status](https://git-scm.com/docs/git-status) checks for ignored and untracked files.
