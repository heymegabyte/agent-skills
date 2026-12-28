# Local preview design

Reuse roster selection, validation and rendering to classify each destination by exact bytes. Buffer results until local checks pass. Disable optional Git index refresh during inspection. Never request remote identity or publication from a preview.

Assume trusted Git configuration and a stable workspace. The preview cannot attest to remote access, detect future races or guarantee successful writes. Revalidate on execution. Preserve local generation for existing callers and reject conflicting options at both entry points.

Use temporary directories and local bare Git repositories to compare files, index and refs before and after preview. Retain the existing publication and hook tests. Reverting this change requires no stored state migration.
