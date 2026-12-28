# Supply-chain integrity

Use the [release policy](../rules/supply-chain-integrity.md) in a clean checkout at the reviewed commit. Use the project's pinned toolchain.

## Install scripts and lockfiles

Run only the command for the declared package manager. Use an isolated workspace without production credentials.

```bash
npm ci --ignore-scripts
```

- For pnpm use `pnpm install --frozen-lockfile --ignore-scripts`. For modern Yarn use `yarn install --immutable --mode=skip-build`. Verify the lockfile and reviewed package manager configuration remain unchanged.
- Review required lifecycle scripts and dependencies before granting a scoped build exception. Foreground output alone does not limit script execution. Do not enable scripts globally to repair a failed installation.
- Compare the lockfile with the approved diff. A reproducible installation can still contain a malicious dependency.

## Commit signing setup

Use an existing trusted signing identity. Configure signing at repository scope only when requested. For SSH signatures use the approved allowed-signers file and validate principal, trust and key status independently of commit metadata.

```bash
set -euo pipefail
revision=$(git rev-parse --verify --end-of-options "${RELEASE_SHA:?Expected release commit}^{commit}")
test "$revision" = "$RELEASE_SHA"
test "$(git rev-parse HEAD)" = "$revision"
git verify-commit "$revision"
```

## Supply-chain checks on the release runner

Use a local or approved independent runner. Check registry and external scan authorization before sending dependency metadata. Run the approved Socket deep scan in strict mode alongside the registry audit.

```bash
set -euo pipefail
npm audit --audit-level=moderate --ignore-scripts
```

Keep stricter project thresholds. Record scanner failures separately from advisory findings. A missing required tool or incomplete report blocks release.

## npm audit override discipline

A risk exception must name the advisory, affected versions, owner, compensating control, review date and expiry. Require approval under current policy. Retain the original failing report and rerun the same check after remediation.

## SBOM generation and R2 upload

Use the approved npm version with SBOM support. Generate in a private temporary directory. Lockfile-only inventory may differ from the deployed archive, so reconcile the actual deployed dependencies separately.

```bash
set -euo pipefail
umask 077
work=$(mktemp -d)
npm sbom --sbom-format=cyclonedx --package-lock-only > "$work/sbom.json"
node -e 'const s = JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8"))
if (s.bomFormat !== "CycloneDX" || !s.specVersion || !Array.isArray(s.components)) process.exitCode = 1' "$work/sbom.json"
printf 'Candidate SBOM at %s\n' "$work/sbom.json"
```

Validate the declared CycloneDX schema and compare components against the intended inventory before upload. For approved R2 storage, confirm account, bucket, object key and remote mode with the pinned Wrangler CLI. Pass paths as individual arguments. Use an immutable key derived from the verified revision and artifact digest.

Verify remote readback against local bytes. Record the receipt and remove only task-owned temporary files after retention requirements are met. An ambiguous write requires reconciliation before retry.

## Publishing config

- Review `files` and `publishConfig` against the actual registry and visibility. Inspect the complete tarball, including automatically included files. Verify installation in a clean consumer.
- Prefer trusted publishing where supported and authorized. Preserve required two-factor controls and the [manual-only Actions policy](../rules/github-actions-manual-only.md).
- Verify published version, dist-tag and integrity against the approved archive. Avoid reusing publishing tokens between projects.
