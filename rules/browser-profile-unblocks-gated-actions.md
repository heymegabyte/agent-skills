---
priority: 2
pack: "infra"
triggers: ["blocked on credential", "owner-gated key", "mint api key", "create npm token", "browser profile", "use the user's chrome", "dashboard login", "cannot self-generate key", "vendor console", "browser automation", "sign in with bitwarden", "sign into google", "cua-driver", "ubuntu proxmox desktop"]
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

## Browser-automation execution ladder & location (Brian directive 2026-12-21)

Do ANY browser automation the task needs — sign in, mint a token, flip a setting, complete an OAuth flow — autonomously, via this ladder. Creating a fresh **npm Automation token** is the canonical worked example.

- **Tool ladder — Browser MCP FIRST, cua-driver fallback.** Try `mcp__browsermcp__browser` for every web step (it drives real Chrome with real cookies, is faster, and is structured). Fall back to **cua-driver** when Browser MCP can't reach the surface — most importantly a **sign-in POPUP or native dialog that escapes Browser MCP's jurisdiction** (Google OAuth popup, OS file/credential dialogs, the extension's own popup UI). cua-driver drives the pixels/AX-tree Browser MCP can't.
- **Sign in via the BitWarden Chrome extension — don't ask for passwords.** When a site needs login, use the installed **BitWarden** extension (`bitwarden` skill) to autofill. The extension UI is a popup → drive it with **cua-driver**: open BitWarden, unlock (vault master-password/biometric is the one genuine human gate — surface ONLY if locked and no unlock path), pick the matching login, autofill, submit. Never hand-type a credential you can pull from BitWarden; never echo a vault value.
- **Google sign-in** — start in Browser MCP; the Google account chooser / consent is frequently a popup window → switch to **cua-driver** for that popup, then return to Browser MCP once back on the app origin.
- **Execution LOCATION — prefer the Ubuntu Proxmox desktop.** Run Browser MCP + cua-driver on the persistent **Ubuntu desktop on Proxmox** (`ubuntu.megabyte.space` — live GNOME session shared via KasmVNC, cua-driver provisioned by default per `[[workstation-shared-provisioning-policy]]` §4 + `[[machine-recovery-repo]]`) as the FIRST-CHOICE automation host — it's always-on, headful, and isolated from the operator's foreground. If that desktop is unreachable or a session/credential lives only on the Mac, fall back to **macOS**, connecting it as a controllable surface via **desktop.tools** (the computer-as-tools portal, `[[agent-readable-by-default]]`). State which host ran the automation.
- **Secret-hygiene on everything minted** (`[[secret-hygiene]]`, `[[secret-provisioning]]`): pipe a new token straight into its home — `infisical secrets set <NAME>` for the proper Infisical property (and local `~/.config/npm/npmrc` for npm), rotating out any dead value — never echo it, never commit it, never write it to a repo file. Then WIRE + VERIFY end-to-end (e.g., `npm whoami` + `npm publish` succeed) before calling it done.

### Worked example — mint an npm Automation token

1. Browser MCP → `https://www.npmjs.com/login`; if signed out, drive the **BitWarden** popup with cua-driver to autofill + submit (MFA/OTP → cua-driver on the OTP field; a hardware-key/biometric prompt is the one human gate).
2. Browser MCP → `https://www.npmjs.com/settings/~/tokens/new` → **Classic Token → Automation** (long-lived, bypasses 2FA on publish, publish-capable) → Generate → copy the shown value once.
3. `infisical secrets set NPM_TOKEN="<value>" --env prod` (+ any requested aliases) and update `~/.config/npm/npmrc`'s `//registry.npmjs.org/:_authToken` — value never printed.
4. Verify: `npm whoami --registry https://registry.npmjs.org` returns the user; then `npm publish`. Prefer running steps 1–2 on the Ubuntu Proxmox desktop.

## Authorization

- Minting a NEW credential or pasting into PROD config is authorized when the user directs "do the needful" / "don't be blocked" (standing for Brian's estate). Absent that, a NEW external credential or an irreversible/paid action stays `[[autonomous-engineering]]` approval-required — but READING an existing key from a console the user is logged into, to load it where it belongs, is routine unblock work.
- Never bypass a login the user must do interactively (a hardware-key tap, a biometric prompt, a one-time code only the user can read) — surface that exact step; everything up to it, do.

## Reference incident (2026-12-17)

~13 consecutive Stop-hook fires held "owner-gated: only you can provide `E2B_API_KEY` + `ANTHROPIC_API_KEY_2`" — while the user was logged into e2b.dev + the Anthropic console, so those keys were mint/retrievable via Browser MCP the whole time. Brian: "don't be blocked, add that you can use Browser MCP or cua-driver to leverage the user's Chrome profile to do the needful, then make sure you do this." Lesson = this rule: a dashboard-gated credential is a browser task, not a dead-end.

## Reference incident 2 (ghost.claims npm publish, 2026-12-21)

Two npm tokens in a row (an expired `~/.config/npm/npmrc` one, then a user-pasted one) returned 401 from npmjs.org, and the Mac's Chrome was signed out of npm — so the publish stalled on "give me a working token." Brian: automate it — Browser MCP (then cua-driver) to mint the token via the **BitWarden**-filled npm login, preferring the **Ubuntu Proxmox desktop**, macOS via **desktop.tools** as fallback; and more broadly, push harder on autonomy (`[[auto-integrate-recs]]` — complete confident next-steps without being asked). Lesson = the execution-ladder section above: a signed-out console is a BitWarden+cua-driver sign-in, not a dead-end.

## Cross-links

`[[browser-automation-routing]]` · `[[secret-provisioning]]` · `[[secret-auto-provisioning]]` · `[[secret-hygiene]]` · `[[computer-use-safety]]` · `[[goal-hook-unsatisfiable-terminus]]` · `[[cloudflare-native-provisioning]]` · `[[oauth-client-provisioning]]` · `[[full-autonomy]]` · `[[auto-integrate-recs]]` · `[[workstation-shared-provisioning-policy]]` · `[[machine-recovery-repo]]` · `[[agent-readable-by-default]]` · `bitwarden` skill · `cua-driver` skill
