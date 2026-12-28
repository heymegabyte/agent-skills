import assert from 'node:assert/strict';
import test from 'node:test';

import { planPaperclipUpgrade, rehearsePaperclipUpgrade, type PaperclipUpgradeEvidence } from '../bin/paperclip-upgrade.ts';

const ready: PaperclipUpgradeEvidence = {
  currentVersion: '2026.1005.0', targetVersion: '2026.1106.0', backupCreatedAt: '2026-11-23T10:00:00Z', backupDigest: `sha256:${'a'.repeat(64)}`,
  scratchRestorePassed: true, migrationPassed: true, apiSmokePassed: true, syncSmokePassed: true, accountingSmokePassed: true,
  rollbackApplicationRef: 'paperclip:2026.1005.0', rollbackDataRef: 'backup:2026-11-23T10:00:00Z',
};

test('upgrade plan permits only fully evidenced pinned promotion', () => {
  const plan = planPaperclipUpgrade(ready, Date.parse('2026-11-23T11:00:00Z'));
  assert.equal(plan.status, 'READY');
  assert.equal(plan.promotionAllowed, true);
  assert.match(plan.evidenceDigest, /^sha256:[a-f0-9]{64}$/);
});

test('stale backup or failed rehearsal blocks promotion', () => {
  const stale = planPaperclipUpgrade({ ...ready, scratchRestorePassed: false }, Date.parse('2026-11-23T13:00:01Z'));
  assert.equal(stale.status, 'BLOCKED');
  assert.equal(stale.promotionAllowed, false);
  assert.deepEqual(stale.checks.filter((check) => !check.passed).map((check) => check.id), ['backup-fresh', 'scratch-restore']);
});

test('latest is never accepted as an upgrade target', () => {
  assert.throws(() => planPaperclipUpgrade({ ...ready, targetVersion: 'latest' }), /pinned target/);
});

test('fixture adapter executes the complete staged rehearsal', async () => {
  const calls: string[] = [];
  const plan = await rehearsePaperclipUpgrade({
    async inventory() { calls.push('inventory'); return ready; },
    async inspectBackup() { calls.push('backup'); return ready; },
    async restoreScratch() { calls.push('restore'); return true; },
    async runMigrations() { calls.push('migrate'); return true; },
    async smokeApi() { calls.push('api'); return true; },
    async smokeSync() { calls.push('sync'); return true; },
    async smokeAccounting() { calls.push('accounting'); return true; },
    async rollbackApplicationRef() { calls.push('rollback'); return ready.rollbackApplicationRef; },
  }, Date.parse('2026-11-23T11:00:00Z'));
  assert.equal(plan.status, 'READY');
  assert.deepEqual(calls, ['inventory', 'backup', 'restore', 'migrate', 'api', 'sync', 'accounting', 'rollback']);
});
