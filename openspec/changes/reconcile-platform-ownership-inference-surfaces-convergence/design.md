# Design: shared-platform policy version 2 reconciliation

**Architect:** codex  
**Architect Role:** assigned

## Context

`reference/platform-stack.json` is already schema version 2, scopes eight products, and lists six governing rules. The Python validator still hard-codes schema version 1, six products, and four rules. Its `test_unsupported_schema` changes the fixture to version 2—the current version—so it no longer tests unsupported-version behavior. This is pre-existing drift, not evidence that schema v2 is invalid.

Current prose is directionally close but ambiguous. `theme.tools` is described as the shared-utility source while `ui.theme.tools` is also called the component source. An internal LiteLLM gateway reference says production apps do not call LiteLLM, while the current shared package catalog includes `@theme.tools/ai-gateway`, a Cloudflare-native absorption of permitted LiteLLM capability. OnePrompt's accepted migration direction removes System Services and obsolete Hosting UI while preserving operational capabilities. The convergence controller now has linked architecture across three repositories but no canonical agent policy spelling out its nine commands and ownership boundaries.

## Goals / Non-Goals

**Goals:**

- Make ownership statements mechanically consistent across human rules, execution prompts, packs, routing, manifests, and generated distributions.
- Distinguish product inference architecture from internal development-agent provider policy.
- Express surface retirement as removal of product concepts, not deletion of infrastructure.
- Prevent duplicate convergence controllers, schedulers, state authorities, or service identities.
- Make schema-v2 validation fail closed on semantic drift with meaningful negative controls.

**Non-Goals:**

- Implementing or publishing `@theme.tools/ai-gateway` or the shared convergence package.
- Migrating OnePrompt routes, service definitions, or a live SQLite database.
- Changing the internal subscription-CLI ban on paid Anthropic/OpenAI API substitution.
- Automatically editing generated adapters before canonical sources are reconciled.
- Claiming that policy completion proves consumer installation, deployment, or host synchronization.

## Decisions

### 1. Separate source ownership from catalog delivery

The `heymegabyte/theme.tools` repository is the sole implementation authority for all reusable code: themes, tokens, UI components, visual compositions, schemas, renderers, workflows, integrations, inference routing, testing utilities, and other cross-site engines. Published packages use the `@theme.tools/*` or established compatibility scope and immutable artifacts.

`ui.theme.tools` is the deployed Storybook/docs/catalog/review surface generated from that source. It provides stories, interaction/accessibility evidence, manifests, API guidance, and visual review; it is not a second source repository, package registry, mutable production dependency, or place for direct edits. Rules should say “documented at ui.theme.tools,” not “owned by ui.theme.tools.”

Consumer repositories own product configuration, tenant content, credentials, authorization, routes, bindings, and thin composition/integration wiring. A missing reusable capability is implemented and released in theme.tools first, then consumed by immutable version/digest. New/material visual work still requires the existing explicit Figma approval.

### 2. Scope LiteLLM decisions by runtime and purpose

Product inference uses `@theme.tools/ai-gateway`: a Cloudflare-native implementation of approved routing, provider compatibility, budgets, fallbacks, guardrails, and telemetry concepts derived from legally reusable LiteLLM material. It runs on supported Cloudflare primitives and does not claim the upstream Python proxy runs unchanged in Workers. Every absorption retains upstream provenance, file-level licensing, compatibility tests, and current API/price/runtime checks.

Blanket statements that production products may never use LiteLLM-derived capability are superseded. Product applications consume the shared Cloudflare-native package and Cloudflare AI Gateway according to their threat, entitlement, and cost model; they do not independently deploy competing per-app gateways or implicitly route through the internal development proxy.

Internal agent execution remains a separate axis: Claude and Codex use official subscription CLIs through the credential-scrubbing launcher; OpenCode throughput may use the authorized internal LiteLLM/DeepSeek gateway under `rules/agent-provider-policy.md`. Product gateway approval does not authorize paid API substitution for internal CLI work, credential extraction, shared customer/internal keys, or silent billing changes.

### 3. Retire product surfaces, preserve supported capabilities

The canonical OnePrompt/ProjectSites migration policy marks `System Services` and the obsolete generic `Hosting` UI as retired concepts. Navigation items, screens, routes, shortcuts, permissions used only by those screens, help references, fixtures, and claims of parity must be removed or explicitly retired. They must not be preserved by renaming a generic infrastructure dashboard.

Infrastructure remains available through task-oriented supported paths:

