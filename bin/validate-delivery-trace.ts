import { isDeepStrictEqual } from 'node:util';
import { validateSchemaInstance } from './validate-schema-instance.ts';

interface Identity { id: string }
interface Receipt extends Identity { status: string }
interface TraceRecord {
  recordId: string;
  requirement: Identity & { observableBehavior: string; scenarios: Identity[] };
  scenarioIds: string[];
  task: Identity & { dependencies: string[]; packages: string[] };
  implementation: { state: string; codePaths: string[] };
  verification: { status: string; receipts: Receipt[] };
  integration: {
    status: string;
    integratedCommit: string;
    testedTree: string;
    remote: { status: string; observedSha: string; branch: string };
  };
  delivery: {
    release: { package: string; status: string; applicability: string; version: string; artifactDigest: string };
    consumers: Array<Identity & { status: string; integratedCommit: string; resolvedVersion: string; lockfilePath: string; verificationReceiptIds: string[] }>;
    production: { status: string; applicability: string; deploymentId: string };
  };
  blockers: Identity[];
}

function validateDependencies(records: TraceRecord[], errors: string[]) {
  const dependents = new Map(records.map(({ task }) => [task.id, new Set<string>()]));
  const counts = new Map<string, number>();
  for (const [index, { task }] of records.entries()) {
    const path = '$.records[' + index + '].task.dependencies';
    let count = 0;
    for (const id of task.dependencies) {
      const children = dependents.get(id);
      if (task.id === id) errors.push(path + ': task cannot depend on itself');
      else if (!children) errors.push(path + ': unknown dependency ' + id);
      else {
        children.add(task.id);
        count++;
      }
    }
    counts.set(task.id, count);
  }
  const ready = [...counts.keys()].filter(id => counts.get(id) === 0);
  for (const id of ready) {
    for (const child of dependents.get(id)!) {
      const count = counts.get(child)! - 1;
      counts.set(child, count);
      if (count === 0) ready.push(child);
    }
  }
  if (ready.length !== counts.size) errors.push('$.records: dependency cycle');
}

export function validateDeliveryTraceInstance(schema: Record<string, unknown>, value: unknown): string[] {
  const errors = validateSchemaInstance(schema, value);
  if (errors.length || !value || typeof value !== 'object') return errors;
  const records = (value as { records?: TraceRecord[] }).records ?? [];
  const unique = (path: string, label: string, values: string[]) => {
    const seen = new Set<string>();
    for (const id of values) {
      if (seen.has(id)) errors.push(path + ': duplicate ' + label + ': ' + id);
      seen.add(id);
    }
    return seen;
  };
  unique('$.records', 'recordId', records.map(record => record.recordId));
  const tasks = unique('$.records', 'task id', records.map(record => record.task.id));
  if (tasks.size === records.length) validateDependencies(records, errors);

  // Each task carries its own scenario subset. Compare only shared identities.
  const behaviors = new Map<string, string>();
  const scenarios = new Map<string, Map<string, Identity>>();
  const receipts = new Map<string, Receipt>();
  for (const [index, record] of records.entries()) {
    const base = '$.records[' + index + ']';
    const { requirement, task } = record;
    const expected = 'TRACE:' + requirement.id + ':' + task.id;
    if (record.recordId !== expected) errors.push(base + '.recordId: expected ' + expected);
    if (behaviors.has(requirement.id) && behaviors.get(requirement.id) !== requirement.observableBehavior) {
      errors.push('$.records: conflicting requirement definition: ' + requirement.id);
    }
    behaviors.set(requirement.id, requirement.observableBehavior);
    const definitions = scenarios.get(requirement.id) ?? new Map<string, Identity>();
    scenarios.set(requirement.id, definitions);
    const ids = unique(base + '.requirement.scenarios', 'scenario id', requirement.scenarios.map(item => item.id));
    for (const scenario of requirement.scenarios) {
      const previous = definitions.get(scenario.id);
      if (previous && !isDeepStrictEqual(previous, scenario)) errors.push(base + ': conflicting scenario ' + scenario.id);
      definitions.set(scenario.id, scenario);
    }
    for (const id of record.scenarioIds) if (!ids.has(id)) errors.push(base + '.scenarioIds: unknown scenario ' + id);
    unique(base + '.verification.receipts', 'receipt id', record.verification.receipts.map(item => item.id));
    unique(base + '.delivery.consumers', 'consumer id', record.delivery.consumers.map(item => item.id));
    unique(base + '.blockers', 'blocker id', record.blockers.map(item => item.id));
    for (const receipt of record.verification.receipts) {
      const prior = receipts.get(receipt.id);
      if (prior && !isDeepStrictEqual(prior, receipt)) errors.push(base + ': conflicting receipt ' + receipt.id);
      receipts.set(receipt.id, receipt);
    }
  }

  // Adoption may reference a sibling verification task later in the ledger.
  for (const [index, record] of records.entries()) {
    const base = '$.records[' + index + ']';
    const { implementation, verification, integration, delivery } = record;
    if (implementation.state === 'implemented' && !implementation.codePaths.length) errors.push(base + '.implementation.codePaths: implemented state requires code paths');
    if (verification.status === 'pass' && !verification.receipts.length) errors.push(base + '.verification.receipts: pass requires receipts');
    if (verification.status === 'pass' && verification.receipts.some(receipt => receipt.status !== 'pass')) errors.push(base + '.verification: aggregate pass conflicts with receipt status');
    const { remote } = integration;
    if (remote.status === 'observed-main' && (remote.branch !== 'main' || remote.observedSha === 'pending')) {
      errors.push(base + '.integration.remote: observed main requires main and a revision');
    }
    if (integration.status === 'integrated') {
      if (integration.integratedCommit !== integration.testedTree) errors.push(base + '.integration: integrated commit differs from tested tree');
      if (remote.status !== 'observed-main' || remote.observedSha !== integration.integratedCommit) errors.push(base + '.integration.remote: remote main does not contain integrated commit');
    }
    const { release, consumers, production } = delivery;
    if (release.status === 'published' && (release.applicability !== 'required' || release.artifactDigest === 'pending' || release.version === 'pending')) {
      errors.push(base + '.delivery.release: publication requires an applicable release, version and digest');
    }
    if (release.status === 'published') {
      const packages = record.task.packages.filter(name => name !== 'repository-local');
      if (['repository-local', 'pending'].includes(release.package) || (packages.length && !packages.includes(release.package))) {
        errors.push(base + '.delivery.release.package: publication requires a concrete package in task scope');
      }
    }
    for (const [i, consumer] of consumers.entries()) {
      if (consumer.status !== 'adopted') continue;
      const path = base + '.delivery.consumers[' + i + ']';
      if (release.status !== 'published' || consumer.integratedCommit === 'pending') errors.push(path + ': adoption requires a published version and revision');
      if (consumer.lockfilePath === 'pending/' + record.task.id + '.lock') errors.push(path + ': adoption requires a resolved lockfile path');
      if (consumer.resolvedVersion !== release.version) errors.push(path + ': adopted version differs from published release');
      for (const id of consumer.verificationReceiptIds) {
        if (receipts.get(id)?.status !== 'pass') errors.push(path + '.verificationReceiptIds: missing passing receipt ' + id);
      }
    }
    if (production.status === 'observed' && (production.applicability !== 'required' || production.deploymentId === 'pending')) {
      errors.push(base + '.delivery.production: observed production requires an applicable deployment');
    }
  }
  return errors;
}
