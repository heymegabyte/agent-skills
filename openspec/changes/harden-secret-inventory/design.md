## Scope

Follow [OWASP secrets guidance](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html) and minimize emitted data. Validate a portable ASCII variable name before consulting any helper. Never evaluate report or configuration text.

## Contract

- Preserve no-argument reporting. A single check returns 0 for a detected source and 1 for no detected match. Invalid invocation returns 2.
- Check only the first eligible environment file. An exact declaration is a presence hint. The helper's result and file metadata cannot establish live validity.
- Skip symbolic links at the file boundary. Require trusted parent directories and a trusted executable search path. This local convenience tool provides no protection against concurrent directory replacement.

## Verification

Run both Bash syntax and lint checks plus isolated tests. Use a stub helper and an explicit environment. Check output channels, lookup counts, failure codes, file precedence and caller shell state without reading an operator's credentials.
