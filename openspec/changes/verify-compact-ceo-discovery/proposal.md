**Architect:** Codex
**Architect Role:** assigned

# Keep product guidance visible to Paperclip

## Why

Commit 17026024 reproduces three route-health failures on an unmodified checkout. The hook previews three suggestions. Earlier probes looked there for seven website recovery rules. A default prompt combining Stripe checkout with social login also loses the selected payments guide from the preview. An agent can miss a consequential requirement before it starts work.

## What Changes

- Verify both the prompt seen by an agent and the complete router plan in one isolated caller context.
- Retain explicit specialist priority. Surface a compound payments trigger among eligible suggestions, subject to the existing token budget.
- Verify that Paperclip CEO prompts expose the current operating guidance alongside other product work.

## Capabilities

### New Capabilities

- `compact-ceo-discovery` covers first reads and full website recovery.

## Impact

Limit the change to the shared router and integration tests. Existing authorization, enrollment, work ownership, provider policy and hosted accounts are unchanged.
