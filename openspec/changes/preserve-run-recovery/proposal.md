## Why

Reassigned attempts lose digest validity after JSON serialization. Resume drops saved blockers. Cyclic dependencies wait forever and a backdated heartbeat can prematurely release a writer. Direct saves can overwrite newer work.

## What Changes

- Validate the serialized snapshot and reject diverging histories. Serialize all participating saves, including direct saves.
- Preserve blocked edge identities and reassignments across restart. Reject dependency cycles and inconsistent lease, assumption and delivery states.
- Test process interruption, competing saves, invalid input, offset dates and valid restart.