- Automations for flows, triggers, schedules, executions, and reusable actions.
- Integrations for connections, credentials, webhooks, and syncs.
- Sites, publishing, deployments, domains, rollback, and environment controls for generated-site hosting behavior.
- API/Settings for scoped configuration and developer operations.
- Operator observability/status surfaces for platform health, without customer-facing System Services branding.

Route migration must be deliberate: stale public/product routes receive the repository's documented redirect, not-found, or gone behavior and tests; retained backend infrastructure must have a named supported owner and consumer. Removal evidence distinguishes deleted UI from preserved infrastructure.

### 4. Define one convergence ownership model

The canonical operator interface consists of exactly nine commands:

1. `install`
2. `start`
3. `status`
4. `logs`
5. `once`
6. `pause`
7. `resume`
8. `stop`
9. `verify`

Responsibilities are exclusive:

- `agent-skills` owns policy, command semantics, safety/verification expectations, and cross-repository guidance—never runtime state or service installation.
- `theme.tools` owns reusable typed convergence contracts, fencing/state machine, SQLite adapter, migrations, and conformance fixtures in `@theme.tools/workflows`—never OnePrompt prompts or host service-manager policy.
- OnePrompt owns the thin product CLI/worker, combined prompt, ready-slice selection, checks, deployment/smoke policy, budget values, mutation guards, and evidence—never a copied controller implementation or portable service provisioning.
- `install.doctor` owns portable launchd/systemd definition generation, path/artifact verification, lifecycle operations, legacy adoption/rollback, and manager observation for the single identity `tools.theme.oneprompt.converge`—never selection/deployment policy or a parallel desired-state machine.

The canonical SQLite database is the only desired-mode/ownership authority. One active local writer is fenced by monotonically increasing epoch. Installation is inert. Pause/stop intent commits before termination. Status separates manager, worker, heartbeat, progress, blocker, budget, and artifact evidence. Logs are diagnostic only. No repository introduces a duplicate cron, label, pause file, or controller.

### 5. Make schema version 2 the executable policy contract

The validator will accept exactly schema version 2 and validate its complete shape rather than carrying disconnected constants. It must check:

- exact current product scope and governing rule list;
- package/source/catalog ownership semantics;
- mandatory product choices including `@theme.tools/ai-gateway` and the internal-provider separation;
- retired surface identifiers and supported replacement capability owners;
- the ordered nine-command set and repository responsibility map;
- immutable distribution files and pack/router/entrypoint discovery;
- provenance/review date and linked source existence.

Tests begin with the current v2 document as the positive fixture. Unsupported-version controls use version 1 and a future version such as 3. Each new semantic invariant gets an isolated mutation test. Malformed/missing fields must produce stable actionable errors rather than type exceptions.

### 6. Edit canonical sources, then regenerate and verify

Implementation first reconciles canonical rules, prompt, manifest, and validator. Generated `.agents/skills` and harness manifests are updated only through existing generators. Because many target files are already dirty, the implementer must inspect diffs and merge the policy changes without discarding unrelated testing/editorial work.

Validation uses focused policy tests first, then repository-required router, generated-skill, package-closure, skill, and pack checks. A validator pass proves policy wiring only. Consumer acknowledgements and linked repository verification remain separate evidence.

## Rollout

1. Capture the current dirty-file overlap and schema-v2 failing baseline without rewriting it.
2. Add failing policy tests for each reconciled invariant and the corrected unsupported-version controls.
3. Reconcile canonical prose and machine-readable schema, then repair the validator.
4. Regenerate supported adapters/manifests through canonical tooling and inspect the diff.
5. Run focused and required repository validation.
6. Publish through the authorized main workflow only after preserving concurrent changes and reviewing push-triggered effects.
7. Record consumer acknowledgement separately for OnePrompt, theme.tools, and install.doctor; policy publication alone is not runtime convergence.

## Rollback

Retain the previous policy revision and schema-v2 document digest. If a consumer cannot adopt, roll that consumer back to its prior immutable policy pin while keeping the new policy change and incompatibility evidence open. Do not restore contradictory blanket statements or duplicate runtime controllers as a successful rollback; repair the compatibility boundary instead.

## Open Questions

- The policy may add `@theme.tools/ai-gateway` to an extended-library registry rather than renumbering the existing default 28; implementation must preserve the current catalog's truthful package classification.
- Exact retired-route HTTP behavior remains a OnePrompt repository decision, but the policy must require explicit tested behavior and prohibit silent retention of the old product concepts.
