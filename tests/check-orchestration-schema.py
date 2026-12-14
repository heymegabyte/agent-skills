"""Run from the repository root with Node 24 and jsonschema[format]."""
import json
import subprocess
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker


def node(script, data=None):
    return json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-e', script],
        input=json.dumps(data), text=True,
    ))


schema = json.loads(Path('schemas/orchestration-run.schema.json').read_text())
Draft202012Validator.check_schema(schema)
checker = FormatChecker()
if 'date-time' not in checker.checkers:
    raise RuntimeError('Install jsonschema[format] for date-time validation')
fixtures = node("""
import { snapshotFixtures } from './tests/orchestration-snapshot-fixtures.ts';
import { claimRepositoryIntegrationWriterLease } from './bin/orchestration-run-state.ts';
const cases = snapshotFixtures();
cases.valid.leased = claimRepositoryIntegrationWriterLease(cases.valid.initial, {
  repository: 'example', claimantRunId: 'holder', now: '2026-11-25T12:00:00Z', ttlMs: 1000
}).state;
console.log(JSON.stringify(cases));
""")
valid = fixtures['valid']
run = valid['blocked']
lease = valid['leased']
stamp = '2026-11-25T12:00:00Z'
digest = run['stateDigest']
execution = run['dispatchExecutions'][0]
examples = {
    'nonEmpty': 'fixture', 'phase': run['phase'], 'digest': digest,
    'phaseReceipt': run['receipts'][0], 'assumptionLedgerEntry': run['assumptionLedger'][0],
    'evidence': dict(id='e', kind='test', source='local', capturedAt=stamp, digest=digest, status='verified'),
    'providerInvocation': dict(id='p', provider='fixture', modelFamily='codex', launcher='local',
                               startedAt=stamp, status='succeeded', inputDigest=digest, outputDigest=digest),
    'architectAssignment': dict(assignmentId='a', changeId='c', architectId='fixture', modelFamily='codex',
                                assignedBy='owner', authorityEvidence='reference', assignedAt=stamp,
                                status='active', digest=digest),
    'deliberation': dict(id='d', round=1, participantInvocationIds=['one', 'two', 'three'],
                         briefDigests=[digest] * 3, dissent=[], materialDelta=False),
    'taskGraph': dict(digest=digest, nodes=[dict(id='a', dependsOn=[], ownedFiles=['a.ts'],
                                               providerTier='frontier', acceptance=['test'])]),
    'durableTaskState': run['taskStates'][0], 'atomicCheckpoint': run['checkpoints'][1],
    'contextCheckpoint': run['checkpoints'][1]['context'], 'maintenanceContext': run['maintenance'],
    'externalDeliveryEdge': run['externalDeliveryEdges'][0],
    'integrationWriterLease': lease['integrationWriterLeases'][0],
    'integrationWriterLeaseReceipt': lease['integrationWriterLeaseReceipts'][0],
    'workerBrief': execution['brief'], 'dispatchExecution': execution,
    'nodeExecution': dict(nodeId='a', status='succeeded', worktree='/fixture', attempt=1, receiptDigest=digest),
    'integration': dict(id='i', sourceDigest=digest, status='accepted', acceptanceDigest=digest),
    'blocker': dict(id='b', phase='research', reason='pending', authorityRequired='owner',
                    independentPrerequisitesComplete=True),
}
if set(examples) != set(schema['$defs']):
    raise AssertionError('Each definition needs a representative example')
cases = []


def check(name, definition, value, expected):
    cases.append(dict(name=name, definition=definition, value=value, expected=expected))


for name, value in valid.items():
    check(name, None, value, True)
for name, value in fixtures['invalid'].items():
    check(name, None, value, False)
for name, example in {**examples, 'run': valid['initial']}.items():
    key = None if name == 'run' else name
    definition = schema if key is None else schema['$defs'][key]
    check(name, key, example, True)
    for field in definition.get('required', []):
        check(f'{name} missing {field}', key, {k: v for k, v in example.items() if k != field}, False)
    if definition.get('additionalProperties') is False:
        check(f'{name} extra field', key, {**example, 'constructor': 1}, False)

local = node("""
import {readFileSync} from 'node:fs';
import {validateSchemaInstance} from './bin/validate-schema-instance.ts';
const root = JSON.parse(readFileSync('schemas/orchestration-run.schema.json'));
const cases = JSON.parse(readFileSync(0));
console.log(JSON.stringify(cases.map(({definition, value}) => {
  const schema = definition ? { $defs: root.$defs, $ref: '#/$defs/' + definition } : root;
  return validateSchemaInstance(schema, value).length === 0;
})));
""", cases)
for case, accepted in zip(cases, local, strict=True):
    name = case['definition']
    target = {'$defs': schema['$defs'], '$ref': '#/$defs/' + name} if name else schema
    independent = Draft202012Validator(target, format_checker=checker).is_valid(case['value'])
    if accepted != case['expected'] or independent != case['expected']:
        raise AssertionError(f"{case['name']} local={accepted} independent={independent}")
print(json.dumps(dict(definitions=sorted(examples), checks=len(cases),
                      passed=[case['name'] for case in cases]), indent=2))
