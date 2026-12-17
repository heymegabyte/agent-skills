---
priority: 2
pack: "infra"
triggers: ["blocked on credential", "owner-gated key", "mint api key", "browser profile", "use the user's chrome", "dashboard login", "cannot self-generate key", "vendor console"]
---

# Browser-Profile Unblocks Owner-Gated Dashboard / Credential Actions

When "blocked" on something only a **dashboard login** can do — mint/retrieve a vendor API key, paste a secret into a hosting console, toggle a provider setting, create an OAuth client — do NOT defer to the user. If the user has an authenticated browser session (they almost always do), **drive their real Chrome to do it yourself.** The user's logged-in Chrome profile IS a credential source to exhaust BEFORE concluding "owner-gated." (Brian directive 2026-12-17.)

## The tools

- **Browser MCP** (`mcp__browsermcp__browser`) — controls the user's REAL Chrome with their logged-in sessions/cookies. Default for web dashboards (e2b.dev, Anthropic/OpenAI/Google consoles, Coolify, Cloudflare, Stripe, registrars). Act in batches; `snapshot -i`/`find` to look; re-snapshot after navigation.
- **cua-driver** — native GUI automation (for desktop apps or when Browser MCP can't reach a surface). Accessibility-tree first; `get_browser_state`/`browser_*` for Chrome pages.

## The refinement (supersedes the reflexive "pause")

- This REFINES `[[always]]` § Secrets + `[[goal-hook-unsatisfiable-terminus]]`: **"a vendor-minted key you can't self-generate" is NOT a genuine pause when the user is logged into that vendor's console** — mint/copy it via their browser. A credential/dashboard gate is only real if NO authenticated session exists AND no API/CLI path works.
- Extends `[[browser-automation-routing]]` (user's Chrome for session persistence) + `[[secret-provisioning]]` / `[[secret-auto-provisioning]]` (exhaust every source first — the browser profile is one). Pairs with `[[computer-use-safety]]` for tiers.

## Procedure

1. **Reach the dashboard** in the user's Chrome (Browser MCP `browser navigate` → `snapshot`). If a login wall appears, the session may be expired — surface that one specific blocker; otherwise proceed.
2. **Perform the action**: create/copy the API key, paste into the target console, flip the setting.
3. **Handle the secret securely** — pipe the retrieved value straight into the target (broker `get-secret` write, Coolify/Worker env, Paperclip environment record) or into the next step; **never echo the raw value** in output, never commit/log it. Redact (`sk-…abcd`) if a value must appear.
4. **Wire + verify** the result end-to-end (e.g., `environment probe`, a keyed completion) — a pasted key isn't done until the thing it unblocks works.

## Authorization

- Minting a NEW credential or pasting into PROD config is authorized when the user directs "do the needful" / "don't be blocked" (standing for Brian's estate). Absent that, a NEW external credential or an irreversible/paid action stays `[[autonomous-engineering]]` approval-required — but READING an existing key from a console the user is logged into, to load it where it belongs, is routine unblock work.
- Never bypass a login the user must do interactively (MFA, a fresh SSO) — surface that exact step; everything up to it, do.

## Reference incident (2026-12-17)

~13 consecutive Stop-hook fires held "owner-gated: only you can provide `E2B_API_KEY` + `ANTHROPIC_API_KEY_2`" — while the user was logged into e2b.dev + the Anthropic console, so those keys were mint/retrievable via Browser MCP the whole time. Brian: "don't be blocked, add that you can use Browser MCP or cua-driver to leverage the user's Chrome profile to do the needful, then make sure you do this." Lesson = this rule: a dashboard-gated credential is a browser task, not a dead-end.

## Cross-links

`[[browser-automation-routing]]` · `[[secret-provisioning]]` · `[[secret-auto-provisioning]]` · `[[computer-use-safety]]` · `[[goal-hook-unsatisfiable-terminus]]` · `[[cloudflare-native-provisioning]]` · `[[oauth-client-provisioning]]` · `[[full-autonomy]]`
