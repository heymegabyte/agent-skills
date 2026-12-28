# Multi-Harness Portability

Treat the Git checkout, npm archive and provider installation as separate delivery formats. A valid catalog establishes which resources ship. A client listing shows what a workspace discovers. A successful tool call requires a separate runtime check.

## Directory structure

- `bin/lib/skill-catalog.mjs` reads the numbered categories and named skills in the [release index](../llms.txt). It validates names, descriptions, declared submodules and bundled Markdown references.
- `.agents/skills/<name>/SKILL.md` contains portable frontmatter and links back to canonical resources. Keep the directory structure intact. Flat aliases support older readers. Count a canonical name once.
- `skills/` contains additional local packages and aliases. The gateway can index a broader collection than the release catalog. npm omits symlinks.
- `rules/` contains shared policy. Read the applicable rules on demand. A path in a manifest does not imply that its contents are loaded.

## Client discovery

Check [project instruction discovery](../CONVENTIONS.md#project-instruction-discovery) separately. Identical text in `CLAUDE.md` and `GEMINI.md` can reach different sessions because each client selects its own files and scopes.

### Claude Code

The [plugin manifest](https://code.claude.com/docs/en/plugins-reference) uses plugin-relative directories. Run the Claude Code validators through the repository launcher. Inspect loaded [instruction files](https://code.claude.com/docs/en/memory) separately with `/memory`.

```bash
bash bin/with-subscription-cli.sh claude plugin validate .claude-plugin/marketplace.json
bash bin/with-subscription-cli.sh claude plugin validate .claude-plugin/plugin.json
```

Opening this repository and installing its plugin give different context. Claude Code warns that plugin-root `CLAUDE.md` does not load as project context during installation. Use the operating-system skill for reusable guidance. Keep native hooks, authentication and permission modes under client control.

### Codex

For [project instructions](https://developers.openai.com/codex/guides/agents-md/), check each directory from the project root to the working directory. A nonempty `AGENTS.override.md` takes precedence over `AGENTS.md` in the same directory. Loading `CODEX.md` requires an explicit fallback or another reference.

[Codex discovery](https://developers.openai.com/codex/skills/) scans repository `.agents/skills` directories. Inspect the source path in the skill list to distinguish a checkout from an installed copy. The [compatibility manifest](https://developers.openai.com/codex/plugins/build/) lives in `.codex-plugin/plugin.json`. The repository uses its file inventory to verify archive contents.

### Gemini CLI

In a trusted workspace, use `/skills list` to check [Gemini skill discovery](https://geminicli.com/docs/cli/using-agent-skills/). Compare workspace paths with any user-level aliases. Inspect the combined [instruction context](https://geminicli.com/docs/cli/gemini-md/) locally with `/memory show`. Keep memory dumps private. Leave trust decisions and OAuth with the user.

### Antigravity CLI

Use `agy` for Antigravity CLI. Its [skill discovery](https://antigravity.google/docs/skills/) checks workspace and ancestor `.agents/skills/` directories up to the repository root. Inspect `/agy-customizations` in supported versions. For duplicate global names, check `~/.gemini/config/skills/` before `~/.agents/skills/`.

A Gemini CLI session leaves Antigravity authentication unverified. Run the [Antigravity status check](https://antigravity.google/docs/cli/reference/) from the checkout root. Keep account details out of logs.

```bash
bash bin/with-subscription-cli.sh agy --version
bash bin/with-subscription-cli.sh agy login --status
```

- Status 0 from the login check confirms an existing session. Skip sign-in. Model access still needs separate verification.
- On versions supporting this flag, status 1 indicates a signed-out session. Leave interactive sign-in to the user.
- Launcher status 127 means the executable is missing from `PATH`. Check the installation before troubleshooting authentication.

### OpenCode

[OpenCode skills](https://opencode.ai/docs/skills/) can load from the project compatibility directory `.agents/skills/`. Check [instruction discovery](https://opencode.ai/docs/rules/) for `AGENTS.md` separately. This repository generates `.opencode/config.json` as an inventory for companion tools. Configure the client through its [native configuration](https://opencode.ai/docs/config/), such as `opencode.jsonc`. Do not copy the inventory into a settings file.

### Kimi

Use the [Kimi CLI skill directories](https://moonshotai.github.io/kimi-cli/en/customization/skills.html) for native discovery. Check the nearest Git root for `.agents/skills/` even when starting in a subdirectory. The companion manifest in `.kimi-plugin/plugin.json` uses paths relative to that directory. When a reader accepts both flat and directory entries, inspect duplicate names and their selected source.

### Cursor

The project ships `.cursor/rules/emdash-skills.mdc`. Its [project rule](https://cursor.com/docs/context/rules) sets `alwaysApply: true`. Loading that rule supplies guidance without demonstrating that a skill was selected.

## Regeneration and verification

From the checkout root, regenerate after changing release sources and inspect the diff.

```bash
node bin/sync-llms.mjs --write
node bin/gen-codex-skills.mjs
node bin/gen-harness-manifests.mjs
git status --short --untracked-files=all
git diff --stat
```

Run read-only checks separately. The manifest check compares all generated bytes. The package check packs with lifecycle scripts disabled, unpacks into a temporary directory and checks links against the distributed files. It requires Bash, tar, Python 3 and npm.

```bash
node bin/sync-llms.mjs --check
node bin/gen-codex-skills.mjs --check
bash bin/check-harness-manifests.sh
node bin/check-package-closure.mjs
node --test tests/skill-catalog.test.mjs
npm run validate
```

Use regular files for release sources and generated paths. Resolve linked inputs before regeneration. If a manual file occupies a generated path, preserve it and resolve the ownership conflict before regenerating. To investigate a difference across clients, record the checkout commit, client version, workspace trust, selected skill path and missing resource. Omit secrets.
