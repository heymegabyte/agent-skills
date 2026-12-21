## Scope

The shell validates arguments and resolves its physical checkout without directory search. Python enumerates the root once, checks local file types and uses the existing release parser.

## Outcomes

A complete clean audit returns zero. Invalid metadata or missing or linked submodules produce drift and status one. Usage and incomplete inventories return two without partial stdout.

## Verification

Use isolated catalogs with real helpers. Cover a missing second manifest, invalid UTF-8, aliases, duplicate declarations, quoted paths and caller directory search. Run both sibling metadata suites.
