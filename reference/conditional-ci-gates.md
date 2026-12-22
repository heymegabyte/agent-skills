# Conditional CI gates

Apply the [gate rule](../rules/conditional-ci-gates.md) locally or on an approved independent runner. Use the repository's declared feature set and deployment target. Retain the exact revision, applicability decision, commands, results and evidence for each check.

## Check selection

| Feature evidence | Required verification |
|---|---|
| Email sender or domain configuration | Check SPF, DKIM and DMARC with `node scripts/validate-email-auth.mjs` and scoped inputs. |
| LLM cases or a declared evaluation suite | Run `node tools/evals/runner.mjs --fail-threshold 0.85` where that is the project's threshold. Verify the runner rejects a known failing case. Keep stricter thresholds. Record every skipped case separately. |
| A feature module or `src/**/manifest.ts` | Run `node scripts/validate-manifests.mjs` and check for modules missing manifests. |
| Observability enabled for the target Worker | Run `node scripts/validate-observability.mjs` against that environment. |
| Sentry client configuration | Verify source maps locally. At authorized release, upload to the verified target with the approved CLI and check the receipt. |
| D1 bindings or feature flag migrations | Run the project's Drizzle migration checks and verify expected tables and columns against the approved target. |
| Playwright journeys or a required browser contract | Run `pnpm exec playwright test --config=playwright.config.ts` and reconcile expected specs, counts and reports. |

## Local gate example

Use the project's feature selector to supply `EMAIL_AUTH_REQUIRED`. An omitted or unknown value must stop the check. This npm example assumes the specific validation script checks all three DNS records. A script that merely warns and exits zero on missing inputs needs an explicit readiness check first.

```bash
set -euo pipefail
case "${EMAIL_AUTH_REQUIRED:-unknown}" in
  yes)
    test -f scripts/validate-email-auth.mjs
    : "${DOMAIN:?Expected the approved sender domain}"
    DOMAIN="$DOMAIN" node scripts/validate-email-auth.mjs
    ;;
  no)
    printf '%s\n' 'SKIP email authentication. No sender declared for this target.'
    ;;
  *)
    printf '%s\n' 'BLOCKED email authentication. Applicability unknown.' >&2
    exit 2
    ;;
esac
```

Verify required access through the approved broker before executing provider checks. Preserve a blocked result when access is unavailable. Do not print secret values or turn an incomplete result into a pass.

## Wrangler configuration

Inspect the exact environment resolved from the project's TOML or JSONC, including any overrides. Match the binding, database and deployment target. A text search alone cannot establish production applicability. If the configuration fails to parse or a required binding is missing, block release.

## Verification cases

- A bare template without the optional feature records a justified skip and still runs universal checks.
- A declared feature with no validator or missing inputs blocks release.
- A failing validator keeps its exit status and evidence.
- Adding the first evaluation case activates the suite on the next local check. A required suite with zero executed cases remains incomplete.
