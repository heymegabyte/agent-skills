#!/usr/bin/env node
// Advisory dependency waves for prompt hydration. Execution is owned by the evidence-gated coordinator.
import { conveneScrumQuorum, type DagTaskNode, type SwarmHarness } from './scrum-deliberation-quorum.ts';
import { isCliEntrypoint } from './cli-entrypoint.ts';

export interface SwarmWave {
  waveIndex: number;
  parallelWorkers: Array<{
    taskId: string;
    title: string;
    harness: SwarmHarness;
    worktreeSlot: string;
    portLease: number;
    ownedFiles: string[];
  }>;
}

export interface MultiSwarmExecutionManifest {
  planningOnly: true;
  executionEntrypoint: string;
  prompt: string;
  scrumMeetingId: string;
  top15StrategiesEnabled: string[];
  waves: SwarmWave[];
  offloadSummary: {
    totalTasks: number;
    opencodeDeepseekTasks: number;
    frontierTriadTasks: number;
    offloadRatio: number;
  };
  finishLineChecklist: {
    unitCoverageTarget: '100%';
    e2eEngine: '@cloudflare/playwright (Cloudflare Browser Run)';
    e2eBreakpoints: number[];
    gitTargetBranch: 'main';
    cloudflareDeployAndDomainVerify: boolean;
    triadSync: string[];
  };
}

export const TOP_15_SWARM_STRATEGIES: string[] = [
  '1. Zero-Latency UserPromptSubmit Hyper-Saturation & Codebase Gap Audit',
  '2. Recursive Categorical Web-Research Saturation & Parallel Plugin-Catalog Factory',
  '3. Dynamic Right-Sized SCRUM Deliberation Quorum (Minimum Required Specialists)',
  '4. Heterogeneous Tri-Frontier Cognitive Division (Claude + Codex + Gemini)',
  '5. Contract-First OpenSpec DAG Compiler (Locked Zod/Hono/OpenAPI Schemas)',
  '6. OpenCode with DeepSeek via LiteLLM for suitable bounded changes',
  '7. Pre-Warmed Ephemeral Git Worktree Pool with Zero-Copy Symlink Hydration',
  '8. Deterministic Per-Worktree Port & Local D1/Miniflare Resource Leasing',
  '9. Independent review for critical-path changes',
  '10. Mid-Task Altitude Downgrade (Frontier Contract Lock -> OpenCode DeepSeek Volume Finish)',
  '11. 28-Library @theme.tools/* Thin-Shell Extraction & Consumer Convergence Swarm',
  '12. Parallel Cloudflare Browser Run (@cloudflare/playwright) 6-Breakpoint x 16-State E2E Swarm',
  '13. Cross-Family Adversarial Verification & AST Import Boundary Merge Gate',
  '14. Continuous Parallel Context, Inline Comment & Documentation Enrichment Swarm',
  '15. Autonomous Production Finish Line (main Commit + CF Bindings + Domain SSL + CDN Purge + Triad Sync)',
];

// Process each dependency once. A wave is a planning aid, never a launch receipt.
export function dependencyWaves<T extends { id: string; dependsOn: string[] }>(tasks: T[]): T[][] {
  const pending = new Map<string, number>();
  const children = new Map<string, T[]>();
  for (const task of tasks) {
    if (!task.id.trim() || pending.has(task.id)) throw new Error(`Empty or duplicate task ID: ${task.id}`);
    if (new Set(task.dependsOn).size !== task.dependsOn.length) {
      throw new Error(`Duplicate dependency for ${task.id}`);
    }
    pending.set(task.id, task.dependsOn.length);
    children.set(task.id, []);
  }
  for (const task of tasks) {
    for (const parent of task.dependsOn) {
      const dependents = children.get(parent);
      if (!dependents) throw new Error(`Task ${task.id} has unknown dependency ${parent}`);
      dependents.push(task);
    }
  }

  const waves: T[][] = [];
  let ready = tasks.filter(task => !task.dependsOn.length);
  while (ready.length) {
    waves.push(ready);
    const next: T[] = [];
    for (const task of ready) {
      pending.delete(task.id);
      for (const child of children.get(task.id)!) {
        const count = pending.get(child.id)! - 1;
        pending.set(child.id, count);
        if (!count) next.push(child);
      }
    }
    ready = next;
  }
  if (pending.size) throw new Error(`Cycle detected in OpenSpec DAG tasks: ${[...pending.keys()].join(', ')}`);
  return waves;
}

export function compileSwarmWaves(tasks: DagTaskNode[]): SwarmWave[] {
  return dependencyWaves(tasks).map((ready, index) => {
    const slots = new Set<string>();
    const ports = new Set<number>();
    const parallelWorkers = ready.map(task => {
      if (!task.worktreeSlot.trim() || slots.has(task.worktreeSlot)) {
        throw new Error(`Missing or duplicate worktree slot for ${task.id}`);
      }
      if (!Number.isInteger(task.portLease) || task.portLease < 1 || task.portLease > 65535 || ports.has(task.portLease)) {
        throw new Error(`Invalid or duplicate port lease for ${task.id}`);
      }
      slots.add(task.worktreeSlot);
      ports.add(task.portLease);
      return {
        taskId: task.id,
        title: task.title,
        harness: task.assignedHarness,
        worktreeSlot: task.worktreeSlot,
        portLease: task.portLease,
        ownedFiles: [...task.ownedFiles],
      };
    });
    return { waveIndex: index + 1, parallelWorkers };
  });
}

export function planMultiSwarmExecution(prompt: string, missingSurfaces: string[] = []): MultiSwarmExecutionManifest {
  const scrum = conveneScrumQuorum(prompt, missingSurfaces);
  const waves = compileSwarmWaves(scrum.dagTasks);
  const browser = scrum.dagTasks.some(task => task.id === 'task-07-cloudflare-browser-run-parallel-e2e');
  const implementation = scrum.dagTasks.some(task => task.id === 'task-06-unit-tests-100-coverage');
  return {
    planningOnly: true,
    executionEntrypoint: 'bin/evidence-gated-orchestrator.ts',
    prompt,
    scrumMeetingId: scrum.meetingId,
    top15StrategiesEnabled: [...TOP_15_SWARM_STRATEGIES],
    waves,
    offloadSummary: {
      totalTasks: scrum.offloadMetrics.totalTasks,
      opencodeDeepseekTasks: scrum.offloadMetrics.opencodeDeepseekTasks,
      frontierTriadTasks: scrum.offloadMetrics.frontierTasks,
      offloadRatio: scrum.offloadMetrics.offloadPercentage / 100,
    },
    finishLineChecklist: {
      unitCoverageTarget: '100%',
      e2eEngine: '@cloudflare/playwright (Cloudflare Browser Run)',
      e2eBreakpoints: browser ? [375, 390, 768, 1024, 1280, 1920] : [],
      gitTargetBranch: 'main',
      cloudflareDeployAndDomainVerify: implementation,
      triadSync: implementation ? ['heymegabyte/agent-skills', 'heymegabyte/install.doctor', 'heymegabyte/theme.tools'] : [],
    },
  };
}

if (isCliEntrypoint(import.meta.url)) {
  const prompt = process.argv.slice(2).join(' ') || 'Build full SaaS feature with plugin catalog, settings, and Cloudflare Browser Run E2E';
  console.log(JSON.stringify(planMultiSwarmExecution(prompt), null, 2));
}
