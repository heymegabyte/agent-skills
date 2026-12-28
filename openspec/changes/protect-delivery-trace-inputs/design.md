## Decisions

Keep the documented replacement of ordinary reports and repeatable compilation. Validate command options before opening inputs. Reject unsupported flags, repetitions and missing values. Use caller module identity to distinguish direct invocation from imports.

Compare file identities before replacing any output. Check every bundle path and disallow linked destinations inside the chosen root. Stage files exclusively beside their destinations and publish by rename with the ledger last. Keep the two-argument writer for programmatic users. The CLI also supplies protected inputs.

## Limits

A trusted, stable workspace is required. The checks do not provide directory locking against concurrent mutation. Renames are atomic per file. A system failure during publication may require regenerating the bundle. Use a fresh directory for each independent run.
