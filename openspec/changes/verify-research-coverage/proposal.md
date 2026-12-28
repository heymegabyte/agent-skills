## Why

The saturation check accepts arbitrary nonblank conflict citations and loses the reason for a decision. A bare ready flag can also outlive a modified result. These issues affect decisions before any independent reviewer sees the evidence.

## What Changes

- Require one resolution per conflict covering every reporting receipt with its digest or a retained source URL.
- Record the accepted resolution and check the saturation digest before dispatch.
- Reject empty domain lists, contradictory coverage metadata and malformed rail responses.
- Require explicit time zones on observations and allow valid day-only publication dates.

## Impact

High priority for the deliberation module and pipeline callers. No external dependency changes. Hosts supplying conflict evidence must use exact citations from the active research.
