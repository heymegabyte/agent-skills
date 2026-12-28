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

## Seven-day cohort replay

A read-only query selected 72 finalized, uncompressed local OpenCode
heartbeat logs from the preceding seven days. Of those, 67 logs
across 26 registrations matched the retained sizes and SHA-256
digests. Both parser versions read the same verified files.

| Observed evidence | Previous parser | Corrected parser |
| --- | ---: | ---: |
| Completed tool events | 308 | 311 |
| Completed Bash events | 266 | 268 |
| Exact output | 202 | 203 |
| Unqualified | 51 | 51 |
| Raw | 13 | 14 |
| Missing RTK receipts | 0 | 0 |
| Observed and presented bytes | 709,986 | 711,110 |
| Confirmed eligible Bash events | 0 | 0 |

Neither parser found an eligible command on any registration in this
cohort or on the subset matching the provisional 30-worker roster.
The older audit sampled a different rolling window. The comparison
above isolates the parser change by holding the selected files fixed.

The Paperclip coverage doctor now exposes the confirmed eligible
denominator and the existing allowlisted unqualified-family ranking.
It does not include command text or payload bytes. The in-progress
post-publication heartbeat `2b3f96f2-3c24-40dc-a024-465cca78cd18`
showed zero confirmed eligible commands among 26 Bash receipts.
All 26 had shell syntax. Ten unqualified calls accounted for 49,611
bytes in the aggregate `other` family. This is a partial observation,
pending a terminal status and log digest.

## Finalized heartbeat and provider usage

The same heartbeat reached `timed_out` without a reported exit code.
Its finalized 320,312-byte log matched the database size and SHA-256.
The doctor counted 31 Bash completions with zero missing receipts,
20 exact-output calls, 11 unqualified calls, and zero confirmed eligible
commands. It recorded 106,762 observed and presented bytes.

The reader now retains native provider step events and exposes their
allowlisted usage separately from shell byte accounting. All 34 steps
reported usage. The native fields sum to 501,648 input tokens, 3,039,872
cache-read tokens, 6,967 output tokens, and 30,932 reasoning tokens.
These fields describe the timed-out run and are not a billing estimate.
The regression verifies deduplication and distinguishes a missing
provider usage record from reported zero.
