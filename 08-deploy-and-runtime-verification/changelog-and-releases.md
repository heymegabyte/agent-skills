---
name: "Changelog and Releases"
version: "1.1.0"
updated: "2026-04-23"
description: "Auto-generate changelog from conventional commits. Public /changelog page, GitHub Releases, semver rules, social announcement on minor+ releases."
---

# Changelog and Releases

## Conventional Commits

All commits should follow conventional commits format:

```
feat: add donation progress bar
fix: contact form validation on mobile
docs: update README with new features
perf: compress hero image to 150KB
chore: update dependencies
```

### Commit Types

- **`feat`** — New feature — shows in changelog as "New"
- **`fix`** — Bug fix — shows in changelog as "Fixed"
- **`perf`** — Performance improvement — shows in changelog as "Improved"
- **`docs`** — Documentation — NOT in changelog
- **`chore`** — Maintenance — NOT in changelog
- **`refactor`** — Code restructure — NOT in changelog
- **`test`** — Tests — NOT in changelog

## Auto-Generate Changelog

```bash
# Using git log (no dependencies)
git log --pretty=format:"%h %s (%an, %ar)" --since="30 days ago" | \
  grep -E "^[a-f0-9]+ (feat|fix|perf):" | \
  sed 's/feat:/✨/; s/fix:/🐛/; s/perf:/⚡/'
```

### Changelog Page (/changelog)

```typescript
app.get('/changelog', async (c) => {
  // Read from a changelog.json or D1 table
  const entries = await getChangelogEntries(c.env);
  return c.html(renderChangelog(entries));
});
```

## GitHub Releases

```bash
# Create a release after significant deploys
gh release create v1.2.0 --title "v1.2.0 — Donation Progress Bars" --notes "$(cat <<'EOF'
## What's New
- ✨ Real-time donation progress bar with Stripe webhooks
- ✨ Multi-language support (EN + ES)

## Fixed
- 🐛 Contact form validation on mobile Safari
- 🐛 OG image not showing on LinkedIn

## Improved
- ⚡ Hero image compressed from 400KB to 150KB
- ⚡ Lighthouse score: 72 → 91
EOF
)"
```

## Package Artifact Qualification

Generate the qualification receipt from the clean release revision. Compare the
revision, package versions, archive filenames, and archive digests before
attestation or upload. For a registry that accepts prebuilt tarballs, rehearse
the exact artifacts with the pinned package manager and explicit destination.
Treat a dry run as evidence of local archive acceptance and routing. After an
authorized publish, verify the registry archive digest and install the exact
version in a clean consumer before recording adoption.

For theme.tools packages, build the distribution before running the canonical
pnpm pack path with lifecycle scripts disabled. A raw npm pack can leave
`workspace:` dependencies in the manifest. Read the packed manifest and
verify the package identity, resolved workspace pins, and runtime and type
export targets. Install the exact archive and required workspace archives in
a fresh consumer with a frozen lockfile, then import the public subpath and
exercise a product test. Imports through a sibling checkout or an unpacked
compiled JavaScript file are diagnostic evidence. Record the archive and
lockfile digests with the clean consumer result.

For an installed release toolchain that includes the clean-checkout gate, run
`theme-verify-release-head <full-git-sha>` after build and verification and
immediately before deployment. It checks local `HEAD`, remote `origin/main`,
and Git-visible changes, including untracked files and dirty submodules.
Qualify ignored build outputs separately and verify the deployed revision and
response contracts with the project's production probes.

For a consumer using vendored npm archives, run the installed
`theme-verify-npm-archives` to match archive bytes to the lockfile's SHA-512
integrity. For self-contained consumer releases, run
`theme-verify-npm-archives --require-local-theme-tools` using a qualified build
that validates physical paths and the embedded npm package name and version.
Keep the regular tarballs at their declared paths under `vendor/theme-tools`.
If a digest matches but the identity fails, reconcile the archive, lockfile,
and release receipt against the qualified version. For an npm alias, compare
the embedded name with the lockfile's target package name. Record source
qualification, consumer installation, and live verification separately.

