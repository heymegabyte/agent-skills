import { createHash } from 'node:crypto';

export const MCP_CATALOG_CORE_CAPABILITIES = ['discovery', 'categories', 'search-filter', 'detail-pages', 'ingestion', 'deduplication', 'updates', 'submissions', 'moderation', 'administration', 'installation-guidance'] as const;
export type McpCatalogCapability = typeof MCP_CATALOG_CORE_CAPABILITIES[number] | 'accounts-integrations' | 'operational-qualities';
export interface McpCatalogScopeRequirement { capability: McpCatalogCapability; requirementId: string; taskId: string; observableBehavior: string; acceptanceCriteria: string[]; evidenceIds: string[] }
export interface McpCatalogScope {
  applicability: 'applicable' | 'not-applicable'; capabilities: McpCatalogCapability[];
  accountsAndIntegrations: { applicability: 'applicable' | 'inapplicable'; basis: string };
  operationalQualities: string[]; requirements: McpCatalogScopeRequirement[];
  records: Array<{ selectionId: string; status: 'selection-pending'; scopeRequirementIds: string[] }>;
}
const id = (prefix: string, value: string) => `${prefix}-${createHash('sha256').update(value).digest('hex').slice(0, 12)}`;
const behaviors: Record<McpCatalogCapability, string> = {
  discovery: 'Visitors can discover trustworthy MCPs through browsable, evidence-backed catalog entry points.',
  categories: 'Visitors can browse stable categories and see category membership consistently across listing and detail views.',
  'search-filter': 'Visitors can search and combine filters with deterministic URLs, empty states, and accessible result counts.',
  'detail-pages': 'Each MCP detail page explains purpose, provenance, transports, installation context, and current catalog status.',
  ingestion: 'Operators can ingest candidate MCP metadata with provenance and validation receipts before publication.',
  deduplication: 'Ingestion detects canonical duplicates and preserves an auditable merge or rejection decision.',
  updates: 'Catalog entries refresh from their provenance without discarding moderation history or stable identifiers.',
  submissions: 'Contributors can submit MCP candidates and observe validation and review state.',
  moderation: 'Moderators can approve, reject, request changes, and retain attributable decisions.',
  administration: 'Administrators can manage taxonomy, sources, policies, and operational exceptions with audit evidence.',
  'installation-guidance': 'Visitors receive transport- and environment-appropriate installation guidance without fabricated executability.',
  'accounts-integrations': 'Authenticated contributors, moderators, and administrators receive least-privilege account and integration journeys.',
  'operational-qualities': 'The catalog defines accessibility, performance, security, reliability, freshness, observability, moderation auditability, maintenance, and cost expectations.',
};
const checks: Record<McpCatalogCapability, [string, string]> = {
  discovery: [
    'Follow a catalog entry from the homepage and verify the publisher and source match its detail page.',
    'With no published entries, show an empty state without listing pending submissions.',
  ],
  categories: [
    'Open a category and verify each result belongs to it on the detail page.',
    'Remove the final entry and verify the category count and empty state agree.',
  ],
  'search-filter': [
    'Combine a search term and filters, reload the URL and confirm equivalent results and selected controls.',
    'Announce zero matches and allow keyboard users to clear filters without losing focus.',
  ],
  'detail-pages': [
    'Follow a stable detail URL and confirm the selected version, publisher, transport and source.',
    'Mark withdrawn versions unavailable and remove their active installation actions.',
  ],
  ingestion: [
    'Import valid metadata and record the source, observed version and validation result.',
    'Reject malformed metadata without exposing an unreviewed entry to visitors.',
  ],
  deduplication: [
    'Import a duplicate server version twice and verify one visible entry and an auditable decision.',
    'Preserve distinct publishers with similar names and retain separate version histories.',
  ],
  updates: [
    'Refresh a versioned entry and confirm that the stable ID and moderation history survive.',
    'Simulate a failed refresh and show the last verified version with a stale indicator.',
  ],
  submissions: [
    'Submit a valid candidate and verify its pending review state before any publication.',
    'Correct invalid fields without losing unrelated edits or creating a second submission.',
  ],
  moderation: [
    'Record a review decision with actor, reason and time and verify the resulting visibility.',
    'Reject a stale review after another decision and preserve the earlier audit record.',
  ],
  administration: [
    'Change a taxonomy rule as an administrator and verify its effect and audit entry.',
    'Deny the same change to a visitor and confirm the published taxonomy stays unchanged.',
  ],
  'installation-guidance': [
    'Match the setup guidance to the selected transport and environment without exposing credentials.',
    'Label unsupported combinations explicitly and omit unverified run commands.',
  ],
  'accounts-integrations': [
    'Verify the allowed actions of each configured account role using separate test identities.',
    'Revoke an integration grant and verify subsequent access is denied without disclosing its token.',
  ],
  'operational-qualities': [
    'Record accessibility checks, latency, source freshness and cost against the approved budgets.',
    'Simulate an outage and verify recovery, alerts, access restrictions, audit continuity and maintenance ownership.',
  ],
};

