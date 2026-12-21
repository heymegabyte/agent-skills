#!/usr/bin/env node
// Advisory dependency waves for prompt hydration. Execution is owned by the evidence-gated coordinator.
import { conveneScrumQuorum, type DagTaskNode, type SwarmHarness } from './scrum-deliberation-quorum.ts';
import { validateOwnershipGraph } from './swarm-execution-kernel.ts';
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
  executionEvidence: { resourcesReserved: false; workersLaunched: false; releaseAuthorized: false };
  /** Legacy name for planning checks, independent of actual execution. */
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
  '1. Confirm request scope',
  '2. Research affected workflows',
  '3. Select relevant reviewers',
  '4. Check provider capabilities',
  '5. Define change ownership',
  '6. Route bounded implementation',
  '7. Verify worktree ownership',
  '8. Reserve runtime resources',
  '9. Review critical changes independently',
  '10. Preserve ownership through verification',
  '11. Verify shared library ownership',
  '12. Plan browser journeys',
  '13. Check integration boundaries',
  '14. Keep documentation aligned',
  '15. Verify authorized releases',
];

// Process each dependency once. A wave is a planning aid, never a launch receipt.
export function dependencyWaves<T extends { id: string; dependsOn: string[] }>(tasks: T[]): T[][] {
  const pending = new Map<string, number>();
  const children = new Map<string, T[]>();
  for (const task of tasks) {
    if (!task.id.trim() || task.id.trim() !== task.id || pending.has(task.id)) throw new Error(`Invalid or duplicate task ID: ${task.id}`);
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

// Compare conservative portable prefixes while keeping original spellings in the plan.
function ownershipPrefix(value: string): string {
  const path = value.replace(/\/(?:\*\*)?$/, '');
  const segments = path.normalize('NFC').toLowerCase().split('/');
  if (/[\\:*?\x00-\x1f\x7f]/.test(path) ||
      segments.some(part => !part || part !== part.trim() || ['.', '..', '.git'].includes(part))) {
    throw new Error('Expected a repository-relative ownership path');
  }
  return segments.join('/');
}

export function compileSwarmWaves(tasks: DagTaskNode[]): SwarmWave[] {
  const waves = dependencyWaves(tasks);
  validateOwnershipGraph(tasks.map(task => {
    if (task.planningOnly !== true) throw new Error('Expected planning-only tasks');
    return { id: task.id, dependsOn: task.dependsOn, ownedPaths: task.ownedFiles.map(ownershipPrefix) };
  }));
  return waves.map((ready, index) => {
    const slots = new Set<string>();
    const ports = new Set<number>();
    const parallelWorkers = ready.map(task => {
      if (!/^[a-zA-Z0-9_-]+$/.test(task.worktreeSlot) || slots.has(task.worktreeSlot.toLowerCase())) {
        throw new Error(`Missing or duplicate worktree slot for ${task.id}`);
      }
      if (!Number.isInteger(task.portLease) || task.portLease < 1 || task.portLease > 65535 || ports.has(task.portLease)) {
        throw new Error(`Invalid or duplicate port lease for ${task.id}`);
      }
      slots.add(task.worktreeSlot.toLowerCase());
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
  if (!prompt.trim()) throw new Error('A nonempty planning request is required');
  const scrum = conveneScrumQuorum(prompt, missingSurfaces);
  const waves = compileSwarmWaves(scrum.dagTasks);
  const browser = scrum.dagTasks.some(task => task.id === 'task-07-cloudflare-browser-run-parallel-e2e');
  return {
    planningOnly: true,
    executionEntrypoint: 'bin/evidence-gated-orchestrator.ts',
    prompt,
    scrumMeetingId: scrum.meetingId,
    executionEvidence: { resourcesReserved: false, workersLaunched: false, releaseAuthorized: false },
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
      cloudflareDeployAndDomainVerify: false,
      triadSync: [],
    },
  };
}

if (isCliEntrypoint(import.meta.url)) {
  const prompt = process.argv.slice(2).join(' ');
  if (!prompt.trim()) {
    console.error('Usage: node bin/multi-swarm-orchestrator.ts <planning request>');
    process.exitCode = 2;
  } else {
    console.log(JSON.stringify(planMultiSwarmExecution(prompt), null, 2));
  }
}
