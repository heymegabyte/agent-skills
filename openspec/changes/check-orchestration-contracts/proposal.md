# Check architect assignment contracts at runtime

The architect assignment validator accepts unknown authority sources, blank change IDs, extra receipt fields and dates that fail the persisted run schema. Reject these cases before issuing an assignment and clean up the persistence fixture.
