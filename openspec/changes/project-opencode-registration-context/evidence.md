# OpenCode worker roster readback

The pinned Paperclip operator returned 84 registrations in the configured company. OpenCode-local accounted for 42, with 40 paused and two idle. On the configured Ubuntu database, a read-only transaction with a five-second statement limit independently found 35 OpenCode-local registrations whose selected model contained DeepSeek. Five had a declared purpose. Three were labelled disposable qualification and two portfolio edge triage.

The 30 rows without a declared purpose are a reproducible **candidate roster**. The selector is company issue prefix `MEG`, adapter `opencode_local`, selected model containing `deepseek` case-insensitively, and absent or null `metadata.purpose`. The matching count alone does not identify the originally intended registered workers. No dedicated cohort field was present in the inspected registration metadata or configuration keys.

| Candidate placement | Idle | Paused | Total |
| --- | ---: | ---: | ---: |
| Active local environment | 1 | 11 | 12 |
| Active sandbox environment | 0 | 1 | 1 |
| Archived sandbox environment | 0 | 2 | 2 |
| Archived SSH environment | 0 | 7 | 7 |
| No environment assignment | 0 | 8 | 8 |
| Total | 1 | 29 | 30 |

Twenty-three select LiteLLM DeepSeek V4 Pro, six LiteLLM DeepSeek Flash, and one direct DeepSeek Chat. The direct registration is paused and lacks an environment assignment. Its configured route differs from the rollout's approved LiteLLM route.

The candidate set has 37 successful historical heartbeats over 23 registration IDs. None records a native session or runner instance ID. The idle candidate has one in-progress issue and one blocked issue. Its retained heartbeat counts are seven successful, three timed out, and two cancelled. The readback did not launch a worker, change a route, or change issue state.

The exact ordered IDs and placement snapshot are in the mode-0600 Ubuntu receipt `~/.local/state/emdash-context-audit/opencode-candidate.mC2vLBYa.json`. Its SHA-256 is `76ec8dcd4e9b5665b1290b9543e6b50ceb651ea99707ce99b2d384b7d0874cb6`. Authoritative cohort confirmation, approved placement and route assignment, and native per-registration receipts are still needed.
