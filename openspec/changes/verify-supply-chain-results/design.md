# Supply chain results and workflow validation

The previous relative invocation resolved the checker after changing directory.
An external target could supply its own validator. The updated command resolves the trusted root first
and only runs the pack validator for that root. Use a trusted PATH and an isolated checkout for untrusted repositories.
The command is a local report, not a sandbox or a guarantee that the history contains no secrets.

Run `node --test tests/supply-chain-results.test.mjs` with Node 24 and PyYAML 6.
The fixture supplies local executables for scanner findings, scanner errors and GitHub resolution.
No actual credentials, live verification, Actions dispatch or remote writes are required.
The manual workflow keeps independent scanner steps. The shell command defaults to advisory handling
of missing executables for compatibility. Use `--strict` where both CLI programs must be present.

## Section review

### bin/security-supply-chain.sh

- Lines 1–12. Resolve the physical helper root before switching to the target and clear CDPATH. [www.gnu.org](https://www.gnu.org/software/bash/manual/html_node/Bourne-Shell-Builtins.html).
- Lines 13–33. Reject unknown switches and extra paths. Preserve independent scanner outcomes without errexit. [www.gnu.org](https://www.gnu.org/software/bash/manual/html_node/The-Set-Builtin.html).
- Lines 34–43. Count each check at the point of recording. Details are fixed literals. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 44–55. Check both workflow extensions and refuse symlinked workflow directories. [docs.github.com](https://docs.github.com/en/actions/reference/security/secure-use).
- Lines 56–66. Inspect decoded npm values for Git protocols, hosted shortcuts and shorthand names. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/using-npm/package-spec).
- Lines 67–71. Walk dependency maps separately from repository metadata. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).
- Lines 72–79. Cover nested legacy lock dependencies and resolved sources. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json).
- Lines 80–100. Inspect recursive overrides and package maps in the root manifest, lock and shrinkwrap files. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).
- Lines 101–111. Differentiate a detected Git dependency from malformed or unreadable metadata without printing raw lines. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 112–117. Use Git mode with redaction and reserve exit 183 for Gitleaks findings. [github.com](https://github.com/gitleaks/gitleaks).
- Lines 118–121. Disable live verification and automatic updates and require TruffleHog scan errors to affect status. [github.com](https://github.com/trufflesecurity/trufflehog).
- Lines 122–139. Wait for both child processes independently. Distinguish missing programs, findings and execution errors. [www.gnu.org](https://www.gnu.org/software/bash/manual/html_node/Job-Control-Builtins.html).
- Lines 140–147. Only invoke the trusted checkout validator at its own physical root. [www.gnu.org](https://www.gnu.org/software/bash/manual/html_node/Bourne-Shell-Builtins.html).
- Lines 148–157. Report incomplete coverage explicitly even when advisory skips do not affect exit status. [www.gnu.org](https://www.gnu.org/software/bash/manual/html_node/The-Set-Builtin.html).
- Lines 158–169. Escape target and root paths, preserve both timestamps and emit exactly one summary. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8259).

### scripts/sha-pin-actions.mjs

- Lines 1–19. Reject contradictory modes before opening files. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 20–35. Resolve a version using the commits endpoint and require a complete commit identifier. [docs.github.com](https://docs.github.com/en/rest/commits/commits#get-a-commit).
- Lines 36–49. Read regular UTF-8 files and run the trusted parser with isolated Python imports. [docs.python.org](https://docs.python.org/3/using/cmdline.html).
- Lines 50–66. Distinguish local actions, digest-qualified Docker images and remote paths including subdirectories. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax).
- Lines 67–75. Read-only mode rejects mutable references including branches without contacting GitHub. [docs.github.com](https://docs.github.com/en/actions/reference/security/secure-use).
- Lines 76–87. Preserve quoting and avoid rewriting unsupported scalar forms or inferring versions from unrelated comments. [yaml.org](https://yaml.org/spec/1.2.2/).
- Lines 88–99. Buffer successful resolutions before applying edits in descending source order and recheck file contents. [cli.github.com](https://cli.github.com/manual/gh_api).
- Lines 100–108. Fail the overall invocation on a file error without reproducing subprocess output. [nodejs.org](https://nodejs.org/api/child_process.html).

### scripts/workflow-uses.py

- Lines 1–17. Compose scalar nodes without instantiating workflow objects and reject ambiguous keys in inspected mappings. [pyyaml.org](https://pyyaml.org/wiki/PyYAMLDocumentation).
- Lines 18–30. Inspect both job-level reusable workflows and step actions. [docs.github.com](https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows).
- Lines 31–43. Return original Unicode spans for scalar values and deduplicate repeated source locations. [yaml.org](https://yaml.org/spec/1.2.2/).

### commands/security-supply-chain.md

- Lines 1–10. Document local tooling and distinguish optional availability from strict enforcement. [github.com](https://github.com/gitleaks/gitleaks).
- Lines 11–19. Use a single implementation and document process and pipeline status. [www.gnu.org](https://www.gnu.org/software/bash/manual/html_node/The-Set-Builtin.html).
- Lines 20–28. Describe actual history coverage and local detection scope. [github.com](https://github.com/trufflesecurity/trufflehog).
- Lines 29–38. Separate incident review from automation and require manual trust review of pinned sources. [docs.github.com](https://docs.github.com/en/actions/reference/security/secure-use).

### tests/supply-chain-results.test.mjs

- Lines 1–30. Create disposable targets with spaces, quotes and Unicode in their paths. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 31–67. Isolate the executable search path and constrain subprocess runtime. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 68–80. Parse the result and reconcile counts without exposing synthetic private markers. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 81–88. Exercise both missing-tool policies and invalid arguments. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 89–104. Simulate successful, finding and error exits for each scanner. [github.com](https://github.com/trufflesecurity/trufflehog).
- Lines 105–132. Reject Git sources and malformed metadata while ignoring repository descriptions. Detect target helper execution. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/using-npm/package-spec).
- Lines 133–155. Test quoted, nested and reusable workflow references, duplicate keys and invalid YAML. [docs.github.com](https://docs.github.com/en/actions/concepts/workflows-and-actions/reusing-workflow-configurations).
- Lines 156–176. Verify malformed resolution, dry run, tag pin and bump behavior with synthetic GitHub responses. [cli.github.com](https://cli.github.com/manual/gh_api).

### .github/workflows/publish.yml

- Lines 94–101. Prepare the isolated parser environment for the manual lint job before checking workflow references. [docs.python.org](https://docs.python.org/3/using/cmdline.html).

### .github/workflows/supply-chain-pr-comment.yml

- Lines 14–18. Use full checkout history for the manual scan. [git-scm.com](https://git-scm.com/docs/git-rev-parse).
- Lines 32–39. Collect scanner results without checking live credentials and surface scan errors. [github.com](https://github.com/trufflesecurity/trufflehog).
- Lines 41–54. Install the same parser for the independent report and preserve the existing failure gate. [pyyaml.org](https://pyyaml.org/wiki/PyYAMLDocumentation).

### docs/ARCHITECTURE.md

- Lines 410–410. Regenerate the command description to match [local scanner behavior](https://github.com/trufflesecurity/trufflehog) and strict availability.
