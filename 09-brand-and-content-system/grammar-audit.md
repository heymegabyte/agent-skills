---
name: "grammar-audit"
description: "Final LLM-powered grammar/clarity pass after copy generation. Fixes typos, agreement, tense, capitalization, Oxford comma WITHOUT rewriting or removing information. Outputs a diff, not a rewrite."
updated: "2026-12-21"
---

# Grammar Audit (***FINAL COPY PASS — EVERY SITE, EVERY BUILD***)

Review text directly after copy generation. Return minimal edits with reasons. Preserve meaning, tone and structure. Use the project grammar script only if present and tested.

## Mandate (NON-NEGOTIABLE)

Review only editable prose in the intended language. Preserve translation keys, placeholders, markup, citations and reviewed legal language. Flag a suspected substantive error for the content owner.

### Fix

- Typos
- Spelling
- Subject-verb agreement
- Tense consistency
- Pronoun agreement
- Apostrophes / possessives
- Hyphens vs en / em dashes
- Capitalization (proper nouns, titles, sentence case)
- Oxford comma consistency (apply Oxford by default — flip site-wide if voice rejects it)
- Quotation mark direction
- Spacing (single space after period)
- Numbers (≥10 numeric, <10 spelled — except dates / times / money)
- a vs an before vowel sounds
- than vs then
- who vs whom (when natural)
- its vs it's
- their / there / they're
- affect vs effect

### NEVER

- Rewrite for style
- Shorten
- Lengthen
- Change meaning
- Remove content
- Replace banned-word with synonym (anti-slop is skill 09's job, not grammar's)
- Rephrase voice
- Add / remove information
- Reformat structure
- Translate idioms

## Output Shape

```json
{
  "edits": [
    { "file": "src/data/blog-posts.ts", "before": "She recieved her PHD in 2019,", "after": "She received her PhD in 2019,", "reason": "spelling+capitalization" },
    { "file": "src/pages/about.tsx", "before": "...colleagues, mentors and students.", "after": "...colleagues, mentors, and students.", "reason": "oxford-comma" }
  ]
}
```

Treat model output as untrusted. Validate the edit shape and compare each target to the preselected file allowlist. Reject stale content, overlapping edits and paths outside the approved scope. Confirm each before string occurs exactly once in the target copy and the edit preserves protected facts. Skip ambiguous matches. Apply reviewed edits, then rerun the audit and inspect any remaining changes.

## Run Conditions

1. After `clean_content` blog import (skill 15) and after `enhance-blog-posts.mjs`
2. After main page copy generation (homepage, about, services, contact, FAQ)
3. After legal page copy (privacy, terms, accessibility, cookies)
4. Before `gorgeous-loop` final pass (skill 06)
5. Recheck the exact changed files, including rendered copy and inline links.

## Concurrency and cost

- Follow the [provider policy](../rules/agent-provider-policy.md) for internal text review. Use the subscription wrapper and isolate independent files. Reduce concurrency when quota is limited.
- Record changed files and unresolved items. Keep usage unknown when the provider does not report it. Do not estimate a fixed per-site price.

## Scope Boundaries (***WHAT IT NEVER TOUCHES***)

- Direct quotes (preserve verbatim — author voice)
- Named-entity spelling (verified against `_research.json`)
- Brand names
- Technical jargon (verified against `_research.json.industry_terms`)
- Code blocks
- URLs
- Email addresses
- Phone numbers
- Dates
- Money figures
- Proper nouns flagged in `_research.json.entities[]`

## Hard Gate

After grammar pass re-run `gate` script. If it introduced any error caught by other gates (link 404, citation regex match, banned-word match), revert that specific edit and flag in `audit_logs` — grammar pass never breaks other gates.

## Voice Preservation

Author voice is sacred. Never normalize "ain't" → "is not" for colloquial voice, remove rhetorical fragments, or add "that" when omitted intentionally ("She knew [that] he'd come."). The audit asks — "Did the author intend this?" → if yes, leave alone.

## Reference Anchors

- Strunk & White (1959) for clarity baseline
- Chicago Manual of Style 17th ed for capitalization / comma
- APA 7th for academic citations
- AP Stylebook for journalism

**Default:** Chicago for body copy, AP for blog / news, APA for citations (`rules/citations.md`).
