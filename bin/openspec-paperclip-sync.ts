#!/usr/bin/env node
/**
 * @file bin/openspec-paperclip-sync.ts
 * @description Validates OpenSpec changes across the canonical triad (`agent-skills`, `install.doctor`,
 * `theme.tools`) and any other repository, checks declared architect labels (`claude`, `codex`,
 * `gemini` or `antigravity`), and creates or updates the linked Paperclip issue with
 * direct GitHub deep links to the OpenSpec files.
 */

import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { parseArgs } from 'node:util';
import { isCliEntrypoint } from './cli-entrypoint.ts';

import { checklist, prose, readTasks } from './paperclip-items.mjs';
import { buildReconciliationPlan } from './paperclip-reconciliation.ts';

export interface OpenSpecValidationResult {
  repoName: string;
  repoPath: string;
  changeId: string;
  changeDir: string;
  valid: boolean;
  architect: string;
  errors: string[];
  title: string;
  itemRefs: string[];
  completedTasks: number;
  totalTasks: number;
  deepLinks: {
    folderUrl: string;
    proposalUrl: string;
    designUrl: string;
    tasksUrl: string;
  };
}

export interface PaperclipProjectMapping {
  projectId: string;
  githubRepo: string;
  defaultBranch: string;
  defaultAssigneeAgentId?: string;
  goalId?: string;
}

export const PAPERCLIP_COMPANY_ID = '72408921-0094-4ffb-b4f4-f24db9026191';

export const PAPERCLIP_SPECIALIST_AGENTS = {
  ceo: '48b44790-8e8a-44ca-8989-e871d41b51e5',
  architect: 'a6e94825-1999-4b5f-ad32-a94d5354db0d',
  releaseManager: 'ef69998f-9aae-4118-a28e-dae33194ba31',
  fullStackEngineer: 'f31cfcda-a979-436e-8652-ce159f2ce50f',
  devSecOps: '9d8e9630-d9a2-4b05-97cf-c85a3b6b81ad',
  finOps: '9e11de6b-c27d-4159-86dd-487be0c51e1c',
  appSec: '59f8d581-168e-4013-92a2-53f6288d3bcd',
  qaVerification: 'f299bd09-55b8-46b2-bcf0-0cd832a20591',
  a11yAuditor: 'f75dd55c-e2c0-491f-981b-85e3947f5960',
  sre: '4ac23ce6-e37f-473d-834e-48b6bf824f3f',
  swarmDispatcher: '60c08948-5f59-4ffe-bde3-19dc26074404',
} as const;

