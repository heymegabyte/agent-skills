## Decisions

Retain the existing packaged file and reference it from the manifest. Claude Code discovers a root .lsp.json automatically. Nested definitions need an explicit path. Restrict the release profile to the shipped path so package closure and runtime lookup agree.

Launch vtsls directly over standard input and output. Install the executable from @vtsls/language-server on clients that use this integration. Preserve the existing TypeScript and TSX scope. Do not auto-install a package during plugin loading.

## Verification

Validate the marketplace and the plugin separately. Exercise the language server with an isolated workspace, initialization, a document request and shutdown. Check the Cloudflare entry against the documented transport and endpoint offline. A valid descriptor does not establish a live authenticated connection.
