# Fleet owner preflight

The host supplies a trusted local module. Importing it can execute code. Defer evaluation until the command selects a known target.
A valid digest format permits a read. Native approval and a fresh comparison still govern writes.

## Section review

### bin/sync-paperclip-fleet.mjs

- Lines 988–1002. Resolve the owner only after checking the plan. Preserve the public API for callers that already supply an owner. [ES modules](https://nodejs.org/api/esm.html).
- Lines 1003–1024. Keep the existing checks before and after mutation. The reviewed digest identifies the requested state. [Hash API](https://nodejs.org/api/crypto.html#class-hash).
- Lines 1026–1052. Inspect every option token so a later occurrence cannot replace an earlier selection. [Argument parsing](https://nodejs.org/api/util.html#utilparseargsconfig).
- Lines 1053–1074. Encode the absolute path once and keep failures generic. [File URLs](https://nodejs.org/api/url.html#urlpathtofileurlpath-options).

### tests/fleet-sync.test.mjs

- Lines 1–7. Create a temporary fixture with URL punctuation and remove only the test directory. [Temporary directories](https://nodejs.org/api/fs.html#fsmkdtempsyncprefix-options).
- Lines 245–281. Check the module startup marker and the first read in isolated processes. A failed exit alone cannot distinguish early evaluation. [Child processes](https://nodejs.org/api/child_process.html).

### reference/fleet-sync.md

- Lines 39–51. Keep the owner read side-effect free even if a well-formed digest is stale. [Module loading](https://nodejs.org/api/esm.html).

## Distribution

- The two host-selected imports are runtime dependencies. A [Deno publish dry run](https://docs.deno.com/runtime/reference/cli/publish/) cannot resolve paths supplied later by the operator.
- Verify both commands under Node 24 in a temporary npm extraction. Keep the warnings visible. No remote owner or production target is needed.
