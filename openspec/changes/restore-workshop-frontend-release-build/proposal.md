# Restore the Workshop frontend release build

## Problem and evidence

Megabyte's verified outer build succeeds, and the production preflight passes its test stage after using the error-reporting package's own test command. The production build calls the separate Workshop frontend build inside the pinned cloudflare-os fork. Fork revision `c3973908df0a7e6f0533497fcfa61f885e47f67a` is both the deployed configuration's source pin in the candidate and the current `megabyte-os` branch tip. The isolated build failed at TypeScript with 169 diagnostics before Wrangler dry-run. Missing symbols include `AdminSettingsView`, `InputCapsule`, and `Eye`. The build also reports mismatches between frontend auth and gateway fixtures and their shared contract types.

## Outcome and ownership

The cloudflare-os frontend owner groups the diagnostics by broken frontend composition and by changed shared API, repairs the authoritative packages, and verifies the exact fork revision. A separate owner updates the Megabyte gitlink and performs the outer release once the fork is buildable. Priority is high because the preflight currently blocks any reproducible live router deployment from this candidate.

## Acceptance

- The fork's frozen workspace install and normal Workshop frontend production build complete with zero TypeScript errors.
- The affected admin, auth, chat, and gateway tests and type contracts pass without weakening the checks.
- Megabyte's intended production configuration passes all Worker dry-runs using a verified fork pin.
