# Review a fleet change

Use Node 24, Python 3 and PyYAML 6. Running `node bin/sync-paperclip-fleet.mjs` validates the
packaged profiles, skill references, fallback order and reporting structure without service access.
Add `--plan` to inspect the full local definitions. Keep the plan on the authorized host.

## Migration

- The former no-argument sync wrote SQL, copied shared credentials and replaced gateway settings.
  It now reports offline counts. Replace unattended calls with an explicit target and owner integration.
- Have the gateway owner revoke the old embedded credential and provision managed access.
  Avoid historical source packages that contain the old value.
- Use native hiring and skill import to resolve missing profiles or ambiguous slugs first. Bind each
  existing specialist by immutable company and agent IDs. Name and legacy labels are descriptive.
- Existing projects, company policies, gateway access, budgets, heartbeat settings, permissions,
  shared user preferences, tools and unrelated workspace files remain under host ownership.

## Native integration

A host administrator supplies a trusted local ES module. Only use a reviewed module from that host.
Its three exports must enforce the site's native authorization and conditional update semantics.

1. `read({companyId,target})` returns those identifiers, an opaque revision and the current managed
   `runtime` projection in the same shape as the target from `--plan`. Resolve relative workspace
   names against the authorized host home. Preserve all other files and configuration keys.
2. For a specialist include `agentId`, `status`, `adapterType` and `profile` with name, title, capabilities,
   supervisor runtime ID or null, and exact instructions. Require an idle OpenClaw gateway agent.
   Supply the company catalog as slug and key pairs, the native skill snapshot and an authoritative
   `pins` array of key and versionId pairs. An empty array asserts that no versions are pinned.
3. `authorize(change,digest)` must check the native approval for the exact target and proposed
   change. Return its id, matching digest and approved boolean. A digest alone grants no authority.
4. `compareAndApply(change,{digest,approvalId})` must recheck scope, approval and revision while
   holding the target lock. Recompute `beforeDigest` from the same managed profile fields, runtime, pins and desired skills under that lock. Abort on drift even if the revision did not change. Treat native role and owner annotations as read-only. Apply only the managed fields in `change.desired` through the host.
   Use native instruction history, validate workspace ownership and reject unsupported operations.
   The exported `syncAgentSkills(request,agentId,desiredSkills)` accepts a bound JSON transport
   with method, API path and optional body. It checks current assignments and reads back installation.
   Verify version pins from native persisted state. Return a new revision on the next read.

## Skill selection checks

- Bind exactly one profile per specialist. The planner rejects duplicate profile files and reuse of
  another specialist's reserved ID. The owner must verify all remaining bindings in the target company.
- Pass a dense array of canonical keys or exact `{ key, versionId }` pairs. Keep existing pins.
  The helper copies this selection before the first read and gives the transport a separate write copy.
- If the native snapshot includes `desiredSkillEntries`, supply every selected key exactly once.
  Use a null version for unpinned keys. Conflicts require a new review before another write.
- A keys-only snapshot cannot prove the selected versions. Check persisted pins under the same lock
  before and after sync. A successful helper call alone establishes only the attachment state.
- Unrelated external skills stay outside the managed selection. Duplicate entries or an explicitly
  unmanaged desired entry prevent verification. Investigate the adapter state before retrying.

## Operator sequence

- Supply each option once. The CLI checks target membership and the 64-character lowercase
  hexadecimal digest format before importing the owner. A valid request runs module startup code.
- Keep writes inside the approved conditional update. Loading the owner and reading state must be safe
  even when the supplied digest is stale.
- Run `node bin/sync-paperclip-fleet.mjs --owner "$OWNER_MODULE" --target "$TARGET"` with an
  absolute module path. Review the plan and current target before approving its digest.
- Repeat with `--apply "$REVIEWED_DIGEST"` for that single target. A fresh read must match
  the expected identity, profile, runtime, attachments and pins. Unchanged targets need no write.
- If interrupted, inspect the target and obtain a fresh review. Never assume rollback across services.
  A verified target says nothing about the health of other agents or an end-to-end production task.

See [Paperclip skill sync](https://docs.paperclip.ing/reference/skills/) and
[OpenClaw workspace boundaries](https://docs.openclaw.ai/concepts/agent-workspace).

## Product ownership during projection

The offline fleet renderer adds [shared application ownership](../policies/shared-product.md) once per role. Project-only runtimes receive it in their existing identity file. Only a profile with the CEO role receives [the product review procedure](../policies/ceo-maturity.md). Existing aliases use their canonical profile.

Check each role and runtime with `node --test tests/product-instructions.test.mjs`. Compare two generated plans. Inspect the package in an isolated consumer before using it on a host. The renderer neither grants access nor enables a runtime.

For an existing Paperclip agent, compare the effective entry, base revision and native owner. Preserve custom paths, unresolved edits and holds. Use the existing entry editor with the current revision, save the exact role suffix, then retrieve the file again. Check the bytes, writer and activity record. The response and a subsequent historical read can use different identifiers. Do not replay a save after an uncertain result. A later authorized run must prove adoption.

To withdraw an unchanged projection, use `withdrawProductInstructions` only after verifying the original and current hashes and role. Re-read the entry before saving the inverse. Escalate any intervening change to its owner.

New projections carry the role in a final comment. Validate the designated CEO against the root, runtime ID and canonical profile. Check the owner's current profile, runtime entry and other managed files on every read. Reject ambiguous, truncated, duplicated and wrong-role blocks, even during approval. A project-only target keeps the instruction in `IDENTITY.md`.

Earlier native entries can contain the shared paragraph and CEO procedure without the role comment. The full renderer will stop on those entries. Keep their original owner, role and revision receipts. To audit or withdraw one, re-read its native company, agent, role, revision and activity receipt. Match the exact previously recorded content and suffix hashes, detach only that suffix in memory and verify the original hash. A mismatch requires owner review. Only the native owner can submit the checked revision with a fresh base. Do not turn an adoption check into a full roster sync.

## Review a company’s product checklist

The [product checklist](../policies/paperclip-theme-tools-product-review.md) is optional. The required shared rule travels with each managed role. Keep the checklist outside global skill discovery and shared runtime homes. A company catalog entry proves availability in that company. Verify assignment, loading in a fresh session, action and product results separately.

- Read the approved Markdown as UTF-8 with its final newline. Check SHA-256 `6438f4950f863617abb513ae75d0e82e324b8d18ebdd481079d1c25d84a65eed` and the linked policy revision.
- Confirm company identity, owner, current authority and holds immediately before writing. Use the native company library with company scope, Markdown only and no executable assets. Check for an existing entry. Never replace one silently.
- Keep the original creation receipt private to the company. Recheck the owner, company, skill ID, version ID, digest, trust, scope and attachments after saving. Preserve existing assignments and role instructions.
- For authorized withdrawal, require a native guarded operation against the same unchanged entry with zero attachments. Stop on any drift, missing receipt, pause or missing concurrency guard. Preserve unrelated files and prior entries.
