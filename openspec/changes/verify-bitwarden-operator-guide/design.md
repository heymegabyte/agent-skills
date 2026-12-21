## Context

The server always addresses the US public endpoint. Bitwarden documents organization administration and vault item management under separate APIs. The local transport supplies no token exchange or refresh.

## Decisions

- Keep a warning beside the tool inventory and name all five unsupported operations.
- Require a client-enforced allowlist before granting access, because this process can also submit writes.
- Point to the existing recording harness and keep operator instructions free of tokens and vault contents.

## Verification

Compare the generated inventory with the handler declarations and the provider contract. Check the synthetic example, denied arguments, bounded replies and unavailable provider cases offline.
