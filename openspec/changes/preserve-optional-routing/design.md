## Decision

Preserve omission with confidence 0.97. The 91 suggestions included 64 documents missing only a path list. A local Claude rules symlink points to this catalog. [Native rules](https://code.claude.com/docs/en/memory) assign meaning to path scoping. The behavior of an explicitly empty list is undocumented there. The shared router reads an absent list as empty and excludes both forms from path selection. No native client session is required to compare the shared router inputs.

### bin/frontmatter-audit.py

- Lines 17–19 keep a fallback for [Python glob matching](https://docs.python.org/3/library/fnmatch.html) in memory. Writing a wildcard expands the project set.
- Lines 54–91 preserve authored [YAML sequences](https://yaml.org/spec/1.2.2/) and absent optional fields. A nonempty source constraint can still populate a missing value.

### tests/frontmatter-audit.test.py

- Lines 36–52 make [temporary subprocess environments](https://docs.python.org/3/library/subprocess.html) reuse the parent import location. The isolated home otherwise hides [user-installed packages](https://docs.python.org/3/library/site.html).
- Lines 53–102 cover empty, absent and populated fields in rules and [skill metadata](https://agentskills.io/specification). Four checks failed on the old writer.
- Lines 152–169 compare file content and inode numbers to detect an unnecessary [replacement](https://docs.python.org/3/library/os.html#os.replace).

### package.json

- Lines 57–58 apply [positive and adjacent negative evaluations](https://developers.openai.com/blog/eval-skills) to the source catalog. Check the explicit root even when an installed root appears in the parent environment.

## Scope

The shared router interprets custom fields. Generated adapters have their own metadata contracts. The audit keeps existing explicit path lists, including empty lists, and only applies changes when requested.
