# Historical path verification

All 56 records reproduced from the archived ledger. All their integration commits were ancestors of the corresponding observed main branch. Git returned 161 of 166 task paths at the recorded commits. The other five references are accounted for below. Later file presence cannot establish that those files were tested at the earlier commit.

| Task | File absent at integration | Later revision with the complete path set |
| --- | --- | --- |
| 3.4 | bin/theme-tools-research-rail.ts | 034354cd4e61d62005510c58db7208a3e35c37eb |
| 4.2 | tests/evidence-gated-orchestrator.test.ts | 04490ce5d118939a051b0c6fb51c786bec96c2f9 |
| 6.2 and 6.3 | bin/swarm-execution-kernel.ts | 04490ce5d118939a051b0c6fb51c786bec96c2f9 |
| 10.6 | openspec/changes/operational-prompt-hydration-workflow/evidence/task-10.6-remote-integration.json | 61f41f6938b6ac765ebaafe287fbaa13a08db521 |

The full checkout check used `THEME_TOOLS_CHECKOUT` and `npm run check:release-probe`. The Git comparison records path presence and ancestry. Historical CI outcomes were not rerun.
