## Checkout identity

- Verify the real checkout root and read the committed policy blob without replacement objects or inherited repository selectors.
- Compare the UTF-8 source exactly. The optional prior policy remains an explicit input for upgrades.

## Local installation

- Require regular inputs and reject linked or aliased writes. Preserve existing access modes on a same-directory replacement.
- Assume stable parent directories and one writer. Atomic rename protects readers from incomplete content.
- Use a disposable Git repository for CLI regressions. Verify rendering, failed writes and successful round trips by reading files back.
