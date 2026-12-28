## Ownership

- [OpenClaw workspace guidance](https://docs.openclaw.ai/concepts/agent-workspace) treats workspace documents as durable instructions. Create missing defaults with [exclusive file creation](https://nodejs.org/docs/latest-v24.x/api/fs.html#file-system-flags). Leave existing items and local catalog links untouched.
- [Skill discovery](https://docs.openclaw.ai/tools/skills) depends on location. Keep additional skill directories and refuse to choose between colliding new slugs.
- [Health checks](https://docs.openclaw.ai/gateway/health) require a fresh observation. Routine sync cannot attest to tool health, remove [SQLite rows](https://sqlite.org/lang_delete.html) or reset [PostgreSQL records](https://www.postgresql.org/docs/current/sql-update.html).
- Preserve existing [automations](https://docs.openclaw.ai/automation/cron-jobs) and backup files. This change leaves already installed host scripts in place. Their schedules and effects require independent verification.

## Settings

- Preserve existing [Claude settings](https://code.claude.com/docs/en/settings) and [Gemini server entries](https://geminicli.com/docs/reference/configuration/). Keep [Claw Router](https://github.com/dennisonbertram/claw-router) enrollment, rotation cursors and quota observations with the router.
- [OpenCode allows JSONC](https://opencode.ai/docs/config/). Apply [targeted edits](https://github.com/microsoft/node-jsonc-parser) to missing servers only. Check the result before writing.
- [Codex settings](https://developers.openai.com/codex/config-reference/) use TOML. [Duplicate tables are invalid](https://toml.io/en/v1.0.0#table). Parse with [smol-toml](https://github.com/squirrelchat/smol-toml), append missing tables individually and validate again. Keep project trust unchanged.
- [Bundle both parsers](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#bundledependencies) and load only when the matching settings exist. A checkout needs installed dependencies. Previously missing parsers produce a failed settings stage.
- The fleet still manages model routing, plugin defaults and the local adapter. Preserving an existing allow list can leave a new plugin inactive. Verify availability on its target system separately.

## Checks and limits

- Compare planned file changes by stage. Help, imports, invalid options and preview never refresh the registry, write files or rotate telemetry. The controller invokes its sibling checkout and forwards arguments and [exit status](https://nodejs.org/api/child_process.html#child_processspawnsynccommand-args-options).
- Use synthetic homes with a real Node binary and no provider CLI. Exercise repeat runs, malformed settings, comments, existing preferences, backup retention, plugin configuration and linked workspaces.
- Apply is incremental. A failed stage may follow successful writes. Counts describe changed files and mode updates. They exclude external refresh and rotation outcomes. A successful preview cannot establish write access or live service health.
