# twilio-hardened-mcp

Hardened Twilio Messaging MCP server — forged from the Twilio Messaging v1 OpenAPI spec
(`twilio_messaging_v1.json`) with `--harden`. All 58 tools retained (no pruning applied).

Use one Twilio server at a time. Both variants enforce response limits and deadlines. This variant also checks the serialized input budget and uses strict input schemas.

## Local call budget

- Set `MCP_STDIO_CALLS_PER_MINUTE` to an integer from 1 to 60000 before launch. Omit it to disable the limit. Invalid values stop startup.
- All tools share one rolling minute per process. Invalid attempts count. Listing tools and rejected excess calls consume no slots.
- Check `isError` for `LOCAL_RATE_LIMITED` and wait at least `retryAfterMs` before retrying. The server never replays a blocked call.
- Restarting resets the window. Coordinate account quotas across processes and follow upstream throttling separately.

## Handler checks and optional integrations

Audit logging requires a database binding, migration and explicit handler wrapper.

| Surface | Implementation |
|---|---|
| Resource limits | 65,536 UTF-8 bytes of serialized arguments and 1,048,576 response bytes. Both use `SIZE_LIMIT_EXCEEDED`. |
| Request timeout | 30 seconds via `AbortSignal.timeout` through response reads. Transport failures return `FETCH_ERROR`. |
| Tool errors | Check `isError`. Match `HTTP_ERROR` and numeric status instead of provider messages. |
| JSON | Empty 204 and 205 results produce `{}`. Malformed responses return `INVALID_JSON`. Invalid inputs return `VALIDATION_ERROR`. |
| Strict Zod schemas | `.strict()` on all 58 input schemas — unknown keys rejected |
| Local rate limit | Optional rolling minute across all tools in this process |
| Audit-log scaffold | `src/audit-log.ts` provides best-effort writes after integration with `AUDIT_DB` |
| PII scrubber | `src/scrub-pii.ts` masks known argument fields before fingerprinting. Never log raw requests or results. |
| DB migration | `migrations/0001_mcp_tool_calls.sql` — audit table DDL |

## Tools (58 — no pruning applied)

### Alpha Senders

- `ListAlphaSender` — List alpha senders for a messaging service
- `CreateAlphaSender` — Add an alpha sender to a messaging service
- `FetchAlphaSender` — Fetch a specific alpha sender
- `DeleteAlphaSender` — Remove an alpha sender from a messaging service

### Brand Registrations (A2P 10DLC)

- `FetchBrandRegistrations` — Fetch a brand registration
- `UpdateBrandRegistrations` — Update a brand registration
- `ListBrandRegistrations` — List brand registrations
- `CreateBrandRegistrations` — Create a brand registration
- `CreateBrandRegistrationOtp` — Generate OTP for brand registration

### Brand Vetting

- `ListBrandVetting` — List brand vetting records
- `CreateBrandVetting` — Create brand vetting
- `FetchBrandVetting` — Fetch a brand vetting record

### Channel Senders

- `ListChannelSender` — List channel senders for a messaging service
- `CreateChannelSender` — Add a channel sender
- `FetchChannelSender` — Fetch a channel sender
- `DeleteChannelSender` — Remove a channel sender

### Deactivations

- `FetchDeactivation` — Fetch deactivation data by date

### Destination Alpha Senders

- `ListDestinationAlphaSender` — List destination alpha senders
- `CreateDestinationAlphaSender` — Add a destination alpha sender
- `FetchDestinationAlphaSender` — Fetch a destination alpha sender
- `DeleteDestinationAlphaSender` — Remove a destination alpha sender

### Domain Certificates & Config (Link Shortening)

- `FetchDomainCertV4` — Fetch domain certificate (v4)
- `UpdateDomainCertV4` — Update domain certificate (v4)
- `DeleteDomainCertV4` — Delete domain certificate (v4)
- `FetchDomainConfig` — Fetch link shortening domain config
- `UpdateDomainConfig` — Update link shortening domain config
- `FetchDomainConfigMessagingService` — Fetch domain config for a messaging service
- `FetchDomainDnsValidation` — Fetch DNS validation record for a domain

