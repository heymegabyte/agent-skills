## Purpose

Verify every indexed document before publishing the corpus receipt.

## ADDED Requirements

### Requirement: Verify every indexed document before publishing the corpus receipt.

The publisher SHALL verify ordered IDs, index names, write status and final count before replacing a receipt.

#### Scenario: an item failed or names a different document

- **WHEN** an item failed or names a different document
- **THEN** retain the prior receipt
