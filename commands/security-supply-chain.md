---
name: security-supply-chain
description: Audit workflow pins, npm Git sources, local secret scanner outcomes and skills pack integrity. Use strict mode when both scanners are required.
argument-hint: "[project-dir] [--json] [--strict]"
user-invocable: true
---

# /security-supply-chain

Use the installed command from a trusted checkout. It requires Node 24 and Python 3 with PyYAML 6 for workflows. Install Gitleaks and TruffleHog before using strict mode.

## Invocation

```bash
bash ~/.agentskills/bin/security-supply-chain.sh . --strict --json
```

- Supply one project directory or use the current directory. JSON goes to stdout and diagnostics go to stderr.
- Exit 0 means no failed checks. Exit 1 means an audit failure. Invalid arguments exit 2.
- Missing scanners count as skips and produce an incomplete warning by default. Strict mode counts them as failures.
- Check the process status before consuming a report. A pipeline should enable `set -o pipefail`.

## Checks

1. Workflow job and step references require a full commit ID for remote actions and reusable workflows. Local references are allowed. Docker references require a SHA-256 digest.
2. The npm check parses root dependency maps, overrides, package-lock and shrinkwrap entries. It excludes repository metadata and does not inspect other package managers.
3. Gitleaks scans the available Git history with redaction. A shallow checkout limits coverage.
4. TruffleHog scans Git with credential verification and automatic updates disabled. Both scanners run concurrently and discard raw logs.
5. Pack validation runs only when the target is the trusted skills checkout itself.

## Interpretation

- Read the five `checks` entries and `summary.pass`, `summary.fail`, `summary.skip` and `summary.exit`. See [the JSON reference](../reference/uniform-json-output.md).
- A scanner error indicates incomplete coverage. A finding needs private review. Neither establishes whether a credential currently works.
- Review and revoke exposed credentials according to the [security rules](../rules/ai-agent-security.md). Keep raw reports out of logs.
- Resolve Git dependencies through reviewed registry packages. Validate the original source and publisher before trusting any pinned revision.
- Run `node ~/.agentskills/scripts/sha-pin-actions.mjs --check .github/workflows/*.yml` for a read-only check of matching files.
- For explicit files use `--dry-run` to preview version tag resolution with authenticated GitHub CLI. Use `--bump` to refresh annotated versions. Review branch references manually.
