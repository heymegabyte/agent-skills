## Why

Claude Code interprets a server without a transport as a local process. The repository specifies a Cloudflare URL without a transport. The TypeScript server definition also sits outside automatic discovery and lacks the required language map.

## What Changes

- Set the existing Cloudflare endpoint to HTTP without adding credentials or changing approval settings.
- Declare the packaged TypeScript server definition and map TypeScript and TSX documents to their language identifiers.
- Extend the local release profile and contract tests to guard the configuration.

## Impact

TypeScript assistance requires the vtsls executable on the client PATH. The project configuration no longer asks npx to resolve an unqualified package at startup. Client authentication and tool approval remain separate.
