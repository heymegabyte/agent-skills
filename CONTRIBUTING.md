# Contributing to Agent Skills

Use a full repository checkout for authoring and validation. The npm distribution contains a selected set of files.

## Adding Skills

1. Start with a concrete task and expected result. Check `_router.md` for an existing skill that owns it.
2. Follow [the authoring guide](spec/AUTHORING.md). Extend an existing category when the new material shares its trigger and verification path.
3. For a new skill, verify discovery in `bin/lib/skill-catalog.mjs` and review package inclusion, router metadata and generated outputs.
4. Run the checks below. Include the intended trigger, a near miss, changed behavior and verification results in the contribution.

## Skill Quality Bar

- Give a complete example and an observable success criterion. Show how to handle missing input or a failed check.
- Keep instructions concise and references directly accessible from the skill. Verify bundled resources after installation.
- Use synthetic examples. Remove credentials, private paths and personal data from fixtures and reports.

## Platform Variants

Edit canonical sources first. Run the two generators without `--check` when their inputs change, inspect the diff and verify the outputs.

- `bin/gen-codex-skills.mjs` maintains the generated `.agents/skills/` mirrors.
- `bin/gen-harness-manifests.mjs` maintains the Codex, OpenCode and Kimi manifests.
- Check the owning source for each other client convention before editing. Preserve native permission settings.

## Agent Definitions

Place profiles in `agents/<name>.md`. Check the active client's [subagent field reference](https://code.claude.com/docs/en/sub-agents) before using Claude-specific settings such as `permissionMode`, `maxTurns` or `disallowedTools`. Keep tool scope narrow and verify the profile loads.

## Verification

Follow the [repository setup instructions](README.md) for Node 24, Python with PyYAML and the other prerequisites. From the checkout root run the focused checks first.

```bash
npm run check:skill-required-fields
npm run check:skill-submodules
node bin/gen-codex-skills.mjs --check
node bin/gen-harness-manifests.mjs --check
npm run check:catalog
npm run lint
```

The catalog check includes packaging and an offline installation. Check the actual target client separately. Report unavailable tools and skipped tests.

## Bug Reports

Include expected and observed behavior, a minimal reproduction, client version, operating system and sanitized diagnostics. Follow [SECURITY.md](SECURITY.md) for private vulnerability reports.

## Code Style

- Keep Markdown free of trailing whitespace and end files with a newline.
- Check shell scripts with ShellCheck and shfmt. Use camelCase functions and uppercase shell variables.
- Follow the repository commit checks and include a conventional type such as `feat`, `fix` or `docs`.
