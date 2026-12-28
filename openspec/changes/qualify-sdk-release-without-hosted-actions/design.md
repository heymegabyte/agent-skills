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

### Observed qualification

The local run qualified source `9c95c1b4474c31b9b466d10e6da8861cdfeba2be` and tree `903410486aca93f646a49aed57eefc2b1fcae308`. It verified all 44 archives and rehearsed Nexus publication for all 44 with the publisher's dry-run option. The standalone consumer reported 23 results and no issues.

| Artifact | SHA-256 |
| --- | --- |
| Fresh qualification receipt | `25f3892d3029f24e0b3faf16fc927caf4aaafe8d9aeb17cf9e0c86b2e92ddb06` |
| Local bundle manifest | `ac46b86512fe6329d42bc638242aeb99c25f06041bb69c61e84185d71dffe43a` |
| SDK 1.0.4 archive | `10289c0349adbaaf3f1c55aad559cad238a8b4d65712ef2ad881abb006e4d22a` |
| Standalone consumer result | `fa0d78a6a3bce0a198c5422d707ffc5fdf6c1549f945fc27f3384db6519d0832` |

The bundle and raw receipts were copied to local state and verified again. The remaining gates are authenticated Nexus publication, exact read-back, and production consumer adoption.

### Registry reachability blocker

On 2026-11-29 UTC, both Nexus npm metadata endpoints returned HTTP 530 and Cloudflare error 1033. The group request returned Ray `a61e55e38af4fbc3-EWR`; the hosted request returned Ray `a61e55e44e4efbc3-EWR`. Cloudflare reports this error when it cannot reach a healthy tunnel connector. The local broker also did not supply a Nexus publication credential. The qualified source still matches remote main. Preserve the verified bundle and resume with authenticated registry preflight once tunnel reachability and credential access are restored. [Cloudflare error 1033](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-1xxx-errors/error-1033/)

Cloudflare's authenticated API confirms the Nexus CNAME points to the `coolify` tunnel, which reports `down` with zero connections. Read-only SSH checks through the configured Coolify and Proxmox routes both ended at the WebSocket handshake before reaching an origin shell. This host could not perform an origin-side recovery through either configured management route.

The tunnel later returned to healthy status with eight connections. A new registry probe returned JSON from the Nexus npm group, listing SDK latest as `1.0.0` with no entry for `1.0.4`. The hosted endpoint returned HTTP 401 without credentials. The qualified source still matches remote main. Authorized Nexus publication access is the remaining prerequisite for the next release step.

### Publisher access audit

The documented publisher input is `NEXUS_NPM_TOKEN`. The local broker and the recovered Coolify host did not provide it. Coolify SSH now works and the Nexus container is running, but the host check did not establish an authenticated publisher. The source release design assigns publication to the theme.tools maintainer and tracks it under Paperclip issue `MEG-792`. The Paperclip connector could not read the issue because its local Docker endpoint was unavailable. The qualified source still matches remote main. Resume with an existing maintainer publisher or a scoped npm-hosted publication credential supplied through the broker.

### Live publication

The Coolify host supplied its existing scoped `nexus-publisher` credential. Authenticated preflight found all 44 qualified archives missing and no collisions. npm published the verified snapshots to `npm-hosted` using an isolated Basic-auth configuration that was removed after the run. The repository's Nexus inspection helper then verified all 44 hosted archives byte for byte. This includes SDK `1.0.4` with archive SHA-256 `10289c0349adbaaf3f1c55aad559cad238a8b4d65712ef2ad881abb006e4d22a`.

The normal consumer route remains a separate gate. Both the public and loopback `npm-group` endpoints still return SDK metadata for `1.0.0` only. The public group archive URL for `1.0.4` returned HTTP 404. Do not record standard consumer adoption until the group exposes the published version and bytes.

A controlled agent-skills consumer installed SDK `1.0.4` directly from the authenticated hosted registry. Its generated lockfile confirmed the qualified archive integrity, and Node imported the published `@theme.tools/sdk/release-lineage` export. The evaluator rejected an adoption claim lacking evidence and reported `source-validation` as the next required stage. The registry-install lockfile SHA-256 is `b6766bfdd316f965f0471f0b99752bc91e89eb14a096269fdbe6d23ec3f1ca6d`. This verifies the published runtime through the hosted route. The intended consumer's standard group route remains open.

### Consumer route restored

The Nexus admin API showed that `npm-group` contained only `npm-proxy`. The group now lists `npm-hosted` first and retains `npm-proxy`. The previous configuration is preserved on the Nexus host at `/opt/nexus/npm-group-before-hosted-1795931564.json`. The normal group returned SDK `1.0.4` metadata and the exact qualified archive SHA-256, and continued to resolve `lodash`. [Nexus repository API](https://help.sonatype.com/en/api-reference.html)

The agent-skills controlled consumer installed from the standard group, imported the published release-lineage export, and passed its runtime assertions. The manifest, lockfile, and verification command are on agent-skills main at `01c4b11814d5605bef6f8c921ff05a1f31d1d1f2`. Lockfile SHA-256 `1665bd808ebe4c5502c1634ea99e6529df0b3b5cf7de344bf58179f1041dee4a`. The existing local-registry fixture remains available for deterministic testing.
