---
name: "DAST Web Fuzzing (ffuf)"
description: "Active black-box DAST against deployed CF Workers/Hono routes with ffuf — content/param/subdomain discovery, authenticated IDOR via raw request files, mandatory -ac auto-calibration, and JSON result triage (size/timing/keyword anomalies). Complements our SAST (semgrep) + posture rules. Absorbed from jthack/ffuf_claude_skill."
updated: "2026-10-10"
always-load: false
---

# DAST Web Fuzzing (ffuf)

Our security stack is all SAST + posture (`semgrep-codebase-rules`, `security-hardening`, `agentic-security`, `supply-chain-integrity`). We had **no active, black-box endpoint/content discovery**. ffuf fills that — run it against our **own** deployed Workers post-deploy to find forgotten routes, debug endpoints, and IDOR.

## Guardrails (read first)

- **Own targets only.** Only fuzz domains we control (our CF zones). Authorized pentest/CTF/your-own-staging — never third parties. Per `rules/ai-agent-security.md` + `rules/computer-use-safety.md`.
- **Throttle on prod.** CF's own WAF/rate-limiting will trip; use `-rate 2 -t 10 -p 0.1-2.0` against production, or point at a staging Worker. Watch `/health` stays green.

## Core invocation — `-ac` is mandatory

```bash
ffuf -w wordlist.txt -u https://app.megabyte.space/FUZZ -ac            # -ac = auto-calibration
ffuf -w wordlist.txt -u https://app.megabyte.space/FUZZ -e .php,.html,.txt,.bak,.old,.json -ac -c -v
```

Without `-ac` the agent drowns in repetitive false 404/403s — it auto-detects and filters the boilerplate response. Matchers/filters: `-mc/-mr/-ms` (match code/regex/size), `-fc/-fs/-fw/-fr` (filter).

## Authenticated IDOR via raw request file (the standout technique)

Capture a real authenticated request to `req.txt`, drop the `FUZZ` keyword anywhere (path, header, or body), then fuzz IDs inside the session:

```http
POST /api/v1/users/FUZZ HTTP/1.1
Host: app.megabyte.space
Authorization: Bearer eyJhbGci...
Cookie: session=abc123
{"action":"view"}
```

```bash
ffuf --request req.txt -w ids.txt -ac -mc 200 -o results.json          # IDOR: which IDs return 200?
# generate ID ranges inline: seq 1 10000 > ids.txt
```

Multi-position modes: `clusterbomb` (cartesian), `pitchfork` (parallel 1:1), `sniper`. This is the IDOR/BOLA test our contract-testing doesn't cover.

## Result triage heuristics (flag for human review)

Parse the ffuf JSON and surface: (a) status codes ≠ 404/403; (b) **size anomalies** — response length >50% off the mean; (c) URLs containing `admin|api|backup|config|git|env|sql|key|secret|token|internal|private`; (d) **timing anomalies** — duration >2× mean (possible SQLi/backend work). Cross-check hits against our route table — any discovered endpoint not in the Hono router is a finding.

## Wire into our gates

- Post-deploy, as an **optional security lane** (not a blocking gate — it's noisy + slow): fuzz the deployed Worker's public surface with a small wordlist + `-ac`, triage JSON, open an issue on any anomaly. Pair with `agentic-security` for the OWASP Agentic checks.

## When NOT to use

- Static/marketing sites with a known, tiny route set — the route is the sitemap; fuzzing adds noise, not signal.
- As a blocking CI gate — DAST is exploratory; keep it advisory to avoid flaky pipelines.
- Anything you don't own.

## See

- `07-quality-and-verification/security-hardening.md` · `07-quality-and-verification/agentic-security.md` · `07-quality-and-verification/semgrep-codebase-rules.md` (SAST side) · `rules/ai-agent-security.md`.
- Source: [jthack/ffuf_claude_skill](https://github.com/jthack/ffuf_claude_skill) · [ffuf](https://github.com/ffuf/ffuf).
