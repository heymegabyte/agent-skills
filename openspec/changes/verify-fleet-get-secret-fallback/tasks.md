## 1. Verify fallback behavior

- [x] 1.1 Confirm ownership, installer precedence and coverage gap.
- [x] 1.2 Add isolated CLI and installer tests with synthetic provider outcomes.
- [x] 1.3 Demonstrate detection of a regression on a temporary copy and verify the unmodified source.
- [x] 1.4 Confirm catalog discovery, strict OpenSpec validation and unchanged unrelated runtime artifacts.

## 2. Local source integrity

- [x] 2.1 Reproduce invalid implicit reads, dangling links and unsafe descriptors in isolation before changing runtime code.
- [x] 2.2 Open and validate local source descriptors without following leaf links or blocking on FIFO writers.
- [x] 2.3 Verify file replacement, descriptor closure, status and output behavior, executable coverage and targeted faults.