### External Campaigns (A2P 10DLC)

- `CreateExternalCampaign` — Create an externally registered campaign

### Link Shortening

- `CreateLinkshorteningMessagingService` — Associate link shortening domain with a service
- `DeleteLinkshorteningMessagingService` — Disassociate link shortening domain
- `FetchLinkshorteningMessagingServiceDomainAssociation` — Fetch link shortening association

### Phone Numbers

- `ListPhoneNumber` — List phone numbers in a messaging service
- `CreatePhoneNumber` — Add a phone number to a messaging service
- `FetchPhoneNumber` — Fetch a specific phone number
- `DeletePhoneNumber` — Remove a phone number from a messaging service

### Request Managed Cert

- `UpdateRequestManagedCert` — Update a request-managed TLS certificate

### Messaging Services

- `ListService` — List all messaging services
- `CreateService` — Create a messaging service
- `FetchService` — Fetch a messaging service
- `UpdateService` — Update a messaging service
- `DeleteService` — Delete a messaging service

### Short Codes

- `ListShortCode` — List short codes in a messaging service
- `CreateShortCode` — Add a short code to a messaging service
- `FetchShortCode` — Fetch a short code
- `DeleteShortCode` — Remove a short code

### Toll-Free Verification

- `FetchTollfreeVerification` — Fetch a toll-free verification
- `UpdateTollfreeVerification` — Update a toll-free verification
- `DeleteTollfreeVerification` — Delete a toll-free verification
- `ListTollfreeVerification` — List toll-free verifications
- `CreateTollfreeVerification` — Submit a toll-free verification

### US App-to-Person (A2P 10DLC Campaigns)

- `ListUsAppToPerson` — List US A2P campaigns for a messaging service
- `CreateUsAppToPerson` — Create a US A2P campaign
- `FetchUsAppToPerson` — Fetch a US A2P campaign
- `UpdateUsAppToPerson` — Update a US A2P campaign
- `DeleteUsAppToPerson` — Delete a US A2P campaign
- `FetchUsAppToPersonUsecase` — Fetch available use cases for US A2P

### Usecases

- `FetchUsecase` — Fetch available messaging service use cases

## Setup

```bash
cd mcp-servers/twilio-hardened-mcp/mcp-server
npm install --ignore-scripts
npm run build
```

Configure a stdio launch with `node` and the absolute path to the built entry. Use the parent process or a secret manager to supply credentials.

```json
{
  "mcpServers": {
    "twilio-hardened-mcp": {
      "command": "node",
      "args": ["/absolute/path/to/mcp-servers/twilio-hardened-mcp/mcp-server/dist/index.js"]
    }
  }
}
```

## Authentication

- Prefer [restricted keys](https://www.twilio.com/docs/iam/api-keys/restricted-api-keys) with the permissions your tools need.
- Pass `TWILIO_API_KEY_SID` and `TWILIO_API_KEY_SECRET` together for [HTTP Basic](https://www.twilio.com/docs/usage/requests-to-twilio).
- For [OAuth](https://www.twilio.com/docs/iam/oauth-apps/overview), omit both key variables and pass a current `TWILIO_ACCESS_TOKEN`.
- Legacy `API_KEY` accepts a bearer access token only. Never set it to an API key SID, API key secret or account Auth Token.
- A complete pair takes priority. An invalid or partial pair stops dispatch even if an OAuth token is available.
- Rotate the pair together and restart the stdio child. Keep the old key until you verify the replacement, then revoke it.

## Maintenance

- Run `npm run check:mcp-catalog` from the repository root to check both variants offline. Synthetic responses do not establish live account permissions.
- Compare a fresh build against the [Messaging specification](https://github.com/twilio/twilio-oai/blob/main/spec/json/twilio_messaging_v1.json) before replacing the snapshot.
- Retain the legacy package for compatibility. Replace its client registration when switching to the hardened package and check discovery before a read-only smoke test.

The original 2026-06-18 snapshot includes 33 paths and 58 operations. The checked-in sources include subsequent local fixes.
