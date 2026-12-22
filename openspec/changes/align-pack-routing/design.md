# Pack routing and release checks

## Decision

- Both callers already load the shared PyYAML parser. Move the declaration checks into a common reader so invalid packs cannot silently contribute partial selections.
- Preserve the repository convention in [_packs/README.md](../../../_packs/README.md). YAML supports other spellings. Release compatibility requires this narrower syntax.
- Treat absent packs as optional for the router. Release validation requires at least one pack and still checks file resolution, coverage, owner claims and overlap.
- Validate source entries with lstat before reading a trusted local checkout. Concurrent replacement between inspection and reading is outside this check.
- Six failing checks reproduced the original mismatch. Recheck with the isolated Python suite, the release fixtures, the installed package and the offline routing matrix.

## Section research

These ranges describe `66bbec92`. The subsequent [release checks](../verify-pack-review-sources/design.md) also inspect member paths and overlap decisions. Local routing only selects the eligible declared IDs.

### bin/skill-router.py

- Lines 53–65. Load the shared reader from the checkout alongside skill metadata. [docs.python.org](https://docs.python.org/3/library/sys.html).
- Lines 669–672. Filter command helpers after validating all IDs and retain declaration order. [docs.python.org](https://docs.python.org/3/library/stdtypes.html).
- Lines 673–676. Validate the requested pack slug before resolving a single file. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 677–683. Expand all declarations in sorted order and share the helper filter. [docs.python.org](https://docs.python.org/3/library/functions.html#sorted).

### bin/lib/pack_contract.py

- Lines 1–12. Use an ordered YAML sequence for membership and a mapping for each declaration. [yaml.org](https://yaml.org/spec/1.2.2/).
- Lines 13–19. Decode with the shared safe loader and preserve file context on parser errors. [pyyaml.org](https://pyyaml.org/wiki/PyYAMLDocumentation).
- Lines 20–29. Distinguish a missing optional directory from a linked or non-directory source. [docs.python.org](https://docs.python.org/3/library/stat.html).
- Lines 30–43. Match the entire lowercase slug before joining it to the root. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 44–49. Inspect the directory entry itself before opening the declaration. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 50–53. Require exactly three fields and a name equal to the file stem. [yaml.org](https://yaml.org/spec/1.2.2/).
- Lines 54–59. Require nonblank one-line text and a nonempty list of strings. [docs.python.org](https://docs.python.org/3/library/stdtypes.html).
- Lines 60–61. Check uniqueness without changing the sequence. [docs.python.org](https://docs.python.org/3/library/stdtypes.html).
- Lines 62–64. Enforce the narrower local plain-list convention on the decoded sequence. [yaml.org](https://yaml.org/spec/1.2.2/).
- Lines 65–70. Reject member IDs outside the category, rule and command grammar. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 71–76. Sort the directory entries for reproducible expansion. [docs.python.org](https://docs.python.org/3/library/functions.html#sorted).
- Lines 77–83. Convert validated lists to sets for release membership checks. [docs.python.org](https://docs.python.org/3/library/stdtypes.html).
- Lines 84–94. Stop at the closing frontmatter delimiter and ignore examples in the body. [docs.python.org](https://docs.python.org/3/library/stdtypes.html).
- Lines 95–103. Decode claims with the same duplicate key handling. [pyyaml.org](https://pyyaml.org/wiki/PyYAMLDocumentation).
- Lines 104–113. Derive the owner from its location and distinguish missing packs from incorrect claims. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 114–125. Reject duplicate names and undersized overlap reviews. [docs.python.org](https://docs.python.org/3/library/stdtypes.html).
- Lines 126–135. Compare the complete reviewed set with current pack owners. [docs.python.org](https://docs.python.org/3/library/stdtypes.html).
- Lines 136–144. Collect owners independently for each rule. [docs.python.org](https://docs.python.org/3/library/collections.html).
- Lines 145–152. Resolve each helper against known suffixes and require one matching file. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 153–157. Find rules and numbered categories missing from all packs. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 158–170. Reject claim drift and report sorted files and counts. [docs.python.org](https://docs.python.org/3/library/functions.html#sorted).
- Lines 171–179. Emit machine-readable claim or verification reports. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 180–184. Exit unsuccessfully for malformed declarations and filesystem errors. [docs.python.org](https://docs.python.org/3/library/sys.html).

### tests/skill-router-contract.test.py

- Lines 1–14. Load the router from the source checkout. [docs.python.org](https://docs.python.org/3/library/importlib.html).
- Lines 15–21. Allocate a disposable repository and register cleanup. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 22–39. Scope state and environment overrides to each test. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 40–47. Exercise absent packs and preserve the order of eligible members. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 48–59. Reject mismatched names, duplicate declarations and noncanonical entries. [yaml.org](https://yaml.org/spec/1.2.2/).
- Lines 60–82. Test traversal, linked files, directories posing as files and linked roots. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 83–97. Cache compiled patterns while reading fresh trigger rows. [docs.python.org](https://docs.python.org/3/library/functools.html#functools.lru_cache).
- Lines 98–125. Create an in-memory index with reserved and dependent candidates. [docs.python.org](https://docs.python.org/3/library/sqlite3.html).
- Lines 126–134. Check both candidate orders on either side of the budget limit. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 135–148. Replace the catalog during selection and check snapshot consistency. [docs.python.org](https://docs.python.org/3/library/sqlite3.html).
- Lines 149–154. Assert no secret lookup for an empty embedding index. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 155–159. Simulate low scores and confirm lexical recovery. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 160–165. Retain a qualified semantic match. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 166–177. Reverse unordered SQL results and verify the tie breaker. [sqlite.org](https://sqlite.org/pragma.html#pragma_reverse_unordered_selects).
- Lines 178–193. Confirm invalid CLI requests never reach dispatch. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 194–200. Reject duplicate JSON keys in nested evidence objects. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 201–202. Run the suite as a standalone script. [docs.python.org](https://docs.python.org/3/library/unittest.html).
