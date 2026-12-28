## Purpose

Prevent the donation example from interpreting truthy data as an instruction to charge more or bill monthly.

## ADDED Requirements

### Requirement: Explicit donation choices

The published Checkout builder SHALL reject nonboolean extra and consent fields and require literal true for monthly capability and approval.

#### Scenario: A serialized choice reaches the builder

- **WHEN** either choice arrives as the string `"false"`
- **THEN** the builder rejects the input before returning Checkout parameters

#### Scenario: A donor approves an extra monthly gift

- **WHEN** both monthly flags and the extra choice are true and the server approves the amount
- **THEN** the builder returns the exact combined monthly amount once