When a canonical release emits a signed consumer-registry receipt, verify the
receipt against the expected workflow identity and full producer source SHA
before using it to authorize deployment. Match every active direct and
transitive package in scope, resolving aliases to their target package name.
For registry pins, match the lockfile integrity to the retained qualified
archive and its SHA-256 to the published receipt. Keep the same evidence
requirements for mixed vendored and registry graphs. A release receipt covers
only the cohort and archive identities it lists.

After deploying, confirm the active version and traffic allocation through the
provider. Use the provider's deployment timestamp or active status rather than
the position of an entry in a history list. Check the live routes and compare
immutable asset hashes when the same compiled files should be served.

If a serving Worker has no source tag, first record its active version ID
and traffic share. Use the provider's authorized read interface for that
exact version when module readback is available. Hash the module bytes
within the authenticated environment. Compare names and hashes with an
isolated rebuild of the candidate source. Verify serving routes, runtime
settings and binding identities separately. Record only necessary proof
such as hashes and binding types, keeping module contents and secret
values out of shared evidence. Use an opaque provider ETag and matching
homepage to narrow candidates. Establish source identity through the
exact serving artifacts before reconciling a divergent branch.

If production CSP blocks a test script, keep the policy in place. Load audited,
pinned test instrumentation through the browser harness in a clean context.
Report the original harness failure and the resulting accessibility checks.
For Lighthouse failures, record the weighted audit IDs and their source URLs.
Compare the custom domain and matching immutable deployment with the same
browser and Lighthouse versions. Keep an unmet score floor visible even when
a provider-injected script contributes to the result.

Use a dedicated checkout for qualification and keep it at the chosen
revision through receipt creation. Give parallel implementers different
worktrees. If the checkout changes during qualification, discard that
attempt and rerun from the exact candidate. Retain source revision,
receipt, archive digests, and consumer results together.

For a clean local handoff, run the Theme Tools packer from the tool checkout
against the exact qualified source checkout.

```bash
node scripts/pack-release-tarballs.mjs \
  --workspace "$QUALIFIED_CHECKOUT" \
  --provenance-receipt "$QUALIFICATION_RECEIPT" \
  --output "$NEW_BUNDLE_DIRECTORY"
```

The packer verifies the retained artifacts and emits
`package-slsa-provenance-attestation.json` into the bundle. Its local builder
identity and qualification receipt digest establish the local custody chain.
Keep hosted attestation and registry publication evidence separate.

Before uploading to Nexus, run `pnpm package:release:check-nexus` against
the qualified archives and provenance receipt. Missing versions are
eligible for a publish attempt with the scoped credentials and required
release approvals. An existing version is reusable only if hosted
metadata and the served archive bytes match the qualification. Resolve
collisions through the repository's version policy and requalify the
affected graph. Compare any tracked consumer archive for the same name and
version as well. A registry can lack metadata for an identity already in use.
For a consumer repin, verify the exact first-party dependency closure,
lockfile integrity, and installed package trees. After publication, use
`pnpm package:release:verify-nexus`
to require a matching hosted read-back for every version. Verify the
consumer install from the group URL independently.

For a Theme Tools registry outage rehearsal, use
`pnpm package:consumer --offline --bundle <directory> --receipt-sha256 <digest>`.
Pass the separately recorded SHA-256 of the bundle's
`package-slsa-provenance-attestation.json`. The packer's qualification receipt
digest is a separate input. The consumer gate checks manifest and archive
identity before installing with the restored store. For npm consumers with a fully integrity-pinned lockfile, test
`npm ci --offline` from a fresh install directory using platform-matched
cache blobs and the tracked vendored packages. A cache that depends on
registry metadata may require the original registry URL as a cache key.

