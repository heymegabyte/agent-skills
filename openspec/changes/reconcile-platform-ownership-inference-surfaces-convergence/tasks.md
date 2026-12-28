# Tasks

## 1. Baseline and collision safety

- [x] 1.1 Inventory current dirty overlap across canonical platform rules, prompt, manifest, validator/tests, packs, router, package distribution, and generated adapters; preserve unrelated testing/editorial work and record exact pre-change diffs.
- [x] 1.2 Run the existing platform-policy validator/tests and capture the pre-existing schema-v2 drift: manifest version 2 versus validator version 1, expanded eight-product scope versus six-product constant, six governing rules versus four-rule constant, and the ineffective test that mutates version 2 to version 2.
- [x] 1.3 Add failing focused tests for source/catalog ownership, product-versus-internal LiteLLM policy, retired System Services/Hosting surfaces, all nine convergence commands, exclusive repository responsibilities, canonical service identity, and duplicate-state-authority rejection.

## 2. Canonical policy reconciliation

- [x] 2.1 Update canonical shared-platform and component-governance rules to state that theme.tools owns every reusable implementation and package while ui.theme.tools is the generated Storybook/docs/catalog/review surface; remove contradictory source-ownership wording without weakening Figma, accessibility, Storybook, or immutable-package gates.
- [x] 2.2 Update integration/inference guidance to recognize the Cloudflare-native `@theme.tools/ai-gateway` LiteLLM-derived product capability with provenance/license/runtime/budget gates, replacing blanket product exclusion while preserving internal subscription-CLI and OpenCode/DeepSeek gateway policy exactly.
- [x] 2.3 Add explicit retirement guidance for System Services and obsolete Hosting UI, mapping preserved infrastructure to Automations, Integrations, Sites/publishing/deployments/domains, API/Settings, and operator status without retaining or renaming the retired product concepts.
- [x] 2.4 Add the ordered `install`, `start`, `status`, `logs`, `once`, `pause`, `resume`, `stop`, `verify` contract and exclusive agent-skills/theme.tools/OnePrompt/install.doctor ownership split, including `tools.theme.oneprompt.converge`, canonical SQLite state, inert install, fencing, truthful status, and no duplicate scheduler/controller.
- [x] 2.5 Reconcile the platform execution prompt, pack/routing discoverability, machine-readable contract, and relevant cross-links so agents load the focused guidance only when applicable and no stale rule has equal authority.

## 3. Schema-v2 validator repair

- [x] 3.1 Define the complete schema-v2 machine-readable fields for ownership, product inference, retired surfaces/replacement owners, convergence commands/responsibilities/identity, scope, rules, provenance, and distribution; validate explicit unknown/missing-field behavior.
- [x] 3.2 Upgrade `scripts/check-platform-policy.py` from schema v1/six-product/four-rule assumptions to exact schema v2, stable diagnostics, and complete semantic validation without treating product runtime policy as internal provider policy.
- [x] 3.3 Repair the positive fixture to use current schema v2 and change unsupported-version controls to actual old/future versions; add one negative mutation test per new invariant and prove each fails for the intended reason.
- [x] 3.4 Verify package distribution includes every new/updated canonical source and excludes no required policy artifact; keep generated adapters out of hand-edited source authority.

## 4. Regeneration and repository verification

- [x] 4.1 Regenerate `.agents/skills` and supported harness manifests through existing generators after canonical sources pass focused tests; inspect output for contradictory copies, missing cross-links, or unrelated churn.
- [x] 4.2 Run `python3 scripts/check-platform-policy.py`, its unit tests, `python3 -m unittest bin/__tests__/skill_router_test.py -v`, `node bin/check-route-health.mjs`, `node bin/gen-codex-skills.mjs --check`, `node bin/check-package-closure.mjs`, `scripts/validate-skills.sh`, and `node scripts/validate-packs.mjs`; classify failures without weakening gates.
- [x] 4.3 Run strict OpenSpec validation and a bounded `node bin/run-perfect-loop.mjs`; inspect the final diff for overwritten concurrent work, generated-source inversion, obsolete blanket exclusions, missing commands, or claims that policy equals deployed capability.

## 5. Cross-repository acknowledgement

- [ ] 5.1 Record the exact agent-skills revision and policy-v2 digest consumed by theme.tools change `extract-portable-convergence-control-plane`, OnePrompt's active convergence change, and install.doctor change `adopt-shared-oneprompt-convergence-controller`.
- [ ] 5.2 Verify each consumer's ownership gates against the reconciled contract: shared implementation only in theme.tools, thin OnePrompt product wiring, portable install.doctor service lifecycle, and no retired OnePrompt UI surface or duplicate convergence authority.
- [ ] 5.3 Keep unavailable package publication, live service adoption, product deployment, and consumer synchronization explicitly unverified; do not claim the new policy updated a host or application merely because repository checks passed.
