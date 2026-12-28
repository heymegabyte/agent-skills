## ADDED Requirements

### Requirement: Renderer availability

The Megabyte release plan SHALL resolve the PDF renderer service before releasing its dependent gatekeeper.

#### Scenario: The target is absent from the outer release graph

- **WHEN** the target is absent from the outer release graph
- **THEN** flag the missing dependency even if all Worker build dry runs succeeded
