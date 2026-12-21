## Why

The shell command can confuse lookup failures with absence, pick the first Google account, reuse an unrelated PostHog project and edit local configuration through unescaped substitutions. Each can put production telemetry in the wrong destination.

## What Changes

- Keep the shell command and output keys. Use the existing Node runtime to parse responses, page through lists and bind each destination.
- Fail on ambiguity, HTTP failures and unsafe output. Keep master credentials out of command arguments.
- Exercise success and failure with injected transports and temporary local files.

## Impact

High priority for new projects. Multiple Google accounts require GA4_ACCOUNT_ID or GTM_ACCOUNT_ID. No provider changes are required to test the command.
