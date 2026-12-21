## Ordering

Set explicit [sequential priorities](https://lefthook.dev/configuration/priority/) for the existing commands. ShellCheck reads shfmt output. Pack validation reads formatted rule and category text. Pin Markdown lint to the repository version.

## Verification

Exercise the real [Lefthook runner](https://lefthook.dev/usage/commands/run/) with explicit fixture paths and recording tools. Disable hook installation, LFS and [automatic staging](https://lefthook.dev/configuration/stage_fixed/) for the fixture run only. Confirm command ordering, paths containing spaces, workflow checks, Python fallback and failure propagation.
