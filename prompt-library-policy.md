# Prompt Library Policy

Maintain the canonical library in `~/.agentskills/prompts/`. Use `prompts/00-index.md` to distinguish focused workflows from specialized deployment prompts.

## Rules

- Keep at most ten active numbered workflows. At capacity, merge or archive an existing entry before adding another.
- Update an existing workflow when it already covers at least 80% of the intended task. Compare inputs, exclusions, outcomes and verification.
- Reserve the separate specialized index for named environments with distinct source or deployment requirements. Check prerequisites and authorization before use.
- Keep each focused prompt self-contained. Include trigger phrases, applicable scope, exclusions and one complete fenced block. A prompt cannot authorize new access or external effects.
- Use Markdown without frontmatter for focused templates. Keep examples only when they clarify execution or failure handling.
- Review quarterly. Treat thirty days of demonstrated nonuse as an archive candidate. Missing usage records alone cannot establish inactivity.
- Before an authorized archive, inspect incoming references and preserve the reason and successor under `archives/` per `archives/README.md`. Exclude sensitive content.

## Numbered prompt file format

````markdown
# <Title>

## Trigger phrases

- "<typical user wording>"

## When to use

- <applicable task and prerequisites>

## When not to use

- <exclusion or missing authorization>

## Full reusable prompt

```text
<Specify the target, permitted actions, constraints, evidence and stop conditions.>
```

## Expected outputs

- <observable result>

## Verification checklist

- [ ] <command or check and expected result>

## Related skills

- `<skill-name>`

## Last updated

YYYY-MM-DD
````

## Verify each change

- Update the index in the same change as the addition, merge, rename or archive. Compare both index sections against the active files and check for duplicate numbers.
- Render the Markdown and copy only the reusable block. Test it on a representative request and a nearby excluded request using safe examples.
- Check that the result matches the expected outputs and respects scope. Record any unresolved dependency or ambiguity.
- Use `routing-matrix.md` when the underlying need is a persistent rule, executable hook or reusable skill.
