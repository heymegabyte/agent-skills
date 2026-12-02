# Restore the Workshop frontend release build

## Problem and evidence

Megabyte's verified outer build succeeds, and the production preflight passes its test stage after using the error-reporting package's own test command. The production build calls the separate Workshop frontend build inside the pinned cloudflare-os fork. Fork revision `c3973908df0a7e6f0533497fcfa61f885e47f67a` is both the deployed configuration's source pin in the candidate and the current `megabyte-os` branch tip. The isolated build failed at TypeScript with 169 diagnostics before Wrangler dry-run. Missing symbols include `AdminSettingsView`, `InputCapsule`, and `Eye`. The build also reports mismatches between frontend auth and gateway fixtures and their shared contract types.

## Outcome and ownership

The cloudflare-os frontend owner groups the diagnostics by broken frontend composition and by changed shared API, repairs the authoritative packages, and verifies the exact fork revision. A separate owner updates the Megabyte gitlink and performs the outer release once the fork is buildable. Priority is high because the preflight currently blocks any reproducible live router deployment from this candidate.

## Acceptance

- The fork's frozen workspace install and normal Workshop frontend production build complete with zero TypeScript errors.
- The affected admin, auth, chat, and gateway tests and type contracts pass without weakening the checks.
- Megabyte's intended production configuration passes all Worker dry-runs using a verified fork pin.

## Verified composer repair candidate

A fresh fork checkout at `c3973908` passed its frozen pnpm 11.17.0
install from public npm and reproduced all 169 frontend diagnostics.
Current source already routes the homepage and both conversation
composers through the extracted `ChatComposer`. The incomplete
`LegacyChatInput` was module-local, unreferenced, and lacked most
of the code reported missing. Restoring its historical declarations
would revive a second implementation without an active caller.

The isolated candidate removes that unused declaration and the three
import bindings used only by it. TypeScript now reports zero diagnostics
in `ChatInterface.tsx` and 66 overall, down from 169. All 166 existing
ChatInterface and ChatComposer cases across ten test files passed against
the final candidate. The remaining admin, shared API, auth, and fixture
errors still hold the full release gate.

The unpublished patch and typecheck evidence are retained in
`~/.local/state/emdash/rtk-workshop-repair.dWVJaP2d`. The patch applies
to `c3973908df0a7e6f0533497fcfa61f885e47f67a` and has SHA-256
`c633e670c16bd7fe4ffe64155ba8409a741472861e6f493725b9a56b456467d8`.
The installed verification checkout remains at
`/tmp/rtk-workshop-repair.up1212Ad/fork` for the remaining repair work.

## Verified admin repair candidate

The isolated fork candidate now restores the upstream admin audit and
update panels, their latest-read handlers, and URL-based selection.
The tab validator recognizes all five existing Megabyte-specific tabs,
so restoring upstream routing keeps those tabs reachable. The repo's
admin page, audit, update, and tab suites passed 159 tests, including
five added route-selection cases. TypeScript reported zero AdminPage
diagnostics and 51 overall after both isolated repairs.

The independent admin patch is in the existing private artifact
directory as `admin.patch`, with SHA-256
`e4215cbcd0c47a143835210d9adae12dcb9fb5a61ab545907b2a9e5a4aa55c7b`.
Most surviving route errors reference old Gadget RPC names while the
current shared contract exposes Workspace methods. Full frontend build,
integration, and production publication are still gated.

## Completed isolated frontend verification

The candidate switched surviving Gadget RPC calls to the checked Workspace
contract, including account-level pinning. It repaired the remaining
frontend and fixture mismatches and kept home composer mode hints.
The normal production frontend task passed both TypeScript phases and
the Vite build. The final full frontend suite passed all 3,275 tests
across 215 files. A prior full run found 35 failures in three suites.
All 51 tests in those suites passed a separate focused rerun before
the final full run.

The combined source patch is retained as `release-candidate.patch`
in the existing private artifact directory. Its SHA-256 is
`f11bf6ed6107976642578d5150408511ceb1927fa44a3df0ce55f76fb06cc1f9`.
The separate Megabyte site checkout at
`/tmp/rtk-megabyte-preflight.UQAA4sAt/site` has the pinned fork,
the verified patch, the RTK workflow pin candidate, and a successful
frozen outer install. Its production dry-run preflight is in progress.
No fork revision or production deployment was published.
