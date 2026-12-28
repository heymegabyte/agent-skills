## Why

The validator decodes URL paths for disk lookup and also uses the result for navigation scope. An encoded slash can therefore make an out-of-scope start URL or shortcut pass validation.

## What changes

Separate navigation comparison from file lookup. Test each entry independently with a complete installable resource fixture.
