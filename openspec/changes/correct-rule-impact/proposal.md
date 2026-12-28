# Correct rule impact rankings

## Why

- Outgoing mentions currently reward a writer for linking to other rules. Priority text outside metadata can raise the score.
- The scorer uses a separate pack parser, counts substrings in Python alone and silently accepts incomplete hook scans. Encoded checkout paths fail.

## What Changes

- Count visible incoming rule mentions, retaining repeated references as in the link graph. Exclude self references, metadata, code samples and comments.
- Reuse routing and pack validation. Give a packed rule the documented flat 20 points and retain the original other weights.
- Scan direct script files for whole identifiers. Keep absent hook directories optional, report incomplete scans and preserve the JSON fields and table.

## Impact

- Advisory rankings change. The four documented maxima sum to 95. Retain point values to keep component contributions interpretable.
- The scorer now shares the Python 3 and PyYAML requirements of the rule similarity commands.
