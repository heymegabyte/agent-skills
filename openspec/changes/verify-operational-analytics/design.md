## Configuration discovery

- Match the paired keys required by bin/lib/langfuse-safe.ts. Preserve the two PostHog variable aliases.
- Report configuration presence only. Never send a probe or return credential contents.

## Incident decisions

- Validate all observations before acting. Invalid policies, impossible counts and empty windows yield unverified without an incident.
- Compare decimal policy values by cross multiplication. Preserve the existing independent window triggers and incident identity.
