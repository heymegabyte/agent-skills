---
last_reviewed: 2026-12-21
superseded_by: null
name: "agent-neutrality"
priority: 2
pack: "ai"
triggers:
  - "agent neutral"
  - "agent-neutral"
  - "de-claude"
  - "platform neutral"
  - "rebrand agent skills"
paths:
  - "rules/**"
  - "**/SKILL.md"
  - "_router.md"
---

# Agent Neutrality — No Privileged Tool

Use Agent Skills for shared procedures. Check client discovery and permission boundaries before relying on the same instructions in another tool.

## Default phrasing

- Describe the outcome, inputs, evidence and required permissions first. Name a client when its native behavior matters.
- Keep shared content in canonical skills and rules. Regenerate adapters from their sources. Preserve historical records, native names and identifiers.
- Repository instructions guide a client within its higher-priority constraints. Matching text alone cannot establish identical runtime behavior.

## Client discovery

- [Claude Code](https://code.claude.com/docs/en/memory) loads applicable `CLAUDE.md` files and rules. Inspect loaded paths with `/memory`.
- [Codex](https://developers.openai.com/codex/guides/agents-md/) resolves `AGENTS.md` and applicable overrides. Check the working directory and instruction limits.
- [Gemini CLI](https://geminicli.com/docs/cli/gemini-md/) uses `GEMINI.md` by default. Check configured filenames and inspect the current context with `/memory show`.
- [OpenCode](https://opencode.ai/docs/rules/) supports `AGENTS.md` and configuration-dependent fallbacks. Inspect the active configuration before assuming a fallback loaded.
- `agy login --status` checks Antigravity. It cannot establish Gemini CLI authentication, model access or billing. Follow [provider policy](agent-provider-policy.md).

## Adapter exceptions

- Preserve platform-specific hooks, plugin paths, model identifiers, permissions and command syntax in their applicable adapters.
- Keep product API settings separate from development tools. Never copy credentials or broaden access to reproduce another client's configuration.
- Leave dated records intact. Correct active guidance and link superseding decisions where useful.

## Verifier recipe

- Follow [the portability reference](../reference/multi-harness-portability.md). Check the canonical source, packaged files and installed location separately.
- In each available client, use a harmless scoped instruction and a control outside its scope. Inspect the effective file list when supported.
- Verify skill discovery, authentication, tool permissions and task behavior independently. Report untested clients and preserve only redacted evidence.
