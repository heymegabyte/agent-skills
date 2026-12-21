## Response validation

- Read JSON inside the request deadline. Limit acknowledgements and health to 64 KiB and managed prompts to 1 MiB after decompression.
- Accept the documented health status. Require matching prompt identity and text type when provided, retaining compatibility with text-only responses.
- Validate trace time and usage before sending or queuing. Keep replay and direct delivery on the same contract.
