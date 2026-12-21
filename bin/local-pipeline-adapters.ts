import { type BigIntStats, realpathSync, statSync } from 'node:fs';
import type { PipelineAdapters, PipelineInput } from './evidence-gated-orchestrator.ts';
import type { ProviderLauncher } from './evidence-gated-deliberation.ts';
import { createLocalClaudeDeliberation } from './local-claude-deliberation.ts';
import { createLocalCodexDeliberation, createLocalCodexResearch } from './local-codex-deliberation.ts';
import { createLocalDeliveryEvidence } from './local-delivery-evidence.ts';
import { createLocalDevelopmentRecovery } from './local-development-recovery.ts';
import { createLocalDevelopmentIntegration } from './local-development-integration.ts';
import { createDetachedDevelopmentWorktree } from './local-development-worktree.ts';
import { materializeLocalOpenSpec } from './local-openspec-materializer.ts';
import { createLocalSliceSkillRouter } from './local-slice-skill-router.ts';
import { createModelDeliveryVerification, deliveryVerdictSchema } from './model-delivery-verification.ts';
import { createModelImprovementReview } from './model-improvement-review.ts';
import { createModelOpenSpecCompiler } from './model-openspec-compiler.ts';
import { createModelOpenSpecPlanner } from './model-openspec-planner.ts';
import { createApprovedProcessAdapter, type ProcessAdapterOptions } from './swarm-execution-kernel.ts';

type CompilerOptions = Parameters<typeof createModelOpenSpecCompiler>[0];
type VerificationOptions = Parameters<typeof createModelDeliveryVerification>[0];
type ImprovementOptions = Parameters<typeof createModelImprovementReview>[0];
type LocalEvidenceOptions = Parameters<typeof createLocalDeliveryEvidence>[0];

function pinWorktreeRoot(configuredRoot: string): () => string {
  if (typeof configuredRoot !== 'string' || !configuredRoot.trim()) {
    throw new Error('Worktree root must be a nonblank path');
  }
  let canonicalRoot: string;
  let identity: BigIntStats;
  try {
    canonicalRoot = realpathSync(configuredRoot);
    identity = statSync(canonicalRoot, { bigint: true });
  } catch (cause) {
    const code = (cause as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') {
      throw new Error(`Worktree root does not exist: ${configuredRoot}`, { cause });
    }
    if (code === 'ENOTDIR') {
      throw new Error(`Worktree root is not a directory: ${configuredRoot}`, { cause });
    }
    throw new Error(`Cannot validate worktree root: ${configuredRoot}`, { cause });
  }
  if (!identity.isDirectory()) {
    throw new Error(`Worktree root is not a directory: ${configuredRoot}`);
  }
  // Follow a configured alias once. A new directory at the same path is not approved.
  return () => {
    const current = statSync(canonicalRoot, { bigint: true });
    if (current.dev !== identity.dev || current.ino !== identity.ino || realpathSync(canonicalRoot) !== canonicalRoot) {
      throw new Error(`Worktree root changed after approval: ${canonicalRoot}`);
    }
    return canonicalRoot;
  };
}

export function createLocalPipelineAdapters(input: PipelineInput, host: {
  skillsRoot: string;
  worktreeRoot: string;
  codexExecutable: string;
  claudeSubscriptionLauncher: string;
  claudeReviewTimeoutMs?: number;
  researchReuseMs?: number;
  approveChanges: CompilerOptions['approve'];
  assignArchitect: PipelineAdapters['assignArchitect'];
  process: Omit<ProcessAdapterOptions, 'checkout' | 'safeWorktreeRoots' | 'createWorktree' | 'integrate' | 'preserveForRecovery'>
    & Pick<Partial<ProcessAdapterOptions>, 'integrate' | 'preserveForRecovery'>;
  disclosure: Omit<LocalEvidenceOptions, 'checkout'>;
  reviewers: VerificationOptions['families'];
  reviewContext?: VerificationOptions['evidence'];
  reuseProposalRoots?: PipelineAdapters['reuseProposalRoots'];
  improvements?: Omit<ImprovementOptions, 'provider'>;
  additionalProvider?: ProviderLauncher;
  schedulerOptions?: PipelineAdapters['schedulerOptions'];
}): PipelineAdapters {
  const approvedRoot = pinWorktreeRoot(host.worktreeRoot);
  const { checkout } = input;
  const codexOptions = { checkout, executable: host.codexExecutable };
  const claudeOptions = { checkout, subscriptionLauncher: host.claudeSubscriptionLauncher };
  const codex = createLocalCodexDeliberation(codexOptions);
  const claude = createLocalClaudeDeliberation(claudeOptions);
  const claudeReview = createLocalClaudeDeliberation({
    ...claudeOptions, timeoutMs: host.claudeReviewTimeoutMs, jsonSchema: deliveryVerdictSchema,
  });
  const provider: ProviderLauncher = (family, prompt) => {
    if (family === 'codex') return codex(family, prompt);
    if (family === 'claude') return claude(family, prompt);
    if (!host.additionalProvider) throw new Error(`No approved local deliberation rail for ${family}`);
    return host.additionalProvider(family, prompt);
  };
  const evidence = createLocalDeliveryEvidence({ ...host.disclosure, checkout });
  return {
    provider,
    research: createLocalCodexResearch({ ...codexOptions, reuseEvidenceMs: host.researchReuseMs }),
    routeSliceSkills: createLocalSliceSkillRouter(host.skillsRoot),
    assignArchitect: host.assignArchitect,
    compileOpenSpec: createModelOpenSpecCompiler({
      plan: createModelOpenSpecPlanner((assignment, prompt) => {
        if (assignment.architectFamily === 'antigravity') throw new Error('Local compilation requires a supported architect rail');
        return provider(assignment.architectFamily, prompt);
      }),
      approve: host.approveChanges,
      materialize: materializeLocalOpenSpec,
    }),
    scheduler: createApprovedProcessAdapter({
      ...host.process, checkout,
      // The scheduler reads these roots again before each worktree callback.
      get safeWorktreeRoots() { return [approvedRoot()]; },
      integrate: host.process.integrate ?? createLocalDevelopmentIntegration(checkout),
      preserveForRecovery: host.process.preserveForRecovery ?? createLocalDevelopmentRecovery(checkout),
      async createWorktree(_node, base, prerequisites) {
        if (!base) throw new Error('Local OpenSpec worker requires a frozen base revision');
        return createDetachedDevelopmentWorktree(checkout, approvedRoot, base, prerequisites);
      },
    }),
    verify: createModelDeliveryVerification({
      provider: (family, prompt) => family === 'claude' ? claudeReview(family, prompt) : provider(family, prompt),
      families: host.reviewers,
      async evidence(job) {
        const source = await evidence(job);
        const context = await host.reviewContext?.(job);
        return { ...source, ...Object.fromEntries(Object.entries(context ?? {}).map(([key, value]) => [`host:${key}`, value])) };
      },
    }),
    reuseProposalRoots: host.reuseProposalRoots,
    schedulerOptions: host.schedulerOptions,
    refreshImprovements: host.improvements ? createModelImprovementReview({ ...host.improvements, provider }) : undefined,
  };
}
