# Ubuntu Agent Fleet Bootstrap (Codex)

## Identify the target

- Confirm the intended Proxmox guest and user against the [machine profile](../machines/ubuntu-proxmox-primary.md). Treat past login and version observations as inventory.
- On an enrolled host, compare the profile path and machine ID in `~/.config/agent-fleet/machine.json`. Give each new host a distinct identity.
- For a status check, inspect the existing installation and use the [operator checks](../control-plane/FLEET.md#operator-commands). Keep raw session and health output private.

## Review before running setup

- Check Linux, curl, Git, Python 3 and jq. The [installer](linux.sh) requires Node 24 or newer and provisions Node via Volta if absent.
- Inspect the shared checkout and Claw Router origin, branch, local changes and unpublished commits. Preserve pending work before sync.
- Review [host configuration](../control-plane/configure-host.py) and [final setup](../control-plane/finish-setup.py) before running `bash bootstrap/linux.sh` from the authorized checkout.
- Setup can install software, initiate interactive logins, configure Git globally, commit a new machine profile and enable user linger.
- Final setup can create the private control repository, push both repositories, set the default branch, enable services and restart the gateway. Confirm authority for every affected target.
- The script fetches shared main and runs code from that checkout. Inspect the incoming revision and any third-party installers before granting setup access.

## Verify the result

- Check service status and sync freshness. Reconcile partial effects and unresolved projects before retrying. Preserve existing credential stores and independent subscription profiles.
- Use the [fleet policy](../control-plane/FLEET.md) and [roster](../control-plane/fleet.json) to check dispatch eligibility and operator pause state.
- Runner registration requires a separate explicit action. Keep GitHub Actions disabled by default and reserve manual dispatch for authorized one-off commands.
- The local skills sync timer performs maintenance. It grants no permission to schedule project work or deploy the control website.
