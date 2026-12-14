#!/usr/bin/env node
/**
 * Prepare a routing summary for supplied candidates and validate each requested change.
 * Issue reconciliation defaults to preview. The summary does not persist extracted content.
 */
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  syncChangeToPaperclip,
  validateOpenSpecChange,
  type OpenSpecValidationResult,
} from './openspec-paperclip-sync.ts';

export interface TriadSyncTarget {
  repoPath: string;
  repoName: string;
  changeId: string;
}

export interface AgentWindowExtractionInput {
  prompt: string;
  extractedPreferences?: string[];
  siteCodeCandidates?: string[];
  systemCodeCandidates?: string[];
}

export interface TriadMeaningExtractionReceipt {
  executedInParallel: false;
  extractedAt: string;
  minimumPromptAssumption: string;
  destinations: {
    agentSkills: {
      repo: 'heymegabyte/agent-skills';
      domain: 'AI skills, rules, agent master prompts & multi-swarm orchestration';
      minimumPromptCompletenessRule: string;
      extractedLessons: string[];
    };
    themeTools: {
      repo: 'heymegabyte/theme.tools';
      domain: 'Site & app code across 28 canonical @theme.tools/* libraries (thin-shell consumers)';
      extractedComponentsAndEngines: string[];
    };
    installDoctor: {
      repo: 'heymegabyte/install.doctor';
      domain: 'System & host code, dotfiles, lazy CLI shims (cnf-build-shims) & provisioning';
      extractedSystemConfigs: string[];
    };
  };
}

export const DEFAULT_TRIAD_TARGETS: TriadSyncTarget[] = [
  {
    repoPath: '/Users/Apple/emdash/repositories/agent-skills',
    repoName: 'agent-skills',
    changeId: 'hyper-saturated-multi-swarm-hydration',
  },
  {
    repoPath: '/Users/Apple/emdash/repositories/install.doctor',
    repoName: 'install.doctor',
    changeId: 'triad-convergence-langfuse-resilience',
  },
  {
    repoPath: '/Users/Apple/emdash/repositories/theme.tools',
    repoName: 'theme.tools',
    changeId: 'widget-micro-loop-convergence-and-visual-states',
  },
];

export async function extractAndRouteEndOfRoundMeaning(
  input: AgentWindowExtractionInput,
): Promise<TriadMeaningExtractionReceipt> {
  return {
    executedInParallel: false,
    extractedAt: new Date().toISOString(),
    minimumPromptAssumption:
      'Capture evidence-backed reuse so future requests need less repeated context.',
    destinations: {
      agentSkills: {
        repo: 'heymegabyte/agent-skills',
        domain: 'AI skills, rules, agent master prompts & multi-swarm orchestration',
        minimumPromptCompletenessRule: 'Retain transferable procedures supported by verified work.',
        extractedLessons: [...(input.extractedPreferences ?? [])],
      },
      themeTools: {
        repo: 'heymegabyte/theme.tools',
        domain:
          'Site & app code across 28 canonical @theme.tools/* libraries (thin-shell consumers)',
        extractedComponentsAndEngines: [...(input.siteCodeCandidates ?? [])],
      },
      installDoctor: {
        repo: 'heymegabyte/install.doctor',
        domain: 'System & host code, dotfiles, lazy CLI shims (cnf-build-shims) & provisioning',
        extractedSystemConfigs: [...(input.systemCodeCandidates ?? [])],
      },
    },
  };
}

export async function runParallelTriadSync(
  targets: TriadSyncTarget[] = DEFAULT_TRIAD_TARGETS,
  options: { dryRun?: boolean; prompt?: string } = {},
): Promise<{
  ok: boolean;
  extraction: TriadMeaningExtractionReceipt;
  syncResults: Array<{
    target: TriadSyncTarget;
    validation: OpenSpecValidationResult;
    sync: ReturnType<typeof syncChangeToPaperclip>;
  }>;
}> {
  const [extraction, syncResults] = await Promise.all([
    extractAndRouteEndOfRoundMeaning({
      prompt: options.prompt ?? 'End-of-round parallel triad meaning & preference extraction',
    }),
    Promise.all(
      targets.map(async (target) => {
        const validation = validateOpenSpecChange(
          target.repoPath,
          target.changeId,
          target.repoName,
        );
        const sync = syncChangeToPaperclip(validation, { dryRun: options.dryRun ?? true });
        return { target, validation, sync };
      }),
    ),
  ]);

  const ok =
    syncResults.length > 0 &&
    syncResults.every(({ sync }) =>
      options.dryRun === false ? sync.synced : sync.action === 'dry-run',
    );
  return { ok, extraction, syncResults };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dryRun = process.argv.includes('--dry-run') || !process.argv.includes('--live');
  const promptArg = process.argv
    .slice(2)
    .filter((a) => !a.startsWith('--'))
    .join(' ');
  runParallelTriadSync(DEFAULT_TRIAD_TARGETS, { dryRun, prompt: promptArg })
    .then((results) => {
      console.log(JSON.stringify(results, null, 2));
      if (!results.ok) process.exitCode = 1;
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
