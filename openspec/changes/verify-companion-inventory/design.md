## Inventory contract

- Keep the generated file as a companion index. Native configuration and installed skill discovery remain separate client checks.
- Hash the policy fixture independently and compare every generated digest. Compare the OpenCode paths with the ordered generator listing.
- Validate Codex files, OpenCode instructions and skills, and Kimi manifest-relative skills before packaging. Reject paths outside the package.

### .opencode/config.json

- Lines 1–8. Verify the generator attribution and canonical policy digest against source bytes. [nodejs.org](https://nodejs.org/api/crypto.html).
- Lines 9–32. Check all 22 rule paths as inventory entries without assuming a client loaded them. [opencode.ai](https://opencode.ai/docs/config/).
- Lines 33–78. Preserve the ordered lifecycle skills and intentional numeric gaps. [opencode.ai](https://opencode.ai/docs/skills/).
- Lines 79–102. Check all eight delivery categories through the integrations reference. [opencode.ai](https://opencode.ai/docs/skills/).
- Lines 103–116. Include the four named operations skills in list parity. [opencode.ai](https://opencode.ai/docs/skills/).

### tests/harness-manifests.test.mjs

- Lines 106–123. Compare the digest and list directly while retaining drift detection. [Node](https://nodejs.org/api/crypto.html).
- Lines 203–215. Reject malformed lists and preserve Kimi relative paths. [MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/isArray).

### bin/lib/package-inventory.mjs

- Lines 260–277. Require nonempty arrays and validate each entry before resolving package members. [MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/from).
