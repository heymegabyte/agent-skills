---
last_reviewed: 2026-06-29
superseded_by: null
name: "supply-chain-integrity"
priority: 2
pack: "core"
triggers:
  - "npm install"
  - "pnpm install"
  - "yarn install"
  - "package.json"
  - "lockfile"
  - "dependency"
  - "npm audit"
  - "snyk"
  - "socket"
  - "sbom"
  - "supply chain"
  - "malicious package"
  - "compromised"
  - "postinstall"
  - "lifecycle script"
paths:
  - "package.json"
  - "package-lock.json"
  - "pnpm-lock.yaml"
  - "yarn.lock"
  - ".github/workflows/**"
  - "scripts/**"
---

# Supply-Chain Integrity

Review changes to dependency sources, integrity records and install-time behavior before executing a new dependency tree.

## Install policy and lockfile integrity

- Commit the repository's package manager lockfile. Use the locked toolchain, approved registry and isolated runner. Investigate unexpected URL or integrity changes.
- For npm use `npm ci --ignore-scripts` for a clean locked install. Inspect project configuration and required install flags. Explicit script commands can still run.
- For other package managers verify both frozen resolution and build-script restrictions for the installed version. Frozen resolution alone does not disable scripts.
- Review required build steps and transitive scripts before a scoped exception. Keep production secrets outside the runner.

## Commit signing

- Sign main-branch commits under the approved signing policy. Check the exact revision with `git verify-commit` and confirm signer authorization against trusted identities.
- Use project-scoped signing configuration where needed. Displaying a signature alone cannot enforce trust.

## SBOM generation

- Generate a CycloneDX inventory per release with a supported pinned tool such as `npm sbom --sbom-format=cyclonedx`. Check the exit status before accepting the file.
- Compare lockfile, installed dependencies and shipped bundle. Record omissions, revision, artifact digest and inventory in approved protected storage.

## Dependency checks

- Run `npm audit --audit-level=moderate --ignore-scripts` and the approved supplemental scanner on a local or approved independent runner.
- Confirm registry disclosure is authorized. Separate unavailable scans from clean reports. Keep GitHub Actions disabled by default.
- Block critical and high findings. Moderate findings require remediation or a documented, authorized exception expiring within seven days. Track low findings.
- Verify a supported remediation or replacement against the dependency tree and rerun tests. Avoid automatic forced upgrades.

## Publishing policy

- Maintain a package file allowlist. Inspect the packed archive, including implicit inclusions, before release. Exercise a clean offline install.

- Restrict publication to Brian's approved npm identity and explicit release authorization. Retain required two-factor approval for critical releases.
- Use trusted publishing only when an authorized runner and package policy support the required approvals. Never share publishing credentials across projects.
- Verify registry version, tag and integrity against the reviewed artifact before retrying an ambiguous publish.
- See [the release reference](../reference/supply-chain-integrity.md) and [[github-actions-manual-only]].
