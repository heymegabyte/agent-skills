# Model documentation decisions

- Preserve [OpenAPI descriptions](https://spec.openapis.org/oas/v3.1.1.html) and render explicit
  retirement notices as [JSDoc deprecations](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html).
  Neutralize prose that accidentally introduces additional block tags.
- Resolve Stripe API links to [resource documentation](https://docs.stripe.com/api/payment_intents/object)
  including [scheduled queries](https://docs.stripe.com/api/sigma/scheduled_queries),
  [financial accounts](https://docs.stripe.com/api/treasury/financial_accounts) and [files](https://docs.stripe.com/api/files/create).
  Check [Sources](https://docs.stripe.com/api/sources) and [FX Quotes](https://docs.stripe.com/payments/currencies/localize-prices/fx-quotes-api).
- Use OpenAI [API guidance](https://developers.openai.com/api/docs/guides/structured-outputs) and
  [Assistants migration](https://developers.openai.com/api/docs/assistants/migration) for old relative links.
  Keep Evals replacement symbols scoped to this snapshot and direct readers to [migration guidance](https://developers.openai.com/api/docs/guides/evals).
- Preserve explicit versioned notices in Square's pinned input. Check [timecard guidance](https://developer.squareup.com/docs/labor-api/what-it-does).
- Test all generated comments for unsupported destinations and link targets. External references
  provide context only. No service availability or current API compatibility is inferred.
