# Instruction policy operations

This runbook operates the canonical [`operational-prompt-hydration`](../policies/operational-prompt-hydration.md) policy through supported, user-controlled customization surfaces. It does **not** modify, replace, or claim authority over provider-controlled system or developer instructions.

## Supported layers

| Layer | Examples | Delivery | Evidence |
|---|---|---|---|
| Canonical source | `policies/operational-prompt-hydration.md` | Maintainer edit | Policy ID, version, core digest, source digest |
| Repository instructions | `AGENTS.md`, `CLAUDE.md`, `CODEX.md`, `GEMINI.md` | Managed block | Generator check bound to an exact Git revision |
| Harness instructions | Cursor, Windsurf, Copilot, OpenCode and related repository files | Managed block | Same digest across the enumerated targets |
| Generated manifests | Codex, OpenCode, Kimi plugin/config JSON | Owning manifest generator | Generated policy metadata matches the canonical source digest |
| Installed plugin/global files | Tool-supported user configuration | Explicit-source installer, where supported | Installed target, source revision, policy digest and timestamp |
| Coordinator and worker | Approved subscription or brokered launch wrappers | Launch receipt | Actual provider/model, role, surface, source revision and policy digest |
| Paperclip and OpenClaw | Agent profile or explicit wrapper | Profile/wrapper receipt | Never label wrapper behavior as a native prompt hook |

