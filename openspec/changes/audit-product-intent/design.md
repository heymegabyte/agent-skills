## Data and compatibility

[YAML empty nodes](https://yaml.org/spec/1.2.2/#72-empty-nodes) can resolve to null. Use explicit empty lists, with commented block examples that replace each empty collection. Keep the existing override map. Set free_tier to explicit null while undecided and a boolean once known. Existing filled files do not change.

## Brief handoff

The README describes machine-readable intent. The brief template consumes the completed draft and skill 02 requires evidence IDs and open gaps from hydration. Add two lists to carry these forward and keep assumptions testable with [user research](https://www.gov.uk/service-manual/user-research/start-by-learning-user-needs). No in-tree parser depends on a mandatory free tier boolean. External readers must distinguish null from false.

Use the repository’s PyYAML dependency to parse the draft and edited examples with safe_load. No external service or new runtime dependency is needed.