With a qualified testing package that includes it, run
`theme-prepare-npm-recovery --lockfile <file> --cache <npm-cache> --output <new-directory>`.
It verifies cached public package bytes against the npm v3 lockfile and
records absent optional blobs. Use a cache seeded for the receiver's
platform, keep the tracked vendored packages in the checkout, and
qualify npm's offline install and the application checks. The export
receipt identifies the captured bytes. The offline install verifies
whether that artifact covers the selected platform.
Run recovery with networking disabled and record the OS, architecture,
package-manager version, lockfile digest, artifact digest and actual
consumer checks. Track hosted publication, local restore and off-host
retrieval as separate evidence.

## Semantic Versioning

- **Major** (1.0.0 → 2.0.0) — breaking changes, redesign
- **Minor** (1.0.0 → 1.1.0) — new features
- **Patch** (1.0.0 → 1.0.1) — bug fixes

For most Emdash projects: start at 1.0.0, bump minor for features, patch for fixes.

### Version Bump Rules

- Multiple `feat` commits since last release → bump **minor**
- Only `fix` / `perf` commits since last release → bump **patch**
- Any commit with `BREAKING CHANGE:` in body or `!` after type → bump **major**
- Pre-release tags — use `-beta.1`, `-rc.1` for staging / preview deploys

## MCP Tools Available

### GitHub MCP (`mcp__github-mcp__*`)

- **`list_releases`** — list existing releases to determine next version
- **`get_latest_release`** — get the latest release tag for version bumping
- **`get_release_by_tag`** — fetch a specific release's notes
- **`list_tags`** — list all tags to check version history
- **`get_tag`** — get details of a specific tag
- **`list_commits`** — fetch commits since last release for changelog generation
- **`get_commit`** — get details of a specific commit
- **`create_or_update_file`** — update `CHANGELOG.md` in the repo
- **`push_files`** — push changelog + version bump in one commit

## Automated Changelog Generation from Git Log

### Step-by-step workflow

1. **Get latest release tag** — `mcp__github-mcp__get_latest_release` → extract tag name
2. **List commits since that tag** — `mcp__github-mcp__list_commits` with `sha: main` and filter by date
3. **Parse conventional commits** — categorize into `feat` / `fix` / `perf` / `breaking`
4. **Determine version bump** — apply semver rules above
5. **Generate changelog entry** — format as markdown grouped by type
6. **Update CHANGELOG.md** — prepend new entry, push via `mcp__github-mcp__push_files`
7. **Create GitHub Release** — use `gh release create` with generated notes

```typescript
// Parsing conventional commits from git log
function parseCommits(commits: Array<{ message: string; sha: string; author: string }>) {
  const categories = { feat: [], fix: [], perf: [], breaking: [] };
  for (const c of commits) {
    const match = c.message.match(/^(feat|fix|perf|docs|chore|refactor|test)(!?):\s*(.+)/);
    if (!match) continue;
    const [, type, bang, description] = match;
    if (bang === '!' || c.message.includes('BREAKING CHANGE:')) {
      categories.breaking.push({ description, sha: c.sha.slice(0, 7) });
    }
    if (type in categories) {
      categories[type].push({ description, sha: c.sha.slice(0, 7) });
    }
  }
  return categories;
}
```

## Acceptance Criteria

1. Every `feat` / `fix` / `perf` commit appears in changelog — diff changelog against git log, zero missing entries
2. Version follows semver rules — parse version string, verify bump type matches commit types
3. GitHub Release exists for every minor+ version — `mcp__github-mcp__list_releases` count matches expected releases
4. Release notes match changelog entry — diff release body against `CHANGELOG.md` section, identical content
5. `/changelog` page renders correctly — Playwright screenshot shows formatted entries, no empty state
6. Changelog page has valid date ordering — entries sorted newest-first, no date inversions
7. Social announcement fires for minor+ releases — 09/social-automation triggered, post confirmed on at least 2 platforms
8. No `docs` / `chore` / `refactor` / `test` commits leak into changelog — parse changelog, only `feat` / `fix` / `perf` / `breaking` entries present
