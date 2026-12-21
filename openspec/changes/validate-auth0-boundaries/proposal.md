## Why

The guide labels Worker KV as the provider vault and forwards refresh credentials.
The machine client constructs an endpoint from unparsed domain text. The public client
accepts incomplete issuer names and shows an unbound callback. These are high-priority
mistakes in reusable examples.

## What Changes

- Separate machine credentials, user delegation and action approval in the guide.
- Validate a configured Auth0 tenant or custom DNS hostname consistently before any request.
- Keep API audience selection explicit for the machine preset. Bind PKCE examples to a
  single-use login transaction and validate inputs before transport.

## Impact

Both clients import a shared template helper. Keep existing public method signatures,
supported custom domains and machine-client trailing slash handling. Test with local
transports, fresh PKCE pairs, embedded suites, package inventory and catalog checks.

The npm allowlist omits both templates. Include them with the common OAuth client and
tenant parser. Require all four files in the archive check and import the unpacked clients.
