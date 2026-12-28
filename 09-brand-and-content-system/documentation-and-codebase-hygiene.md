---
name: "Documentation and Codebase Hygiene"
version: "1.1.0"
updated: "2026-12-21"
description: "Keep codebase in sync: README (install.doctor template, shields.io badges), CLAUDE.md, MEMORY.md, JSDoc/TypeDoc, stale code removal. Stale docs = bugs. Runs continuously."
---

# Documentation and Codebase Hygiene

Stale docs are bugs. Code, comments, markdown, and configs stay in sync at all times.

## README.md (install.doctor Template)

```markdown
<div align="center">
  <img alt="" src=".config/assets/logo.png" width="148" height="148" />
  <h1>Project Name</h1>
  <p><em>One-line description</em></p>
</div>

## Overview
## Features
## Quick Start
## Tech Stack
## Documentation
## License
```

Include only relevant sections and real assets. Check rendered headings, paths and commands from a fresh checkout. Link badges only to verifiable reports. Keep GitHub Actions disabled by default.

## CLAUDE.md Standards

- **Required sections:** What This Is, Tech Stack, Project Structure, Key Patterns, Commands, Current State
- Keep <200 lines
- Check after each session. Update when durable facts change. Keep private session details out of shared files.
- Keep shared project instructions aligned with AGENTS.md and GEMINI.md. Verify each client loads its own entry point and referenced instructions.

## Code Comments

### When

- WHY (not what)
- Complex algorithms
- Workarounds with issue links
- API contracts
- Security decisions

### Never

- Restating code
- TODO without issue link
- Commented-out code (git has history)

```typescript
// Preserve the event ID across retries so the consumer can deduplicate delivery.
```

## JSDoc

Every exported function — `@param`, `@returns`, `@example`, `@see` (with URL). Descriptions <2 sentences.

## Stale Code Removal

### Remove

- Commented-out code
- Unused imports
- Dead functions
- TODO >30 days without issue
- `console.log` debug
- Temporary debugging fixtures after confirming no tests or consumers need them

### Keep

- Applied migrations and their ordering. Correct deployed schemas through reviewed forward migrations.
- User-written code
- Documented workarounds with links
- Active feature flags

**Rule:** Never remove user code without asking. Review findings from the installed Knip version against entry points, dynamic loading and public consumers before deleting anything.

## Sync Protocol

- **Every session** — README matches reality, CLAUDE.md current, remove deleted file refs
- **Feature completion** — update README features, CLAUDE.md patterns, relevant skills
- **Refactor** — update all docs, rename refs, grep for old names, update project structure

## Naming Conventions

- **Files** — kebab-case
- **Functions** — camelCase
- **Types** — PascalCase
- **Constants** — SCREAMING_SNAKE
- **DB columns** — snake_case

## Quality Checks

```bash
rg -n -g '*.ts' 'TODO|FIXME|console\.log' src
pnpm exec knip --reporter compact
```

## Ownership

- **Owns:** README template, CLAUDE.md standards, code comment quality, JSDoc, stale code removal, cross-project sync, AI-readable formatting
- **Never owns:** Content writing (→09, 22), implementation (→06), testing (→07), deployment (→08)
