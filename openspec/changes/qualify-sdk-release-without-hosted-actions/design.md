# Local private SDK release

Run from a clean, approved theme.tools checkout. Use the exact Node and pnpm versions pinned by that repository. Keep the receipt and release bundle outside the checkout, and record the source commit and tree.

```bash
pnpm package:required --output "$release_dir/provenance.json"
node scripts/pack-release-tarballs.mjs \
  --provenance-receipt "$release_dir/provenance.json" --output "$release_dir/bundle"
node scripts/release-publish-44-packages.mjs --verify-bundle "$release_dir/bundle"
node scripts/package-consumer-gate.mjs --bundle "$release_dir/bundle"
```

Use the validated local SLSA-format manifest and its SHA-256 digest as release evidence. Record that this manifest comes from local qualification. The verified bundle contains 44 packages and their exact archive digests.

Use the repository's `publishNexusArchives` export with the verified manifest subjects to rehearse or publish this external bundle. Its dry-run mode snapshots the archives, verifies their bytes, and calls pnpm with `--dry-run`. Live mode requires a scoped `NEXUS_NPM_TOKEN`, checks for existing version collisions, and verifies the bytes served by Nexus after publication. Supply credentials through the approved secret broker. Check the intended consumer's dependency, lockfile, and runtime against the authenticated registry version and integrity before recording adoption.

The GitHub remote is used for source control. This release path has no GitHub Actions or GitHub Releases prerequisite.

### Rehearse or publish the verified external bundle

From the same source checkout, run the following with `dry-run` first. Select `publish` only after the rehearsal and standalone consumer checks pass and the scoped registry credential is available.

```bash
node --input-type=module - "$release_dir/bundle" "$(command -v pnpm)" dry-run <<'JS'
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { publishNexusArchives, validateSlsaProvenanceAttestation } from './scripts/release-publish-44-packages.mjs';

const [bundle, pnpm, mode] = process.argv.slice(2);
if (!['dry-run', 'publish'].includes(mode)) throw new Error('Expected dry-run or publish');
const manifest = JSON.parse(readFileSync(join(bundle, 'package-slsa-provenance-attestation.json'), 'utf8'));
const validation = validateSlsaProvenanceAttestation(manifest);
if (!validation.ok) throw new Error(JSON.stringify(validation.issues));
await publishNexusArchives(bundle, manifest.subject, pnpm, { dryRun: mode === 'dry-run' });
JS
```
