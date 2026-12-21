# Portable discovery evidence

## Decision

- The checkout router originally discovered 27 root skills. It now also indexes the 22 direct authored directories under skills. Keep the nested OpenClaw variant local to its integration. A second copy would duplicate the public routing name.
- Preserve numbered root IDs so callers can still locate their files. Use skills/slug for standalone entries and recognize explicit $slug requests. A portable priority of one ranks a match without requiring that document on every prompt.
- The local adapter only loads direct matches. Preserve its six-file limit, path checks and 8000-character guidance limit. Indexing a skill does not grant permission to use its tools.
- Compare repository discovery to tracked files. Check all portable names against the real offline router. Test the existing release allowlist with [npm pack](https://docs.npmjs.com/cli/v11/commands/npm-pack) and an isolated [installation](https://docs.npmjs.com/cli/v11/commands/npm-install). All 11 packaged portable entries and 51 offline evaluation cases passed there.
- No persistent user index, live model, global skill installation or provider account was changed. The tests exercise local snapshot creation and routing. They cannot establish native client activation behavior.

### bin/skill-router.py

- Lines 22–45. Group standard library imports and preserve deferred annotations for older local hooks. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 131–140. Permit absent optional public roots and propagate other directory errors. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 141–148. Check the link value against canonical roots without registering a second copy. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 149–156. Identify a portable skill by its own file and a lowercase slug. [agentskills.io](https://agentskills.io/specification).
- Lines 157–170. Keep root and portable discovery separate from private client projections. [agentskills.io](https://agentskills.io/client-implementation/adding-skills-support).
- Lines 171–177. Require the local name to match the portable directory before indexing. [agentskills.io](https://agentskills.io/specification).
- Lines 178–193. Preserve routing metadata, relative path and body in the snapshot. [docs.python.org](https://docs.python.org/3/library/sqlite3.html).
- Lines 214–220. Reject unequal vector lengths before normalization and avoid silent truncation on older Python versions. [docs.astral.sh](https://docs.astral.sh/ruff/rules/zip-without-explicit-strict/).
- Lines 363–378. Unpack the ordered metadata and token count into the exact expected SQLite row. [docs.astral.sh](https://docs.astral.sh/ruff/rules/collection-literal-concatenation/).
- Lines 533–534. Check both supported shared package prefixes in one call. [docs.astral.sh](https://docs.astral.sh/ruff/rules/multiple-starts-ends-with/).
- Lines 742–748. Use explicit boundaries so a longer identifier or nested file cannot select its prefix. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 749–758. Resolve explicit mentions against indexed skill names and IDs only. [developers.openai.com](https://developers.openai.com/codex/skills/).
- Lines 1227–1247. Combine explicit picks with phrase matches from the same connection and respect cache-only requests. [docs.python.org](https://docs.python.org/3/library/sqlite3.html).
- Lines 1248–1257. Keep the existing site intent distinction for adjacent requests. [agentskills.io](https://agentskills.io/skill-creation/optimizing-descriptions).
- Lines 1258–1263. Exclude portable IDs from unconditional priority selection while retaining local rankings. [www.sqlite.org](https://www.sqlite.org/lang_expr.html).

### bin/local-slice-skill-router.ts

- Lines 1–9. Use the existing asynchronous file and subprocess interfaces. [nodejs.org](https://nodejs.org/api/util.html).
- Lines 10–16. Call the offline router directly with the approved source root and a timeout. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 17–21. Allow a single portable prefix and keep the rule and root file forms distinct. [nodejs.org](https://nodejs.org/api/path.html).
- Lines 22–26. Resolve the actual file and reject destinations outside the root. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 27–30. Read only bounded guidance for matched skills. [agentskills.io](https://agentskills.io/client-implementation/adding-skills-support).

### bin/__tests__/skill_router_test.py

- Lines 721–741. Compare the discovery inventory with regular source files and verify declared metadata. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 742–752. Keep nested routing keys separate from top-level controls. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 753–774. Exercise explicit names, unrelated requests and longer near matches. [agentskills.io](https://agentskills.io/skill-creation/optimizing-descriptions).
- Lines 775–789. Preserve the previously published index after missing and linked entries fail validation. [docs.python.org](https://docs.python.org/3/library/sqlite3.html).
- Lines 790–797. Reject conflicting public names before publication. [agentskills.io](https://agentskills.io/specification).
- Lines 798–810. Exercise every portable source against the real checkout in isolated state. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).

- Lines 811–816. Exercise a dimension mismatch, a nonzero vector compared with itself and the zero norm case. [docs.python.org](https://docs.python.org/3/library/math.html#math.hypot).

### tests/portable-skill-routing.test.mjs

- Lines 1–16. Use temporary projects with registered cleanup. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 17–33. Read matched guidance for an explicit portable name, triggered entries and an aliased root skill. [agentskills.io](https://agentskills.io/client-implementation/adding-skills-support).
- Lines 34–45. Compare actual discovery against independently enumerated tracked entries. [git-scm.com](https://git-scm.com/docs/git-ls-files).
- Lines 46–53. Construct an out-of-root link in a temporary fixture. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 54–60. Require distinct rejection paths for malformed IDs and escaped files. [nodejs.org](https://nodejs.org/api/assert.html).
