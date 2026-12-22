## Context

The installed distribution check already rejects linked files. The tracked distribution needs the same rule and an exact two-file allowlist.

## Decisions

- Keep the two reference names explicit. Fail on a missing required lock, a linked record or a present non-object override before installation.
- Compare the top-level version with the manifest and check any explicit dependency name against its unaliased installation path.
- Reuse directory inspection across both comparisons. Compare listings before reading artifacts so that a directory or link cannot be treated as an emitted module.

## Limits

Local filesystem checks assume a stable checkout during verification. Static metadata checks cannot prove archive contents or live service behavior.
