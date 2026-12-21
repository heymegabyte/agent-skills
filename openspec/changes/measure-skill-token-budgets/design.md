## Measurement boundary

Count each complete UTF-8 entry file as ordinary text, including frontmatter, links and the marker. Check the canonical source, flat mirror and directory mirror separately. Exclude linked references, client wrappers and other conversation context. Other encodings may produce different counts.

## Baseline

Use the largest of the three counts rounded up to a multiple of 100. Include the marker in the final measurement. Keep subsequent budget increases explicit so a growing skill cannot silently raise its own ceiling.

## Execution

Use the catalog for paths and the read-only generator check to reject stale mirrors. Run one isolated Python subprocess for the selected files. The first tokenizer run can download its public vocabulary. Only local paths are passed to the subprocess. Ordinary reports do not load the tokenizer.

## Verification

Test missing and invalid markers, exact limits, oversized mirrors, invalid measurements and empty packs. Independently retokenize all files, compare the reported values and check a deliberate overrun in a temporary checkout.
