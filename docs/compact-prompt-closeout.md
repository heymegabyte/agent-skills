# Local Claude Stop review

This opt-in advisory runs on macOS with Homebrew Python 3.10+ and Semgrep. Install the reviewed `bin/prompt-closeout.py` and adjacent repository rules under a trusted `~/.agentskills`. In the existing Claude Stop gate add this once, before its exit.

```bash
if [[ -r "$HOME/.agentskills/bin/prompt-closeout.py" ]]; then
  /opt/homebrew/bin/python3 -I "$HOME/.agentskills/bin/prompt-closeout.py" </dev/null >/dev/null 2>&1 &
fi
```

- Revert by removing that stanza. No network rules, transcript input, automatic code fixes or policy writes are used.
- A per-checkout lock prevents overlapping scans. Identical successful requests reuse a receipt. This helper never pauses the agent or replaces release checks.
- It considers staged blobs, unstaged files, untracked files outside Git ignores and present files touched by up to ten recent first-parent commits within ten minutes. This heuristic may include other work and miss older commits.
- Scope covers TS, TSX, Bash and package.json. Semgrep uses private temporary copies with synthetic names, a single job and an 18-second command budget. Selection caps are 32 files, 256 KiB each and limited Git output.
- Read the private per-repository JSON under `~/.local/state/agent-skills/closeout/`. Check timestamp, HEAD, partial flag and status. Missing, stale, empty, partial, unavailable, error or timeout results give no assurance.
- Findings are review prompts. Reproduce locally and verify user impact before recording a scoped learning candidate through `bin/scoped-learning-router.ts`. Never promote a finding directly into shared guidance.
- Run `python3 tests/test_prompt_closeout.py` on the configured host for staged, unstaged, untracked, symlink, committed, duplicate and missing-tool checks.
