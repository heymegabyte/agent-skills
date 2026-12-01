# Resolve the DeskLink RTK caller release mapping

## Problem and evidence

The registered DeskLink caller is `heymegabyte/deskl.ink`. Its remote main at `6dce41fa5d1188b7637b002f6e5d3ca783fcf3bd` contains the Electron application and its canary and production release workflows. Its production build is `electron-vite build`. The existing local web and Cloudflare Worker checkout is at `aae12b775bc3b90688b71c98ec172b3a1bb8a007`, tracks `origin/deskl-ink-foundation`, and has substantial active edits. That tree is not evidence that the remote main workflow can be built and published as the web property. The remote foundation branch at `b153658a22bd35a08b9748199c18cfc76629b976` contains the `deskl-ink-api` Worker configured for the public domains and has no tracked shared workflow caller. Wrangler reports active Worker version `7dde21ed-5d24-43b8-bc1a-a2abe21442a5` at 100% traffic. Its deployment record does not identify a source commit.

## Outcome and ownership

Identify the authorized release target for the remote-main caller before changing its shared workflow pin. Determine which tracked revision backs the public Cloudflare website and how it relates to the Electron app and its release workflows. The DeskLink change owner verifies and publishes the caller using the corresponding authorized release path. Priority is medium because the prior shared wrapper remains in use and the source-to-live correspondence is unverified.

## Acceptance

- Record the canonical repository, branch, exact build command, and release target for each surface.
- Verify the caller pin change from a clean checkout of the authorized branch. Preserve the ongoing local work and the Electron release schedule.
- Run the authorized publication and verify the matching live surface. Collect a real scheduled or manually admitted tool receipt with the actual runtime route and artifact outcome.

Mac Wrangler readback reconfirmed version `7dde21ed-5d24-43b8-bc1a-a2abe21442a5` at 100% for `deskl-ink-api`. Its version metadata identifies a Wrangler upload and has no source-commit field. Three live assets, `/og.png`, `/favicon.svg`, and `/apple-touch-icon.png`, matched the corresponding Git blobs at foundation tip `b153658a22bd35a08b9748199c18cfc76629b976` by SHA-256. This links the website assets to that branch and leaves the exact Worker source unproven. The public `/api/health` still returns HTTP 404. The Electron main tip remains `6dce41fa`, and the latest scheduled run used it.

GitHub readback for remote main `6dce41fa` confirms that both desktop release workflows are manual dispatches and invoke the Electron release build script for separate Linux, Windows, and macOS jobs. Neither workflow had a recorded run in the API, and the repository's GitHub Deployments list was empty. Its latest-release endpoint returned HTTP 404 under the current access. These hosted records supply no verified desktop release or source commit for the Cloudflare site. Keep the desktop artifact path distinct from the active Worker and require an authoritative release mapping prior to updating the caller.
