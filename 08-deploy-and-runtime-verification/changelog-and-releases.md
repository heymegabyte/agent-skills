---
name: "Changelog and Releases"
version: "2.0.0"
updated: "2026-12-22"
description: "Draft one changelog from a verified Git range, review API compatibility and qualify release artifacts before publication."
---

# Changelog and releases

## Select the release history

- Pin the candidate commit and the previous shipped tag for the same product and release line. Verify the tag target against its release record. Check history completeness, including annotated tags.
- Use a complete checkout. The latest GitHub release can exclude prereleases or refer to another line. A date filter can miss older commits merged after the previous release.
- For an initial release review all reachable history. For a divergent base or a monorepo, resolve the intended ancestry and package scope before drafting.

Run this read-only example in a fresh Bash process from the intended checkout with an approved previous tag in `BASE_TAG` and full candidate commit ID in `CANDIDATE`. Stop on any failure. Capture stdout as bytes and decode UTF-8 strictly in the caller. Shell variables cannot preserve NUL separators.

```bash
set -eu
git_vars=$(git rev-parse --local-env-vars)
while IFS= read -r variable; do
  unset "$variable"
done <<< "$git_vars"
export GIT_NO_REPLACE_OBJECTS=1
base=$(git rev-parse --verify --end-of-options "refs/tags/${BASE_TAG:?}^{commit}")
head=$(git rev-parse --verify --end-of-options "${CANDIDATE:?}^{commit}")
test "$head" = "$CANDIDATE"
test "$(git rev-parse --is-shallow-repository)" = false
git merge-base --is-ancestor "$base" "$head"
git log --no-show-signature --no-notes --reverse --topo-order -z --format='%H%x00%B' "$base..$head" --
```

## Interpret conventional commits

For Node 24, call `draft('1.2.3', text)` with the complete log output. This local policy accepts scoped headers, repository emoji prefixes and plain historical headers. Each record retains its full ID. Inspect the original message for migration instructions.

```js
export function draft(previous, text) {
  if (typeof previous !== 'string' || !/^[1-9]\d*\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(previous)) {
    throw Error('Review version policy');
  }
  const [major, minor, patch] = previous.split('.').map(BigInt);
  const fields = text.split('\0');
  if (fields.pop() !== '' || fields.length % 2) throw Error('Incomplete history');
  const header = /^(?:(?:\p{RGI_Emoji}|:[a-z0-9_+\-]+:) +)?([a-z]+)(?:\([^\(\)\r\n]+\))?(!?): +(\S.*)$/v;
  const groups = new Map([['feat', 'new'], ['fix', 'fixed'], ['perf', 'improved']]);
  const internal = new Set(['docs', 'chore', 'test', 'refactor', 'style', 'build', 'ci']);
  const entries = [];
  const seen = new Set();
  for (let i = 0; i < fields.length; i += 2) {
    const sha = fields[i];
    if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(sha) || seen.has(sha)) throw Error('Invalid identity');
    seen.add(sha);
    const message = fields[i + 1].replaceAll('\r\n', '\n').trimEnd();
    const title = message.split('\n')[0];
    const match = header.exec(title);
    const parts = message.split(/\n[ \t]*\n/);
    const footer = parts.length > 1 ? parts.at(-1) : '';
    const breaking = /^BREAKING[ -]CHANGE: +\S/m.test(footer);
    let group = 'review';
    if (match) {
      const type = match[1];
      const known = groups.get(type) ?? (internal.has(type) ? 'internal' : 'review');
      if (known !== 'review' && (match[2] || breaking)) group = 'breaking';
      else if (!/^BREAKING[ -]CHANGE:/m.test(message)) group = known;
    }
    entries.push({ sha, group, description: match?.[3] ?? title });
  }
  const found = new Set(entries.map(entry => entry.group));
  let next = null;
  if (!found.has('review')) {
    if (found.has('breaking')) next = [major + 1n, 0, 0];
    else if (found.has('new')) next = [major, minor + 1n, 0];
    else if (found.has('fixed') || found.has('improved')) next = [major, minor, patch + 1n];
  }
  return { entries, next: next?.join('.') ?? null };
}
```

## Decide the version

- For stable public APIs, incompatibility takes priority, then compatible additions and deprecations, then compatible fixes. Confirm actual impact independently. A redesign alone does not determine compatibility.
- This draft assumes a compatible performance fix deserves a patch. Review all internal changes for API impact. Only internal changes or an empty range yield no suggestion.
- Reconcile every review row before choosing a version. Resolve merges, reverts, squash history, custom types and complex trailers manually. This example recognizes breaking tokens in the final paragraph and sends ambiguous earlier markers to review.
- Handle initial, zero-major, prerelease and build-metadata versions with the project’s version policy. Keep published versions immutable. Recheck the final range if preparing the changelog changes the candidate.

## Prepare the public changelog

- Record each source ID and disposition privately. Group user-facing outcomes under the version and ISO release date. Include compatibility impact and migration instructions once. Keep administrative changes out of public notes unless they affect users.
- Use the reviewed entry for `CHANGELOG.md`, GitHub notes and the React route at `/changelog`. Render trusted structured fields as text with shared components. Avoid raw commit HTML and private author details.
- Show published entries newest first, with a stable tie-breaker and an intentional first-release empty state. Test visible headings, keyboard navigation, deep links and exact version and date order.

