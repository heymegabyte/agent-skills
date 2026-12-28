# Skill Retrospective

## Trigger phrases

- "review my skills"
- "what skills need updating"
- "skill audit"
- "run a retrospective on skills"
- "check skill health"

## When to use

A skill library needs review after behavior changes, repeated routing misses or substantial growth.

## When not to use

You need only to install a skill or inspect one failing invocation.

## Full reusable prompt

```text
Audit the selected skill library and its actual discovery paths. Inventory authored SKILL.md files, bundled resources, installed projections and client capabilities. Record revision, source path, skill name and discovered description. Distinguish multiple installations of one source from distinct skills sharing a name.

1. Parse frontmatter and inspect the full instructions, references and executable examples. Identify stale versions, missing dependencies, broken links and unsafe default actions. Do not execute untrusted scripts.
2. Score accuracy, usefulness, token efficiency, uniqueness and trigger coverage separately from 1 to 5. Record missing usage evidence as unknown. Explain each score. A rare recovery skill can be critical.
3. Run a realistic positive request, a near miss and a negative control in an authorized test environment. Distinguish discovery, selection, loading and successful execution. Report the actual client and changes to behavior.
4. Recommend a targeted update, consolidation or retention. Before proposing an archive, check dependent prompts, links, aliases, recovery paths and unique behavior. Never remove a skill solely on its score.
5. For authorized edits change the canonical source, refresh supported projections and rerun the same checks. Report remaining untested clients.
```

## Expected outputs

Skill | Source | Client | Scores and evidence | Action | Retest

## Verification checklist

- [ ] Each scope includes discovery evidence and any missing runtime checks.
- [ ] Repeated projections and distinct capabilities were assessed separately.

## Related skills

- `agentskills-retrospective`

## Last updated

2026-12-21

For engineering and audit work, apply the [parallel dispatch policy](../rules/parallel-multi-swarm-orchestration.md). Run independent work concurrently and assign all suitable work to OpenCode with DeepSeek via LiteLLM when it improves delivery time at the required quality. Use Codex, Gemini, or Claude for work that materially benefits from premium capability or independent review.
