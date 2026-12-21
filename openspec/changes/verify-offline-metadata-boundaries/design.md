## Scanner scope

Use the existing dependency-free token walk. Separate document type markup and the initial byte order mark from visible body text. Apply HTML whitespace rules when inferring the end of the head. Preserve body JSON-LD scripts outside raw text.

## Verification

Run both metadata commands against disposable builds and exercise the link command against inert anchors. Confirm normal head content after a prologue and raw text still counts. This scanner handles selected static cases and leaves browser error recovery to rendered checks.