export const CANONICAL_PROJECT_MAP: Record<string, PaperclipProjectMapping> = {
  'agent-skills': {
    projectId: '78ac0baa-b2fd-4f0d-9e25-845192da5d50',
    githubRepo: 'heymegabyte/agent-skills',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.architect,
  },
  'aidl.ink': {
    projectId: '841720fe-9c58-48d4-be52-5fe13c2e244a',
    githubRepo: 'heymegabyte/aidl.ink',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'apply.help': {
    projectId: 'f63a2308-6e29-4b4d-83c3-ac091852552c',
    githubRepo: 'heymegabyte/apply.help',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'bricklabor.com': {
    projectId: '84de4701-e828-4a14-a600-9e711e175f12',
    githubRepo: 'heymegabyte/bricklabor.com',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'browse.computer': {
    projectId: '79275e21-9611-4687-891c-828a8686de80',
    githubRepo: 'heymegabyte/browse.computer',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'browse.tools': {
    projectId: '3a8a8231-a8b4-4b68-9063-4a08c752abf7',
    githubRepo: 'heymegabyte/browse.tools',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'bz.rocks': {
    projectId: 'df4c3302-1690-4951-9ab1-3b8f64cbfbf4',
    githubRepo: 'heymegabyte/bz.rocks',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'cloudflare-os': {
    projectId: 'fb0c0d74-7cf0-4be1-b85d-b7f3377ee873',
    githubRepo: 'heymegabyte/cloudflare-os',
    defaultBranch: 'megabyte-os',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.devSecOps,
  },
  'coolify-host-config': {
    projectId: '06cac3a3-07bf-4dbf-bed3-983cea443afd',
    githubRepo: 'heymegabyte/coolify-host-config',
    defaultBranch: 'master',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.devSecOps,
  },
  'coolify.megabyte.space': {
    projectId: '748ffb9c-d8fb-4143-afe7-80c5a1e2e716',
    githubRepo: 'heymegabyte/coolify.megabyte.space',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.devSecOps,
  },
  'crawl.cheap': {
    projectId: '222219b5-8aef-4e30-b8c4-8f68a07c88b8',
    githubRepo: 'heymegabyte/crawl.cheap',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'deskl.ink': {
    projectId: '9c02cb98-c85c-4422-9971-4d8365154ea7',
    githubRepo: 'heymegabyte/deskl.ink',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'desktop.management': {
    projectId: '58ad9525-d817-4b1f-8b3b-978ad96a01b6',
    githubRepo: 'heymegabyte/desktop.management',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.devSecOps,
  },
  'desktop.tools': {
    projectId: '10d31e5d-4386-4fc9-baf5-cd01356b36e8',
    githubRepo: 'heymegabyte/desktop.tools',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.devSecOps,
  },
  'fundl.ink': {
    projectId: '6c03c9a9-2240-45a3-b203-ae749f1b3f59',
    githubRepo: 'heymegabyte/fundl.ink',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'ghost.claims': {
    projectId: '53515a67-7fda-4677-9cec-c7cee26e8dbe',
    githubRepo: 'heymegabyte/ghost.claims',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'gitl.ink': {
    projectId: 'f3bed131-4368-4fe2-a2f5-2ba23c9f7d78',
    githubRepo: 'heymegabyte/gitl.ink',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'grafana.megabyte.space': {
    projectId: '4f71e260-2d37-4ab2-8455-831b129ee4d1',
    githubRepo: 'heymegabyte/grafana.megabyte.space',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.devSecOps,
  },
  'health.megabyte.space': {
    projectId: 'c8ba0763-5360-4da8-8fa0-dfdc0425af75',
    githubRepo: 'heymegabyte/health.megabyte.space',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.devSecOps,
  },
  'homebrew-tap': {
    projectId: 'f8b723c1-900d-4ae8-9e5c-72e206056c2c',
    githubRepo: 'heymegabyte/homebrew-tap',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.devSecOps,
  },
  'inboxl.ink': {
    projectId: '004b5758-56b5-4954-a494-9a1671a9f148',
    githubRepo: 'heymegabyte/inboxl.ink',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'inbox.vision': {
    projectId: '6da99bad-8ec4-437d-8eb4-bc9681372aa6',
    githubRepo: 'heymegabyte/inbox.vision',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'indie-music-toolkit': {
    projectId: '0915b236-3eb3-46c7-94d5-6f7657c0e97d',
    githubRepo: 'heymegabyte/indie-music-toolkit',
    defaultBranch: 'master',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'install.doctor': {
    projectId: 'd97b0204-ca63-4117-b469-2fe0f2470d18',
    githubRepo: 'heymegabyte/install.doctor',
    defaultBranch: 'master',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.devSecOps,
  },
  'legion.megabyte.space': {
    projectId: 'd87802d3-48b3-442a-998c-720951c119db',
    githubRepo: 'heymegabyte/legion.megabyte.space',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.devSecOps,
  },
  'lonemountainglobal.com': {
    projectId: 'a871c370-37ff-4400-a5f2-cb306228c881',
    githubRepo: 'heymegabyte/lonemountainglobal.com',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'megabyte.space': {
    projectId: '42db4e14-103e-458a-bc67-0fdb100bf2bb',
    githubRepo: 'heymegabyte/megabyte.space',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.devSecOps,
  },
  'michael.megabyte.space': {
    projectId: '5dcfc425-cedd-4cde-8f15-22932787d6f2',
    githubRepo: 'heymegabyte/michael.megabyte.space',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'mission.megabyte.space': {
    projectId: '0ea2c70f-2075-49bd-82b6-9bc13dc1f106',
    githubRepo: 'heymegabyte/mission.megabyte.space',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'musicblobs.com': {
    projectId: '508563c5-7a7f-4bc9-adff-76ea50c0e819',
    githubRepo: 'heymegabyte/musicblobs.com',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'njsk.org': {
    projectId: 'dbcb34ca-1859-4e86-937b-d18f51125ff8',
    githubRepo: 'heymegabyte/njsk.org',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'omen.megabyte.space': {
    projectId: '8684ed28-427b-46e2-a93a-dda84d1df397',
    githubRepo: 'heymegabyte/omen.megabyte.space',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.devSecOps,
  },
  'oneprompt.site': {
    projectId: '0f201683-57c7-481d-bd76-f8ba2a5f1217',
    githubRepo: 'heymegabyte/oneprompt.site',
    defaultBranch: 'master',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'pdf.kitchen': {
    projectId: '6614b0b0-eb38-489a-8afa-f9d5cca9dde4',
    githubRepo: 'heymegabyte/pdf.kitchen',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'projectsites.dev': {
    projectId: 'a4fef1e2-928e-4fb7-8386-a0700f017e29',
    githubRepo: 'heymegabyte/projectsites.dev',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'proxmox.megabyte.space': {
    projectId: '74cd0675-8f2b-4498-a180-2db650e3f92f',
    githubRepo: 'heymegabyte/proxmox.megabyte.space',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.devSecOps,
  },
  'pulse.megabyte.space': {
    projectId: 'c268c1fc-ee59-47ad-b48e-cfedb0c51df4',
    githubRepo: 'heymegabyte/pulse.megabyte.space',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.devSecOps,
  },
  'skillsl.ink': {
    projectId: 'ffed712e-f13f-4208-83a6-e8d4cebc118a',
    githubRepo: 'heymegabyte/skillsl.ink',
    defaultBranch: 'backup-pre-reformat-20260517',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.architect,
  },
  'soupl.ink': {
    projectId: 'e180a9bd-81f8-45e2-b28d-899825f1d119',
    githubRepo: 'heymegabyte/soupl.ink',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'status.megabyte.space': {
    projectId: '0bf39274-4830-4b26-99b4-69fcf810ad7f',
    githubRepo: 'heymegabyte/status.megabyte.space',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.devSecOps,
  },
  'swarml.ink': {
    projectId: 'd41a3978-110c-4526-bbe4-8660d7c539f7',
    githubRepo: 'heymegabyte/swarml.ink',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.ceo,
  },
  'template.projectsites.dev': {
    projectId: '2bbb463d-f267-4850-aaf3-f740f4549d5d',
    githubRepo: 'heymegabyte/template.projectsites.dev',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'thebestsites.com': {
    projectId: '7f8a6248-d42e-4ef1-8989-4d35f9db7dc5',
    githubRepo: 'heymegabyte/thebestsites.com',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'theme.tools': {
    projectId: '298e1246-6c20-4c47-be16-19a1722d4fd2',
    githubRepo: 'heymegabyte/theme.tools',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.architect,
  },
  'tomy.house': {
    projectId: '14c02ee0-d0b8-4c37-91de-93e8b1ae0642',
    githubRepo: 'heymegabyte/tomy.house',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'ubuntu.megabyte.space': {
    projectId: '029cff3f-2ceb-4795-b55d-5bd8d0b6cf29',
    githubRepo: 'ProfessorManhattan/ubuntu.megabyte.space',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.devSecOps,
  },
  'videoblobs.com': {
    projectId: 'b1b8faa9-3b83-403d-b82a-67240e2510dc',
    githubRepo: 'heymegabyte/videoblobs.com',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer,
  },
  'zen.megabyte.space': {
    projectId: '3059aed5-f730-422e-917e-ce21e2868f08',
    githubRepo: 'heymegabyte/zen.megabyte.space',
    defaultBranch: 'main',
    defaultAssigneeAgentId: PAPERCLIP_SPECIALIST_AGENTS.devSecOps,
  },
};

export function resolveSpecialistAssigneeAgentId(result: OpenSpecValidationResult): string {
  const haystack = `${result.changeId} ${result.title}`.toLowerCase();
  if (/\b(publish|registry|nexus|release|changeset|semver)\b/.test(haystack)) {
    return PAPERCLIP_SPECIALIST_AGENTS.releaseManager;
  }
  if (/\b(finops|quota|billing|wallet|spend|cost|runway)\b/.test(haystack)) {
    return PAPERCLIP_SPECIALIST_AGENTS.finOps;
  }
  if (/\b(security|cve|secret|trivy|semgrep|authz)\b/.test(haystack)) {
    return PAPERCLIP_SPECIALIST_AGENTS.appSec;
  }
  if (/\b(proxmox|coolify|systemd|workstation|ubuntu|omen|zen|legion|grafana)\b/.test(haystack)) {
    return PAPERCLIP_SPECIALIST_AGENTS.devSecOps;
  }
  if (/\b(widget|oklch|16-state|micro-loop|storybook|spartan|shadcn|ui)\b/.test(haystack)) {
    return PAPERCLIP_SPECIALIST_AGENTS.fullStackEngineer;
  }
  return (
    CANONICAL_PROJECT_MAP[result.repoName]?.defaultAssigneeAgentId ??
    PAPERCLIP_SPECIALIST_AGENTS.architect
  );
}

const ALLOWED_FRONTIER_ARCHITECTS = new Set([
  'claude',
  'claude-code',
  'codex',
  'antigravity',
  'gemini',
]);

// This validates the registration inputs only. Authority checks belong to the assignment validator.
export function validateOpenSpecChange(
  repoPath: string,
  changeId: string,
  repoNameOverride?: string,
): OpenSpecValidationResult {
  const rawBaseName = repoNameOverride ?? path.basename(path.resolve(repoPath));
  const repoName =
    rawBaseName === 'heymegabyte-agent-skills' || rawBaseName === '.agentskills'
      ? 'agent-skills'
      : rawBaseName;
  const mapping = Object.hasOwn(CANONICAL_PROJECT_MAP, repoName)
    ? CANONICAL_PROJECT_MAP[repoName]!
    : {
        projectId: '',
        githubRepo: `heymegabyte/${repoName}`,
        defaultBranch: 'main',
      };
  const changeDir = path.join(repoPath, 'openspec', 'changes', changeId);
  const errors: string[] = [];

  const safeName = /^[A-Za-z0-9][A-Za-z0-9_.-]*$/;
  const validPath = safeName.test(changeId) && safeName.test(repoName);
  if (!validPath) errors.push('Expected repository and change names without path components');
  function artifact(file: string): string {
    if (!validPath) return '';
    const filename = path.join(changeDir, file);
    try {
      if (fs.statSync(filename).isFile()) {
        const body = prose(fs.readFileSync(filename, 'utf8'));
        if (body.trim()) return body;
      }
    } catch {
      // Record the failed artifact without exposing its contents.
    }
    errors.push(`Missing or empty OpenSpec artifact: ${file}`);
    return '';
  }
  const proposal = artifact('proposal.md');
  const design = artifact('design.md');
  let items = new Map<string, boolean>();
  if (validPath) {
    try {
      items = checklist(readTasks(repoPath, changeId), repoName, changeId);
    } catch (error) {
      errors.push(error instanceof Error && !('code' in error)
        ? error.message : 'Missing or unsafe OpenSpec artifact: tasks.md');
    }
  }
  const title = proposal.match(/^#[ \t]+(.+)$/m)?.[1]?.trim() || `${repoName}: ${changeId}`;
  const declarations = new Set<string>();
  for (const source of [proposal, design]) {
    for (const match of source.matchAll(/^[ \t]*(?:>[ \t]*)?\*\*Architect:\*\*[ \t]*(.*)$/gim)) {
      const label = match[1]
        .trim()
        .toLowerCase()
        .replace(/\s+\(hydrated frontier context — non-opencode spec\)$/, '');
      if (/\b(opencode|deepseek)\b/.test(label)) {
        errors.push('Forbidden OpenSpec Architect. NEVER opencode or DeepSeek.');
      } else if (
        !label ||
        !label.split(/[\s,/|]+/).every((token) => ALLOWED_FRONTIER_ARCHITECTS.has(token))
      ) {
        errors.push('Unrecognized OpenSpec Architect declaration');
      } else {
        declarations.add(label);
      }
    }
  }
  const architect = [...declarations].join(' / ') || 'undeclared';
  const totalTasks = items.size;
  const completedTasks = [...items.values()].filter(Boolean).length;

  const baseBlobUrl = `https://github.com/${mapping.githubRepo}/blob/${mapping.defaultBranch}/openspec/changes/${changeId}`;
  const baseTreeUrl = `https://github.com/${mapping.githubRepo}/tree/${mapping.defaultBranch}/openspec/changes/${changeId}`;

  return {
    repoName,
    repoPath,
    changeId,
    changeDir,
    valid: errors.length === 0,
    architect,
    errors,
    title,
    itemRefs: [...items.keys()],
    completedTasks,
    totalTasks,
    deepLinks: {
      folderUrl: baseTreeUrl,
      proposalUrl: `${baseBlobUrl}/proposal.md`,
      designUrl: `${baseBlobUrl}/design.md`,
      tasksUrl: `${baseBlobUrl}/tasks.md`,
    },
  };
}

/**
 * Formats the Paperclip issue title, governance fields, and markdown body with OpenSpec deep links.
 */
export function buildPaperclipIssuePayload(result: OpenSpecValidationResult): {
  marker: string;
  title: string;
  description: string;
  status: 'todo';
  assigneeAgentId: string;
  reviewPolicy: 'not_creator';
  reviewerAgentIds: readonly string[];
  approverAgentIds: readonly string[];
  watchdogAgentId: string;
} {
  if (!result.valid || !result.itemRefs?.length) throw new Error('Verified OpenSpec items required');
  const marker = `[openspec:${result.repoName}:${result.changeId}]`;
  const cleanHeading = result.title.replace(/^Proposal:\s*/i, '').trim();
  const title = `${marker} ${cleanHeading}`;
  const assigneeAgentId = resolveSpecialistAssigneeAgentId(result);
  const reviewerAgentIds = [
    PAPERCLIP_SPECIALIST_AGENTS.qaVerification,
    PAPERCLIP_SPECIALIST_AGENTS.appSec,
    PAPERCLIP_SPECIALIST_AGENTS.a11yAuditor,
  ].filter((id) => id !== assigneeAgentId);
  const approverAgentIds = [
    PAPERCLIP_SPECIALIST_AGENTS.architect,
    PAPERCLIP_SPECIALIST_AGENTS.releaseManager,
    PAPERCLIP_SPECIALIST_AGENTS.ceo,
  ].filter((id) => id !== assigneeAgentId);
  const watchdogAgentId =
    assigneeAgentId === PAPERCLIP_SPECIALIST_AGENTS.sre
      ? PAPERCLIP_SPECIALIST_AGENTS.swarmDispatcher
      : PAPERCLIP_SPECIALIST_AGENTS.sre;

  const description = [
    `## OpenSpec Convergence Task — \`${result.repoName}\``,
    '',
    `- **Change ID:** \`${result.changeId}\``,
    `- **Declared Architect:** \`${result.architect}\` (metadata only, assignment unverified)`,
    `- **Suggested Specialist Agent:** \`${assigneeAgentId}\``,
    `- **Suggested Reviewers (\`review_policy = not_creator\`):** \`${reviewerAgentIds.join('`, `')}\``,
    `- **Suggested Approvers:** \`${approverAgentIds.join('`, `')}\``,
    `- **Suggested Watchdog:** \`${watchdogAgentId}\``,
    `- **Checklist:** **${result.completedTasks} / ${result.totalTasks}** items checked`,
    `- **OpenSpec Directory:** [${result.repoName}/openspec/changes/${result.changeId}](${result.deepLinks.folderUrl})`,
    `- **Proposal:** [proposal.md](${result.deepLinks.proposalUrl})`,
    `- **Architecture Design:** [design.md](${result.deepLinks.designUrl})`,
    `- **Implementation Tasks:** [tasks.md](${result.deepLinks.tasksUrl})`,
    '',
    ...result.itemRefs,
    '',
    '### Scope and verification',
    '',
    '- Follow the linked scope, current repository policy and explicit authorization. Use the default branch unless directed otherwise.',
    '- Registration grants no new authority to merge, publish, deploy or send messages.',
    '- Require delivery evidence for the requested outcome before closing this issue. Checked tasks alone record progress.',
  ].join('\n');

  return {
    marker,
    title,
    description,
    status: 'todo',
    assigneeAgentId,
    reviewPolicy: 'not_creator',
    reviewerAgentIds,
    approverAgentIds,
    watchdogAgentId,
  };
}

export interface ExistingPaperclipIssueItem {
  readonly goalId?: string | null;
  readonly hiddenAt?: string | null;
  readonly id: string;
  readonly title: string;
  readonly description?: string | null;
  readonly status?: string;
  readonly createdAt?: string;
}

/**
 * Deterministically deduplicates existing Paperclip issues matching `marker` (`[openspec:<repo>:<changeId>]`),
 * selecting the earliest canonical issue and preserving any human-authored notes appended below
 * `<!-- HUMAN_NOTES_START -->`.
 */
export function deduplicatePaperclipIssuesByMarker(
  items: readonly ExistingPaperclipIssueItem[],
  marker: string,
  generatedDescription: string,
): {
  readonly canonicalIssue: ExistingPaperclipIssueItem | null;
  readonly duplicateIssueIds: readonly string[];
  readonly mergedDescription: string;
} {
  const matches = items.filter(
    (item) => item.title === marker || item.title.startsWith(marker + ' '),
  );
  if (matches.length === 0) {
    return {
      canonicalIssue: null,
      duplicateIssueIds: [],
      mergedDescription: generatedDescription,
    };
  }
  const sorted = [...matches].sort((a, b) => {
    const rank = (value?: string) => {
      const time = Date.parse(value ?? '');
      return Number.isFinite(time) ? time : Infinity;
    };
    const aTime = rank(a.createdAt);
    const bTime = rank(b.createdAt);
    if (aTime !== bTime) return aTime - bTime;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
  const canonical = sorted[0]!;
  const duplicateIssueIds = [...new Set(sorted.map((d) => d.id))].filter(
    (id) => id !== canonical.id,
  );

  let mergedDescription = generatedDescription;
  if (typeof canonical.description === 'string') {
    const humanMarker = '<!-- HUMAN_NOTES_START -->';
    const idx = canonical.description.indexOf(humanMarker);
    if (idx !== -1) {
      const preservedHumanNotes = canonical.description.slice(idx);
      mergedDescription = `${generatedDescription}\n\n${preservedHumanNotes}`;
    }
  }

  return {
    canonicalIssue: canonical,
    duplicateIssueIds,
    mergedDescription,
  };
}

interface ReconciliationInput {
  goalId?: string;
  companyId: string;
  projectId: string;
  payload: ReturnType<typeof buildPaperclipIssuePayload>;
}

// This function and its selector run together in one remote Node process under flock.
// Keep these functions self-contained. Only the receipt crosses back to the caller.
function reconcileIssue(
  { companyId, projectId, goalId, payload }: ReconciliationInput,
  select: typeof deduplicatePaperclipIssuesByMarker,
  invoke: (args: string[]) => unknown,
) {
  function issue(value: unknown): ExistingPaperclipIssueItem {
    if (
      !value ||
      typeof value !== 'object' ||
      !('id' in value) ||
      typeof value.id !== 'string' ||
      !/^[a-z0-9][\w-]*$/i.test(value.id) ||
      !('title' in value) ||
      typeof value.title !== 'string' ||
      ('companyId' in value && value.companyId !== companyId) ||
      ('projectId' in value && value.projectId !== projectId) ||
      ('createdAt' in value && typeof value.createdAt !== 'string')
    ) {
      throw new Error('Invalid issue');
    }
    return value as ExistingPaperclipIssueItem;
  }
  const scope = ['--company-id', companyId, '--project-id', projectId];
  const list = invoke(['list', ...scope]);
  // The CLI does not expose the API pagination headers. A full page cannot prove absence.
  if (!Array.isArray(list) || list.length >= 500) throw new Error('Incomplete list');
  const { canonicalIssue, duplicateIssueIds } = select(
    list.map(issue),
    payload.marker,
    payload.description,
  );
  let description = payload.description;
  let expectedGoal: string | null | undefined = goalId;
  const fields = ['--title', payload.title];
  if (canonicalIssue) {
    const current = issue(invoke(['get', canonicalIssue.id]));
    if (canonicalIssue.hiddenAt != null || current.hiddenAt != null ||
        (goalId !== undefined && current.goalId !== goalId)) {
      throw new Error('Resolve visibility or goal mismatch before updating');
    }
    expectedGoal = current.goalId;
    const matched = select([current], payload.marker, payload.description);
    if (
      current.id !== canonicalIssue.id ||
      !('projectId' in current) ||
      !('companyId' in current) ||
      !matched.canonicalIssue ||
      !(current.description === null || typeof current.description === 'string')
    )
      throw new Error('Unverified canonical issue');
    description = matched.mergedDescription;
    if (
      current.description &&
      !current.description.includes('<!-- HUMAN_NOTES_START -->') &&
      !current.description.startsWith('## OpenSpec Convergence Task — ')
    ) {
      description += '\n\n<!-- HUMAN_NOTES_START -->\n' + current.description;
    }
    // A regenerated issue must never silently discard manually linked items.
    for (const ref of (current.description ?? '').split(/\r?\n/)) {
      if (/^\[openspec:.*#/.test(ref) && !description.split(/\r?\n/).includes(ref)) {
        throw new Error('Review existing OpenSpec item links before updating');
      }
    }
    if (current.title === payload.title && current.description === description) {
      return { action: 'unchanged', issueId: current.id, duplicateIssueIds };
    }
  }
  fields.push('--description', description);
  // Existing ownership, lifecycle and priority belong to the issue tracker.
  const written = issue(
    invoke(
      canonicalIssue
        ? ['update', canonicalIssue.id, ...fields]
        : [
            'create',
            ...scope,
            ...fields,
            '--status',
            payload.status,
            '--priority',
            'high',
            '--assignee-agent-id',
            payload.assigneeAgentId,
            ...(goalId ? ['--goal-id', goalId] : []),
          ],
    ),
  );
  if (canonicalIssue && written.id !== canonicalIssue.id) throw new Error('Unexpected issue ID');
  const observed = issue(invoke(['get', written.id]));
  if (
    observed.id !== written.id ||
    observed.hiddenAt != null ||
    (expectedGoal !== undefined && observed.goalId !== expectedGoal) ||
    observed.title !== payload.title ||
    observed.description !== description ||
    !('projectId' in observed) ||
    !('companyId' in observed)
  )
    throw new Error('Unconfirmed issue');
  return { action: canonicalIssue ? 'updated' : 'created', issueId: written.id, duplicateIssueIds };
}

export function syncChangeToPaperclip(
  result: OpenSpecValidationResult,
  options: { dryRun?: boolean; paperclipHost?: string } = {},
): {
  synced: boolean;
  issueId?: string;
  duplicateIssueIds?: string[];
  action: 'created' | 'updated' | 'unchanged' | 'dry-run' | 'failed';
  output?: string;
} {
  if (!result.valid) {
    return {
      synced: false,
      action: 'failed',
      output: `Validation failed: ${result.errors.join('; ')}`,
    };
  }
  const mapping = CANONICAL_PROJECT_MAP[result.repoName];
  if (!Object.hasOwn(CANONICAL_PROJECT_MAP, result.repoName) || !mapping?.projectId) {
    return {
      synced: false,
      action: 'failed',
      output: `No Paperclip project mapping found for repository "${result.repoName}"`,
    };
  }
  // A preview may have been held for review while the checklist changed.
  // Refuse a stale registration before opening a remote session.
  const fresh = validateOpenSpecChange(result.repoPath, result.changeId, result.repoName);
  if (!fresh.valid || JSON.stringify(fresh.itemRefs) !== JSON.stringify(result.itemRefs)) {
    return { synced: false, action: 'failed', output: 'Revalidate the changed OpenSpec checklist.' };
  }
  const payload = buildPaperclipIssuePayload(fresh);
  if (options.dryRun) {
    const reconciliationPlan = buildReconciliationPlan([], {
      origin: { repository: result.repoName, changeId: result.changeId, environment: 'production' },
      title: payload.title,
      requestedStatus: payload.status,
      evidenceIds: [result.deepLinks.proposalUrl, result.deepLinks.designUrl, result.deepLinks.tasksUrl],
    });
    return {
      synced: false,
      action: 'dry-run',
      output: JSON.stringify({ projectId: mapping.projectId, goalId: mapping.goalId, payload, reconciliationPlan }, null, 2),
    };
  }
  const host = options.paperclipHost ?? process.env.PAPERCLIP_SSH_HOST ?? 'ubuntu.megabyte.space';
  const command =
    'export PATH="$HOME/.local/bin:$HOME/.nvm/versions/node/$(ls "$HOME/.nvm/versions/node" 2>/dev/null | tail -n 1)/bin:/usr/local/bin:$PATH"; exec flock -x -w 20 /tmp/paperclip-openspec-sync.lock node --input-type=commonjs -';
  const input: ReconciliationInput = {
    ...(mapping.goalId ? { goalId: mapping.goalId } : {}),
    companyId: PAPERCLIP_COMPANY_ID,
    projectId: mapping.projectId,
    payload,
  };
  const script = `
const {execFileSync}=require('node:child_process');
const run=args=>JSON.parse(execFileSync('paperclipai',['issue',...args,'--json'],{
  encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:10000,maxBuffer:16777216
}));
const receipt=(${reconcileIssue.toString()})(${JSON.stringify(input)},${deduplicatePaperclipIssuesByMarker.toString()},run);
process.stdout.write(JSON.stringify(receipt));
`;
  try {
    const stdout = execFileSync('ssh', ['-o', 'ConnectTimeout=8', '--', host, command], {
      input: script,
      encoding: 'utf8',
      timeout: 75000,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    const receipt: unknown = JSON.parse(stdout);
    if (
      !receipt ||
      typeof receipt !== 'object' ||
      !('action' in receipt) ||
      !(
        receipt.action === 'updated' ||
        receipt.action === 'created' ||
        receipt.action === 'unchanged'
      ) ||
      !('issueId' in receipt) ||
      typeof receipt.issueId !== 'string' ||
      !receipt.issueId.trim() ||
      !('duplicateIssueIds' in receipt) ||
      !Array.isArray(receipt.duplicateIssueIds) ||
      !receipt.duplicateIssueIds.every((x) => typeof x === 'string')
    )
      throw new Error('Invalid receipt');
    return {
      synced: true,
      action: receipt.action,
      issueId: receipt.issueId,
      duplicateIssueIds: receipt.duplicateIssueIds,
      output: stdout.trim(),
    };
  } catch {
    return {
      synced: false,
      action: 'failed',
      output: 'Paperclip sync unconfirmed. Inspect issue state before retrying.',
    };
  }
}

if (isCliEntrypoint(import.meta)) {
  try {
    const { values } = parseArgs({
      options: {
        repo: { type: 'string' },
        change: { type: 'string' },
        'dry-run': { type: 'boolean' },
      },
    });
    if (!values.repo || !values.change) throw new Error('Missing arguments');
    const validation = validateOpenSpecChange(values.repo, values.change);
    const sync = syncChangeToPaperclip(validation, { dryRun: values['dry-run'] });
    console.log(JSON.stringify({ validation, sync }, null, 2));
    if (sync.action === 'failed') process.exitCode = 1;
  } catch {
    console.error('Usage: openspec-paperclip-sync.ts --repo PATH --change ID [--dry-run]');
    process.exitCode = 2;
  }
}
