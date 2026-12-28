# Compare historical Git trees

- One owner adds a regression check using [git ls-tree](https://git-scm.com/docs/git-ls-tree) with literal pathspecs and verifies ancestry using [git merge-base](https://git-scm.com/docs/git-merge-base). Preserve the original revision in every comparison.
- Require the exact set of missing historical files. Verify that the complete task path set exists at a revision descended from the recorded commit. Never attribute a later addition to the original tree.
- Use the local agent-skills repository for 54 task records. Pass a full theme.tools checkout for the remaining two. Report the two-repository coverage explicitly.
