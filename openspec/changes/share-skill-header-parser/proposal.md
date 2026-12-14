# Preserve source metadata through catalog generation

The high-priority release checks accept valid YAML that the line-based generator rejects or misinterprets. Quoted references, comments, folded descriptions and duplicate keys can change discovery or drop files. Codex owns one change covering both generators, the source and archive validators, generated mirrors, workflow prerequisites and regression tests.

Use the existing release dependency PyYAML 6. Keep installed consumers independent of Python. Preserve routing extensions only at their intended source and project the shared compatibility requirement to Codex.
