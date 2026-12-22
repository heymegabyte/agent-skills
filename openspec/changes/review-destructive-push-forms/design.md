# Identify push arguments in prompts

## Decision

Read literal Git command segments, including common global options and quoted words. Inspect push options and refspecs separately. A leading plus requests a forced update. An empty source with a named destination requests removal. A lone colon pushes matching branches.

## Limits

This prompt check cannot resolve aliases, variables, repository configuration or arbitrary shell syntax. Final authorization still belongs to the handler executing the action.

## Verification

Use disposable local repositories to compare remote refs before and after each operation. Test protected and ordinary prompts through the classifier, authority gate and roster. See [Git push](https://git-scm.com/docs/git-push) and [Git options](https://git-scm.com/docs/git).
