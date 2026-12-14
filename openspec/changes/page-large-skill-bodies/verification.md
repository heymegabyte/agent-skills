# Gateway verification

- A local MCP client recovered 142 of 144 installed skill bodies before paging. The GitHub and PostHog responses ended after 60,000 characters. The new integration test failed before the fix because no continuation was provided.
- After paging the same client reconstructed 144 of 144 installed skill bodies, including two GitHub pages and five PostHog pages, and rejected a missing entry. The private installed catalog contains additional skills beyond the repository fixture.
- Passed 40 gateway tests and 23 golden evaluations. The new test covers a surrogate pair across the boundary, a changed document of equal length, malformed input and a short response.
- The benchmark now estimates 400 tokens for the three tool definitions and 864 for the sample turn. These figures describe the repository snapshot.
