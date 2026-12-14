# Reproduce a versioned client

- Pin [Square source](https://github.com/square/connect-api-specification/blob/164cc7466509d231e60cb335934c812e57dea4ec/api.json) by Git revision and SHA-256.
- Follow [version negotiation](https://developer.squareup.com/docs/build-basics/versioning-overview) using the date in the declared Square header. Verify the header on all mocked calls.
- Apply [OpenAPI request and schema rules](https://spec.openapis.org/oas/v3.0.4.html) and [strict null checking](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html).
  The generator conservatively accepts explicit nullable hints on Square reference siblings as well.
- Restore required query fields such as [invoice location](https://developer.squareup.com/reference/square/invoices-api/list-invoices).
- Render entity references as [TypeScript documentation links](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html).
  Resolve operation labels against actual operation IDs. Render webhook event names as code.
- Check the [loyalty response](https://developer.squareup.com/reference/square/loyalty-api/adjust-loyalty-points),
  [scheduled shift search](https://developer.squareup.com/reference/square/labor-api/search-scheduled-shifts) and
  [fulfillment model](https://developer.squareup.com/reference/square/objects/Fulfillment) for misleading upstream labels.
- Keep unresolved AppFeeAllocation and CurrencyExchange as unknown. Consumers must narrow them before use.
- Run the pinned replay against both generated files and check signatures independently of the emitter.
  The normal test suite stays offline and verifies generated clients without fetching vendor documents.
