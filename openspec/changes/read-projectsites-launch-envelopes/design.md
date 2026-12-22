## Evidence

ProjectSites revision 263ec043beddf04aaf2194ee3d6df095fd9b6599 returns the site from apps/project-sites/src/services/site_create.ts. The creation and workflow handlers in apps/project-sites/src/routes/api.ts wrap their results in data. A missing instance has a null identifier and status. An unavailable workflow has no verified outcome.

## Decisions

Require one consistent creation identifier. A native workflow response must identify the created site and an available instance. A site publication status alone cannot establish workflow completion. Keep older unwrapped responses and reject conflicting state evidence.

Use the existing read actions after uncertain writes or status checks. Keep polling within the current budget and never repeat creation. Test through linked MCP transports without a provider account.
