## Decisions

- Use the [Node.js copy filter](https://nodejs.org/docs/latest-v24.x/api/fs.html#fscpsyncsrc-dest-options) to prune each exact `node_modules` entry before descending.
- Apply this rule to the shared fixture and the separate pack tree. Preserve files such as `node_modules.md` and all manifests.
- Use temporary source and destination directories with test cleanup so the regression runs even in a fresh checkout.

## Verification

Exercise nested and top-level dependencies, then run the complete skill catalog test file with locally installed dependencies present.
