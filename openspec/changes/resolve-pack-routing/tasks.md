- [x] Reproduce failure on a fixture.
- [x] Correct and document the behavior.
- [x] Verify offline tests and repository gates.

## Rechecking selection

Run `node --test tests/router-regressions.test.mjs tests/pack-contract.test.mjs` and `python3 -B tests/skill-router-contract.test.py`. Check explicit names, near misses and ordering independently of release file checks.
