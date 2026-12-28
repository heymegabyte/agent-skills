## Input and output

Use the raw NUL-delimited index diff without rename heuristics. Read each blob by its complete object name. Preserve paths for linter configuration and use a private directory for scanner inputs. Do not follow staged links, expose raw scan output or install dependencies.

## Checks

Test an unborn repository, deletion-only changes, index changes during execution, ambiguous names, missed files, detector failures and malformed results. Use disposable repositories. Smoke-test the installed detector with synthetic strings.
