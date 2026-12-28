## Decision

Match concrete user requests without broad single-word triggers. Keep priorities and packs unchanged. These ranges cover only edited routing metadata. The historical changelog remains outside phrase matching.

## Research by section

### rules/ai-seniority.md

- Lines 7–9. Route explicit principal engineering judgment requests. [Code review](https://google.github.io/eng-practices/review/reviewer/looking-for.html) [Codex skills](https://developers.openai.com/codex/skills/) [YAML sequences](https://yaml.org/spec/1.2.2/)

### rules/context-spillover.md

- Lines 7–9. Recognize requests to check related files for the same defect. [Code review](https://google.github.io/eng-practices/review/reviewer/looking-for.html) [Skill authoring](https://agentskills.io/skill-creation/best-practices) [YAML sequences](https://yaml.org/spec/1.2.2/)

### rules/feature-expansion-mandate.md

- Lines 6–8. Identify explicit feature expansion requests, avoiding generic product edits. [Task analysis](https://www.nngroup.com/articles/task-analysis/) [Agent Skills](https://agentskills.io/specification) [YAML sequences](https://yaml.org/spec/1.2.2/)

### rules/god-tier-engineering.md

- Lines 7–9. Use requests for advanced patterns without triggering on generic code changes. [Code review](https://google.github.io/eng-practices/review/reviewer/looking-for.html) [Codex skills](https://developers.openai.com/codex/skills/) [YAML sequences](https://yaml.org/spec/1.2.2/)

### rules/ideal-architecture-loop.md

- Lines 6–8. Use end-to-end architecture questions, keeping incidental reviews separate. [Architecture views](https://c4model.com/) [Claude skills](https://code.claude.com/docs/en/skills) [YAML sequences](https://yaml.org/spec/1.2.2/)

### rules/predictive-completeness.md

- Lines 7–9. Focus on requests for missing journeys and requirements. [Task analysis](https://www.nngroup.com/articles/task-analysis/) [Planning](https://www.w3.org/WAI/planning-and-managing/plan/) [YAML sequences](https://yaml.org/spec/1.2.2/)

### rules/solo-rituals-eliminated.md

- Lines 7–9. Match explicit solo process simplification. [Small batches](https://dora.dev/capabilities/working-in-small-batches/) [Skill authoring](https://agentskills.io/skill-creation/best-practices) [YAML sequences](https://yaml.org/spec/1.2.2/)

### rules/supervisor-skills-index.md

- Lines 7–9. Route supervisor skill discovery separately from supervisor dashboard changes. [Agent Skills](https://agentskills.io/specification) [Codex skills](https://developers.openai.com/codex/skills/) [YAML sequences](https://yaml.org/spec/1.2.2/)

### tests/rule-routing.test.py

- Lines 1–25. Use representative requests and a temporary override for the checkout. [unittest](https://docs.python.org/3/library/unittest.html) [Skill authoring](https://agentskills.io/skill-creation/best-practices)
- Lines 26–45. Index the complete inventory in memory and check exactly one scoped selection. [SQLite](https://docs.python.org/3/library/sqlite3.html) [unittest](https://docs.python.org/3/library/unittest.html)
- Lines 46–66. Reject duplicate phrase ownership, embedded words and generic prompts. Test case folding and repeated prompts. [Phrase matching](https://docs.python.org/3/library/re.html) [unittest](https://docs.python.org/3/library/unittest.html)

## Evidence boundary

These controls exercise literal phrase discovery. Embeddings, final prompt budgets and downstream provider choices are separate decisions.
