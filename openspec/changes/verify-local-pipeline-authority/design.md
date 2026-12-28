## Evidence

[Git hooks](https://git-scm.com/docs/githooks) can export a repository that overrides checkout selection. [Git replacement objects](https://git-scm.com/docs/git-replace) can also change observed history. A disposable clone with an extra commit reproduced the review error.

## Decisions

Reuse the local checkout environment and disable replacement objects for verification. Require the supplied revision to name the commit directly before checking ancestry. Compare ownership using canonical relative segments and reject duplicate draft IDs before issuing approvals.

## Limits

These checks validate explicit revision evidence and lexical ownership declarations. Filesystem containment, authenticated provider identity and execution results remain separate checks. Custom host callbacks retain their existing environment.
