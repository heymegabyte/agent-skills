On Ubuntu x86_64, a credential-free curl probe used a loopback CONNECT listener in a Bubblewrap namespace created with `--unshare-all`. The namespace had the private relay socket and system CA certificates. With TLS verification enabled, the DeepSeek Anthropic-compatible endpoint returned HTTP 401. ChatGPT, LiteLLM, and DeepSeek on port 444 each returned CONNECT HTTP 403. The host relay counted one successful connection, three denials, and zero upstream failures. The temporary relay and its directory were removed after the probe.

The adapter regression also exercises cross-provider routing in both directions, an unrelated hostname, an alternate port, a trailing-dot alias, and rejection of an unknown selector. The scheduled worker still needs provider admission, a dedicated credential, profile staging, and an authenticated canary.

[DeepSeek Anthropic API documentation](https://api-docs.deepseek.com/guides/anthropic_api/)
