## 1. Documentation counts

- [x] 1.1 Reproduce false positives and false negatives in disposable Git repositories.
- [x] 1.2 Validate all documented totals and preserve CLI output compatibility.
- [x] 1.3 Run the fixture suite, repository gate, ShellCheck and strict spec validation.

Five isolated tests passed on Node 24.24.0 after the first three tests failed on the baseline. The additional fenced-example test failed before adding fence handling. ShellCheck and strict OpenSpec validation passed. The first repository run reported 24 discrepancies in README.md, llms.txt and AGENTS.md, handed to the entry-document owner for correction and integrated verification.
