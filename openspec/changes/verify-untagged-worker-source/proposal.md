# Verify the source of untagged Worker versions

**Architect:** Codex

**Architect Role:** assigned

Mission's active Worker lacked a source tag. Route comparisons and
deployment timestamps narrowed the candidate, but the serving module
hashes were the decisive readback. Teach release agents to bind the
active version's authorized module read to an isolated source rebuild
before reconciling an unrelated or divergent main branch.
