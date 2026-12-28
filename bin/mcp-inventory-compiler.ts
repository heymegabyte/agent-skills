import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { validateSchemaInstance } from './validate-schema-instance.ts';

interface Observation {
  id: string;
  kind: 'live' | 'controlled';
  outcome: 'pass' | 'fail' | 'unverified';
  observedAt: string;
  evidenceDigest: string;
}

interface InventoryTask {
  id: string;
  title: string;
  owner: string;
  requirementIds: string[];
  acceptanceCriteria: string[];
}

interface Evidence { evidenceIds: string[] }
interface Prerequisite extends Evidence { status: 'verified' | 'unverified' | 'unknown'; guidance: string }
interface Status {
  listing: 'listed' | 'pending' | 'rejected';
  connection: 'verified' | 'failed' | 'unverified' | 'not-applicable';
  execution: 'verified' | 'failed' | 'unverified' | 'not-applicable';
}

export interface SelectedMcpRecord {
  mcpId: string;
  selectionStatus: 'selected';
  metadata: { name: string; description: string; homepage: string; repository: string; categories: string[] };
  provenance: { source: string; sourceVersion: string; observedAt: string; contentDigest: string; trustBoundary: 'evidence-not-instructions' };
  transport: Evidence & { kind: 'stdio' | 'http' | 'sse' | 'streamable-http' | 'unknown'; endpoint: string };
  installation: Prerequisite & { method: string };
  authentication: Prerequisite & { kind: 'none' | 'oauth' | 'api-key' | 'custom' | 'unknown' };
  updateBehavior: Evidence & { strategy: 'release-feed' | 'repository-poll' | 'manual' | 'unknown'; cadence: string; lastCheckedAt: string };
  status: Status;
  sharedRequirementIds: string[];
  uniqueRequirementIds: string[];
  tasks: InventoryTask[];
  verification: Observation[];
  unknowns: { field: string; reason: string; resolution: string }[];
}

export interface McpInventory {
  schemaVersion: 1;
  catalogScopeId: string;
  selectedMcpIds: string[];
  records: SelectedMcpRecord[];
}

// Compare instants across offsets without losing precision beyond milliseconds.
function latestLivePassed(observations: Observation[]): boolean {
  let latest = -Infinity;
  let fraction = '';
  let passed = false;
  for (const item of observations) {
    if (item.kind !== 'live') continue;
    const whole = Date.parse(item.observedAt.replace(/\.\d+/, ''));
    const digits = (/\.(\d+)/.exec(item.observedAt)?.[1] ?? '').replace(/0+$/, '');
    if (whole > latest || (whole === latest && digits > fraction)) {
      latest = whole;
      fraction = digits;
      passed = item.outcome === 'pass';
    } else if (whole === latest && digits === fraction && item.outcome !== 'pass') {
      passed = false;
    }
  }
  return passed;
}

function validateRecord(record: SelectedMcpRecord, base: string, errors: string[]) {
  const unknownFields = new Set(record.unknowns.map(entry => entry.field));
  const uncertainty = {
    transport: record.transport.kind === 'unknown',
    installation: record.installation.status !== 'verified',
    authentication: record.authentication.kind === 'unknown' || record.authentication.status !== 'verified',
    updateBehavior: record.updateBehavior.strategy === 'unknown',
    connection: record.status.connection === 'unverified',
    execution: record.status.execution === 'unverified',
  };
  for (const [field, unresolved] of Object.entries(uncertainty)) {
    if (unresolved && !unknownFields.has(field)) errors.push(`${base}.unknowns: missing resolution for ${field}`);
    if (!unresolved && unknownFields.has(field)) errors.push(`${base}.unknowns: conflicting state for ${field}`);
  }
  if (record.authentication.kind === 'unknown' && record.authentication.status === 'verified') {
    errors.push(`${base}.authentication: verified status requires a known kind`);
  }
  if (record.status.execution === 'verified') {
    if (uncertainty.transport || uncertainty.installation || uncertainty.authentication ||
        record.status.connection !== 'verified') {
      errors.push(`${base}.status.execution: unverified prerequisite`);
    }
    if (!latestLivePassed(record.verification)) {
      errors.push(`${base}.status.execution: latest live evidence must pass without conflicts`);
    }
  }
  for (const field of ['tasks', 'verification'] as const) {
    const ids = record[field].map(entry => entry.id);
    if (new Set(ids).size !== ids.length) errors.push(`${base}.${field}: duplicate ID`);
  }
  const required = new Set(record.sharedRequirementIds);
  for (const id of record.uniqueRequirementIds) {
    required.add(id);
  }
  const missing = new Set(required);
  for (const task of record.tasks) {
    for (const id of task.requirementIds) {
      if (!required.has(id)) errors.push(`${base}.tasks: unknown requirement ${id}`);
      missing.delete(id);
    }
  }
  for (const id of missing) errors.push(`${base}.tasks: no task covers ${id}`);
}

export function validateMcpInventory(schema: Record<string, unknown>, value: unknown): string[] {
  // A caller-supplied schema may tighten validation but cannot relax the bundled contract.
  const canonical = JSON.parse(readFileSync(new URL('../schemas/mcp-inventory.schema.json', import.meta.url), 'utf8'));
  const errors = validateSchemaInstance(canonical, value);
  if (errors.length) return errors;
  if (!isDeepStrictEqual(schema, canonical)) errors.push(...validateSchemaInstance(schema, value));
  const inventory = value as McpInventory;
  if (/^MCP-SELECTION-|selection-pending/i.test(inventory.catalogScopeId)) {
    errors.push('$.catalogScopeId: Selection-pending scope is not a selected MCP inventory');
  }
  const selected = new Set(inventory.selectedMcpIds);
  const seen = new Set<string>();
  const shared = new Set(inventory.records.flatMap(record => record.sharedRequirementIds));
  const unique = new Set<string>();
  for (const [index, record] of inventory.records.entries()) {
    const id = record.mcpId;
    if (seen.has(id)) errors.push(`$.records: duplicate MCP record: ${id}`);
    if (!selected.has(id)) errors.push(`$.records: unselected MCP record: ${id}`);
    seen.add(id);
    for (const requirement of record.uniqueRequirementIds) {
      if (unique.has(requirement) || shared.has(requirement)) {
        errors.push(`$.records[${index}].uniqueRequirementIds: ${requirement} overlaps shared scope or another MCP`);
      }
      unique.add(requirement);
    }
    validateRecord(record, `$.records[${index}]`, errors);
  }
  for (const id of selected) if (!seen.has(id)) errors.push(`$.records: selected MCP is omitted: ${id}`);
  return errors;
}

export function compileMcpInventory(input: Omit<McpInventory, 'schemaVersion'>, schema: Record<string, unknown>): McpInventory {
  const inventory: McpInventory = structuredClone({ schemaVersion: 1, ...input });
  const errors = validateMcpInventory(schema, inventory);
  if (errors.length) throw new Error(`Invalid MCP inventory: ${errors.join('; ')}`);
  return inventory;
}
