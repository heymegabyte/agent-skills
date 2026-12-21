## Why

Registration changes organization policy before checking host compatibility, trusts partial
installations and can expose tokens in arguments or diagnostics. Runner hooks that cannot
be inspected silently pass. An active service alone cannot prove the selected group sees it.

## What Changes

- Separate local planning from explicit runner registration and keep bootstrap independent of Actions.
- Check the machine, selected projects, release archive and existing workers before changing access.
- Verify selected repositories and online runner identities through paginated GitHub reads.
- Pass registration credentials only through the runner input environment and suppress child output.
- Reject uninspectable hook references and preserve unrelated environment bytes during repair.

## Impact

High priority for privileged Linux runners. Dependencies include GitHub CLI, Python tar data
filters and user systemd. Exercise temporary stores and mocked services only. No registration,
group edit, deployment or workflow dispatch is part of this verification.
