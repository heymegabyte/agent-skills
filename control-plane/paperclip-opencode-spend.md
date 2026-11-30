# Paperclip run attribution for OpenCode

Use OpenCode's native plugin loader for Paperclip-managed LiteLLM profiles. In the managed profile, append the pinned release's `file://` URL for `control-plane/paperclip-opencode-spend.mjs` to the existing `plugin` array. Preserve the other plugin entries. Validate the release on the installed OpenCode version before distributing the profile. OpenCode 1.18.35 passed a native Paperclip canary.

The hook uses the native `PAPERCLIP_RUN_ID` provided by the adapter. It has no effect outside Paperclip or on requests to other provider IDs. For LiteLLM, metadata is merged in provider, model, earlier request-hook, and Paperclip run-ID order. Treat the gateway metadata as an observability correlation and enforce authorization independently. Do not include credentials or restricted customer content in spend metadata.

Use the canonical lowercase `x-litellm-spend-logs-metadata` key in provider and model options for the managed profile. Case-insensitive duplicate SDK headers may have different behavior across runtime versions. Keep a copy of the prior profile and remove the plugin entry to roll back at a task boundary.

After installation, run a disposable task through the native Paperclip adapter. Verify the expected marker, zero exit, and exact UUID in LiteLLM spend logs. When testing existing provider or model metadata, verify that both survive in the raw spend row. Treat missing records as pending until the gateway flushes its spend logs. Check every matching row before aggregating cost.
