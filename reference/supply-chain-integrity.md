# Supply-Chain Integrity — Implementation Reference

Sourced on demand by rules/supply-chain-integrity.md.

---

## Install scripts: disable lifecycle scripts

```bash
# CORRECT — scripts disabled by default
npm install --ignore-scripts

# If a package genuinely needs scripts (native bindings, etc.):
# 1. Audit what the script does FIRST
# 2. Run with --foreground-scripts to see output
npm install --foreground-scripts <specific-package>

# Add to .npmrc to enforce project-wide
echo "ignore-scripts=true" >> .npmrc
```

---

## Lockfile enforcement commands

```bash
# Verify lockfile integrity on CI (fail if lockfile was modified)
npm ci --ignore-scripts  # npm ci fails if lockfile is out of sync with package.json

# For pnpm
pnpm install --frozen-lockfile --ignore-scripts

# For yarn berry
yarn install --immutable --ignore-scripts
```

---

## Commit signing setup

```bash
# Enable signed commits globally (GPG)
git config --global commit.gpgsign true
git config --global user.signingkey <YOUR_GPG_KEY_ID>

# Or use SSH signing (simpler for 1Password SSH agent users)
git config --global gpg.format ssh
git config --global user.signingkey "key::ssh-ed25519 AAAA..."
git config --global gpg.ssh.allowedSignersFile ~/.ssh/allowed_signers
```

Verify the exact release commit locally or on an approved runner with a trusted signer configuration. Require successful signature verification and the approved signer identity for this repository.

```bash
git verify-commit "${RELEASE_SHA:?Expected the exact release commit}"
```

---

## SBOM generation and R2 upload

```bash
# Generate CycloneDX SBOM from package-lock.json
npx @cyclonedx/cyclonedx-npm --output-file sbom.json --output-format JSON

# Or via cyclonedx-cli
cyclonedx-npm --package-lock-only --output-format JSON > sbom.json
```

Upload script (`scripts/upload-sbom.mjs`):

```typescript
import { execSync } from 'node:child_process';

const version = process.env.DEPLOY_VERSION ?? Date.now().toString();
execSync('npx @cyclonedx/cyclonedx-npm --output-file /tmp/sbom.json');

const sbom = await Bun.file('/tmp/sbom.json').text();
const r2Key = `sboms/${version}/sbom.cyclonedx.json`;

execSync(`wrangler r2 object put sboms/${r2Key} --file /tmp/sbom.json`);
console.log(`SBOM uploaded to R2: ${r2Key}`);
```

---

## Supply-chain checks on the release runner

Use a clean checkout of the verified revision and pinned audit tools on the local or approved independent runner. Run both the registry audit and the approved Socket deep scan. Confirm external scan permissions before starting. Preserve the existing severity threshold.

```bash
set -euo pipefail
npm ci --ignore-scripts
npm audit --audit-level=moderate --ignore-scripts
npm exec --offline -- cyclonedx-npm --output-file sbom.json --output-format JSON
test -s sbom.json
```

Run the repository's qualified Socket command in strict mode. Archive the scan results and SBOM with the exact revision and digest in the approved artifact store. A missing tool, unavailable required scan or failed upload blocks release. Follow the [manual-only Actions policy](../rules/github-actions-manual-only.md).

---

## npm audit override discipline

```bash
# CI command — exits non-zero on moderate+
npm audit --audit-level=moderate --ignore-scripts

# Override for a specific advisory when no fix exists (document reason):
npm audit --audit-level=moderate --ignore-scripts \
  || true  # NEVER use true silently — investigate first
```

---

## Publishing config

```bash
# Verify 2FA is enforced
npm profile get 2fa  # should return: auth-and-writes

# Explicitly log in before publish — never rely on cached token in CI
npm login --auth-type=legacy  # CI: use NPM_TOKEN env var + OTP via 1Password automation
```

`package.json` files allowlist (required):

```json
{
  "files": ["dist/", "src/", "README.md", "LICENSE"],
  "publishConfig": { "access": "public" }
}
```
