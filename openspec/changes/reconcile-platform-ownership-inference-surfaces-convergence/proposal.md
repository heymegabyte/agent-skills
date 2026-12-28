# Proposal: reconcile shared-platform ownership, inference, retired surfaces, and convergence control

**Architect:** codex  
**Architect Role:** assigned

## Why

The platform policy has accumulated four contradictory interpretations:

- Some rules call `ui.theme.tools` the component source even though all reusable implementation now belongs in the `theme.tools` repository and `ui.theme.tools` is its published Storybook/docs/catalog surface.
- Older text blanket-excludes LiteLLM from product applications even though `@theme.tools/ai-gateway` is the approved Cloudflare-native, LiteLLM-derived product capability. That product decision must remain separate from internal subscription-CLI and OpenCode/DeepSeek routing policy.
- ProjectSites migration inventory still exposes System Services and obsolete Hosting UI concepts even though OnePrompt must remove those product surfaces while retaining their useful infrastructure through supported Automations, integrations, publishing, domain, API, settings, and operator paths.
- Convergence responsibilities and the nine required operator commands are spread across OnePrompt, `theme.tools`, and `install.doctor`, allowing duplicate controllers or service identities.

The machine-readable platform contract has also already moved to schema version 2 while `scripts/check-platform-policy.py` still accepts only version 1 and validates the old six-product/four-rule shape. The current valid contract therefore fails its own validator, and the schema regression test no longer plants a different version.

## What Changes

- Make `theme.tools` the unambiguous source repository and package authority for every reusable implementation, including UI; define `ui.theme.tools` strictly as the deployed Storybook, documentation, manifest, and review catalog.
- Recognize `@theme.tools/ai-gateway` as the Cloudflare-native LiteLLM-derived product capability, subject to license/provenance/runtime gates, while preserving the separate internal subscription-CLI and OpenCode/DeepSeek-through-LiteLLM policy.
- Require complete removal of System Services and obsolete Hosting UI product surfaces without deleting or disguising the underlying supported infrastructure.
- Define the nine convergence commands and a single ownership split: agent-skills policy, shared controller in `theme.tools`, product worker/CLI in OnePrompt, and portable service lifecycle in `install.doctor` under `tools.theme.oneprompt.converge`.
- Upgrade policy validation and fixtures to schema version 2, including negative controls for ownership, product inference, retired surfaces, command coverage, and responsibility drift.

## Capabilities

### New Capabilities

- `shared-platform-policy-v2`: one consistent, machine-validated contract for shared implementation ownership, product inference, retired UI surfaces, and convergence operations.

### Modified Capabilities

- None. This repository has no synchronized base OpenSpec for the affected rules; the new capability will become the durable policy-v2 authority when implemented and archived.

## Impact

- Expected implementation surfaces include the scoped platform rules, execution prompt, platform pack/routing/distribution references, `reference/platform-stack.json`, policy validator/tests, and generated skill adapters through the canonical generation workflow.
- No product code, shared package, UI, service, or live host is changed by this architecture-only step.
- No new or materially changed UI is designed; Figma approval is not applicable to the policy reconciliation itself.
- The repository has extensive concurrent dirty work. Implementation MUST preserve it, edit canonical sources rather than generated adapters, and reconcile overlapping files deliberately instead of overwriting them.
- Linked implementation changes are `theme.tools/openspec/changes/extract-portable-convergence-control-plane` and `install.doctor/openspec/changes/adopt-shared-oneprompt-convergence-controller`.
