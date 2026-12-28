## Context

Client-specific instruction precedence and API cache pricing vary independently. Hardcoded model family assumptions have drifted. The example labels a 90 percent prefix discount as 98.6 percent total savings.

## Decisions

Retain routing metadata. Keep stable guidance in the short rule, model examples and calculations in the implementation rule, and runnable offline fixtures in the reference. Treat cache multipliers as example inputs. Check mixed-duration ordering and compare actual reads, writes and uncached input against equivalent uncached requests.

## Risks

Synthetic usage cannot establish production savings. Verify the exact provider and installed client before relying on a capability. Recovery after compaction requires rechecking active ownership and live handles.