[Claude Code](https://code.claude.com/docs/en/memory), [Codex](https://developers.openai.com/codex/guides/agents-md/), [Gemini CLI](https://geminicli.com/docs/cli/gemini-md/) and [OpenCode](https://opencode.ai/docs/rules/) discover instructions differently. A shared block gives them the same policy text. Check the active directory, inheritance, supported filenames and any overrides in each client.

This catalog uses Claude's native prompt-submission hook for this policy. Other clients can support hooks of their own. Check the configured file, profile, plugin or wrapper for the selected client. Instruction-file presence is not runtime-loading proof.

## Compare installed instructions

From the selected checkout, run `node bin/check-global-homes-policy.mjs --require-all --json` to require all four files.
Use `--installed-root <home>` to inspect a disposable installation. The default audit permits absent clients.

- The checker validates all eleven target declarations and reconstructs the policy from its source.
- It compares the shared block in the four repository entry files and in the global files for Claude, Codex, Gemini and OpenCode.
- Local instructions outside that block can differ. Antigravity login and each client's actual loading order require separate evidence.
- Exit 1 means drift or a missing required file. Exit 2 means invalid inputs, inconsistent source data or an operational error.
- Review differences before using `--fix`. The checker only replaces a single recognized block in an ordinary file.
- For a changed digest, include `--previous-canonical <verified-prior-file>`. The prior block must match exactly.
- Repairs apply per file. Recheck all homes after any interruption. No option creates missing instruction files.

The machine-readable target inventory is [`config/instruction-targets.json`](../config/instruction-targets.json). Its authority boundary is `user-controlled-customization-only`.

## Check and project repository targets

Start with this read-only check from inside the selected checkout. The revision identifies HEAD. Inspect local changes separately because the manifest generator reads working files.

```bash
(
set -eu
POLICY_REPO=$(git rev-parse --show-toplevel)
POLICY_REVISION=$(git -C "$POLICY_REPO" rev-parse HEAD)

node --experimental-strip-types "$POLICY_REPO/bin/gen-harness-manifests.mjs" \
  --check-publish-instructions \
  --source-root "$POLICY_REPO" \
  --expected-revision "$POLICY_REVISION"
)
```

Review any drift before projecting. Use the following sequence for an intended update. For a changed digest add `--previous-canonical` with the verified prior file to the publish command only.

```bash
(
set -eu
POLICY_REPO=$(git rev-parse --show-toplevel)
POLICY_REVISION=$(git -C "$POLICY_REPO" rev-parse HEAD)
node --experimental-strip-types "$POLICY_REPO/bin/gen-harness-manifests.mjs" \
  --publish-instructions \
  --source-root "$POLICY_REPO" \
  --expected-revision "$POLICY_REVISION"

node --experimental-strip-types "$POLICY_REPO/bin/gen-harness-manifests.mjs" \
  --check-publish-instructions \
  --source-root "$POLICY_REPO" \
  --expected-revision "$POLICY_REVISION"
node "$POLICY_REPO/bin/gen-harness-manifests.mjs"
)
```

- With one recognized pair, projection replaces only the region between and including the two standalone delimiters. Content before and after the block remains byte-for-byte unchanged, including a leading UTF-8 BOM. Review edits inside the managed region before repair.
- With no markers, repository projection appends a block. It also upgrades the bare legacy marker pair. Global repair accepts only a complete, identified block. Keep marker examples out of managed targets.
- Duplicate, inline, unmatched or foreign markers require review. Invalid UTF-8 stops decoding. Recover the original bytes from a verified copy before attempting another repair.
- The final command regenerates generator-owned JSON manifests. Review the resulting diff and run `node bin/gen-harness-manifests.mjs --check`.

## Explicit-source fleet preflight

Fleet synchronization never discovers its source through `~/.agentskills`. Select the checkout, revision and installed link explicitly and run the non-mutating preflight first:

```bash
(
set -eu
POLICY_REPO=$(git rev-parse --show-toplevel)
POLICY_REVISION=$(git -C "$POLICY_REPO" rev-parse HEAD)
POLICY_INSTALLED_LINK=${POLICY_INSTALLED_LINK:?set POLICY_INSTALLED_LINK to the actual link or intended installation path}

node --experimental-strip-types "$POLICY_REPO/bin/sync-fleet-harnesses.ts" \
  --check-source \
  --source-root "$POLICY_REPO" \
  --expected-revision "$POLICY_REVISION" \
  --installed-link "$POLICY_INSTALLED_LINK" \
  --json
)
```

Check the reported link state. An absent path cannot establish that an existing installation points to this checkout. Full fleet synchronization can change external resources. Keep this documentation check read-only.

## Update from remote main

Use a clean checkout. This sequence stops before merging if fetch or status fails or Git reports local changes.

```bash
(
set -eu
POLICY_REPO=$(git rev-parse --show-toplevel)
git -C "$POLICY_REPO" fetch origin main
CHANGES=$(git -C "$POLICY_REPO" status --porcelain=v1)
test -z "$CHANGES"
git -C "$POLICY_REPO" merge --ff-only origin/main
POLICY_REVISION=$(git -C "$POLICY_REPO" rev-parse HEAD)
node --experimental-strip-types "$POLICY_REPO/bin/gen-harness-manifests.mjs" \
  --check-publish-instructions \
  --source-root "$POLICY_REPO" \
  --expected-revision "$POLICY_REVISION"
)
```

If the checkout is dirty, preserve it and create a clean worktree rather than stashing, resetting or deleting work.

## Roll back to a verified revision

Select a trusted, previously verified remote commit in `PRIOR_REVISION`. The recipe checks the full identifier and detached checkout before executing the selected revision's generator. Use a revision with the documented generator interface.

```bash
(
set -eu
POLICY_REPO=$(git rev-parse --show-toplevel)
PRIOR_REVISION=${PRIOR_REVISION:?set PRIOR_REVISION to a verified 40-character Git SHA}
[[ "$PRIOR_REVISION" =~ ^[0-9a-f]{40}$ ]] || exit 1
test "$(git -C "$POLICY_REPO" rev-parse --verify "$PRIOR_REVISION^{commit}")" = "$PRIOR_REVISION"
ROLLBACK_ROOT=$(mktemp -d "${TMPDIR:-/tmp}/agent-skills-policy-rollback.XXXXXX")
git -C "$POLICY_REPO" worktree add --detach "$ROLLBACK_ROOT/source" "$PRIOR_REVISION"
test "$(git -C "$ROLLBACK_ROOT/source" rev-parse HEAD)" = "$PRIOR_REVISION"
node --experimental-strip-types "$ROLLBACK_ROOT/source/bin/gen-harness-manifests.mjs" \
  --publish-instructions \
  --source-root "$ROLLBACK_ROOT/source" \
  --expected-revision "$PRIOR_REVISION"
node --experimental-strip-types "$ROLLBACK_ROOT/source/bin/gen-harness-manifests.mjs" \
  --check-publish-instructions \
  --source-root "$ROLLBACK_ROOT/source" \
  --expected-revision "$PRIOR_REVISION"
)
```

This produces a verified prior bundle in an isolated worktree. Promotion to installed/global targets still requires the supported explicit-source installation path and a receipt. Preserve the worktree until the rollback evidence is reviewed.

## Troubleshooting source selection

| Classification | Meaning | Safe response |
|---|---|---|
| `explicit-source-required` | Source root or revision was omitted | Supply both from the selected checkout |
| `source-revision-mismatch` | HEAD differs from the requested revision | Re-resolve the intended immutable revision; do not guess |
| `dirty-selected-source` | The selected checkout contains unclassified work | Preserve it and use a clean worktree |
| `divergent-selected-source` | HEAD differs from the checkout's `origin/main` | Fetch and reconcile normally; never force-push or silently install it |
| `ambiguous-installed-source` | The installed link is not a symlink or resolves elsewhere | Identify its owner and select the intended checkout explicitly |
| `duplicate-managed-block` | More than one owned block exists | Stop and reconcile ownership; do not delete surrounding instructions |
| `malformed-managed-block` | A delimiter is missing, inline, partial or reversed | Repair only the owned delimiter region after review |
| `missing-managed-digest` | Incomplete or invalid block metadata | Compare with a verified prior projection before repair |
| `invalid-canonical-policy` | Ambiguous header, empty content or reserved delimiter | Correct the source and recheck before distribution |
| `foreign-managed-digest` | The block belongs to another identity or digest | Select the correct source or perform an explicit migration |

Validation and controlled fixtures prove generation mechanics. They do not prove that a provider loaded the policy, that a coordinator delegated with it, or that Paperclip/OpenClaw exposes a native hook. Those stronger claims require the runtime receipts described above.

For a known version upgrade, pass `--previous-canonical /absolute/path/to/prior-policy.md`
to the projection command. Use the canonical file from the verified prior
revision. The projector checks the prior digest, policy identity, and entire
installed block before replacing it.
