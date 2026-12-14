## Results

- Six failing tests reproduced metadata confusion, missing descriptions, section loss, whitespace loss and hidden site prompt headings.
- All 45 gateway tests and 23 golden evaluations passed after the fix. The sample turn still estimates 864 tokens.
- Compared 443 installed responses against an independent line-based body reader, including paginated results. All matched.
