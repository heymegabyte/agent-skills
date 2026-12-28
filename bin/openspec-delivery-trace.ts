#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { isCliEntrypoint } from './cli-entrypoint.ts';
import { DeliveryOutputError, writeDeliveryReport } from './delivery-output.ts';
import { validateMcpInventory } from './mcp-inventory-compiler.ts';
import { compileHydratedDeliveryScope, queryDeliveryTrace, reconcileDeliveryTrace, writeCompiledDeliveryBundle } from './openspec-delivery-compiler.ts';
import { validateDeliveryTraceInstance } from './validate-delivery-trace.ts';

class CommandError extends Error {}

function options(args: string[], required: string[], optional: string[] = []) {
  const keys = [...required, ...optional];
  const flags = Object.fromEntries(keys.map(key => [key, { type: 'string', multiple: true } as const]));
  const result: Record<string, string> = {};
  try {
    const { values } = parseArgs({ args, options: flags });
    for (const key of keys) {
      const entries = values[key];
      if (!entries && !required.includes(key)) continue;
      if (!entries || entries.length !== 1 || !entries[0].trim()) throw new CommandError('Invalid option');
      result[key] = entries[0];
    }
  } catch {
    throw new CommandError('Expected one value per option. Required flags are --' + required.join(', --'));
  }
  return result;
}

function json(path: string) {
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(path));
    return JSON.parse(text);
  } catch {
    throw new CommandError('Cannot read or parse JSON input');
  }
}

function emit(value: unknown, output?: string, inputs: readonly string[] = []) {
  const serialized = JSON.stringify(value, null, 2) + '\n';
  if (output && output !== '-') writeDeliveryReport(output, serialized, inputs);
  else process.stdout.write(serialized);
}

function main([command, ...args]: string[]) {
  if (command === 'compile') {
    const { scope, schema, output } = options(args, ['scope', 'schema', 'output']);
    const bundle = compileHydratedDeliveryScope(json(scope), json(schema));
    writeCompiledDeliveryBundle(output, bundle, [scope, schema]);
    emit({ status: 'compiled', output, artifacts: bundle.artifacts.map(artifact => artifact.path), ledger: bundle.ledgerPath });
  } else if (command === 'query') {
    const { ledger, requirement, task, output } = options(args, ['ledger'], ['requirement', 'task', 'output']);
    const records = queryDeliveryTrace(json(ledger), { requirementId: requirement, taskId: task });
    emit({ count: records.length, records }, output, [ledger]);
  } else if (command === 'reconcile') {
    const { ledger, evidence, schema, output } = options(args, ['ledger', 'evidence', 'schema'], ['output']);
    const result = reconcileDeliveryTrace(json(ledger), json(evidence), json(schema));
    emit(result, output, [ledger, evidence, schema]);
    if (!result.valid) process.exitCode = 1;
  } else if (command === 'validate') {
    const { schema, ledger } = options(args, ['schema', 'ledger']);
    const errors = validateDeliveryTraceInstance(json(schema), json(ledger));
    emit({ valid: errors.length === 0, errors });
    if (errors.length) process.exitCode = 1;
  } else if (command === 'validate-mcp') {
    const { schema, inventory: path } = options(args, ['schema', 'inventory']);
    const inventory = json(path);
    const errors = validateMcpInventory(json(schema), inventory);
    if (errors.length) {
      const reason = inventory?.schemaVersion !== 1 ? 'expected schemaVersion 1'
        : errors.some(message => message.includes('additional property')) ? 'extra field' : 'check records and selection';
      throw new CommandError('Invalid MCP inventory: ' + reason);
    }
    emit({ valid: true, selectedMcpIds: inventory.selectedMcpIds, records: inventory.records.length });
  } else {
    throw new CommandError('Usage: openspec-delivery-trace.ts compile|query|reconcile|validate|validate-mcp [options]');
  }
}

if (isCliEntrypoint(import.meta)) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    const known = error instanceof CommandError || error instanceof DeliveryOutputError;
    console.error(known ? error.message : 'Delivery operation failed. Check the input contract and output directory.');
    process.exitCode = 1;
  }
}