## Package Artifact Qualification

### Source and archive

- Use a dedicated clean checkout and freeze the source through receipt creation. Verify the full revision, remote main, submodules and untracked files. Qualify ignored build outputs separately. Restart qualification if the checkout changes.
- Build Theme Tools first. Use the pinned pnpm pack path with lifecycle scripts disabled. Inspect each embedded manifest for its package identity, resolved workspace pins and runtime and type exports. A different packer can preserve unresolved references.
- Compare version, filename and digest for every qualified archive. Rehearse the exact prebuilt tarballs and destination with the supported package manager. A dry run establishes only local acceptance.
- Install the exact dependency closure into a fresh consumer using a frozen lockfile. Verify public imports and product behavior outside the producer checkout. Retain the lockfile digest, installed tree checks and archive digests.

### Verify consumer identity

- From the intended consumer checkout, clear inherited repository settings as above. Confirm the origin URL independently. With the qualified testing tools, run `theme-verify-release-head <full-git-sha>` immediately before deployment. The result covers Git-visible changes and remote main at check time. Check ignored artifacts separately.
- Run `theme-verify-npm-archives` for vendored paths and integrity. Use strict mode below to verify embedded Theme Tools identities.
- For a self-contained build, require `theme-verify-npm-archives --require-local-theme-tools`. Check regular files under `vendor/theme-tools`, physical paths, embedded identities and SHA-512 lockfile integrity. Resolve aliases to the target package name.
- For a signed registry receipt, verify the expected producer identity and source revision. Match every active direct and transitive package, including mixed graphs. Compare each registry pin’s integrity to retained bytes and its SHA-256 to the receipt. Reconcile any mismatch before proceeding.

### Prepare a local handoff

From the Theme Tools checkout with the matching packer, supply a new output directory outside the qualified source.

```bash
node scripts/pack-release-tarballs.mjs \
  --workspace "$QUALIFIED_CHECKOUT" \
  --provenance-receipt "$QUALIFICATION_RECEIPT" \
  --output "$NEW_BUNDLE_DIRECTORY"
```

Preserve the bundle’s `package-slsa-provenance-attestation.json` and record its SHA-256 independently. Its local builder and qualification receipt digest document local custody. Hosted attestation and publication need separate proof.

### Registry and offline verification

- Run `pnpm package:release:check-nexus` against the qualified artifacts. For an existing version verify hosted metadata, served bytes and any tracked consumer archive. Resolve collisions through versioning and requalify the graph.
- Publish missing versions only when authorized. Run `pnpm package:release:verify-nexus` and verify installation from the group URL independently. Record adoption separately from availability.
- For a Theme Tools outage rehearsal, run `pnpm package:consumer --offline --bundle <directory> --receipt-sha256 <digest>` with the bundle attestation digest. Verify manifest and archive identity before installation.
- The bundle gate builds fresh pnpm fixtures with `--no-frozen-lockfile`. Separately test the consumer’s committed lock with `pnpm install --offline --frozen-lockfile --ignore-scripts` and a prepared store. Fail on drift or missing dependencies.
- For npm v3 lockfiles use the installed `theme-prepare-npm-recovery --lockfile <file> --cache <npm-cache> --output <new-directory>` when available. Preserve tracked vendored files, platform-specific cache blobs, original registry routing and missing optional blob records.
- Test `npm ci --offline` with networking disabled in a fresh install directory. Run consumer checks and record OS, architecture, package manager, lockfile and recovery artifact digests. Verify off-host retrieval independently.

### Confirm deployment

- Read the provider’s active version IDs and traffic shares. Check the intended release allocation, actual routes and immutable assets. Verify runtime configuration and binding identities separately.
- Without a source tag, compare authorized readback of the exact serving modules against an isolated rebuild by name and digest. Keep module contents private. A homepage match or opaque ETag alone leaves source identity unresolved.
- Keep production content policy intact. Run pinned test instrumentation in a clean browser harness and preserve harness failures. Record Lighthouse audit IDs, weights and source URLs. Compare the custom domain and immutable deployment under matching conditions and retain unmet scores.

## GitHub releases and announcements

- Discover available GitHub MCP operations or use GitHub CLI. Paginate remote history and resolve the exact tag to the qualified commit, including annotated tag indirection. Check for an existing release by tag before creating one.
- For an authorized release with an existing verified remote tag, use `gh release create "$TAG" --verify-tag --title "$TAG" --notes-file "$NOTES"`. Add `--prerelease` for approved prereleases. The existence check alone cannot verify the tag target.
- Read back the exact tag, release status, body and assets with `gh release view "$TAG" --json tagName,isDraft,isPrerelease,body,assets`. Compare the notes with the approved entry and the live changelog. Reconcile discrepancies before retrying.
- For minor and major releases prepare an announcement from verified outcomes. Publish only to authorized channels after live verification. Track each delivery independently so a retry cannot duplicate an already confirmed post.
