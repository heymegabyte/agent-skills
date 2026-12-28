# Router drift verification

Use this procedure with `rules/router-drift-auto-reconciliation.md` in a trusted repository checkout with the project's dependencies installed.

## Run independent checks

Run each command from the repository root and record its exit status. Inspect failures before changing any generated file.

```sh
npm run check:routing-metadata
npm run validate:packs
node bin/gen-codex-skills.mjs --check
```

- Routing checks exercise frontmatter, selected routing cases and phrasing. Inspect the changed entry in `_router.md` and confirm the target exists.
- Pack validation checks catalog packaging. Verify the skill belongs in the intended distribution.
- The generator compares the Codex mirror with its source. A clean comparison alone cannot prove that a running client discovered the skill.

## Verify a repair

1. In a disposable checkout, add a regression case for the failing prompt and a control for a neighboring skill. Confirm the intended failure.
2. Fix the source mapping. If the mirror changed, run `node bin/gen-codex-skills.mjs` only after preserving local edits. Review tracked and untracked changes.
3. Repeat all three checks. Confirm that the intended prompt selects the corrected skill and the control still selects its original target.
4. Record the revision, command results and client discovery evidence separately. Mark untested clients explicitly.

The historical post-write helper and slash command are outside this checkout. These checks need no changes to live client settings.
