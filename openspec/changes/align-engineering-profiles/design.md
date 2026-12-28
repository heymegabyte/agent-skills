## Decisions

- Limit the planning role to file inspection. [Claude subagents](https://code.claude.com/docs/en/sub-agents) expose tools independently of the prose instructions.
- Use [D1 migration records](https://developers.cloudflare.com/d1/reference/migrations/) and separate recovery plans. [Foreign key actions](https://developers.cloudflare.com/d1/sql-api/foreign-keys/) can affect child rows during a rebuild.
- Respect [public package entry points](https://nodejs.org/api/packages.html) and [Git index boundaries](https://git-scm.com/docs/git-diff) before simplifying source or formatting files.

## Verification

Inspect the original failure cases and test corrected tool grants, recovery guidance, reference checks and index preservation. Run profile, routing, policy and OpenSpec checks. No production operations are needed.
