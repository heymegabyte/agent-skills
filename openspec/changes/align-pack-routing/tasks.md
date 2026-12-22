## Verification

- [x] Reproduce divergent parsing and unsafe paths in isolated directories.
- [x] Share pack decoding and verify order, helper omission and invalid inputs.
- [x] Check the real catalog, release validation and the installed router.

## Repeatable verification

Run `python3 -B tests/skill-router-contract.test.py` and `node --test tests/pack-contract.test.mjs`. Check that a valid helper ships with its pack and stays out of the ordered routing results.
