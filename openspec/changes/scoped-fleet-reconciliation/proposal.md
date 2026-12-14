# Scope fleet sync to approved roster changes

At 7c1eae04, importing the fleet script can modify projects, users' workspaces, skill versions,
company policies and active agent status. It includes a gateway credential and announces parity even
if configuration was skipped. Remove the literal and retire direct, unconditional administrative writes.
Preserve the roster, reporting structure, policy projection, skill assignments and workspace definitions.
