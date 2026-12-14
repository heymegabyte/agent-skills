# Fleet reconciliation

- Use [native company scope](https://docs.paperclip.ing/api/companies),
  [agents](https://docs.paperclip.ing/api/agents) and [approvals](https://docs.paperclip.ing/api/approvals).
  A name or local profile cannot authorize a hire, resume an agent or change a reporting relationship.
- The old [psql](https://www.postgresql.org/docs/current/app-psql.html) invocation lacked error-stop
  and split unaligned data by pipes. Separate [transactions](https://www.postgresql.org/docs/current/tutorial-transactions.html)
  also left partial state. Use the owner's native versioned reads and writes instead of direct SQL.
- [Skill sync](https://docs.paperclip.ing/reference/skills/) replaces the requested set.
  Preserve existing keys and pinned versions, fail on ambiguous references and verify installed entries.
  Require the owner to expose authoritative pins separately when a snapshot contains only strings.
- Use the shared [YAML loader](https://pyyaml.org/wiki/PyYAMLDocumentation) for multiline agent metadata.
  Resolve [workspace](https://docs.openclaw.ai/concepts/agent-workspace) files from packaged profiles.
  Keep [agent identities](https://docs.openclaw.ai/concepts/multi-agent) distinct, preserve unrelated
  [configuration](https://docs.openclaw.ai/gateway/configuration-reference) and ordered
  [fallbacks](https://docs.openclaw.ai/concepts/model-failover).
- A trusted host adapter owns short-lived access, native approval, conditional updates and readback.
  Keep [gateway secrets](https://docs.openclaw.ai/gateway/secrets) outside the catalog. Removing a literal
  does not revoke it. The owner must [rotate exposed values](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository).
- Separate [import from CLI execution](https://nodejs.org/api/esm.html). Compare
  [SHA-256](https://nodejs.org/api/crypto.html) over deterministic plans and verify each scoped result.
  A partial run cannot imply fleet parity. Re-read before retrying.
