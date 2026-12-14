## Why

Five checked-in hardened MCP adapters returned a success envelope for provider failures. An agent could report completion after a failed request.

## What Changes

- Apply the existing Resend response guard after decoding JSON in each affected handler.
- Exercise every affected tool with intercepted error, success and no-content responses.
- Check tool membership and response bodies so empty tests and discarded errors cannot pass.

## Impact

This change affects local GitHub, OpenAI, Square, Stripe and Twilio hardened handlers. Tool names, arguments and request shapes stay unchanged. The current generator already checks status through its shared decoder.
