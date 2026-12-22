## Decisions

- Preserve the uncertain-write contract and existing skill routing metadata. Use [idempotent recovery](https://docs.stripe.com/api/idempotent_requests) when the original result is unknown.
- Distinguish the [rolling budget](https://sre.google/workbook/error-budget-policy/) from short-window alerts and require evidence before reopening delivery.
- Align log semantics with [OpenTelemetry](https://opentelemetry.io/docs/specs/otel/logs/data-model/). Require synthetic checks for transport and privacy.
- Treat version, schema and business effects as separate recovery problems. Require a recovery plan before promotion.

## Verification

Compare trigger metadata against the previous tree. Verify internal references and parse Markdown. Check sample calculations, dangerous recovery advice and alarm options against primary sources. Use offline checks only.
