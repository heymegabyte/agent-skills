## Why

A repeated error flag can turn a failed Context Mode search into apparent success. Large exponents can also become infinity even when the decoder rejects literal Infinity.

## What changes

Reject ambiguous responses before extracting text. Apply finite number checks to the readiness probe and fallback journal as well.
