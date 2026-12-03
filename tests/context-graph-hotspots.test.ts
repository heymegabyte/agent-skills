import assert from 'node:assert/strict';
import test from 'node:test';
import { moduleHotspots } from '../bin/context-graph-hotspots.ts';

test('module hotspots report incoming edges and source complexity independently', () => {
  const table = {
    cols: ['name', 'label', 'in', 'out'],
    groups: [{ file: 'src/fixture.ts', rows: [
      ['entry', 'Function', 5, 0], ['outboundOnly', 'Function', 1, 10],
      ['guardA', 'Branch', 0, 2], ['guardB', 'Branch', 0, 1],
    ] }],
    total: 4, returned: 4, has_more: false, truncated: false,
  };
  const report = moduleHotspots(table, 'src/fixture.ts', 3, 2, 2);
  assert.deepEqual(report.highFanIn, [{ symbol: 'entry', incomingGraphEdges: 5 }]);
  assert.equal(report.sourceDecisions, 2);
  assert.equal(report.highDecisionCount, true);
  assert.equal(report.complete, true);
  assert.equal(moduleHotspots({ ...table, total: 9, has_more: true }, 'src/fixture.ts', 3, 2, 2).complete, false);
});
