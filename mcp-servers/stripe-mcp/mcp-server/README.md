# stripe-mcp

<!-- generated:mcp-catalog -->

The checked-in stdio server advertises the following tools in this order.
The [source](src/index.ts) determines availability. This list does not establish a live provider connection.

The names match the [local pruning policy](../.mcp-prune-rules.json).

The source retains 550 disabled branches for reversible pruning. They are excluded below.

## Build and connect

In this directory run `npm install --ignore-scripts` and `npm run build`.
Configure the client for stdio with `node` and the absolute path to `dist/index.js` as its argument.
Review the provider configuration in [the entry point](src/index.ts) before connecting.

## Provider access

- Check local discovery with `tools/list` after initialization. Listing tools does not verify provider access.
- Inject only this provider’s raw token as `API_KEY` in this server process. The server adds the Bearer prefix. Keep secrets out of arguments and registration files.
- For `https://api.stripe.com`, start with a [restricted test key](https://docs.stripe.com/keys). Verify the account and mode before any write.
- Upstream requests reject redirects and omit ambient credentials. If a write returns `FETCH_ERROR`, check its outcome before retrying.

## Legacy client migration

Use the hardened package for new installations. Build and ship the entire `dist/` directory, including `mcp-error-response.js`.
Check `isError` before consuming JSON. HTTP failures expose `HTTP_ERROR` and a numeric status. Stop matching provider messages.
Invalid arguments return `VALIDATION_ERROR`. Transport failures return `FETCH_ERROR`. The 30-second deadline covers body reads.
The JSON limit is 1,048,576 bytes. Malformed bodies return `INVALID_JSON` and oversized bodies return `SIZE_LIMIT_EXCEEDED`.

## Tools (37)

- `PostAccounts` — With Connect, you can create Stripe accounts for your users. To do this, you’ll first need to register your platform. If you’ve already collected information for your connected accounts, you can prefill that informati…
- `GetAccountsAccount` — Retrieve account
- `PostAccountsAccount` — Update an account
- `GetBalance` — Retrieve balance
- `GetCharges` — List all charges
- `GetChargesCharge` — Retrieve a charge
- `GetCustomers` — List all customers
- `PostCustomers` — Create a customer
- `GetCustomersCustomer` — Retrieve a customer
- `PostCustomersCustomer` — Update a customer
- `DeleteCustomersCustomer` — Delete a customer
- `GetDisputes` — List all disputes
- `GetDisputesDispute` — Retrieve a dispute
- `PostDisputesDispute` — Update a dispute
- `GetInvoices` — List all invoices
- `PostInvoices` — Create an invoice
- `GetInvoicesInvoice` — Retrieve an invoice
- `PostInvoicesInvoicePay` — Pay an invoice
- `PostInvoicesInvoiceSend` — Send an invoice for manual payment
- `PostInvoicesInvoiceVoid` — Void an invoice
- `GetPaymentIntents` — List all PaymentIntents
- `PostPaymentIntents` — Create a PaymentIntent
- `GetPaymentIntentsIntent` — Retrieve a PaymentIntent
- `PostPaymentIntentsIntentCancel` — Cancel a PaymentIntent
- `PostPaymentIntentsIntentConfirm` — Confirm a PaymentIntent
- `GetPayouts` — List all payouts
- `PostPayouts` — Create a payout
- `GetRefunds` — List all refunds
- `PostRefunds` — Create customer balance refund
- `GetRefundsRefund` — Retrieve a refund
- `GetSubscriptions` — List subscriptions
- `PostSubscriptions` — Create a subscription
- `PostSubscriptionsSubscriptionExposedId` — Update a subscription
- `DeleteSubscriptionsSubscriptionExposedId` — Cancel a subscription
- `GetWebhookEndpoints` — List all webhook endpoints
- `PostWebhookEndpoints` — Create a webhook endpoint
- `GetWebhookEndpointsWebhookEndpoint` — Retrieve a webhook endpoint

## Local verification

From the repository root run `node bin/validate-mcp-tools.mjs --server=stripe-mcp` after installing the root development dependencies.
Run `npm run check:mcp-catalog` to verify all inventories. Regenerate this page with `npm run generate:mcp-catalog`.
