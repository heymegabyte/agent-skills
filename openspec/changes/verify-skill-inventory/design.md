# Count canonical skills and protect host links

- The checkout contains 101 discoverable paths for 49 names. Prefer shallow visible sources over dot-directory projections. Keep the 52 losing paths in `canonical.sameRootCollisions`. Use the winners for the description estimate.
- Independent PyYAML decoding of top-level and grouped source files recovered the same 49 names and 9,352 UTF-8 description bytes after trimming line endings. Quoted spaces are significant.
- The portable reader handles a limited scalar subset. It bounds the header at 128 KiB, the account file at 1 MiB and traversal at six directory levels. These are local limits. Release validation still needs the full YAML loader.
- The OpenClaw model assumes the default state location. Workspace, plugins, allowlists, live eligibility and alternate state roots remain outside this file inventory.
- Keep the existing top-level link scope. A temporary home received 27 source links in each of five roots. A second pass added zero. No active profile was modified.
- Validate Claude configuration paths under the selected home. An absolute external destination now fails before link creation. Path checks assume a trusted local host without concurrent directory replacement.

## Section review

### control-plane/skills-doctor.py

- Lines 1–16. Describe the limited file inventory and the precedence assumptions. [docs.openclaw.ai](https://docs.openclaw.ai/tools/skills).
- Lines 17–32. Separate local resource limits from metadata requirements. [agentskills.io](https://agentskills.io/specification).
- Lines 33–43. Check regular file type on the open descriptor. [docs.python.org](https://docs.python.org/3/library/stat.html).
- Lines 44–62. Limit bytes through the closing delimiter and decode only header lines. [docs.python.org](https://docs.python.org/3/library/io.html).
- Lines 63–95. Separate inline comments from quoted text and recognize simple block scalars. [yaml.org](https://yaml.org/spec/1.2.2/).
- Lines 96–115. Validate a unique name and nonblank description with character limits. [agentskills.io](https://agentskills.io/specification).
- Lines 116–130. Constrain canonical sources to the resolved catalog while allowing runtime links. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 131–147. Handle missing targets, ancestor cycles and invalid roots. [docs.python.org](https://docs.python.org/3/library/errno.html).
- Lines 148–173. Record description bytes and retain portability warnings. [docs.python.org](https://docs.python.org/3/library/stdtypes.html).
- Lines 174–195. Walk siblings deterministically and flag depth truncation. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 196–208. Record shadowed names separately from winners. [docs.openclaw.ai](https://docs.openclaw.ai/tools/skills).
- Lines 209–215. Detect duplicate JSON keys before projecting profiles. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 216–255. Label unnamed legacy accounts by index and validate every profile before applying any. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 256–280. Rank source paths and retain the lexical root if resolution fails. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 281–299. Keep runtime collisions distinct from cross-layer overrides. [docs.openclaw.ai](https://docs.openclaw.ai/tools/skills).
- Lines 300–323. Use the unique UTF-8 byte sum for the approximate description budget. [docs.python.org](https://docs.python.org/3/library/stdtypes.html).
- Lines 324–335. Preserve the home and root options and machine-readable status. [docs.python.org](https://docs.python.org/3/library/argparse.html).

### control-plane/skill_links.py

- Lines 1–10. Locate the installed reader beside the synchronizer independently of the source tree. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 11–27. Preflight all resolved target paths before creating links. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 28–38. Use validated source headers and retain the top-level installation boundary. [agentskills.io](https://agentskills.io/specification).
- Lines 39–47. Attempt link creation directly and preserve existing entries. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 48–53. Restrict obsolete template cleanup to exact link payloads. [docs.python.org](https://docs.python.org/3/library/pathlib.html).

### control-plane/tests/test_skills_doctor.py

- Lines 1–29. Use isolated directories and reproducible metadata. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 30–61. Verify the exported registry projection excludes unrelated fields. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 62–73. Exercise dangling and cyclic links together. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 74–82. Check default global layer order with three conflicting descriptions. [docs.openclaw.ai](https://docs.openclaw.ai/tools/skills).
- Lines 83–90. Keep valid siblings visible after invalid metadata. [agentskills.io](https://agentskills.io/specification).
- Lines 91–101. Verify folded text and a portable naming warning. [yaml.org](https://yaml.org/spec/1.2.2/).
- Lines 102–107. Reject repeated required fields. [yaml.org](https://yaml.org/spec/1.2.2/).
- Lines 108–118. Check canonical totals and collision accounting. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 119–126. Separate invalid body encoding from an oversized header. [docs.python.org](https://docs.python.org/3/library/io.html).
- Lines 127–136. Exercise comments, non-string values and quoted indicators. [yaml.org](https://yaml.org/spec/1.2.2/).
- Lines 137–155. Verify invalid profile lists have no partial effects. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 156–168. Resolve tilde paths and test repeat synchronization independently of source scripts. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 169–180. Handle non-file metadata and duplicate registry keys. [docs.python.org](https://docs.python.org/3/library/stat.html).
- Lines 181–187. Return diagnostics on a self-referential root. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 188–196. Exclude an external alias from both the count and installation. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 197–214. Reject redirected destinations and preserve dangling owner links. [docs.python.org](https://docs.python.org/3/library/os.html).
