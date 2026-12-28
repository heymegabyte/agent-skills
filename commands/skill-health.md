---
description: Run quality-scores + token-budget + dep-graph, interpret results, flag missing budgets, orphans, and oversize skills
argument-hint: [optional pack filter]
---

Use this command after a skill change or before release. Run from the source checkout with Node 24, Python 3.9+ and PyYAML 6.

## Select the scope

- Run all three commands below. For a single pack, append `--pack NAME` to each command using a declared name from `_packs/`.
- Treat the optional argument as one pack name. Never execute it as shell syntax.
- A pack with only rules or helpers has zero skills. Unknown names are errors.
- Full skill reports include named extensions. Numbered skills can belong to several packs.

## Checks

1. Run `node bin/skill-quality-scores.mjs --threshold 13` to review scores of 12 or less.
   - The maximum is 23 for numbered skills and 20 for named extensions. Review weak descriptions and missing references in context.
   - Check orphaned numbered skills with `npm run validate:packs`. Align the frontmatter claim with an actual membership.
2. Run `node bin/skill-token-budget.mjs` to review declared token budgets.
   - Use one standalone positive marker such as `<!-- budget: ~500 -->` in the skill body outside examples.
   - Missing, malformed and duplicate declarations contribute nothing to totals. Measure with the target tokenizer before proposing a budget.
   - Shared skills count once per selected pack and once overall. A zero total can mean no declarations.
3. Run `node bin/skill-dep-graph.mjs` to inspect shared membership among skills, rules and helpers.
   - Add `--dot` for an undirected Graphviz graph. An edge means both entries share a pack. It implies no execution order.
   - Review packs above 15 members for coherence. Keep related entries together when splitting would make them harder to find.

## Measure entry tokens

- Use a Python virtual environment with PyYAML 6 and `tiktoken==0.12.0`. Run `node bin/skill-token-budget.mjs --measure`.
- The first run may download the public vocabulary. Counting runs locally without provider credentials.
- Regenerate stale mirrors with `node bin/gen-codex-skills.mjs`. The check verifies the entire mirror before measuring selected skills.
- The [o200k_base tokenizer](https://github.com/openai/tiktoken) counts the source, flat mirror and directory mirror separately, including frontmatter and the marker.
- Initial budgets round the largest count up to a multiple of 100. Review overruns before increasing a marker. Remeasure after edits.
- Linked references and client instructions are outside this estimate. Other tokenizers can give different counts.

## Outputs

- Report each finding with the skill or pack, supporting evidence and proposed fix.
- Apply authorized changes and rerun the three reports with the same scope. Record any remaining gaps.
