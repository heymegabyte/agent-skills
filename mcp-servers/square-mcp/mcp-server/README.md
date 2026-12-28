# square-mcp

<!-- generated:mcp-catalog -->

The checked-in stdio server advertises the following tools in this order.
The [source](src/index.ts) determines availability. This list does not establish a live provider connection.

The names match the [local pruning policy](../.mcp-prune-rules.json).

## Build and connect

In this directory run `npm install --ignore-scripts` and `npm run build`.
Configure the client for stdio with `node` and the absolute path to `dist/index.js` as its argument.
Review the provider configuration in [the entry point](src/index.ts) before connecting.

## Provider access

- Check local discovery with `tools/list` after initialization. Listing tools does not verify provider access.
- Inject only this provider’s raw token as `API_KEY` in this server process. The server adds the Bearer prefix. Keep secrets out of arguments and registration files.
- This server targets production at `https://connect.squareup.com`. Use an authorized [production access token](https://developer.squareup.com/docs/build-basics/access-tokens). A Sandbox token cannot switch the destination.
- Upstream requests reject redirects and omit ambient credentials. If a write returns `FETCH_ERROR`, check its outcome before retrying.

## Legacy client migration

Use the hardened package for new installations. Build and ship the entire `dist/` directory, including `mcp-error-response.js`.
Check `isError` before consuming JSON. HTTP failures expose `HTTP_ERROR` and a numeric status. Stop matching provider messages.
Invalid arguments return `VALIDATION_ERROR`. Transport failures return `FETCH_ERROR`. The 30-second deadline covers body reads.
The JSON limit is 1,048,576 bytes. Malformed bodies return `INVALID_JSON` and oversized bodies return `SIZE_LIMIT_EXCEEDED`.

## Tools (50)

- `ListBookings` — ListBookings
- `CreateBooking` — CreateBooking
- `SearchAvailability` — SearchAvailability
- `RetrieveBooking` — RetrieveBooking
- `UpdateBooking` — UpdateBooking
- `CancelBooking` — CancelBooking
- `BatchRetrieveCatalogObjects` — BatchRetrieveCatalogObjects
- `ListCatalog` — ListCatalog
- `UpsertCatalogObject` — UpsertCatalogObject
- `RetrieveCatalogObject` — RetrieveCatalogObject
- `DeleteCatalogObject` — DeleteCatalogObject
- `SearchCatalogObjects` — SearchCatalogObjects
- `SearchCatalogItems` — SearchCatalogItems
- `ListCustomers` — ListCustomers
- `CreateCustomer` — CreateCustomer
- `BulkCreateCustomers` — BulkCreateCustomers
- `BulkUpdateCustomers` — BulkUpdateCustomers
- `SearchCustomers` — SearchCustomers
- `RetrieveCustomer` — RetrieveCustomer
- `UpdateCustomer` — UpdateCustomer
- `DeleteCustomer` — DeleteCustomer
- `BatchChangeInventory` — BatchChangeInventory
- `BatchRetrieveInventoryCounts` — BatchRetrieveInventoryCounts
- `RetrieveInventoryCount` — RetrieveInventoryCount
- `ListLocations` — ListLocations
- `RetrieveLocation` — RetrieveLocation
- `CreateLoyaltyAccount` — CreateLoyaltyAccount
- `SearchLoyaltyAccounts` — SearchLoyaltyAccounts
- `RetrieveLoyaltyAccount` — RetrieveLoyaltyAccount
- `AccumulateLoyaltyPoints` — AccumulateLoyaltyPoints
- `ListLoyaltyPrograms` — ListLoyaltyPrograms
- `RetrieveLoyaltyProgram` — RetrieveLoyaltyProgram
- `CreateLoyaltyReward` — CreateLoyaltyReward
- `RedeemLoyaltyReward` — RedeemLoyaltyReward
- `CreateOrder` — CreateOrder
- `BatchRetrieveOrders` — BatchRetrieveOrders
- `CalculateOrder` — CalculateOrder
- `SearchOrders` — SearchOrders
- `RetrieveOrder` — RetrieveOrder
- `UpdateOrder` — UpdateOrder
- `ListPayments` — ListPayments
- `CreatePayment` — CreatePayment
- `GetPayment` — GetPayment
- `RefundPayment` — RefundPayment
- `ListWebhookSubscriptions` — ListWebhookSubscriptions
- `CreateWebhookSubscription` — CreateWebhookSubscription
- `RetrieveWebhookSubscription` — RetrieveWebhookSubscription
- `UpdateWebhookSubscription` — UpdateWebhookSubscription
- `DeleteWebhookSubscription` — DeleteWebhookSubscription
- `TestWebhookSubscription` — TestWebhookSubscription

## Local verification

From the repository root run `node bin/validate-mcp-tools.mjs --server=square-mcp` after installing the root development dependencies.
Run `npm run check:mcp-catalog` to verify all inventories. Regenerate this page with `npm run generate:mcp-catalog`.
