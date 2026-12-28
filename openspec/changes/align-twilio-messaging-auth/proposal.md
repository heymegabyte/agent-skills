## Why

The Twilio Messaging snapshots and their generator only send Bearer credentials. The setup guide treats a raw Twilio API key as a bearer token. Twilio documents API key SID and secret pairs as HTTP Basic credentials.

## What changes

- Support paired credentials in both stdio snapshots, generated Twilio Messaging clients and the HTTP scaffold.
- Keep the existing bearer path for OAuth access tokens. Reject incomplete pairs before sending a request.
- Use synthetic credentials and intercepted requests. Preserve form encoding, all 58 routes and unrelated provider behavior.
