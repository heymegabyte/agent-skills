# Committed consumer import verification

The historical usage file contains comment fragments and two different summary counts. Its export baseline cannot establish the names imported from nested application roots. This change measures named references directly. Keep this evidence separate from public API inventories.

## Reproduction

Use Node 24, Git with lazy fetching disabled and the TypeScript 5.9.3 compiler API. Supply the absolute path to a trusted compiler installation. The scanner never loads consumer code or project configuration.

```sh
C=openspec/changes/verify-consumer-imports
export TS_API="$HOME/emdash/repositories/theme.tools/node_modules/typescript/lib/typescript.js"
node --test "$C/verify.test.mjs"
umask 077
node "$C/verify.mjs" "$HOME/emdash/repositories" > "$HOME/consumer-imports.json"
```

- Keep the JSON private. It includes repository names, revisions, file paths and named references. Read the missing, mismatched and partial totals even when the local scan succeeds.
- Each checkout contributes its committed HEAD. Supply a local origin that works without global URL rewrites. The inventory's own repository uses this checkout to avoid accidentally scanning an older sibling clone.
- This scan excludes default bindings, namespaces, dynamic imports, star exports, CommonJS calls and the generated, test and vendor paths listed in the source filter.
- Counts describe import syntax. Dead code, copied source and nonproduction paths can still contribute. No installation, deployment, registry or runtime compatibility is inferred.

## Measurement

- At agent-skills revision `0e33f5bb`, 72 of 80 repository identities matched local origins. Seven were absent and one basename belonged to another organization.
- Across 18,759 eligible files, 46 repositories outside the provider contained 3,350 named references. The union contained 2,079 package and symbol pairs across 43 package roots.
- Provider internal references are excluded from the consumer totals. Each row retains its module path, original name, type-only marker, source file, line and enclosing revision.
- All 42 previously listed consumers had at least one named reference. The other four are additional observations at current local revisions. Do not infer a historical migration.
- At gitl.ink `f5f473a9`, two nested files re-exported seven names from `@theme.tools/agent-ui`. At theme.tools `004b8b64`, the source barrel forwarded the module declaring all seven.
- A separate check found the same names in local declaration output. That output was outside Git. This is a check of one forwarding path, not a complete export resolution.

## Remote cross-check

- A separate read-only check covered the eight unmatched identities. GitHub reported one empty repository and seven complete [Git trees](https://docs.github.com/en/rest/git/trees) bound to specific commits.
- Compare each candidate archive entry with its [Git blob](https://docs.github.com/en/rest/git/blobs) ID before parsing. The same source filter admitted 87 files. None added named references.
- The combined review accounted for 80 repository identities and 18,846 eligible files. This includes 72 local commit snapshots and eight remote checks at different observation times.
- The local command never contacts GitHub. Its missing and mismatch statuses remain visible even after the separate remote verification.

## Section research

### verify.mjs

- Lines 1–10. Pin the external compiler version and use the [TypeScript compiler API](https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API).
- Lines 11–20. Match owner and repository in the [origin URL](https://git-scm.com/docs/git-remote) and include nested workspace paths.
- Lines 21–45. Parse top-level declarations and preserve original names across aliases and [type-only exports](https://www.typescriptlang.org/docs/handbook/modules/reference.html).
- Lines 46–55. Collapse [package subpaths](https://nodejs.org/api/packages.html#subpath-exports) only for totals. Preserve scoped package spelling.
- Lines 56–73. Ignore [local replacements](https://git-scm.com/docs/git-replace) and inherited Git settings. Use [NUL-separated tree records](https://git-scm.com/docs/git-ls-tree) for paths and skip symlinks and submodules.
- Lines 74–101. Check each [batch object header](https://git-scm.com/docs/git-cat-file), byte length and delimiter. Surface parse errors in the result.
- Lines 102–116. Count distinct pairs via [sets](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set) after removing provider self-references.
- Lines 117–135. Verify the direct [re-export](https://www.typescriptlang.org/docs/handbook/modules/reference.html) and reject a type-only declaration used as a value.
- Lines 136–167. Bind each observation to a [commit object](https://git-scm.com/docs/git-rev-parse) and preserve absent or mismatched origins.

### verify.test.mjs

- Lines 1–14. Test owner collisions and unsupported [remote URL forms](https://git-scm.com/docs/git-clone#_git_urls).
- Lines 15–39. Check [import syntax](https://www.typescriptlang.org/docs/handbook/modules/reference.html) against aliases, comments, unrelated packages and malformed source.
- Lines 40–62. Exercise excluded repositories, missing symbols and incompatible provider types with [Node assertions](https://nodejs.org/api/assert.html).
- Lines 63–117. Compare the full report under [hook environments](https://git-scm.com/docs/githooks) and local blob substitutions.
