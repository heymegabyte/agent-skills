/** Paths relative to bin/. Include the optional broker research import. */
export const hydrationModules = [
  'prompt-hydrator.ts',
  'mcp-catalog-scope.ts',
  'lib/langfuse-safe.ts',
  'validate-schema-instance.ts',
  'lib/telemetry-privacy.ts',
  'scrum-deliberation-quorum.ts',
  'multi-swarm-orchestrator.ts',
  // The advisory planner imports the kernel's ownership validator.
  'swarm-execution-kernel.ts',
  'owned-paths.ts',
  'local-development-worktree.ts',
  'context-worktree.ts',
  'repository-worktree-budget.ts',
  'cli-entrypoint.ts',
  'theme-tools-research-rail.ts',
  'evidence-gated-deliberation.ts',
];
