## Reviewed scope

- Reviewed control-plane/rtk-contract.py at 419eb890 lines 698–797 for the typecheck, ESLint and shared reporter helpers, and 1340–1432 for optional CLI dispatch.
- Final ranges are 698–821 and 1364–1456. The adjacent Playwright and Jest probes retain their own readiness tests.
- Reviewed control-plane/rtk_output.py lines 76–100 for byte preservation, exact JSON and raw failure states.

## Evidence

- [ESLint JSON](https://eslint.org/docs/latest/use/formatters/#json) lists results per file. Verify the [counts, rule and severity](https://eslint.org/docs/latest/integrate/nodejs-api#lintresult-type) for one fixture.
- [ESLint exit codes](https://eslint.org/docs/latest/use/command-line-interface#exit-codes) distinguish the warning budget from the default invocation.
- [Python JSON decoding](https://docs.python.org/3/library/json.html#json.loads) can produce arbitrary container shapes. Reject [boolean counts](https://docs.python.org/3/library/stdtypes.html#boolean-type-bool) and isolate decode errors.
- TypeScript [noEmit](https://www.typescriptlang.org/tsconfig/noEmit.html) prohibits generated JavaScript. Verify the fixture output path and attribute the [assignment error](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html) to the test source.
- Offline subprocess fixtures exercise the report logic only. Live executable compatibility remains outside this test.
