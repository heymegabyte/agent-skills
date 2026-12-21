# twilio-mcp

<!-- generated:mcp-catalog -->

The checked-in stdio server advertises the following tools in this order.
The [source](src/index.ts) determines availability. This list does not establish a live provider connection.

## Build and connect

In this directory run `npm install --ignore-scripts` and `npm run build`.
Configure the client for stdio with `node` and the absolute path to `dist/index.js` as its argument.
Review the provider configuration in [the entry point](src/index.ts) before connecting.

## Legacy client migration

Use the hardened package for new installations. Build and ship the entire `dist/` directory, including `mcp-error-response.js`.
Check `isError` before consuming JSON. HTTP failures expose `HTTP_ERROR` and a numeric status. Stop matching provider messages.
Invalid arguments return `VALIDATION_ERROR`. Transport failures return `FETCH_ERROR`. The 30-second deadline covers body reads.
The JSON limit is 1,048,576 bytes. Malformed bodies return `INVALID_JSON` and oversized bodies return `SIZE_LIMIT_EXCEEDED`.

## Twilio authentication

Supply `TWILIO_API_KEY_SID` and `TWILIO_API_KEY_SECRET` together via the parent process for [HTTP Basic](https://www.twilio.com/docs/usage/requests-to-twilio).
For [OAuth](https://www.twilio.com/docs/iam/oauth-apps/overview), omit both key variables and supply `TWILIO_ACCESS_TOKEN`. Legacy `API_KEY` accepts a bearer access token only.
A partial pair fails before fetch. Keep secrets out of registration files and replace both values together when rotating keys.

## Tools (58)

- `ListAlphaSender` — List alpha sender
- `CreateAlphaSender` — Create alpha sender
- `FetchAlphaSender` — Retrieve alpha sender
- `DeleteAlphaSender` — Delete alpha sender
- `CreateBrandRegistrationOtp` — Create brand registration otp
- `FetchBrandRegistrations` — Retrieve brand registrations
- `UpdateBrandRegistrations` — Update brand registrations
- `ListBrandRegistrations` — List brand registrations
- `CreateBrandRegistrations` — Create brand registrations
- `ListBrandVetting` — List brand vetting
- `CreateBrandVetting` — Create brand vetting
- `FetchBrandVetting` — Retrieve brand vetting
- `ListChannelSender` — List channel sender
- `CreateChannelSender` — Create channel sender
- `FetchChannelSender` — Retrieve channel sender
- `DeleteChannelSender` — Delete channel sender
- `FetchDeactivation` — Fetch a list of all United States numbers that have been deactivated on a specific date.
- `ListDestinationAlphaSender` — List destination alpha sender
- `CreateDestinationAlphaSender` — Create destination alpha sender
- `FetchDestinationAlphaSender` — Retrieve destination alpha sender
- `DeleteDestinationAlphaSender` — Delete destination alpha sender
- `FetchDomainCertV4` — Retrieve domain cert v4
- `UpdateDomainCertV4` — Update domain cert v4
- `DeleteDomainCertV4` — Delete domain cert v4
- `FetchDomainConfig` — Retrieve domain config
- `UpdateDomainConfig` — Update domain config
- `FetchDomainConfigMessagingService` — Retrieve domain config messaging service
- `FetchDomainDnsValidation` — Retrieve domain dns validation
- `CreateExternalCampaign` — Create external campaign
- `CreateLinkshorteningMessagingService` — Create linkshortening messaging service
- `DeleteLinkshorteningMessagingService` — Delete linkshortening messaging service
- `FetchLinkshorteningMessagingServiceDomainAssociation` — Retrieve linkshortening messaging service domain association
- `ListPhoneNumber` — List phone number
- `CreatePhoneNumber` — Create phone number
- `FetchPhoneNumber` — Retrieve phone number
- `DeletePhoneNumber` — Delete phone number
- `UpdateRequestManagedCert` — Update request managed cert
- `ListService` — List service
- `CreateService` — Create service
- `FetchService` — Retrieve service
- `UpdateService` — Update service
- `DeleteService` — Delete service
- `ListShortCode` — List short code
- `CreateShortCode` — Create short code
- `FetchShortCode` — Retrieve short code
- `DeleteShortCode` — Delete short code
- `FetchTollfreeVerification` — Retrieve a tollfree verification
- `UpdateTollfreeVerification` — Edit a tollfree verification
- `DeleteTollfreeVerification` — Delete a tollfree verification
- `ListTollfreeVerification` — List tollfree verifications
- `CreateTollfreeVerification` — Create a tollfree verification
- `ListUsAppToPerson` — List us app to person
- `CreateUsAppToPerson` — Create us app to person
- `FetchUsAppToPerson` — Retrieve us app to person
- `UpdateUsAppToPerson` — Update us app to person
- `DeleteUsAppToPerson` — Delete us app to person
- `FetchUsAppToPersonUsecase` — Retrieve us app to person usecase
- `FetchUsecase` — Retrieve usecase

## Local verification

From the repository root run `node bin/validate-mcp-tools.mjs --server=twilio-mcp` after installing the root development dependencies.
Run `npm run check:mcp-catalog` to verify all inventories. Regenerate this page with `npm run generate:mcp-catalog`.
