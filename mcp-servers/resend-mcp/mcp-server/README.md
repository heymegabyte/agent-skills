# resend-mcp

<!-- generated:mcp-catalog -->

The checked-in stdio server advertises the following tools in this order.
The [source](src/index.ts) determines availability. This list does not establish a live provider connection.

## Build and connect

In this directory run `npm ci --ignore-scripts` and `npm run build`.
Configure the client for stdio with `node` and the absolute path to `dist/index.js` as its argument.
Review the provider configuration in [the entry point](src/index.ts) before connecting.

## Provider access

- Check local discovery with `tools/list` after initialization. Listing tools does not verify provider access.
- Inject only this provider’s raw token as `API_KEY` in this server process. The server adds the Bearer prefix. Keep secrets out of arguments and registration files.
- For `https://api.resend.com`, use a [sending-only key](https://resend.com/docs/dashboard/api-keys/introduction) restricted to the intended domain for email delivery. Other operations may require broader permissions.
- Upstream requests reject redirects and omit ambient credentials. If a write returns `FETCH_ERROR`, check its outcome before retrying.

## Legacy client migration

Use the hardened package for new installations. Build and ship the entire `dist/` directory, including `mcp-error-response.js`.
Check `isError` before consuming JSON. HTTP failures expose `HTTP_ERROR` and a numeric status. Stop matching provider messages.
Invalid arguments return `VALIDATION_ERROR`. Transport failures return `FETCH_ERROR`. The 30-second deadline covers body reads.
The JSON limit is 1,048,576 bytes. Malformed bodies return `INVALID_JSON` and oversized bodies return `SIZE_LIMIT_EXCEEDED`.

Pass an array in `body` for `post-emails-batch` and `patch-contacts-contact-id-topics`.
For `patch-emails-email-id`, supply `email_id` and `scheduled_at` as separate arguments.

## Tools (83)

- `get-emails` — Retrieve a list of emails
- `post-emails` — Send an email
- `get-emails-email-id` — Retrieve a single email
- `patch-emails-email-id` — Update a single email
- `post-emails-email-id-cancel` — Cancel the schedule of the e-mail.
- `post-emails-batch` — Trigger up to 100 batch emails at once.
- `get-emails-email-id-attachments` — Retrieve a list of attachments for a sent email
- `get-emails-email-id-attachments-attachment-id` — Retrieve a single attachment for a sent email
- `get-emails-receiving` — Retrieve a list of received emails
- `get-emails-receiving-email-id` — Retrieve a single received email
- `get-emails-receiving-email-id-attachments` — Retrieve a list of attachments for a received email
- `get-emails-receiving-email-id-attachments-attachment-id` — Retrieve a single attachment for a received email
- `get-domains` — Retrieve a list of domains
- `post-domains` — Create a new domain
- `get-domains-domain-id` — Retrieve a single domain
- `patch-domains-domain-id` — Update an existing domain
- `delete-domains-domain-id` — Remove an existing domain
- `post-domains-domain-id-verify` — Verify an existing domain
- `get-api-keys` — Retrieve a list of API keys
- `post-api-keys` — Create a new API key
- `delete-api-keys-api-key-id` — Remove an existing API key
- `get-templates` — Retrieve a list of templates
- `post-templates` — Create a template
- `get-templates-id` — Retrieve a single template
- `patch-templates-id` — Update an existing template
- `delete-templates-id` — Remove an existing template
- `post-templates-id-publish` — Publish a template
- `post-templates-id-duplicate` — Duplicate a template
- `get-audiences` — Retrieve a list of audiences
- `post-audiences` — Create a list of contacts
- `get-audiences-id` — Retrieve a single audience
- `delete-audiences-id` — Remove an existing audience
- `get-contacts` — Retrieve a list of contacts
- `post-contacts` — Create a new contact
- `get-contacts-id` — Retrieve a single contact by ID or email
- `patch-contacts-id` — Update a single contact by ID or email
- `delete-contacts-id` — Remove an existing contact by ID or email
- `get-broadcasts` — Retrieve a list of broadcasts
- `post-broadcasts` — Create a broadcast
- `get-broadcasts-id` — Retrieve a single broadcast
- `patch-broadcasts-id` — Update an existing broadcast
- `delete-broadcasts-id` — Remove an existing broadcast that is in the draft status
- `post-broadcasts-id-send` — Send or schedule a broadcast
- `get-webhooks` — Retrieve a list of webhooks
- `post-webhooks` — Create a new webhook
- `get-webhooks-webhook-id` — Retrieve a single webhook
- `patch-webhooks-webhook-id` — Update an existing webhook
- `delete-webhooks-webhook-id` — Remove an existing webhook
- `get-segments` — Retrieve a list of segments
- `post-segments` — Create a new segment
- `get-segments-id` — Retrieve a single segment
- `delete-segments-id` — Remove an existing segment
- `get-topics` — Retrieve a list of topics
- `post-topics` — Create a new topic
- `get-topics-id` — Retrieve a single topic
- `patch-topics-id` — Update an existing topic
- `delete-topics-id` — Remove an existing topic
- `get-contact-properties` — Retrieve a list of contact properties
- `post-contact-properties` — Create a new contact property
- `get-contact-properties-id` — Retrieve a single contact property
- `patch-contact-properties-id` — Update an existing contact property
- `delete-contact-properties-id` — Remove an existing contact property
- `get-contacts-contact-id-segments` — Retrieve a list of segments for a contact
- `post-contacts-contact-id-segments-segment-id` — Add a contact to a segment
- `delete-contacts-contact-id-segments-segment-id` — Remove a contact from a segment
- `get-contacts-contact-id-topics` — Retrieve topics for a contact
- `patch-contacts-contact-id-topics` — Update topics for a contact
- `get-logs` — Retrieve a list of logs
- `get-logs-log-id` — Retrieve a single log
- `get-automations` — Retrieve a list of automations
- `post-automations` — Create an automation
- `get-automations-automation-id` — Retrieve a single automation
- `patch-automations-automation-id` — Update an automation
- `delete-automations-automation-id` — Delete an automation
- `post-automations-automation-id-stop` — Stop an automation
- `get-automations-automation-id-runs` — Retrieve a list of automation runs
- `get-automations-automation-id-runs-run-id` — Retrieve a single automation run
- `get-events` — Retrieve a list of events
- `post-events` — Create an event
- `post-events-send` — Send an event
- `get-events-identifier` — Retrieve a single event
- `patch-events-identifier` — Update an event
- `delete-events-identifier` — Delete an event

## Local verification

From the repository root run `node bin/validate-mcp-tools.mjs --server=resend-mcp` after installing the root development dependencies.
Run `npm run check:mcp-catalog` to verify all inventories. Regenerate this page with `npm run generate:mcp-catalog`.
