# Read coalesced Paperclip OpenCode events

The RTK integration owner owns this correction to the existing coverage
reader. Paperclip can join multiple newline-delimited OpenCode events in
one stdout chunk. Parsing the chunk as a single JSON value discarded
all those events and understated the observed shell denominator.

Read each newline-delimited event in the existing private bounded log
and retain the existing tool filtering and deduplication. The regression
covers coalesced output, an unrelated stdout line, duplicate tool
events, stderr exclusion, and file permissions.

In a replay of two assigned Ubuntu Paperclip runs, the first log
recovered one previously omitted non-Bash tool event. Run
`94a50f6e-116b-4bd2-8246-d7c73a30d878` succeeded with exit zero
and a digest-verified 91,910-byte log. The replay recovered two
previously omitted Bash events. It counted 13 Bash completions, with
11 exact, one unqualified, one raw, and zero missing receipts.
Observed and presented bytes were both 10,001. Eligible filtering
remains unobserved in that run.
