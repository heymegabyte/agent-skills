# Reproduce architecture diagrams

## Why

The text fallback uses Unicode, the export example captures code as a screenshot and the sequence invents a checkout URL. Readers need consistent, accessible views of one operation.

## What changes

Make the text, Mermaid and D2 examples agree. Extract labeled Mermaid sources and render them with a pinned local CLI. Require accessible summaries and check both success and missing data.

## Impact

Scope the change to the technical diagram guide and offline tests. Keep the optional renderer in a separate documentation workspace.
