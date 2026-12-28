#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

import { digest } from './control-plane-contracts.ts';

export interface PaperclipUpgradeEvidence {
  currentVersion: string;
  targetVersion: string;
  backupCreatedAt: string;
  backupDigest: string;
  scratchRestorePassed: boolean;
  migrationPassed: boolean;
  apiSmokePassed: boolean;
  syncSmokePassed: boolean;
  accountingSmokePassed: boolean;
  rollbackApplicationRef: string;
  rollbackDataRef: string;
}

export interface PaperclipUpgradePlan {
  schemaVersion: '1.0.0';
  status: 'READY' | 'BLOCKED' | 'UNVERIFIED';
  currentVersion: string;
  targetVersion: string;
  checks: Array<{ id: string; passed: boolean; evidence: string }>;
  promotionAllowed: boolean;
  rollback: { applicationRef: string; dataRef: string };
  evidenceDigest: string;
}

export interface PaperclipUpgradeAdapter {
  inventory(): Promise<Pick<PaperclipUpgradeEvidence, 'currentVersion' | 'targetVersion'>>;
  inspectBackup(): Promise<Pick<PaperclipUpgradeEvidence, 'backupCreatedAt' | 'backupDigest' | 'rollbackDataRef'>>;
  restoreScratch(): Promise<boolean>;
  runMigrations(): Promise<boolean>;
  smokeApi(): Promise<boolean>;
  smokeSync(): Promise<boolean>;
  smokeAccounting(): Promise<boolean>;
  rollbackApplicationRef(): Promise<string>;
}

/** Execute every rehearsal stage through an adapter; production promotion is intentionally separate. */
export async function rehearsePaperclipUpgrade(adapter: PaperclipUpgradeAdapter, now = Date.now()): Promise<PaperclipUpgradePlan> {
  const versions = await adapter.inventory();
  const backup = await adapter.inspectBackup();
  const evidence: PaperclipUpgradeEvidence = {
    ...versions,
    ...backup,
    scratchRestorePassed: await adapter.restoreScratch(),
    migrationPassed: await adapter.runMigrations(),
    apiSmokePassed: await adapter.smokeApi(),
    syncSmokePassed: await adapter.smokeSync(),
    accountingSmokePassed: await adapter.smokeAccounting(),
    rollbackApplicationRef: await adapter.rollbackApplicationRef(),
  };
  return planPaperclipUpgrade(evidence, now);
}

export function planPaperclipUpgrade(evidence: PaperclipUpgradeEvidence, now = Date.now(), maxBackupAgeMs = 2 * 60 * 60 * 1000): PaperclipUpgradePlan {
  if (!evidence.currentVersion || !evidence.targetVersion || evidence.targetVersion === 'latest') throw new Error('current and pinned target versions are required');
  const backupAge = now - Date.parse(evidence.backupCreatedAt);
  const checks = [
    { id: 'version-change', passed: evidence.currentVersion !== evidence.targetVersion, evidence: `${evidence.currentVersion} -> ${evidence.targetVersion}` },
    { id: 'backup-fresh', passed: Number.isFinite(backupAge) && backupAge >= 0 && backupAge <= maxBackupAgeMs, evidence: evidence.backupCreatedAt },
    { id: 'backup-digest', passed: /^sha256:[a-f0-9]{64}$/.test(evidence.backupDigest), evidence: evidence.backupDigest },
    { id: 'scratch-restore', passed: evidence.scratchRestorePassed, evidence: 'scratch restore result' },
    { id: 'migration-smoke', passed: evidence.migrationPassed, evidence: 'migration result' },
    { id: 'api-smoke', passed: evidence.apiSmokePassed, evidence: 'API result' },
    { id: 'sync-smoke', passed: evidence.syncSmokePassed, evidence: 'synchronization result' },
    { id: 'accounting-smoke', passed: evidence.accountingSmokePassed, evidence: 'accounting result' },
    { id: 'rollback-refs', passed: Boolean(evidence.rollbackApplicationRef && evidence.rollbackDataRef), evidence: 'application and data refs present' },
  ];
  const promotionAllowed = checks.every((check) => check.passed);
  const unsigned = {
    schemaVersion: '1.0.0' as const,
    status: promotionAllowed ? 'READY' as const : 'BLOCKED' as const,
    currentVersion: evidence.currentVersion,
    targetVersion: evidence.targetVersion,
    checks,
    promotionAllowed,
    rollback: { applicationRef: evidence.rollbackApplicationRef, dataRef: evidence.rollbackDataRef },
  };
  return { ...unsigned, evidenceDigest: digest(unsigned) };
}

export function readHostInventory(host: string): { status: 'UNVERIFIED'; host: string; currentVersion: string; backupCreatedAt: string | null } {
  const script = [
    'set -eu',
    'VERSION=$(paperclipai --version 2>/dev/null || true)',
    'BACKUP=$(find "$HOME/ai/backups/paperclip" -type f -print0 2>/dev/null | xargs -0 stat -c "%Y %n" 2>/dev/null | sort -nr | head -n1 || true)',
    'printf "%s\\n%s\\n" "$VERSION" "$BACKUP"',
  ].join('\n');
  const output = execFileSync('ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=8', host, script], { encoding: 'utf8', timeout: 15_000 });
  const [currentVersion = '', backupLine = ''] = output.trim().split('\n');
  const epoch = Number.parseInt(backupLine.split(' ')[0] ?? '', 10);
  return { status: 'UNVERIFIED', host, currentVersion, backupCreatedAt: Number.isFinite(epoch) ? new Date(epoch * 1000).toISOString() : null };
}

const direct = process.argv[1]?.endsWith('paperclip-upgrade.ts');
if (direct) {
  const args = process.argv.slice(2);
  const fixtureIndex = args.indexOf('--fixture');
  const hostIndex = args.indexOf('--host-inventory');
  if (fixtureIndex >= 0) {
    const evidence = JSON.parse(readFileSync(args[fixtureIndex + 1]!, 'utf8')) as PaperclipUpgradeEvidence;
    process.stdout.write(`${JSON.stringify(planPaperclipUpgrade(evidence), null, 2)}\n`);
  } else if (hostIndex >= 0) {
    process.stdout.write(`${JSON.stringify(readHostInventory(args[hostIndex + 1] ?? 'ubuntu.megabyte.space'), null, 2)}\n`);
  } else {
    process.stderr.write('Usage: paperclip-upgrade.ts --fixture evidence.json | --host-inventory host\n');
    process.exitCode = 2;
  }
}
