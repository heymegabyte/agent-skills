# Check rule growth against a reliable baseline

The required lint gate silently accepts failed Git reads, counts a phantom line after a newline and rounds before comparison.

## Scope

- Compare readable top-level rules with one HEAD snapshot and report incomplete comparisons separately.
- Keep report mode, JSON, the strict 20% threshold and explicit exceptions. New files and empty baselines have no meaningful percentage.
- Verify locally against temporary Git repositories and the distributed script. No account access or releases required.
