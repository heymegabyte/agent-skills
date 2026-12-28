## Decisions

- Distinguish the local hook implementation from the [Claude Code Stop contract](https://code.claude.com/docs/en/hooks). A reminder cannot certify a turn.
- Scope the numbered cap to the ten focused workflows in `prompts/00-index.md`. Require review before retiring entries.
- Use checkout-relative references and a read-only Git inspection before any authorized synchronization.
- Distinguish receipt digest verification from independent review of the referenced revision and target coverage.

## Verification

- Check the prompt inventory against its index, including specialized entries. Exercise the documented tests with no live effects.
- Validate Markdown, the change specification and repository whitespace.
