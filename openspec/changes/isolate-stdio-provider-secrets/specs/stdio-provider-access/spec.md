## Purpose

Restrict each stdio service to its own credentials, verify reviewed mail before mutation and report delegated outcomes accurately.

## ADDED Requirements

### Requirement: Isolate provider credentials

The runner SHALL load only approved private credential files for its selected service.
The Gmail transport SHALL use an explicit credential for its fixed service destination.

#### Scenario: Unrelated credentials

- **WHEN** the service starts beside another adapter's secret files
- **THEN** the runner imports none of those files into its environment

### Requirement: Preserve reviewed mail

The triage command SHALL preview by default and verify the selected revision before a single mutation.

#### Scenario: Stale preview

- **WHEN** new messages change the reviewed thread
- **THEN** the command refuses to modify it

#### Scenario: Uncertain mutation

- **WHEN** the response or label readback cannot establish success
- **THEN** the command fails without retrying or counting the change as successful

### Requirement: Report actual delegated outcomes

The runner SHALL withhold unrelated environment variables from driver and snippet
children, forward shutdown to the driver and report unavailable session evidence.

#### Scenario: Unknown execution ID

- **WHEN** a client requests a session unsupported by the synchronous execution model
- **THEN** the runner returns an explicit tool error without claiming completion

#### Scenario: Driver termination

- **WHEN** the wrapper receives a termination signal
- **THEN** it forwards the signal to the driver and waits for the child exit
