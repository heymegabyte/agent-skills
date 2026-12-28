---
priority: 2
pack: "infra"
triggers: ["blocked on credential", "owner-gated key", "mint api key", "create npm token", "browser profile", "use the user's chrome", "dashboard login", "cannot self-generate key", "vendor console", "browser automation", "sign in with bitwarden", "sign into google", "cua-driver", "ubuntu proxmox desktop"]
---

# Browser access to owner dashboards

Use this when an authorized account action requires a vendor dashboard or an interactive sign-in.

## Confirm the requested action

- Use an established session for an authorized dashboard task. Match the origin, account, tenant, environment, action and destination first.
- A signed-in profile proves neither permission to create credentials nor permission to publish. Respect role limits and user approval boundaries.
- Check supported API and CLI paths. For dashboard-only work prefer Browser MCP on the approved Ubuntu desktop, then an approved Mac session.
- Recheck the target after redirects. Use cua-driver for supported native controls only where permitted. Never switch tools to evade a denial.
- Use approved Bitwarden autofill at the verified origin. Leave vault unlock, interactive account consent, hardware keys and MFA to the user.

## Handle credentials

- For explicitly authorized issuance, use the narrowest scope and lifetime. Check for an existing managed binding first.
- Transfer directly to the approved secret broker or destination. Keep values out of snapshots, screenshots, logs, chat, clipboard and shell history.
- If a one-time value would be exposed to automation, arrange secure entry by the owner. Never request a pasted credential.
- Verify the binding through redacted metadata and a scoped operation. Record the target and outcome. Escalate suspected exposure promptly.

## Publish an npm release

- Match package, registry, version, visibility and tag to the authorized release. `npm whoami` checks identity for token auth, never publish permission.
- Prefer [trusted publishing](https://docs.npmjs.com/trusted-publishers/) on an already authorized runner. Keep GitHub Actions disabled by default.
- If a token is required and authorized, use a granular token with short expiry and minimum package access. Preserve the organization's 2FA policy.
- Review the packed files with `npm pack --dry-run --ignore-scripts`. Check lifecycle scripts separately. A preview cannot prove a publish succeeded.
- Publish once within scope. Confirm registry version, integrity and tag against the artifact before reporting success or retrying.

See [standing authority](full-autonomy.md) and [secret provisioning](secret-auto-provisioning.md).
