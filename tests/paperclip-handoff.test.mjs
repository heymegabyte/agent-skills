import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

for (const file of [
  'paperclip-operations/SKILL.md',
  '.agents/skills/paperclip-operations/SKILL.md',
  '.agents/skills/paperclip-operations.md',
]) {
  test(`${file} separates verification and pause evidence before assignment`, () => {
    const text = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
    const start = text.indexOf('### Check a paused CEO before handoff');
    assert.ok(start >= 0 && start < text.indexOf('## 2. Assign'));
    const section = text.slice(start).split(/^##+ /m)[1];
    assert.match(section, /company and agent .*pausedAt.*explicit null/i);
    assert.match(section, /non-null.*exclude.*idle.*ready.*empty/i);
    assert.match(section, /missing.*unverified.*withhold dispatch/i);
    assert.match(section, /verification stop or an explicit hold/i);
    assert.match(section, /empty hold list grants no authority to dispatch/i);
    assert.match(section, /retryRequired.*owner review.*retryAt/);
    assert.match(section, /waitingForSignal.*separate/i);
    assert.match(section, /lifecycleState.*lifecycleHolds/);
    assert.match(section, /verifying.*retryRequired/);
    assert.match(section, /missing fields as unverified/i);
    assert.match(section, /exclude.*capacity/i);
    assert.match(section, /do not pause, resume or retry/i);
    assert.match(section, /raw.*errors.*private/i);
  });

  test(`${file} scopes scheduled GitHub failures and verifies recovery`, () => {
    const text = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
    const start = text.indexOf('### Diagnose a failed GitHub run');
    assert.ok(start > text.indexOf('## 6. Verify GitHub issue sync'));
    const section = text.slice(start).split(/^##+ /m)[1];
    assert.match(section, /guard.*deferred.*confirmed pressure/i);
    assert.match(section, /timeout.*unverified.*sync outcome/i);
    assert.match(section, /unchanged checkpoint.*cached/i);
    assert.match(section, /installed.*controller.*plugin_logs/s);
    assert.match(section, /company.*plugin.*run window.*operation.*trigger.*method.*repository/);
    assert.match(section, /aggregate.*distinct repositories.*unclassified/i);
    assert.match(section, /no raw.*headers.*bodies/i);
    assert.match(section, /401.*cannot distinguish expiry from revocation/);
    assert.match(section, /dedicated.*never substitute.*personal/i);
    assert.match(section, /next natural run.*stable link.*exactly once/);
  });

  test(`${file} separates restored context, verified effects and blocked state`, () => {
    const text = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
    const start = text.indexOf('### Verify a recovered issue');
    assert.ok(start > text.indexOf('## 3. Apply review') && start < text.indexOf('## 4. Route'));
    const section = text.slice(start).split(/^##+ /m)[1];
    assert.match(section, /retryOfRunId.*cannot prove/i);
    assert.match(section, /recovery action.*source run.*wake.*one successor/i);
    assert.match(section, /original request.*corrections.*permissions/i);
    assert.match(section, /destination.*before repeating/i);
    assert.match(section, /blocked.*comment.*in_progress/i);
    assert.match(section, /existing owner.*duplicate dispatch/i);
    assert.match(section, /unblockDescriptor.*owner.*action/i);
    assert.match(section, /unresolved dependency.*pending interaction.*approval/i);
    assert.match(section, /read back.*status.*blocker/i);
    assert.match(section, /next natural sweep.*unchanged/i);
  });
}
