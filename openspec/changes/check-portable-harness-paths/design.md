## Portable package checks

Kimi paths start with one parent segment. Other generated paths start at the package root. Validate raw components before any normalization. Compare all projected files and receipt rows against the canonical policy and selected checkout.

### tests/harness-manifests.test.mjs

- Lines 1–18. Keep generated manifests and policy fixtures in a disposable root. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 19–40. Reject path traversal and platform-specific separators before writing. [nodejs.org](https://nodejs.org/api/path.html).
- Lines 41–65. Create a committed fixture with 32 distinct targets and an explicit revision. [git-scm.com](https://git-scm.com/docs/git-rev-parse).
- Lines 66–78. Verify inert imports and incompatible CLI modes. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/esm.html#importmetamain).
- Lines 79–98. Reject numeric prerelease identifiers with leading zeroes and invalid release metadata. [semver.org](https://semver.org/).
- Lines 99–110. Preserve both earlier manifests when the final path is redirected. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 111–128. Calculate the source digest independently and check path listing parity. [nodejs.org](https://nodejs.org/api/crypto.html).
- Lines 129–145. Check every preceding target after missing, malformed or linked final inputs. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 146–157. Reject mismatched revisions and unverified nested checkout roots. [git-scm.com](https://git-scm.com/docs/git-rev-parse).
- Lines 158–180. Compare ordered receipt metadata and stable file contents and modification times. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 181–214. Reject blank, malformed UTF-8 and linked assets before replacing any manifest. [nodejs.org](https://nodejs.org/api/util.html).
- Lines 215–233. Exercise duplicate, traversal, drive-relative and malformed companion members. [nodejs.org](https://nodejs.org/api/path.html).

### bin/lib/package-inventory.mjs

- Lines 260–280. Reject duplicate and ambiguous members before normalizing the single Kimi parent prefix. [Node](https://nodejs.org/api/path.html).