// Recognize the catalog subject rather than two independent keywords in a brief.
const catalogSubject = /\b(?:(?:mcp|model context protocol)(?:[ -]+(?:servers?|tools?|plugins?|services?|integration|directory|searchable|public|online))*[ -]+catalog(?:ue)?s?|catalog(?:ue)?s?\s+(?:of|for)\s+(?:(?:available|public|verified|open[ -]source)\s+)*(?:mcps?|model context protocol))\b/i;
const excludedSubject = /\b(?:without|no|exclude|skip|avoid|(?:do not|don't|never)\s+(?:add|build|create|include|implement|make))\s+(?:(?:a|an|the|new|searchable|public)\s+)*$/i;
const accountFeature = /\b(?:submissions?|submit|contributors?|moderation|moderators?|admins?|administrators?|administration|accounts?|(?:sign|log)[- ]?in|integrations?)\b/i;
const exclusion = /\b(?:without|no|exclude|skip|avoid|do not (?:add|include|require))\b/i;
const excludedAccount = /\b(?:user |member |required |connected )?(?:accounts?|(?:sign|log)[- ]?in)\b/i;

function catalogRequest(prompt: string): string | undefined {
  const sentences = prompt.split(/[.!?;\n]+/).map(part => part.trim()).filter(Boolean);
  const start = sentences.findIndex(sentence => {
    const match = catalogSubject.exec(sentence);
    return match && !excludedSubject.test(sentence.slice(0, match.index));
  });
  if (start === -1) return undefined;
  const context = [sentences[start]];
  for (const sentence of sentences.slice(start + 1)) {
    if (!/^(?:add|include|allow|support|require|enable|without|no|do not|exclude|skip|avoid)\b/i.test(sentence)
      && !/\b(?:catalog(?:ue)?|moderators?|contributors?)\b/i.test(sentence)) break;
    context.push(sentence);
  }
  return context.join('. ');
}

function catalogAccounts(context: string) {
  let requested = false;
  let excluded = false;
  for (const clause of context.split(/[.;]|\b(?:but|with|instead)\b/i)) {
    const parts = clause.split(exclusion);
    if (accountFeature.test(parts[0])) requested = true;
    if (parts.slice(1).some(part => excludedAccount.test(part))) excluded = true;
  }
  return { requested, excluded };
}

export function compileMcpCatalogScope(prompt: string, evidenceIds: string[]): McpCatalogScope {
  const context = catalogRequest(prompt);
  if (!context) return {
    applicability: 'not-applicable',
    capabilities: [],
    accountsAndIntegrations: { applicability: 'inapplicable', basis: 'The request does not ask for an MCP catalog.' },
    operationalQualities: [], requirements: [], records: [],
  };
  const accounts = catalogAccounts(context);
  const accountsApplicable = accounts.requested && !accounts.excluded;
  const capabilities: McpCatalogCapability[] = [...MCP_CATALOG_CORE_CAPABILITIES, ...(accountsApplicable ? ['accounts-integrations' as const] : []), 'operational-qualities'];
  const requirements = capabilities.map((capability): McpCatalogScopeRequirement => ({
    capability,
    requirementId: id('REQ-MCP', capability),
    taskId: id('TASK-MCP', capability),
    observableBehavior: behaviors[capability],
    acceptanceCriteria: [...checks[capability]],
    evidenceIds: [...evidenceIds],
  }));
  return {
    applicability: 'applicable', capabilities,
    accountsAndIntegrations: {
      applicability: accountsApplicable ? 'applicable' : 'inapplicable',
      basis: accounts.excluded
        ? 'The request explicitly excludes accounts or sign-in. Review any conflicting role requirements before implementation.'
        : accountsApplicable
          ? 'The request includes contributor, operator or connected-account behavior. Review least-privilege access.'
          : 'No account or integration journey was requested for this catalog.',
    },
    operationalQualities: ['accessibility', 'performance', 'security', 'reliability', 'data-freshness', 'observability', 'moderation-auditability', 'maintenance', 'cost'],
    requirements,
    records: [{ selectionId: id('MCP-SELECTION', prompt), status: 'selection-pending', scopeRequirementIds: requirements.map((requirement) => requirement.requirementId) }],
  };
}
