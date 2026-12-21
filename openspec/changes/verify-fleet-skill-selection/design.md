# Preserve a reviewed fleet selection

The native sync operation replaces the whole selection. Removing a key from the caller's array while GET was pending could remove that assignment. Altering the POST body could also change the expected readback. Both conditions reproduced with offline doubles.

Copy the input before the first await. Pass a separate payload to the transport. Compare optional native version selections with every retained pin, including null for unpinned keys. Keep authoritative persisted pin checks in the host adapter. A successful read of desired versions alone cannot establish the installed bytes.

## Section review

### bin/sync-paperclip-fleet.mjs

- Lines 1–16. Keep host access outside the CLI and preserve the configured [model fallback order](https://docs.openclaw.ai/concepts/model-failover). Static aliases cannot prove availability.
- Lines 17–80. The CEO, architect and product manager form one rooted reporting chain. Validate [agent identity](https://docs.paperclip.ing/api/agents) independently of display labels.
- Lines 81–143. Bind the three engineering profiles to distinct files. Leave budgets and assignment permissions under [company administration](https://docs.paperclip.ing/api/companies).
- Lines 144–269. Check QA, DevSecOps and its operations, security, finance and release reports for cycles. Keep [approval](https://docs.paperclip.ing/api/approvals) separate from role data.
- Lines 270–353. Preserve distinct workspaces and ordered models for design, information architecture, refactoring and performance roles under [multi-agent routing](https://docs.openclaw.ai/concepts/multi-agent).
- Lines 354–438. Check QA reports, model routing and summarizer identity. Reserve the existing specialist ID even when a different [agent](https://docs.paperclip.ing/api/agents) has no fixed ID.
- Lines 439–522. Check writing, growth, media and computer-use profiles against their runtime identities. Preserve [workspace boundaries](https://docs.openclaw.ai/concepts/agent-workspace).
- Lines 523–633. Four reserved IDs belong to browser, HR, content and dispatch. Prevent SEO or another [agent](https://docs.paperclip.ing/api/agents) from reusing them.
- Lines 634–696. Six project runtimes have [dedicated workspaces](https://docs.openclaw.ai/concepts/agent-workspace). Their absolute paths still require host validation.
- Lines 697–709. Keep [identity files](https://docs.openclaw.ai/concepts/agent-workspace) independent of the managed profile and avoid projecting credentials.
- Lines 710–751. Combine each role's assignments and shared skills with the parsed profile. Resolve only unique company [skill references](https://docs.paperclip.ing/reference/skills/).
- Lines 752–807. Reject duplicate files, case variants of reserved IDs and cyclic supervisors. Treat [company scope](https://docs.paperclip.ing/api/companies) as a separate owner check.
- Lines 808–829. Use one bounded [child process](https://nodejs.org/api/child_process.html) for the supplied headers. The cache key includes filenames and exact header text.
- Lines 830–878. Rebuild managed policy and workspace projections. Isolate returned lists using [structured cloning](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone).
- Lines 879–918. Check persistent support, warnings, managed state and optional version entries against the [snapshot schema](https://raw.githubusercontent.com/paperclipai/paperclip/master/packages/shared/src/validators/adapter-skills.ts). Reject duplicate keys and incomplete details.
- Lines 919–953. Preserve current keys and authoritative pins during [replacement](https://docs.paperclip.ing/reference/skills/). Require a unique installed entry for each requested key.
- Lines 954–992. [Array iteration](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/every) can skip holes. [Copy and map](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/from) each selection before I/O and isolate transport mutations.
- Lines 993–1035. Verify company, runtime and reserved identity before projecting profile data. Keep unrelated [configuration](https://docs.openclaw.ai/gateway/configuration-reference) outside the write.
- Lines 1036–1073. Require [native approval](https://docs.paperclip.ing/api/approvals) and a new revision. The owner must enforce [conditional updates](https://www.rfc-editor.org/rfc/rfc9110#section-13.1.1) while locked.
- Lines 1074–1122. Inspect [option tokens](https://nodejs.org/api/util.html) before loading the [owner module](https://nodejs.org/api/esm.html). Resolve paths via [file URLs](https://nodejs.org/api/url.html) and redact exceptions.

### tests/fleet-sync.test.mjs

- Lines 1–98. Keep [secrets](https://docs.openclaw.ai/gateway/secrets) outside the implementation. Use an inert owner and offline subprocess checks.
- Lines 99–159. Verify all profiles, fallback isolation, reporting roots and missing or ambiguous [company skills](https://docs.paperclip.ing/reference/skills/).
- Lines 160–237. Exercise denied approvals, stale reads, missed writes, lost pins, project-only changes and [sync readback](https://docs.paperclip.ing/reference/skills/).
- Lines 238–282. Check nested data isolation and owner import side effects with the [Node test runner](https://nodejs.org/api/test.html).
- Lines 283–321. Mutate caller and transport arrays independently and send [sparse arrays](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/every). Invalid selections must make zero requests.
- Lines 322–366. Reject contradictory or incomplete [native version selections](https://raw.githubusercontent.com/paperclipai/paperclip/master/packages/shared/src/validators/adapter-skills.ts) before writing and after sync.
- Lines 367–389. Reject cross-role [agent bindings](https://docs.paperclip.ing/api/agents) and preserve unrelated external entries.

### reference/fleet-sync.md

- Lines 1–17. Keep offline inspection separate from migration and [secret management](https://docs.openclaw.ai/gateway/secrets).
- Lines 18–38. Document owner responsibility for lock, [approval](https://docs.paperclip.ing/api/approvals), exact writes and persisted state.
- Lines 39–51. Distinguish optional [native version evidence](https://raw.githubusercontent.com/paperclipai/paperclip/master/packages/shared/src/validators/adapter-skills.ts) from the older keys-only owner contract.
- Lines 52–66. Preserve the single-target sequence. Verify each result independently after [replacement](https://docs.paperclip.ing/reference/skills/).

## Verification

Run `node --test tests/fleet-sync.test.mjs` and `node bin/sync-paperclip-fleet.mjs`. The offline plan retained 29 specialists, 35 runtimes, 52 distinct skill references and the same digest. No live transport, credentials or host module was used.
