## Parsing

[RFC 8259 section 8.1](https://www.rfc-editor.org/rfc/rfc8259#section-8.1) allows a parser to ignore an initial byte order mark. Python's text JSON decoder rejects that prefix. Remove it once at the input boundary before attempting JSON decoding. Preserve characters inside prompt values and the raw task fallback.

## Verification

Compare complete JSON decisions for marked and unmarked streams. Include incidental maximum effort words, unrelated metadata and nested commands. Bound subprocess waits and restore the module registry after loading the script under test.
