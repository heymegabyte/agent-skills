## Purpose

Keep article metadata and embedded figures isolated from executable preview markup while preserving captions and image descriptions.

## ADDED Requirements

### Requirement: Keep article data out of page markup

The preview SHALL isolate figure documents and serialize structured data without introducing HTML delimiters.

#### Scenario: Literal markup in metadata

- **WHEN** a title contains a closing tag
- **THEN** the JSON graph retains the original title and the script remains intact

#### Scenario: Figure display

- **WHEN** an approved document contains a static figure
- **THEN** the image has the supplied description and geometry and the caption remains in the article
