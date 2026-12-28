## Why

The review scanner reports “Never claim an independent review occurred” without the condition about self-review on the same line. A reviewer can mistake an evidence requirement for a prohibition. Long excerpts can also split a Unicode character.

## What Changes

- Show bounded earlier conditional language alongside the matched directive in both output modes.
- Keep comparisons local to the matched clause and preserve intact Unicode characters at display boundaries.

## Impact

Prioritize accurate reviewer evidence in the offline scanner. Keep the current JSON shape, candidate selection, confidence and exit behavior. No new dependencies.
