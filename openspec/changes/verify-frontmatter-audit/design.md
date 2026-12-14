## Review scope

The baseline f7a03635 covered all 264 lines. Lines 1–145 duplicated an outdated routing table, 146–204 manipulated YAML by splitting individual lines and 205–264 mutated an installed plugin immediately. No code callers or direct regression tests were found. The revised ranges below describe the replacement.

### bin/frontmatter-audit.py

- Lines 1–21 use the checkout's shared [safe YAML loader](https://pyyaml.org/wiki/PyYAMLDocumentation) and the router's convention for missing paths. Only actual wildcard declarations should select a document on every project.
- Lines 22–40 reuse release validation for [skill names and descriptions](https://agentskills.io/specification) and check rule metadata with the same loader. Reject [duplicate YAML keys](https://yaml.org/spec/1.2.2/) and malformed boundaries before writing.
- Lines 41–53 use the target's [pack manifests](../../../_packs/README.md) and shared parser. Restore the [working directory](https://docs.python.org/3/library/os.html#os.chdir) even if parsing fails.
- Lines 54–87 project only missing fields from a matching checkout file. Insert [quoted scalar and list values](https://docs.python.org/3/library/json.html) before existing fields, retaining Unicode, comments, line endings and body delimiters.
- Lines 88–103 follow the router's top-level skill and rule layout. Check [directory entries and symlinks](https://docs.python.org/3/library/pathlib.html) before accepting targets.
- Lines 104–119 stage changes in a [temporary file](https://docs.python.org/3/library/tempfile.html) beside the target. Recheck source bytes and apply [atomic replacement](https://docs.python.org/3/library/os.html#os.replace) with preserved mode bits.
- Lines 120–158 preflight the plan and report each affected path. The [argument parser](https://docs.python.org/3/library/argparse.html) disallows abbreviated write flags. Preview is the default, `--check` exits 1 for pending work and `--apply` writes additions. Input errors exit 2.

### tests/frontmatter-audit.test.py

- Lines 1–46 run the actual command with a private home and catalog under [temporary directories](https://docs.python.org/3/library/tempfile.html).
- Lines 47–78 verify read-only preview, explicit writes, repeated checks and preservation of CRLF, quoted keys, comments, permissions and checkout defaults.
- Lines 79–113 use [subtests](https://docs.python.org/3/library/unittest.html) for late malformed inputs, missing skill metadata, invalid arguments and linked files.
- Lines 114–127 exercise edit conflicts, temporary file cleanup, Unicode filenames and body separators.
- Lines 128–145 check explicit root precedence, unchanged inodes for complete documents and exclusion of nested or unrelated files.

- Lines 146–172 cover local pack membership, ambiguous ownership, existing claims and invalid manifests. Standalone copies without a manifest keep the optional field absent.

## Results and limits

- Eleven assertions and one YAML parser exception exposed the original failures. A further test caught escaping of supplementary Unicode characters. Three further checks reproduced invalid pack claims and manifest handling. All twelve final tests passed.
- Audited a private copy of all 246 current inputs. Applying 91 additions left all existing field values and bodies intact. A repeated check reported zero pending changes.
- Check mode exited 1. Of 91 pending entries, 56 rules and eight skills lacked paths alone. Fifteen rules had no header. Five rules lacked priority, pack and paths.
- Two rules and three skills lacked all four fields. One rule lacked priority and paths. One lacked priority, triggers and paths.
- Of the 25 absent pack fields, 22 rules have a single declared owner. Three unnumbered skills have none and retain no claim. The complete temporary copy passed validation with 19 packs and zero warnings.
- Pending additions are suggestions. Before mass application, classify the 27 broader omissions by domain, including whether the rules changelog belongs in discovery. Keep unscoped paths empty unless a project selector is intentional.
- Each replacement is atomic. Separate files do not share a transaction. A conflict detected during application can leave earlier successful writes in place. The byte check cannot exclude a writer racing the final replacement.
