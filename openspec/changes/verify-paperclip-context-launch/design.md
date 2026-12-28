## Decisions

- Keep the existing argument order and the Context Mode 2.2.4 digest. Use the host tools available on macOS and Linux.
- Compare the complete directory mode. On macOS the low permission field alone loses special bits.
- Validate the state root before creating a single child. Check the child again on reuse and after concurrent creation.
- Skip user shell startup files and remove Node preload options and extra lookup paths before starting the pinned server.
- Keep verification off the server protocol stream. Preserve the server exit status through exec.

## Trust boundary

- The adapter supplies the run ID and trusted Node executable. The installation and its parent paths must remain protected.
- Digest verification checks the entry file at launch. It cannot secure a writable installation against concurrent replacement.
- This change does not promote profiles, enable tools or grant graph access.

## Verification

- Use disposable roots and a fixture digest only in a temporary test copy. Check the production pin independently.
- Exercise success, reuse, separate runs, malformed input, redirected paths and permission failures with a minimal system PATH.
