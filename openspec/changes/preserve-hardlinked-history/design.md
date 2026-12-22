## Decisions

Inspect the link count of each regular file before admitting a tree. A count other than one excludes the entire top-level entry, including siblings, using the existing special-entry rule. Keep directory link counts out of this test.

Count exclusions separately from retained bytes and retention slots. Keep the existing identity checks during deletion. This does not make filesystem operations atomic. Stop concurrent writers before applying cleanup.

## Verification

Exercise hard links inside one expired session, across backup boundaries and outside the managed tree. Check preview, apply and an independent expired session in a disposable home.
