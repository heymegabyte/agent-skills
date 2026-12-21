---
name: {{SKILL_NAME}}
description: "Use when integrating {{SKILL_NAME}} or checking endpoint parameters, response types and client methods."
triggers: [{{TRIGGERS}}]
version: 1.0.0
forged-from: openapi
api-title: {{API_TITLE}}
api-version: {{API_VERSION}}
---

# {{API_TITLE}} API Skill

Auto-forged from the {{API_TITLE}} OpenAPI spec (v{{API_VERSION}}).

## What this skill provides

- **{{COMMAND_COUNT}} slash commands** — one per API endpoint, with curl examples and typed guidance
- **`types.ts`** — TypeScript types auto-generated from OpenAPI schemas ({{SCHEMA_COUNT}} types)
- **`client.ts`** — Typed fetch-based API client (zero deps, Workers-compatible)

## Slash Commands

{{COMMAND_LIST}}

## Usage

```ts
import { {{CLIENT_CLASS_NAME}}Client } from './{{SKILL_NAME}}/client.js';

const client = new {{CLIENT_CLASS_NAME}}Client(process.env.{{ENV_VAR_NAME}}_API_TOKEN!);
```

## Auth pattern

The TypeScript example reads `{{ENV_VAR_NAME}}_API_TOKEN`. The curl examples use `API_TOKEN`.
Check the provider’s authentication scheme before using the Bearer examples.

## Maintenance

- **Re-forge**: `node ~/.agentskills/bin/forge-skill-from-openapi.mjs {{SPEC_URL}} {{OUTPUT_DIR}} --name {{SKILL_NAME}}`
- **Hand-edit**: add examples, tweak descriptions, add business-context to commands.
- Review changes in a fresh directory. Use `--overwrite` to replace changed generated files. Files outside the new output list remain in place.

## Source

Generated {{GENERATED_DATE}} by forge-skill-from-openapi.
Spec: {{SPEC_URL}}

## Theme.tools ecosystem contract (required)

Before implementation, load `rules/theme-tools-skill-integration.md` and the `provider-api-skill` mapping in `config/theme-tools-skill-map.json`. Reusable provider actions, triggers, syncs, schemas, UI, and telemetry belong in theme.tools; consumers retain credentials, grants, product policy, and thin configuration.
