# Offline route planner

Run `python3 scripts/route.py facts.json` from this skill directory. The input is a single object containing verified facts. Use the example below. It returns the primary route and native workers when no Orca host is available. Remove native capacity and execution becomes serial. The planner neither authorizes nor calls a service.

```json
{
  "kind": "app", "state": "new", "orca": "absent",
  "routes": {"primary": "ready"}, "account_confirmed": true,
  "paperclip_owned": true, "owner_confirmed": true,
  "parallel": true, "independent": true,
  "budget_confirmed": true, "native_workers": true
}
```

- Required `kind` is app, composio, paperclip, cloudflare-api, local or model. For app tasks, qualify primary, native and composio in order. For a dedicated operation specify that kind explicitly. Use only one action per plan.
- Required `state` is new, pending, uncertain, completed or denied. Inspect dispatch and provider receipts first. Only new work can be planned.
- Required `orca` is verified, absent, offline, running or unknown. Verified means the intended host supports supervised work and grants it. Running means a prior task may be active. A worker already assigned to that task sets the worker flag.
- Required `routes` maps primary, native, composio, paperclip, cloudflare-api, local or model to ready, missing, unknown or denied. Missing means the operation is unsupported. Unknown is the default. Ready means it has been tested with the correct identity. An access denial is binding across equivalent routes.
- Optional boolean flags default to false. Set `account_confirmed` after checking the principal and target, `paperclip_owned` for governed work and `owner_confirmed` for verified assignment, checkout and approvals. Set `write` for any external effect, `effect_approved` only for explicit authority over the exact payload and scope. Writes stay with one owner.
- `native_advantage` requires a documented fidelity or scope benefit. Composio needs all of `operator`, `consent` and `inner_grant`. Worker status forbids inheriting operator access.
- `parallel` requires `independent` scopes and `budget_confirmed`. Set `native_workers` only for existing authorized capacity. `orca_only` forbids substitution. An assigned `worker` never dispatches nested work. Model calls require a confirmed budget.

On hold, resolve the reason through the original owner. Omit all IDs, tokens, URLs and customer data.
