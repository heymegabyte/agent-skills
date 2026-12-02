# Registered OpenCode canary evidence

The Ubuntu host has a private fixture under `~/.local/state/emdash-context-audit/paperclip-opencode-canary.2rd1l5uk`. Its checkout is clean and detached at `5bd05ab5915eec97cdeafb0ee82824a3ba6b0684`. It contains one TypeScript symbol and a 320-line diagnostic with a planted final token. Independent ripgrep stdout contains 26,801 bytes with SHA-256 `d85da5f90dd5f8c6e9e6eda503b8922324f7327285ff544b7b0355e34c96e690`. The private fixture receipt records the exact search, graph prefix and expected results.

Codebase Memory 0.12.1 started over stdio with isolated state, indexed the checkout, returned a coverage generation for `symbol.ts`, and resolved the expected full symbol from the prefix. The graph preflight receipt is retained beside the fixture. The task checkpoint should use the current generation and a fresh expiry at dispatch. This preflight exercised no Paperclip registration or inference and did not modify an assigned checkout.
